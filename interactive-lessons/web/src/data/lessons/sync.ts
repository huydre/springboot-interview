import timeline from "../timelines/sync.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Measured on JDK 21 (8 CPUs); race results change every run, so counts are "this session".
export const sync: Lesson = {
  slug: "sync",
  crumb: "synchronized, volatile, Atomic",
  // Per-scene clips cut by `video-kit/pipeline.py <project> publish`, which also rewrites videoVersion.
  // hb.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 20_hb_cafe), not part of the HyperFrames render: re-copy it after a publish.
  // locks.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 19_locks_newsroom), not part of the HyperFrames render: re-copy it after a publish.
  // traps.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 18_chm_traps_bakery), not part of the HyperFrames render: re-copy it after a publish.
  // chm.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 17_chm_locker), not part of the HyperFrames render: re-copy it after a publish.
  // atomic.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 16_atomic_cinema), not part of the HyperFrames render: re-copy it after a publish.
  // hook.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 06_sync_hook), not part of the HyperFrames render: re-copy it after a publish.
  // outro.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 14_sync_outro), not part of the HyperFrames render: re-copy it after a publish.
  // volatile.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 08_sync_volatile), not part of the HyperFrames render: re-copy it after a publish.
  // sync.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 07_sync_lock), not part of the HyperFrames render: re-copy it after a publish.
  // race.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 03_race_condition), not part of the sync-video render: re-copy it after a publish.
  videoDir: "/videos/sync-volatile-atomic",
  videoVersion: "15bff6e6",
  scenes: timeline as Scene[],
  title: "synchronized, volatile, Atomic & ConcurrentHashMap",
  subtitle:
    "Vì sao count++ sai, synchronized đảm bảo gì, volatile chỉ cho visibility, happens-before, CAS và LongAdder, ReentrantLock và ReadWriteLock, ConcurrentHashMap bên trong và các bẫy của nó.",
  openingQuiz: {
    question: "100 thread, mỗi thread count++ 1000 lần trên biến volatile int. Kết quả?",
    options: ["Luôn đúng 100.000 vì volatile", "Thường sai: volatile không làm count++ thành nguyên tử", "Ném exception", "Luôn đúng nếu máy nhiều CPU"],
    answer: 1,
    explain: "Đã chạy 20 lần: volatile sai cả 20/20. count++ gồm đọc, cộng, ghi; volatile chỉ đảm bảo visibility.",
  },
  roadmap: [
    "Chặng 1: race condition, synchronized, volatile, happens-before.",
    "Chặng 2: CAS, AtomicInteger, LongAdder, ReentrantLock, ReadWriteLock.",
    "Chặng 3: ConcurrentHashMap bên trong và các bẫy check-then-act.",
  ],
  sections: [
    {
      id: "race",
      title: "Phần 1: Race condition",
      scene: "race",
      intro: [
        "**Race condition** là lỗi xảy ra khi nhiều thread cùng sửa một dữ liệu, và kết quả cuối cùng phụ thuộc vào việc thread nào chạy trước.",
        "### Ví dụ: bộ đếm bị đếm thiếu",
        "```java\npublic class Counter {\n    private int count = 0;\n\n    public void increment() {\n        count++;\n    }\n}",
        "Nhiều thread cùng gọi `increment()` thì `count` có thể ra **ít hơn** số lần đã gọi, và mỗi lần chạy ra một số khác.",
        "### Vì sao? `count++` không phải một bước",
        "`count++` trông như một lệnh, nhưng máy làm 3 bước:",
        "- **Đọc** giá trị `count` hiện tại",
        "- **Cộng** thêm 1",
        "- **Ghi** kết quả trở lại `count`",
        "Nếu hai thread chen vào giữa các bước của nhau, một lần tăng bị mất:",
        "| Thời điểm | Thread 1 | Thread 2 | count |\n|---|---|---|---|\n| 1 | đọc được 5 | | 5 |\n| 2 | | đọc được 5 | 5 |\n| 3 | ghi 6 | | 6 |\n| 4 | | ghi 6 | **6** (đúng ra phải là 7) |",
        "Đã chạy thử: 100 thread, mỗi thread tăng 1000 lần, thì 10/20 lần chạy ra sai. 8 thread × 5 triệu lần thì chỉ còn 13.505.781 thay vì 40.000.000.",
        "### Vì sao lỗi này khó bắt",
        "Nó **lúc đúng lúc sai**. Chạy thử vài lần thấy đúng không chứng minh được code an toàn với nhiều thread.",
        "### Dạng hay gặp trong service thật: check-then-act",
        "Kiểm tra một điều kiện, rồi hành động dựa trên nó. Giữa hai bước, thread khác có thể chen vào:",
        "```java\nif (stock > 0) {   // hai request cùng thấy stock = 1\n    stock--;       // cả hai cùng trừ, stock thành -1\n}",
        "Các ví dụ khác: \"email chưa tồn tại thì insert\", \"chưa có trong cache thì tải từ DB\".",
        "### Ba cách sửa",
        "| Cách | Ý tưởng | Học ở |\n|---|---|---|\n| `synchronized` | Mỗi lúc chỉ một thread được chạy `count++` | Phần 2 |\n| `AtomicInteger` | Tăng bằng một lệnh nguyên tử của CPU, không cần khoá | Phần 5 |\n| `LongAdder` | Chia ra nhiều ô đếm, cộng lại khi đọc | Phần 5 |",
      ],
      board: {
        "title": "count++ là 3 bước, hai thread chen vào là mất một lần tăng",
        "highlight": "mất một lần tăng",
        "chips": [
          "Đọc, cộng 1, ghi",
          "Lúc đúng lúc sai"
        ],
        "cards": [
          {
            "title": "Hai thread cùng một biến",
            "diagram": {
              "kind": "hub",
              "inputs": [
                {
                  "label": "Thread 1: đọc 5"
                },
                {
                  "label": "Thread 2: đọc 5"
                },
                {
                  "label": "Thread 1: ghi 6",
                  "mark": "plus"
                },
                {
                  "label": "Thread 2: ghi 6",
                  "mark": "plus"
                }
              ],
              "center": "count",
              "rulesTitle": "Kết quả",
              "rules": [
                "Tăng 2 lần",
                "Chỉ lên 6",
                "Mất một lần tăng"
              ]
            },
            "notes": [
              "Đã đo: 8 thread × 5 triệu lần chỉ còn 13.505.781 / 40.000.000."
            ],
            "takeaway": "Mất lần tăng vì cả hai cùng đọc giá trị cũ"
          },
          {
            "title": "Ba bước của count++",
            "diagram": {
              "kind": "flow",
              "steps": [
                "đọc count",
                "cộng 1",
                "ghi count"
              ],
              "ok": [
                "Mỗi lần một thread",
                "Đúng"
              ],
              "bad": [
                "Thread khác chen vào",
                "Mất lần tăng"
              ]
            },
            "notes": [
              "Check-then-act (\"còn hàng thì trừ\") cũng là race cùng kiểu."
            ],
            "code": "count++;   // đọc, cộng 1, ghi: 3 bước",
            "takeaway": "\"Chạy thử thấy đúng\" không chứng minh thread-safe"
          }
        ],
        "conclusion": "**Kết luận:** race lúc đúng lúc sai, nên phải đồng bộ thay vì tin vào lần chạy thử."
      },
      predict: {
        question: "8 thread, mỗi thread tăng counter 5 triệu lần. Trong các cách **cho kết quả đúng**, cách nào nhanh nhất?",
        options: ["`synchronized`", "`AtomicInteger`", "`LongAdder`", "Cả ba ngang nhau"],
        answer: 2,
        explain: "Lần đo này: `synchronized` 1453 ms, `AtomicInteger` 1098 ms, `LongAdder` 114 ms. `LongAdder` chia nhiều ô nên các thread không tranh một ô nhớ (Phần 5 giải thích).",
      },
      widget: "race-counter",
      widgetTitle: "Chọn cách tăng counter",
      takeaway: {
        lines: [
          "Race lúc đúng lúc sai, nên \"chạy thử thấy đúng\" không chứng minh code thread-safe.",
        ],
      },
      quiz: {
        question: "Vì sao test 100 thread × 1000 lần đôi khi vẫn ra đúng 100.000 với biến thường?",
        options: ["Vì Java tự đồng bộ int", "Vì mỗi thread xong rất nhanh trước khi thread khác kịp chen vào, nên race chỉ thỉnh thoảng lộ", "Vì JIT sửa race", "Vì có GC"],
        answer: 1,
        explain: "Đã đo: chỉ sai 10/20 lần. Tăng tải lên 8 × 5 triệu thì mất hơn một nửa.",
      },
    },
    {
      id: "synchronized",
      title: "Phần 2: synchronized",
      scene: "sync",
      intro: [
        "**`synchronized` là từ khoá giúp nhiều thread dùng chung một dữ liệu mà không giẫm lên nhau:** tại một thời điểm, chỉ một thread được chạy đoạn code được bảo vệ bởi cùng một lock.",
        "### Sửa bộ đếm ở Phần 1",
        "```java\npublic class Counter {\n    private int count = 0;\n\n    public synchronized void increment() {\n        count++;\n    }\n\n    public synchronized int getCount() {\n        return count;\n    }\n}",
        "Khi thread 1 đang ở trong `increment()`, thread 2 muốn vào phải **đứng chờ** đến khi thread 1 chạy xong và nhả lock. Đã chạy thử 8 thread × 5 triệu lần: luôn đúng 40.000.000.",
        "### Lock ở đây là gì?",
        "Mỗi object trong Java có sẵn một lock, gọi là **monitor lock**. Hãy hình dung phòng thử đồ chỉ có **một chìa khoá**: ai cầm chìa mới được vào, người khác chờ ngoài cửa. `synchronized` nghĩa là \"phải cầm chìa của object này mới được chạy đoạn code\".",
        "### `synchronized` đảm bảo 3 điều",
        "- **Loại trừ lẫn nhau** (mutual exclusion): mỗi lúc một thread, nên `count++` không bị chen ngang.",
        "- **Nhìn thấy thay đổi** (visibility): thread vào sau thấy mọi thứ thread ra trước đã ghi. Lý do: nhả lock buộc ghi dữ liệu ra bộ nhớ chung (Phần 4 gọi đây là happens-before).",
        "- **Vào lại được** (reentrant): thread đang cầm lock có thể vào tiếp một đoạn `synchronized` khác của cùng lock.",
        "Ví dụ reentrant:",
        "```java\npublic synchronized void a() {\n    b();   // đang cầm lock của this, vào b() không phải chờ\n}\n\npublic synchronized void b() {\n    System.out.println(\"Hello\");\n}",
        "Nếu không reentrant, thread sẽ đứng chờ chính chiếc chìa nó đang cầm, tức là tự deadlock.",
        "Thêm một điểm: lock **tự nhả kể cả khi có exception**, nên không có chuyện quên trả chìa.",
      ],
      quiz: {
        question: "Method synchronized `a()` gọi method synchronized `b()` của cùng object. Chuyện gì xảy ra?",
        options: ["Deadlock vì thread chờ chính lock của nó", "Chạy bình thường: synchronized là reentrant, thread đang giữ lock vào lại được", "Ném IllegalMonitorStateException", "b() chạy trên thread khác"],
        answer: 1,
        explain: "Reentrant nghĩa là lock đếm số lần thread đã vào; ra khỏi b() rồi a() thì lock mới thật sự được nhả.",
      },
      parts: [
        {
          id: "sync-target",
          title: "Khoá trên cái gì, và các bẫy",
          intro: [
            "### Cách 1: synchronized method",
            "```java\npublic synchronized void increment() {\n    count++;\n}",
            "- Khoá cả method.",
            "- Lock là object hiện tại (`this`).",
            "### Cách 2: synchronized block",
            "```java\npublic class Counter {\n    private int count = 0;\n    private final Object lock = new Object();\n\n    public void increment() {\n        // code không cần khoá đặt ở ngoài\n        synchronized (lock) {\n            count++;\n        }\n    }\n}",
            "- Chỉ khoá đúng đoạn cần khoá, nên các thread chờ nhau ít hơn.",
            "- Chọn được object làm lock. Nên dùng một `private final Object lock` riêng: `private` để code bên ngoài không `synchronized` lên nó rồi vô tình chặn bạn, `final` để không ai đổi sang object khác giữa chừng.",
            "### Instance lock và class lock",
            "| | Instance lock | Class lock |\n|---|---|---|\n| Cách viết | `synchronized void a()` | `static synchronized void b()` |\n| Lock là | `this` (từng object) | `Example.class` (một cái cho cả class) |\n| Hai object khác nhau có chặn nhau không? | **Không**, mỗi object một lock | **Có**, vì dùng chung một lock |",
            "Lưu ý: `a()` và `b()` trong bảng **không chặn nhau** dù nằm cùng class, vì chúng dùng hai lock khác nhau.",
            "### Hai bẫy hay gặp",
            "- **Khoá trên object khác nhau thì không bảo vệ gì.** Ví dụ mỗi request `new` một object rồi `synchronized` lên nó: mỗi thread cầm một chìa riêng, không ai chờ ai.",
            "- **`synchronized` trên method `@Transactional` không đủ.** Spring {{commit|commit}} {{transaction|transaction}} **sau khi** method trả về, tức là sau khi lock đã nhả. Thread thứ hai vào được và đọc dữ liệu cũ trước khi thread đầu commit.",
            "### Nhược điểm",
            "- Thread phải chờ khi lock đang bận. Nhiều thread tranh một lock thì chương trình chạy gần như tuần tự.",
            "- Có thể deadlock nếu hai thread giữ hai lock và chờ lock của nhau.",
            "- Không thử lấy lock có giới hạn thời gian được. Cần thì dùng `ReentrantLock.tryLock()` (Phần 6).",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> `synchronized` là từ khoá để kiểm soát nhiều thread cùng truy cập dữ liệu dùng chung. Mỗi lúc chỉ một thread được chạy đoạn code được bảo vệ bởi cùng một monitor lock. Nó còn đảm bảo visibility: nhả lock rồi thread khác lấy lại cùng lock thì thấy hết thay đổi. Method instance khoá `this`, method static khoá Class object, block thì khoá object mình chỉ định. Lock là reentrant và tự nhả khi có exception.",
            "> In English: \"synchronized gives mutual exclusion: only one thread at a time runs code guarded by the same monitor lock. It also guarantees visibility through happens-before between unlock and the next lock of the same monitor. Instance methods lock on this, static methods on the Class object.\"",
          ],
          takeaway: {
            lines: [
              "Hai thread chỉ chờ nhau khi cầm **cùng một** object lock. Mặc định khoá trên một `private final Object lock`.",
            ],
          },
          quiz: {
            question: "synchronized trên static method và instance method của cùng class có loại trừ nhau không?",
            options: ["Có", "Không: static khoá Class object, instance khoá this", "Chỉ khi cùng thread", "Tuỳ JVM"],
            answer: 1,
            explain: "Hai lock khác nhau nên chạy song song được.",
          },
        },
      ],
    },
    {
      id: "volatile",
      title: "Phần 3: volatile",
      scene: "volatile",
      intro: [
        "**`volatile` giúp thread đọc thấy thay đổi của thread ghi, nhưng không biến nhiều bước thành một thao tác nguyên tử.**",
        "### Ví dụ: cờ dừng worker",
        "```java\nclass Worker implements Runnable {\n    private boolean running = true;\n\n    public void stop() {\n        running = false;\n    }\n\n    public void run() {\n        while (running) {\n            // Làm việc cho đến khi được yêu cầu dừng.\n        }\n    }\n}",
        "Thread khác gọi `stop()` nhưng worker có thể không dừng. **JIT** (bộ biên dịch tối ưu khi chương trình chạy) có thể đưa việc đọc cờ thường ra khỏi vòng lặp.",
        "### Sửa: dùng chung một cờ volatile",
        "```java\nclass Worker implements Runnable {\n    private volatile boolean running = true;\n\n    public void stop() {\n        running = false;\n    }\n\n    public void run() {\n        while (running) {\n            // Mỗi vòng đọc lại cờ volatile dùng chung.\n        }\n    }\n}",
        "- Cả worker và thread điều khiển phải truy cập **cùng một biến** `running`, không phải mỗi bên giữ một bản sao.",
        "- **Visibility** (nhìn thấy thay đổi): thread đọc thấy giá trị mới sau khi thread khác ghi vào biến `volatile`.",
        "- **Reorder** (đổi thứ tự lệnh): compiler hoặc CPU có thể đổi thứ tự nếu chính thread đó không thấy khác biệt, nhưng thread khác có thể thấy lệnh sau xảy ra trước. `volatile` đặt ràng buộc thứ tự để công bố dữ liệu an toàn.",
        "Đã chạy thử: cờ `boolean running` thường vẫn khiến worker chạy sau 3 giây chờ; `volatile boolean` thì worker dừng ngay khi nhận cờ dừng.",
        "### Double-checked locking: singleton khởi tạo khi cần",
        "```java\nfinal class Singleton {\n    private static volatile Singleton instance;\n\n    private Singleton() {}\n\n    static Singleton getInstance() {\n        if (instance == null) {\n            synchronized (Singleton.class) {\n                if (instance == null) {\n                    instance = new Singleton();\n                }\n            }\n        }\n        return instance;\n    }\n}",
        "- **Double-checked locking** (kiểm tra hai lần): kiểm tra `instance == null` không khoá; chỉ khi null mới vào `synchronized` và kiểm tra lại.",
        "- Field `instance` phải là `volatile` để thread khác không thấy object đang tạo dở do reorder.",
        "### Khi nào dùng volatile?",
        "| Nhu cầu | Chọn gì? | Lý do |\n|---|---|---|\n| Cờ trạng thái, một thread ghi và nhiều thread đọc | `volatile` | Chỉ cần visibility |\n| `count++`, gồm đọc, cộng và ghi | `synchronized` hoặc Atomic | Cần nguyên tử, không chỉ visibility |\n| Cần cả loại trừ lẫn nhau và visibility | `synchronized` | Các thread dùng cùng lock phải chờ nhau |",
        "### Bẫy hay gặp",
        "- **Thêm `System.out.println` không phải cách sửa cờ dừng.** Log có thể làm cờ thường có vẻ hoạt động; không được dựa vào hiện tượng này để đồng bộ.",
        "- **`volatile count++` vẫn có race.** Visibility không làm chuỗi đọc, cộng, ghi thành một bước nguyên tử.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> `volatile` đảm bảo visibility và ràng buộc thứ tự lệnh giữa các thread. Em dùng nó cho cờ trạng thái khi chỉ cần đọc thấy giá trị mới. Nó không làm `count++` nguyên tử, nên trường hợp đó cần lock hoặc Atomic. Với double-checked locking, field singleton phải là volatile để tránh công bố object tạo dở.",
      ],
      takeaway: {
        lines: [
          "`volatile` = visibility + chống reorder, **không** nguyên tử. Dùng cho cờ trạng thái, không dùng cho `count++`.",
        ],
      },
      quiz: {
        question: "Thêm System.out.println vào vòng lặp làm cờ không volatile \"tự dưng\" dừng được. Có nên dựa vào đó?",
        options: ["Có, println đã đồng bộ hai thread với nhau", "Không: println chỉ làm lỗi khó xuất hiện hơn (đổi cách JIT tối ưu, có lock bên trong phía đọc), không tạo ra liên hệ happens-before với thread ghi cờ; phải dùng volatile", "Có nếu chạy trên Linux", "Không quan trọng"],
        answer: 1,
        explain: "Lock bên trong println nằm ở phía đọc. Nó không phối hợp với thread ghi cờ qua cùng một lock, nên không có bảo đảm happens-before giữa hai thread. Nó chỉ tình cờ làm JIT không đưa việc đọc cờ ra khỏi vòng lặp. Bỏ println hoặc đổi JVM là lỗi quay lại; chỉ volatile (hoặc cùng một lock ở cả hai phía) là bảo đảm của ngôn ngữ.",
      },
    },
    {
      id: "happens-before",
      senior: true,
      title: "Phần 4: Happens-before",
      scene: "hb",
      intro: [
        "**Happens-before (quan hệ bảo đảm nhìn thấy thay đổi) xác định khi nào thread sau phải thấy dữ liệu thread trước đã ghi.**",
        "### Ví dụ: công bố dữ liệu bằng cờ volatile",
        "```java\nclass Message {\n    private int data;\n    private volatile boolean ready;\n\n    void publish() {\n        data = 42;\n        ready = true;\n    }\n\n    int readWhenReady() {\n        while (!ready) {\n            Thread.onSpinWait();\n        }\n        return data;\n    }\n}",
        "Thread A gọi `publish()`, thread B gọi `readWhenReady()` trên cùng object. Khi B đọc thấy `ready == true`, B chắc chắn thấy `data == 42`, dù `data` không là `volatile`.",
        "### Vì sao dữ liệu đi cùng cờ?",
        "- **Java Memory Model** (JMM, mô hình bộ nhớ Java) là phần đặc tả quy định thread được thấy gì từ dữ liệu thread khác ghi.",
        "- A ghi `data` trước khi ghi cờ `ready`. Lần ghi cờ `volatile` happens-before lần B đọc thấy cờ đó, nên B thấy cả dữ liệu đã ghi trước cờ.",
        "- Không có quan hệ happens-before phù hợp thì không được dựa vào việc thread khác tình cờ thấy dữ liệu mới.",
        "### Các quy tắc hay dùng",
        "| Cơ chế | Việc xảy ra trước | Việc được bảo đảm thấy thay đổi |\n|---|---|---|\n| Cùng một lock | Nhả lock | Lần lấy lock đó tiếp theo |\n| Cùng một biến `volatile` | Ghi biến | Các lần đọc biến đó sau lần ghi |\n| `start()` | Các lệnh trước khi gọi `t.start()` | Các lệnh trong thread `t` |\n| `join()` | Các lệnh trong thread `t` | Thread chờ sau khi `t.join()` trả về |\n| Future | Công việc hoàn thành | Code sau `Future.get()` hoặc `CompletableFuture.join()` trả về thành công |\n| Collection trong `java.util.concurrent` | Ghi dữ liệu trước khi đưa object vào | Thread khác lấy object đó ra |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Happens-before là quy tắc của JMM bảo đảm thread sau thấy những gì thread trước đã ghi. Ví dụ, ghi dữ liệu rồi đặt cờ volatile thì thread đọc thấy cờ sẽ thấy cả dữ liệu trước đó. Nhả và lấy cùng lock, start, join, Future và collection concurrent cũng tạo quan hệ này. Nếu không có quan hệ phù hợp, em không dựa vào thứ tự chạy quan sát được để kết luận dữ liệu đã được công bố an toàn.",
      ],
      quiz: {
        question: "Vì sao chuyển object giữa thread qua BlockingQueue không cần volatile?",
        options: ["Vì object bất biến", "Vì đưa vào queue happens-before lấy ra ở thread khác", "Vì queue copy object", "Vẫn cần volatile"],
        answer: 1,
        explain: "Các collection concurrent cam kết quan hệ happens-before.",
      },
    },
    {
      id: "atomic",
      title: "Phần 5: Atomic, CAS và LongAdder",
      scene: "atomic",
      intro: [
        "**`AtomicInteger` cung cấp thao tác nguyên tử trên một số nguyên để nhiều thread cập nhật an toàn mà không dùng lock.**",
        "### Ví dụ: tăng bộ đếm không mất lượt",
        "```java\nimport java.util.concurrent.atomic.AtomicInteger;\n\nclass Counter {\n    private final AtomicInteger count = new AtomicInteger();\n\n    int increment() {\n        return count.incrementAndGet();\n    }\n}",
        "### CAS: chỉ ghi nếu giá trị chưa đổi",
        "**CAS** (compare-and-set, so sánh rồi cập nhật nguyên tử) là nền tảng của các thao tác Atomic: `compareAndSet(old, next)` chỉ ghi `next` nếu giá trị hiện tại vẫn là `old`.",
        "```java\nboolean incrementOnce(AtomicInteger count) {\n    int old = count.get();\n    return count.compareAndSet(old, old + 1);\n}",
        "- So sánh và cập nhật là một thao tác CPU nguyên tử: thread khác không chen vào giữa hai bước đó.",
        "- Nếu giá trị đã đổi, CAS trả `false`. Method `incrementOnce` trên chỉ thử một lần; các method như `updateAndGet(fn)` đọc lại và lặp CAS đến khi thành công.",
        "### Không phải method nào cũng lặp CAS ở tầng Java",
        "| Method hoặc nền tảng | Cách cập nhật |\n|---|---|\n| `updateAndGet(fn)` | Vòng lặp CAS, thất bại thì đọc lại và thử lại |\n| `incrementAndGet()` trên HotSpot x86 | Lệnh cộng nguyên tử `lock xadd` |\n| `incrementAndGet()` trên ARM có LSE (tập lệnh hỗ trợ nguyên tử) | Lệnh cộng nguyên tử `ldadd` |\n| `incrementAndGet()` trên ARM cũ không có LSE | Vòng thử lại ở tầng máy |",
        "- Theo mã nguồn HotSpot, `incrementAndGet()` không có vòng thử lại ở tầng Java.",
        "- **Cache line** (khối nhớ CPU trao đổi mỗi lần) thường có kích thước 64 byte. Nhiều thread cùng ghi một ô nhớ thì các core phải chuyền cache line chứa ô đó qua lại.",
        "- **Contention** (tranh chấp) vẫn tồn tại dù không dùng lock. Phần LongAdder bên dưới giải thích cách giảm tranh chấp này.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> AtomicInteger cho phép cập nhật một số nguyên bằng thao tác nguyên tử mà không dùng lock. CAS chỉ ghi nếu giá trị hiện tại vẫn bằng giá trị mong đợi; updateAndGet sẽ thử lại nếu CAS thất bại. Riêng incrementAndGet trên HotSpot có thể dùng lệnh cộng nguyên tử của CPU, không lặp CAS ở tầng Java. Khi nhiều thread cùng ghi một ô, cache line vẫn phải di chuyển giữa các core nên vẫn có chi phí tranh chấp.",
      ],
      quiz: {
        question: "`compareAndSet(5, 6)` trên một `AtomicInteger` đang có giá trị 7 làm gì?",
        options: ["Ghi 6", "Không ghi gì và trả false, vì giá trị không còn là 5", "Ném exception", "Chờ tới khi giá trị về 5"],
        answer: 1,
        explain: "CAS chỉ ghi khi giá trị vẫn là giá trị cũ mong đợi; nếu không thì trả false và bên gọi tự đọc lại rồi thử lại.",
      },
      parts: [
        {
          id: "atomic-longadder",
          title: "LongAdder: giảm tranh chấp",
          intro: [
            "**`LongAdder` giảm tranh chấp khi nhiều thread cùng đếm bằng cách chia lượt cộng ra nhiều ô thay vì giành một ô nhớ.**",
            "### Ví dụ: đếm request cho metric",
            "```java\nimport java.util.concurrent.atomic.LongAdder;\n\nclass RequestMetric {\n    private final LongAdder requests = new LongAdder();\n\n    void recordRequest() {\n        requests.increment();\n    }\n\n    long total() {\n        return requests.sum();\n    }\n}",
            "- Khi có tranh chấp, `LongAdder` chia lượt cộng ra các **cell** (ô đếm). Các thread thường cập nhật các cell khác nhau, giảm việc chuyền cùng một cache line giữa các core.",
            "- `sum()` cộng dồn các ô đếm khi cần đọc tổng.",
            "### Chọn AtomicInteger hay LongAdder?",
            "| Nhu cầu | `AtomicInteger` | `LongAdder` |\n|---|---|---|\n| Nhiều thread cùng cộng | Cùng tranh một ô nhớ | Chia lượt cộng ra nhiều ô |\n| Đọc tổng khi vẫn đang cộng | Đọc một giá trị nguyên tử | `sum()` không phải ảnh chụp nguyên tử, có thể chưa gồm vài lượt cộng vừa xảy ra |\n| Mục đích | Cần giá trị chính xác ngay, như sinh id | Counter, metric đọc tổng thỉnh thoảng |",
            "### Kết quả đo trong bài",
            "Đã chạy thử: 8 thread × 5 triệu lượt tăng, `synchronized` mất 1453 ms, `AtomicInteger` mất 1098 ms, `LongAdder` mất 114 ms.",
            "Đã chạy thử: với 8 thread, thứ hạng giữa `synchronized` và `AtomicInteger` thay đổi theo lần đo; ở Lab 3 với 100 thread, `AtomicInteger` chậm hơn `synchronized` cả 3 lần. `LongAdder` nhanh hơn rõ trong các lần đo này.",
            "- Thứ hạng phụ thuộc mức tranh chấp; không kết luận `AtomicInteger` luôn nhanh hơn `synchronized`.",
            "### Bẫy hay gặp",
            "- **Xem `sum()` là tổng chính xác tại một thời điểm.** Khi các thread vẫn đang cộng, tổng không phải ảnh chụp nguyên tử.",
          ],
          takeaway: {
            lines: [
              "Counter, metric nhiều thread cùng cộng: `LongAdder`. Cần giá trị chính xác ngay (sinh id): `AtomicInteger`.",
            ],
          },
          quiz: {
            question: "Đếm số request cho metric, nhiều thread cùng cộng, chỉ đọc tổng thỉnh thoảng. Chọn gì?",
            options: ["`synchronized` quanh `count++`", "`LongAdder`", "`volatile int`", "`AtomicInteger` vì luôn nhanh nhất"],
            answer: 1,
            explain: "LongAdder chia cell để các thread không tranh một ô nhớ; việc đọc tổng không cần chính xác từng khoảnh khắc nên chấp nhận được.",
          },
        },
        {
          id: "atomic-aba",
          senior: true,
          title: "ABA problem của CAS",
          intro: [
            "**ABA problem là trường hợp giá trị đổi từ A sang B rồi về A, khiến CAS không nhận ra dữ liệu đã từng thay đổi.**",
            "### Ví dụ: CAS chỉ thấy giá trị hiện tại",
            "```java\nboolean staleCas() {\n    Object a = new Object();\n    Object b = new Object();\n    var value = new java.util.concurrent.atomic.AtomicReference<>(a);\n    Object old = value.get(); // Thread 1 đọc A.\n    value.set(b);            // Thread 2 đổi sang B.\n    value.set(a);            // Thread 2 đổi về A.\n    return value.compareAndSet(old, new Object()); // Vẫn thành công.\n}",
            "| Thời điểm | Thread 1 | Thread 2 | Giá trị |\n|---|---|---|---|\n| Đầu | Đọc A để chuẩn bị CAS | | A |\n| Tiếp | | Đổi A thành B | B |\n| Tiếp | | Đổi B về A | A |\n| Cuối | CAS thấy vẫn là A nên ghi đè thành công | | Giá trị mới của thread 1 |",
            "- CAS chỉ so giá trị hiện tại với giá trị cũ mong đợi, không theo dõi lịch sử thay đổi.",
            "- Với counter chỉ quan tâm giá trị hiện tại, việc đổi rồi về cùng giá trị là vô hại.",
            "- Với cấu trúc liên kết như **stack lock-free** (ngăn xếp không dùng lock), nút A có thể đã bị lấy ra rồi đưa lại với trạng thái khác. Chỉ so tham chiếu A thì không phát hiện được việc đó.",
            "### Sửa: gắn số phiên bản bằng AtomicStampedReference",
            "```java\nimport java.util.concurrent.atomic.AtomicStampedReference;\n\nclass VersionedValue {\n    private final AtomicStampedReference<Object> value =\n        new AtomicStampedReference<>(new Object(), 0);\n\n    boolean replace(Object next) {\n        int[] stamp = new int[1];\n        Object old = value.get(stamp);\n        return value.compareAndSet(old, next, stamp[0], stamp[0] + 1);\n    }\n}",
            "- `AtomicStampedReference` so cả tham chiếu lẫn **stamp** (số phiên bản). Mỗi lần cập nhật phải đổi stamp, nên quay về cùng A nhưng khác phiên bản vẫn bị phát hiện.",
          ],
          quiz: {
            question: "ABA problem là gì?",
            options: ["Lỗi chia cho 0", "Giá trị đổi A → B → A nên CAS tưởng không ai đổi", "Deadlock 2 thread", "Lỗi của LongAdder"],
            answer: 1,
            explain: "Vô hại với counter, có thể sai với cấu trúc liên kết. Giải pháp: AtomicStampedReference gắn số phiên bản.",
          },
        },
      ],
    },
    {
      id: "locks",
      title: "Phần 6: ReentrantLock và ReadWriteLock",
      scene: "locks",
      intro: [
        "**`ReentrantLock` là lock lấy và nhả bằng code, dùng khi cần kiểm soát cách chờ lock ngoài khả năng của `synchronized`.**",
        "### Ví dụ: luôn nhả lock khi có exception",
        "```java\nimport java.util.concurrent.locks.ReentrantLock;\n\nclass Counter {\n    private final ReentrantLock lock = new ReentrantLock();\n    private int count;\n\n    void increment() {\n        lock.lock();\n        try {\n            count++;\n        } finally {\n            lock.unlock();\n        }\n    }\n}",
        "- Lock này cũng **reentrant** (vào lại được): thread đang giữ lock có thể lấy lại cùng lock, giống `synchronized`.",
        "### Thử lấy lock có giới hạn thời gian",
        "```java\nboolean incrementWithin(ReentrantLock lock, java.util.concurrent.atomic.AtomicInteger count)\n        throws InterruptedException {\n    if (!lock.tryLock(500, java.util.concurrent.TimeUnit.MILLISECONDS)) {\n        return false;\n    }\n    try {\n        count.incrementAndGet();\n        return true;\n    } finally {\n        lock.unlock();\n    }\n}",
        "Đã chạy thử: thread khác giữ lock 2 giây; `tryLock(500, MILLISECONDS)` trả `false` sau 507 ms thay vì chờ mãi.",
        "### Các cách điều khiển việc chờ",
        "**Condition** (hàng chờ theo điều kiện) giống `wait/notify`, nhưng tách được nhóm \"chờ có hàng\" và nhóm \"chờ có chỗ\".",
        "| Khả năng | `synchronized` | `ReentrantLock` |\n|---|---|---|\n| Lấy và nhả | Tự lấy, tự nhả khi ra khỏi đoạn khoá | Gọi `lock()`, nhả bằng `unlock()` trong `finally` |\n| Chờ có thời hạn | Không | `tryLock(timeout, unit)` |\n| Ngắt khi đang chờ | Không hỗ trợ ngắt chờ monitor | `lockInterruptibly()` cho phép interrupt khi đang chờ |\n| Xếp hàng công bằng | Không cam kết | Fair lock ưu tiên thread chờ lâu nhất, đổi lại chậm hơn |\n| Nhiều hàng chờ | Một tập chờ qua `wait/notify` | Nhiều `Condition` riêng |",
        "### ReadWriteLock: tách lượt đọc và ghi",
        "**`ReadWriteLock` cho nhiều reader (thread đọc) chạy đồng thời, nhưng writer (thread ghi) phải giữ lock độc quyền.**",
        "```java\nimport java.util.concurrent.locks.ReentrantReadWriteLock;\n\nclass SharedValue {\n    private final ReentrantReadWriteLock lock = new ReentrantReadWriteLock();\n    private int value;\n\n    int read() {\n        lock.readLock().lock();\n        try {\n            return value;\n        } finally {\n            lock.readLock().unlock();\n        }\n    }\n\n    void write(int next) {\n        lock.writeLock().lock();\n        try {\n            value = next;\n        } finally {\n            lock.writeLock().unlock();\n        }\n    }\n}",
        "Đã chạy thử: 4 reader giữ lock 300 ms, `ReadWriteLock` mất 325 ms, còn lock thường mất 1235 ms.",
        "### Bẫy hay gặp",
        "- **Quên `unlock()` trong `finally`.** Exception có thể khiến lock bị giữ mãi.",
        "- **Đặt `lock()` bên trong `try`.** Nếu lấy lock bị lỗi, `finally` sẽ cố nhả một lock chưa giữ. Đặt `lock()` ngay trước `try`.",
        "- **Giữ read lock rồi lấy write lock.** `ReentrantReadWriteLock` không hỗ trợ nâng cấp như vậy: writer chờ mọi reader nhả, kể cả chính thread đang yêu cầu ghi, nên tự chờ mình.",
        "Đã chạy thử: khi còn giữ read lock, `writeLock().tryLock(500, MILLISECONDS)` trả `false` sau 510 ms; dùng `lock()` thay vì thử có hạn thì thread treo mãi.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em chọn ReentrantLock khi cần tryLock có timeout, ngắt lúc chờ, fair lock hoặc nhiều Condition. Nó reentrant như synchronized nhưng phải tự unlock trong finally, với lock() đặt ngay trước try. ReadWriteLock cho nhiều reader chạy đồng thời và một writer độc quyền. Không được giữ read lock rồi chờ nâng lên write lock vì thread có thể tự chờ mình mãi.",
      ],
      widget: "lock-pick",
      widgetTitle: "Chọn công cụ cho từng việc",
      quiz: {
        question: "Gọi lock.lock() bên trong try thì rủi ro gì?",
        options: ["Không rủi ro", "Nếu lock() lỗi, finally sẽ unlock một lock chưa giữ và ném IllegalMonitorStateException", "Deadlock chắc chắn", "Lock không bao giờ nhả"],
        answer: 1,
        explain: "Đặt lock() ngay trước try, unlock() trong finally.",
      },
      parts: [
        {
          id: "lock-fairness-ownership",
          senior: true,
          title: "ReentrantLock: mặc định không công bằng, và lock thuộc về một thread",
          intro: [
            "**`ReentrantLock` thuộc về thread đang giữ nó và mặc định không xếp hàng công bằng, nhằm giảm chi phí chuyển lượt giữa các thread.**",
            "### Ví dụ: lock và unlock phải cùng thread",
            "```java\nvoid updateAsync(java.util.concurrent.locks.ReentrantLock lock) {\n    lock.lock();\n    java.util.concurrent.CompletableFuture.runAsync(() -> lock.unlock());\n    // Sai: callback chạy trên thread khác, không sở hữu lock.\n}",
            "Callback gọi `unlock()` sẽ ném `IllegalMonitorStateException`; lock vẫn thuộc thread đã lấy nó.",
            "### Sửa: lấy và nhả trong cùng công việc bất đồng bộ",
            "```java\njava.util.concurrent.CompletableFuture<Void> updateAsync(\n        java.util.concurrent.locks.ReentrantLock lock, Runnable update) {\n    return java.util.concurrent.CompletableFuture.runAsync(() -> {\n        lock.lock();\n        try {\n            update.run();\n        } finally {\n            lock.unlock();\n        }\n    });\n}",
            "### Reentrant có bộ đếm",
            "```java\nvoid enterTwice(java.util.concurrent.locks.ReentrantLock lock) {\n    lock.lock();\n    try {\n        lock.lock();\n        try {\n            // Thread hiện tại giữ lock hai lần.\n        } finally {\n            lock.unlock();\n        }\n        // Vẫn giữ lock một lần.\n    } finally {\n        lock.unlock();\n    }\n}",
            "- Mỗi lần `lock()` thành công phải có một lần `unlock()` tương ứng; chỉ nhả thật sự khi bộ đếm về không.",
            "### Non-fair và fair",
            "**Starvation** (bị đói lượt) nghĩa là thread chờ lâu nhưng liên tục bị thread khác giành lượt lấy lock.",
            "| Cách tạo | Cách chọn thread chờ | Đánh đổi |\n|---|---|---|\n| `new ReentrantLock()` | **Non-fair** (không công bằng), `isFair() == false`; thread mới tới có thể chen trước thread đã chờ | Thường nhanh hơn vì bớt chuyển ngữ cảnh, nhưng có thể gây starvation |\n| `new ReentrantLock(true)` | **Fair** (công bằng), ưu tiên thread chờ lâu nhất | Xếp hàng công bằng hơn, đổi lại chậm hơn |",
            "### Bẫy hay gặp",
            "- **Nhả lock trong callback chạy trên thread khác.** `finally` không đủ nếu chuyển việc nhả sang thread không sở hữu lock; lấy và nhả phải ở cùng thread.",
          ],
          widgetTitle: "Thử unlock sai chỗ, và tryLock",
          compare: [
            way(
              "Chủ sở hữu và bộ đếm",
              `ReentrantLock lock = new ReentrantLock();
lock.lock(); lock.lock();
lock.unlock();                 // main
// thread khác gọi lock.unlock()
CompletableFuture.runAsync(() -> lock.unlock());`,
              [
                ask("`new ReentrantLock().isFair()`", ok("Đã chạy: `false`; `new ReentrantLock(true).isFair()` ra `true`.")),
                ask("`lock()` hai lần rồi `unlock()` một lần", ok("Đã chạy: `getHoldCount()` là 2 sau hai lần `lock()`; sau một `unlock()` thì `isLocked()` vẫn `true`, sau lần thứ hai mới `false`.")),
                ask("Thread khác gọi `unlock()` khi `main` đang giữ lock", bad("Đã chạy: `IllegalMonitorStateException`, và `main` vẫn giữ lock (`isHeldByCurrentThread()` là `true`). Trong `runAsync(() -> lock.unlock())` lỗi này nằm trong `CompletableFuture`, nên không có dòng log nào nếu bạn không xử lý lỗi.")),
              ],
              "Lock và unlock phải cùng một thread, cùng một lời gọi `try/finally`.",
            ),
            way(
              "tryLock(): không chờ hoặc chờ có hạn",
              `// thread khác đang giữ lock ~500 ms
l2.tryLock();
l2.tryLock(1, TimeUnit.SECONDS);`,
              [
                ask("`tryLock()` khi lock đang bị giữ", ok("Đã chạy: trả `false` ngay, không treo.")),
                ask("`tryLock(1, SECONDS)` với cùng lock (giữ khoảng 500 ms)", ok("Đã chạy: trả `true` khi thread kia nhả lock, trước hạn 1 giây.")),
              ],
              "`ReentrantLock` cho chọn chờ bao lâu; `synchronized` thì chỉ chờ vô hạn, không có `tryLock`.",
            ),
          ],
          takeaway: {
            lines: [
              "`ReentrantLock` mặc định non-fair (nhanh hơn, có thể làm thread chờ lâu bị đói); `unlock()` chỉ hợp lệ trên thread đang giữ lock.",
            ],
          },
          quiz: {
            question: "`lock()` ở thread A, rồi một callback chạy trên thread B gọi `unlock()`. Chuyện gì xảy ra?",
            options: [
              "Lock được nhả bình thường",
              "B ném `IllegalMonitorStateException`, lock vẫn do A giữ",
              "A bị interrupt",
              "Lock chuyển sang B",
            ],
            answer: 1,
            explain: "Lock có chủ là thread đã `lock()`. Đã chạy: thread khác `unlock()` ném `IllegalMonitorStateException` và `isHeldByCurrentThread()` của `main` vẫn `true`.",
          },
        },
      ],
    },
    {
      id: "chm-internals",
      senior: true,
      title: "Phần 7: ConcurrentHashMap bên trong",
      scene: "chm",
      intro: [
        "**`ConcurrentHashMap` là map cho nhiều thread cùng truy cập an toàn, tránh bắt mọi lượt ghi phải chờ một lock chung cho cả map.**",
        "### Ví dụ: nhiều thread ghi vào cùng map",
        "```java\nimport java.util.concurrent.ConcurrentHashMap;\n\nclass SharedMap {\n    private final ConcurrentHashMap<String, Integer> values = new ConcurrentHashMap<>();\n\n    void save(String key, int value) {\n        values.put(key, value);\n    }\n\n    Integer find(String key) {\n        return values.get(key);\n    }\n}",
        "### Từ lock cả map đến lock từng bucket",
        "**Bucket** (ô chứa các entry có vị trí băm trùng nhau) là đơn vị tổ chức dữ liệu trong map. **Segment** (phân vùng map) là cách Java 7 gom nhiều bucket dưới một lock.",
        "| Cách làm | Phạm vi lock | Hạn chế hoặc lợi ích |\n|---|---|---|\n| `Hashtable`, `Collections.synchronizedMap` | Cả map | Các thao tác phải tranh cùng lock |\n| `ConcurrentHashMap` Java 7 | Mỗi Segment một lock, mặc định 16 Segment | Số Segment được cố định lúc tạo, giới hạn mức song song; mỗi Segment là object lock riêng, tốn bộ nhớ |\n| `ConcurrentHashMap` từ Java 8 | Bỏ Segment, xử lý theo bucket | Hai thread ghi hai bucket khác nhau không chặn nhau |",
        "### Cách xử lý từ Java 8",
        "- **Bucket rỗng:** đặt node (nút chứa entry) bằng CAS, không lấy lock.",
        "- **Bucket đã có node:** đường ghi thông thường dùng `synchronized` trên node đầu bucket đó.",
        "- **Đọc:** không lấy lock.",
        "- **Đếm kích thước:** chia bộ đếm theo cách tương tự `LongAdder` để giảm tranh chấp.",
        "### Bẫy hay gặp",
        "- **Dùng `size()` để quyết định nghiệp vụ khi map đang bị sửa.** Giá trị lúc này chỉ phản ánh ước lượng, không phải một ảnh chụp ổn định.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Hashtable và synchronizedMap dùng lock cho cả map, còn ConcurrentHashMap giảm phạm vi tranh chấp. Java 7 chia map thành Segment, mặc định 16, với số phân vùng cố định lúc tạo và thêm chi phí bộ nhớ. Từ Java 8, bucket rỗng dùng CAS, bucket có node thì ghi bằng lock trên node đầu, còn đọc không lock. Bộ đếm kích thước được chia như LongAdder nên em không dùng size() để ra quyết định nghiệp vụ khi có thread đang ghi.",
      ],
      quiz: {
        question: "Vì sao Java 8 bỏ Segment?",
        options: ["Vì Segment không thread-safe", "Segment cố định mức song song và tốn bộ nhớ; khoá theo bucket cho mức song song bằng số bucket", "Vì Java 8 bỏ synchronized", "Vì CAS không chạy được với Segment"],
        answer: 1,
        explain: "synchronized trên node đầu hiện rất rẻ khi ít tranh chấp.",
      },
    },
    {
      id: "chm-traps",
      title: "Phần 8: Bẫy của ConcurrentHashMap",
      scene: "traps",
      intro: [
        "**`ConcurrentHashMap` (CHM) bảo vệ từng method, nhưng chuỗi kiểm tra rồi cập nhật vẫn cần một thao tác nguyên tử để tránh race.**",
        "### Ví dụ: get rồi put vẫn mất lượt tăng",
        "```java\nvoid increment(java.util.concurrent.ConcurrentHashMap<String, Integer> counts, String key) {\n    Integer old = counts.get(key);\n    counts.put(key, old == null ? 1 : old + 1);\n}",
        "Hai thread có thể cùng đọc một giá trị cũ rồi ghi cùng kết quả. Mỗi method an toàn riêng lẻ không ngăn thread khác chen vào giữa chúng.",
        "### Sửa: gộp đọc và cập nhật bằng merge",
        "```java\nvoid increment(java.util.concurrent.ConcurrentHashMap<String, Integer> counts, String key) {\n    counts.merge(key, 1, Integer::sum);\n}",
        "Đã chạy thử: 8 thread tăng counter, `get` rồi `put` sai 20/20 lần, có lần ra 24610 thay vì 80.000; `merge` đúng 20/20 lần.",
        "### Nạp cache bằng computeIfAbsent",
        "```java\nString find(java.util.concurrent.ConcurrentHashMap<String, String> cache,\n        String key, java.util.function.Function<String, String> load) {\n    return cache.computeIfAbsent(key, load);\n}",
        "| Cách nạp khi chưa có key | Điều gì có thể xảy ra? |\n|---|---|\n| `containsKey` rồi `put` | Nhiều thread cùng thấy chưa có và cùng chạy hàm nạp |\n| `computeIfAbsent` | Gộp kiểm tra và nạp nguyên tử cho key; dùng lại giá trị khác null đã được nạp |",
        "Đã chạy thử: `containsKey` rồi `put` chạy hàm nạp 8 lần; `computeIfAbsent` chỉ chạy 1 lần.",
        "- Hàm nạp được thực thi trong cơ chế đồng bộ của bucket, nên các cập nhật liên quan có thể phải chờ trong lúc hàm chạy.",
        "- Hàm nạp phải nhanh và không được sửa chính map đó bên trong hàm.",
        "### Vì sao cấm null?",
        "- **Null key hoặc value:** truyền null vào `put` gây `NullPointerException`.",
        "- Nếu cho phép value null, `get(k) == null` sẽ mơ hồ giữa \"không có key\" và \"có key nhưng value null\".",
        "| Loại map | Có thể gọi thêm `containsKey` để phân biệt không? |\n|---|---|\n| `HashMap` chỉ dùng bởi một thread | Có, map không bị thread khác đổi giữa hai lời gọi |\n| Map dùng bởi nhiều thread | Không thể dựa vào chuỗi này: map có thể đổi giữa `get` và `containsKey` |",
        "### Bẫy hay gặp",
        "- **Ghép nhiều method an toàn rồi cho rằng cả chuỗi an toàn.** Dùng `merge`, `compute` hoặc `computeIfAbsent` phù hợp với thao tác cần làm.",
        "- **Cho hàm nạp chạy lâu hoặc sửa lại map.** Việc nạp nằm trong cơ chế đồng bộ, không phải một callback tự do ngoài lock.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> ConcurrentHashMap an toàn cho từng method, không tự làm get rồi put thành nguyên tử. Em dùng merge hoặc compute để cập nhật theo key, và computeIfAbsent để nạp khi thiếu. Hàm nạp phải nhanh, không sửa chính map đó vì nó chạy trong cơ chế đồng bộ của bucket. CHM cấm null để get trả null luôn có nghĩa là không có giá trị cho key, tránh phải ghép thêm containsKey trong khi map có thể đang đổi.",
      ],
      after: [
        "Dùng CHM làm cache có hai giới hạn: map **không tự giới hạn kích thước** hay hết hạn (cứ lớn dần), và nó chỉ nằm trong **một JVM**, nên service chạy nhiều instance thì mỗi instance có cache riêng, lệch nhau. Cache cục bộ có giới hạn và hết hạn thì dùng thư viện **Caffeine**; cần dùng chung giữa các instance thì dùng **Redis** (học ở bài cache).",
      ],
      widget: "chm-trap",
      widgetTitle: "Thử từng bẫy",
      takeaway: {
        lines: [
          "CHM an toàn cho từng method, không an toàn cho chuỗi method. Thay `get` rồi `put` bằng `merge`, `compute`, `computeIfAbsent`.",
        ],
      },
      quiz: {
        question: "Dùng ConcurrentHashMap làm cache trong service chạy 3 instance có ổn không?",
        options: ["Ổn hoàn toàn", "Mỗi instance có cache riêng, dữ liệu lệch nhau, và map không tự giới hạn: dùng Caffeine hoặc Redis", "Không chạy được", "Chỉ ổn với virtual thread"],
        answer: 1,
        explain: "Cache cục bộ dùng Caffeine (giới hạn, hết hạn); cần dùng chung thì Redis.",
      },
      parts: [
        {
          id: "chm-iterators-cow",
          title: "Duyệt khi đang sửa: iterator của CHM và CopyOnWriteArrayList",
          intro: [
            "**Iterator (bộ duyệt) của collection concurrent cho phép duyệt khi dữ liệu đang bị sửa, nhưng cách nhìn thấy thay đổi tuỳ từng collection.**",
            "### Ví dụ: thêm phần tử khi đang duyệt list",
            "```java\nimport java.util.List;\nimport java.util.concurrent.CopyOnWriteArrayList;\n\nclass SnapshotExample {\n    static CopyOnWriteArrayList<Integer> appendDuringIteration() {\n        var list = new CopyOnWriteArrayList<>(List.of(1, 2, 3));\n        for (int x : list) {\n            list.add(x * 10);\n        }\n        return list;\n    }\n}",
            "- **Snapshot** (bản chụp) là mảng iterator giữ tại lúc bắt đầu duyệt. Mỗi lần ghi vào `CopyOnWriteArrayList` tạo một mảng mới, không đổi mảng iterator đang giữ.",
            "Đã chạy thử: duyệt `[1, 2, 3]` và gọi `add(x * 10)` trong vòng lặp chạy đúng 3 vòng; list cuối là `[1, 2, 3, 10, 20, 30]`.",
            "### So sánh khi sửa trong lúc duyệt",
            "| Collection | Iterator thấy gì? | `ConcurrentModificationException` |\n|---|---|---|\n| `HashMap` | Không hỗ trợ dựa vào lượt duyệt khi có sửa cấu trúc đồng thời | Thường ném lỗi, không phải bảo đảm để đồng bộ |\n| `ConcurrentHashMap` | **Weakly consistent** (nhất quán yếu): có thể thấy hoặc không thấy thay đổi trong lúc duyệt | Không ném lỗi này |\n| `CopyOnWriteArrayList` | Bản chụp lúc bắt đầu, không thấy phần tử thêm sau đó | Không ném lỗi này |",
            "### Khi nào dùng CopyOnWriteArrayList?",
            "- Hợp với đọc nhiều, ghi rất ít, ví dụ danh sách **listener** (đối tượng nhận thông báo sự kiện).",
            "- Mỗi lần ghi phải chép cả mảng, nên không hợp khi ghi thường xuyên.",
            "### Bẫy hay gặp",
            "- **Không ném exception nghĩa là duyệt thấy mọi thay đổi.** CHM có thể bỏ qua thay đổi mới, còn `CopyOnWriteArrayList` cố ý giữ bản chụp cũ.",
          ],
          quiz: {
            question: "Duyệt `CopyOnWriteArrayList` và `add` phần tử mới trong lúc duyệt thì sao?",
            options: [
              "Ném `ConcurrentModificationException`",
              "Vòng duyệt chạy trên bản chụp lúc bắt đầu, nên không thấy phần tử mới; list sau đó có phần tử mới",
              "Vòng duyệt lặp vô tận",
              "Phần tử mới bị bỏ",
            ],
            answer: 1,
            explain: "Mỗi lần ghi tạo mảng mới, còn iterator giữ mảng cũ, nên không lỗi và không thấy thay đổi.",
          },
        },
      ],
    },
  ],
  modelAnswer:
    "count++ gồm đọc, cộng, ghi nên nhiều thread có thể cùng đọc một giá trị và mất lần tăng; em đã thử 8 thread mỗi thread 5 triệu lần thì mất hơn một nửa. synchronized dùng monitor lock, đảm bảo một thread một lúc và visibility, reentrant và tự nhả khi có exception. volatile chỉ đảm bảo visibility và chống reorder, không làm count++ nguyên tử, nên em dùng cho cờ trạng thái. AtomicInteger dùng lệnh nguyên tử của CPU, không lock; với counter tranh chấp cao em dùng LongAdder, em đo nó nhanh hơn hẳn. ReentrantLock thêm tryLock có timeout, ReadWriteLock cho nhiều reader. ConcurrentHashMap Java 8 khoá theo bucket, CAS khi bucket rỗng, đọc không lock, cấm null; nhưng get rồi put vẫn là race nên em dùng merge, compute hay computeIfAbsent.",
  cards: [
    { q: "Nhiều thread cùng tăng một biến đếm. Dùng gì?", a: "AtomicInteger (hoặc LongAdder khi tranh chấp cao) cho một bộ đếm đơn; synchronized hoặc lock khi phải bảo vệ nhiều biến cùng lúc. volatile không đủ vì count++ là đọc, cộng, ghi." },
    { q: "Một cờ dừng: một thread ghi, nhiều thread đọc. volatile hay synchronized?", a: "volatile boolean là đủ: chỉ cần thread khác thấy giá trị mới (visibility), không cần nguyên tử." },
    { q: "Khi nào chọn ReentrantLock thay vì synchronized?", a: "Khi cần tryLock có timeout, lock ngắt được, lock công bằng, hoặc nhiều Condition. Không cần mấy thứ đó thì synchronized đơn giản hơn và tự nhả lock." },
    { q: "Đọc rất nhiều, ghi rất ít, đoạn đọc ngắn. Chọn khóa nào?", a: "ReadWriteLock cho nhiều reader chạy song song; StampedLock đọc lạc quan nếu cần nhanh hơn nữa. Đổi lại code phức tạp hơn, nên đo trước khi dùng." },
    { q: "Nhiều thread cùng đếm theo key trong một Map. Làm sao?", a: "ConcurrentHashMap với merge hoặc compute. Tránh containsKey rồi put vì giữa hai bước có thread khác chen vào." },
    { q: "Singleton lười dùng double-checked locking cần điều kiện gì?", a: "Field instance phải volatile. Không có thì thread khác có thể thấy object tạo dở do reorder." },
  ],
};
