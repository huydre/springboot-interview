import timeline from "../timelines/thread.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Every output below was observed on JDK 21 (8 CPUs).
export const thread: Lesson = {
  slug: "thread",
  crumb: "Thread Basics",
  // Per-scene clips cut by `video-kit/pipeline.py <project> publish`, which also rewrites videoVersion.
  videoDir: "/videos/thread-basics",
  videoVersion: "c55cb644",
  scenes: timeline as Scene[],
  title: "Thread Basics: nền móng của concurrency",
  subtitle:
    "Process và thread (chung heap, riêng stack), Runnable và Callable, submit() nuốt exception, 6 trạng thái thread, start() vs run(), daemon thread, và interrupt là cơ chế hợp tác.",
  openingQuiz: {
    question: 'Thread t = new Thread(task, "my-thread"); t.run(); task in tên thread hiện tại. Kết quả là gì?',
    options: ["run in my-thread", "run in main", "IllegalThreadStateException", "Không in gì vì chưa start()"],
    answer: 1,
    explain:
      "run() chỉ là gọi method bình thường trên thread hiện tại. Đã chạy: in \"run in main\". Muốn có thread mới phải gọi start(), khi đó in \"run in my-thread\".",
  },
  roadmap: [
    "Chặng 1: process vs thread, vì sao singleton bean phải stateless; Runnable, Callable, submit() vs execute().",
    "Chặng 2: 6 trạng thái thread (không có RUNNING) và các bẫy khi đọc thread dump.",
    "Chặng 3: start() vs run() và join(), daemon thread, interrupt.",
  ],
  sections: [
    {
      id: "process-thread",
      title: "Phần 1: Process và Thread",
      scene: "proc",
      intro: [
        "**Process là chương trình đang chạy với vùng nhớ riêng; thread là luồng thực thi bên trong process để thực hiện công việc của chương trình.**",
        "Mỗi lần chạy `java -jar app.jar` tạo một process. Trong cùng JVM, các thread dùng chung **heap** (vùng nhớ chứa object và static field), nhưng mỗi thread có **stack** (vùng nhớ cho biến local và lời gọi method) riêng.",
        "### Ví dụ: biến local vẫn trỏ tới danh sách dùng chung",
        "```java\nclass SharedList {\n    private final java.util.List<String> sharedList =\n            new java.util.ArrayList<>();\n\n    void add(String value) {\n        var list = sharedList;\n        list.add(value); // Hai thread vẫn cùng sửa một object.\n    }\n}",
        "- `var list = sharedList;` chỉ chép tham chiếu, không chép danh sách.",
        "- Biến `list` thuộc riêng lần gọi, nhưng hai thread cùng `list.add(...)` vẫn có thể đụng nhau.",
        "### Cách giữ dữ liệu riêng cho lần gọi",
        "```java\njava.util.List<String> createList(String value) {\n    var list = new java.util.ArrayList<String>();\n    list.add(value);\n    return list;\n}",
        "Object trong ví dụ được chính lần gọi tạo ra và không đưa cho thread khác trong lúc sửa. Biến local không tự làm object dùng chung trở nên an toàn.",
        "Hình dung process như căn nhà: mọi người chung tủ lạnh nhưng mỗi người có cuốn sổ riêng. Hai người cùng lấy hộp sữa cuối có thể gây **race condition** (lỗi có kết quả phụ thuộc thứ tự thread chạy).",
        "Hai biến tham chiếu riêng cũng giống hai người cầm chìa riêng nhưng cùng mở một tủ.",
        "| Đặc điểm | Process | Thread trong cùng JVM |\n|---|---|---|\n| Vai trò | Chương trình đang chạy | Luồng thực thi bên trong process |\n| Vùng nhớ | Mỗi process có vùng nhớ riêng | Chung heap, riêng stack |",
        "### Bẫy hay gặp",
        "- **Singleton bean giữ dữ liệu request trong field.** Singleton bean là object Spring dùng chung một instance; mọi thread Tomcat đều truy cập instance đó. Field như `private User currentUser` có thể khiến request A đọc ra user của request B.",
        "- **Nhầm stateless là không có field nào.** Bean phải stateless với dữ liệu request, tức không giữ trạng thái riêng của request trong field dùng chung.",
        "- **Dùng biến local nhưng vẫn sửa object chung.** Dữ liệu theo request nên nằm ở biến local trỏ tới object riêng của lần gọi, tham số hoặc `ThreadLocal` (mỗi thread một bản riêng, học ở bài Deadlock & ThreadLocal).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Process là chương trình đang chạy với vùng nhớ riêng, còn thread là luồng thực thi trong process. Các thread trong cùng JVM dùng chung heap nhưng mỗi thread có stack riêng. Biến local riêng không có nghĩa object mà nó trỏ tới cũng riêng. Vì mọi thread Tomcat dùng chung singleton bean, tôi không đặt dữ liệu riêng của request trong field của bean đó.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Các thread dùng chung heap → field của singleton bean bị mọi request cùng đọc ghi → bean phải stateless.",
          "Dữ liệu theo request đặt ở biến local trỏ tới object riêng của lần gọi, tham số hoặc `ThreadLocal`.",
        ],
      },
      quiz: {
        question: "Câu nào đúng về các thread trong cùng một JVM?",
        options: ["Mỗi thread có heap riêng", "Dùng chung heap, mỗi thread có stack riêng", "Dùng chung cả stack", "Mỗi thread là một process"],
        answer: 1,
        explain: "Heap dùng chung, stack riêng. Biến local (chính cái chìa) thuộc stack của thread nên không bị thread khác đè; nhưng nếu nó trỏ tới object dùng chung trên heap thì object đó vẫn có thể bị đụng. Field của object dùng chung không an toàn nếu không đồng bộ.",
      },
    },
    {
      id: "runnable-callable",
      title: "Phần 2: Runnable, Callable và submit()",
      scene: "create",
      intro: [
        "**`Runnable` và `Callable` mô tả công việc để giao cho thread thực hiện; `Callable` còn cho phép trả kết quả và ném exception.**",
        "**Task** (công việc cần chạy) khác với `Thread` (luồng thực thi công việc). **Executor** (bộ nhận và quản lý việc chạy task) giúp bạn gửi công việc thay vì tự `new Thread()` trong code thật.",
        "### Ví dụ: gửi công việc và lấy kết quả",
        "```java\nimport java.util.concurrent.*;\n\nclass TaskExample {\n    public static void main(String[] args) throws Exception {\n        try (ExecutorService ex = Executors.newFixedThreadPool(2)) {\n            Runnable job = () -> { /* Công việc không trả kết quả. */ };\n            Callable<Integer> calculation = () -> 6 * 7;\n            ex.execute(job);\n            Future<Integer> result = ex.submit(calculation);\n            System.out.println(result.get());\n        }\n    }\n}",
        "`newFixedThreadPool(2)` tạo pool dùng tối đa 2 thread để nhận task, học kỹ ở bài Thread Pool. **Future** (phiếu hẹn lấy kết quả) được trả về từ `submit()`; `get()` chặn thread gọi cho tới khi có kết quả.",
        "Đã chạy thử: `ex.submit(() -> 6 * 7).get()` trả về 42.",
        "**Checked exception** (exception trình biên dịch buộc xử lý hoặc khai báo) không được ném ra từ `Runnable.run()`.",
        "| Đặc điểm | `Runnable.run()` | `Callable<V>.call()` |\n|---|---|---|\n| Kết quả | Không trả kết quả | Trả giá trị kiểu `V`, lấy qua `Future<V>` khi submit |\n| Exception | Không khai báo ném checked exception | Có thể khai báo ném exception |",
        "### Khi task ném lỗi",
        "```java\nvoid submitFailingTask(java.util.concurrent.ExecutorService ex)\n        throws InterruptedException {\n    var future = ex.submit(() -> {\n        throw new IllegalStateException(\"boom\");\n    });\n    try {\n        future.get();\n    } catch (java.util.concurrent.ExecutionException e) {\n        throw new IllegalStateException(\"Task thất bại\", e.getCause());\n    }\n}",
        "| Cách gửi | Giá trị trả về | Task ném exception |\n|---|---|---|\n| `execute(task)` | Không có | Lỗi thoát khỏi thread; handler mặc định in lỗi ra log |\n| `submit(task)` | `Future` | Lỗi được giữ trong `Future`; `get()` ném `ExecutionException` bọc lỗi gốc |",
        "- `ExecutionException.getCause()` lấy exception gốc do task ném.",
        "### Bẫy hay gặp",
        "- **`submit()` nuốt exception khi bỏ quên `Future`.** Nếu không gọi `get()`, lỗi trong task không tự tạo dòng log như `execute()`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Runnable không trả kết quả và không ném checked exception, còn Callable có thể trả kết quả và ném exception. Tôi giao task cho executor thay vì tự tạo thread trong code ứng dụng. execute chỉ chạy task, còn submit trả Future để lấy kết quả bằng get, và get có thể chặn. Nếu task gửi bằng submit thất bại, get ném ExecutionException và getCause cho biết lỗi gốc. Bỏ qua Future có thể khiến lỗi không xuất hiện trong log.",
      ],
      predict: {
        question: "Một task ném exception, được gửi bằng `ex.submit(task)` và **không ai gọi** `get()`. Log in ra gì?",
        options: [
          "Stack trace của exception, như mọi lỗi khác",
          "Không có dòng log nào, lỗi nằm im trong `Future`",
          "Ứng dụng dừng hẳn",
          "Thread `main` chết theo",
        ],
        answer: 1,
        explain: "`submit()` cất lỗi vào `Future`. Chỉ khi gọi `get()` lỗi mới ném lại, bọc trong `ExecutionException`. Với `execute()` thì lỗi mới được in ra log.",
      },
      widget: "submit-vs-execute",
      widgetTitle: "Task lỗi: submit hay execute?",
      quiz: {
        question: "Gọi future.get() trên task đã ném IllegalStateException(\"boom\") thì nhận được gì?",
        options: ["null", "ExecutionException, getCause() là IllegalStateException: boom", "IllegalStateException trực tiếp", "Không có gì"],
        answer: 1,
        explain: "Executor bọc lỗi vào ExecutionException. Đã chạy: e.getCause() in java.lang.IllegalStateException: boom.",
      },
      parts: [
        {
          id: "thread-vs-runnable",
          title: "extends Thread hay implements Runnable?",
          intro: [
            "**`implements Runnable` tách công việc khỏi cách chạy, còn `extends Thread` gộp công việc với thread thực thi nó.**",
            "### Ví dụ: kế thừa Thread",
            "```java\nclass JobThread extends Thread {\n    @Override\n    public void run() {\n        // Thực hiện công việc.\n    }\n}",
            "### Cách thường chọn: implement Runnable",
            "```java\nclass Base {}\n\nclass Job extends Base implements Runnable {\n    @Override\n    public void run() {\n        // Thực hiện cùng công việc.\n    }\n}\n\nclass Jobs {\n    void submit(java.util.concurrent.ExecutorService pool) {\n        Runnable job = new Job();\n        pool.submit(job);\n        pool.submit(job);\n    }\n}",
            "Cả hai cách đều chạy được. Hình dung `Runnable` là việc cần làm, còn `Thread` là người làm việc đó.",
            "| Đặc điểm | `extends Thread` | `implements Runnable` |\n|---|---|---|\n| Kế thừa class nghiệp vụ | Không thể kế thừa thêm class khác | Vẫn kế thừa được một class và implement thêm interface |\n| Chạy lại | Một `Thread` chỉ được `start()` một lần | Có thể giao cùng task chạy nhiều lần |\n| Nơi thực thi | Task gắn với object `Thread` | Giao cho thread riêng, thread pool hoặc `CompletableFuture` |\n| Trách nhiệm của object | Mang tên, trạng thái và cơ chế stack của thread | Chỉ mô tả công việc |",
            "### Bẫy hay gặp",
            "- **Kế thừa nhiều class.** `class T extends Base, Thread` không hợp lệ vì Java chỉ cho kế thừa một class.",
            "Đã chạy thử: `javac` từ chối `class T extends Base, Thread` vì Java không có đa kế thừa class.",
            "- **Tạo object `Thread` chỉ để mô tả task.** `Thread` là object nặng hơn nhu cầu này vì mang tên, trạng thái và stack khi chạy; `Runnable` đã đủ để mô tả công việc.",
          ],
          widgetTitle: "Cùng một công việc, hai cách tạo",
          compare: [
            way(
              "extends Thread",
              `class JobThread extends Thread {
  public void run() { print("jobThread on " + Thread.currentThread().getName()); }
}
pool.submit(new JobThread()).get();`,
              [
                ask("Đưa vào `ExecutorService`", bad("Đã chạy: in `jobThread on pool-2-thread-1`. Pool chạy `run()` trên thread của pool; object `JobThread` chỉ bị dùng như một `Runnable`, thread của riêng nó không bao giờ được `start()`, nên cái giá của một `Thread` bị phí.")),
                ask("Cần kế thừa thêm class nghiệp vụ", bad("Không được: Java không có đa kế thừa class.")),
              ],
              "Công việc bị buộc vào cơ chế thread.",
            ),
            way(
              "implements Runnable",
              `class Job implements Runnable {
  public void run() { print("job on " + Thread.currentThread().getName()); }
}
Runnable job = new Job();
new Thread(job, "own-thread").start();
pool.submit(job).get(); pool.submit(job).get();`,
              [
                ask("Chạy trên thread riêng", ok("Đã chạy: `job on own-thread`.")),
                ask("Giao cho pool 1 thread, hai lần", ok("Đã chạy: cả hai lần in `job on pool-1-thread-1`. Cùng một object chạy lại được, trên thread do pool quản lý.")),
              ],
              "Công việc tách khỏi cách chạy: đổi thread hay pool mà không sửa class.",
            ),
          ],
          takeaway: {
            lines: [
              "Ưu tiên `implements Runnable` (hoặc lambda): không chiếm mất chỗ kế thừa, dùng được với mọi executor.",
            ],
          },
          quiz: {
            question: "Lý do thực tế nhất để chọn `Runnable` thay vì `extends Thread`?",
            options: [
              "`Runnable` chạy nhanh hơn",
              "Java chỉ cho kế thừa một class, và công việc nên tách khỏi thread để đưa cho executor",
              "`Thread` không có method `run()`",
              "`Runnable` không bao giờ ném exception",
            ],
            answer: 1,
            explain: "Tách việc và người làm cho linh hoạt hơn: cùng task chạy trên thread riêng, trong pool, hay nhiều lần.",
          },
        },
      ],
    },
    {
      id: "states",
      title: "Phần 3: 6 trạng thái thread",
      scene: "states",
      intro: [
        "**`Thread.State` mô tả thread đang ở đâu trong vòng đời để bạn phân biệt chưa chạy, có thể chạy, đang chờ và đã kết thúc.**",
        "### Ví dụ: tạo, chạy và chờ thread kết thúc",
        "```java\nvoid runTask() throws InterruptedException {\n    Thread worker = new Thread(() -> {\n        // Công việc của worker.\n    });\n    // worker đang NEW.\n    worker.start();\n    worker.join();\n    // worker đã TERMINATED.\n}",
        "`join()` chờ thread được gọi kết thúc. `Thread.State` có đúng 6 giá trị, không có `RUNNING`.",
        "| Trạng thái | Nghĩa | Tình huống minh hoạ |\n|---|---|---|\n| `NEW` | Đã tạo, chưa khởi chạy | Trước `start()` |\n| `RUNNABLE` | Đang chạy hoặc chờ CPU | Thread đang chạy vòng lặp |\n| `BLOCKED` | Chờ lấy monitor lock | Muốn vào `synchronized` khi main đang giữ cùng lock |\n| `WAITING` | Chờ không có timeout | Sau `lock.wait()` |\n| `TIMED_WAITING` | Chờ có giới hạn thời gian | Trong `sleep(300)` |\n| `TERMINATED` | Đã kết thúc | Sau khi `join()` trả về |",
        "- **Monitor lock** (khoá gắn với object) được `synchronized` dùng để chỉ cho một thread vào đoạn code bảo vệ bởi cùng lock tại một thời điểm, học kỹ ở bài sync.",
        "- `wait()` cho thread chờ trên object; phần sau giải thích cách dùng.",
        "Đã chạy thử: ví dụ vòng đời đầy đủ của bài trên JDK 21 đi qua đủ 6 trạng thái: `NEW`, `RUNNABLE`, `BLOCKED`, `WAITING`, `TIMED_WAITING`, `TERMINATED`.",
        "Đoạn code ngắn phía trên chỉ minh hoạ `start()` và `join()`, không tạo các tình huống chờ lock, `wait()` hay `sleep()` trong bảng.",
        "### Bẫy hay gặp",
        "- **Tìm trạng thái `RUNNING`.** JVM gộp cả đang chạy trên CPU và chờ được cấp CPU vào `RUNNABLE`, vì hệ điều hành quyết định việc cấp CPU.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Thread.State có đúng sáu giá trị: NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING và TERMINATED. RUNNABLE bao gồm cả đang dùng CPU lẫn chờ CPU, không có trạng thái RUNNING riêng. BLOCKED là chờ vào synchronized, còn WAITING và TIMED_WAITING phân biệt chờ không có hoặc có timeout. Sau khi join trả về, thread được chờ đã kết thúc.",
      ],
      widget: "thread-state",
      widgetTitle: "t.getState() trả về gì?",
      quiz: {
        question: "Java có trạng thái RUNNING không?",
        options: ["Có", "Không, thread đang chạy hay chờ CPU đều là RUNNABLE", "Chỉ có ở virtual thread", "Có, nhưng chỉ hiện trong thread dump"],
        answer: 1,
        explain: "Thread.State.values() in đúng [NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED].",
      },
    },
    {
      id: "state-traps",
      title: "Phần 4: Bẫy khi đọc trạng thái",
      scene: "traps",
      intro: [
        "**Thread dump là ảnh chụp các thread trong JVM, kèm trạng thái và vị trí code, giúp bạn biết thread đang làm gì hoặc đang chờ gì.**",
        "### Ví dụ: lấy thread dump của process Java",
        "```text\njstack <pid>",
        "Thay `<pid>` bằng ID của process Java cần xem. Đọc cả trạng thái lẫn dòng code đang dừng, không kết luận chỉ từ tên trạng thái.",
        "| Dấu hiệu trong dump | Cách hiểu |\n|---|---|\n| `RUNNABLE` tại hàm đọc socket của JDBC | Đang chờ I/O (nhập/xuất dữ liệu), ở đây là chờ DB trả lời, không chứng minh đang dùng CPU |\n| `WAITING` tại `ThreadPoolExecutor.getTask` | Thường là thread rảnh chờ việc, bình thường |\n| Nhiều thread `BLOCKED` trên cùng lock | Đáng lo vì nhiều thread tranh cùng một lock |\n| Thread kẹt chờ tại `HikariPool.getConnection` | Đang chờ connection (kết nối) DB còn trống; có thể thấy `WAITING`, cần điều tra |",
        "Ví dụ 200 thread Tomcat đều `RUNNABLE` nhưng dừng ở hàm đọc socket của JDBC nghĩa là đang chờ DB, không phải cả 200 thread đang ăn CPU. Với JVM, chúng vẫn đang thực hiện lệnh đọc.",
        "### Bẫy hay gặp",
        "- **`RUNNABLE` nghĩa là đang dùng CPU.** Chờ I/O như đọc socket hoặc chờ DB vẫn có thể hiện `RUNNABLE`.",
        "- **Mọi kiểu chờ lock đều là `BLOCKED`.** `BLOCKED` chỉ dành cho chờ monitor của `synchronized`; `ReentrantLock` là khoá lấy bằng code và có thể hiện `WAITING` khi chờ `lock()`, học ở bài sync.",
        "- **Thấy `WAITING` là có lỗi.** Phải xem thread đang chờ việc bình thường hay đang kẹt vì thiếu tài nguyên.",
        "Đã chạy thử: thread chờ `ReentrantLock.lock()` hiện `WAITING`, vì bên trong dùng **park** (cơ chế tạm dừng thread), cũng đưa thread vào trạng thái chờ như `wait()`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi dùng jstack để lấy thread dump rồi đọc cả trạng thái lẫn vị trí code. RUNNABLE không chứng minh thread đang dùng CPU, vì chờ đọc socket cũng có thể mang trạng thái này. BLOCKED chỉ là chờ synchronized, còn chờ ReentrantLock có thể là WAITING. WAITING ở ThreadPoolExecutor.getTask thường bình thường, nhưng nhiều thread tranh cùng lock hoặc kẹt chờ connection DB thì cần điều tra.",
      ],
      takeaway: {
        lines: [
          "Trạng thái không nói thread có dùng CPU hay không: chờ I/O vẫn là RUNNABLE. Nhìn dòng code trong dump mới biết thread đang làm gì.",
          "BLOCKED chỉ dành cho `synchronized`; chờ `ReentrantLock` là WAITING.",
        ],
      },
      quiz: {
        question: "Thread dump cho thấy 200 thread Tomcat đều RUNNABLE, dừng ở hàm đọc socket của JDBC. Điều đó nghĩa là gì?",
        options: [
          "CPU đang quá tải vì 200 thread cùng tính toán",
          "Các thread đang chờ database trả lời; RUNNABLE không có nghĩa là đang dùng CPU",
          "Các thread bị deadlock",
          "JVM đang chạy GC",
        ],
        answer: 1,
        explain: "Chờ I/O vẫn là RUNNABLE. Nhìn dòng code trong dump (đọc socket) mới biết thread đang chờ DB, nên hướng điều tra là query chậm hoặc DB quá tải.",
      },
      parts: [
        {
          id: "sleep-wait",
          title: "sleep() và wait(): khác nhau ở lock",
          intro: [
            "**`sleep()` tạm ngừng thread nhưng giữ lock đang cầm; `wait()` nhả monitor lock của object để thread khác có thể vào và làm điều kiện chờ thay đổi.**",
            "### Ví dụ: ngủ nhưng vẫn giữ lock",
            "```java\nvoid pause(Object lock) throws InterruptedException {\n    synchronized (lock) {\n        Thread.sleep(300);\n        // Trong lúc ngủ, thread khác vẫn không lấy được lock này.\n    }\n}",
            "### Chờ điều kiện bằng wait và notify",
            "```java\nclass WorkQueue {\n    private final java.util.Queue<String> queue =\n            new java.util.ArrayDeque<>();\n\n    synchronized String take() throws InterruptedException {\n        while (queue.isEmpty()) {\n            wait(); // Nhả lock của this trong lúc chờ.\n        }\n        return queue.remove();\n    }\n\n    synchronized void put(String job) {\n        queue.add(job);\n        notify();\n    }\n}",
            "Đây là **producer-consumer** (bên sản xuất và bên tiêu thụ): producer thêm việc vào hàng đợi, consumer lấy việc ra. Hàng rỗng thì consumer `wait()`, có việc mới thì producer `notify()`.",
            "| Đặc điểm | `Thread.sleep(ms)` | `object.wait()` hoặc `object.wait(ms)` |\n|---|---|---|\n| Lock khi chờ | Giữ nguyên lock đang cầm | Nhả monitor lock của chính object gọi `wait` |\n| Trạng thái | `TIMED_WAITING` khi `ms > 0` | `WAITING` với `wait()` hoặc `wait(0)`; `TIMED_WAITING` với `wait(ms)` khi `ms > 0` |\n| Khi chờ xong | Tiếp tục với lock vẫn giữ | Phải lấy lại lock rồi mới chạy tiếp |",
            "- `notify()` đánh thức một thread đang chờ trên cùng object; `notifyAll()` đánh thức tất cả thread đang chờ trên object đó.",
            "- `wait(ms)` với `ms > 0` cũng có thể hết chờ khi hết timeout; `wait()` và `wait(0)` không có timeout.",
            "- Được đánh thức chưa có nghĩa được chạy tiếp ngay: thread vẫn phải lấy lại lock.",
            "### Code thật: dùng BlockingQueue",
            "```java\njava.util.concurrent.BlockingQueue<String> queue =\n        new java.util.concurrent.ArrayBlockingQueue<>(1);\nqueue.put(\"job\");\nString job = queue.take();",
            "`BlockingQueue` là hàng đợi có thao tác chờ sẵn: `put()` tự chờ khi đầy, `take()` tự chờ khi rỗng. Dùng nó thay vì tự viết `wait/notify` trong code thật.",
            "### Bẫy hay gặp",
            "- **Gọi `wait()` hoặc `notify()` mà không giữ lock của chính object đó.** Phải ở trong `synchronized` trên object tương ứng, nếu không sẽ nhận `IllegalMonitorStateException`; `wait()` chỉ nhả được lock mình đang giữ.",
          ],
          quiz: {
            question: "sleep() và wait() khác nhau thế nào về lock?",
            options: ["Cả hai nhả lock", "sleep() giữ lock, wait() nhả lock", "sleep() nhả lock, wait() giữ lock", "Không liên quan đến lock"],
            answer: 1,
            explain: "wait() phải gọi trong synchronized trên chính object đó, nhả lock trong lúc chờ và dậy khi có notify hoặc hết timeout.",
          },
        },
        {
          id: "wait-while",
          title: "wait() phải nằm trong while, không phải if",
          intro: [
            "**`wait()` phải nằm trong `while` để kiểm tra lại điều kiện sau mỗi lần thức dậy, vì thức dậy không đảm bảo đã có việc để làm.**",
            "### Ví dụ: dùng if có thể lấy việc từ hàng rỗng",
            "```java\nString take(java.util.Queue<String> queue)\n        throws InterruptedException {\n    synchronized (queue) {\n        if (queue.isEmpty()) {\n            queue.wait();\n        }\n        return queue.remove(); // Sai nếu consumer khác đã lấy hết việc.\n    }\n}",
            "### Sửa bằng while",
            "```java\nString take(java.util.Queue<String> queue)\n        throws InterruptedException {\n    synchronized (queue) {\n        while (queue.isEmpty()) {\n            queue.wait();\n        }\n        return queue.remove();\n    }\n}",
            "`wait()` nhả lock trong lúc chờ; `notify()` hoặc `notifyAll()` đánh thức thread nhưng không giữ sẵn điều kiện đúng cho nó.",
            "| Bước | Producer | Consumer thứ nhất | Consumer thứ hai |\n|---|---|---|---|\n| Hàng đợi rỗng | | `wait()`, nhả lock | `wait()`, nhả lock |\n| Có việc | Thêm một việc, gọi `notifyAll()`, rồi nhả lock | Được đánh thức | Được đánh thức |\n| Lấy việc | | Lấy lại lock và lấy mất việc, rồi nhả lock | Chờ lấy lại lock |\n| Hàng lại rỗng | | | Với `if`: gọi `remove()` trên hàng rỗng; với `while`: kiểm tra lại và chờ tiếp |",
            "### Bẫy hay gặp",
            "- **Có `notifyAll()` thì điều kiện chắc chắn đúng.** Nhiều consumer có thể cùng dậy nhưng chỉ một consumer lấy được công việc duy nhất.",
            "- **Không có `notify()` thì không thể dậy.** JVM cho phép **spurious wakeup** (thread tự thức dậy dù không có thông báo), nên vẫn phải kiểm tra lại điều kiện trong `while`.",
          ],
          predict: {
            question: "Hai consumer cùng chờ trên hàng đợi rỗng bằng `if (q.isEmpty()) q.wait();`. Producer thêm 1 việc rồi `notifyAll()`. Kết quả?",
            options: [
              "Một consumer lấy việc, consumer kia tiếp tục chờ",
              "Một consumer lấy việc, consumer kia gọi `remove()` trên hàng rỗng và ném `NoSuchElementException`",
              "Cả hai lấy cùng một việc",
              "Deadlock",
            ],
            answer: 1,
            explain: "`notifyAll()` đánh thức cả hai. `if` chỉ kiểm tra một lần trước khi chờ, nên người dậy sau không kiểm tra lại.",
          },
          widgetTitle: "Cùng kịch bản hai consumer, đổi if thành while",
          compare: [
            way(
              "if (hàng rỗng) wait()",
              `synchronized (q) {
  if (q.isEmpty()) q.wait();
  print(name + " took " + q.remove());
}`,
              [
                ask("2 consumer chờ, producer thêm 1 việc rồi `notifyAll()`", bad("Đã chạy: `c1 took job`, còn `c2 failed: java.util.NoSuchElementException`. Consumer dậy sau không kiểm tra lại hàng.")),
              ],
              "Điều kiện đã đổi giữa lúc `notify` và lúc lấy lại lock.",
            ),
            way(
              "while (hàng rỗng) wait()",
              `synchronized (q) {
  while (q.isEmpty()) q.wait();
  print(name + " took " + q.remove());
}`,
              [
                ask("Cùng kịch bản", ok("Đã chạy: `c1 took job`, còn `c2` vẫn đang chờ (`isAlive` là `true`), không lỗi. Nó kiểm tra lại, thấy rỗng, chờ tiếp.")),
              ],
              "Luôn kiểm tra lại điều kiện sau khi dậy.",
            ),
          ],
          after: [
            "Quy tắc: `wait()` luôn nằm trong vòng `while` kiểm tra đúng điều kiện bạn cần, và ưu tiên `notifyAll()` để không bỏ sót người cần dậy. `Condition.await()` của `ReentrantLock` cũng vậy.",
            "Trong code thật, dùng `BlockingQueue` để không phải tự viết vòng này.",
          ],
          takeaway: {
            lines: [
              "`wait()` trong `while (điều kiện chưa đúng)`, không phải `if`: dậy rồi phải kiểm tra lại.",
            ],
          },
          quiz: {
            question: "Vì sao sau khi `wait()` trả về vẫn phải kiểm tra lại điều kiện?",
            options: [
              "Vì `wait()` luôn trả về sớm",
              "Vì thread khác có thể đã lấy mất việc giữa lúc `notify` và lúc nó lấy lại lock, và JVM cho phép spurious wakeup",
              "Vì `notify()` không bao giờ đánh thức đúng thread",
              "Vì `wait()` không nhả lock",
            ],
            answer: 1,
            explain: "Dậy chỉ có nghĩa là có thể điều kiện đã đúng; kiểm tra lại bằng `while` mới chắc chắn.",
          },
        },
      ],
    },
    {
      id: "start-run",
      title: "Phần 5: start() vs run() và join()",
      scene: "start",
      intro: [
        "**`start()` khởi chạy thread mới để thực hiện `run()`, còn `join()` chờ thread đó kết thúc và giúp thread gọi nhìn thấy kết quả đã ghi.**",
        "### Ví dụ: gọi run trực tiếp không tạo thread mới",
        "```java\nvoid runDirectly() {\n    Thread worker = new Thread(() -> {\n        // Công việc này chạy trên thread gọi runDirectly().\n    });\n    worker.run();\n}",
        "Gọi `run()` như trên vẫn thực hiện công việc nhưng tuần tự trên thread hiện tại. Không có exception nào báo rằng bạn chưa tạo luồng chạy mới.",
        "### Khởi chạy tất cả rồi mới chờ kết thúc",
        "```java\nint total() throws InterruptedException {\n    int[] results = new int[2];\n    Thread first = new Thread(() -> results[0] = 6);\n    Thread second = new Thread(() -> results[1] = 7);\n    Thread[] workers = {first, second};\n\n    for (Thread worker : workers) {\n        worker.start();\n    }\n    for (Thread worker : workers) {\n        worker.join();\n    }\n    return results[0] + results[1];\n}",
        "| Lời gọi | Chạy trên thread nào? | Thread gọi có chờ không? |\n|---|---|---|\n| `worker.run()` | Thread hiện tại | Thực hiện method đến khi xong |\n| `worker.start()` | Thread mới do JVM khởi chạy | Không chờ công việc kết thúc |\n| `worker.join()` | Không tạo thread mới | Chờ worker kết thúc và thấy kết quả worker đã ghi |",
        "### Bẫy hay gặp",
        "- **Gọi `start()` hai lần trên cùng thread.** Mỗi object `Thread` chỉ được `start()` một lần; lần thứ hai ném `IllegalThreadStateException`.",
        "- **`start()` rồi `join()` ngay trong cùng lượt lặp.** Thread trước kết thúc rồi thread sau mới được khởi chạy, nên công việc thành tuần tự. Muốn các thread có thể chạy song song, `start()` hết rồi mới `join()` hết.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> start yêu cầu JVM khởi chạy thread mới, rồi thread mới thực hiện run. Gọi run trực tiếp chỉ là gọi method trên thread hiện tại, nên không tạo chạy song song và cũng không báo lỗi. Mỗi Thread chỉ start được một lần. join chờ thread kia kết thúc và đảm bảo nhìn thấy kết quả nó đã ghi. Với nhiều thread, tôi start tất cả trước rồi mới join để không vô tình chạy tuần tự.",
      ],
      board: {
        "title": "start() tạo thread mới, run() chỉ là gọi method",
        "highlight": "start() tạo thread mới",
        "chips": [
          "Chỉ start() được một lần",
          "join() chờ thread kết thúc"
        ],
        "cards": [
          {
            "title": "start() và run()",
            "diagram": {
              "kind": "pipe",
              "from": "t.start()",
              "via": "JVM tạo thread mới",
              "to": "run() chạy ở thread mới",
              "skipped": [
                "t.run() trực tiếp"
              ],
              "skippedLabel": "Chạy trên thread hiện tại"
            },
            "notes": [
              "Gọi `run()` trực tiếp vẫn đúng nhưng tuần tự, không exception nào báo."
            ],
            "takeaway": "Muốn song song phải gọi start()"
          },
          {
            "title": "Chờ 3 việc xong",
            "diagram": {
              "kind": "flow",
              "steps": [
                "Tạo 3 thread",
                "start() cả 3",
                "join() cả 3"
              ],
              "ok": [
                "start hết rồi mới join",
                "Chạy song song"
              ],
              "bad": [
                "join() ngay sau mỗi start()",
                "Biến thành tuần tự"
              ]
            },
            "notes": [
              "Start lần hai ném `IllegalThreadStateException`."
            ],
            "code": "for (Thread t : ts) t.start();\nfor (Thread t : ts) t.join();",
            "takeaway": "Start hết rồi mới join"
          }
        ],
        "conclusion": "**Kết luận:** start() hết để chạy cùng lúc, rồi mới join() hết."
      },
      widget: "run-vs-start",
      widgetTitle: "Chạy từng dòng",
      quiz: {
        question: "Chạy 3 việc song song rồi chờ cả 3 xong, cách nào đúng?",
        options: [
          "for (t : ts) { t.start(); t.join(); }",
          "for (t : ts) t.start(); rồi for (t : ts) t.join();",
          "for (t : ts) t.run();",
          "for (t : ts) t.join(); rồi for (t : ts) t.start();",
        ],
        answer: 1,
        explain: "Start hết để chúng chạy cùng lúc, rồi mới chờ. Trong code thật dùng executor + invokeAll hoặc CompletableFuture.allOf.",
      },
    },
    {
      id: "daemon",
      title: "Phần 6: Daemon thread",
      scene: "daemon",
      intro: [
        "**Daemon thread là thread nền không giữ JVM tiếp tục chạy, phù hợp khi công việc không cần ngăn chương trình kết thúc.**",
        "### Ví dụ: đặt daemon trước khi khởi chạy",
        "```java\nvoid startBackgroundTask(Runnable task) {\n    Thread worker = new Thread(task);\n    worker.setDaemon(true);\n    worker.start();\n}",
        "Khi không còn thread **non-daemon** (thread giữ JVM tiếp tục chạy), JVM có thể thoát dù daemon còn việc. Daemon có thể bị dừng ngang chừng.",
        "| Đặc điểm | Non-daemon | Daemon |\n|---|---|---|\n| Giữ JVM tiếp tục chạy | Có | Không |\n| Khi main kết thúc | JVM vẫn chờ nếu thread còn chạy | Không giữ JVM lại nếu không còn non-daemon nào |\n| Loại thread | Thread tạo từ main mặc định là non-daemon | Virtual thread (thread ảo) luôn là daemon |",
        "Đã chạy thử: thread con in 5 dòng, main ngủ 0.5 giây rồi kết thúc. Non-daemon in đủ 5 dòng; daemon chỉ in được 2 dòng trước khi JVM thoát trong lần chạy đó.",
        "Đã chạy thử: thread tạo từ `main` có `isDaemon() = false` theo mặc định.",
        "### Bẫy hay gặp",
        "- **Đặt daemon sau khi thread đã chạy.** Gọi `setDaemon()` trước `start()`; gọi khi thread đang chạy sẽ ném `IllegalThreadStateException`.",
        "- **Trông chờ daemon hoàn tất công việc.** Số dòng in được trong lần chạy thử không phải cam kết; JVM không chờ daemon hoàn thành khi các non-daemon đã kết thúc.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Daemon là thread nền không giữ JVM tiếp tục chạy. Khi không còn thread non-daemon, JVM có thể thoát và daemon bị dừng giữa chừng. Thread tạo từ main mặc định là non-daemon, còn virtual thread luôn là daemon. Tôi đặt setDaemon trước start và không dựa vào daemon để đảm bảo công việc đã hoàn tất.",
      ],
      predict: {
        question: "Thread con in 5 dòng, cách nhau một lúc. `main` ngủ 0,5 giây rồi kết thúc. Nếu thread con là **daemon** thì sao?",
        options: [
          "In đủ 5 dòng, JVM chờ nó xong mới thoát",
          "Chỉ in được vài dòng, JVM thoát khi `main` xong và dừng ngang thread daemon",
          "Không in dòng nào",
          "Ném `IllegalThreadStateException`",
        ],
        answer: 1,
        explain: "JVM chỉ chờ các thread non-daemon. `main` kết thúc là không còn thread non-daemon nào, nên JVM thoát và thread daemon bị dừng giữa chừng.",
      },
      widget: "daemon-ticks",
      widgetTitle: "Bật tắt daemon",
      quiz: {
        question: "Vì sao không nên ghi file trên daemon thread?",
        options: [
          "Vì daemon thread chạy chậm hơn",
          "Vì JVM tắt là daemon thread bị dừng ngang, việc ghi có thể dở dang",
          "Vì daemon thread không có quyền ghi file",
          "Vì daemon thread không dùng được try-finally",
        ],
        answer: 1,
        explain: "JVM không chờ daemon thread, nên không gì đảm bảo việc dở dang được hoàn tất.",
      },
    },
    {
      id: "interrupt",
      title: "Phần 7: Interrupt",
      scene: "interrupt",
      intro: [
        "**Interrupt là tín hiệu yêu cầu thread hợp tác dừng công việc, không phải lệnh cưỡng ép giết thread.**",
        "### Ví dụ: task tính toán tự kiểm tra cờ dừng",
        "```java\nRunnable task = () -> {\n    while (!Thread.currentThread().isInterrupted()) {\n        // Thực hiện một bước tính toán.\n    }\n};\nThread worker = new Thread(task);\nworker.start();\nworker.interrupt();",
        "`t.interrupt()` đặt **interrupt flag** (cờ báo đã yêu cầu ngắt) trên thread `t`. Thread đang tính toán phải tự kiểm tra cờ; Java không có cách an toàn để cưỡng ép giết thread, và `Thread.stop()` đã bị loại bỏ khỏi cách dùng an toàn, không còn được hỗ trợ trên Java 21.",
        "Interrupt giống gõ cửa nhắc người bên trong dừng việc, không phải lôi họ ra khỏi phòng. Thread nhận tín hiệu phải tự hợp tác.",
        "### Khi thread đang chờ",
        "- Thread đang chặn ở `sleep()`, `wait()`, `join()` hoặc `BlockingQueue.take()` bị đánh thức bằng `InterruptedException` khi có interrupt.",
        "- Khi `InterruptedException` được ném, cờ interrupt bị xoá; vào `catch` thì cờ không còn bật.",
        "### Hai cách đọc cờ",
        "| API | Đọc cờ của thread nào? | Có xoá cờ không? |\n|---|---|---|\n| `t.isInterrupted()` | Thread `t` | Không |\n| `Thread.interrupted()` | Thread hiện tại; đây là method static | Có |",
        "Đã chạy thử: trên JDK 21, bật cờ rồi gọi `t.isInterrupted()` hai lần liên tiếp nhận `true, true`; bật cờ của thread hiện tại rồi gọi `Thread.interrupted()` hai lần nhận `true, false`.",
        "### Cách 1: ném tiếp InterruptedException",
        "```java\nvoid pause() throws InterruptedException {\n    Thread.sleep(10_000);\n}",
        "### Cách 2: khôi phục cờ khi không ném tiếp được",
        "```java\nvoid runTask() {\n    try {\n        Thread.sleep(10_000);\n    } catch (InterruptedException e) {\n        Thread.currentThread().interrupt();\n        return;\n    }\n}",
        "Đã chạy thử: thread `sleep(10_000)` bị interrupt sau 100 ms. Trong `catch`, `isInterrupted()` là `false`; gọi lại `interrupt()` thì thành `true`.",
        "- Ném tiếp exception để bên gọi xử lý, hoặc khôi phục cờ để code phía trên call stack (chuỗi lời gọi method) vẫn nhận được tín hiệu dừng.",
        "- Vòng lặp gọi bạn hoặc cơ chế chạy task trong executor có thể dựa vào cờ này để biết cần dừng.",
        "- `shutdownNow()` và `future.cancel(true)` dùng interrupt để yêu cầu task đang chạy dừng, không đảm bảo task ngừng nếu nó không hợp tác.",
        "### Bẫy hay gặp",
        "- **Nuốt `InterruptedException`.** Bắt lỗi rồi không ném tiếp và không khôi phục cờ làm mất tín hiệu dừng.",
        "- **Dùng `Thread.interrupted()` chỉ để xem cờ.** Method này còn xoá cờ của thread hiện tại; nếu chỉ muốn đọc, dùng `isInterrupted()`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Interrupt là cơ chế hợp tác: nó báo thread nên dừng chứ không cưỡng ép giết thread. Task tính toán phải tự kiểm tra cờ, còn các lời gọi chờ như sleep, wait, join và BlockingQueue.take phản ứng bằng InterruptedException và xoá cờ. isInterrupted chỉ đọc, còn Thread.interrupted đọc rồi xoá cờ của thread hiện tại. Khi bắt InterruptedException, tôi ném tiếp hoặc khôi phục cờ bằng Thread.currentThread().interrupt để không làm mất tín hiệu dừng. shutdownNow và cancel(true) cũng dựa vào sự hợp tác này.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Bắt `InterruptedException` → cờ đã bị xoá → gọi lại `interrupt()` hoặc ném tiếp → code phía trên vẫn biết phải dừng.",
        ],
      },
      quiz: {
        question: "Thread.interrupted() và isInterrupted() khác nhau thế nào?",
        options: [
          "Giống hệt nhau",
          "interrupted() là static, đọc cờ của thread hiện tại và xoá cờ; isInterrupted() chỉ đọc",
          "isInterrupted() xoá cờ, interrupted() thì không",
          "interrupted() ném InterruptedException",
        ],
        answer: 1,
        explain: "Dùng nhầm interrupted() có thể làm mất tín hiệu dừng.",
      },
    },
  ],
  modelAnswer:
    "Process là chương trình đang chạy với vùng nhớ riêng, thread là luồng thực thi bên trong process; các thread chia sẻ heap nhưng mỗi thread có stack riêng, nên biến local an toàn còn field dùng chung phải đồng bộ, và singleton bean phải stateless. Runnable không trả kết quả, Callable trả kết quả qua Future; em không tự new Thread mà dùng executor, và nhớ submit() nuốt exception nếu không gọi get(). Thread có 6 trạng thái, không có RUNNING; thread chờ I/O vẫn là RUNNABLE, BLOCKED chỉ dành cho synchronized. start() tạo thread mới còn gọi run() chỉ chạy trên thread hiện tại. Daemon thread bị JVM bỏ lại khi thoát. Dừng thread là cơ chế hợp tác qua interrupt: khi bắt InterruptedException em gọi lại interrupt() để khôi phục cờ, vì shutdownNow() dựa vào nó.",
  cards: [
    { q: "Nên tạo thread bằng new Thread() hay dùng executor?", a: "Trong code thật dùng executor hoặc pool: tái sử dụng thread, giới hạn số lượng, quản lý vòng đời. new Thread cho mỗi task dễ tạo quá nhiều thread." },
    { q: "Task cần trả kết quả hoặc ném checked exception. Runnable hay Callable?", a: "Callable: call() trả giá trị qua Future và được khai báo throws Exception. Runnable.run() không trả gì và không ném checked exception." },
    { q: "Gửi task bằng submit() mà không gọi get(). Task ném lỗi thì sao?", a: "Lỗi được cất vào Future và không có dòng log nào. execute() thì lỗi văng ra khỏi thread và được in. Muốn thấy lỗi với submit thì phải gọi get() và đọc getCause()." },
    { q: "Muốn chạy song song thì gọi t.start() hay t.run()?", a: "start(): tạo luồng mới rồi chạy run() trên luồng đó. Gọi run() trực tiếp chỉ là gọi method thường trên thread hiện tại." },
    { q: "Muốn thread đang sleep hay wait dừng lại. Làm thế nào?", a: "interrupt() là cơ chế hợp tác: thread nhận InterruptedException hoặc kiểm tra isInterrupted(), tự dọn rồi thoát. Bắt InterruptedException thì đặt lại cờ hoặc ném lại, đừng nuốt." },
    { q: "Singleton bean cần dữ liệu riêng cho từng request. Làm gì?", a: "Không đặt vào field của bean vì mọi thread dùng chung một instance. Dùng biến local, tham số, hoặc ThreadLocal và nhớ remove() khi xong." },
  ],
};
