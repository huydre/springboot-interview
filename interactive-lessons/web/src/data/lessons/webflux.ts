import timeline from "../timelines/webflux.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Outputs below were run on JDK 21.0.12, Spring Boot 3.5.16 (spring-webflux 6.2.19, reactor-core 3.7.19, reactor-netty 1.2.18,
// BlockHound 1.0.11) on an Apple M1 Pro laptop (8 cores, 16 GB). The load client (Java HttpClient, one virtual thread per worker)
// ran on the same laptop, so absolute requests/second are limited by the client too: compare the ratios, not the raw numbers.
export const webflux: Lesson = {
  slug: "webflux",
  crumb: "WebFlux & Reactive",
  videoDir: "/videos/webflux",
  videoVersion: "34e061e3",
  scenes: timeline as Scene[],
  title: "Spring WebFlux và lập trình reactive",
  subtitle:
    "Vì sao thread-per-request tốn thread khi chờ I/O, event loop của Netty, Mono và Flux, lazy, map và flatMap, backpressure, controller reactive, WebClient và R2DBC, bẫy gọi blocking trong event loop, publishOn và subscribeOn, xử lý lỗi, Reactor Context, và khi nào chọn virtual thread thay cho WebFlux.",
  openingQuiz: {
    question: "Một endpoint WebFlux gọi `Thread.sleep(100)` ngay trong controller. Máy có 8 core. Với 200 request đồng thời, throughput gần nhất với số nào?",
    options: ["Khoảng 2000 request/giây, vì WebFlux non-blocking", "Khoảng 80 request/giây", "Khoảng 800 request/giây", "Không chạy được, Spring báo lỗi khi khởi động"],
    answer: 1,
    explain:
      "Netty chỉ có 8 thread event loop (bằng số core). Mỗi thread bị sleep 100 ms nên chỉ phục vụ được 10 request mỗi giây: 8 × 10 = 80. Đã đo trên laptop 8 core: 75 request/giây (Phần 3).",
  },
  roadmap: [
    "Chặng 1: vấn đề của thread-per-request khi chờ I/O, event loop là gì; Mono, Flux, lazy, map và flatMap, backpressure.",
    "Chặng 2: WebFlux trong Spring: controller, WebClient, R2DBC; bẫy gọi blocking trong event loop, BlockHound, publishOn và subscribeOn.",
    "Chặng 3: xử lý lỗi, retry, timeout; ThreadLocal và MDC không đi theo, Reactor Context; so sánh với virtual thread để chọn đúng công cụ.",
  ],
  sections: [
    {
      id: "problem",
      scene: "problem",
      title: "Phần 1: Thread-per-request và event loop",
      intro: [
        "**Thread-per-request (mỗi request giữ một thread) giúp xử lý request bằng code tuần tự; event loop (vòng lặp sự kiện) tránh giữ thread khi chờ I/O để phục vụ nhiều request với ít thread hơn.**",
        "### Ví dụ: chờ dữ liệu theo hai cách",
        "```java\n// Spring MVC: thread chờ tới khi có response.\nString loadBlocking(org.springframework.web.client.RestClient client) {\n    return client.get().uri(\"/data\").retrieve().body(String.class);\n}\n\n// WebFlux: đăng ký xử lý, không giữ thread để chờ response.\nreactor.core.publisher.Mono<String> loadNonBlocking(\n        org.springframework.web.reactive.function.client.WebClient client) {\n    return client.get().uri(\"/data\").retrieve().bodyToMono(String.class);\n}",
        "### Vì sao thread-per-request hết thread dù CPU còn rảnh?",
        "- Spring MVC dùng pool (nhóm thread dùng lại) của Tomcat, mặc định tối đa 200 thread. Mỗi request giữ một thread từ đầu tới cuối.",
        "- Ví dụ một request chờ database 20 ms, chờ service khác 80 ms và chỉ tính toán vài ms. Trong 100 ms chờ I/O (đọc, ghi dữ liệu), thread bị **block** (chặn để chờ), không làm việc khác được.",
        "- Thread đang chờ vẫn giữ bộ nhớ stack (ngăn xếp lời gọi). Mỗi platform thread (thread do hệ điều hành quản lý) trên Linux 64-bit mặc định dành sẵn cỡ 1 MB cho stack.",
        "- Với 200 thread và mỗi request chờ 100 ms, trần lý thuyết khoảng `200 / 0,1 = 2000 request/giây`. Request thứ 201 phải xếp hàng dù CPU gần như rảnh.",
        "- Thêm platform thread tốn bộ nhớ và chi phí chuyển ngữ cảnh của hệ điều hành.",
        "### Event loop làm gì trong lúc chờ?",
        "- Netty mặc định có số thread event loop bằng số core, tối thiểu 4 thread. Không thread nào trong số này được chặn để chờ I/O.",
        "- Khi gọi I/O, code đăng ký callback (hàm được gọi khi có dữ liệu) rồi trả thread về ngay.",
        "- Hệ điều hành báo socket (đầu kết nối mạng) nào có dữ liệu qua `epoll` hoặc `kqueue`. Event loop nhận sự kiện rồi chạy tiếp phần code tương ứng.",
        "Hình dung quán cà phê: thread-per-request là mỗi khách có một nhân viên đứng chờ máy pha. Event loop là vài nhân viên bấm máy rồi nhận order khác, máy báo xong thì quay lại mang đồ ra. Cách này chỉ hiệu quả nếu không ai đứng nhìn máy pha.",
        "| Điểm so sánh | Thread-per-request | Event loop |\n|---|---|---|\n| Khi chờ I/O | Giữ thread của request | Trả thread để xử lý việc khác |\n| Số thread | Tăng theo số request cần phục vụ cùng lúc | Vài thread, mặc định theo số core |\n| Thư viện trên đường xử lý | Có thể blocking | HTTP client và driver database phải non-blocking (không chặn thread để chờ) |",
        "### Bẫy hay gặp",
        "- **Chỉ một lời gọi blocking cũng đủ chặn event loop.** Mọi request đang dùng loop đó phải chờ theo, nên toàn bộ thư viện trên đường xử lý phải non-blocking.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Thread-per-request giữ một thread từ đầu tới cuối request, kể cả khi chỉ chờ DB hay API khác. Pool có thể hết thread dù CPU còn rảnh. Event loop đăng ký xử lý khi có dữ liệu rồi dùng thread cho request khác, nên cần ít thread hơn. Đổi lại, HTTP client và driver database trên đường xử lý phải non-blocking; một chỗ block sẽ kéo chậm mọi request dùng cùng event loop.",
      ],
      predict: {
        question: "App WebFlux trên máy 8 core khởi động. Theo bạn có bao nhiêu thread `reactor-http-nio-*` (thread event loop của Netty)?",
        options: ["200, giống Tomcat", "8", "1", "Mỗi request một thread"],
        answer: 1,
        explain: "Đã đếm bằng `jcmd <pid> Thread.print` trên app đang chạy, ngay sau một đợt tải 1000 kết nối đồng thời: đúng 8 thread `reactor-http-nio-*`. Số event loop mặc định bằng số core (tối thiểu 4), không tăng theo số request.",
      },
      board: {
        title: "Hai cách phục vụ 1000 request đang chờ I/O",
        highlight: "đang chờ I/O",
        chips: ["Thread-per-request", "Event loop", "Netty", "epoll / kqueue"],
        cards: [
          {
            title: "Thread-per-request (Spring MVC + Tomcat)",
            diagram: {
              kind: "flow",
              steps: ["Request tới", "Lấy 1 thread từ pool 200", "Gọi DB: thread đứng chờ", "Trả response, trả thread"],
              ok: ["Còn thread rảnh", "Phục vụ ngay"],
              bad: ["Hết 200 thread", "Request xếp hàng dù CPU rảnh"],
            },
            notes: ["Code tuần tự, dễ đọc, dễ debug. Giới hạn là số thread, không phải CPU."],
            takeaway: "Thread bị giữ cả trong lúc chỉ ngồi chờ",
          },
          {
            title: "Event loop (WebFlux + Netty)",
            diagram: {
              kind: "flow",
              steps: ["Request tới event loop", "Gửi lệnh I/O, đăng ký callback", "Thread quay đi xử lý request khác", "Có dữ liệu: chạy tiếp phần còn lại"],
              ok: ["Mọi thư viện non-blocking", "Vài thread phục vụ hàng nghìn kết nối"],
              bad: ["Có một chỗ gọi blocking", "Cả event loop đứng, mọi request trên nó chờ theo"],
            },
            notes: ["Số thread cố định bằng số core. Code phải viết theo kiểu pipeline (Mono, Flux) thay vì tuần tự."],
            takeaway: "Ít thread, nhưng tuyệt đối không được chặn",
          },
        ],
        conclusion: "**Kết luận:** WebFlux không làm một request nhanh hơn. Nó giúp phục vụ **nhiều request đang chờ** với ít thread hơn, đổi lại code phức tạp hơn và cấm blocking.",
      },
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Request chủ yếu chờ I/O → thread-per-request giữ thread trong lúc chờ → hết thread trước khi hết CPU.",
          "Event loop không chờ, chỉ phản ứng khi có sự kiện → vài thread đủ cho hàng nghìn kết nối, miễn là không ai block.",
        ],
      },
      trap: {
        title: "Nghĩ WebFlux làm request nhanh hơn",
        text: "Một request gọi DB mất 100 ms thì trên WebFlux vẫn mất khoảng 100 ms. Lợi ích là **khả năng chịu nhiều request đồng thời** với ít tài nguyên, không phải độ trễ của từng request. Nếu tải thấp và code chủ yếu là CRUD với JDBC, chuyển sang WebFlux chỉ thêm độ phức tạp.",
      },
      quiz: {
        question: "Điểm nghẽn chính của mô hình thread-per-request khi phần lớn thời gian của request là chờ I/O là gì?",
        options: [
          "CPU không đủ nhanh",
          "Thread bị giữ trong lúc chờ, nên số thread trong pool trở thành trần của số request đồng thời",
          "Tomcat không hỗ trợ HTTP/2",
          "Database không chịu được nhiều kết nối",
        ],
        answer: 1,
        explain: "Mỗi request giữ một thread suốt thời gian chờ. Pool 200 thread, chờ 100 ms thì trần khoảng 2000 request/giây dù CPU gần như rảnh.",
      },
    },
    {
      id: "reactor",
      scene: "reactor",
      title: "Phần 2: Reactor: Mono, Flux và lazy",
      intro: [
        "**Project Reactor giúp mô tả chuỗi xử lý dữ liệu bất đồng bộ bằng pipeline (chuỗi các bước), thay cho callback lồng nhau khó đọc.**",
        "### Ví dụ: tạo chuỗi trước, chạy khi subscribe",
        "```java\nreactor.core.publisher.Mono<String> name =\n    reactor.core.publisher.Mono.fromCallable(() -> \"Lan\")\n        .map(String::toUpperCase);\n\n// Trong controller WebFlux: return name; Spring sẽ subscribe.\n// Ngoài WebFlux, có thể tự đăng ký nhận dữ liệu:\nname.subscribe(value -> { /* xử lý value */ });",
        "**Publisher** (nguồn phát dữ liệu) tuân theo Reactive Streams (chuẩn trao đổi dữ liệu có kiểm soát giữa nguồn và bên nhận). Reactor có hai kiểu Publisher chính:",
        "| Kiểu | Số phần tử | Ví dụ |\n|---|---|---|\n| `Mono<T>` | 0 hoặc 1, rồi kết thúc hoặc lỗi | Một kết quả trong tương lai, như tìm user theo id |\n| `Flux<T>` | 0 tới N, có thể vô hạn | Danh sách đơn hàng hoặc luồng sự kiện giá cổ phiếu |",
        "- Một stream (luồng dữ liệu) khi kết thúc chỉ phát một trong hai tín hiệu: `onComplete` (hoàn tất) hoặc `onError` (lỗi).",
        "- Khi có lỗi, stream dừng hẳn và không phát phần tử phía sau.",
        "### Lazy: lắp ống chưa có nghĩa là nước đã chảy",
        "- **Lazy** (trì hoãn thực thi): tạo `Mono.fromCallable(...).map(...)` mới chỉ mô tả công việc. Phải có **subscribe** (đăng ký nhận dữ liệu) thì công việc mới chạy.",
        "- Trong WebFlux, controller trả `Mono` hoặc `Flux`; framework subscribe giúp bạn.",
        "### Bẫy hay gặp",
        "- **`Mono.just(x)` không trì hoãn việc tính `x`.** Nó nhận giá trị đã tính xong, nên biểu thức `x` chạy ngay khi tạo Mono, không đợi subscribe.",
        "- **Muốn trì hoãn phải truyền công việc, không truyền kết quả.** Dùng `Mono.fromCallable(() -> ...)` hoặc `Mono.defer(() -> ...)`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Reactor cho em viết pipeline thay vì callback lồng nhau. Mono phát tối đa một phần tử, còn Flux phát từ không tới nhiều phần tử, thậm chí vô hạn. Stream kết thúc bằng onComplete hoặc onError; lỗi làm stream dừng hẳn. Công việc lazy chỉ chạy khi subscribe, và WebFlux subscribe giúp controller. Riêng Mono.just tính đối số ngay, nên muốn trì hoãn em dùng fromCallable hoặc defer.",
      ],
      predict: {
        question: "Chạy đoạn code trong thẻ dưới. Dòng \"callable chay\" in ra trước hay sau dòng \"da tao Mono, chua subscribe\"?",
        options: ["Trước, vì Mono được tạo trước", "Sau, vì callable chỉ chạy khi subscribe", "Không bao giờ in", "Tuỳ JVM"],
        answer: 1,
        explain: "Đã chạy: dòng \"da tao Mono, chua subscribe\" in trước, rồi mới tới \"callable chay\" và \"nhan hi\" khi gọi `subscribe`. Còn với `Mono.just(expensive())` thì `expensive()` chạy ngay lúc tạo.",
      },
      board: {
        title: "Không subscribe thì không có gì chạy",
        highlight: "không có gì chạy",
        chips: ["Mono", "Flux", "subscribe", "lazy"],
        cards: [
          {
            title: "fromCallable: lazy",
            diagram: {
              kind: "pipe",
              from: "Mono.fromCallable(...)",
              via: "subscribe()",
              to: "callable chạy, nhận giá trị",
              skipped: ["Chỉ tạo Mono, không subscribe: không chạy gì"],
              skippedLabel: "Không xảy ra",
            },
            code: `Mono<String> m = Mono.fromCallable(() -> { log("callable chay"); return "hi"; });
log("da tao Mono, chua subscribe");
m.subscribe(v -> log("nhan " + v));

// Đã chạy, output:
// [main] da tao Mono, chua subscribe
// [main] callable chay
// [main] nhan hi`,
            takeaway: "Lắp ống trước, subscribe mới mở van",
          },
          {
            title: "Mono.just: giá trị tính ngay",
            diagram: {
              kind: "pipe",
              from: "Mono.just(expensive())",
              via: "expensive() chạy ngay",
              to: "Mono chứa giá trị sẵn",
              skipped: ["Chờ tới lúc subscribe mới chạy"],
              skippedLabel: "Không lazy",
            },
            code: `Mono<String> j = Mono.just(expensive());
log("da tao Mono.just, chua subscribe");

// Đã chạy, output:
// [main] expensive() chay ngay khi tao Mono.just
// [main] da tao Mono.just, chua subscribe`,
            takeaway: "Việc tốn kém thì bọc trong fromCallable hoặc defer",
          },
        ],
        conclusion: "**Kết luận:** mọi operator chỉ mô tả việc cần làm. Trong WebFlux, framework subscribe khi trả response. Tự tạo Mono mà không trả về, cũng không subscribe, thì code đó **không bao giờ chạy**.",
      },
      takeaway: {
        lines: [
          "Mono là 0 hoặc 1 phần tử, Flux là 0 tới N phần tử. Kết thúc bằng onComplete hoặc onError.",
          "Lazy: không subscribe thì không chạy. `Mono.just(x)` tính `x` ngay, `fromCallable` và `defer` thì chờ.",
        ],
      },
      trap: {
        title: "Gọi hàm trả Mono rồi bỏ quên kết quả",
        text: "Trong một handler WebFlux viết `auditService.save(event);` (hàm trả `Mono<Void>`) rồi `return Mono.just(\"ok\")`. Không ai subscribe Mono của `save`, nên bản ghi audit không bao giờ được ghi và cũng không có lỗi nào. Phải nối vào chuỗi: `return auditService.save(event).thenReturn(\"ok\");`.",
      },
      quiz: {
        question: "Đoạn `userRepo.findById(id).map(User::name);` trong WebFlux, kết quả không được trả về hay subscribe. Điều gì xảy ra?",
        options: ["Query vẫn chạy ở nền", "Không có query nào chạy, vì chưa ai subscribe", "Spring báo lỗi khi khởi động", "Query chạy và kết quả bị cache"],
        answer: 1,
        explain: "Reactor lazy: pipeline chỉ chạy khi được subscribe. Không trả về controller và không tự subscribe thì không có gì xảy ra.",
      },
      cheat: [
        { name: "map", one: "Biến đổi đồng bộ 1 phần tử thành 1 giá trị", say: "map dùng khi hàm biến đổi trả giá trị thường, chạy ngay, không gọi I/O." },
        { name: "flatMap", one: "Mỗi phần tử thành một Publisher, gộp kết quả, chạy đồng thời (không tự tạo thread), không giữ thứ tự", say: "flatMap dùng khi bước tiếp theo là một lời gọi bất đồng bộ trả Mono hay Flux, ví dụ gọi WebClient cho từng id." },
        { name: "concatMap", one: "Giống flatMap nhưng chạy lần lượt, giữ thứ tự", say: "concatMap khi thứ tự quan trọng hơn tốc độ." },
        { name: "filter / take / distinct", one: "Lọc, lấy n phần tử đầu, bỏ trùng", say: "Các operator lọc giống Stream API, nhưng take còn huỷ nguồn khi đủ phần tử." },
        { name: "zip / zipWith", one: "Chờ nhiều nguồn rồi ghép kết quả", say: "Gọi song song hai service rồi ghép, giống thenCombine của CompletableFuture." },
        { name: "switchIfEmpty / defaultIfEmpty", one: "Xử lý khi nguồn rỗng", say: "Mono rỗng là chuyện thường (không tìm thấy), dùng switchIfEmpty để trả 404 hoặc giá trị mặc định." },
        { name: "doOnNext / doOnError", one: "Tác dụng phụ để log, không đổi dữ liệu", say: "doOn dùng để quan sát, không dùng để gọi I/O." },
        { name: "then / thenReturn", one: "Chờ nguồn xong, bỏ giá trị, trả cái khác", say: "Nối một việc kiểu Mono<Void> như lưu audit vào chuỗi để nó thật sự chạy." },
      ],
      parts: [
        {
          id: "map-flatmap",
          title: "map, flatMap và concatMap",
          intro: [
            "**`map`, `flatMap` và `concatMap` biến đổi dữ liệu trong pipeline, khác nhau ở kiểu kết quả của hàm biến đổi và cách xử lý thứ tự.**",
            "### Ví dụ: hàm trả giá trị hay trả Mono?",
            "```java\nreactor.core.publisher.Flux<Integer> ids =\n    reactor.core.publisher.Flux.just(1, 2, 3);\n\nvar values = ids.map(i -> i * 10);\n\n// Sai nếu muốn nhận Integer: tạo Flux<Mono<Integer>>.\nvar nested = ids.map(i -> reactor.core.publisher.Mono.just(i));\n\n// Đúng: subscribe các Mono con và gộp giá trị thành Flux<Integer>.\nvar merged = ids.flatMap(i -> reactor.core.publisher.Mono.just(i));",
            "- Dùng `map` với hàm trả Mono sẽ tạo `Flux<Mono<T>>`. Mono con không được operator này subscribe, nên công việc lazy bên trong không chạy.",
            "### Giới hạn số việc cùng chạy",
            "```java\nvar limited = reactor.core.publisher.Flux.just(1, 2, 3)\n    .flatMap(i -> reactor.core.publisher.Mono\n        .delay(java.time.Duration.ofMillis(400 - i * 100))\n        .thenReturn(i), 2);\n\nvar ordered = reactor.core.publisher.Flux.just(1, 2, 3)\n    .concatMap(i -> reactor.core.publisher.Mono\n        .delay(java.time.Duration.ofMillis(400 - i * 100))\n        .thenReturn(i));",
            "- `flatMap(fn, n)` giới hạn **concurrency** (số công việc đang xử lý đồng thời) ở mức `n`. `concatMap` giữ thứ tự nhưng chạy tuần tự.",
            "Đã chạy thử: với `Flux.just(1, 2, 3)`, phép `map` nhân 10 cho `[10, 20, 30]`. Trong lần chạy riêng với `flatMap` không giới hạn concurrency bằng tham số, phần tử `i` trễ `400 - i × 100` ms, phần tử 1 chậm nhất: kết quả là `[3, 2, 1]`; `concatMap` cho `[1, 2, 3]`.",
            "### Chọn cách biến đổi",
            "| Operator | Hàm biến đổi trả gì? | Cách xử lý | Thứ tự kết quả |\n|---|---|---|---|\n| `map` | Giá trị thường | Biến đổi đồng bộ | Theo đầu vào |\n| `flatMap` | Mono hoặc Flux | Subscribe nhiều Publisher con cùng lúc, mặc định tới 256 | Xong trước về trước |\n| `concatMap` | Mono hoặc Flux | Chờ từng Publisher con xong mới xử lý cái sau | Giữ thứ tự đầu vào |",
            "### Bẫy hay gặp",
            "- **Đồng thời không có nghĩa là `flatMap` tự tạo thread.** Chỉ khi nguồn con chạy trên scheduler (bộ điều phối công việc lên thread) khác thì thread mới đổi; `Mono.delay` là một ví dụ.",
            "Đã chạy thử: trên reactor-core 3.7.19, JDK 21, thread gọi là `main`, `Flux.just(1, 2).flatMap(i -> Mono.just(Thread.currentThread().getName()))` cho `[main, main]`; dùng `map` cũng cho `[main, main]`.",
            "Đã chạy thử: thay nguồn con bằng `Mono.delay(...).map(x -> Thread.currentThread().getName())` cho `[parallel-1, parallel-2]`. Các phép đo `Mono.delay` bên dưới cho thấy nhiều việc cùng chờ; thread do `Mono.delay` chọn, không phải do `flatMap` tự cấp.",
          ],
          compare: [
            way(
              "flatMap",
              `Flux.range(1, 10)
    .flatMap(i -> Mono.delay(Duration.ofMillis(100)).thenReturn(i))
    .blockLast();`,
              [
                ask("10 việc, mỗi việc 100 ms: mất bao lâu?", ok("Đã đo: **112 ms**. Cả 10 việc chạy cùng lúc.")),
                ask("Thứ tự kết quả có giữ không?", bad("Không. Đã chạy với độ trễ khác nhau: `[3, 2, 1]`.")),
                ask("Muốn tối đa 2 việc cùng lúc (tránh dội tải vào service khác)", ok("`flatMap(fn, 2)`. Đã đo: **518 ms** (5 đợt × 100 ms).")),
              ],
              "Nhanh vì nhiều việc chờ cùng lúc, không giữ thứ tự. Nhớ giới hạn concurrency khi gọi service ngoài.",
            ),
            way(
              "concatMap",
              `Flux.range(1, 10)
    .concatMap(i -> Mono.delay(Duration.ofMillis(100)).thenReturn(i))
    .blockLast();`,
              [
                ask("10 việc, mỗi việc 100 ms: mất bao lâu?", bad("Đã đo: **1026 ms**. Chạy lần lượt từng việc.")),
                ask("Thứ tự kết quả có giữ không?", ok("Có. Đã chạy: `[1, 2, 3]`.")),
              ],
              "Giữ thứ tự, đổi lại chạy tuần tự. Dùng khi thứ tự là yêu cầu nghiệp vụ.",
            ),
          ],
          takeaway: {
            lines: [
              "Hàm trả giá trị thường: `map`. Hàm trả Mono/Flux: `flatMap`.",
              "`flatMap` chạy đồng thời (không tự tạo thread) và không giữ thứ tự; `concatMap` giữ thứ tự nhưng tuần tự; `flatMap(fn, n)` giới hạn song song.",
            ],
          },
          quiz: {
            question: "Cần gọi `webClient` lấy chi tiết cho 100 id, thứ tự kết quả không quan trọng, nhưng service kia chỉ chịu 10 request cùng lúc. Chọn gì?",
            options: ["`map(id -> client.get(id))`", "`flatMap(id -> client.get(id), 10)`", "`concatMap(id -> client.get(id))`", "`flatMap(id -> client.get(id))` không tham số"],
            answer: 1,
            explain: "Lời gọi trả Mono nên cần flatMap. Tham số concurrency 10 giới hạn số request đang bay. concatMap đúng nhưng chậm gấp nhiều lần vì chỉ 1 request mỗi lúc; map thì lời gọi không bao giờ chạy.",
          },
        },
        {
          id: "backpressure",
          title: "Backpressure",
          intro: [
            "**Backpressure (điều tiết theo sức nhận) cho phép bên nhận chỉ xin thêm lượng dữ liệu xử lý được, tránh bị nguồn phát làm ngập.**",
            "### Ví dụ: xin dữ liệu theo lô rồi dừng",
            "```java\nvar batches = reactor.core.publisher.Flux.range(1, 1000)\n    .limitRate(100)\n    .take(250);\n\nvar firstTwo = reactor.core.publisher.Flux.range(1, 5)\n    .take(2);",
            "- **Subscriber** (bên nhận dữ liệu) gọi `request(n)` để xin thêm `n` phần tử. Publisher không được phát vượt lượng đã xin trước khi có request tiếp.",
            "- Đây là phần cốt lõi của Reactive Streams, cũng có trong `java.util.concurrent.Flow` từ Java 9.",
            "| Cách truyền dữ liệu | Ai quyết định lúc nhận? | Nguy cơ |\n|---|---|---|\n| Pull (bên nhận kéo), như `Iterator` hoặc `Stream` | Bên nhận kéo từng phần tử | Nguồn không tự đẩy quá nhanh |\n| Push (nguồn đẩy) | Nguồn chủ động gửi dữ liệu | Bên nhận có thể bị ngập nếu không điều tiết |",
            "Đã chạy thử: `Flux.range(1, 1000).limitRate(100).take(250)` làm nguồn nhận `request(100)` rồi các lần `request(75)`. `limitRate` xin theo lô 100 và xin thêm 75 khi đã tiêu 75% lô.",
            "Đã chạy thử: `Flux.range(1, 5).take(2)` làm nguồn nhận `request(2)`, phát 1 và 2 rồi nhận `cancel()` (huỷ đăng ký).",
            "### Nguồn không chậm lại được: chọn cách giữ hoặc bỏ",
            "Với sự kiện bên ngoài như click hay giá chứng khoán, nguồn có thể không chậm lại theo bên nhận. Khi đó cần chọn chiến lược:",
            "| Operator | Cách xử lý khi bên nhận chưa kịp xin |\n|---|---|\n| `onBackpressureBuffer(n)` | Giữ tạm trong buffer (bộ đệm), đầy thì báo lỗi hoặc bỏ theo cấu hình |\n| `onBackpressureDrop()` | Bỏ phần tử bên nhận chưa kịp xin |\n| `onBackpressureLatest()` | Chỉ giữ phần tử mới nhất, hợp dữ liệu giá hiện tại |",
            "```java\nreactor.core.publisher.Flux<Long> latest = reactor.core.publisher.Flux\n    .interval(java.time.Duration.ofMillis(100))\n    .onBackpressureLatest();",
            "### Bẫy hay gặp",
            "- **HTTP không truyền `request(n)` giữa hai máy như RSocket.** Backpressure qua HTTP dựa vào điều khiển luồng TCP: bên nhận đọc chậm làm bên gửi bị chặn ghi.",
          ],
          takeaway: {
            lines: [
              "Backpressure: subscriber gọi `request(n)`, publisher không phát quá n. Đó là cách bên chậm không bị ngập.",
              "Nguồn không chậm lại được thì chọn buffer, drop hoặc latest.",
            ],
          },
          quiz: {
            question: "Một Flux giá cổ phiếu phát rất nhanh, client chỉ cần giá mới nhất và hiển thị chậm hơn tốc độ phát. Operator phù hợp nhất?",
            options: ["`onBackpressureBuffer()` không giới hạn", "`onBackpressureLatest()`", "`concatMap`", "Không cần làm gì, Reactor tự xử lý"],
            answer: 1,
            explain: "Chỉ giá mới nhất có giá trị, nên giữ phần tử mới nhất và bỏ những cái cũ. Buffer không giới hạn sẽ tốn bộ nhớ dần và hiển thị giá đã cũ.",
          },
        },
      ],
    },
    {
      id: "webflux-spring",
      scene: "webflux-spring",
      title: "Phần 3: WebFlux trong Spring",
      intro: [
        "**Spring WebFlux là cách xây ứng dụng web reactive (xử lý theo luồng dữ liệu) bằng Mono và Flux, để không giữ thread trong lúc chờ I/O.**",
        "### Ví dụ: controller và HTTP client non-blocking",
        "```java\n@org.springframework.web.bind.annotation.RestController\nclass OrderController {\n    private final org.springframework.web.reactive.function.client.WebClient client =\n        org.springframework.web.reactive.function.client.WebClient\n            .create(\"http://localhost:8081\");\n\n    @org.springframework.web.bind.annotation.GetMapping(\"/orders/{id}\")\n    reactor.core.publisher.Mono<String> find(\n            @org.springframework.web.bind.annotation.PathVariable(\"id\") long id) {\n        return client.get().uri(\"/orders/{id}\", id)\n            .retrieve().bodyToMono(String.class);\n    }\n}",
        "- Thêm `spring-boot-starter-webflux` để có server Netty và controller với annotation quen thuộc như `@RestController`, `@GetMapping`.",
        "- Controller trả `Mono<Order>` hoặc `Flux<Order>`. Spring subscribe và ghi response khi có dữ liệu.",
        "### SSE: gửi từng phần tử khi sẵn sàng",
        "**SSE** (Server-Sent Events, sự kiện server đẩy xuống client) cho phép gửi từng phần tử mà không đợi gom cả danh sách.",
        "```java\n@org.springframework.web.bind.annotation.RestController\nclass EventController {\n    @org.springframework.web.bind.annotation.GetMapping(\n        value = \"/events\",\n        produces = org.springframework.http.MediaType.TEXT_EVENT_STREAM_VALUE)\n    reactor.core.publisher.Flux<Long> events() {\n        return reactor.core.publisher.Flux\n            .interval(java.time.Duration.ofSeconds(1));\n    }\n}",
        "### Ép kiểu ứng dụng reactive khi cần",
        "```text\nspring.main.web-application-type=reactive",
        "### Chọn thư viện cho toàn tuyến",
        "| Công việc | Non-blocking cho WebFlux | Blocking, không gọi trực tiếp trên event loop |\n|---|---|---|\n| Gọi HTTP | `WebClient`, trả Mono hoặc Flux, thay `RestTemplate` trong app reactive | `RestTemplate`; `RestClient` từ Spring 6.1 dành cho MVC |\n| Truy cập database | R2DBC (chuẩn driver database non-blocking), thêm `spring-boot-starter-data-r2dbc`; repository trả Mono hoặc Flux | JDBC, JPA và Hibernate thông thường |",
        "- R2DBC không có lazy loading (tự tải dữ liệu liên quan khi truy cập) hay quan hệ entity (đối tượng ánh xạ dữ liệu) như JPA. Mô hình dữ liệu cần đơn giản hơn.",
        "### Bẫy hay gặp",
        "- **Trả Mono không làm phần việc bên trong thành non-blocking.** JDBC, `RestTemplate`, đọc file, `Thread.sleep` hoặc `.block()` vẫn có thể chặn event loop, mất lợi ích và còn tệ hơn MVC.",
        "- **Có cả hai starter không có nghĩa là app chạy WebFlux.** Nếu classpath (tập thư viện ứng dụng nạp) có cả `spring-boot-starter-web` và `spring-boot-starter-webflux`, Spring Boot chọn Spring MVC.",
        "Đã chạy thử: app có cả hai starter khởi động bằng Tomcat.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> WebFlux dùng Mono và Flux để xây đường xử lý non-blocking, mặc định chạy với Netty khi dùng starter WebFlux. Controller vẫn dùng RestController và GetMapping, còn Spring subscribe và ghi response giúp em. Em dùng WebClient để gọi HTTP và R2DBC để truy cập DB; JDBC và JPA thông thường vẫn blocking. Với SSE, controller trả Flux và khai báo TEXT_EVENT_STREAM_VALUE để đẩy từng phần tử. Nếu có cả starter web và webflux, Spring Boot mặc định chọn MVC, nên em kiểm tra cấu hình trước.",
      ],
      board: {
        title: "Một endpoint reactive từ đầu tới cuối",
        highlight: "từ đầu tới cuối",
        chips: ["@RestController", "WebClient", "R2DBC", "SSE"],
        cards: [
          {
            title: "Controller ghép DB và service khác",
            diagram: {
              kind: "flow",
              steps: ["Netty nhận request", "R2DBC: tìm order (Mono)", "WebClient: lấy thông tin giao hàng (Mono)", "zip, Spring ghi response"],
              ok: ["Mọi bước non-blocking", "Event loop không chờ ở bước nào"],
              bad: ["Một bước dùng JDBC hay RestTemplate", "Event loop bị chặn suốt thời gian gọi"],
            },
            code: `@GetMapping("/orders/{id}")
Mono<OrderView> get(@PathVariable long id) {
    Mono<Order> order = orderRepo.findById(id)               // R2DBC
        .switchIfEmpty(Mono.error(new ResponseStatusException(HttpStatus.NOT_FOUND)));
    Mono<Shipping> ship = webClient.get().uri("/shipping/{id}", id)
        .retrieve().bodyToMono(Shipping.class);              // WebClient
    return Mono.zip(order, ship, OrderView::new);            // gọi song song, ghép lại
}

@GetMapping(value = "/prices", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
Flux<Price> prices() { return priceService.stream(); }      // SSE`,
            takeaway: "Trả Mono/Flux, để Spring subscribe",
          },
        ],
        conclusion: "**Kết luận:** WebFlux đòi cả hệ sinh thái reactive: Netty, WebClient, R2DBC (hoặc driver reactive của MongoDB, Redis, Cassandra). Thiếu một mắt xích non-blocking là phải cách ly nó ra (phần dưới).",
      },
      takeaway: {
        lines: [
          "Controller trả Mono/Flux; WebClient thay RestTemplate; R2DBC thay JDBC/JPA.",
          "Có cả starter web và webflux thì Spring Boot chọn MVC.",
        ],
      },
      quiz: {
        question: "App WebFlux cần đọc dữ liệu từ PostgreSQL mà không chặn event loop. Lựa chọn đúng?",
        options: ["Spring Data JPA với `@Transactional`", "Spring Data R2DBC với driver r2dbc-postgresql", "JdbcTemplate", "RestTemplate gọi tới database"],
        answer: 1,
        explain: "R2DBC là chuẩn driver non-blocking, repository trả Mono/Flux. JPA và JdbcTemplate dùng JDBC, vốn blocking.",
      },
      parts: [
        {
          id: "blocking-trap",
          title: "Bẫy lớn nhất: gọi blocking trong event loop",
          intro: [
            "**Blocking trong event loop là giữ thread để chờ, khiến mọi request dùng chung loop phải chờ theo dù chúng không gọi blocking.**",
            "### Ví dụ: chuyển lời gọi blocking ra khỏi event loop",
            "```java\n// Sai nếu chạy trên event loop.\nreactor.core.publisher.Mono<String> blocking() throws InterruptedException {\n    Thread.sleep(100);\n    return reactor.core.publisher.Mono.just(\"ok\");\n}\n\n// Nếu buộc phải gọi blocking, chuyển công việc sang boundedElastic.\nreactor.core.publisher.Mono<String> offload() {\n    return reactor.core.publisher.Mono.fromCallable(() -> {\n        Thread.sleep(100);\n        return \"ok\";\n    }).subscribeOn(reactor.core.scheduler.Schedulers.boundedElastic());\n}\n\n// Nếu chỉ cần đợi, dùng cách non-blocking.\nreactor.core.publisher.Mono<String> nonblocking() {\n    return reactor.core.publisher.Mono\n        .delay(java.time.Duration.ofMillis(100)).thenReturn(\"ok\");\n}",
            "### Kết quả đo trên cùng ứng dụng",
            "Đã chạy thử: ba endpoint đều chờ 100 ms, với 200 client đồng thời gửi tổng cộng 4000 request.",
            "Đã chạy thử: non-blocking bằng `Mono.delay` đạt 1146 tới 1593 request/giây; p50 (độ trễ trung vị) khoảng 107 tới 143 ms.",
            "Đã chạy thử: `Thread.sleep(100)` ngay trong controller chỉ đạt 75 request/giây; p50 khoảng 2,5 giây, request chậm nhất mất 5,4 tới 16,9 giây.",
            "Đã chạy thử: chuyển blocking sang `boundedElastic` đạt khoảng 720 request/giây, p50 khoảng 220 ms.",
            "### Vì sao throughput khác nhau?",
            "- **Throughput** (số request xử lý mỗi giây) của 8 event loop bị sleep 100 ms có trần `8 × 10 = 80 request/giây`, gần kết quả đo 75.",
            "- `boundedElastic` là pool dành cho việc blocking không tránh được, tối đa `10 × số core` thread. Với 8 core là 80 thread, trần theo phép tính này là `80 × 10 = 800 request/giây`.",
            "- Đây là lối thoát để event loop rảnh, không phải lý do để mọi bước đều blocking.",
            "Đã chạy thử: endpoint `/ping` trả ngay vẫn có lần chờ 9 tới 16 giây khi kết nối rơi vào event loop đang ngủ. Một endpoint viết sai kéo chậm cả endpoint viết đúng.",
            "### BlockHound: bắt lời gọi blocking còn sót",
            "**BlockHound** là thư viện của Reactor cài agent (thành phần theo dõi khi chạy) để phát hiện lời gọi blocking của JDK trên thread non-blocking. Thường bật trong test.",
            "- Trên JDK 13+, cần cờ `-XX:+AllowRedefinitionToAddDeleteMethods`.",
            "```text\n-XX:+AllowRedefinitionToAddDeleteMethods",
            "Đã chạy thử: khi bật BlockHound, `/blocking` trả `500` với `BlockingOperationError: Blocking call! java.lang.Thread.sleep0`; `/offload` và `/nonblocking` vẫn trả `200`.",
            "| Cách chờ | Thread có bị giữ không? | Ảnh hưởng |\n|---|---|---|\n| `Mono.delay` | Không giữ thread để chờ | Event loop tiếp tục xử lý request khác |\n| `Thread.sleep` trên event loop | Có | Các request dùng chung loop phải chờ theo |\n| Blocking trên `boundedElastic` | Có, nhưng trên pool riêng | Event loop rảnh, còn bị giới hạn bởi pool blocking |",
            "### Bẫy hay gặp",
            "- **Blocking không chỉ là `Thread.sleep`.** JDBC, JPA, `RestTemplate`, đọc file bằng `java.io`, giữ `synchronized` lâu và `.block()` đều có thể chặn thread.",
            "- **Không dùng `.block()` trên thread non-blocking.** Reactor tự chặn lời gọi này.",
            "Đã chạy thử: `.block()` trên thread non-blocking ném `IllegalStateException: block()/blockFirst()/blockLast() are blocking, which is not supported in thread parallel-1`.",
          ],
          predict: {
            question: "Endpoint A gọi `Thread.sleep(100)` trong controller WebFlux đang bị tải nặng. Endpoint B `/ping` chỉ trả `\"pong\"`. B có bị ảnh hưởng không?",
            options: ["Không, B không gọi sleep", "Có thể bị chậm nhiều giây, vì B dùng chung event loop với A", "B bị lỗi 500", "B nhanh hơn bình thường"],
            answer: 1,
            explain: "Đã đo: trong lúc `/blocking` chịu tải, `/ping` có lần chờ tới 9 đến 16 giây. Mỗi kết nối gắn với một event loop; event loop bận ngủ thì mọi kết nối của nó đứng.",
          },
          compare: [
            way(
              "Gọi thẳng trong event loop",
              `@GetMapping("/blocking")
Mono<String> blocking() throws InterruptedException {
    Thread.sleep(100);                       // giả lập JDBC, RestTemplate...
    return Mono.just("ok " + Thread.currentThread().getName());
}
// Đã chạy: ok reactor-http-nio-3   (chạy trên event loop)`,
              [
                ask("200 client đồng thời, 4000 request", bad("Đã đo: **75 request/giây**, p50 khoảng 2,5 giây, chậm nhất tới 16,9 giây.")),
                ask("Endpoint khác (`/ping`) trong lúc đó", bad("Đã đo: có lần chờ **9 tới 16 giây** dù chỉ trả chữ \"pong\".")),
                ask("Bật BlockHound", bad("Đã chạy: `500`, log `BlockingOperationError: Blocking call! java.lang.Thread.sleep0`.")),
              ],
              "Một chỗ block chặn cả event loop. Trần là số event loop × số request mỗi thread phục vụ được mỗi giây.",
            ),
            way(
              "Đẩy sang boundedElastic",
              `@GetMapping("/offload")
Mono<String> offload() {
    return Mono.fromCallable(() -> { Thread.sleep(100); return "ok"; })
        .subscribeOn(Schedulers.boundedElastic());
}`,
              [
                ask("200 client đồng thời, 4000 request", ok("Đã đo: khoảng **720 request/giây**, p50 khoảng 220 ms. Trần là 80 thread × 10 = 800.")),
                ask("Endpoint khác (`/ping`) trong lúc đó", ok("Đã đo: median 1 tới 7 ms. Event loop vẫn rảnh.")),
                ask("Bật BlockHound", ok("Đã chạy: `200`. boundedElastic là thread được phép block.")),
              ],
              "Cách ly đúng chỗ blocking, event loop sống. Nhưng chính boundedElastic lại thành một pool thread có trần.",
            ),
          ],
          after: [
            "Nếu phần lớn code phải đẩy sang `boundedElastic` (ví dụ vẫn dùng JPA), app thực chất chạy kiểu thread-per-request với thêm một tầng phức tạp. Lúc đó Spring MVC, hoặc MVC với virtual thread (Phần 6), là lựa chọn hợp lý hơn.",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Gọi blocking trong event loop → một trong vài event loop đứng → mọi kết nối trên nó đứng theo → throughput rơi về số event loop × (1 giây / thời gian block).",
              "Không tránh được blocking: bọc trong `fromCallable` + `subscribeOn(boundedElastic())`, và bật BlockHound trong test.",
            ],
          },
          quiz: {
            question: "Trong một handler WebFlux bạn bắt buộc phải gọi một SDK cũ blocking. Cách xử lý đúng?",
            options: [
              "Gọi thẳng, vì WebFlux tự xử lý",
              "Bọc bằng `Mono.fromCallable(...)` rồi `.subscribeOn(Schedulers.boundedElastic())`",
              "Gọi `.block()` để chờ kết quả cho chắc",
              "Bọc bằng `Mono.just(sdk.call())`",
            ],
            answer: 1,
            explain: "fromCallable trì hoãn lời gọi tới lúc subscribe, subscribeOn(boundedElastic) cho nó chạy trên thread được phép block. `Mono.just(sdk.call())` vẫn gọi ngay trên event loop; `.block()` trên event loop bị Reactor từ chối.",
          },
        },
        {
          id: "schedulers",
          title: "publishOn, subscribeOn và các Scheduler",
          intro: [
            "**Scheduler (bộ điều phối công việc lên thread) cho phép chọn nơi pipeline chạy; `publishOn` đổi nơi xử lý phía sau, còn `subscribeOn` đổi nơi subscribe nguồn.**",
            "### Ví dụ: tách thread của nguồn và bước xử lý sau",
            "```java\nreactor.core.publisher.Mono<String> task = reactor.core.publisher.Mono\n    .fromCallable(() -> {\n        Thread.sleep(100);\n        return \"data\";\n    })\n    .subscribeOn(reactor.core.scheduler.Schedulers.boundedElastic())\n    .publishOn(reactor.core.scheduler.Schedulers.parallel())\n    .map(String::toUpperCase);",
            "| Operator | Đổi thread cho phần nào? | Vị trí có quan trọng không? |\n|---|---|---|\n| `publishOn(s)` | Các operator phía sau chạy trên scheduler `s` | Có, đổi từ chỗ đặt nó trở xuống |\n| `subscribeOn(s)` | Lúc subscribe và nguồn phát chạy trên `s` | Đặt ở đâu trong chuỗi cũng tác động tới nguồn; nếu có nhiều cái thì cái gần nguồn nhất quyết định thread nguồn |",
            "### Các Scheduler thường dùng",
            "| Scheduler | Số thread | Dùng cho |\n|---|---|---|\n| `Schedulers.parallel()` | Bằng số core | Công việc CPU ngắn; thread non-blocking, cấm block |\n| `Schedulers.boundedElastic()` | Tối đa `10 × số core` | Blocking không tránh được |\n| `Schedulers.single()` | Một thread dùng chung | Công việc cần chạy trên scheduler một thread |",
            "### Bẫy hay gặp",
            "- **Pipeline không tự đổi thread khi chưa có operator hoặc nguồn đổi thread.** Mặc định code chạy trên thread phát tín hiệu, trong WebFlux thường là event loop Netty hoặc thread của driver.",
          ],
          board: {
            title: "Thread nào chạy bước nào",
            highlight: "Thread nào",
            chips: ["publishOn", "subscribeOn", "parallel", "boundedElastic"],
            cards: [
              {
                title: "publishOn đổi thread từ chỗ nó trở xuống",
                diagram: {
                  kind: "flow",
                  steps: ["subscribeOn(boundedElastic): nguồn chạy trên boundedElastic", "doOnNext: \"truoc publishOn\"", "publishOn(parallel)", "doOnNext: \"sau publishOn\""],
                  ok: ["Trước publishOn", "boundedElastic-1"],
                  bad: ["Sau publishOn", "parallel-5"],
                  neutral: true,
                },
                code: `Flux.just(1)
    .doOnNext(i -> log("truoc publishOn"))
    .publishOn(Schedulers.parallel())
    .doOnNext(i -> log("sau publishOn"))
    .subscribeOn(Schedulers.boundedElastic())
    .blockLast();
// Đã chạy:
// [boundedElastic-1] truoc publishOn
// [parallel-5] sau publishOn`,
                takeaway: "subscribeOn ở cuối chuỗi vẫn đổi thread của nguồn",
              },
              {
                title: "Hai subscribeOn: cái gần nguồn thắng",
                diagram: {
                  kind: "pipe",
                  from: "subscribeOn(boundedElastic) gần nguồn",
                  via: "subscribeOn(parallel) phía sau",
                  to: "A và B đều chạy trên boundedElastic-1",
                  skipped: ["parallel"],
                  skippedLabel: "Không có tác dụng",
                },
                code: `Flux.just(1)
    .doOnNext(i -> log("A"))
    .subscribeOn(Schedulers.boundedElastic())
    .doOnNext(i -> log("B"))
    .subscribeOn(Schedulers.parallel())
    .blockLast();
// Đã chạy:
// [boundedElastic-1] A
// [boundedElastic-1] B`,
                takeaway: "Chỉ một subscribeOn có tác dụng",
              },
            ],
            conclusion: "**Kết luận:** muốn chạy nguồn blocking ở chỗ khác thì `subscribeOn`. Muốn phần xử lý phía sau chuyển sang thread khác thì `publishOn`.",
          },
          takeaway: {
            lines: [
              "`publishOn` ảnh hưởng các bước phía sau; `subscribeOn` ảnh hưởng nguồn, vị trí không quan trọng, cái gần nguồn nhất thắng.",
              "parallel cho CPU ngắn và cấm block; boundedElastic cho blocking.",
            ],
          },
          quiz: {
            question: "Chuỗi `Mono.fromCallable(jdbcCall).map(f).subscribeOn(boundedElastic())`. `jdbcCall` chạy trên thread nào?",
            options: ["Event loop của Netty", "Một thread của boundedElastic", "Thread main", "Một thread của parallel"],
            answer: 1,
            explain: "subscribeOn đổi thread lúc subscribe, nên nguồn (callable) chạy trên boundedElastic dù subscribeOn đứng cuối chuỗi. `map(f)` cũng chạy tiếp trên thread đó vì không có publishOn.",
          },
        },
      ],
    },
    {
      id: "errors",
      scene: "errors",
      title: "Phần 4: Xử lý lỗi, retry và timeout",
      intro: [
        "**Trong Reactor, lỗi là tín hiệu `onError` đi xuôi pipeline và kết thúc stream, nên dùng operator để phục hồi hoặc chuyển lỗi thay cho `try/catch` của code tuần tự.**",
        "### Ví dụ: một phép chia lỗi dừng cả stream",
        "```java\nvar stopped = reactor.core.publisher.Flux.just(1, 2, 0, 4)\n    .map(i -> 10 / i);\n\n// Bắt lỗi bên trong từng việc con nếu muốn bỏ phần tử lỗi.\nvar continued = reactor.core.publisher.Flux.just(1, 2, 0, 4)\n    .flatMap(i -> reactor.core.publisher.Mono.fromCallable(() -> 10 / i)\n        .onErrorResume(e -> reactor.core.publisher.Mono.empty()));",
        "Đã chạy thử: `Flux.just(1, 2, 0, 4).map(i -> 10 / i)` phát 10 rồi 5, sau đó báo `ArithmeticException: / by zero`. Phần tử 4 không được xử lý.",
        "Đã chạy thử: bắt lỗi bên trong `flatMap` với đầu vào 1, 2, 0, 4 cho `[10, 5, 2]`; phần tử gây lỗi bị bỏ qua.",
        "### Chọn operator xử lý lỗi",
        "| Operator | Khi nào dùng? | Tác dụng |\n|---|---|---|\n| `onErrorReturn(v)` | Có giá trị mặc định | Thay lỗi bằng `v` |\n| `onErrorResume(e -> mono)` | Cần fallback (phương án thay thế), như đọc cache | Chuyển sang Publisher khác, linh hoạt nhất |\n| `onErrorMap(e -> new X(e))` | Cần đổi loại lỗi | Ví dụ đổi lỗi kỹ thuật thành lỗi nghiệp vụ |\n| `timeout(d)` | Không muốn chờ tín hiệu quá lâu | Không có tín hiệu trong khoảng `d` thì phát `TimeoutException` và huỷ nguồn |\n| `retry(n)` | Muốn thử lại khi lỗi | Subscribe lại nguồn tối đa `n` lần; công việc lazy chạy lại cả lời gọi |",
        "### Retry có thời gian chờ tăng dần",
        "```java\nreactor.core.publisher.Mono<String> retried = reactor.core.publisher.Mono\n    .fromCallable(() -> java.nio.file.Files.readString(java.nio.file.Path.of(\"data.txt\")))\n    .subscribeOn(reactor.core.scheduler.Schedulers.boundedElastic())\n    .retryWhen(reactor.util.retry.Retry.backoff(3, java.time.Duration.ofMillis(100)));",
        "- **Backoff** (chờ lâu hơn sau mỗi lần thử lại) giảm việc gọi dồn. `Retry.backoff` còn có **jitter** (dao động ngẫu nhiên của thời gian chờ).",
        "### Bẫy hay gặp",
        "- **Bắt lỗi ngoài `flatMap` không làm stream gốc tiếp tục từ phần tử sau lỗi.** Muốn một phần tử lỗi không làm dừng cả Flux, đặt `onErrorResume` trong Publisher con như ví dụ.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Lỗi trong Reactor là tín hiệu onError và làm stream kết thúc. Em dùng onErrorReturn cho giá trị mặc định, onErrorResume để chuyển sang nguồn khác, còn onErrorMap để đổi loại lỗi. Timeout giới hạn thời gian không có tín hiệu, trong khi retry subscribe lại nguồn nên chạy lại công việc lazy. Retry.backoff thêm thời gian chờ tăng dần và jitter. Nếu muốn bỏ riêng phần tử lỗi, em bắt lỗi bên trong flatMap thay vì ngoài cả chuỗi.",
      ],
      board: {
        title: "Lỗi là tín hiệu, bắt bằng operator",
        highlight: "tín hiệu",
        chips: ["onErrorResume", "retry", "timeout", "Retry.backoff"],
        cards: [
          {
            title: "retry(2): tổng cộng 3 lần gọi",
            diagram: {
              kind: "flow",
              steps: ["Lần 1: lỗi", "retry: subscribe lại, lần 2: lỗi", "retry: subscribe lại, lần 3"],
              ok: ["Lần 3 thành công", "\"ok lan 3\""],
              bad: ["Vẫn lỗi sau 2 lần retry", "Lỗi cuối đi xuống subscriber"],
            },
            code: `Mono.fromCallable(() -> {
        int c = calls.incrementAndGet();
        if (c < 3) throw new IllegalStateException("loi " + c);
        return "ok lan " + c;
    })
    .retry(2)
    .block();
// Đã chạy: goi lan 1, goi lan 2, goi lan 3 -> "ok lan 3"`,
            takeaway: "retry(n) là n lần thử lại, cộng lần đầu",
          },
          {
            title: "timeout rồi fallback",
            diagram: {
              kind: "flow",
              steps: ["Service chậm 2 giây", "timeout(300 ms)", "onErrorResume"],
              ok: ["Trả fallback", "\"fallback vi TimeoutException\""],
              bad: ["Không có timeout", "Request treo 2 giây"],
            },
            code: `Mono.delay(Duration.ofSeconds(2)).map(x -> "cham")
    .timeout(Duration.ofMillis(300))
    .onErrorResume(e -> Mono.just("fallback vi " + e.getClass().getSimpleName()))
    .block();
// Đã chạy: fallback vi TimeoutException`,
            takeaway: "timeout trong Reactor huỷ nguồn, không chỉ bỏ chờ",
          },
        ],
        conclusion: "**Kết luận:** thứ tự hay dùng khi gọi service ngoài là `timeout` rồi `retryWhen(backoff)` rồi `onErrorResume` cho fallback. Đặt `timeout` trước `retry` để mỗi lần thử có giới hạn riêng.",
      },
      after: [
        "Khác với `CompletableFuture.orTimeout` (bài CompletableFuture, Phần 6) chỉ giải phóng bên chờ, `timeout` của Reactor gửi tín hiệu **cancel** ngược lên nguồn. Với WebClient, cancel đóng kết nối HTTP đang chờ.",
      ],
      takeaway: {
        lines: [
          "Lỗi kết thúc stream. Muốn bỏ qua từng phần tử lỗi thì bắt lỗi bên trong flatMap.",
          "`timeout` → `retryWhen(Retry.backoff(...))` → `onErrorResume` là bộ ba khi gọi service ngoài.",
        ],
      },
      trap: {
        title: "retry một lời gọi không idempotent",
        text: "Vì Reactor lazy, `retry` subscribe lại và **gọi lại thật** lời gọi tới service kia. Với `POST /payments` không có idempotency key, retry có thể trừ tiền hai lần. Chỉ retry thao tác idempotent, hoặc kèm khoá idempotency.",
      },
      quiz: {
        question: "`Mono.fromCallable(call).retry(3)` và `call` lỗi mọi lần. `call` được gọi tổng cộng bao nhiêu lần?",
        options: ["3", "4", "1", "Vô hạn"],
        answer: 1,
        explain: "Một lần đầu cộng 3 lần thử lại. Đã chạy `retry(2)`: gọi đủ 3 lần.",
      },
    },
    {
      id: "context",
      scene: "context",
      title: "Phần 5: ThreadLocal, MDC và Reactor Context",
      intro: [
        "**Reactor Context là map (tập cặp khoá và giá trị) bất biến gắn với subscription (lượt đăng ký nhận dữ liệu), giúp giữ dữ liệu request khi pipeline đổi thread.**",
        "### Ví dụ: không dựa vào ThreadLocal khi đổi thread",
        "```java\nThreadLocal<String> trace = new ThreadLocal<>();\ntrace.set(\"req-42\");\nvar wrong = reactor.core.publisher.Mono.just(1)\n    .publishOn(reactor.core.scheduler.Schedulers.parallel())\n    .doOnNext(i -> { String value = trace.get(); });\n\nvar right = reactor.core.publisher.Mono.just(1)\n    .publishOn(reactor.core.scheduler.Schedulers.parallel())\n    .flatMap(i -> reactor.core.publisher.Mono.deferContextual(\n        ctx -> reactor.core.publisher.Mono.just(ctx.<String>get(\"traceId\"))))\n    .contextWrite(reactor.util.context.Context.of(\"traceId\", \"req-42\"));",
        "### Vì sao ThreadLocal không còn đi theo request?",
        "- **ThreadLocal** (dữ liệu riêng của từng thread) phù hợp Spring MVC khi một request chạy trên một thread từ đầu tới cuối. `SecurityContextHolder`, transaction (giao dịch) và MDC (ngữ cảnh chẩn đoán gắn vào log) dựa vào cơ chế này, như bài Deadlock và ThreadLocal đã giải thích.",
        "- Trong WebFlux, request có thể bắt đầu trên event loop, tiếp tục trên thread của driver rồi sang `boundedElastic`.",
        "- Mỗi event loop còn phục vụ hàng nghìn request xen kẽ. ThreadLocal vừa không đi theo request, vừa có thể làm lộ dữ liệu của request khác.",
        "Đã chạy thử: đặt ThreadLocal là `req-42` trên `main`, rồi `publishOn(parallel())`; `doOnNext` đọc được `null` trên thread `parallel-1`.",
        "### Ghi và đọc Context",
        "- Ghi bằng `contextWrite(Context.of(\"traceId\", \"req-42\"))`; đọc bằng `Mono.deferContextual(ctx -> ...)`.",
        "- Context truyền từ dưới lên: đặt `contextWrite` ở cuối chuỗi thì các operator phía trên đọc được. Dữ liệu gắn với subscription, không gắn với thread.",
        "Đã chạy thử: dùng Context cùng `publishOn(parallel())` vẫn đọc được `req-42`.",
        "### Nối Context với MDC",
        "- Từ Reactor 3.5.3, `Hooks.enableAutomaticContextPropagation()` cùng thư viện Micrometer context-propagation tự chép giá trị từ Context sang ThreadLocal, như MDC, ở mỗi bước.",
        "- Với Spring Boot 3.2+, bật bằng cấu hình sau:",
        "```text\nspring.reactor.context-propagation=auto",
        "| Nhu cầu | Spring MVC dựa vào thread | WebFlux dựa vào Context |\n|---|---|---|\n| Security | `SecurityContextHolder` | `ReactiveSecurityContextHolder.getContext()`, trả Mono |\n| Transaction | Transaction gắn với ThreadLocal | `@Transactional` với R2DBC dùng `ReactiveTransactionManager`; transaction nằm trong Context |\n| MDC và tracing (theo dõi request) | Giá trị lưu trong ThreadLocal | Cần context propagation (truyền ngữ cảnh) để nối Context với ThreadLocal của MDC |",
        "### Bẫy hay gặp",
        "- **Không lấy security context reactive bằng `SecurityContextHolder`.** Dùng `ReactiveSecurityContextHolder.getContext()`.",
        "- **Không coi thread là danh tính request.** Thread có thể đổi giữa các bước và được nhiều request dùng xen kẽ.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> ThreadLocal gắn dữ liệu với thread, nhưng request WebFlux có thể đổi thread và dùng chung event loop với request khác. Em dùng Reactor Context vì nó bất biến và gắn với subscription. Em ghi bằng contextWrite ở phía dưới chuỗi, đọc phía trên bằng deferContextual. Security và transaction reactive của Spring cũng dùng Context. Với MDC, em dùng context propagation để nối giá trị từ Context sang ThreadLocal khi xử lý từng bước.",
      ],
      predict: {
        question: "Đặt `ThreadLocal` = \"req-42\" trên thread main, rồi chạy `Mono.just(1).publishOn(Schedulers.parallel()).doOnNext(i -> log(TL.get())).block()`. In ra gì?",
        options: ["req-42", "null", "Lỗi biên dịch", "Một giá trị của request khác"],
        answer: 1,
        explain: "Đã chạy: `[parallel-1] ThreadLocal = null`. publishOn chuyển bước doOnNext sang thread parallel-1, mà ThreadLocal của main không có ở đó.",
      },
      compare: [
        way(
          "ThreadLocal",
          `ThreadLocal<String> TL = new ThreadLocal<>();
TL.set("req-42");
Mono.just(1)
    .publishOn(Schedulers.parallel())
    .doOnNext(i -> log("ThreadLocal = " + TL.get()))
    .block();`,
          [
            ask("Đọc giá trị sau khi đổi thread", bad("Đã chạy: `[parallel-1] ThreadLocal = null`.")),
            ask("Event loop phục vụ request khác xen kẽ", bad("Giá trị còn sót trên thread có thể bị request khác đọc nhầm.")),
          ],
          "Gắn với thread, nên mất khi Reactor đổi thread.",
        ),
        way(
          "Reactor Context",
          `Mono.deferContextual(ctx -> Mono.just("Context = " + ctx.get("traceId")))
    .publishOn(Schedulers.parallel())
    .contextWrite(Context.of("traceId", "req-42"))
    .block();`,
          [
            ask("Đọc giá trị sau khi đổi thread", ok("Đã chạy: `Context = req-42`.")),
            ask("Event loop phục vụ request khác xen kẽ", ok("Mỗi subscription có Context riêng, không lẫn.")),
          ],
          "Gắn với subscription, đi theo request qua mọi thread.",
        ),
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "WebFlux đổi thread giữa các bước và một thread phục vụ nhiều request → ThreadLocal mất giá trị hoặc lẫn giá trị → dùng Reactor Context, và bật context propagation để MDC, tracing hoạt động.",
        ],
      },
      trap: {
        title: "Đọc SecurityContextHolder trong WebFlux",
        text: "`SecurityContextHolder.getContext().getAuthentication()` trong handler WebFlux thường trả `null` vì nó dựa vào ThreadLocal. Dùng `ReactiveSecurityContextHolder.getContext().map(SecurityContext::getAuthentication)`, hoặc nhận `Mono<Principal>` làm tham số của controller.",
      },
      quiz: {
        question: "Vì sao log trong app WebFlux mất `traceId` trong MDC ở giữa chuỗi xử lý?",
        options: [
          "Vì Logback không hỗ trợ Netty",
          "Vì MDC dựa vào ThreadLocal, mà chuỗi reactive đổi thread giữa các bước; cần Reactor Context và context propagation",
          "Vì traceId quá dài",
          "Vì WebFlux tắt log mặc định",
        ],
        answer: 1,
        explain: "MDC là ThreadLocal. Khi bước tiếp theo chạy trên thread khác, giá trị không đi theo. Reactor Context gắn với subscription; context propagation chép nó sang MDC ở mỗi bước.",
      },
    },
    {
      id: "vs-virtual-threads",
      scene: "vs-virtual-threads",
      senior: true,
      title: "Phần 6: WebFlux hay virtual thread?",
      intro: [
        "**Virtual thread (thread nhẹ do JVM quản lý) giữ cách viết tuần tự khi chờ I/O, còn WebFlux dùng pipeline non-blocking; cả hai giảm việc giữ platform thread chỉ để chờ.**",
        "### Ví dụ: bật virtual thread cho Spring MVC",
        "```text\nspring.threads.virtual.enabled=true",
        "- Từ Spring Boot 3.2+, cấu hình này cho Tomcat xử lý mỗi request trên một virtual thread.",
        "- Từ Java 21, khi virtual thread chờ I/O có hỗ trợ nhả thread, JVM gỡ nó khỏi **carrier thread** (platform thread đang chạy nó). Code vẫn chờ theo cách tuần tự nhưng chi phí giữ thread thấp hơn nhiều (bài Deadlock, ThreadLocal & Virtual Threads, Phần 5 và 6).",
        "### So sánh trên cùng ứng dụng",
        "Đã chạy thử: so endpoint MVC `Thread.sleep(100)` với WebFlux `Mono.delay(100 ms)` trên cùng app.",
        "Đã chạy thử: với 200 client đồng thời, MVC thread thường (pool 200) đạt 1244 tới 1276 request/giây; MVC virtual thread đạt 1107 tới 1243; WebFlux đạt 1146 tới 1593. Các kết quả ngang nhau vì pool 200 thread vẫn đủ cho 200 client.",
        "Đã chạy thử: với 1000 client đồng thời, MVC thread thường đạt 1691 tới 1851 request/giây, p50 khoảng 520 ms; MVC virtual thread đạt 2168 tới 2362, p50 khoảng 330 ms; WebFlux đạt 2863 tới 3123, p50 từ 190 tới 256 ms.",
        "- Ở mức 1000 request cùng lúc, MVC pool 200 thread phải xếp hàng chờ thread. Virtual thread và WebFlux không gặp hàng chờ do trần pool thread thường này.",
        "- Client tạo tải chạy cùng laptop M1 Pro 8 core nên tranh CPU với server. Số tuyệt đối ở tải cao bị chính client giới hạn; nên nhìn xu hướng, không coi đây là năng lực cố định của từng mô hình.",
        "### Chọn theo nhu cầu, không theo tên công nghệ",
        "| Nhu cầu | MVC với virtual thread | WebFlux |\n|---|---|---|\n| Service CRUD (tạo, đọc, sửa, xoá) gọi DB và API | Hợp phần lớn trường hợp; giữ JDBC, JPA, `RestClient` và ThreadLocal | Cần thư viện non-blocking toàn tuyến |\n| Đọc code và debug | Code tuần tự quen thuộc, stack trace (chuỗi lời gọi khi lỗi) dễ đọc; đội biết MVC dùng được ngay | Reactor khó học hơn, stack trace nhiều frame operator; ThreadLocal không dùng trực tiếp, test cần `StepVerifier` |\n| Streaming (truyền dữ liệu liên tục) | Không phải lý do chính để chọn mô hình này | Hợp SSE, WebSocket, Flux vô hạn và nhu cầu backpressure |\n| Ghép nhiều nguồn bất đồng bộ | Viết bằng code tuần tự quen thuộc | Operator `zip`, `merge`, `timeout`, `retry` mô tả việc ghép và chính sách xử lý theo kiểu khai báo |\n| Gateway (cổng chuyển tiếp request) | Tuỳ hệ thống | Spring Cloud Gateway bản gốc chạy trên WebFlux |\n| Hệ thống đã reactive toàn tuyến | Không cần đổi chỉ để theo công nghệ | Hợp khi đã dùng R2DBC, Mongo reactive |",
        "### Bẫy hay gặp",
        "- **Virtual thread vẫn có pinning (bị ghim vào carrier).** Trên Java 21 tới 23, blocking bên trong `synchronized` gây pinning. JDK 24 với JEP 491 sửa phần lớn trường hợp này, nhưng vẫn còn khi gọi native (mã ngoài JVM) hoặc trong khởi tạo class.",
        "- **Đổi mô hình thread không làm DB pool lớn hơn.** Chỉ có 10 connection thì vẫn chỉ chạy được 10 query cùng lúc, dù dùng MVC hay WebFlux.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Virtual thread và WebFlux cùng giảm việc giữ platform thread trong lúc chờ I/O, nhưng virtual thread giữ code tuần tự còn WebFlux dùng pipeline. Với service CRUD đang dùng JPA, em ưu tiên MVC với virtual thread vì giữ được thư viện và cách debug quen thuộc. Em chọn WebFlux khi cần streaming, backpressure, gateway hoặc hệ thống đã reactive toàn tuyến. Em vẫn kiểm tra pinning theo phiên bản JDK và giới hạn DB pool, vì thêm thread không làm tăng số connection. Khi đọc benchmark, em nhìn điều kiện tạo tải và xu hướng thay vì coi số đo trên một laptop là kết luận chung.",
      ],
      drill: {
        choices: ["MVC + virtual thread", "WebFlux"],
        items: [
          { q: "Service CRUD đơn hàng, dùng JPA và gọi 2 API nội bộ, tải tăng làm Tomcat hết 200 thread", a: "MVC + virtual thread", why: "Giữ nguyên code và JPA, chỉ bật một property. Viết lại sang WebFlux phải bỏ JPA và học Reactor." },
          { q: "Đẩy giá chứng khoán cho 50.000 client qua SSE, client chậm thì chỉ cần giá mới nhất", a: "WebFlux", why: "Streaming dài với Flux và backpressure (`onBackpressureLatest`) là điểm mạnh của reactive." },
          { q: "API gateway định tuyến, rate limit cho hàng chục service", a: "WebFlux", why: "Gateway gần như chỉ chuyển tiếp I/O cho rất nhiều kết nối. Spring Cloud Gateway bản gốc chạy trên WebFlux (nay có thêm biến thể Server MVC)." },
          { q: "Đội 5 người, chưa ai dùng Reactor, cần ra tính năng nhanh, app chủ yếu chờ DB", a: "MVC + virtual thread", why: "Lợi ích về số request đồng thời gần tương đương, chi phí học và debug thấp hơn nhiều." },
          { q: "Ghép kết quả của 5 service, mỗi cái có timeout, retry có backoff và fallback riêng, cả hệ thống đã dùng WebClient và R2DBC", a: "WebFlux", why: "Đã reactive từ đầu tới cuối, và operator của Reactor mô tả timeout, retry, fallback rất gọn." },
        ],
        summary: "Code CRUD chờ I/O: virtual thread cho cùng lợi ích với code đơn giản. Streaming, backpressure, gateway, hệ thống đã reactive: WebFlux.",
      },
      takeaway: {
        lines: [
          "Virtual thread và WebFlux cùng giải bài \"thread bị giữ khi chờ I/O\". Virtual thread giữ code tuần tự; WebFlux đổi sang pipeline.",
          "Chọn WebFlux khi cần streaming, backpressure, hoặc đã reactive toàn tuyến. Còn lại, MVC với virtual thread thường là lựa chọn đơn giản hơn.",
        ],
      },
      trap: {
        title: "Bật virtual thread rồi nghĩ DB hết là nút thắt",
        text: "Virtual thread cho phép hàng nghìn request cùng chờ, nhưng HikariCP vẫn chỉ có số connection đã cấu hình. Hàng nghìn virtual thread sẽ xếp hàng ở pool, và có thể đè database nếu tăng pool bừa. Giới hạn đồng thời ở pool hoặc bằng `Semaphore`, không ở số thread.",
      },
      quiz: {
        question: "Lý do hợp lý nhất để giữ WebFlux thay vì chuyển sang MVC với virtual thread là gì?",
        options: [
          "WebFlux luôn nhanh hơn cho mọi request",
          "Service cần streaming dài (SSE) với backpressure và đã dùng WebClient, R2DBC toàn tuyến",
          "Muốn dùng JPA với lazy loading",
          "Muốn dùng ThreadLocal cho SecurityContext",
        ],
        answer: 1,
        explain: "Streaming và backpressure là điểm mạnh riêng của reactive. JPA và ThreadLocal lại là lý do nghiêng về MVC. WebFlux không làm từng request nhanh hơn.",
      },
    },
  ],
  modelAnswer:
    "Spring MVC chạy thread-per-request, nên khi request chủ yếu chờ DB hay API khác thì thread bị giữ, và pool 200 thread trở thành trần dù CPU còn rảnh. WebFlux chạy trên Netty với vài thread event loop, bằng số core, và không thread nào được chờ: I/O non-blocking, code viết bằng Mono cho 0 hoặc 1 phần tử và Flux cho nhiều phần tử. Reactor là lazy, không subscribe thì không chạy; map cho biến đổi đồng bộ, flatMap khi bước sau trả Mono, flatMap không giữ thứ tự, cần thứ tự thì concatMap. Backpressure là subscriber request n phần tử để không bị ngập. Bẫy lớn nhất là gọi blocking như JDBC, Thread.sleep hay block trong event loop: em đã đo một endpoint sleep 100 ms trên máy 8 core chỉ còn 75 request mỗi giây và kéo chậm cả endpoint khác; nếu buộc phải gọi blocking thì em bọc fromCallable với subscribeOn boundedElastic và bật BlockHound trong test. ThreadLocal và MDC không đi theo request nên em dùng Reactor Context. Với Java 21, nếu service là CRUD dùng JPA thì em chọn MVC với virtual thread cho đơn giản; WebFlux em dành cho streaming, gateway, hay hệ thống đã reactive toàn tuyến.",
  cards: [
    { q: "Vấn đề của thread-per-request khi request chủ yếu chờ I/O?", a: "Thread bị giữ trong lúc chờ, nên số thread trong pool (Tomcat mặc định 200) thành trần số request đồng thời dù CPU còn rảnh." },
    { q: "Netty trong WebFlux có bao nhiêu thread event loop?", a: "Mặc định bằng số core (tối thiểu 4). Đã đếm trên máy 8 core: 8 thread reactor-http-nio." },
    { q: "Mono khác Flux?", a: "Mono phát 0 hoặc 1 phần tử, Flux phát 0 tới N phần tử. Cả hai kết thúc bằng onComplete hoặc onError." },
    { q: "\"Reactor lazy\" nghĩa là gì? Ngoại lệ hay gặp?", a: "Không subscribe thì không chạy. `Mono.just(x)` tính x ngay khi tạo; muốn trì hoãn dùng `fromCallable` hoặc `defer`." },
    { q: "map khác flatMap khác concatMap?", a: "map: hàm trả giá trị thường. flatMap: hàm trả Mono/Flux, các việc con chạy đồng thời (không tự tạo thread), không giữ thứ tự. concatMap: như flatMap nhưng tuần tự, giữ thứ tự." },
    { q: "Backpressure là gì?", a: "Subscriber gọi `request(n)` để nói chỉ nhận thêm n phần tử. Nguồn không chậm lại được thì chọn onBackpressureBuffer, Drop hoặc Latest." },
    { q: "Gọi Thread.sleep(100) trong controller WebFlux trên máy 8 core thì sao?", a: "Trần khoảng 8 × 10 = 80 request/giây (đã đo 75), và các endpoint khác dùng chung event loop cũng bị chậm theo." },
    { q: "Bắt buộc gọi code blocking trong WebFlux thì làm gì?", a: "`Mono.fromCallable(...).subscribeOn(Schedulers.boundedElastic())`, và bật BlockHound trong test để bắt chỗ còn sót." },
    { q: "publishOn khác subscribeOn?", a: "publishOn đổi thread cho các bước phía sau nó. subscribeOn đổi thread của nguồn, vị trí không quan trọng, cái gần nguồn nhất thắng." },
    { q: "retry(2) gọi nguồn tối đa bao nhiêu lần?", a: "3 lần: lần đầu cộng 2 lần thử lại. Chỉ retry thao tác idempotent." },
    { q: "Vì sao MDC và SecurityContextHolder không chạy đúng trong WebFlux?", a: "Chúng dựa vào ThreadLocal, mà chuỗi reactive đổi thread. Dùng Reactor Context, ReactiveSecurityContextHolder, và context propagation cho MDC." },
    { q: "Khi nào chọn WebFlux thay vì MVC với virtual thread?", a: "Streaming (SSE, WebSocket), cần backpressure, gateway, hoặc đã reactive toàn tuyến. Service CRUD dùng JPA thì virtual thread đơn giản hơn." },
  ],
};
