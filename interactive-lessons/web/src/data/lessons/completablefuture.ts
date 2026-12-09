import timeline from "../timelines/completablefuture.json";
import type { Lesson, Scene } from "../types";

// Measured on JDK 21 (8 CPUs); times vary by a few ms between runs.
export const completablefuture: Lesson = {
  slug: "completablefuture",
  crumb: "CompletableFuture",
  // Per-scene clips cut by `video-kit/pipeline.py <project> publish`, which also rewrites videoVersion.
  // dash.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 05_completable_future), not part of the HyperFrames render: re-copy it after a publish.
  videoDir: "/videos/completable-future",
  videoVersion: "86bc8578",
  scenes: timeline as Scene[],
  title: "CompletableFuture: gọi song song, timeout và fallback",
  subtitle:
    "Một ví dụ xuyên suốt: trang \"Tài khoản của tôi\" lấy dữ liệu từ profile-service và order-service. Gọi song song, nối bước, gộp kết quả, xử lý khi một service lỗi hoặc chậm.",
  openingQuiz: {
    question: "Trang \"Tài khoản của tôi\" cần thông tin khách (profile-service, 300 ms) và đơn hàng gần đây (order-service, 500 ms). Hai lời gọi không cần nhau. Gọi cùng lúc rồi gộp bằng thenCombine thì khách chờ khoảng bao lâu?",
    options: ["800 ms (tổng)", "khoảng 500 ms (việc chậm nhất)", "300 ms", "1000 ms"],
    answer: 1,
    explain: "Đã đo: tuần tự 822 ms, song song 503 ms. Song song thì chờ việc chậm nhất chứ không phải tổng.",
  },
  roadmap: [
    "Chặng 1: Future chỉ biết chờ; supplyAsync chạy trên commonPool, vì sao I/O cần executor riêng.",
    "Chặng 2: thenApply, thenCompose, thenCombine; allOf và anyOf.",
    "Chặng 3: xử lý lỗi, timeout, join vs get, và dashboard gộp 2 service có fallback.",
  ],
  sections: [
    {
      id: "why",
      title: "Phần 1: Vì sao cần CompletableFuture",
      scene: "why",
      intro: [
        "**`CompletableFuture` là công cụ có từ Java 8 để chạy việc bất đồng bộ (không bắt bên gọi chờ ngay), nối các bước, gộp kết quả và xử lý lỗi theo chuỗi.** Trong bài, gọi tắt là CF.",
        "### Ví dụ: trang Tài khoản gọi hai service",
        "Trang **\"Tài khoản của tôi\"** trong app bán hàng cần thông tin khách từ profile-service và đơn hàng gần đây từ order-service. Hai lời gọi không cần kết quả của nhau.",
        "```java\nvar profile = profileClient.get(id);\nvar orders = orderClient.recent(id);",
        "- Gọi tuần tự: thread chờ profile xong rồi mới gọi order, nên thời gian chờ là tổng hai lời gọi.",
        "Đã chạy thử: profile-service mất khoảng 300 ms, order-service khoảng 500 ms; gọi tuần tự đo được 822 ms.",
        "### Chạy việc rồi nối bước khi có kết quả",
        "```java\nCompletableFuture<Void> done = CompletableFuture\n    .supplyAsync(() -> loadUser(42))\n    .thenApply(User::name)\n    .thenAccept(System.out::println);\n// Thread gọi có thể làm việc khác trước khi cần kết quả.",
        "- **`supplyAsync(fn)`**: gửi hàm sang thread khác và trả CF ngay, chưa cần chờ kết quả.",
        "- **`thenApply(fn)`**: biến đổi kết quả, ở đây đổi user thành tên.",
        "- **`thenAccept(action)`**: dùng kết quả nhưng không trả giá trị, ở đây là in tên.",
        "- **`thenRun(action)`**: chạy tiếp một việc không cần kết quả của bước trước.",
        "Đã chạy thử: với `loadUser` ngủ 100 ms, dòng `main chạy tiếp, chưa chờ` xuất hiện trước `loadUser chạy trên ForkJoinPool.commonPool-worker-1` và `An`. Thread `main` không bị chặn; trong lần chạy này, các bước chạy trên thread khác khi tới lượt.",
        "### Future khác CompletableFuture ở đâu?",
        "**`Future`** là đối tượng giữ kết quả sẽ có trong tương lai, có từ Java 5. Nó gửi việc chạy song song được, nhưng lấy kết quả bằng `get()` sẽ chặn thread gọi nếu việc chưa xong.",
        "| Khả năng | Future | CompletableFuture |\n|---|---|---|\n| Gửi việc chạy song song | Có | Có |\n| Lấy kết quả bằng cách chờ | `get()` | Có, nhưng không cần chờ ở từng bước |\n| Dặn việc tiếp theo khi xong | Không có API nối chuỗi | `thenApply`, `thenAccept`, `thenRun` |\n| Gộp kết quả nhiều việc | Không có API gộp | Có |\n| Xử lý lỗi theo chuỗi | Không có API nối xử lý lỗi | Có |",
        "Future giống **tờ phiếu số** ở quán cà phê: bạn đứng ở quầy canh tới lượt. CF giống **máy rung báo** kèm lời dặn \"có cà phê thì mang ra bàn 5, thêm đá\": bạn làm việc khác, các bước sau tự chạy khi bước trước xong.",
        "### Liên hệ với Stream và Optional",
        "| Cách nối CF | Cách tương tự | Ý nghĩa |\n|---|---|---|\n| `thenApply` | `map` | Biến đổi giá trị bên trong |\n| `thenCompose` | `flatMap` | Bước sau trả CF, kết quả được làm phẳng thay vì lồng CF |",
        "Cách chọn từng method được giải thích bằng ví dụ cụ thể (Phần 3).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> `CompletableFuture` có từ Java 8, giúp chạy việc bất đồng bộ và mô tả các bước tiếp theo khi có kết quả. `Future` chạy song song được nhưng lấy kết quả bằng `get()` có thể chặn thread, không có API nối chuỗi hay gộp kết quả. Với CF, tôi dùng `supplyAsync` để gửi việc, `thenApply` để đổi giá trị và `thenAccept` để dùng kết quả. Tôi nối các bước trước, thay vì đứng chờ sau từng lời gọi.",
      ],
      quiz: {
        question: "Hạn chế chính của Future so với CompletableFuture?",
        options: ["Future không chạy song song được", "Future chỉ chờ bằng get() chặn thread, không lắp chuỗi, không gộp, không xử lý lỗi theo chuỗi", "Future không trả kết quả", "Future chỉ có từ Java 21"],
        answer: 1,
        explain: "CompletableFuture bổ sung thenApply, thenCompose, thenCombine, exceptionally, timeout...",
      },
    },
    {
      id: "executor",
      senior: true,
      title: "Phần 2: supplyAsync và executor riêng",
      scene: "pool",
      intro: [
        "**Executor là nơi nhận và phân việc cho thread; truyền executor riêng cho `supplyAsync` giúp lời gọi I/O không chiếm hết pool dùng chung.** **Pool** là nhóm thread được dùng lại, còn **I/O** (nhập/xuất) ở đây là gọi HTTP hoặc query DB.",
        "### Ví dụ: tách lời gọi order khỏi commonPool",
        "```java\n// Không truyền executor: dùng cơ chế mặc định của CompletableFuture.\nvar shared = CompletableFuture.supplyAsync(() -> orderClient.recent(id));\n\n// ioPool là executor riêng, có kích thước phù hợp và queue giới hạn.\nvar isolated = CompletableFuture.supplyAsync(\n    () -> orderClient.recent(id), ioPool);",
        "### Vì sao commonPool dễ bị việc chờ mạng chiếm hết?",
        "- `supplyAsync` không truyền executor thường dùng `ForkJoinPool.commonPool()`, pool dùng chung trong **JVM** (máy ảo Java).",
        "- Parallel stream, thư viện dùng pool này và các lời gọi `supplyAsync` mặc định cùng tranh thread.",
        "- Mức **parallelism** (số worker mục tiêu) mặc định là số CPU trừ 1, phù hợp việc tính toán thuần CPU. Với `parallelStream`, thread gọi còn làm một phần để tổng số thread làm việc vừa số core.",
        "- Task I/O đứng chờ nhưng vẫn giữ thread, nên task khác không có thread để chạy. Trang Tài khoản gọi hai service cho mỗi request; lúc cao điểm, các lời gọi chờ mạng có thể chiếm hết pool.",
        "Đã chạy thử: máy 8 CPU in `parallelism = 7, CPU = 8`. Với 14 task cùng chờ 1 giây, commonPool mất 2022 ms qua 2 đợt; pool riêng 20 thread mất 1053 ms.",
        "Hình dung commonPool là **căn bếp chung của cả tòa nhà**, với bảy đầu bếp trong ví dụ trên. Tính toán là nấu ăn, còn I/O là đứng cửa chờ nhà cung cấp giao hàng. Cả bảy cùng chờ thì cả tòa nhà không ai được nấu.",
        "- Với I/O, luôn truyền executor riêng có kích thước phù hợp và **queue** (hàng đợi task) có giới hạn.",
        "### Method có Async và không có Async",
        "```java\nvar direct = profileCf.thenApply(p -> p.firstName());\nvar scheduled = profileCf.thenApplyAsync(p -> p.firstName(), ioPool);",
        "| Cách viết | Thread chạy bước tiếp theo |\n|---|---|\n| `thenApply(fn)` và các method không có `Async` | Không tự chuyển thread; có thể chạy trên thread hoàn thành bước trước, hoặc thread gọi khi bước trước đã xong |\n| `thenApplyAsync(fn, executor)` | Gửi bước đó cho executor được chỉ định |",
        "- Bước xử lý nặng cần executor phù hợp: dùng dạng `...Async(fn, executor)` thay vì giữ thread đang hoàn thành bước trước.",
        "Đã chạy thử: `completedFuture(1).thenApply(...)` in `thenApply chạy trên main`.",
        "### Bẫy hay gặp",
        "- **Container ít CPU có thể tạo thread mới cho từng task.** Khi commonPool có parallelism nhỏ hơn 2, như máy 1 hoặc 2 CPU với cấu hình mặc định, CF không dùng commonPool mà tạo thread mới cho mỗi task. Tải cao có thể làm số thread tăng không giới hạn, nên vẫn cần executor riêng.",
        "Đã chạy thử: JDK 21 với `-XX:ActiveProcessorCount=2` in `parallelism=1`, task chạy trên `Thread-0`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> `supplyAsync` không truyền executor thường dùng commonPool, vốn dùng chung cả JVM và phù hợp tính toán CPU. Lời gọi HTTP hoặc DB giữ thread trong lúc chờ, nên có thể làm cạn pool và ảnh hưởng việc khác. Tôi truyền executor riêng có kích thước phù hợp và queue giới hạn cho I/O. Các method không có `Async` không tự đổi thread; bước nặng cần dạng `Async` với executor phù hợp.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "commonPool chỉ có số CPU trừ 1 thread, dùng chung cả JVM → task I/O giữ thread mà không dùng CPU → vài task chậm chặn mọi người.",
          "Vì vậy việc I/O luôn truyền executor riêng có queue giới hạn.",
        ],
      },
      quiz: {
        question: "supplyAsync(task) không truyền executor chạy ở đâu?",
        options: ["Thread mới mỗi lần", "ForkJoinPool.commonPool(), dùng chung cả JVM", "Thread main", "Executor của Tomcat"],
        answer: 1,
        explain: "Đã in tên thread: ForkJoinPool.commonPool-worker-N; parallelism 7 trên máy 8 CPU.",
      },
    },
    {
      id: "then",
      title: "Phần 3: thenApply, thenCompose, thenCombine",
      scene: "chain",
      intro: [
        "**`thenApply`, `thenCompose` và `thenCombine` nối hoặc gộp các bước mà không cần chờ lấy kết quả ở giữa chuỗi.** Chọn theo hai câu hỏi: bước sau có cần kết quả bước trước không, và nó trả giá trị thường hay CF?",
        "### Ví dụ: thenApply đổi Profile thành lời chào",
        "```java\nCompletableFuture<String> greetingCf = profileCf\n    .thenApply(p -> \"Xin chào, \" + p.firstName());",
        "- `thenApply(fn)` dùng hàm thường để biến đổi kết quả đã có, không gọi service khác trong ví dụ này. Có `Profile` của An thì ghép thành lời chào \"Xin chào, An\".",
        "### thenCompose: bước sau cần kết quả và trả CF",
        "App chỉ biết số điện thoại, nên phải hỏi profile-service lấy `customerId` rồi mới gọi order-service theo ID đó.",
        "```java\nvar ordersCf = profileCf.thenCompose(\n    p -> orderClient.recentAsync(p.customerId()));",
        "- `thenCompose(fn)` dùng khi bước sau phụ thuộc kết quả bước trước và cũng là lời gọi bất đồng bộ.",
        "### Vì sao không thay thenCompose bằng thenApply?",
        "Giả sử `loadOrders(user)` trả `CompletableFuture<Integer>`, tức CF chứa số đơn hàng. Dùng `thenApply` sẽ giữ nguyên CF bên trong, còn `thenCompose` làm phẳng nó.",
        "```java\nCompletableFuture<CompletableFuture<Integer>> nested =\n    profileCf.thenApply(user -> loadOrders(user));\nCompletableFuture<Integer> flat =\n    profileCf.thenCompose(user -> loadOrders(user));",
        "Đã chạy thử: `nested.join()` trả một `CompletableFuture`, chưa phải số; `flat.join() = 3`.",
        "### thenCombine: gộp hai việc độc lập",
        "Nếu token đăng nhập đã có `customerId`, profile và order không cần chờ nhau. Gửi cả hai việc đi trước rồi ghép thành trang Tài khoản.",
        "```java\nvar profileCf = CompletableFuture.supplyAsync(\n    () -> profileClient.get(customerId), ioPool);\nvar ordersCf = CompletableFuture.supplyAsync(\n    () -> orderClient.recent(customerId), ioPool);\nvar pageCf = profileCf.thenCombine(ordersCf, AccountPage::new);",
        "- `thenCombine(other, fn)` chỉ gộp kết quả, **không tự khởi chạy** task. Hai lời gọi chạy song song vì đã gửi cả hai qua `supplyAsync` trước khi gộp.",
        "Đã chạy thử: hai việc 300 ms và 500 ms gộp xong sau 517 ms, không phải tổng 800 ms.",
        "Giống gọi hai quán đặt món cùng lúc, rồi đợi cả hai giao để dọn bàn. Nếu đợi quán đầu giao xong mới gọi quán sau, việc dọn chung một bàn không làm hai đơn chạy song song.",
        "### Chọn method nào?",
        "| Method | Quan hệ giữa các bước | Giá trị hàm trả về |\n|---|---|---|\n| `thenApply` | Đổi kết quả bước trước | Giá trị thường |\n| `thenCompose` | Bước sau cần kết quả bước trước | CF, được làm phẳng |\n| `thenCombine` | Gộp hai CF độc lập | Giá trị ghép từ hai kết quả |",
        "### Bẫy hay gặp",
        "- **Dùng thenCompose cho việc độc lập làm mất song song.** Chỉ khởi chạy việc sau trong callback thì nó phải chờ việc trước.",
        "- **Gọi join() giữa chuỗi chặn thread của pool.** `join()` là chờ lấy kết quả, không phải nối bước (Phần 7).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi dùng `thenApply` khi chỉ đổi kết quả bằng một hàm trả giá trị thường. Nếu bước sau cần kết quả bước trước và trả CF, tôi dùng `thenCompose` để tránh CF lồng nhau. Hai việc độc lập thì gửi cả hai đi trước rồi gộp bằng `thenCombine`. `thenCombine` không tự chạy task, còn `join()` giữa chuỗi sẽ chặn thread.",
      ],
      board: {
        "title": "Nối bước: thenApply, thenCompose, thenCombine",
        "highlight": "thenCompose",
        "chips": [
          "Bước sau cần bước trước: thenCompose",
          "Hai việc độc lập: thenCombine"
        ],
        "cards": [
          {
            "title": "Làm phẳng CF lồng nhau",
            "diagram": {
              "kind": "pipe",
              "from": "user",
              "via": "thenCompose",
              "to": "CompletableFuture<Integer>",
              "skipped": [
                "thenApply"
              ],
              "skippedLabel": "Ra CF lồng CF"
            },
            "notes": [
              "`thenApply` với hàm trả CF cho ra `CompletableFuture<CompletableFuture<Integer>>`. Đã chạy: `flat.join() = 3`."
            ],
            "code": "CompletableFuture<Integer> flat =\n    userCf.thenCompose(u -> loadOrders(u));",
            "takeaway": "Bước sau là async thì dùng thenCompose"
          },
          {
            "title": "Hai việc song song",
            "diagram": {
              "kind": "hub",
              "inputs": [
                {
                  "label": "việc 1: 300 ms"
                },
                {
                  "label": "việc 2: 500 ms"
                }
              ],
              "center": "thenCombine",
              "rulesTitle": "Đã đo",
              "rules": [
                "Cả hai đã submit trước khi gộp",
                "Gộp lại hết 517 ms"
              ]
            },
            "notes": [
              "Dùng `thenCompose` cho hai việc độc lập sẽ biến chúng thành tuần tự."
            ],
            "takeaway": "Độc lập thì thenCombine"
          }
        ],
        "conclusion": "**Kết luận:** chọn method theo việc sau có cần kết quả việc trước hay không."
      },
      widget: "cf-then",
      widgetTitle: "Chọn method",
      quiz: {
        question: "Lấy user rồi mới biết gọi order theo customerId: dùng method nào?",
        options: ["thenCombine", "thenCompose", "allOf", "anyOf"],
        answer: 1,
        explain: "Bước 2 cần kết quả bước 1 và cũng async: thenCompose. Nếu độc lập thì thenCombine để chạy song song.",
      },
    },
    {
      id: "allof",
      title: "Phần 4: allOf và anyOf",
      scene: "allany",
      intro: [
        "**`allOf` đợi tất cả CF hoàn thành, còn `anyOf` lấy lần hoàn thành đầu tiên, để phối hợp nhiều lời gọi mà không gộp từng cặp bằng `thenCombine`.**",
        "### Ví dụ: trang chủ cần dữ liệu từ ba service",
        "Trang chủ cần banner khuyến mãi, voucher của khách và gợi ý sản phẩm. Ba lời gọi độc lập đã được khởi chạy; `thenCombine` chỉ gộp hai việc mỗi lần, còn `allOf` nhận cả ba.",
        "```java\nCompletableFuture<Void> ready = CompletableFuture.allOf(\n    bannerCf, voucherCf, recommendationsCf);\nvar homeCf = ready.thenApply(ignored -> new HomePage(\n    bannerCf.join(), voucherCf.join(), recommendationsCf.join()));",
        "- `allOf` trả `CompletableFuture<Void>`, không chứa danh sách kết quả.",
        "- Khi `ready` thành công, các CF đầu vào đều đã xong. `join()` từng CF trong bước sau lấy kết quả ngay, không phải chờ thêm.",
        "Đã chạy thử: ba việc giả lập banner, voucher và gợi ý mất 200, 400, 600 ms; `allOf` xong sau 686 ms, xấp xỉ việc lâu nhất.",
        "### anyOf: dùng nguồn phí giao hàng trả trước",
        "```java\nCompletableFuture<Object> firstQuoteCf =\n    CompletableFuture.anyOf(shippingReplicaA, shippingReplicaB);",
        "- Dùng khi nhiều nguồn trả cùng một thứ, như hai bản sao của dịch vụ vận chuyển. Nguồn nào hoàn thành trước thì dùng kết quả của nguồn đó.",
        "Đã chạy thử: nguồn nhanh trả về sau 225 ms.",
        "### So sánh allOf và anyOf",
        "| Method | Khi nào hoàn thành? | Kết quả | Nếu đầu vào lỗi |\n|---|---|---|---|\n| `allOf` | Sau khi tất cả hoàn thành | `Void`, tự lấy kết quả từ từng CF | Chờ tất cả rồi lỗi nếu có CF lỗi |\n| `anyOf` | Khi một CF hoàn thành đầu tiên | Kết quả của CF đó, có kiểu `Object` | Lỗi nếu CF hoàn thành đầu tiên bị lỗi |",
        "### Bẫy hay gặp",
        "- **Một ô lỗi có thể làm cả trang chủ lỗi.** Nếu CF gợi ý sản phẩm lỗi mà chưa được xử lý, `allOf` cũng lỗi sau khi chờ các CF còn lại.",
        "- **anyOf không phải chọn kết quả thành công đầu tiên.** Kết quả đầu tiên có thể là lỗi.",
        "- **Muốn ô nào hỏng chỉ ô đó trống, phải xử lý từng CF trước khi gộp.** `exceptionally` trả giá trị thay thế khi lỗi (Phần 5).",
        "```java\nvar safeVouchers = voucherCf.exceptionally(ex -> List.of());\nvar safeRecommendations = recommendationsCf.exceptionally(ex -> List.of());\nvar safeBanner = bannerCf.exceptionally(ex -> \"\");\nvar ready = CompletableFuture.allOf(\n    safeBanner, safeVouchers, safeRecommendations);\nvar homeCf = ready.thenApply(ignored -> new HomePage(\n    safeBanner.join(), safeVouchers.join(), safeRecommendations.join()));",
        "Trong ví dụ sửa, banner có kiểu `String`, voucher và gợi ý có kiểu danh sách; mỗi CF trả giá trị rỗng đúng kiểu nếu lỗi.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> `allOf` chờ tất cả CF nhưng trả `CompletableFuture<Void>`, nên tôi lấy kết quả từ từng CF sau khi bước gộp thành công. `anyOf` dùng lần hoàn thành đầu tiên, kể cả khi đó là lỗi. Một CF lỗi làm `allOf` lỗi sau khi chờ tất cả. Nếu một phần dữ liệu là tùy chọn, tôi gắn xử lý lỗi cho CF đó trước khi gộp để không làm hỏng cả trang.",
      ],
      quiz: {
        question: "allOf(f1, f2, f3) trả về kiểu gì?",
        options: ["CompletableFuture<List<T>>", "CompletableFuture<Void>", "List<T>", "CompletableFuture<Object>"],
        answer: 1,
        explain: "Nên phải join() từng CF để lấy kết quả; lúc đó không chặn vì tất cả đã xong.",
      },
    },
    {
      id: "errors",
      title: "Phần 5: Xử lý lỗi",
      scene: "errors",
      intro: [
        "**Xử lý lỗi trong CF là chọn trả giá trị thay thế, đổi kết quả hoặc để lỗi đi tiếp, để từng phần của trang phản ứng đúng khi service hỏng.** **Fallback** (giá trị thay thế khi lỗi) chỉ phù hợp khi nghiệp vụ cho phép thiếu dữ liệu đó.",
        "### Ví dụ: voucher hỏng thì trang vẫn mở",
        "Lúc 20h, voucher-service sập nhưng trang Tài khoản vẫn cần mở, chỉ ô voucher trống. Nếu profile-service sập thì không có tên khách để hiện, nên trang phải báo lỗi rõ ràng.",
        "```java\nvar safeVouchers = voucherCf.exceptionally(ex -> List.of());",
        "- Một bước lỗi thì các bước `thenApply` và `thenCompose` phía sau bị bỏ qua cho tới bước xử lý lỗi, giống tìm `catch` trong code thường.",
        "- `exceptionally` chỉ chạy khi lỗi, nhận exception `ex` và trả giá trị thay thế cùng kiểu kết quả. Ở đây voucher lỗi được đổi thành danh sách rỗng.",
        "### handle: đổi cả thành công và lỗi thành kết quả mới",
        "```java\nvar voucherBoxCf = voucherCf.handle((v, ex) ->\n    ex == null ? VoucherBox.of(v) : VoucherBox.unavailable());",
        "- `handle` luôn chạy, nhận kết quả `v` và lỗi `ex`, rồi trả kết quả mới. Ví dụ này đổi cả hai nhánh thành `VoucherBox`; nhánh lỗi hiện \"Không tải được voucher, thử lại sau\" thay vì để trống.",
        "- Có lỗi thì `v` là `null`. Thành công thì `ex` là `null`, nhưng `v` vẫn có thể `null` nếu service trả `null`.",
        "### whenComplete: ghi nhận nhưng giữ kết quả hoặc lỗi cũ",
        "```java\nvar observedProfile = profileCf.whenComplete((v, ex) -> {\n    if (ex != null) {\n        log.warn(\"profile lỗi\", ex);\n    }\n});",
        "- `whenComplete` luôn chạy để quan sát, như ghi log hoặc đếm **metric** (số đo vận hành). Nếu callback không ném lỗi, kết quả hoặc lỗi cũ được giữ để đi tiếp.",
        "- Với profile bắt buộc, ghi log rồi để lỗi lên `@ControllerAdvice` được cấu hình trả HTTP 503, không đổi thành profile giả.",
        "### Chọn cách xử lý nào?",
        "| Method | Khi nào chạy? | Có đổi kết quả không? | Dùng cho |\n|---|---|---|---|\n| `exceptionally` | Chỉ khi lỗi | Đổi lỗi thành giá trị cùng kiểu | Voucher lỗi thì trả danh sách rỗng |\n| `handle` | Thành công hoặc lỗi | Trả kết quả mới ở cả hai nhánh | Tạo ô voucher với trạng thái phù hợp |\n| `whenComplete` | Thành công hoặc lỗi | Giữ kết quả hoặc lỗi cũ nếu callback không ném lỗi | Ghi log, đếm metric |",
        "Đã chạy thử: trên JDK 21, task ném `IllegalStateException`; `exceptionally` và `handle` đều trả `\"fallback\"`, còn `join()` sau `whenComplete` vẫn ném `CompletionException`.",
        "### Bẫy hay gặp",
        "- **Kiểm tra v thay vì ex dễ nhầm thành công với lỗi.** Trong `handle`, dùng `ex == null` để nhận biết thành công, vì kết quả hợp lệ cũng có thể là `null`.",
        "- **Callback của whenComplete vẫn có thể làm CF lỗi.** Nếu lambda tự ném exception, CF trả về cũng lỗi; giữ phần quan sát thật đơn giản.",
        "- **Exception có thể bọc lỗi gốc.** Thường gặp `CompletionException`; kiểm tra `ex.getCause()` để tìm nguyên nhân.",
        "- **Không quan sát CF thì lỗi dễ mất dấu.** Nếu không gắn xử lý lỗi và không ai gọi `join()`, exception chỉ nằm trong CF, không tự hiện ra cho bạn.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi dùng `exceptionally` để đổi lỗi thành fallback, `handle` để đổi cả thành công lẫn lỗi thành kết quả mới. `whenComplete` phù hợp ghi log hoặc metric rồi giữ kết quả hay lỗi cũ, miễn callback không ném lỗi. Với dữ liệu phụ như voucher, tôi có thể trả danh sách rỗng; với profile bắt buộc, tôi để lỗi lên tầng xử lý HTTP. Trong `handle`, tôi kiểm tra `ex` thay vì `v`, vì kết quả thành công vẫn có thể là `null`.",
      ],
      widget: "cf-error",
      widgetTitle: "Chọn cách xử lý lỗi",
      quiz: {
        question: "Muốn log lỗi nhưng vẫn để lỗi trôi tiếp cho tầng trên xử lý: dùng gì?",
        options: ["exceptionally", "handle", "whenComplete", "thenApply"],
        answer: 2,
        explain: "whenComplete không đổi kết quả: đã chạy, join() sau whenComplete vẫn ném CompletionException.",
      },
    },
    {
      id: "timeout",
      title: "Phần 6: Timeout",
      scene: "timeout",
      intro: [
        "**Timeout (giới hạn thời gian chờ) của CF giúp bên gọi nhận lỗi hoặc giá trị mặc định khi chờ quá lâu, nhưng không dừng công việc đang chạy.**",
        "### Ví dụ: order-service chậm chứ không lỗi",
        "Order-service vẫn sống nhưng query DB bị khóa, nên mất 2 giây mới trả lời. Chưa có exception thì `exceptionally` chưa chạy, khách vẫn nhìn vòng xoay; yêu cầu ở đây là quá 500 ms thì hiện trang không có đơn hàng.",
        "```java\nvar ordersCf = CompletableFuture.supplyAsync(\n    () -> orderClient.recent(id), ioPool);\nvar safeOrders = ordersCf\n    .orTimeout(500, TimeUnit.MILLISECONDS)\n    .exceptionally(ex -> Orders.empty());",
        "- `orTimeout` có từ Java 9: nếu hết hạn mà CF chưa xong, CF hoàn thành với `TimeoutException`. Bước xử lý lỗi phía sau quyết định fallback.",
        "Đã chạy thử: timeout 500 ms làm CF lỗi sau 519 ms.",
        "### completeOnTimeout: trả giá trị mặc định khi hết giờ",
        "```java\nvar ordersCf = CompletableFuture.supplyAsync(\n    () -> orderClient.recent(id), ioPool);\nordersCf.completeOnTimeout(Orders.empty(), 500, TimeUnit.MILLISECONDS);",
        "- `completeOnTimeout` cũng có từ Java 9: hết hạn thì hoàn thành với giá trị mặc định, như danh sách đơn rỗng hoặc dữ liệu cũ trong cache.",
        "Đã chạy thử: `completeOnTimeout` trả giá trị mặc định sau 511 ms.",
        "### Hai cách timeout khác nhau ở kết quả",
        "| Method | Khi hết giờ | Bước sau nhận gì? |\n|---|---|---|\n| `orTimeout(t, unit)` | CF hoàn thành với lỗi | `TimeoutException` cho bước xử lý lỗi |\n| `completeOnTimeout(v, t, unit)` | CF hoàn thành bình thường | Giá trị mặc định `v` |",
        "### Bẫy hay gặp",
        "- **Timeout CF không dừng lời gọi thật.** Task vẫn có thể chạy và giữ một thread của `ioPool` dù khách đã nhận fallback.",
        "Giống gọi điện hỏi hàng rồi gác máy vì chờ lâu: bạn rảnh tay nhưng nhân viên vẫn lục kho. Order-service chậm kéo dài thì mỗi request bỏ lại một lời gọi đang chạy, khiến `ioPool` đầy dần.",
        "Đã chạy thử: sau timeout, task vẫn chạy tới 2010 ms mới xong.",
        "- **cancel(true) không interrupt task của CF.** CF không dùng cờ này để ngắt thread thực thi; nó không quản lý task theo cách biết thread nào cần ngắt.",
        "Đã chạy thử: `cancel(true)` trả `true`, `join()` ném `CancellationException`, nhưng task không nhận interrupt.",
        "- **Chỉ đặt timeout CF không bảo vệ tài nguyên.** Cần read timeout (giới hạn chờ đọc) ở HTTP client và query timeout (giới hạn chờ truy vấn) ở JDBC; timeout CF chỉ giới hạn thời gian bên gọi chờ.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Từ Java 9, tôi dùng `orTimeout` để CF lỗi với `TimeoutException`, hoặc `completeOnTimeout` để trả giá trị mặc định khi hết giờ. Hai cách này chỉ giới hạn thời gian bên gọi chờ, không dừng lời gọi HTTP hay query đang chạy. `cancel(true)` trên CF cũng không interrupt task đó. Vì vậy tôi đặt thêm timeout ở HTTP client và JDBC để tránh task chậm chiếm hết executor.",
      ],
      board: {
        "title": "Timeout chỉ giải phóng bên gọi, không dừng task",
        "highlight": "không dừng task",
        "chips": [
          "orTimeout",
          "completeOnTimeout"
        ],
        "cards": [
          {
            "title": "orTimeout(500 ms)",
            "diagram": {
              "kind": "flow",
              "steps": [
                "supplyAsync(callApi)",
                "orTimeout(500 ms)"
              ],
              "ok": [
                "Xong kịp",
                "Có kết quả"
              ],
              "bad": [
                "Quá 500 ms",
                "TimeoutException"
              ]
            },
            "notes": [
              "Đo được lỗi sau 519 ms với timeout 500 ms."
            ],
            "takeaway": "Hết giờ thì CF lỗi"
          },
          {
            "title": "Task bên dưới",
            "diagram": {
              "kind": "pipe",
              "from": "timeout",
              "via": "CF báo lỗi",
              "to": "bên gọi",
              "skipped": [
                "Task gọi API"
              ],
              "skippedLabel": "Không bị dừng"
            },
            "notes": [
              "Đo được task vẫn chạy xong ở 2010 ms, vẫn chiếm thread."
            ],
            "takeaway": "Đặt timeout ở HTTP client và JDBC"
          }
        ],
        "conclusion": "**Kết luận:** timeout của CF chỉ để bên gọi khỏi chờ, lời gọi thật cần timeout riêng."
      },
      quiz: {
        question: "Sau completeOnTimeout trả giá trị mặc định, task gọi API bên dưới thì sao?",
        options: ["Bị huỷ ngay", "Vẫn chạy tiếp tới khi xong, vẫn chiếm thread", "Bị interrupt", "Ném TimeoutException"],
        answer: 1,
        explain: "Timeout của CF chỉ để bên gọi không phải chờ; lời gọi thật cần read timeout riêng.",
      },
    },
    {
      id: "join-get",
      title: "Phần 7: join() vs get()",
      scene: "joinget",
      intro: [
        "**`get()`, `join()` và `getNow(default)` lấy kết quả từ CF; chọn theo việc có chờ hay không và cách xử lý exception.** Nếu controller cần lấy giá trị để trả response, chỉ nên chờ ở cuối, không chờ giữa chuỗi.",
        "### Ví dụ: lấy trang Tài khoản ở cuối chuỗi",
        "```java\nAccountPage page = pageCf.join();",
        "- Nếu `pageCf` chưa xong, `join()` chặn thread hiện tại cho tới khi có kết quả hoặc lỗi.",
        "### get: xử lý checked exception",
        "**Checked exception** (exception bắt buộc bắt hoặc khai báo `throws`) khiến bên gọi phải xử lý khả năng task lỗi và thread chờ bị interrupt (được yêu cầu ngắt).",
        "```java\nAccountPage awaitPage(CompletableFuture<AccountPage> pageCf)\n        throws ExecutionException, InterruptedException {\n    return pageCf.get();\n}",
        "- `get()` ném `ExecutionException` khi task lỗi và `InterruptedException` khi thread chờ bị interrupt. Có thêm bản `get(timeout, unit)` để giới hạn thời gian chờ.",
        "### getNow: không chặn để đợi kết quả",
        "```java\nAccountPage page = pageCf.getNow(defaultPage);",
        "- `getNow(defaultPage)` không chặn; CF chưa xong thì trả giá trị mặc định.",
        "### So sánh cách lấy kết quả",
        "| Method | Có chờ nếu chưa xong? | Exception đáng chú ý |\n|---|---|---|\n| `get()` | Có | `ExecutionException`, `InterruptedException`: checked |\n| `get(timeout, unit)` | Có, tới giới hạn thời gian | Như `get()`, thêm `TimeoutException` khi hết giờ |\n| `join()` | Có | `CompletionException`: unchecked, không bắt buộc bắt hoặc khai báo |\n| `getNow(default)` | Không | Không phải cách đổi lỗi thành fallback |",
        "- `join()` gọn trong lambda và stream vì dùng **unchecked exception** (exception không bắt buộc bắt hoặc khai báo).",
        "Đã chạy thử: với task lỗi, exception từ cả `get()` và `join()` đều có `getCause()` là `IllegalStateException`.",
        "### Controller Spring MVC có thể trả thẳng CF",
        "```java\n@GetMapping(\"/account/{id}\")\npublic CompletableFuture<AccountPage> account(@PathVariable long id) {\n    return accountService.load(id);\n}",
        "- Spring trả thread Tomcat về pool sau khi controller trả CF. Khi CF xong, Spring mới ghi response, nên không giữ thread request trong lúc chờ.",
        "### Bẫy hay gặp",
        "- **join không biến việc chờ thành bất đồng bộ.** Cả `get()` và `join()` đều có thể chặn; chỉ gọi ở cuối nếu cần lấy giá trị, hoặc trả CF cho Spring MVC.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> `get()` và `join()` đều chặn nếu CF chưa xong, nhưng khác cách báo lỗi. `get()` dùng checked exception là `ExecutionException` và `InterruptedException`, còn `join()` dùng `CompletionException` nên gọn trong lambda. `getNow` không chờ và trả giá trị mặc định nếu CF chưa xong. Với controller Spring MVC, tôi có thể trả thẳng CF để không giữ thread Tomcat trong lúc chờ.",
      ],
      quiz: {
        question: "join() ném exception gì khi task lỗi?",
        options: ["ExecutionException", "CompletionException (unchecked)", "InterruptedException", "Lỗi gốc trực tiếp"],
        answer: 1,
        explain: "get() thì ném ExecutionException (checked).",
      },
    },
    {
      id: "dashboard",
      title: "Phần 8: Ghép lại: trang Tài khoản của tôi",
      scene: "dash",
      intro: [
        "**Trang Tài khoản ghép hai lời gọi độc lập bằng CF, giữ lỗi cho dữ liệu bắt buộc và dùng fallback cho dữ liệu phụ để trang vẫn trả về khi có thể.**",
        "### Ví dụ: profile bắt buộc, đơn hàng có thể thiếu",
        "Thông tin khách là bắt buộc vì không có thì trang vô nghĩa. Đơn hàng là phần phụ; khi thiếu, ô đơn hàng hiện \"Chưa tải được đơn hàng\".",
        "```java\npublic CompletableFuture<AccountPage> load(long id) {\n    var profileCf = CompletableFuture.supplyAsync(\n        () -> profileClient.get(id), ioPool);\n    var ordersCf = CompletableFuture.supplyAsync(\n        () -> orderClient.recent(id), ioPool)\n        .completeOnTimeout(Orders.empty(), 1, TimeUnit.SECONDS)\n        .exceptionally(ex -> Orders.empty());\n\n    return profileCf.thenCombine(ordersCf, AccountPage::new);\n}",
        "### Vì sao từng nhánh xử lý khác nhau?",
        "- Hai lời gọi được gửi trước khi gộp, cùng chạy trên executor riêng `ioPool` có queue giới hạn (Phần 2).",
        "- Nhánh đơn hàng quá 1 giây nhận `Orders.empty()` từ `completeOnTimeout`; nếu lỗi thì `exceptionally` cũng trả `Orders.empty()` (Phần 5, Phần 6).",
        "- Nhánh profile không có fallback. Lỗi đi tiếp để `@ControllerAdvice` được cấu hình trả HTTP 503.",
        "- `thenCombine` ghép hai kết quả thành `AccountPage`. Controller trả thẳng CF này, không gọi `join()` để giữ thread chờ (Phần 3, Phần 7).",
        "### Các kịch bản đã đo",
        "Đã chạy thử: bình thường gọi tuần tự mất 822 ms, gọi song song mất 503 ms. Order-service ném lỗi sau 500 ms thì trang trả sau 511 ms với ô đơn hàng trống; order-service treo 3 giây thì trang trả sau 1012 ms, nhưng lời gọi thật còn giữ thread thêm 2 giây.",
        "| Kịch bản | Profile | Đơn hàng | Kết quả trang |\n|---|---|---|---|\n| Bình thường | Có dữ liệu | Có dữ liệu | Hiện đủ, song song thay vì chờ tổng hai lời gọi |\n| Order-service lỗi | Có dữ liệu | `Orders.empty()` từ `exceptionally` | Trang vẫn trả, ô đơn hàng trống |\n| Order-service quá hạn | Có dữ liệu | `Orders.empty()` từ `completeOnTimeout` | Trang trả fallback, lời gọi thật vẫn có thể chạy |\n| Profile-service lỗi | Không có fallback | Không cứu được nhánh profile | Lỗi lên tầng xử lý HTTP để trả 503 |",
        "### Bẫy hay gặp",
        "- **Trang trả nhanh không có nghĩa task chậm đã dừng.** Vẫn cần read timeout ở HTTP client để lời gọi treo không tiếp tục giữ thread.",
        "- **Service lỗi liên tục cần ngừng gọi tạm thời.** **Circuit breaker** (bộ ngắt mạch) tạm ngừng gọi service đang lỗi liên tục và trả fallback ngay; thư viện phổ biến là Resilience4j.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Với trang Tài khoản, tôi khởi chạy profile và đơn hàng trên executor riêng có queue giới hạn rồi gộp bằng `thenCombine`. Profile bắt buộc nên không có fallback; lỗi đi lên tầng xử lý HTTP để trả 503. Đơn hàng là phần phụ nên tôi dùng `completeOnTimeout` và `exceptionally` để trả `Orders.empty()` khi chậm hoặc lỗi. Controller trả thẳng CF, còn HTTP client vẫn cần read timeout vì timeout CF không dừng lời gọi thật. Nếu service lỗi liên tục, circuit breaker giúp tạm ngừng gọi và trả fallback ngay.",
      ],
      predict: {
        question: "Phần đơn hàng có `completeOnTimeout(Orders.empty(), 1, SECONDS)`. Nếu order-service **treo 3 giây**, màn hình trả về sau bao lâu?",
        options: [
          "Khoảng 3 giây, chờ order-service xong",
          "Khoảng 1 giây, phần đơn hàng là danh sách rỗng",
          "Khoảng 500 ms, như khi mọi thứ bình thường",
          "Treo mãi",
        ],
        answer: 1,
        explain: "Hết 1 giây, CF đơn hàng nhận giá trị mặc định nên `thenCombine` trả về được (đo được 1012 ms). Nhưng lời gọi thật vẫn chạy tiếp và giữ thread thêm 2 giây.",
      },
      widget: "cf-dashboard",
      widgetTitle: "Chọn kịch bản",
      quiz: {
        question: "Nếu profile-service cũng lỗi (không có fallback) thì sao?",
        options: ["Màn hình vẫn hiện đủ", "thenCombine lỗi theo, join() ném CompletionException", "Trả profile rỗng", "Treo mãi"],
        answer: 1,
        explain: "Tuỳ nghiệp vụ: phần bắt buộc thì để lỗi trôi lên tầng xử lý lỗi chung của Spring MVC (`@ControllerAdvice`) để trả mã 503, phần phụ thì thêm fallback.",
      },
    },
  ],
  modelAnswer:
    "Ở dự án em có màn hình tổng hợp cần dữ liệu từ profile-service và order-service. Em tạo hai CompletableFuture bằng supplyAsync với executor riêng có queue giới hạn, vì không truyền executor thì chạy trên commonPool dùng chung cả JVM, chỉ khoảng số CPU trừ 1 thread. Phần đơn hàng em gắn completeOnTimeout và exceptionally để lỗi hay chậm thì trả danh sách rỗng, rồi thenCombine hai kết quả: thời gian phản hồi bằng service chậm nhất chứ không phải tổng, em đo được 822 ms giảm còn khoảng 500 ms. thenCompose em dùng khi bước sau cần kết quả bước trước. Lỗi trong chuỗi thường bị bọc trong CompletionException nên em xét getCause. Em vẫn đặt read timeout cho HTTP client vì timeout của CompletableFuture không huỷ được lời gọi thật.",
  cards: [
    { q: "Bước 2 cần kết quả bước 1 và cũng là việc async. Dùng method nào?", a: "thenCompose: làm phẳng CompletableFuture lồng nhau. thenApply với hàm trả future sẽ ra CompletableFuture<CompletableFuture<T>>." },
    { q: "Hai việc độc lập cần gộp kết quả. Làm thế nào?", a: "Khởi chạy cả hai trước (hai supplyAsync), rồi thenCombine để gộp. thenCombine không tự chạy việc: nếu chỉ chạy việc 2 sau khi việc 1 xong thì vẫn tuần tự." },
    { q: "Cần đợi nhiều future và lấy mọi kết quả?", a: "allOf(...) trả CompletableFuture<Void>; sau đó join() từng future (đã xong nên không chặn). Một future lỗi thì allOf lỗi sau khi chờ hết." },
    { q: "Chỉ cần kết quả của future xong đầu tiên?", a: "anyOf: trả kết quả của cái hoàn thành đầu tiên, kể cả khi đó là lỗi." },
    { q: "Một bước lỗi nhưng vẫn muốn có giá trị mặc định?", a: "exceptionally(ex -> giá trị thay thế) hoặc handle. Gắn cho từng future để mỗi nhánh có fallback riêng." },
    { q: "supplyAsync không truyền executor mà task gọi DB hay HTTP chậm. Rủi ro gì?", a: "Mặc định chạy trên ForkJoinPool.commonPool, dùng chung toàn JVM, task chặn làm nghẽn nơi khác. Truyền executor riêng cho việc I/O." },
  ],
};
