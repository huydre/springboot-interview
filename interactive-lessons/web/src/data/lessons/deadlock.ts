import timeline from "../timelines/deadlock.json";
import type { Lesson, Scene } from "../types";

// Measured on JDK 21 (8 CPUs). Spring Boot configuration is described from the docs, not measured.
export const deadlock: Lesson = {
  slug: "deadlock",
  crumb: "Deadlock, ThreadLocal & Virtual Threads",
  // Per-scene clips cut by `video-kit/pipeline.py <project> publish`, which also rewrites videoVersion.
  // multi.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 26_multi_hats), not part of the HyperFrames render: re-copy it after a publish.
  // pin.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 25_pin_bakery), not part of the HyperFrames render: re-copy it after a publish.
  // vt.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 24_vt_barber), not part of the HyperFrames render: re-copy it after a publish.
  // tl.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 23_tl_tailor), not part of the HyperFrames render: re-copy it after a publish.
  // avoid.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 22_avoid_tools), not part of the HyperFrames render: re-copy it after a publish.
  // detect.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 21_detect_bank), not part of the HyperFrames render: re-copy it after a publish.
  // dl.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 15_deadlock_street), not part of the HyperFrames render: re-copy it after a publish.
  videoDir: "/videos/deadlock-threadlocal-vt",
  videoVersion: "4bad10a7",
  scenes: timeline as Scene[],
  title: "Deadlock, ThreadLocal & Virtual Threads",
  subtitle:
    "Deadlock và 4 điều kiện Coffman, phát hiện bằng jstack và ThreadMXBean, phòng tránh trong JVM và DB, ThreadLocal trong Spring và bẫy rò dữ liệu, virtual threads, pinning, và race khi chạy nhiều instance.",
  openingQuiz: {
    question: "Service treo, CPU thấp, thread dump thấy 2 thread BLOCKED chờ nhau. Cách phòng tránh phổ biến nhất?",
    options: ["Tăng số thread", "Lấy lock theo thứ tự cố định (ví dụ id nhỏ trước)", "Gọi System.gc()", "Đổi sang volatile"],
    answer: 1,
    explain: "Phá điều kiện circular wait. Đã chạy: hai giao dịch ngược chiều khoá theo thứ tự id đều xong, không treo.",
  },
  roadmap: [
    "Chặng 1: deadlock, 4 điều kiện Coffman, phát hiện và phòng tránh (cả ở DB).",
    "Chặng 2: ThreadLocal trong Spring, bẫy rò dữ liệu và TaskDecorator.",
    "Chặng 3: virtual threads, pinning, giới hạn DB pool, và race khi chạy nhiều instance.",
  ],
  sections: [
    {
      id: "deadlock",
      title: "Phần 1: Deadlock và 4 điều kiện Coffman",
      scene: "dl",
      intro: [
        "**Deadlock (bế tắc) là lỗi các thread (luồng thực thi) chờ nhau thành vòng, mỗi bên giữ tài nguyên bên kia cần nên không ai chạy tiếp được.**",
        "**Lock** (khoá) giữ quyền truy cập tài nguyên cho thread đang cầm nó, các thread khác cần cùng lock phải chờ.",
        "### Ví dụ: hai thread lấy lock ngược thứ tự",
        "```java\nclass Transfers {\n    private final Object a = new Object();\n    private final Object b = new Object();\n\n    void forward() {\n        synchronized (a) {\n            synchronized (b) { /* chuyển tiền */ }\n        }\n    }\n\n    void reverse() {\n        synchronized (b) {\n            synchronized (a) { /* chuyển tiền */ }\n        }\n    }\n}",
        "Hai thread gọi `forward()` và `reverse()` trên cùng object có thể mắc vào vòng chờ:",
        "| Thời điểm | Thread 1 | Thread 2 |\n|---|---|---|\n| 1 | Khoá A | |\n| 2 | | Khoá B |\n| 3 | Giữ A, chờ B | Giữ B, chờ A |",
        "Đã chạy thử: thread 1 khoá A rồi chờ B, thread 2 khoá B rồi chờ A. Sau 500 ms, cả hai ở trạng thái `BLOCKED`, không dòng \"done\" nào được in.",
        "### Bốn điều kiện Coffman",
        "Deadlock cần **đủ cả bốn điều kiện** dưới đây. Phá được một điều kiện là ngăn được deadlock.",
        "| Điều kiện | Nghĩa là gì? | Cách phá |\n|---|---|---|\n| **Mutual exclusion** (độc quyền) | Mỗi tài nguyên chỉ một thread giữ tại một lúc | Khó phá vì đây là bản chất của lock |\n| **Hold and wait** (giữ và chờ) | Giữ tài nguyên này trong lúc chờ tài nguyên khác | Lấy tất cả lock cần thiết trong một lần |\n| **No preemption** (không giành lại được) | Không ai giật được lock thread khác đang giữ | Dùng `tryLock(timeout)` và chủ động nhả lock đang giữ nếu chờ quá lâu |\n| **Circular wait** (chờ vòng tròn) | Các thread chờ nhau thành vòng | Lấy lock theo thứ tự cố định, cách phổ biến nhất |",
        "Với `tryLock(timeout)`, thread **tự nhả** lock đã giữ khi không lấy được lock tiếp theo; không phải thread khác giật lock của nó.",
        "### Phân biệt deadlock và livelock",
        "**Livelock** (bận nhường nhau nhưng không tiến triển) là khi các thread vẫn chạy, nhưng cứ cùng nhả lock rồi cùng thử lại theo một nhịp.",
        "Giống hai người tránh nhau trên hành lang: cả hai cứ cùng bước sang một phía nên không ai đi qua được.",
        "| | Deadlock | Livelock |\n|---|---|---|\n| Thread làm gì? | Đứng chờ tài nguyên của nhau | Vẫn chạy, liên tục nhường nhau |\n| Có tiến triển không? | Không | Không |",
        "### Bẫy hay gặp",
        "- **Tưởng service chỉ chậm vì CPU thấp.** Deadlock với `synchronized` không tự timeout và không ném exception.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Deadlock là khi các thread giữ tài nguyên và chờ nhau thành vòng nên không ai đi tiếp được. Nó cần đủ bốn điều kiện Coffman: độc quyền, giữ và chờ, không giành lại được, chờ vòng tròn. Em thường phá vòng chờ bằng cách lấy lock theo thứ tự cố định. Nếu dùng `tryLock` có timeout, khi thất bại em phải nhả các lock đã giữ. Livelock khác ở chỗ thread vẫn chạy nhưng cứ nhường nhau nên cũng không tiến triển.",
      ],
      board: {
        "title": "Deadlock: mỗi bên giữ thứ bên kia cần",
        "highlight": "giữ thứ bên kia cần",
        "chips": [
          "4 điều kiện Coffman",
          "Phá một điều kiện là hết deadlock"
        ],
        "cards": [
          {
            "title": "Hai thread, hai lock",
            "diagram": {
              "kind": "hub",
              "inputs": [
                {
                  "label": "Thread 1: giữ A, chờ B"
                },
                {
                  "label": "Thread 2: giữ B, chờ A"
                }
              ],
              "center": "Vòng chờ A và B",
              "rulesTitle": "Đã chạy: sau 500 ms",
              "rules": [
                "Cả hai `BLOCKED`",
                "Không dòng \"done\" nào",
                "Không exception, CPU thấp"
              ]
            },
            "notes": [
              "Dễ chẩn đoán nhầm là service chậm."
            ],
            "takeaway": "Chờ nhau thành vòng thì không ai đi tiếp"
          },
          {
            "title": "Phá no preemption",
            "diagram": {
              "kind": "flow",
              "steps": [
                "giữ lock A",
                "tryLock(B, timeout)"
              ],
              "ok": [
                "Lấy được B",
                "Làm việc"
              ],
              "bad": [
                "Hết giờ",
                "Nhả lock đang giữ"
              ]
            },
            "notes": [
              "Cách phổ biến nhất là lấy lock theo thứ tự cố định, để phá circular wait."
            ],
            "takeaway": "Chờ quá lâu thì tự nhả lock"
          }
        ],
        "conclusion": "**Kết luận:** deadlock cần đủ 4 điều kiện, phá được một điều kiện là xong."
      },
      widget: "deadlock-order",
      widgetTitle: "Đổi thứ tự lấy lock",
      quiz: {
        question: "Deadlock khác livelock thế nào?",
        options: ["Giống nhau", "Deadlock: đứng yên chờ nhau; livelock: vẫn chạy nhưng liên tục nhường nhau nên không ai tiến triển", "Livelock chỉ có ở DB", "Deadlock chỉ có ở virtual thread"],
        answer: 1,
        explain: "Còn một dạng khác là starvation: một thread mãi không được tài nguyên vì thread khác luôn được ưu tiên. Nó không phải deadlock vì các thread khác vẫn chạy bình thường.",
      },
    },
    {
      id: "detect",
      title: "Phần 2: Phát hiện deadlock",
      scene: "detect",
      intro: [
        "**Phát hiện deadlock là tìm vòng chờ giữa các thread và lock để biết vì sao service đứng lại mà không báo lỗi.**",
        "### Ví dụ: lấy thread dump của JVM",
        "**Thread dump** (bản chụp trạng thái thread) cho biết mỗi thread đang chạy hay chờ ở đâu. Thay `<pid>` bằng mã tiến trình Java:",
        "```text\njstack <pid>\n# Hoặc:\njcmd <pid> Thread.print",
        "Khi phát hiện deadlock, JVM in đoạn `Found one Java-level deadlock`, kèm thread nào giữ lock nào và chờ lock nào.",
        "### Phát hiện trong code bằng ThreadMXBean",
        "`ThreadMXBean` là API quản lý thread của JVM. Trên Java 21, `findDeadlockedThreads()` tìm deadlock giữa các platform thread (thread gắn với thread của hệ điều hành), trả về ID của chúng hoặc `null` nếu không tìm thấy; nó không phát hiện deadlock giữa virtual thread.",
        "```java\nvar bean = java.lang.management.ManagementFactory.getThreadMXBean();\nlong[] ids = bean.findDeadlockedThreads();\nif (ids != null) {\n    System.out.println(\"deadlocked count=\" + ids.length);\n    for (var info : bean.getThreadInfo(ids)) {\n        System.out.println(info.getThreadName() + \" waits \"\n                + info.getLockName() + \" held by \" + info.getLockOwnerName());\n    }\n}",
        "Đã chạy thử: `deadlocked count=2`, với dòng `transfer-1-to-2 waits … held by transfer-2-to-1` cho biết thread chuyển tiền đang chờ lock do thread chuyển ngược chiều giữ.",
        "### Thói quen đọc dump",
        "- **Đặt tên thread** theo công việc để nhìn dump biết ngay thread nào đang làm gì.",
        "- **Chụp 2 đến 3 lần**, cách nhau vài giây, rồi so các lần chụp với nhau.",
        "- **Dùng `/actuator/threaddump`** khi không vào được máy chủ, nếu endpoint đã được bật và bạn có quyền truy cập.",
        "### Bẫy hay gặp",
        "- **Chờ exception hoặc timeout để nhận ra deadlock.** Deadlock với `synchronized` không tự ném exception hay timeout.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Khi nghi service bị deadlock, em lấy thread dump bằng `jstack` hoặc `jcmd`. Em tìm đoạn `Found one Java-level deadlock` để xem thread nào giữ và chờ lock nào. Em chụp 2 đến 3 lần cách nhau vài giây để so trạng thái. Trong code, em dùng `ThreadMXBean.findDeadlockedThreads()` để tìm các thread mắc deadlock.",
      ],
      quiz: {
        question: "Service treo, CPU thấp, request timeout hàng loạt. Bước đầu tiên?",
        options: ["Restart ngay", "Lấy thread dump 2-3 lần: tìm deadlock, thread BLOCKED cùng lock, thread chờ HikariPool.getConnection", "Tăng heap", "Tắt GC"],
        answer: 1,
        explain: "Song song xem metric connection pool và log DB.",
      },
    },
    {
      id: "avoid",
      title: "Phần 3: Phòng tránh deadlock",
      scene: "avoid",
      intro: [
        "**Phòng tránh deadlock là bỏ khả năng chờ thành vòng, thường bằng cách buộc mọi thread lấy lock theo cùng thứ tự.**",
        "### Ví dụ: hai giao dịch chuyển tiền ngược chiều",
        "Mỗi giao dịch cần khoá cả tài khoản gửi lẫn nhận. Nếu luôn khoá bên gửi trước, hai giao dịch ngược chiều có thể chờ nhau:",
        "```java\nvoid transfer(Account from, Account to, long amount) {\n    synchronized (from) {\n        synchronized (to) {\n            from.balance -= amount;\n            to.balance += amount;\n        }\n    }\n}",
        "Đoạn minh hoạ giả sử tài khoản và số tiền đã hợp lệ, mỗi tài khoản có một object dùng chung. `Account` có `id` duy nhất, không đổi và `balance` kiểu `long`.",
        "| Giao dịch | Lock đầu | Lock tiếp theo |\n|---|---|---|\n| Tài khoản 1 sang 2 | Tài khoản 1 | Tài khoản 2 |\n| Tài khoản 2 sang 1 | Tài khoản 2 | Tài khoản 1 |",
        "Đây là vòng chờ đã gặp (Phần 1).",
        "### Sửa: luôn khoá tài khoản id nhỏ trước",
        "```java\nvoid transfer(Account from, Account to, long amount) {\n    Account first = from.id < to.id ? from : to;\n    Account second = from.id < to.id ? to : from;\n    synchronized (first) {\n        synchronized (second) {\n            from.balance -= amount;\n            to.balance += amount;\n        }\n    }\n}",
        "Cả hai giao dịch đều xin lock tài khoản 1 trước, nên không còn vòng chờ.",
        "Đã chạy thử: hai giao dịch từ 1 sang 2 và từ 2 sang 1 chạy đồng thời đều xong, mất 415 ms trong lần đo này.",
        "### Khi không áp được thứ tự",
        "- Dùng `tryLock` có timeout (giới hạn thời gian chờ).",
        "- Không lấy được lock tiếp theo thì nhả hết các lock đã giữ.",
        "- Chờ ngẫu nhiên rồi thử lại để tránh **livelock** (cùng nhường nhau nhưng không tiến triển). Nếu cùng nhả và cùng thử lại sau đúng một khoảng, hai thread có thể va nhau mãi.",
        "### Bẫy hay gặp",
        "- **Gọi callback hoặc HTTP khi đang giữ lock.** Không biết code đó chạy bao lâu thì không kiểm soát được thời gian giữ lock, các thread khác phải chờ theo.",
        "- **Để code được gọi lấy thêm lock.** Callback (hàm được gọi lại) có thể lấy lock khác và tạo vòng chờ mà bạn không nhìn thấy.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em ưu tiên lấy lock theo thứ tự cố định, ví dụ tài khoản id nhỏ trước, để phá vòng chờ. Nếu không áp được thứ tự, em dùng `tryLock` có timeout, thất bại thì nhả hết lock đã giữ. Em chờ ngẫu nhiên trước khi thử lại để hai thread không va nhau mãi. Em cũng tránh gọi callback hoặc HTTP trong lúc giữ lock vì chúng kéo dài thời gian chờ và có thể lấy thêm lock.",
      ],
      takeaway: {
        lines: [
          "Lấy lock theo thứ tự cố định. Không áp được thứ tự thì `tryLock` có timeout, nhả hết rồi chờ ngẫu nhiên trước khi thử lại.",
          "Không gọi callback hay HTTP khi đang giữ lock.",
        ],
      },
      quiz: {
        question: "Vì sao cần sleep ngẫu nhiên trước khi thử lại tryLock?",
        options: ["Để giảm CPU", "Để hai thread không thử lại cùng nhịp mãi (livelock)", "Để GC chạy", "Không cần"],
        answer: 1,
        explain: "Chờ ngẫu nhiên làm lệch nhịp để một bên thắng.",
      },
      parts: [
        {
          id: "avoid-db",
          senior: true,
          title: "Deadlock ở database",
          intro: [
            "**Deadlock ở database là vòng chờ giữa các transaction đang giữ row lock (khoá dòng), khiến DB phải huỷ một transaction để bên còn lại chạy tiếp.**",
            "### Ví dụ: update hai row ngược thứ tự",
            "Khi một {{transaction|transaction}} `UPDATE` một row, row đó bị khoá tới khi transaction kết thúc. Hai transaction chạy đồng thời có thể mắc vào vòng chờ:",
            "```sql\n-- Transaction 1, trên connection thứ nhất:\nBEGIN;\nUPDATE account SET balance = balance - 100 WHERE id = 1;\n-- Chờ transaction 2 update id = 2, rồi chạy:\nUPDATE account SET balance = balance + 100 WHERE id = 2;\nCOMMIT;\n\n-- Transaction 2, trên connection thứ hai:\nBEGIN;\nUPDATE account SET balance = balance - 100 WHERE id = 2;\nUPDATE account SET balance = balance + 100 WHERE id = 1;\nCOMMIT;",
            "Mỗi bên giữ một row và chờ row kia, giống vòng chờ giữa thread (Phần 1).",
            "### Sửa: update cùng thứ tự id",
            "```sql\n-- Transaction chuyển từ id = 2 sang id = 1:\nBEGIN;\nUPDATE account SET balance = balance + 100 WHERE id = 1;\nUPDATE account SET balance = balance - 100 WHERE id = 2;\nCOMMIT;",
            "Cả hai chiều chuyển tiền đều update id nhỏ trước. Giữ transaction ngắn để row bị khoá ít thời gian nhất.",
            "### Khi DB đã phát hiện deadlock",
            "- DB tự phát hiện vòng chờ và {{rollback|rollback}} một transaction để bên kia chạy tiếp.",
            "| DB | Lỗi báo về |\n|---|---|\n| MySQL | Mã lỗi `1213` |\n| PostgreSQL | `deadlock detected` |",
            "- Spring dịch lỗi thành một exception con của `PessimisticLockingFailureException`.",
            "### Bẫy hay gặp",
            "- **Chỉ retry câu SQL bị lỗi.** Phải retry (thử lại) cả transaction vì transaction bị rollback đã mất hết thay đổi.",
          ],
          quiz: {
            question: "Hai transaction cùng chuyển tiền giữa tài khoản 1 và 2 theo hai chiều ngược nhau, DB báo deadlock. Sửa thế nào?",
            options: ["Tăng timeout của DB", "Luôn update tài khoản id nhỏ trước, và retry cả transaction khi gặp lỗi deadlock", "Bỏ transaction đi", "Thêm synchronized vào service"],
            answer: 1,
            explain: "Cùng thứ tự thì không có vòng chờ. Retry cả transaction vì bên bị DB chọn rollback đã mất hết thay đổi.",
          },
        },
      ],
    },
    {
      id: "threadlocal",
      title: "Phần 4: ThreadLocal",
      scene: "tl",
      intro: [
        "**`ThreadLocal` lưu một giá trị riêng cho từng thread, giúp code trên cùng thread đọc dữ liệu mà không phải truyền qua từng tham số.**",
        "### Ví dụ: user riêng của từng thread",
        "```java\nclass RequestUser {\n    static final ThreadLocal<String> CURRENT_USER = new ThreadLocal<>();\n\n    static String handle() {\n        try {\n            CURRENT_USER.set(\"alice\");\n            return CURRENT_USER.get();\n        } finally {\n            CURRENT_USER.remove();\n        }\n    }\n}",
        "- `set()` cất giá trị vào thread hiện tại.",
        "- `get()` đọc giá trị của chính thread đó.",
        "- `remove()` xoá giá trị khỏi thread đó khi xử lý xong.",
        "### Vì sao cùng biến mà dữ liệu khác nhau?",
        "Mỗi `Thread` có một map (bảng ánh xạ) riêng: key (khoá) là `ThreadLocal`, value (giá trị) là dữ liệu đã cất.",
        "Hình dung mỗi thread có một **ngăn tủ cá nhân**, còn `ThreadLocal` là nhãn dán trên ngăn. Thread A cất \"alice\" thì thread B mở cùng nhãn vẫn chỉ thấy ngăn của B.",
        "### Spring dùng ở đâu?",
        "Trong luồng xử lý đồng bộ của Tomcat, một request chạy trên một thread từ đầu tới cuối. Spring có thể giữ dữ liệu request trong `ThreadLocal` để các đoạn code trên thread đó cùng đọc.",
        "| Thành phần | Dữ liệu gắn với thread |\n|---|---|\n| `SecurityContextHolder` | User đang đăng nhập |\n| `@Transactional` | Transaction đang chạy |\n| MDC (ngữ cảnh chẩn đoán dùng cho log) | Metadata như `requestId` |",
        "Các bẫy khi dùng thread pool hoặc chuyển sang thread khác nằm ở hai phần ngay dưới.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> `ThreadLocal` cho mỗi thread một giá trị riêng dù cùng truy cập một biến `ThreadLocal`. Mỗi `Thread` giữ map riêng nên thread này không đọc giá trị của thread khác qua biến đó. Spring dùng cơ chế này cho user đang đăng nhập, transaction và MDC của log trong luồng xử lý đồng bộ. Em luôn gọi `remove()` trong `finally` khi tự đặt dữ liệu vì thread của pool sẽ được dùng lại.",
      ],
      quiz: {
        question: "Vì sao Spring đọc được user đang đăng nhập ở bất kỳ đâu trong request mà không cần truyền tham số?",
        options: [
          "Vì user được lưu trong một field static dùng chung",
          "Vì mỗi request chạy trên một thread, và SecurityContextHolder giữ user trong ThreadLocal của thread đó",
          "Vì Spring đọc lại từ database mỗi lần",
          "Vì user nằm trong session HTTP",
        ],
        answer: 1,
        explain: "ThreadLocal cho mỗi thread một bản riêng, nên hai request song song trên hai thread không thấy user của nhau.",
      },
      parts: [
        {
          id: "threadlocal-leak",
          senior: true,
          title: "Bẫy: thread pool tái sử dụng thread",
          intro: [
            "**Rò dữ liệu với `ThreadLocal` xảy ra khi thread của pool được dùng lại nhưng vẫn giữ giá trị từ request trước.**",
            "### Ví dụ: request xong nhưng giá trị vẫn còn",
            "```java\nstatic final ThreadLocal<String> CURRENT_USER = new ThreadLocal<>();\n\nvoid handleRequest() {\n    CURRENT_USER.set(\"alice\");\n    // Xử lý request, nhưng quên remove().\n}",
            "Thread của Tomcat hay executor (bộ thực thi task) không chết sau mỗi request. Nó được trả về thread pool (nhóm thread dùng lại), nên ngăn tủ vẫn còn nguyên.",
            "### Sửa: dọn trong finally",
            "```java\nvoid handleRequest() {\n    try {\n        CURRENT_USER.set(\"alice\");\n        // Xử lý request.\n    } finally {\n        CURRENT_USER.remove();\n    }\n}",
            "### Bẫy hay gặp",
            "- **Rò dữ liệu giữa request.** Request sau chạy trên cùng thread có thể đọc dữ liệu request trước. Với user id hoặc tenant id (mã đơn vị dùng chung hệ thống), đây là lỗi bảo mật.",
            "- **Memory leak (rò bộ nhớ).** Value còn trong map thì còn bị thread giữ tham chiếu; thread của pool có thể sống suốt đời ứng dụng. Object lớn không được `remove()` có thể nằm lại và không được GC (bộ thu gom rác) dọn trong suốt thời gian đó.",
          ],
          board: {
            "title": "Quên remove(): giá trị ở lại trên thread của pool",
            "highlight": "giá trị ở lại",
            "chips": [
              "Rò dữ liệu giữa request",
              "Rò bộ nhớ"
            ],
            "cards": [
              {
                "title": "Pool 1 thread",
                "diagram": {
                  "kind": "flow",
                  "steps": [
                    "Request 1: set(\"alice\")",
                    "Request 1 xong, thread về pool",
                    "Request 2 chạy trên thread đó"
                  ],
                  "ok": [
                    "remove() trong finally",
                    "Request 2 đọc null"
                  ],
                  "bad": [
                    "Quên remove()",
                    "Request 2 đọc \"alice\""
                  ]
                },
                "notes": [
                  "Đã chạy pool 1 thread, kết quả đúng như hai nhánh trên."
                ],
                "code": "try {\n  CURRENT_USER.set(\"alice\");\n  // xử lý request\n} finally {\n  CURRENT_USER.remove();\n}",
                "takeaway": "Một dòng remove() chặn cả hai loại rò"
              }
            ],
            "conclusion": "**Kết luận:** `set` thì phải `remove()` trong `finally`."
          },
          predict: {
            question: "Pool chỉ có 1 thread. Request 1 gọi `CURRENT_USER.set(\"alice\")` rồi quên `remove()`. Request 2 chạy trên pool đó và gọi `CURRENT_USER.get()`. Nó đọc ra gì?",
            options: ["`null`, vì là request mới", "`\"alice\"`", "Ném `IllegalStateException`", "Tuỳ GC đã chạy hay chưa"],
            answer: 1,
            explain: "Hai request chạy trên cùng một thread, nên cùng một ngăn tủ. Không ai dọn thì giá trị của request 1 vẫn nằm đó.",
          },
          widget: "threadlocal-leak",
          widgetTitle: "Quên remove() thì sao",
          after: [
            "Đã chạy pool 1 thread: request 1 set \"alice\" quên remove thì request 2 đọc ra \"alice\"; remove trong finally thì đọc ra `null`.",
          ],
          takeaway: {
            lines: [
              "`set` thì phải `remove()` trong `finally`: một dòng chặn cả rò dữ liệu lẫn rò bộ nhớ.",
            ],
          },
          quiz: {
            question: "Vì sao quên remove() ThreadLocal trong web app gây rò bộ nhớ?",
            options: [
              "Vì ThreadLocal tự nhân bản value",
              "Vì value sống cùng thread, mà thread của pool được dùng lại và sống suốt đời ứng dụng",
              "Vì GC không chạy trên thread của Tomcat",
              "Vì ThreadLocal là static",
            ],
            answer: 1,
            explain: "Thread không chết thì map của nó không mất, value không bao giờ được dọn. remove() trong finally giải quyết cả rò bộ nhớ lẫn rò dữ liệu.",
          },
        },
        {
          id: "threadlocal-async",
          title: "ThreadLocal không tự sang thread khác",
          intro: [
            "**`ThreadLocal` không tự truyền dữ liệu sang thread khác, nên task chạy bất đồng bộ phải nhận metadata cần dùng và tự mở transaction riêng.**",
            "### Ví dụ: chuyển sang CompletableFuture",
            "```java\nstatic final ThreadLocal<String> CURRENT_USER = new ThreadLocal<>();\n\nString readOnWorker() {\n    try {\n        CURRENT_USER.set(\"alice\");\n        return java.util.concurrent.CompletableFuture\n                .supplyAsync(() -> CURRENT_USER.get()).join();\n    } finally {\n        CURRENT_USER.remove();\n    }\n}",
            "Ngăn tủ thuộc về từng thread. `@Async`, `CompletableFuture.supplyAsync` hay executor chuyển việc sang thread khác thì không tự mang ngăn tủ đi theo.",
            "Đã chạy thử: trong `supplyAsync`, đọc `ThreadLocal` ra `null`.",
            "- Log trên worker (thread làm việc) mất `requestId` trong MDC (ngữ cảnh chẩn đoán dùng cho log).",
            "- `SecurityContext` (ngữ cảnh bảo mật) trên worker không tự có user của thread gọi.",
            "- Spring giữ {{transaction|transaction}} của `@Transactional` trong `ThreadLocal` qua `TransactionSynchronizationManager`. Code trên thread khác **không thuộc** transaction đó.",
            "### Sửa metadata bằng TaskDecorator",
            "`TaskDecorator` là hook (điểm can thiệp) của executor trong Spring. Nó chạy trên thread gọi để chụp metadata (dữ liệu ngữ cảnh) chỉ đọc, rồi đặt lại trên thread của pool trước khi task chạy và dọn khi xong.",
            "Ví dụ chỉ truyền MDC vào một executor chuyên chạy task nền:",
            "```java\norg.springframework.core.task.TaskDecorator decorator = task -> {\n    var captured = org.slf4j.MDC.getCopyOfContextMap();\n    return () -> {\n        var previous = org.slf4j.MDC.getCopyOfContextMap();\n        try {\n            if (captured == null) org.slf4j.MDC.clear();\n            else org.slf4j.MDC.setContextMap(captured);\n            task.run();\n        } finally {\n            org.slf4j.MDC.clear();\n            if (previous != null) org.slf4j.MDC.setContextMap(previous);\n        }\n    };\n};\n// Gắn trước khi executor nhận task:\nexecutor.setTaskDecorator(decorator);",
            "- `executor` ở ví dụ là `ThreadPoolTaskExecutor` của Spring. Task phải chạy qua executor đã gắn decorator; `supplyAsync` dùng pool mặc định không tự dùng decorator này.",
            "- Thông tin quyền cũng cần được chụp từ thread gọi, đặt trên worker và dọn khi xong; chỉ truyền ngữ cảnh cần đọc, không dùng chung trạng thái có thể sửa.",
            "### Transaction của worker phải độc lập",
            "| Dữ liệu | Cách xử lý khi sang worker |\n|---|---|\n| MDC, `requestId`, thông tin quyền chỉ đọc | Chụp và đặt lại bằng `TaskDecorator`, dọn khi xong |\n| Transaction, connection, persistence context (ngữ cảnh quản lý entity) | Không chép sang thread khác |",
            "- Worker nhận `requestId` để ghi log, rồi gọi một service `@Transactional` qua proxy (đối tượng trung gian của Spring).",
            "- Transaction của worker mở và commit độc lập với transaction của thread gọi. Không giả định hai transaction rollback chung.",
            "- Nếu worker chỉ được chạy sau khi transaction gọi đã commit, dùng sự kiện sau commit hoặc outbox (lưu việc cần phát cùng transaction để xử lý sau commit).",
            "### Bẫy hay gặp",
            "- **Dùng `InheritableThreadLocal` để truyền theo từng request vào pool.** Nó chỉ chép giá trị lúc thread con được tạo. Thread của pool được tạo một lần rồi dùng lại, nên giá trị được kế thừa thuộc lần tạo đầu, không phải request hiện tại.",
          ],
          takeaway: {
            lines: [
              "Chuyển việc sang thread khác là mất mọi thứ trong ThreadLocal: MDC, SecurityContext, cả transaction. `TaskDecorator` truyền được metadata (requestId, quyền), còn worker tự mở transaction riêng, không chép transaction của thread gọi.",
            ],
          },
          quiz: {
            question: "Trong @Transactional, gọi CompletableFuture.supplyAsync(() -> repo.save(x)): save có nằm trong transaction không?",
            options: ["Có", "Không: transaction gắn với thread gọi qua ThreadLocal, thread của pool không có nó", "Chỉ khi dùng virtual thread", "Tuỳ database"],
            answer: 1,
            explain: "Transaction nằm trong ThreadLocal của thread gọi, thread của pool không thấy nó. save chạy trong transaction riêng của worker (nếu repository có @Transactional mặc định) hoặc không trong transaction nào, và không rollback theo transaction ngoài. Chép MDC bằng TaskDecorator không làm worker nhập vào transaction đó.",
          },
        },
      ],
    },
    {
      id: "virtual-threads",
      title: "Phần 5: Virtual threads",
      scene: "vt",
      intro: [
        "**Virtual thread (thread ảo) của Java 21 là thread do JVM quản lý, giúp phục vụ nhiều tác vụ đang chờ mà không cần giữ một platform thread (thread gắn với thread của hệ điều hành) cho mỗi tác vụ.**",
        "### Ví dụ: một virtual thread cho mỗi task",
        "```java\ntry (var executor = java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()) {\n    executor.submit(() -> {\n        Thread.sleep(100);\n        return null;\n    });\n}",
        "### Carrier thread và unmount là gì?",
        "- **Carrier thread** (thread nền chở virtual thread) là platform thread, tức thread gắn với thread của hệ điều hành, mà JVM dùng để chạy virtual thread.",
        "- Mặc định số carrier bằng số CPU.",
        "- Khi virtual thread chặn I/O (đọc, ghi dữ liệu) hoặc sleep, JVM có thể **unmount** (gỡ khỏi carrier), cho carrier chạy việc khác. Trường hợp bị ghim vào carrier nằm ở phần kế tiếp.",
        "### Bật trong Spring Boot",
        "Với Spring Boot 3.2 trở lên trên Java 21, đặt trong `application.properties`:",
        "```text\nspring.threads.virtual.enabled=true",
        "### Chờ rẻ hơn, không tính nhanh hơn",
        "| Loại tác vụ | Virtual thread giúp gì? |\n|---|---|\n| I/O-bound (chủ yếu chờ DB, HTTP) | Việc chờ không cần giữ riêng một carrier, nên phục vụ được nhiều việc đang chờ |\n| CPU-bound (chủ yếu tính toán) | Không làm CPU tính nhanh hơn |",
        "Đã chạy thử: tác vụ CPU-bound cho kết quả ngang nhau vì máy vẫn chỉ có 8 CPU.",
        "### Bẫy hay gặp",
        "- **Tưởng virtual thread giữ JVM sống.** Virtual thread luôn là daemon (thread không giữ JVM sống khi các thread không phải daemon đã kết thúc).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Virtual thread của Java 21 do JVM quản lý và chạy trên các carrier thread. Khi chờ I/O hoặc sleep mà không bị pin, nó có thể được gỡ khỏi carrier để carrier chạy việc khác. Nó giúp phục vụ nhiều việc đang chờ, không làm tác vụ CPU-bound tính nhanh hơn. Với Spring Boot 3.2 trở lên trên Java 21, em bật bằng `spring.threads.virtual.enabled=true`. Virtual thread luôn là daemon.",
      ],
      predict: {
        question: "10.000 task, mỗi task `sleep(100)`. Chạy bằng pool 200 platform thread, rồi bằng một virtual thread cho mỗi task. Kết quả gần nhất?",
        options: [
          "Gần như bằng nhau",
          "Pool 200 thread khoảng 5 giây, virtual thread khoảng 0,2 giây",
          "Virtual thread chậm hơn vì tốn công gỡ ra gắn vào carrier",
          "Cả hai khoảng 100 ms",
        ],
        answer: 1,
        explain: "Pool 200 thread chỉ cho 200 task chờ cùng lúc, nên phải chạy 50 đợt × 100 ms. Virtual thread chờ không giữ carrier nên 10.000 task gần như chờ cùng lúc.",
      },
      widget: "vt-compare",
      widgetTitle: "Số đo virtual thread",
      after: [
        "Đã đo 10.000 task `sleep(100)`: pool 200 platform thread 5249 ms, virtual thread per task 168 ms.",
      ],
      quiz: {
        question: "Virtual thread giúp loại tác vụ nào?",
        options: ["CPU-bound", "I/O-bound với số lượng lớn (web request gọi DB, HTTP)", "Mọi loại đều nhanh hơn", "Chỉ batch job"],
        answer: 1,
        explain: "Nó làm việc chờ rẻ hơn để phục vụ nhiều việc đang chờ cùng lúc.",
      },
    },
    {
      id: "pinning",
      senior: true,
      title: "Phần 6: Pinning và các lưu ý",
      scene: "pin",
      intro: [
        "**Pinning (ghim) là khi virtual thread không thể rời carrier lúc chờ, khiến carrier bị chiếm và không chạy được việc khác.**",
        "### Ví dụ: chặn trong synchronized trên Java 21",
        "```java\nvoid waitWithMonitor(Object lock) throws InterruptedException {\n    synchronized (lock) {\n        Thread.sleep(100);\n    }\n}",
        "### Sửa trên Java 21: dùng ReentrantLock",
        "```java\nvoid waitWithLock(java.util.concurrent.locks.ReentrantLock lock)\n        throws InterruptedException {\n    lock.lock();\n    try {\n        Thread.sleep(100);\n    } finally {\n        lock.unlock();\n    }\n}",
        "Nếu các task cùng dùng một lock, chúng vẫn phải chạy lần lượt. Đổi lock chỉ tránh ghim carrier khi chờ, không bỏ yêu cầu loại trừ lẫn nhau.",
        "### Vì sao synchronized gây pinning?",
        "- Trên Java 21 đến 23, monitor (khoá nội tại) của `synchronized` gắn việc sở hữu lock với carrier thread. JVM không thể gỡ virtual thread trong lúc nó còn giữ monitor mà vẫn giữ đúng quyền sở hữu lock.",
        "- Vì vậy, chặn trong `synchronized` giữ carrier suốt thời gian chờ.",
        "- Java 24 đã sửa pinning do `synchronized` bằng JEP 491.",
        "Đã chạy thử: 100 virtual thread, mỗi task dùng lock riêng và `sleep(100)`, trong `synchronized` mất 1345 ms, với 8 carrier và 13 đợt. Dùng `ReentrantLock` mất 101 ms.",
        "Để thấy vị trí bị pin trên Java 21, thêm cờ JVM:",
        "```text\n-Djdk.tracePinnedThreads=short",
        "### Giới hạn số việc bằng Semaphore, không pool virtual thread",
        "Virtual thread rẻ nên tạo mới cho mỗi task. Gom chúng vào pool làm mất lợi thế phục vụ nhiều việc đang chờ.",
        "**`Semaphore(n)`** là bộ đếm `n` giấy phép: `acquire()` lấy một giấy, hết giấy thì chờ; `release()` trả lại giấy.",
        "```java\nvar permits = new java.util.concurrent.Semaphore(10);\ntry (var executor = java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()) {\n    for (int i = 0; i < 1000; i++) {\n        executor.submit(() -> {\n            permits.acquire();\n            try {\n                Thread.sleep(50);\n            } finally {\n                permits.release();\n            }\n            return null;\n        });\n    }\n}",
        "- DB connection pool (nhóm connection dùng lại) vẫn là giới hạn thật: virtual thread không tạo thêm connection cho DB.",
        "Đã chạy thử: 1000 virtual thread qua `Semaphore(10)`, mô phỏng pool 10 connection, mỗi việc giữ 50 ms, mất 5424 ms. Mỗi lúc chỉ 10 việc chạy, nên 1000 / 10 × 50 ms ≈ 5 giây.",
        "### Bẫy hay gặp",
        "- **Bật virtual thread rồi bỏ qua pinning.** Trên Java 21 đến 23, chặn trong `synchronized` có thể chiếm hết carrier; dùng `ReentrantLock` cho đoạn đó hoặc lên Java 24 trở lên.",
        "- **Dùng pool virtual thread để giới hạn tải DB.** Tạo virtual thread theo task, dùng `Semaphore` để giới hạn số việc cần tài nguyên khan hiếm.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Pinning là khi virtual thread bị ghim vào carrier trong lúc chờ nên carrier không chạy được việc khác. Trên Java 21 đến 23, chặn trong `synchronized` gây trường hợp này; em kiểm tra bằng `-Djdk.tracePinnedThreads=short`. Em dùng `ReentrantLock` cho đoạn chặn hoặc nâng lên Java 24 vì JEP 491 đã sửa pinning do `synchronized`. Em không pool virtual thread mà tạo theo task, rồi dùng `Semaphore` nếu cần giới hạn số việc. DB connection pool vẫn giới hạn số việc truy cập DB cùng lúc.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Tránh chặn trong `synchronized` trên Java 21 đến 23: dùng `ReentrantLock` hoặc lên Java 24 trở lên.",
        ],
      },
      quiz: {
        question: "Bật virtual threads cho app dùng JDBC driver cũ nhiều synchronized quanh I/O trên Java 21 có thể gây gì?",
        options: ["Nhanh gấp đôi", "Có thể chậm hơn vì pinning", "Không ảnh hưởng", "Lỗi biên dịch"],
        answer: 1,
        explain: "Kiểm tra bằng jdk.tracePinnedThreads hoặc JFR, nâng driver, hoặc lên Java 24+.",
      },
      parts: [
        {
          id: "coordination-tools",
          title: "Semaphore, CountDownLatch, CyclicBarrier",
          intro: [
            "**`Semaphore`, `CountDownLatch` và `CyclicBarrier` phối hợp thread bằng giấy phép, bộ đếm hoàn thành hoặc điểm hẹn, tuỳ việc cần giới hạn hay cần chờ.**",
            "### Ví dụ: Semaphore giới hạn việc chạy cùng lúc",
            "```java\nvar semaphore = new java.util.concurrent.Semaphore(10);\nRunnable task = () -> {\n    try {\n        semaphore.acquire();\n        try {\n            Thread.sleep(20);\n        } finally {\n            semaphore.release();\n        }\n    } catch (InterruptedException e) {\n        Thread.currentThread().interrupt();\n    }\n};",
            "- `Semaphore(10)` có 10 giấy phép, tối đa 10 thread vào đoạn được bảo vệ cùng lúc.",
            "- `acquire()` lấy một giấy, hết giấy thì chờ. Sau khi lấy được, luôn đặt `release()` trong `finally` để trả giấy.",
            "Đã chạy thử: ở thí nghiệm riêng, cho 100 virtual thread chạy task qua `Semaphore(10)`, mỗi việc 20 ms, số việc chạy cùng lúc cao nhất là 10.",
            "### CountDownLatch: một bên chờ nhiều việc xong",
            "```java\nvar latch = new java.util.concurrent.CountDownLatch(3);\nfor (int i = 0; i < 3; i++) {\n    Thread.startVirtualThread(() -> {\n        // Service đã khởi động xong.\n        latch.countDown();\n    });\n}\nlatch.await();",
            "- `CountDownLatch(3)` là bộ đếm lùi dùng một lần. Thread chính gọi `await()`, mỗi service khởi động xong gọi `countDown()`.",
            "- Đủ 3 lần thì `await()` trả về. Latch không đặt lại để dùng lần nữa được.",
            "Đã chạy thử: ở thí nghiệm riêng có thêm lệnh in sau `await()`, `main` chỉ in dòng \"3 services up\" sau khi cả 3 thread đã gọi `countDown()`.",
            "### CyclicBarrier: các thread chờ lẫn nhau",
            "```java\nvar barrier = new java.util.concurrent.CyclicBarrier(3);\nvar threads = new java.util.ArrayList<Thread>();\nfor (int i = 0; i < 3; i++) {\n    threads.add(Thread.startVirtualThread(() -> {\n        try {\n            barrier.await();\n            // Cả nhóm đã tới điểm hẹn, tiếp tục công việc.\n        } catch (InterruptedException e) {\n            Thread.currentThread().interrupt();\n        } catch (java.util.concurrent.BrokenBarrierException e) {\n            throw new IllegalStateException(e);\n        }\n    }));\n}\nfor (Thread thread : threads) {\n    thread.join();\n}",
            "- `CyclicBarrier(3)` là điểm hẹn dùng lại được. Cả 3 thread gọi `await()` và chờ nhau; thread thứ 3 tới thì cả nhóm được đi tiếp.",
            "Đã chạy thử: ở thí nghiệm riêng có thêm lệnh in và cho 3 thread tới lệch nhau 50 ms, tất cả đều in \"waits\" trước, rồi cả ba cùng \"continues\".",
            "### So sánh nhanh",
            "| Công cụ | Ai chờ ai? | Dùng lại được? |\n|---|---|---|\n| `Semaphore` | Thread mới chờ giấy phép được trả lại | Có, qua `acquire()` và `release()` |\n| `CountDownLatch` | Một bên chờ nhiều việc xong, bên chờ và bên làm khác nhau | Không, bộ đếm dùng một lần |\n| `CyclicBarrier` | Các thread chờ lẫn nhau, ai cũng vừa chờ vừa làm | Có, cho lần hẹn tiếp theo |",
            "### Bẫy hay gặp",
            "- **Dùng `CountDownLatch` cho nhiều vòng hẹn.** Latch không reset được; nếu các thread cần chờ nhau qua nhiều vòng, chọn `CyclicBarrier`.",
          ],
          quiz: {
            question: "Main cần chờ 3 service khởi động xong rồi mới chạy tiếp, mỗi service là một thread. Chọn gì?",
            options: ["`Semaphore(3)`", "`CountDownLatch(3)`: mỗi service `countDown()`, main `await()`", "`CyclicBarrier(3)` với main không tham gia", "`synchronized`"],
            answer: 1,
            explain: "Một bên (main) chờ ba việc xong, chỉ cần một lần: đúng CountDownLatch. CyclicBarrier là để các thread chờ lẫn nhau và dùng lại được.",
          },
        },
      ],
    },
    {
      id: "multi-instance",
      senior: true,
      title: "Phần 7: Race khi chạy nhiều instance",
      scene: "multi",
      intro: [
        "**Race condition (lỗi tranh chấp) giữa nhiều instance xảy ra khi các bản chạy ứng dụng cùng sửa dữ liệu chung, còn lock trong từng JVM không bảo vệ được nhau.**",
        "### Ví dụ: synchronized vẫn bán vượt kho",
        "```java\nsynchronized boolean buy(java.sql.Connection db, long id)\n        throws java.sql.SQLException {\n    // Connection dùng auto-commit; mọi instance đọc cùng DB.\n    try (var query = db.prepareStatement(\n            \"SELECT stock FROM product WHERE id = ?\")) {\n        query.setLong(1, id);\n        try (var rows = query.executeQuery()) {\n            if (!rows.next() || rows.getInt(1) < 1) return false;\n        }\n    }\n    try (var update = db.prepareStatement(\n            \"UPDATE product SET stock = stock - 1 WHERE id = ?\")) {\n        update.setLong(1, id);\n        return update.executeUpdate() == 1;\n    }\n}",
        "Mỗi instance (bản chạy ứng dụng) có JVM và object service riêng, nhưng đọc cùng row trong DB. `synchronized` chỉ khoá trong một JVM, không chặn request vào JVM khác.",
        "Chạy 3 instance, hai request vào hai instance có thể cùng thấy \"còn 1\" rồi cùng trừ: bán 2 trong khi kho chỉ có 1.",
        "### Sửa: update có điều kiện ở DB dùng chung",
        "```sql\nUPDATE product\nSET stock = stock - 1\nWHERE id = ? AND stock >= 1;",
        "`?` là tham số id được bind qua JDBC. Kiểm tra số row bị ảnh hưởng: một row là trừ kho thành công, không có row nào thì không nhận đơn theo lần update đó.",
        "### Các lựa chọn phối hợp qua dữ liệu chung",
        "| Cách | Cơ chế và khi dùng |\n|---|---|\n| Update có điều kiện | Kiểm tra tồn kho và trừ trong cùng câu SQL, rồi kiểm tra số row bị ảnh hưởng |\n| `@Version` | Optimistic lock (khoá lạc quan), phát hiện dữ liệu đã bị bên khác sửa qua phiên bản |\n| `SELECT ... FOR UPDATE` | Khoá row trong transaction, dùng khi tranh chấp cao |\n| Distributed lock (khoá phân tán) | Redis với TTL (thời hạn tự hết lock), lựa chọn cuối cùng |",
        "### Bẫy hay gặp",
        "- **Thêm `synchronized` vào service rồi chạy nhiều instance.** Mỗi JVM vẫn có lock riêng; phải phối hợp ở DB hoặc bằng distributed lock.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> `synchronized` chỉ bảo vệ các thread dùng cùng lock trong một JVM, không chống được bán vượt kho giữa nhiều instance. Em đặt kiểm soát ở DB dùng chung, thường bằng update có điều kiện và kiểm tra số row bị ảnh hưởng. Các lựa chọn khác là `@Version` hoặc `SELECT ... FOR UPDATE` khi tranh chấp cao. Distributed lock bằng Redis có TTL là lựa chọn cuối cùng.",
      ],
      quiz: {
        question: "Vì sao synchronized không chống được bán vượt kho khi chạy 3 instance?",
        options: ["Vì synchronized chậm", "Mỗi instance là một JVM với lock riêng; phải khoá ở DB hoặc dùng distributed lock", "Vì DB không hỗ trợ", "Vì cần volatile"],
        answer: 1,
        explain: "Sẽ học sâu ở tuần 5-6 với JPA locking.",
      },
    },
  ],
  modelAnswer:
    "Deadlock là khi các thread chờ nhau thành vòng; cần đủ 4 điều kiện Coffman, em phá circular wait bằng cách lấy lock theo thứ tự cố định, ví dụ khoá id nhỏ trước, hoặc dùng tryLock có timeout. Khi service treo mà CPU thấp em lấy thread dump bằng jstack, JVM in sẵn đoạn Found one Java-level deadlock; ở DB thì DB tự phát hiện, em update theo thứ tự id và retry transaction. ThreadLocal cho mỗi thread một bản sao, Spring dùng cho SecurityContext, transaction và MDC; vì thread pool tái sử dụng thread nên em luôn remove trong finally, và dùng TaskDecorator để truyền requestId và quyền sang thread của @Async; transaction thì worker tự mở riêng, không chép. Virtual thread làm việc chờ I/O rẻ hơn: em đo 10 nghìn task chờ 100 ms, pool 200 thread mất 5 giây, virtual thread mất khoảng 170 ms; nhưng không giúp CPU-bound, ở Java 21 tránh chặn trong synchronized vì pinning, và DB pool vẫn là giới hạn thật. Khi chạy nhiều instance em khoá ở DB bằng update có điều kiện hoặc @Version, không dựa vào synchronized.",
  cards: [
    { q: "Hai thread lấy hai lock theo thứ tự ngược nhau. Phòng thế nào?", a: "Phá circular wait: mọi nơi lấy lock theo một thứ tự cố định (ví dụ id nhỏ trước). Hoặc dùng tryLock có timeout, không lấy được thì nhả hết rồi thử lại." },
    { q: "Service treo nhưng CPU thấp. Làm gì trước tiên?", a: "Lấy thread dump bằng jstack. Nếu có vòng chờ lock, JVM in sẵn Found one Java-level deadlock. CPU thấp vì các thread đang chờ, không chạy." },
    { q: "Dùng ThreadLocal trong thread pool thì phải làm gì?", a: "remove() trong finally. Thread của pool được dùng lại, nên giá trị cũ rò sang request sau và giữ bộ nhớ." },
    { q: "Việc @Async cần requestId của request gốc để ghi log. Làm thế nào?", a: "TaskDecorator: chụp MDC trên thread gọi rồi đặt lại trên thread worker. InheritableThreadLocal không đủ với pool vì chỉ chép lúc thread được tạo." },
    { q: "Worker @Async có nằm trong transaction của thread gọi không?", a: "Không, transaction gắn với ThreadLocal của thread gọi. Worker mở transaction riêng qua service @Transactional. Việc chỉ nên chạy sau khi giao dịch gọi đã commit thì dùng sự kiện after-commit hoặc outbox." },
    { q: "Khi nào virtual thread giúp ích?", a: "Khi tác vụ chờ I/O nhiều. Không giúp việc CPU-bound; ở Java 21 tránh chặn bên trong synchronized vì pinning; DB pool vẫn là giới hạn thật." },
  ],
};
