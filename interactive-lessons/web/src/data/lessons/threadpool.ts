import timeline from "../timelines/threadpool.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Every output below was observed on JDK 21 (8 CPUs).
export const threadpool: Lesson = {
  slug: "threadpool",
  crumb: "ThreadPoolExecutor",
  // Per-scene clips cut by `video-kit/pipeline.py <project> publish`, which also rewrites videoVersion.
  // flow.mp4 is the stick-figure clip rendered in stick-video/threadpool, not part of the HyperFrames render: re-copy it after a publish.
  videoDir: "/videos/threadpool-executor",
  videoVersion: "a82c93b5",
  scenes: timeline as Scene[],
  title: "ThreadPoolExecutor: core → queue → max → reject",
  subtitle:
    "Vì sao cần thread pool, 6 tham số, thứ tự xử lý khi execute(), mô phỏng 20 task, 4 rejection policy, bẫy của Executors, chọn kích thước pool, tắt pool đúng cách và ThreadPoolTaskExecutor trong Spring.",
  openingQuiz: {
    question: "core 2, max 4, ArrayBlockingQueue(10). Submit liên tục 20 task, mỗi task chạy 1 giây. Kết quả?",
    options: ["4 chạy, 16 chờ", "4 chạy, 10 chờ, 6 bị reject", "2 chạy, 10 chờ, 8 bị reject", "20 task đều chạy vì pool tự tăng thread"],
    answer: 1,
    explain:
      "Đã chạy thật: task 1-2 tạo thread core, 3-12 vào queue, 13-14 tạo thread vượt core, 15-20 REJECTED. 14 task xong sau 4.0 giây.",
  },
  roadmap: [
    "Chặng 1: vì sao cần pool, 6 tham số, thứ tự core → queue → max → reject, mô phỏng 20 task.",
    "Chặng 2: 4 rejection policy và bẫy newFixedThreadPool, newCachedThreadPool.",
    "Chặng 3: chọn kích thước pool, tắt pool đúng cách, ThreadPoolTaskExecutor và @Async.",
  ],
  sections: [
    {
      id: "why-pool",
      title: "Phần 1: Vì sao cần thread pool",
      scene: "why",
      intro: [
        "**Thread pool là nhóm thread được tái sử dụng để xử lý nhiều task (công việc), giúp giới hạn số thread thay vì tạo mới cho từng việc.**",
        "### Ví dụ: tạo thread cho từng việc",
        "```java\nvoid startJobs(java.util.List<Runnable> jobs) {\n    for (Runnable job : jobs) {\n        new Thread(job).start();\n    }\n}",
        "- **Platform thread** (thread thường của Java) tương ứng với một thread hệ điều hành, khác với virtual thread trong bài Deadlock & Virtual Thread.",
        "- Tạo platform thread tốn thời gian và mỗi thread giữ một **stack** (vùng nhớ riêng cho các lời gọi method).",
        "- Tải tăng đột biến thì cách trên tạo thread không giới hạn, và thread kết thúc không được tái sử dụng cho việc sau.",
        "### Thay bằng ThreadPoolExecutor",
        "```java\nvar pool = new java.util.concurrent.ThreadPoolExecutor(\n    2, 4, 30, java.util.concurrent.TimeUnit.SECONDS,\n    new java.util.concurrent.ArrayBlockingQueue<Runnable>(10),\n    java.util.concurrent.Executors.defaultThreadFactory(),\n    new java.util.concurrent.ThreadPoolExecutor.AbortPolicy());\ntry {\n    pool.execute(() -> { /* Xử lý một công việc. */ });\n} finally {\n    pool.shutdown();\n}",
        "Hình dung quầy ngân hàng: giao dịch viên là thread, khách chờ trong **queue** (hàng đợi). Đông quá thì mở quầy phụ tới **max** (số thread tối đa), vẫn quá tải thì **reject** (từ chối nhận việc).",
        "### Sáu tham số cấu hình cần hiểu",
        "| Tham số | Ý nghĩa |\n|---|---|\n| `corePoolSize` | Số thread core (nhóm thread cơ bản) |\n| `maximumPoolSize` | Số thread tối đa |\n| `keepAliveTime` | Thời gian giữ thread vượt core khi rảnh |\n| `workQueue` | Hàng đợi task chờ, quyết định gần như toàn bộ hành vi của pool |\n| `threadFactory` | Cách tạo và đặt tên thread |\n| `handler` | Rejection policy (chính sách xử lý task bị từ chối) |",
        "`TimeUnit.SECONDS` trong ví dụ là đơn vị của `keepAliveTime`, không phải một chính sách riêng. Quy tắc dùng queue được giải thích tiếp (Phần 2).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Thread pool tái sử dụng thread và giới hạn số thread xử lý công việc. Nếu tạo platform thread cho từng việc, tải tăng sẽ làm số thread và bộ nhớ stack tăng không giới hạn. Với ThreadPoolExecutor, em cấu hình core, max, thời gian giữ thread rảnh, queue, thread factory và rejection policy. Queue quyết định task chờ, pool tăng thêm thread hay từ chối việc.",
      ],
      quiz: {
        question: "Vì sao không nên `new Thread()` cho mỗi việc trong ứng dụng chịu tải?",
        options: [
          "Vì `Thread` không chạy được code của bạn",
          "Vì mỗi thread tốn thời gian tạo và bộ nhớ stack, tải tăng đột biến làm số thread tăng không giới hạn, và thread không được tái sử dụng",
          "Vì Java chỉ cho tạo tối đa 6 thread",
          "Vì `new Thread()` luôn chạy chậm hơn `Runnable`",
        ],
        answer: 1,
        explain: "Thread pool giới hạn số thread, tái sử dụng chúng và cho task xếp hàng thay vì tạo thread mới cho từng việc.",
      },
    },
    {
      id: "flow",
      title: "Phần 2: core → queue → max → reject",
      scene: "flow",
      intro: [
        "**`execute(task)` chọn nơi chạy hoặc chờ cho task theo thứ tự core, queue, max rồi reject, để pool không tạo thêm thread khi queue còn chỗ.**",
        "### Ví dụ: core 2, max 4, queue 10",
        "```java\nvar pool = new java.util.concurrent.ThreadPoolExecutor(\n    2, 4, 30, java.util.concurrent.TimeUnit.SECONDS,\n    new java.util.concurrent.ArrayBlockingQueue<Runnable>(10));\ntry {\n    pool.execute(() -> { /* Công việc cần chạy. */ });\n} finally {\n    pool.shutdown();\n}",
        "### Mỗi task mới đi đâu?",
        "| Điều kiện khi gọi `execute(task)` | Cách xử lý |\n|---|---|\n| Chưa đủ core | Tạo thread mới để chạy task |\n| Đủ core, queue còn chỗ | Đưa task vào queue |\n| Queue đầy, chưa tới max | Tạo thêm thread để chạy task |\n| Queue đầy, đã tới max | Áp dụng rejection policy |",
        "- **Queue đầy trước, thread vượt core mới được tạo.** `maximumPoolSize` không có nghĩa là pool tăng ngay tới max khi bận.",
        "- **Queue không giới hạn** khiến bước queue đầy không xảy ra: trong lúc pool hoạt động, pool không vượt core và không reject vì quá tải.",
        "- **`AbortPolicy` mặc định** ném `RejectedExecutionException` khi task bị từ chối.",
        "Đã chạy thử: core 2, max 4, queue 10, gửi 20 task mỗi task chạy 1 giây thì 4 task chạy, 10 chờ, 6 bị reject; 14 task hoàn tất sau 4.0 giây.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Khi execute nhận task, ThreadPoolExecutor tạo thread nếu chưa đủ core. Đủ core thì nó ưu tiên đưa task vào queue, chỉ khi queue đầy mới tạo thêm thread tới max. Queue đầy và đã tới max thì nó áp dụng rejection policy, mặc định ném RejectedExecutionException. Vì vậy, queue không giới hạn khiến max không được dùng và không có tín hiệu reject do quá tải.",
      ],
      board: {
        "title": "Task đi qua pool theo đúng thứ tự: core, queue, max, reject",
        "highlight": "core, queue, max, reject",
        "chips": [
          "Queue đầy trước, thread tăng sau",
          "workQueue quyết định gần như mọi thứ"
        ],
        "cards": [
          {
            "title": "Thứ tự khi execute()",
            "diagram": {
              "kind": "flow",
              "steps": [
                "execute(task)",
                "Chưa đủ core: tạo thread",
                "Đủ core: vào queue",
                "Queue đầy: thêm thread tới max"
              ],
              "ok": [
                "Còn chỗ",
                "Task được chạy hoặc chờ"
              ],
              "bad": [
                "Đã max",
                "Rejection policy"
              ]
            },
            "notes": [
              "Mặc định `AbortPolicy` ném `RejectedExecutionException`."
            ],
            "takeaway": "Pool lấp đầy queue trước rồi mới tăng thread"
          },
          {
            "title": "Core 2, max 4, queue 10",
            "diagram": {
              "kind": "hub",
              "inputs": [
                {
                  "label": "task 1-2: thread core",
                  "mark": "ok"
                },
                {
                  "label": "task 3-12: vào queue",
                  "mark": "plus"
                },
                {
                  "label": "task 13-14: thread mới",
                  "mark": "calc"
                },
                {
                  "label": "task 15-20: REJECTED",
                  "mark": "minus"
                }
              ],
              "center": "Pool 20 task",
              "rulesTitle": "Đã chạy trên JDK 21",
              "rules": [
                "4 chạy, 10 chờ, 6 bị reject",
                "14 task xong sau 4.0 giây"
              ]
            },
            "notes": [
              "Task 13 và 14 không vào queue (đã đủ 10 chỗ), nên được trao thẳng cho thread mới. Hệ quả về thứ tự bắt đầu xem Phần 3."
            ],
            "takeaway": "Thread vượt core chỉ được tạo khi queue đã đầy"
          },
          {
            "title": "Queue không giới hạn",
            "diagram": {
              "kind": "pipe",
              "from": "task mới",
              "via": "queue không giới hạn",
              "to": "thread core",
              "skipped": [
                "max thread",
                "rejection policy"
              ],
              "skippedLabel": "Không bao giờ dùng"
            },
            "notes": [
              "Bước \"queue đầy\" không bao giờ xảy ra nên pool không vượt core và không reject."
            ],
            "takeaway": "Luôn dùng queue có giới hạn"
          }
        ],
        "conclusion": "**Kết luận:** queue có giới hạn hay không quyết định max có được dùng và pool có reject hay không."
      },
      predict: {
        question: "core 2, max 4, queue 10, task chạy lâu. Task 1 và 2 đang chạy, task 3 tới 12 đã nằm trong queue. Task **thứ 13** đi đâu?",
        options: [
          "Vào queue, chờ như các task trước",
          "Pool tạo thread thứ 3 và task 13 chạy ngay",
          "Bị reject",
          "Chờ một thread core rảnh",
        ],
        answer: 1,
        explain: "Queue đã đủ 10 chỗ mà số thread (2) chưa tới max (4), nên pool tạo thêm thread.",
      },
      widget: "pool-sim",
      widgetTitle: "Mô phỏng pool",
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Pool lấp đầy queue trước rồi mới tăng thread → queue không giới hạn thì không bao giờ đầy → max không bao giờ được dùng và pool không bao giờ reject.",
        ],
      },
      quiz: {
        question: "core 2, max 4, queue 10. Hai task đầu đang chạy trên 2 thread core. Task thứ 3 đi đâu?",
        options: ["Tạo thread thứ 3 ngay", "Vào queue chờ", "Bị reject", "Chờ một thread core rảnh rồi mới được nhận"],
        answer: 1,
        explain: "Đủ core thì task vào queue trước. Chỉ khi queue đầy (10 task) pool mới tạo thêm thread tới max.",
      },
    },
    {
      id: "sim",
      title: "Phần 3: Mô phỏng 20 task",
      scene: "sim",
      intro: [
        "**Mô phỏng 20 task cho thấy task vào core, queue, max hay bị reject, đồng thời giải thích vì sao thứ tự bắt đầu có thể khác thứ tự gửi.**",
        "### Ví dụ: theo dõi từng task trong video",
        "| Task | Nơi nhận task |\n|---|---|\n| 1 và 2 | Hai thread core |\n| 3 tới 12 | Lấp đầy 10 chỗ trong queue |\n| 13 và 14 | Hai thread mới, đưa pool tới max |\n| 15 tới 20 | Bị reject |",
        "### Vì sao task gửi sau lại chạy trước?",
        "- Task 13 và 14 được trao thẳng cho thread mới tạo, không vào queue.",
        "- Chúng có thể chạy ngay, trước task 3 tới 12 đang xếp hàng.",
        "Đã chạy thử: thứ tự bắt đầu là 1, 2, 13, 14, 3, 4, …, 12.",
        "### Bẫy hay gặp",
        "- **Dựa vào pool để giữ thứ tự bắt đầu.** Task nằm trong queue có thể bị task chạy trên thread mới vượt lên trước.",
        "Thử đổi tham số ở widget mô phỏng pool để thấy cùng quy tắc với cấu hình khác (Phần 2).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Với core 2, max 4 và queue 10, hai task đầu tạo thread core, mười task tiếp theo vào queue. Task 13 và 14 tạo thêm thread tới max, còn task 15 tới 20 bị reject trong mô phỏng này. Task 13 và 14 có thể bắt đầu trước các task đang chờ vì được giao thẳng cho thread mới. Em không dựa vào thread pool để bảo đảm thứ tự bắt đầu task.",
      ],
      quiz: {
        question: "Cùng cấu hình nhưng mỗi task chỉ chạy 1 ms thì còn bị reject không?",
        options: ["Vẫn đúng 6 task", "Có thể không, hoặc ít hơn nhiều: thread rảnh kịp lấy task khỏi queue", "Nhiều hơn 6", "Luôn reject 10"],
        answer: 1,
        explain: "Con số 6 chỉ đúng khi task chạy lâu hơn thời gian submit cả 20 task.",
      },
    },
    {
      id: "policy",
      title: "Phần 4: Rejection policy",
      scene: "policy",
      intro: [
        "**Rejection policy là chính sách xử lý task không được pool nhận, để quyết định báo lỗi, làm chậm bên gửi hay bỏ việc khi quá tải.**",
        "### Ví dụ: chọn cách xử lý khi pool đầy",
        "```java\nvar pool = new java.util.concurrent.ThreadPoolExecutor(\n    2, 4, 30, java.util.concurrent.TimeUnit.SECONDS,\n    new java.util.concurrent.ArrayBlockingQueue<Runnable>(10),\n    new java.util.concurrent.ThreadPoolExecutor.CallerRunsPolicy());\ntry {\n    pool.execute(() -> { /* Khi quá tải, thread gọi chạy việc này. */ });\n} finally {\n    pool.shutdown();\n}",
        "### Bốn policy có sẵn",
        "| Policy | Khi queue đầy và pool đã tới max |\n|---|---|\n| `AbortPolicy` (mặc định) | Ném `RejectedExecutionException` |\n| `CallerRunsPolicy` | Thread gọi tự chạy task nếu pool chưa shutdown |\n| `DiscardPolicy` | Lặng lẽ bỏ task mới |\n| `DiscardOldestPolicy` | Bỏ task cũ nhất trong queue rồi thử nhận task mới |",
        "- **Back-pressure** (làm chậm bên gửi khi bên nhận quá tải) xuất hiện với `CallerRunsPolicy`: bên gửi bận chạy task nên gửi chậm lại.",
        "- Hình dung dòng chảy bị nghẹt rồi dội ngược về nguồn: sức ép quay lại bên đang gửi việc.",
        "### Bẫy hay gặp",
        "- **Dùng `CallerRunsPolicy` mà quên thread request.** Trong web app, task chạy ngay trên thread Tomcat của request và làm request chậm hẳn; cách này hợp với job nền hơn là API.",
        "- **Nghĩ chỉ quá tải mới bị từ chối.** Sau `shutdown()`, pool cũng không nhận task mới.",
        "Đã chạy thử: gọi `execute()` sau `shutdownNow()` với policy mặc định ném `RejectedExecutionException`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Khi pool đã tới max và queue đầy, rejection policy quyết định số phận task mới. AbortPolicy báo lỗi, CallerRunsPolicy làm thread gửi tự chạy việc, còn hai Discard policy bỏ task mới hoặc task cũ nhất trong queue. CallerRunsPolicy tạo back-pressure nhưng có thể làm request chậm nếu thread gửi là thread Tomcat. Em cũng kiểm tra trạng thái shutdown vì pool đã tắt sẽ không nhận thêm việc.",
      ],
      predict: {
        question: "Pool 1 thread, queue 2 chỗ, gửi liền 5 task chạy lâu, policy là `DiscardOldestPolicy`. Những task nào được chạy?",
        options: ["1, 2, 3", "1, 4, 5", "3, 4, 5", "Cả 5 task"],
        answer: 1,
        explain: "Task 1 chạy trên thread, task 2 và 3 nằm trong queue. Task 4 tới thì đẩy task cũ nhất (2) ra, task 5 đẩy tiếp task 3. Còn lại 1, 4, 5. Bấm từng policy để so.",
      },
      widget: "reject-policy",
      widgetTitle: "Pool 1 thread, queue 2, gửi 5 task",
      quiz: {
        question: "Gửi email hàng loạt, không được mất task, chấp nhận chậm lại. Chọn policy nào?",
        options: ["DiscardPolicy", "CallerRunsPolicy", "DiscardOldestPolicy", "Không cần policy"],
        answer: 1,
        explain: "CallerRuns không bỏ task mà làm chậm bên gửi: back-pressure tự nhiên.",
      },
    },
    {
      id: "factory",
      title: "Phần 5: Bẫy của các factory trong Executors",
      scene: "factory",
      intro: [
        "**`Executors` có các factory (method tạo pool sẵn cấu hình) giúp viết ngắn, nhưng fixed pool và single-thread executor có queue không giới hạn nên có thể che giấu quá tải.**",
        "### Ví dụ: fixed pool không mở worker thứ 11",
        "```java\ntry (var pool = java.util.concurrent.Executors.newFixedThreadPool(10)) {\n    for (int i = 0; i < 11; i++) {\n        pool.execute(() -> {\n            try {\n                Thread.sleep(1000);\n            } catch (InterruptedException e) {\n                Thread.currentThread().interrupt();\n            }\n        });\n    }\n}",
        "- **Worker** (thread trực tiếp chạy task) của `newFixedThreadPool(10)` có thể tăng tới 10, nhưng không có worker thứ 11.",
        "- `newFixedThreadPool(n)` và `newSingleThreadExecutor()` đều dùng `LinkedBlockingQueue` không giới hạn trong cấu hình mặc định.",
        "- Như ngân hàng có 10 quầy đều bận: khách thứ 11 xếp hàng, không có quầy thứ 11 mở thêm.",
        "Đã chạy thử: trên JDK 21, gửi 11 task chạy lâu vào `newFixedThreadPool(10)` cho 10 thread, 1 task trong queue và 0 task bị reject.",
        "Đã chạy thử: `remainingCapacity()` của queue mới là 2147483647; gửi 100.000 task chậm vào pool 10 thread cho 10 thread, 99990 task trong queue và không có exception.",
        "### Bẫy hay gặp",
        "- **Không reject không có nghĩa là chịu được tải.** Queue không đầy thì pool đang hoạt động không reject vì quá tải và không tạo thêm thread vượt core, theo quy tắc đã học (Phần 2).",
        "- **Task chờ vẫn tốn bộ nhớ.** Quá tải không có tín hiệu từ chối, task dồn vào queue tới khi có thể gặp **OOM** (hết bộ nhớ).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> newFixedThreadPool giới hạn số worker nhưng không giới hạn số task chờ trong queue theo cấu hình mặc định. newSingleThreadExecutor cũng dùng LinkedBlockingQueue không giới hạn. Khi task đến nhanh hơn khả năng xử lý, queue cứ tăng mà không reject vì quá tải. Vì vậy, số thread ổn định không chứng minh hệ thống an toàn: task chờ vẫn có thể làm hết bộ nhớ.",
      ],
      takeaway: {
        lines: [
          "Factory của `Executors` giấu đi cấu hình nguy hiểm: `newFixedThreadPool` có queue không giới hạn, `newCachedThreadPool` có số thread gần như không giới hạn.",
        ],
      },
      quiz: {
        question: "newFixedThreadPool(10) bị gửi 100.000 task chậm cùng lúc. Chuyện gì xảy ra?",
        options: ["Tạo thêm thread vượt 10 khi queue đầy", "Vẫn chỉ 10 thread, task dồn vào queue không giới hạn và không task nào bị reject", "Ném RejectedExecutionException từ task thứ 11", "Số thread tăng theo số CPU"],
        answer: 1,
        explain: "Factory này đặt core = max = 10 nên không bao giờ có thread thứ 11, và queue LinkedBlockingQueue không giới hạn nên bước \"queue đầy\" không xảy ra: không reject vì quá tải. Đã đo: threads=10, queue=99990. (Reject vẫn xảy ra nếu gửi task sau khi đã gọi shutdown(), nhưng đó là chuyện khác với quá tải.)",
      },
      parts: [
        {
          id: "factory-cached",
          title: "newCachedThreadPool: bẫy ngược lại",
          intro: [
            "**`newCachedThreadPool()` tái sử dụng thread rảnh và tạo thêm thread khi không thể trao task ngay, nên task chậm có thể làm số thread tăng gần như không giới hạn.**",
            "### Ví dụ: queue không giữ task chờ",
            "```java\ntry (var pool = java.util.concurrent.Executors.newCachedThreadPool()) {\n    pool.execute(() -> { /* Task phải được giao ngay cho một thread. */ });\n}",
            "- Core là `0`, max là `Integer.MAX_VALUE`, tức giới hạn thread rất lớn.",
            "- **`SynchronousQueue`** là queue 0 chỗ: chỉ trao tay task cho thread đang rảnh, không lưu task để chờ.",
            "- Không có thread rảnh nhận task thì thao tác đưa vào queue thất bại, pool tạo thread mới vì chưa tới max.",
            "Đã chạy thử: 2000 task ngủ 5 giây tạo ra 2000 thread.",
            "### So với fixed pool",
            "| Factory | Queue | Rủi ro khi task chậm |\n|---|---|---|\n| `newFixedThreadPool(n)` | Queue không giới hạn | Task chờ dồn vào bộ nhớ |\n| `newCachedThreadPool()` | `SynchronousQueue` 0 chỗ | Số thread tăng gần như không giới hạn |",
            "### Bẫy hay gặp",
            "- **Dùng factory cho tải không kiểm soát được.** Trong production, tự cấu hình `ThreadPoolExecutor` với queue có giới hạn và rejection policy rõ ràng thay vì dùng hai factory này.",
          ],
          quiz: {
            question: "Vì sao newCachedThreadPool nguy hiểm khi task chậm?",
            options: ["Vì queue không giới hạn", "Vì max là Integer.MAX_VALUE nên mỗi task chưa có thread rảnh lại tạo thêm một thread hệ điều hành", "Vì nó không tái sử dụng thread", "Vì nó luôn reject"],
            answer: 1,
            explain: "Đã đo: 2000 task ngủ 5 giây ra đúng 2000 thread.",
          },
        },
      ],
    },
    {
      id: "forkjoin-work-stealing",
      senior: true,
      title: "Phần 5b: ForkJoinPool và work-stealing",
      intro: [
        "**`ForkJoinPool` là pool dành cho bài toán chia nhỏ đệ quy, dùng hàng đợi riêng của từng worker để giảm tranh chấp và cân bằng việc.**",
        "### Ví dụ: chia đôi rồi cộng kết quả",
        "```java\nimport java.util.concurrent.RecursiveTask;\n\nclass SumTask extends RecursiveTask<Long> {\n    private final int[] values;\n    private final int lo, hi;\n\n    SumTask(int[] values, int lo, int hi) {\n        this.values = values;\n        this.lo = lo;\n        this.hi = hi;\n    }\n\n    @Override\n    protected Long compute() {\n        if (hi - lo <= 2) {\n            long sum = 0;\n            for (int i = lo; i < hi; i++) sum += values[i];\n            return sum;\n        }\n        int mid = lo + (hi - lo) / 2;\n        var left = new SumTask(values, lo, mid);\n        var right = new SumTask(values, mid, hi);\n        left.fork();\n        long rightSum = right.compute();\n        return left.join() + rightSum;\n    }\n}",
        "### Fork, join và work-stealing hoạt động thế nào?",
        "- **Fork** (tách việc): nếu mảnh chưa đủ nhỏ thì chia đôi, `fork()` một nửa và tự `compute()` nửa còn lại.",
        "- **Join** (chờ rồi gộp kết quả): lấy kết quả nửa đã fork bằng `join()`, rồi kết hợp với nửa tự tính.",
        "- Mỗi worker có một **deque** (hàng đợi hai đầu) riêng chứa các mảnh việc.",
        "- **Work-stealing** (lấy việc từ worker khác): worker rảnh lấy từ đầu ngược với đầu mà chủ deque đang lấy, giúp giảm tranh chấp và tự cân bằng tải.",
        "### Hai kiểu task",
        "| Kiểu | Dùng khi |\n|---|---|\n| `RecursiveTask<V>` | Cần trả kết quả kiểu `V`, như ví dụ tính tổng |\n| `RecursiveAction` | Không cần trả kết quả |",
        "### So với pool thường",
        "| Pool | Cách tổ chức việc |\n|---|---|\n| Thread pool thường trong bài | Một queue chung cho các worker |\n| `ForkJoinPool` | Mỗi worker một deque, worker rảnh lấy việc từ deque khác |",
        "`parallelStream()` thường dùng `ForkJoinPool.commonPool()`. Tác vụ bất đồng bộ của `CompletableFuture` không truyền executor cũng dùng common pool khi **parallelism** (mức song song của pool) ít nhất là 2; nếu thấp hơn, Java 21 tạo thread mới cho từng task.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> ForkJoinPool phù hợp với bài toán chia nhỏ đệ quy rồi gộp kết quả. Mỗi worker có deque riêng, worker rảnh lấy việc từ đầu đối diện của deque worker khác để giảm tranh chấp và cân bằng tải. Em dùng RecursiveTask khi cần kết quả, RecursiveAction khi không cần kết quả. Cách viết thường là tính trực tiếp mảnh nhỏ, còn mảnh lớn thì fork một nửa, tự compute nửa kia rồi join.",
      ],
      widgetTitle: "Cộng 10 triệu số bằng fork/join, và pool dùng chung",
      compare: [
        way(
          "ForkJoinPool riêng",
          `class SumTask extends RecursiveTask<Long> {
      protected Long compute() {
if (hi - lo <= 10_000) { /* cộng trực tiếp */ }
int mid = (lo + hi) >>> 1;
SumTask left = new SumTask(arr, lo, mid), right = new SumTask(arr, mid, hi);
left.fork();
long r = right.compute();
return left.join() + r;
      }
    }
    new ForkJoinPool(4).invoke(new SumTask(arr, 0, arr.length));`,
          [
            ask("Mảng 10 triệu số 1", ok("Đã chạy: `sum = 10000000`.")),
            ask("`pool.getStealCount()` sau khi xong", ok("Đã chạy: `6` ở lần chạy này (pool 4 worker). Con số này đổi theo lần chạy; khác 0 nghĩa là có worker đã lấy việc từ deque của worker khác.")),
          ],
          "Chia nhỏ rồi gộp; worker rảnh tự đi lấy việc.",
        ),
        way(
          "Common pool (parallel stream, CompletableFuture mặc định)",
          `ForkJoinPool.commonPool().getParallelism();
    Runtime.getRuntime().availableProcessors();`,
          [
            ask("Máy 8 core", ok("Đã chạy: `commonPool` có parallelism `7`, tức số core trừ 1 (cộng thread gọi vào nữa là đủ core).")),
            ask("Giả lập container 2 CPU: `-XX:ActiveProcessorCount=2`", bad("Đã chạy: `availableProcessors()` là 2 và `commonPool` parallelism chỉ còn `1`. Pod giới hạn CPU nhỏ làm mọi parallel stream trong ứng dụng dùng chung một worker, nên chạy gần như tuần tự.")),
          ],
          "Pool dùng chung cho cả JVM: một task chậm ở đâu đó chiếm worker của mọi chỗ khác.",
        ),
      ],
      after: [
        "Vì common pool dùng chung, đừng ném việc chặn I/O (gọi DB, HTTP) vào `parallelStream()` hay `supplyAsync` mặc định: nó chiếm worker của toàn ứng dụng. Việc chặn nên có executor riêng (bài CompletableFuture, phần executor).",
      ],
      takeaway: {
        lines: [
          "ForkJoinPool: mỗi worker một deque, worker rảnh ăn cắp việc từ deque khác. Dành cho việc chia nhỏ, tính toán thuần CPU.",
          "Common pool có khoảng (số core - 1) worker và dùng chung cho parallel stream, CompletableFuture mặc định.",
        ],
      },
      quiz: {
        question: "Vì sao ForkJoinPool cho mỗi worker một deque riêng thay vì một hàng đợi chung?",
        options: [
          "Để các task chạy theo đúng thứ tự gửi vào",
          "Để giảm tranh chấp trên một hàng đợi; worker rảnh vẫn lấy việc từ worker bận khi cần (work-stealing)",
          "Để mỗi worker chỉ chạy việc của riêng mình",
          "Để chạy được việc chặn I/O tốt hơn",
        ],
        answer: 1,
        explain: "Mỗi worker lấy việc từ deque của mình nên ít tranh chấp; khi hết việc nó ăn cắp từ đầu kia của deque khác để tải cân bằng.",
      },
    },
    {
      id: "sizing",
      senior: true,
      title: "Phần 6: Chọn kích thước pool",
      scene: "size",
      intro: [
        "**Chọn kích thước pool là ước lượng số thread theo thời gian tính toán, thời gian chờ và giới hạn tài nguyên phía sau, để thêm thread không chỉ tạo thêm người đứng chờ.**",
        "### Ví dụ: task chờ API lâu hơn dùng CPU",
        "```text\nthreads ≈ số core × (1 + thời gian chờ / thời gian CPU)\n8 × (1 + 200 ms / 10 ms) = 168 thread",
        "Đây là phép tính với máy 8 core, mỗi task chờ API 200 ms và dùng CPU 10 ms, không phải kết quả đo hiệu năng.",
        "### CPU-bound và I/O-bound",
        "| Loại việc | Nghĩa | Cỡ pool ban đầu |\n|---|---|---|\n| CPU-bound | Chủ yếu dùng CPU để tính toán | Khoảng bằng số core |\n| I/O-bound | Chủ yếu chờ thao tác vào/ra, như DB hoặc API | Ước lượng bằng công thức trên |",
        "- **Công thức chỉ là điểm xuất phát.** Cần **load test** (thử với tải mô phỏng thực tế) rồi chỉnh lại.",
        "- **Connection pool** (nhóm kết nối tái sử dụng) có thể là giới hạn thật: nếu 168 thread cùng query DB qua HikariCP chỉ có 10 connection, 158 thread phải đứng chờ.",
        "### Tách pool để cô lập việc chậm",
        "- **Downstream** (dịch vụ phía sau được gọi tới) có thể là DB hoặc API khác.",
        "- **Bulkhead** (cô lập tài nguyên theo nhóm việc) là cách tách pool theo loại việc, để một downstream chậm không kéo sập phần khác.",
        "- Như vách ngăn chia khoang tàu: một khoang thủng không làm chìm cả tàu.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Với việc chủ yếu tính toán, em bắt đầu bằng số thread gần số core. Với việc chủ yếu chờ I/O, em ước lượng bằng số core nhân với một cộng tỷ lệ thời gian chờ trên thời gian CPU. Em đối chiếu kết quả với connection pool và giới hạn downstream, rồi load test để chỉnh. Em cũng tách pool theo loại việc để một dịch vụ chậm không chiếm hết thread của phần khác.",
      ],
      predict: {
        question: "Việc I/O-bound trên máy 8 core: mỗi task chờ API 200 ms và chỉ dùng CPU 10 ms. Theo công thức, pool nên có khoảng bao nhiêu thread?",
        options: ["8", "16", "168", "2000"],
        answer: 2,
        explain: "`8 × (1 + 200 / 10) = 8 × 21 = 168`. Thread chủ yếu nằm chờ, nên cần nhiều thread hơn số core rất nhiều. Đây chỉ là điểm xuất phát, sau đó load test rồi chỉnh.",
      },
      widget: "pool-size",
      widgetTitle: "Tính kích thước pool",
      quiz: {
        question: "Một pool dùng chung cho cả tính toán và gọi API chậm có ổn không?",
        options: ["Ổn, càng ít pool càng tốt", "Không nên: việc gọi API chậm chiếm hết thread, việc tính toán phải chờ", "Ổn nếu pool đủ lớn", "Chỉ ổn với virtual thread"],
        answer: 1,
        explain: "Tách pool theo loại việc là mẫu bulkhead.",
      },
      parts: [
        {
          id: "pool-ceiling",
          senior: true,
          title: "Thread pool và connection pool: cái nào là trần",
          intro: [
            "**Connection pool có thể là trần xử lý thật vì thread Tomcat phải mượn connection từ HikariCP trước khi làm việc với DB, nên tăng thread chưa chắc tăng được lượng request xử lý.**",
            "### Ví dụ: tăng thread nhưng API vẫn chậm",
            "```text\n# Cấu hình ban đầu\nserver.tomcat.threads.max=200\n# Thay bằng\nserver.tomcat.threads.max=400",
            "Trong tình huống cũ, tăng từ 200 lên 400 thread không làm API hết chậm, mà còn bắt đầu gặp lỗi chờ mượn connection.",
            "Thông báo lỗi trong tình huống này là `Connection is not available, request timed out after 30000ms`.",
            "### Hai pool giới hạn hai tài nguyên khác nhau",
            "Các giá trị sau lấy từ metadata Spring Boot 3.5 và mặc định của HikariCP, không phải số đo hiệu năng.",
            "| Thành phần | Cấu hình mặc định | Ý nghĩa |\n|---|---|---|\n| Tomcat | `server.tomcat.threads.max = 200` | Số thread xử lý tối đa |\n| Tomcat | `server.tomcat.accept-count = 100` | Hàng chờ kết nối khi máy chủ không nhận thêm được, không phải queue task của worker |\n| Tomcat | `server.tomcat.max-connections = 8192` | Số kết nối tối đa Tomcat nhận |\n| HikariCP | `maximum-pool-size = 10` | Số connection DB tối đa |\n| HikariCP | `connection-timeout = 30000` ms | Chờ mượn connection tối đa 30 giây rồi ném lỗi |",
            "### Ước lượng bằng định luật Little",
            "**Định luật Little** mô tả số việc cùng chiếm tài nguyên: `L = λ × W`.",
            "- `L`: số việc đang được xử lý cùng lúc.",
            "- `λ`: tốc độ việc đến, tính bằng request mỗi giây.",
            "- `W`: thời gian mỗi việc chiếm tài nguyên, tính bằng giây.",
            "| Giả thiết mỗi request giữ connection 50 ms | Phép tính |\n|---|---|\n| Pool 10 connection | Trần lý thuyết: `10 / 0,05 = 200` request mỗi giây |\n| Cần 300 request mỗi giây | Cần `L = 300 × 0,05 = 15` connection cùng lúc |",
            "- Thời gian giữ connection tính cả **transaction** (giao dịch DB), không chỉ thời gian chạy SQL.",
            "### Bẫy hay gặp",
            "- **Tăng thread để chữa thiếu connection.** Thread thêm vẫn phải chờ cùng connection pool; công thức tính thread không xoá được giới hạn tài nguyên này.",
          ],
          predict: {
            question: "Pool Hikari 10 connection, mỗi request giữ connection 50 ms, có 300 request mỗi giây. Tăng Tomcat từ 200 lên 400 thread thì throughput thế nào?",
            options: [
              "Tăng gấp đôi vì có gấp đôi thread",
              "Vẫn khoảng 200 request mỗi giây; thread thêm chỉ đứng chờ connection, hàng chờ dài ra và request bắt đầu timeout",
              "Tăng lên đúng 300 request mỗi giây",
              "Giảm về 0 vì Tomcat quá tải",
            ],
            answer: 1,
            explain: "Trần là `10 / 0,05 = 200` request mỗi giây, do connection pool quyết định. Thêm thread chỉ thêm người xếp hàng chờ mượn connection.",
          },
          after: [
            "Vì vậy khi tăng tải mà chậm, hỏi theo thứ tự:",
            "- **Rút ngắn W trước**: query thiếu index, gọi API ngoài trong `@Transactional` (giữ connection suốt cả transaction), N+1 (một query chính kéo theo N query phụ). Giảm từ 50 ms xuống 25 ms thì cùng pool 10 đã chịu được 400 request mỗi giây.",
            "- **Rồi mới tăng pool**: lên 15 hoặc 20 nếu database còn sức, và nhớ nhân với số pod so với `max_connections` của database (số connection tối đa database chấp nhận).",
            "- **Để lỗi đến sớm**: `connection-timeout` 30 s nghĩa là người dùng chờ nửa phút mới nhận lỗi. Nhiều hệ thống hạ xuống vài giây để fail nhanh.",
            "Tomcat thì chỉ nên lớn hơn pool vừa đủ cho các request không đụng database. Thread chỉ chờ connection thì không làm được gì mà vẫn tốn bộ nhớ stack.",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Throughput tối đa ≈ số connection / thời gian giữ connection → thêm thread không nâng trần đó → giảm thời gian giữ connection trước, rồi mới tăng pool.",
            ],
          },
          quiz: {
            question: "Theo định luật Little, API nhận 400 request mỗi giây, mỗi request giữ connection 25 ms. Cần khoảng bao nhiêu connection cùng lúc?",
            options: ["4", "10", "16", "400"],
            answer: 1,
            explain: "`L = λ × W = 400 × 0,025 = 10`. Pool mặc định 10 vừa đủ, chưa có dư cho lúc tải tăng đột biến.",
          },
        },
        {
          id: "pool-starvation",
          senior: true,
          title: "Thread pool starvation: task chờ task con trong cùng pool",
          intro: [
            "**Starvation deadlock là tình trạng task cha giữ hết thread của pool rồi chờ task con trong cùng pool, khiến task con không còn thread để chạy dù không có lock nào.**",
            "### Ví dụ: task cha gửi task con vào cùng pool",
            "```java\njava.util.concurrent.Future<Integer> startParent(\n        java.util.concurrent.ExecutorService pool) {\n    return pool.submit(() -> pool.submit(() -> 1).get() + 1);\n}",
            "Trong pool cố định có `N` thread, nếu `N` task cha cùng chạy đoạn này và cùng chờ con thì toàn bộ worker bị chiếm.",
            "### Vì sao pool tự khoá?",
            "| Thành phần | Đang làm gì? | Chờ gì? |\n|---|---|---|\n| `N` task cha | Giữ toàn bộ `N` thread của pool | Kết quả task con qua `get()` |\n| Task con | Nằm trong queue của cùng pool | Một thread rảnh để bắt đầu |",
            "- Cha chờ con, con chờ thread, còn thread bị cha giữ. Chọn kích thước theo tài nguyên phía sau vẫn không loại được kiểu chờ vòng này.",
            "### Bẫy hay gặp",
            "- **Không thấy báo deadlock thì nghĩ không bị treo.** **Thread dump** (bản chụp trạng thái thread) không báo deadlock do lock, vì ở đây không có lock nào; mọi thread của pool chỉ hiện `WAITING` trên `Future.get()`.",
          ],
          predict: {
            question: "Pool 2 thread. Hai task cha, mỗi task `submit` một task con vào cùng pool rồi `get()`. Chuyện gì xảy ra?",
            options: [
              "Chạy bình thường, ra 4",
              "Treo mãi: 2 thread bị 2 task cha giữ, task con không có thread để chạy",
              "Ném `RejectedExecutionException`",
              "Pool tự thêm thread",
            ],
            answer: 1,
            explain: "Pool cố định không tự nở thêm. Cả hai thread đang chờ, hàng đợi chứa hai task con không ai lấy.",
          },
          widgetTitle: "Cùng đoạn code, pool 2 thread rồi pool 3 thread",
          compare: [
            way(
              "Pool 2 thread, 2 task cha",
              `ExecutorService pool = Executors.newFixedThreadPool(2);
        Future<Integer> f = pool.submit(
            () -> pool.submit(() -> 1).get() + 1);
        // hai task cha như vậy, f.get(2, SECONDS)`,
              [
                ask("Hai task cha, chờ tối đa 2 giây", bad("Đã chạy: `TimeoutException after 2s`. Thread dump cho thấy cả hai thread `pool-1-thread-1` và `pool-1-thread-2` đều `WAITING`.")),
              ],
              "Mọi thread đều chờ, không ai chạy task con.",
            ),
            way(
              "Pool 3 thread, 2 task cha",
              `ExecutorService pool = Executors.newFixedThreadPool(3);
        // cùng đoạn code, cùng hai task cha`,
              [
                ask("Hai task cha", ok("Đã chạy: `done sum=4`. Còn dư một thread để chạy task con. Đây là lý do lỗi ẩn lâu: chạy ổn khi tải nhẹ, treo khi đủ nhiều task cha cùng lúc.")),
              ],
              "May mắn vì pool dư thread, không phải vì code đúng.",
            ),
          ],
          after: [
            "Cách tránh:",
            "- **Đừng chờ (`get()`/`join()`) task con trong cùng pool** với task cha. Thay bằng chuỗi `CompletableFuture` (`thenCompose`, `thenApply`) để không chiếm thread khi chờ.",
            "- **Tách pool** theo tầng (task cha một pool, task con một pool khác), hoặc tính trực tiếp trong task cha nếu việc con nhỏ.",
            "- Ở mọi pool, đặt giới hạn thời gian cho `get(timeout)` để lỗi lộ ra sớm thay vì treo.",
          ],
          takeaway: {
            lines: [
              "Task chờ kết quả của task con trong cùng pool bị chặn có thể làm pool tự khoá: chờ nhau mà không có lock nào.",
            ],
          },
          quiz: {
            question: "Dấu hiệu nào trong thread dump gợi ý pool starvation?",
            options: [
              "Có thread BLOCKED trên một `synchronized`",
              "Mọi thread của pool WAITING trên `Future.get()`, hàng đợi vẫn còn task chờ chạy",
              "Một thread RUNNABLE chiếm 100% CPU",
              "Có dòng `Found one Java-level deadlock`",
            ],
            answer: 1,
            explain: "Đây không phải deadlock của lock nên jstack không báo; thread chờ future mà thread chạy future đó lại không có.",
          },
        },
      ],
    },
    {
      id: "shutdown",
      title: "Phần 7: Tắt pool đúng cách",
      scene: "stop",
      intro: [
        "**Tắt pool đúng cách là ngừng nhận việc mới, chờ việc đã nhận hoàn tất rồi mới yêu cầu ngắt nếu hết thời gian chờ.**",
        "### Ví dụ: chờ tối đa 30 giây rồi yêu cầu ngắt",
        "```java\nvoid stop(java.util.concurrent.ExecutorService pool) {\n    pool.shutdown();\n    try {\n        if (!pool.awaitTermination(30, java.util.concurrent.TimeUnit.SECONDS)) {\n            pool.shutdownNow();\n        }\n    } catch (InterruptedException e) {\n        pool.shutdownNow();\n        Thread.currentThread().interrupt();\n    }\n}",
        "### Ba method khác nhau ở đâu?",
        "| Method | Tác dụng | Có chờ không? |\n|---|---|---|\n| `shutdown()` | Không nhận task mới, vẫn chạy nốt task đã nhận, kể cả trong queue | Không, trả về ngay |\n| `shutdownNow()` | Gửi interrupt cho task đang chạy, trả về list task chưa chạy | Không chờ task đang chạy dừng hẳn |\n| `awaitTermination(t, unit)` | Chờ pool tắt xong sau khi đã yêu cầu shutdown | Có, tới khi tắt xong hoặc hết giờ |",
        "Đã chạy thử: pool 1 thread có 5 task, gọi `shutdownNow()` sau 50 ms trả về 4 task chưa chạy; task đang chạy nhận interrupt.",
        "### Java 19 trở lên: dùng try-with-resources",
        "```java\ntry (java.util.concurrent.ExecutorService pool =\n        java.util.concurrent.Executors.newFixedThreadPool(2)) {\n    pool.execute(() -> { /* Công việc cần hoàn tất. */ });\n}",
        "Từ Java 19, `ExecutorService` là **`AutoCloseable`** (tài nguyên có thể tự đóng), nên dùng được trong `try-with-resources`.",
        "### Bẫy hay gặp",
        "- **`shutdown()` không chờ task xong.** Muốn chờ có giới hạn thời gian thì gọi `awaitTermination(30, SECONDS)`, chưa xong mới `shutdownNow()`.",
        "- **Interrupt không phải ép dừng.** `shutdownNow()` chỉ gửi **interrupt** (tín hiệu yêu cầu ngắt); task nuốt `InterruptedException` rồi tiếp tục làm việc vẫn có thể chạy tiếp.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em gọi shutdown để ngừng nhận task mới và cho task đã nhận chạy nốt. Sau đó em dùng awaitTermination với giới hạn thời gian, hết giờ mà chưa xong mới gọi shutdownNow. shutdownNow chỉ gửi interrupt và trả lại các task chưa chạy, không bảo đảm task đang chạy dừng ngay. Task phải xử lý interrupt đúng cách; từ Java 19, ExecutorService còn dùng được với try-with-resources vì là AutoCloseable.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "`shutdown()` → `awaitTermination(30, SECONDS)` → chưa xong mới `shutdownNow()`.",
        ],
      },
      quiz: {
        question: "Gọi shutdown() xong thoát main ngay thì sao?",
        options: ["Mọi task bị huỷ", "shutdown() không chờ: task có thể chưa xong, phải awaitTermination", "JVM chờ tự động mọi task", "Ném exception"],
        answer: 1,
        explain: "shutdown() chỉ ngừng nhận việc mới và trả về ngay.",
      },
    },
    {
      id: "spring",
      title: "Phần 8: ThreadPoolTaskExecutor trong Spring",
      scene: "spring",
      intro: [
        "**`ThreadPoolTaskExecutor` là executor được Spring quản lý dưới dạng bean, dùng để cấu hình pool có giới hạn cho các method chạy bất đồng bộ qua `@Async`.**",
        "### Ví dụ: bean reportExecutor có queue giới hạn",
        "```java\nimport java.util.concurrent.ThreadPoolExecutor;\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport org.springframework.scheduling.annotation.EnableAsync;\nimport org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;\n\n@Configuration\n@EnableAsync\nclass AsyncConfig {\n    @Bean\n    ThreadPoolTaskExecutor reportExecutor() {\n        var executor = new ThreadPoolTaskExecutor();\n        executor.setCorePoolSize(2);\n        executor.setMaxPoolSize(4);\n        executor.setQueueCapacity(10);\n        executor.setThreadNamePrefix(\"report-\");\n        executor.setRejectedExecutionHandler(new ThreadPoolExecutor.AbortPolicy());\n        executor.setWaitForTasksToCompleteOnShutdown(true);\n        return executor;\n    }\n}",
        "- **Bean** (object do Spring quản lý) ở đây có tên `reportExecutor`, có core, max, queue giới hạn, tiền tố tên thread và rejection handler rõ ràng.",
        "- `setWaitForTasksToCompleteOnShutdown(true)` yêu cầu chạy nốt các task đã nhận khi bean bị tắt.",
        "### Gọi @Async từ bean khác",
        "```java\nimport org.springframework.scheduling.annotation.Async;\nimport org.springframework.stereotype.Service;\n\n@Service\nclass ReportService {\n    @Async(\"reportExecutor\")\n    public void generate() {\n        // Công việc tạo báo cáo chạy trên reportExecutor.\n    }\n}\n\n@Service\nclass ReportCaller {\n    private final ReportService reports;\n\n    ReportCaller(ReportService reports) {\n        this.reports = reports;\n    }\n\n    public void requestReport() {\n        reports.generate();\n    }\n}",
        "**Proxy** (object trung gian bọc bean) nhận lời gọi từ bên ngoài và chuyển việc sang executor. `this.generate()` gọi thẳng object thật, không qua proxy nên không chạy bất đồng bộ (bài về proxy và `@Transactional`).",
        "### Chép MDC bằng TaskDecorator",
        "**`ThreadLocal`** là dữ liệu gắn riêng với từng thread, không tự chuyển sang thread executor. **MDC** (context gắn vào từng dòng log, như `requestId`) dùng `ThreadLocal`, nên log trong task `@Async` có thể mất `requestId`.",
        "**`TaskDecorator`** là chỗ bọc task trước khi chạy để chép context. Thêm đoạn sau vào method tạo bean, trước `return executor`:",
        "```java\nexecutor.setTaskDecorator(task -> {\n    var context = org.slf4j.MDC.getCopyOfContextMap();\n    return () -> {\n        var previous = org.slf4j.MDC.getCopyOfContextMap();\n        try {\n            if (context == null) org.slf4j.MDC.clear();\n            else org.slf4j.MDC.setContextMap(context);\n            task.run();\n        } finally {\n            if (previous == null) org.slf4j.MDC.clear();\n            else org.slf4j.MDC.setContextMap(previous);\n        }\n    };\n});",
        "### Bẫy hay gặp",
        "- **Quên giới hạn queue.** `queueCapacity` mặc định là `Integer.MAX_VALUE`, lặp lại bẫy queue không giới hạn. Executor dạng pool mặc định của Spring Boot cho `@Async` cũng cần được cấu hình qua `spring.task.execution.pool.*`.",
        "- **Gọi `@Async` từ chính class đó.** Lời gọi không đi qua proxy nên vẫn chạy trên thread gọi.",
        "- **Nghĩ context tự đi theo task.** Cần chép MDC sang và khôi phục context cũ sau task để thread tái sử dụng không giữ nhầm dữ liệu request.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em khai báo ThreadPoolTaskExecutor thành bean với core, max, queue giới hạn, tên thread và rejection handler rõ ràng. Method dùng @Async chỉ định tên bean executor và được gọi từ bean khác để đi qua proxy. Em không dùng queueCapacity mặc định vì nó gần như không giới hạn, đồng thời cấu hình chạy nốt task khi shutdown. Với log cần requestId, em dùng TaskDecorator để chép MDC vì ThreadLocal không tự chuyển sang thread executor.",
      ],
      quiz: {
        question: "Vì sao nên đặt threadNamePrefix?",
        options: ["Để chạy nhanh hơn", "Để đọc log và thread dump biết ngay thread thuộc pool nào", "Để Spring tìm được bean", "Bắt buộc với @Async"],
        answer: 1,
        explain: "report-3 nói rõ hơn pool-7-thread-3 khi cần tìm pool đang nghẽn.",
      },
    },
  ],
  modelAnswer:
    "ThreadPoolExecutor xử lý task theo thứ tự: chưa đủ core thread thì tạo thread mới; đủ core thì đẩy vào queue; queue đầy mà chưa tới max thì tạo thêm thread; đã max thì áp dụng rejection policy, mặc định là AbortPolicy ném RejectedExecutionException. Ví dụ core 2, max 4, queue 10, submit 20 task chạy lâu thì 4 task chạy, 10 nằm trong queue, 6 bị reject; em đã chạy thử và ra đúng như vậy. Vì thứ tự này, em luôn dùng queue có giới hạn, nếu không max chẳng bao giờ được dùng và queue có thể phình tới OOM, đó là lý do newFixedThreadPool nguy hiểm, còn newCachedThreadPool thì tạo thread không giới hạn. Kích thước pool em ước lượng bằng số core nhân (1 + thời gian chờ chia thời gian xử lý) rồi đối chiếu với connection pool và load test. Khi tắt em dùng shutdown, awaitTermination, rồi mới shutdownNow. Trong Spring em khai báo ThreadPoolTaskExecutor với queueCapacity có giới hạn vì mặc định là Integer.MAX_VALUE.",
  cards: [
    { q: "Pool core 2, max 4, queue 10. Task thứ 3 vào đâu, task thứ 13 vào đâu?", a: "Task 3 vào queue, vì đã đủ core thì xếp hàng. Task 13 mới tạo thread thứ 3 (vượt core), vì thread mới chỉ nở khi queue đầy." },
    { q: "newFixedThreadPool có an toàn cho production không?", a: "Cần cẩn thận: queue LinkedBlockingQueue không giới hạn, quá tải thì task dồn vào queue tới khi hết bộ nhớ mà không bị reject. Tự tạo ThreadPoolExecutor với queue có giới hạn và rejection policy rõ ràng." },
    { q: "Task CPU-bound hay I/O-bound thì chọn cỡ pool thế nào?", a: "CPU-bound: gần số core. I/O-bound: lớn hơn, theo tỷ lệ thời gian chờ so với tính toán. Đây là quy tắc ước lượng, cần đo trên tải thật." },
    { q: "Queue đầy, đã đạt max. Muốn nguồn gửi chậm lại thay vì mất task?", a: "CallerRunsPolicy: thread gọi tự chạy task nên nguồn gửi bị chậm lại (back-pressure). AbortPolicy ném RejectedExecutionException; DiscardPolicy bỏ task im lặng nên chỉ dùng khi mất được." },
    { q: "Tắt pool khi ứng dụng dừng thế nào?", a: "shutdown() không nhận task mới và chạy nốt task đang có, rồi awaitTermination chờ. Hết hạn mà chưa xong thì shutdownNow() ngắt các thread đang chạy." },
    { q: "newCachedThreadPool khi nào chấp nhận được?", a: "Khi task ngắn và số lượng bị chặn ở nơi khác. Max gần như vô hạn nên task chậm làm số thread tăng không giới hạn." },
  ],
};
