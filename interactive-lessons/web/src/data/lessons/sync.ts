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
        "`synchronized` cho cả loại trừ lẫn visibility. Nếu chỉ cần visibility thì có cách nhẹ hơn.",
        "`volatile` đảm bảo **visibility** (ghi xong thread khác thấy ngay) và chống **reorder**, nhưng **không** đảm bảo nguyên tử. Reorder là việc compiler hoặc CPU được đổi thứ tự các lệnh, miễn là chính thread đó không thấy khác biệt; thread khác thì có thể thấy lệnh sau xảy ra trước lệnh trước. Đã đo cờ dừng: `boolean running` thường thì worker vẫn chạy sau 3 giây chờ (JIT có thể đưa việc đọc ra khỏi vòng lặp); `volatile boolean` thì dừng ngay.",
        "Hợp cho cờ trạng thái, một thread ghi nhiều thread đọc, và **double-checked locking** (singleton lười: kiểm tra `instance == null` không khoá, chỉ khi null mới vào `synchronized` và kiểm tra lại; field `instance` phải `volatile` để thread khác không thấy object tạo dở). Không hợp cho đọc-sửa-ghi như `count++`.",
        "Tình huống hay gặp: vòng lặp `while (running) { ... }` với `running` là `boolean` thường, thread khác đặt `running = false` mà vòng lặp không dừng. Nếu bạn thêm `System.out.println` vào vòng lặp thì cờ thường \"tự dưng\" dừng được: câu hỏi cuối phần này hỏi vì sao và có nên dựa vào đó không.",
        "Cách làm đúng không cần log: worker đọc `volatile boolean running`, thread điều khiển đặt `running = false`. Chỉ cần một biến `volatile` ở **cả hai phía** nhìn thấy cùng một cờ.",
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
        "Ví dụ: thread A ghi `data = 42` rồi ghi `volatile ready = true`. Thread B thấy `ready == true` thì **chắc chắn** thấy `data == 42`, dù `data` không volatile. Vì sao chắc chắn: đó là một quy tắc happens-before.",
        "**Java Memory Model** (JMM) là phần đặc tả Java nói thread này được thấy gì từ những gì thread khác ghi. Nó chỉ hứa một điều: nếu A **happens-before** B thì B thấy mọi thứ A đã ghi trước đó. Ngoài các quy tắc này, không có gì được hứa.",
        "Các quy tắc hay dùng:",
        "- **Lock**: nhả lock happens-before lần lấy tiếp theo của cùng lock.",
        "- **`volatile`**: ghi một biến `volatile` happens-before mọi lần đọc biến đó sau này (ví dụ `ready` ở trên).",
        "- **`start()`**: `t.start()` happens-before mọi lệnh trong thread `t`.",
        "- **`join()`**: mọi lệnh trong thread `t` happens-before lúc `t.join()` trả về.",
        "- **Future và collection concurrent**: Future hoàn thành happens-before lúc `get()` hoặc `join()` trả về. Collection trong `java.util.concurrent` cũng cam kết: đưa vào happens-before lấy ra.",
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
        "`AtomicInteger` không dùng lock. Nền của nó là **CAS** (compare-and-set): `compareAndSet(old, new)` nghĩa là \"nếu giá trị vẫn là `old` thì ghi `new`\", làm trong một lệnh CPU nguyên tử. Các method như `updateAndGet(fn)` dùng vòng lặp CAS: thất bại thì đọc lại và thử lại.",
        "Riêng `incrementAndGet()` thì trên HotSpot được dịch thành **một lệnh cộng nguyên tử** của CPU (theo mã nguồn HotSpot: `lock xadd` trên x86, `ldadd` trên ARM có tập lệnh LSE; ARM đời cũ không có LSE thì vẫn là vòng thử lại), không có vòng thử lại ở tầng Java.",
        "Chi phí khi nhiều thread cùng cộng nằm ở chỗ khác: mọi thread ghi vào **cùng một ô nhớ**, nằm trong cùng một **cache line** (khối nhớ nhỏ, thường 64 byte, mà CPU đọc ghi một lần), nên CPU phải chuyền cache line đó qua lại giữa các core. Đó là tranh chấp (contention); phần con bên dưới cho cách giảm nó.",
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
            "Ta đã biết mọi thread cùng cộng vào một ô nhớ thì phải chuyền cache line qua lại. Làm sao tránh?",
            "`LongAdder` chia lượt cộng ra nhiều ô đếm (cell) khi có tranh chấp, các thread thường rơi vào ô khác nhau nên ít giành một ô, `sum()` mới cộng dồn các cell. Đổi lại `sum()` không phải ảnh chụp nguyên tử: nếu thread khác đang cộng, kết quả có thể thiếu vài lần cộng vừa xảy ra.",
            "Lần đo này (8 thread × 5 triệu): synchronized 1453 ms, AtomicInteger 1098 ms, LongAdder 114 ms. Thứ hạng giữa synchronized và AtomicInteger **phụ thuộc mức tranh chấp**: với 8 thread nó đổi theo lần đo, còn ở Lab 3 với 100 thread thì AtomicInteger chậm hơn synchronized cả 3 lần. LongAdder luôn nhanh hơn rõ.",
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
            "CAS chỉ so giá trị hiện tại với giá trị cũ. Nếu giá trị đã đổi rồi đổi về thì sao?",
            "**ABA problem**: thread 1 đọc được A, trong lúc đó thread 2 đổi A thành B rồi lại thành A. CAS của thread 1 thấy vẫn là A nên tưởng không ai đổi và ghi đè.",
            "Với counter thì vô hại. Với cấu trúc liên kết (ví dụ stack lock-free), nút A có thể đã bị lấy ra và đưa lại với trạng thái khác. Giải pháp: `AtomicStampedReference` gắn thêm số phiên bản vào giá trị.",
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
        "`ReentrantLock` là lock viết bằng code (`lock()`, `unlock()`), cũng reentrant như `synchronized`. Nó thêm:",
        "- **`tryLock(timeout)`**: thử lấy, quá hạn thì bỏ. Đã đo: thread khác giữ lock 2 giây, `tryLock(500 ms)` trả false sau 507 ms thay vì treo.",
        "- **`lockInterruptibly()`**: đang chờ vẫn bị interrupt được.",
        "- **Fair lock**: thread chờ lâu nhất được vào trước, đổi lại chậm hơn.",
        "- **Nhiều `Condition`**: mỗi `Condition` là một hàng chờ riêng, giống `wait/notify` nhưng tách được \"chờ có hàng\" và \"chờ có chỗ\".",
        "Đổi lại phải `unlock()` trong `finally`, nếu không exception sẽ để lock bị giữ mãi. Và gọi `lock()` ngay **trước** `try`, đừng đặt trong `try`: nếu `lock()` nằm trong `try` mà nó lỗi, `finally` sẽ `unlock()` một lock chưa giữ.",
        "`ReadWriteLock` cho nhiều reader đồng thời, một writer độc quyền: 4 reader giữ lock 300 ms mất 325 ms, lock thường mất 1235 ms. Không nâng cấp được read lock lên write lock: write lock phải chờ **mọi** reader nhả, kể cả chính bạn, nên thread tự chờ mình mãi. Đã chạy: đang giữ read lock, `writeLock().tryLock(500 ms)` trả `false` sau 510 ms; gọi `lock()` thay vì `tryLock` là treo vĩnh viễn.",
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
            "Ta đã biết `ReentrantLock` có `tryLock`, fair lock và phải `unlock()` trong `finally`. Hai chi tiết nữa hay bị hỏi xoáy: nó công bằng hay không, và ai được phép `unlock()`?",
            "- **Mặc định là non-fair**: `new ReentrantLock()` có `isFair() == false`. Thread vừa tới có thể **chen ngang** lấy lock ngay lúc nó được nhả, trước cả thread đã chờ lâu. Cách này nhanh hơn vì bớt chuyển ngữ cảnh, đổi lại thread chờ lâu có thể bị đói. Muốn xếp hàng công bằng thì dùng `new ReentrantLock(true)` (đã nêu ở trên).",
            "- **Lock thuộc về thread đang giữ nó**: chỉ thread đã `lock()` mới được `unlock()`. Thread khác gọi `unlock()` sẽ ném `IllegalMonitorStateException`.",
            "- **Reentrant có đếm**: gọi `lock()` hai lần thì phải `unlock()` hai lần mới thật sự nhả.",
            "Bẫy với code bất đồng bộ: `lock()` ở thread này, rồi `unlock()` trong callback của `CompletableFuture`, tức một thread khác.",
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
        "Hashtable và `synchronizedMap` khoá cả map. ConcurrentHashMap Java 7 chia map thành 16 Segment, mỗi Segment một lock. Cách đó có hai nhược điểm: mức song song bị cố định ở 16 lúc tạo map, và mỗi Segment là một object lock riêng tốn bộ nhớ. Từ Java 8 bỏ Segment, khoá theo từng bucket:",
        "- **Bucket rỗng**: đặt node bằng CAS, không lock.",
        "- **Bucket đã có node**: `synchronized` trên node đầu của bucket đó. Hai thread ghi hai bucket khác nhau không chặn nhau.",
        "- **Đọc**: không lock.",
        "- **Size**: đếm kiểu LongAdder.",
        "`size()` khi đang có thread ghi chỉ là ước lượng: đừng dùng để ra quyết định nghiệp vụ.",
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
        "CHM an toàn cho từng method, không an toàn cho chuỗi method. Đã đo 8 thread tăng counter: `get` rồi `put` sai 20/20 lần (ví dụ 24610 thay vì 80.000), `merge` đúng 20/20. Nạp cache: `containsKey` rồi `put` chạy hàm nạp 8 lần, `computeIfAbsent` chỉ 1 lần.",
        "Vì sao `computeIfAbsent` chỉ chạy hàm nạp 1 lần: hàm nạp chạy **trong lúc giữ lock của bucket**. Hệ quả: hàm nạp phải nhanh, và không được sửa chính map đó bên trong hàm.",
        "CHM cấm null key và value (`put` null ném `NullPointerException`). Lý do: nếu cho value null, `get(k)` trả `null` sẽ mơ hồ giữa \"không có key\" và \"có key, value là null\". Với `HashMap` một thread, bạn gọi thêm `containsKey` để phân biệt; với nhiều thread, giữa hai lời gọi map có thể đã đổi.",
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
            "Các bẫy trên là về ghi. Còn duyệt (`for`) trong lúc thread khác đang sửa thì sao? `HashMap` thường ném `ConcurrentModificationException`; các collection concurrent thì không.",
            "- **`ConcurrentHashMap`**: iterator là **weakly consistent**, có thể thấy hoặc không thấy thay đổi xảy ra trong lúc duyệt, và không ném `ConcurrentModificationException`.",
            "- **`CopyOnWriteArrayList`**: mỗi lần ghi chép ra mảng mới, và duyệt trên bản chụp (snapshot). Đã chạy: duyệt `[1, 2, 3]` và `add(x * 10)` trong lúc duyệt thì chạy đúng 3 vòng, list cuối `[1, 2, 3, 10, 20, 30]`.",
            "Vì mỗi lần ghi chép cả mảng, `CopyOnWriteArrayList` chỉ hợp khi đọc nhiều, ghi rất ít (ví dụ danh sách listener).",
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
