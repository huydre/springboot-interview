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
        "Cả bài dùng một ví dụ: trang **\"Tài khoản của tôi\"** trong app bán hàng. Mở trang, backend phải lấy hai thứ từ hai service khác nhau: **thông tin khách** từ profile-service (mất khoảng 300 ms) và **đơn hàng gần đây** từ order-service (khoảng 500 ms).",
        "Viết bình thường thì gọi lần lượt: `profile = profileClient.get(id); orders = orderClient.recent(id);`. Thread đứng chờ profile xong rồi mới gọi order, nên khách chờ **tổng** hai lần gọi. Đã đo: 822 ms. Hai việc này không cần nhau, sao không gọi cùng lúc?",
        "Gọi cùng lúc bằng `Future` (Java 5) thì được nửa đường: gửi việc đi được, nhưng muốn lấy kết quả chỉ có `get()`, mà `get()` bắt thread **đứng chờ**. Future không nói được \"xong thì làm tiếp việc này\", không gộp được hai Future, không xử lý lỗi theo chuỗi.",
        "Ví dụ đời thường: Future giống **tờ phiếu số** ở quán cà phê, bạn phải đứng ở quầy canh tới lượt. `CompletableFuture` (Java 8, gọi tắt CF) giống **cái máy rung báo** kèm lời dặn: \"có cà phê thì mang ra bàn 5, thêm đá\". Bạn về chỗ làm việc khác, các bước sau tự chạy khi bước trước xong.",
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
        "Ví dụ đời thường: commonPool là **căn bếp chung của cả tòa nhà**, chỉ có 7 đầu bếp. Việc tính toán là nấu ăn, đầu bếp bận tay thật. Việc I/O (gọi HTTP, query DB) là đứng ở cửa **chờ nhà cung cấp giao hàng**: không nấu gì nhưng vẫn chiếm một đầu bếp. Bảy người cùng đứng chờ ở cửa thì cả tòa nhà không ai được nấu.",
        "Đó là vì pool này **dùng chung cả JVM**: parallel stream, các thư viện và mọi `supplyAsync` không truyền executor đều chen vào cùng 7 thread. Với trang Tài khoản, mỗi request gọi 2 service; lúc cao điểm 14 lời gọi chờ mạng 1 giây đã đủ chiếm hết pool. Đã đo 14 task chờ 1 giây: commonPool 2022 ms (chạy 2 đợt), pool riêng 20 thread 1053 ms. Vì vậy việc I/O luôn truyền executor riêng có kích thước phù hợp và queue có giới hạn: `supplyAsync(() -> orderClient.recent(id), ioPool)`.",
        "Một bẫy khi chạy trên container nhỏ: nếu pool chỉ có 1 thread (máy 1 hoặc 2 CPU), JDK **không dùng commonPool** mà tạo một thread mới cho mỗi task. Đã chạy trên JDK 21 với `-XX:ActiveProcessorCount=2`: `parallelism=1`, task chạy trên `Thread-0`. Lúc tải cao, số thread tăng không giới hạn. Đây thêm một lý do để luôn truyền executor riêng.",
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
        "Trên trang Tài khoản có ba kiểu nối bước, mỗi kiểu một method. Câu hỏi để chọn: **bước sau có cần kết quả bước trước không, và bước sau có phải gọi service khác không?**",
        "- **`thenApply(fn)`**: đổi kết quả bằng một hàm thường, không gọi ai. Ví dụ: có `Profile` rồi, ghép họ tên thành lời chào \"Xin chào, An\": `profileCf.thenApply(p -> \"Xin chào, \" + p.firstName())`.",
        "- **`thenCompose(fn)`**: bước sau **cần kết quả** bước trước **và** cũng là một lời gọi async. Ví dụ: app chỉ biết số điện thoại, phải hỏi profile-service để lấy `customerId`, rồi mới hỏi order-service theo `customerId` đó: `profileCf.thenCompose(p -> orderClient.recentAsync(p.customerId()))`.",
        "- **`thenCombine(other, fn)`**: hai việc **không cần nhau**, chỉ cần gộp kết quả. Ví dụ: đã có `customerId` sẵn trong token đăng nhập, nên gọi profile và order cùng lúc rồi ghép thành trang: `profileCf.thenCombine(ordersCf, AccountPage::new)`. Đo được 300 ms + 500 ms gộp lại hết 517 ms, không phải 800 ms.",
        "Điểm dễ nhầm: `thenCombine` **không tự khởi chạy** việc nào, nó chỉ gộp. Hai việc chạy song song vì bạn đã gọi `supplyAsync` cho cả hai **trước** khi gộp. Ví dụ đời thường: gọi hai quán đặt món cùng lúc, rồi đợi cả hai giao để dọn bàn. Nếu chỉ gọi quán thứ hai sau khi quán thứ nhất giao xong, thì dù có \"dọn bàn chung\" hai việc vẫn nối đuôi nhau.",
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
        "`thenCombine` gộp đúng hai việc. Trang chủ của app thì cần nhiều hơn: banner khuyến mãi, voucher của khách, gợi ý sản phẩm. Ba service, ba lời gọi, không cái nào cần cái nào.",
        "**`allOf(a, b, c)`**: xong khi **tất cả** xong. Nó trả `CompletableFuture<Void>`, tức không mang kết quả nào: sau đó bạn `join()` từng CF để lấy kết quả (lúc này không phải chờ, vì tất cả đã xong). Đo được 3 việc 200, 400, 600 ms (giả lập banner, voucher, gợi ý) xong sau 686 ms, xấp xỉ việc lâu nhất.",
        "**`anyOf(a, b)`**: lấy kết quả **đầu tiên** về. Dùng khi nhiều nguồn trả cùng một thứ, ví dụ hỏi phí giao hàng từ hai bản sao của dịch vụ vận chuyển, bên nào trả trước dùng bên đó. Đo được: nguồn nhanh về sau 225 ms.",
        "Bẫy: một CF lỗi thì `allOf` lỗi (sau khi chờ tất cả), nên chỉ một ô gợi ý sản phẩm hỏng là cả trang chủ hỏng. `anyOf` trả cái về đầu tiên, **kể cả khi đó là lỗi**. Cách chữa: gắn `exceptionally` (trả giá trị thay thế khi lỗi, học ở Phần 5) cho từng CF trước khi đưa vào `allOf`, để ô nào hỏng thì chỉ ô đó trống.",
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
        "Tình huống: 20h tối, voucher-service sập. Bạn muốn trang Tài khoản **vẫn mở được**, chỉ ô voucher trống. Nhưng nếu profile-service sập thì không có tên khách để hiện, trang nên báo lỗi rõ ràng. Mỗi phần cần một cách xử lý lỗi khác nhau.",
        "Một bước ném lỗi thì các bước `thenApply`/`thenCompose` sau bị bỏ qua, lỗi trôi tới bước xử lý lỗi đầu tiên, giống `catch` trong code thường. Có ba bước xử lý lỗi:",
        "- **`exceptionally`**: chỉ chạy khi lỗi, nhận `ex` và trả **giá trị thay thế**. Voucher sập thì coi như không có voucher: `voucherCf.exceptionally(ex -> List.of())`.",
        "- **`handle`**: luôn chạy, nhận cả kết quả `v` và lỗi `ex`, rồi trả kết quả mới. Dùng khi muốn biến cả hai trường hợp thành một kiểu chung, ví dụ ô voucher hiện \"Không tải được voucher, thử lại sau\" thay vì trống: `voucherCf.handle((v, ex) -> ex == null ? VoucherBox.of(v) : VoucherBox.unavailable())`. Khi có lỗi thì `v` là null; khi thành công thì `ex` là null, nhưng `v` cũng có thể null nếu service trả null, nên kiểm tra `ex` chứ đừng kiểm tra `v`.",
        "- **`whenComplete`**: luôn chạy nhưng chỉ **quan sát**: ghi log, đếm metric, rồi để kết quả hoặc lỗi cũ đi tiếp. Profile sập thì ghi log rồi để lỗi trôi lên cho `@ControllerAdvice` trả mã 503: `profileCf.whenComplete((v, ex) -> { if (ex != null) log.warn(\"profile lỗi\", ex); })`. Lưu ý: nếu chính lambda này ném lỗi thì CF sẽ lỗi theo, nên giữ nó thật đơn giản.",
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
        "Lỗi còn dễ xử lý. Khó hơn là **chậm**: order-service không sập, nhưng query DB bị khóa nên 2 giây mới trả lời. Không có lỗi nào để `exceptionally` bắt, khách cứ nhìn vòng xoay. Bạn cần nói: \"quá 500 ms thì thôi, hiện trang không có đơn hàng\".",
        "Java 9 có hai cách:",
        "- **`orTimeout(t)`**: hết giờ thì CF **lỗi** với `TimeoutException`, để bước xử lý lỗi phía sau lo. Đo được lỗi sau 519 ms với timeout 500 ms.",
        "- **`completeOnTimeout(v, t)`**: hết giờ thì CF **xong với giá trị mặc định** `v`, ví dụ danh sách đơn rỗng hoặc dữ liệu cũ trong cache. Đo được trả giá trị mặc định sau 511 ms.",
        "**Bẫy quan trọng: timeout không dừng lời gọi thật.** Ví dụ đời thường: bạn gọi điện hỏi hàng, chờ lâu quá thì gác máy. Bạn rảnh tay, nhưng nhân viên cửa hàng **vẫn đang lục kho** cho bạn. Đo được task vẫn chạy xong ở 2010 ms, vẫn chiếm một thread của `ioPool`. Gọi `cancel(true)` cũng không giúp được: nó trả true và `join()` ném `CancellationException`, nhưng task không nhận interrupt, vì CF không biết thread nào đang chạy nó.",
        "Hậu quả thực tế: order-service chậm kéo dài, mỗi request bỏ lại một lời gọi đang chạy, `ioPool` đầy dần dù khách đã nhận trang. Cách chữa là đặt timeout **ở chính lời gọi**: read timeout của HTTP client, query timeout của JDBC. Timeout của CF chỉ để khách khỏi chờ.",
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
        "Tới cuối, controller phải lấy kết quả ra để trả response. Đây là chỗ duy nhất nên chờ. Ba cách lấy kết quả:",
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
      title: "Phần 8: Ghép lại: trang Tài khoản của tôi",
      scene: "dash",
      intro: [
        "Giờ ghép mọi thứ vào trang Tài khoản. Trước hết quyết định theo nghiệp vụ: **thông tin khách là bắt buộc** (không có thì trang vô nghĩa), **đơn hàng là phần phụ** (thiếu thì hiện \"Chưa tải được đơn hàng\").",
        "Các bước trong code:",
        "- Hai lời gọi chạy cùng lúc trên executor riêng có queue giới hạn: `profileCf = supplyAsync(() -> profileClient.get(id), ioPool)`, `ordersCf = supplyAsync(() -> orderClient.recent(id), ioPool)` (Phần 2).",
        "- Phần đơn hàng có lưới an toàn: `.completeOnTimeout(Orders.empty(), 1, SECONDS).exceptionally(ex -> Orders.empty())`, chậm hay lỗi đều ra danh sách rỗng (Phần 5, 6).",
        "- Phần profile không có fallback: lỗi thì để trôi lên `@ControllerAdvice` trả 503.",
        "- Gộp lại: `profileCf.thenCombine(ordersCf, AccountPage::new)` (Phần 3), controller trả thẳng CF này (Phần 7).",
        "Đo được bốn kịch bản: bình thường thì tuần tự 822 ms, song song 503 ms. order-service ném lỗi sau 500 ms thì trang vẫn trả về sau 511 ms với ô đơn hàng trống. order-service treo 3 giây thì trang trả về sau 1012 ms. Nhưng lời gọi treo vẫn giữ thread thêm 2 giây, nên vẫn cần read timeout ở HTTP client và circuit breaker (bộ ngắt mạch: service lỗi liên tục thì tạm ngừng gọi nó và trả fallback ngay; thư viện phổ biến là Resilience4j).",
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
