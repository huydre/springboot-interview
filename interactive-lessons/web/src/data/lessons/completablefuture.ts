import timeline from "../timelines/completablefuture.json";
import type { Lesson, Scene } from "../types";

// Measured on JDK 21 (8 CPUs); times vary by a few ms between runs.
export const completablefuture: Lesson = {
  slug: "completablefuture",
  crumb: "CompletableFuture",
  // Per-scene clips cut by `video-kit/pipeline.py <project> publish`, which also rewrites videoVersion.
  videoDir: "/videos/completable-future",
  videoVersion: "37af10a8",
  scenes: timeline as Scene[],
  title: "CompletableFuture: gọi song song, timeout và fallback",
  subtitle:
    "Vì sao cần CompletableFuture, supplyAsync và executor riêng, thenApply / thenCompose / thenCombine, allOf và anyOf, exceptionally / handle / whenComplete, timeout, join vs get, và dashboard gộp 2 service.",
  openingQuiz: {
    question: "Profile mất 300 ms, orders mất 500 ms, hai việc độc lập. Gọi song song bằng thenCombine thì màn hình chờ khoảng bao lâu?",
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
        "`Future` chỉ cho chờ kết quả bằng `get()`, và `get()` chặn thread; không nói được \"xong thì làm tiếp việc này\", không gộp được hai Future, không xử lý lỗi theo chuỗi. `CompletableFuture` (Java 8, gọi tắt CF) là Future lắp thành dây chuyền: mỗi bước khai báo việc làm tiếp khi bước trước xong.",
        "Một chuỗi trông như sau: `CompletableFuture.supplyAsync(() -> loadUser(42)).thenApply(User::name).thenAccept(System.out::println);`. Mỗi bước nghĩa là:",
        "- **`supplyAsync(fn)`**: \"chạy hàm này trên một thread khác, và trả về **ngay** một CF\" mà chưa cần chờ kết quả.",
        "- **`thenApply`**: biến đổi kết quả (user thành tên).",
        "- **`thenAccept`**: dùng kết quả mà không trả gì (in ra).",
        "- **`thenRun`**: chạy tiếp một việc không cần kết quả.",
        "Đã chạy (với `loadUser` ngủ 100 ms): dòng `main chạy tiếp, chưa chờ` in ra **trước**, rồi mới tới `loadUser chạy trên ForkJoinPool.commonPool-worker-1` và `An`. Thread `main` không bị chặn, các bước chạy trên thread khác khi tới lượt.",
        "Nếu đã quen Stream hay Optional: `thenApply` giống `map` (biến đổi giá trị bên trong), `thenCompose` giống `flatMap` (bước sau tự trả về một CF, và kết quả được làm phẳng). Phần 3 nói kỹ.",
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
        "Phần 1 thấy các bước chạy trên `ForkJoinPool.commonPool`. Pool đó là gì, và có hợp với mọi việc không?",
        "`supplyAsync` không truyền executor chạy trên `ForkJoinPool.commonPool()`. Pool này có số thread bằng **số CPU trừ 1** (đã in: `parallelism = 7, CPU = 8`), vì nó được thiết kế cho việc tính toán thuần CPU (với `parallelStream`, thread gọi còn tự làm một phần, nên tổng vừa đủ số core).",
        "Vấn đề là nó **dùng chung cả JVM**: parallel stream, các thư viện và mọi `supplyAsync` không truyền executor đều chen vào cùng 7 thread đó. Task I/O chờ mạng giữ thread mà không dùng CPU, nên chỉ vài task chậm là chặn hết mọi người. Đã đo 14 task chờ 1 giây: commonPool 2022 ms (chạy 2 đợt), pool riêng 20 thread 1053 ms. Tác vụ I/O luôn truyền executor riêng có kích thước phù hợp và queue có giới hạn.",
        "Một quy tắc riêng: các method không có hậu tố `Async` (như `thenApply`) **không tự sang thread mới**. Chúng chạy trên thread vừa hoàn thành bước trước, hoặc trên thread gọi nếu bước trước đã xong sẵn. Đã chạy: `completedFuture(1).thenApply(...)` in `thenApply chạy trên main`. Bước nặng thì dùng `...Async(fn, executor)`.",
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
        "Ba cách nối hai bước:",
        "- **`thenApply(fn)`**: biến đổi kết quả bằng hàm thường.",
        "- **`thenCompose(fn)`**: khi bước sau là việc async cần kết quả bước trước.",
        "- **`thenCombine(other, fn)`**: chỉ **gộp kết quả** của hai future, không tự khởi chạy việc nào. Hai việc chạy song song vì bạn đã gọi `supplyAsync` cho cả hai **trước** khi gộp. Đo được 300 ms + 500 ms gộp lại hết 517 ms.",
        "Ví dụ đời thường: gọi hai quán đặt món riêng (hai lần `supplyAsync`), rồi đợi cả hai giao để dọn bàn (`thenCombine`). Nếu bạn chỉ gọi quán thứ hai sau khi quán thứ nhất đã giao, thì dù có `thenCombine` hai việc vẫn nối đuôi nhau.",
        "Vì sao cần `thenCompose`: nếu hàm `loadOrders(user)` trả về `CompletableFuture<Integer>` mà bạn dùng `thenApply`, kết quả có kiểu **`CompletableFuture<CompletableFuture<Integer>>`**: CF lồng trong CF (đã chạy: `nested.join()` ra một `CompletableFuture`, chưa phải số). `thenCompose` làm phẳng thành `CompletableFuture<Integer>` (đã chạy: `flat.join() = 3`).",
        "Bẫy: `thenCompose` cho hai việc độc lập biến chúng thành tuần tự; gọi `join()` (chờ lấy kết quả, Phần 7) giữa chuỗi chặn thread của pool.",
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
        "`allOf` xong khi tất cả xong, trả `CompletableFuture<Void>`: gom kết quả bằng cách `join()` từng CF sau đó. Đo được 3 việc 200/400/600 ms xong sau 686 ms ≈ việc lâu nhất. `anyOf` lấy kết quả đầu tiên: fast sau 225 ms.",
        "Một CF lỗi thì `allOf` lỗi (sau khi chờ tất cả); `anyOf` trả cái đầu tiên, kể cả khi đó là lỗi. Gắn `exceptionally` (trả giá trị thay thế khi lỗi, học ở Phần 5) cho từng CF trước để có fallback riêng.",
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
        "Một bước ném lỗi thì các bước `thenApply`/`thenCompose` sau bị bỏ qua, lỗi trôi tới bước xử lý lỗi đầu tiên. Có ba bước xử lý lỗi:",
        "Giả sử `task` là một CF có thể lỗi (ví dụ `supplyAsync(() -> callApi())`). Mỗi bước nhận và trả khác nhau:",
        "- **`exceptionally`**: chỉ chạy khi lỗi, lambda nhận `ex` và trả giá trị thay thế. `task.exceptionally(ex -> \"fallback\")`.",
        "- **`handle`**: luôn chạy, lambda nhận cả kết quả `v` và lỗi `ex` (một trong hai là null) và trả kết quả mới. `task.handle((v, ex) -> ex == null ? v : \"fallback\")`.",
        "- **`whenComplete`**: luôn chạy nhưng chỉ quan sát, lambda nhận `(v, ex)` và không trả gì, kết quả hoặc lỗi cũ đi tiếp. `task.whenComplete((v, ex) -> log(ex))`.",
        "Đã chạy trên JDK 21 với task ném `IllegalStateException`: `exceptionally` và `handle` đều ra `\"fallback\"`; sau `whenComplete`, `join()` vẫn ném `CompletionException`.",
        "Exception nhận được thường là `CompletionException` bọc lỗi gốc: kiểm tra `ex.getCause()`. Không gắn xử lý lỗi và không ai `join()` thì lỗi biến mất không dấu vết.",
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
        "Java 9: `orTimeout(t)` làm CF lỗi với `TimeoutException` (đo được sau 519 ms với 500 ms); `completeOnTimeout(v, t)` trả giá trị mặc định (cached-default sau 511 ms).",
        "**Timeout không dừng task bên dưới**: đo được task vẫn chạy xong ở 2010 ms, vẫn chiếm thread. `cancel(true)` trả true, `join()` ném `CancellationException`, nhưng task không nhận interrupt, vì CF không giữ tham chiếu tới thread đang chạy nó, nên không có thread nào để interrupt. Đặt timeout ở tầng HTTP client và JDBC.",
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
        "Ba cách lấy kết quả:",
        "- **`get()`**: ném `ExecutionException` và `InterruptedException` (checked), có bản `get(timeout, unit)`.",
        "- **`join()`**: ném `CompletionException` (unchecked), gọn trong lambda và stream.",
        "- **`getNow(default)`**: không chặn.",
        "Đã chạy với task lỗi: cả `get()` và `join()` có `getCause()` là `IllegalStateException`.",
        "Cả hai đều chặn: chỉ gọi ở cuối. Controller Spring MVC có thể trả thẳng `CompletableFuture` (tìm hiểu thêm): Spring trả thread Tomcat về pool ngay, khi CF xong mới ghi response, nên thread không bị giữ trong lúc chờ.",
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
      title: "Phần 8: Dashboard gộp 2 service",
      scene: "dash",
      intro: [
        "Tạo hai CF bằng `supplyAsync` trên executor riêng có queue giới hạn, gắn `completeOnTimeout(Orders.empty(), 1, SECONDS)` và `exceptionally(ex -> Orders.empty())` cho phần đơn hàng, rồi `thenCombine` hai kết quả.",
        "Đo được: tuần tự 822 ms, song song 503 ms; khi order-service ném `IllegalStateException` sau 500 ms, `exceptionally` đổi thành danh sách rỗng và màn hình vẫn trả về sau 511 ms; order-service treo 3 giây thì màn hình trả về sau 1012 ms. Nhưng thread vẫn bị giữ thêm 2 giây: cần read timeout ở HTTP client và circuit breaker (tìm hiểu thêm: bộ ngắt mạch, service lỗi liên tục thì tạm ngừng gọi nó và trả fallback ngay; thư viện phổ biến là Resilience4j).",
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
