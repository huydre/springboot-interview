import type { Lesson, Scene } from "../types";
import timeline from "../timelines/patterns-behavioral-1.json";
import { ask, bad, ok, way } from "./pattern-kit";

// JDK 21: Behavioral1.java, AsyncObserver.java and exact Snippet0..15.java wrappers.
export const patternsBehavioral1: Lesson = {
  slug: "patterns-behavioral-1",
  crumb: "Behavioral Patterns 1",
  // strategy.mp4 is the stick-figure clip rendered in stick-video/strategy-payment, not part of the HyperFrames render: re-copy it after a publish.
  videoDir: "/videos/patterns-behavioral-1",
  videoVersion: "71e15cf4",
  scenes: timeline as Scene[],
  title: "Design Patterns 3: Behavioral, phân chia trách nhiệm (1)",
  subtitle:
    "Strategy, Observer, Command, Template Method, State. Năm pattern hay gặp nhất khi phỏng vấn, mỗi pattern có code chạy thật và bẫy thường bị hỏi.",
  openingQuiz: {
    question: "Dấu hiệu nào gợi ý nên dùng Strategy?",
    options: [
      "Chuỗi if / else theo loại cứ dài ra khi thêm cách làm mới",
      "Cần đúng một instance",
      "Cần sao chép object",
      "Cần duyệt cây thư mục",
    ],
    answer: 0,
    explain: "Mỗi nhánh của chuỗi if là một cách làm. Strategy tách mỗi cách thành một object cùng interface, thêm cách mới không phải sửa code cũ.",
  },
  roadmap: [
    "Chặng 1: Strategy và Observer. Đổi thuật toán lúc chạy, và phát sự kiện cho nhiều người nghe.",
    "Chặng 2: Command và Template Method. Biến thao tác thành object để undo, và khung thuật toán cố định.",
    "Chặng 3: State và bảng nhớ chọn pattern.",
  ],
  sections: [
    {
      id: "strategy",
      scene: "strategy",
      title: "Strategy: đổi thuật toán như đổi phụ kiện",
      intro: [
        "**Strategy đóng gói mỗi cách làm thành một object cùng interface (hợp đồng chung), để chọn hoặc đổi thuật toán lúc chạy mà không sửa hàm sử dụng nó.**",
        "### Ví dụ: chọn công thức phí giao hàng",
        "Service có bốn loại giao hàng: `STANDARD`, `EXPRESS`, `PICKUP`, `SAME_DAY`. Mỗi loại có công thức riêng; dồn vào `fee()` thì mỗi lần thêm loại lại phải sửa hàm đang chạy tốt.",
        "```java\nlong fee(String type, long weightG) {\n    if (\"STANDARD\".equals(type)) return 15000;\n    if (\"EXPRESS\".equals(type)) return 30000 + weightG * 10;\n    if (\"PICKUP\".equals(type)) return 0;\n    if (\"SAME_DAY\".equals(type)) return 50000 + weightG * 20;\n    throw new IllegalArgumentException(\"unknown shipping type: \" + type);\n}",
        "### Tách mỗi công thức thành một Strategy",
        "**Lambda** (cách viết ngắn một hành vi) có từ Java 8. Interface phải có đúng một method trừu tượng, gọi là **SAM** (Single Abstract Method).",
        "```java\ninterface Shipping { long fee(long weightG); }\n\nclass ShippingService {\n    private final java.util.Map<String, Shipping> strategies = java.util.Map.of(\n        \"STANDARD\", w -> 15000,\n        \"EXPRESS\", w -> 30000 + w * 10,\n        \"PICKUP\", w -> 0,\n        \"SAME_DAY\", w -> 50000 + w * 20);\n\n    long fee(String type, long weightG) {\n        Shipping selected = strategies.get(type);\n        if (selected == null) {\n            throw new IllegalArgumentException(\"unknown shipping type: \" + type);\n        }\n        return selected.fee(weightG);\n    }\n}",
        "Giống quán cà phê có nhiều cách pha: khách gọi món nào thì chọn cách pha đó. Thêm món mới không buộc nhân viên học lại toàn bộ thực đơn.",
        "- **Dấu hiệu cần tách:** chuỗi `if / else` theo loại cứ dài thêm. Đây là tình huống của **OCP** (nguyên tắc mở để mở rộng, đóng để sửa đổi) đã gặp trước đó.",
        "### Lambda hay class?",
        "```java\nShipping express = weightG -> 30000 + weightG * 10;",
        "| Cách viết | Khi dùng |\n|---|---|\n| Lambda | Interface có đúng một method trừu tượng |\n| Class hoặc anonymous class (class vô danh) | Interface có nhiều method trừu tượng, lambda không khớp |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Strategy tách mỗi cách làm thành một object cùng interface để chọn hoặc đổi lúc chạy. Em cân nhắc nó khi chuỗi if theo loại cứ dài thêm, khiến thêm công thức mới phải sửa hàm cũ. Với interface có đúng một method trừu tượng, Java cho phép viết strategy bằng lambda. Nếu có nhiều method trừu tượng thì em dùng class hoặc anonymous class.",
      ],
      board: {
        title: "Strategy: mỗi cách làm là một object",
        highlight: "mỗi cách làm",
        chips: ["Thêm cách mới: thêm một dòng", "Không sửa code cũ"],
        cards: [
          {
            title: "Bảng strategy",
            diagram: {
              kind: "hub",
              inputs: [{ label: "STANDARD", mark: "plus" }, { label: "EXPRESS", mark: "plus" }, { label: "PICKUP", mark: "plus" }, { label: "SAME_DAY", mark: "plus" }],
              center: "Map<String, Shipping>",
              rulesTitle: "Cùng một interface",
              rules: ["`fee(long weightG)`", "Thêm loại: thêm đúng một dòng", "Không còn chuỗi `if / else`"],
            },
            notes: ["Từ Java 8, một strategy thường chỉ là một lambda khi interface là SAM."],
            code: `Map<String, Shipping> table = Map.of(
          "STANDARD", w -> 15000,
          "EXPRESS",  w -> 30000 + w * 10);`,
            takeaway: "Chọn cách làm lúc chạy, không sửa hàm cũ",
          },
        ],
        conclusion: "**Kết luận:** chuỗi `if / else` theo loại cứ dài ra là dấu hiệu nên tách thành các strategy.",
      },
      widgetTitle: "Tính phí giao hàng",
      compare: [
        way(
          "if / else theo loại",
          `long fee(String type, long w) {
  if (type.equals("STANDARD")) return 15000;
  else if (type.equals("EXPRESS")) return 30000 + w * 10;   // thêm loại: sửa hàm
  if (type.equals("PICKUP")) return 0;
  if (type.equals("SAME_DAY")) return 50000 + w * 20;
  throw new IllegalArgumentException("unknown shipping type: " + type);
}`,
          [
            ask("Thêm loại Hoả tốc", bad("Mở hàm đang chạy tốt ra để sửa.")),
            ask("Test riêng từng cách tính", bad("Phải gọi qua chuỗi tên, dễ gõ sai.")),
          ],
          "Mọi cách tính nằm trong một hàm và phụ thuộc vào chuỗi `if`.",
        ),
        way(
          "Strategy bằng lambda",
          `interface Shipping { long fee(long weightG); }
Map<String, Shipping> table = Map.of(
    "STANDARD", w -> 15000,
    "EXPRESS",  w -> 30000 + w * 10,
    "PICKUP",   w -> 0,
    "SAME_DAY", w -> 50000 + w * 20);   // Hoả tốc: thêm đúng một dòng
Shipping selected = table.get(type);
if (selected == null) throw new IllegalArgumentException("unknown shipping type: " + type);
long fee = selected.fee(2000);`,
          [
            ask("Thêm loại Hoả tốc", ok("Thêm dòng `\"SAME_DAY\", w -> 50000 + w * 20` vào bảng, hàm tính phí không đổi. Đã chạy (2000g): `SAME_DAY = 90000`, các loại cũ vẫn như trước: `EXPRESS = 50000`, `PICKUP = 0`, `STANDARD = 15000`.")),
            ask("Test riêng từng cách tính", ok("Gọi trực tiếp từng lambda, không cần dựng cả hệ thống.")),
          ],
          "Mỗi cách tính là một giá trị độc lập, thêm hay đổi không đụng code cũ.",
        ),
      ],
      after: [
        "Trong JDK: `Comparator` truyền vào `sort()` là một strategy, chỉ cần một method `compare` nên viết được lambda. Trong Spring: nhiều bean cùng interface, chọn theo tên hay inject `Map<String, Bean>`.",
      ],
      trap: {
        title: "Strategy cho thứ không bao giờ đổi",
        text: "Chỉ có một cách làm và không đổi thì viết thẳng. Theo {{rule-of-three|Rule of Three}}: lần đầu viết thẳng, lần hai chịu lặp lại, tới lần thứ ba mới tách thành Strategy.",
      },
      quiz: {
        question: "Trong Java 8+, khi interface strategy là SAM, cách viết ngắn nhất là gì?",
        options: ["Một lambda hoặc method reference", "Một class con kế thừa Object", "Một biến static", "Một file XML"],
        answer: 0,
        explain: "Strategy không bắt buộc là SAM. Khi interface có đúng một method trừu tượng, lambda hoặc method reference mới khớp; nhiều method trừu tượng thì cần class.",
      },
    },
    {
      id: "observer",
      scene: "observer",
      title: "Observer: phát sự kiện cho nhiều người nghe",
      intro: [
        "**Observer cho một object phát sự kiện tới nhiều object đã đăng ký, để thêm người nghe mà không sửa nơi phát sự kiện.**",
        "### Ví dụ: đơn hàng vừa thanh toán",
        "Service vừa lưu `order-1 paid` vào database còn phải gửi email xác nhận, ghi **audit log** (nhật ký kiểm tra) và trừ kho. Nếu `pay()` gọi thẳng `emailService.send()`, `auditService.log()`, `inventoryService.deduct()`, thêm Zalo hoặc **push notification** (thông báo đẩy) lại phải sửa `pay()`.",
        "### Tách danh sách người nghe khỏi nơi thanh toán",
        "```java\nclass EventBus {\n    private final java.util.List<java.util.function.Consumer<String>> listeners =\n        new java.util.ArrayList<>();\n\n    void subscribe(java.util.function.Consumer<String> listener) {\n        listeners.add(listener);\n    }\n\n    void publish(String event) {\n        for (var listener : listeners) {\n            listener.accept(event);\n        }\n    }\n}",
        "- **Subject** (bên phát, còn gọi là publisher) giữ các đăng ký và báo khi có sự kiện.",
        "- **Observer** (bên nghe, còn gọi là subscriber hay listener) nhận sự kiện qua hợp đồng chung; publisher không cần biết nghiệp vụ cụ thể của từng bên.",
        "- Mỗi nơi xử lý đăng ký một listener; nơi thanh toán chỉ gọi `bus.publish(\"order-1 paid\")`.",
        "- Trong **Spring Boot 3.x**, dùng `ApplicationEventPublisher` để phát và `@EventListener` để đăng ký method nghe sự kiện.",
        "Giống đăng ký kênh video: người đăng không cần biết cụ thể ai đang theo dõi. Ai đăng ký thì nhận thông báo, huỷ đăng ký thì thôi.",
        "| Cách báo | Khi thêm kênh mới |\n|---|---|\n| Gọi thẳng từng service trong `pay()` | Sửa `pay()` |\n| Observer | Thêm listener, không sửa nơi phát |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Observer tách nơi phát sự kiện khỏi các bên xử lý sự kiện. Subject, hay publisher, báo cho những observer đã đăng ký qua một hợp đồng chung, không cần biết nghiệp vụ của từng bên. Khi cần thêm kênh thông báo, em thêm listener thay vì sửa pay(). Trong Spring Boot 3.x, em dùng ApplicationEventPublisher và @EventListener cho cách này.",
      ],
      board: {
        title: "Observer: một sự kiện, nhiều người nghe",
        highlight: "nhiều người nghe",
        chips: ["Publisher không biết ai nghe", "Cô lập lỗi từng listener"],
        cards: [
          {
            title: "Publisher và listener",
            diagram: {
              kind: "hub",
              inputs: [{ label: "email", mark: "plus" }, { label: "audit", mark: "plus" }, { label: "sms", mark: "plus" }],
              center: "bus.publish()",
              rulesTitle: "Publisher",
              rules: ["Không biết ai đang nghe", "Thêm kênh: thêm một `subscribe`", "`pay()` không đổi"],
            },
            notes: ["Trong Spring Boot 3.x: `ApplicationEventPublisher` và `@EventListener`."],
            code: `bus.subscribe(e -> email(e));
      bus.subscribe(e -> audit(e));
      bus.publish("order-1 paid");`,
            takeaway: "Thêm người nghe mà không sửa publisher",
          },
          {
            title: "Một listener bị lỗi",
            diagram: {
              kind: "flow",
              steps: ["publish(event)", "email chạy", "sms ném lỗi"],
              ok: ["Bọc try/catch", "audit vẫn chạy"],
              bad: ["Không bắt lỗi", "audit không chạy"],
            },
            notes: ["Listener mặc định chạy cùng thread và lần lượt, nên một listener lỗi hoặc chậm ảnh hưởng cả publisher."],
            takeaway: "Bọc try/catch quanh từng listener",
          },
        ],
        conclusion: "**Kết luận:** Observer tách publisher khỏi người nghe, nhưng publisher phải tự bảo vệ trước listener lỗi.",
      },
      widgetTitle: "Thanh toán xong, báo cho ai?",
      compare: [
        way(
          "Gọi trực tiếp từng nơi",
          `void pay(Order o) {
  emailService.send(o);
  smsService.send(o);        // thêm kênh: sửa pay()
  auditService.log(o);
}`,
          [
            ask("Thêm kênh Zalo", bad("Sửa `pay()`. Class phải biết hết mọi bên cần báo.")),
            ask("SMS bị lỗi", bad("`smsService` ném lỗi thì `auditService.log` không bao giờ chạy.")),
          ],
          "Publisher gắn chặt với từng bên nhận.",
        ),
        way(
          "Event bus",
          `bus.subscribe(e -> email(e));
bus.subscribe(e -> audit(e));
bus.publish("order-1 paid");     // pay() không biết ai đang nghe`,
          [
            ask("Thêm kênh Zalo", ok("Thêm một `subscribe`, `pay()` không đổi.")),
            ask("Một listener ném lỗi", bad("Nếu `publish` không bắt lỗi: đã chạy, `audit` **không bao giờ chạy**."), ok("Bọc `try/catch` quanh từng listener: đã chạy, email chạy, sms báo lỗi, audit vẫn chạy.")),
          ],
          "Publisher không biết người nghe, nhưng phải tự bảo vệ trước listener lỗi.",
        ),
      ],
      after: [
        "Nhớ **huỷ đăng ký**: listener còn đăng ký thì còn được giữ trong bộ nhớ (memory leak). Đã chạy trên bus riêng: `sms: order-2 paid`, sau huỷ chỉ còn `audit: order-3 paid`; không có `sms: order-3 paid`.",
      ],
      trap: {
        title: "Listener chạy đồng bộ và nối tiếp",
        text: "Mặc định listener chạy cùng thread và lần lượt. Một listener chậm làm chậm cả publisher. Cần thì chạy bất đồng bộ (`@Async`, executor) và đừng để lỗi của một listener chặn các listener còn lại.",
      },
      quiz: {
        question: "Publisher gọi lần lượt 3 listener. Listener thứ 2 ném RuntimeException mà không ai bắt. Điều gì xảy ra?",
        options: [
          "Listener 3 vẫn chạy bình thường",
          "Listener 3 không chạy và exception lan lên publisher",
          "Chương trình tự thử lại",
          "Listener 2 bị tự động huỷ đăng ký",
        ],
        answer: 1,
        explain: "Đã chạy: publish ném `sms gateway down` và `audit` không bao giờ chạy. Bọc try/catch từng listener để cô lập lỗi.",
      },
      parts: [
        {
          id: "observer-vs-pubsub",
          title: "Observer khác Pub/Sub ở đâu",
          intro: [
            "**Observer và Pub/Sub đều phát sự kiện cho nhiều bên nghe, nhưng Pub/Sub đặt broker (bên trung gian nhận và chuyển sự kiện) ở giữa để bên phát không giữ tham chiếu tới bên nhận.**",
            "### Ví dụ: báo OrderPaid sang service khác",
            "Service thanh toán cần báo `OrderPaid` cho service email và kho ở **JVM** (máy ảo Java) khác. Observer ở trên giữ danh sách người nghe rồi gọi trực tiếp; Kafka hay Redis Pub/Sub cũng phát cho nhiều bên nhưng qua trung gian.",
            "```java\ninterface OrderListener {\n    void onEvent(String event);\n}\n\nvoid notifyObservers(java.util.List<OrderListener> observers) {\n    for (OrderListener observer : observers) {\n        observer.onEvent(\"OrderPaid\");\n    }\n}",
            "### Ai biết ai?",
            "**Topic** (chủ đề nhận và phát sự kiện) là nơi publisher gửi tới và subscriber đăng ký nhận trong Pub/Sub.",
            "| Điểm so sánh | Observer | Pub/Sub |\n|---|---|---|\n| Bên phát biết gì? | Giữ tham chiếu tới observer | Chỉ biết topic, không giữ tham chiếu tới subscriber |\n| Cách chuyển sự kiện | Gọi trực tiếp `onEvent` | Broker nhận rồi chuyển tới subscriber |\n| Phạm vi thường gặp | Một process (tiến trình), cùng JVM | Khác process hoặc khác máy |\n| Cách chạy thường gặp | Đồng bộ, cùng thread | Bất đồng bộ |\n| Ví dụ | Spring `ApplicationEventPublisher` và `@EventListener` | Kafka giữa các service, Redis Pub/Sub |",
            "- **Spring mặc định chạy đồng bộ:** `@EventListener` chạy trên thread của publisher trong cùng JVM.",
          ],
          widgetTitle: "Phát sự kiện OrderPaid",
          compare: [
            way(
              "Observer trong một JVM",
              `bus.publish("order-1 paid");`,
              [
                ask("Listener ném exception", bad("Mặc định listener chạy cùng thread nên exception văng ngược lên `publishEvent`: thao tác của publisher có thể fail theo.")),
                ask("Process chết sau khi publish", bad("Sự kiện nằm trong bộ nhớ, không được lưu: mất.")),
                ask("Cần độ trễ thấp, cùng một app", ok("Gọi hàm trực tiếp, không qua mạng, không cần vận hành broker.")),
              ],
              "Đơn giản và nhanh, nhưng publisher và listener sống chung số phận.",
            ),
            way(
              "Hàng đợi JDK, đối chiếu với Pub/Sub Kafka",
              `BlockingQueue<String> topic = new LinkedBlockingQueue<>();
topic.put("order-1 paid");
String event = topic.take();
// Chỉ minh họa hàng đợi trong JVM, không giả lập durability của Kafka.`,
              [
                ask("Subscriber chậm hoặc lỗi", ok("Publisher không biết và không bị ảnh hưởng; consumer đọc tiếp từ offset đã lưu (số thứ tự tin nhắn trong từng partition của topic), miễn là tin vẫn còn được lưu trong thời hạn giữ của topic. Ví dụ: hai sổ giao hàng có hai dấu trang riêng; nếu trang cũ đã bị xé bỏ (hết thời hạn giữ) thì dấu trang không giúp đọc lại được nữa.")),
                ask("Thêm một service mới cần sự kiện này", ok("Chỉ việc subscribe topic, không sửa publisher.")),
                ask("Cần chạy đúng một lần", bad("Broker thường giao **ít nhất một lần** (có thể giao lặp khi retry), nên subscriber phải idempotent (xử lý lặp vẫn ra cùng kết quả; xem bài System Design Concepts, phần message queue). Thêm độ trễ mạng và việc vận hành broker.")),
              ],
              "Tách rời publisher và subscriber, đổi lại độ phức tạp và độ trễ.",
            ),
          ],
          takeaway: {
            lines: [
              "Observer: subject biết observer, cùng process, gọi đồng bộ. Pub/Sub: chỉ biết topic, có broker ở giữa, thường bất đồng bộ và qua mạng.",
            ],
          },
          quiz: {
            question: "Điểm khác cốt lõi giữa Observer và Pub/Sub?",
            options: [
              "Pub/Sub luôn nhanh hơn",
              "Observer: subject biết và gọi thẳng observer; Pub/Sub: publisher và subscriber chỉ biết topic qua broker",
              "Observer không có nhiều người nghe",
              "Pub/Sub chỉ dùng trong một process",
            ],
            answer: 1,
            explain: "Observer gắn chặt subject với observer (thường cùng process, đồng bộ). Pub/Sub tách hai bên bằng broker nên thêm hay bớt subscriber không đụng publisher.",
          },
        },
        {
          id: "observer-async",
          title: "Observer bất đồng bộ: mất gì, được gì",
          intro: [
            "**Observer bất đồng bộ chuyển listener sang executor (bộ thực thi tác vụ) riêng để publisher không phải chờ xử lý xong, nhưng phải xét lại thứ tự, lỗi và transaction (giao dịch).**",
            "### Ví dụ: listener SMS giữ publisher",
            "**Callback** (hàm được gọi khi có sự kiện) chậm sẽ giữ `publish()` nếu gọi trực tiếp. Câu hỏi phỏng vấn là: chuyển sang **async** (bất đồng bộ) thì mất bảo đảm gì, ngoài thứ tự?",
            "Đã chạy thử: listener SMS chậm giữ backend thanh toán hai giây.",
            "```java\nvoid publish(String event,\n        java.util.List<java.util.function.Consumer<String>> listeners) {\n    for (var listener : listeners) {\n        listener.accept(event);\n    }\n}",
            "### Chuyển sang executor và bắt lỗi từng listener",
            "```java\nvoid publish(String event,\n        java.util.List<java.util.function.Consumer<String>> listeners,\n        java.util.concurrent.ExecutorService pool,\n        java.util.logging.Logger logger) {\n    for (var listener : listeners) {\n        pool.submit(() -> {\n            try {\n                listener.accept(event);\n            } catch (RuntimeException error) {\n                logger.log(java.util.logging.Level.WARNING, \"Listener failed\", error);\n            }\n        });\n    }\n}",
            "| Điều cần xét | Gọi đồng bộ | Executor riêng như trên |\n|---|---|---|\n| Thứ tự | Gọi lần lượt trên cùng thread | Chạy song song trên nhiều thread, không bảo đảm ai xong trước |\n| Lỗi listener | Có thể lan lên publisher và chặn listener sau | Bắt lỗi từng listener nên không lan lên publisher hay chặn listener khác |\n| Transaction | Listener chạy cùng thread của publisher | Không tự mang transaction sang thread khác, không tự chờ commit |",
            "- **Không có thứ tự hoàn tất cố định:** đã chạy với **latch** (chốt chờ), audit đăng ký trước nhưng chờ email hoàn tất. Email xong trước audit là một lịch chạy hợp lệ, không phải bảo đảm của executor.",
            "- **Publisher không chờ listener xong:** đã chạy với latch, `publish()` trả về khi listener còn bị chặn. Mở chốt thì SMS báo lỗi riêng, email và audit vẫn chạy; không hứa thời gian trả về cố định theo mili giây.",
            "### Spring: chờ commit khác với chạy async",
            "**Commit** (xác nhận giao dịch) phải hoàn tất trước khi listener cần đọc dữ liệu đã lưu. Custom bus dùng pool trên không có **transaction hook** (điểm gắn xử lý theo vòng đời giao dịch), nên listener có thể chạy trước commit.",
            "- Trong Spring Boot 3.x, phát bằng `ApplicationEventPublisher` trong transaction và dùng `@TransactionalEventListener(phase = AFTER_COMMIT)` để chờ commit.",
            "- Annotation này **không tự tạo thread riêng**. Muốn chạy async cần `@Async` và bật cấu hình async.",
            "### Bẫy hay gặp",
            "- **Đọc qua API không thay việc chờ commit:** đổi cách đọc không khiến custom bus tự chờ transaction hoàn tất.",
          ],
          widgetTitle: "Listener async trên executor",
          compare: [
            way(
              "Listener đồng bộ",
              `void publish(String e) {
  for (var l : subs) l.accept(e);   // cùng thread, lần lượt
}`,
              [
                ask("Listener SMS chậm 2 giây", bad("`pay()` bị giữ 2 giây dù SMS chỉ là phụ.")),
                ask("Listener SMS ném lỗi", bad("Exception lan lên `pay()` và chặn listener sau. Nếu exception thoát khỏi method @Transactional thì mặc định Spring rollback với RuntimeException; email đã gửi trước đó không thu hồi được.")),
                ask("Listener đọc dữ liệu vừa ghi trong transaction", ok("Cùng thread, cùng transaction: đọc được dữ liệu chưa commit.")),
              ],
              "Đơn giản, giữ thứ tự và transaction, nhưng publisher chịu mọi rủi ro của listener.",
            ),
            way(
              "Listener async",
              `void publish(String e) {
  for (var l : subs) pool.submit(() -> {
    try { l.accept(e); } catch (RuntimeException t) { log(t); }
  });
}`,
              [
                ask("Listener SMS chậm 2 giây", ok("`publish()` chỉ nộp task rồi trả về, không chờ SMS; vẫn có thể bị từ chối nếu executor đã đóng.")),
                ask("Listener SMS ném lỗi", ok("Lỗi chỉ log, không ảnh hưởng publisher hay listener khác.")),
                ask("Listener đọc dữ liệu vừa ghi trong transaction", bad("Thread khác không kế thừa transaction. Custom bus này không chờ commit; phải tích hợp transaction hook hoặc dùng cơ chế Spring AFTER_COMMIT riêng.")),
              ],
              "Publisher được bảo vệ, nhưng mất thứ tự, mất transaction boundary, và phải tự xử lý lỗi.",
            ),
          ],
          takeaway: {
            lines: [
              "Async observer: được cô lập lỗi và không chặn publisher, mất thứ tự và ranh giới transaction.",
              "Spring AFTER_COMMIT chờ transaction commit, không tự async. Custom executor bus không có bảo đảm đó.",
            ],
          },
          quiz: {
            question: "Đổi listener sang async để SMS chậm không làm `pay()` chậm. Điều gì **không** còn đúng?",
            options: [
              "Listener chạy cùng thread với `pay()`",
              "Listener đọc được dữ liệu chưa commit trong transaction",
              "Listener chạy lần lượt theo thứ tự đăng ký",
              "Cả ba đều không còn đúng",
            ],
            answer: 3,
            explain: "Async listener chạy thread khác: không còn cùng thread, không còn cùng transaction, và thứ tự không đảm bảo. AFTER_COMMIT giải quyết thời điểm commit, không tự tạo thread async.",
          },
        },
      ],
    },
    {
      id: "command",
      scene: "command",
      title: "Command: biến yêu cầu thành object",
      intro: [
        "**Command gói một thao tác thành object để lưu, xếp hàng hoặc chạy sau; có thể thêm undo (hoàn tác) nếu thao tác có cách đảo ngược.**",
        "### Ví dụ: ghi chú đơn hàng bản nháp",
        "Nhân viên thêm lần lượt `Hello`, `, `, `world` trước khi lưu bản nháp, rồi cần hoàn tác hai lần. Gọi thẳng `editor.text.append()` không giữ lịch sử để biết phải xoá phần nào.",
        "```java\nStringBuilder text = new StringBuilder();\ntext.append(\"Hello\");\ntext.append(\", \");\ntext.append(\"world\");",
        "### Giữ mỗi lần thêm trong một Command",
        "```java\ninterface Command {\n    void run();\n    void undo();\n}\n\nrecord Append(StringBuilder text, String value) implements Command {\n    public void run() {\n        text.append(value);\n    }\n\n    public void undo() {\n        text.setLength(text.length() - value.length());\n    }\n}\n\nvoid editDraft() {\n    StringBuilder text = new StringBuilder();\n    java.util.Deque<Command> history = new java.util.ArrayDeque<>();\n    for (String value : java.util.List.of(\"Hello\", \", \", \"world\")) {\n        Command command = new Append(text, value);\n        command.run();\n        history.push(command);\n    }\n    history.pop().undo();\n    history.pop().undo();\n}",
        "Code này dành cho bản nháp một thread, hoàn tác theo **LIFO** (vào sau ra trước), trước khi lưu database. Mỗi thao tác giống một tờ giấy ghi đã làm gì; muốn hoàn tác thì đọc các tờ theo thứ tự ngược lại.",
        "### Command dùng để làm gì?",
        "- **Xếp hàng:** đưa thao tác vào hàng đợi rồi chạy lần lượt.",
        "- **Ghi log:** lưu lại đã làm những gì.",
        "- **Thực thi sau:** tạo object bây giờ, chạy lúc khác.",
        "- **Undo/redo** (hoàn tác/làm lại): lưu thao tác, gọi `undo()` theo thứ tự ngược lại, chạy lại thao tác khi cần redo.",
        "| Cách gọi | Lịch sử để hoàn tác |\n|---|---|\n| Gọi thẳng `append()` | Không tự giữ thao tác đã chạy |\n| Command có `undo()` | Lưu object vào ngăn xếp, lấy thao tác mới nhất ra để đảo ngược |",
        "- **Không bắt buộc có undo:** Command nói chung chỉ cần gói thao tác; ví dụ này bổ sung khả năng hoàn tác.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Command biến một yêu cầu thành object để có thể lưu, xếp hàng và thực thi sau. Nếu thao tác có cách đảo ngược, em bổ sung undo và giữ lịch sử command. Khi hoàn tác, em lấy thao tác mới nhất ra trước rồi gọi undo theo thứ tự ngược. Undo là khả năng bổ sung, không phải yêu cầu bắt buộc của mọi Command.",
      ],
      predict: {
        question: "Lần lượt chạy ba command thêm `Hello`, `, `, `world`, rồi undo **hai** lần. Văn bản còn gì?",
        options: ["`Hello, world`", "`Hello`", "`Hello, `", "Rỗng"],
        answer: 1,
        explain: "Mỗi undo lấy command mới nhất ra khỏi ngăn xếp lịch sử: lần đầu bỏ `world`, lần hai bỏ `, `. Còn lại `Hello`.",
      },
      widgetTitle: "Ghi chú đơn hàng bản nháp có undo",
      compare: [
        way(
          "Gọi thẳng",
          `editor.text.append("Hello");     // gọi thẳng, không lưu lại gì
// muốn undo? phải tự nhớ đã làm gì`,
          [
            ask("Undo", bad("Không có cách nào: thao tác đã mất sau khi chạy.")),
            ask("Lưu lịch sử thao tác", bad("Phải tự thêm code ghi lại ở mọi chỗ.")),
          ],
          "Thao tác chạy xong là hết, không còn gì để hoàn tác.",
        ),
        way(
          "Command",
          `interface Command { void run(); void undo(); }
Command c = new Append(editor, "Hello");
c.run(); history.push(c);
history.pop().undo();`,
          [
            ask("Undo", ok("Đã chạy: thêm ghi chú `Hello`, `, `, `world` ra `Hello, world`. Hai lần undo còn `Hello`.")),
            ask("Lưu lịch sử thao tác", ok("`history` là một ngăn xếp command, lưu được, xếp hàng được, chạy lại được.")),
          ],
          "Thao tác là một object nên có thể lưu, xếp hàng và đảo ngược.",
        ),
      ],
      after: [
        "Bản nháp này chạy một thread, undo theo LIFO (vào sau ra trước), trước khi lưu database. Không dùng cắt chuỗi để hoàn tác bản ghi đang bị nhiều request sửa. Gặp: `Runnable` (một command), hàng đợi tác vụ của `ExecutorService`, nhật ký giao dịch.",
      ],
      trap: {
        title: "Undo phải đối xứng, và có việc không undo được",
        text: "Mỗi `run()` cần một `undo()` đúng nghĩa ngược lại (ở trên là cắt đúng độ dài chuỗi vừa thêm). Command có tác dụng ra ngoài hệ thống, như gửi email, thì không hoàn tác được.",
      },
      quiz: {
        question: "Vì sao Command làm được undo/redo?",
        options: [
          "Vì thao tác được biến thành object có thể lưu và đảo ngược",
          "Vì Java có sẵn hàm undo",
          "Vì dùng nhiều thread",
          "Vì dùng reflection",
        ],
        answer: 0,
        explain: "Mỗi thao tác là một object có `run()` và `undo()`, xếp trong ngăn xếp lịch sử.",
      },
    },
    {
      id: "template-method",
      scene: "template-method",
      title: "Template Method: khung cố định, bước thay đổi",
      intro: [
        "**Template Method đặt thứ tự các bước trong method `final` của class cha, để class con thay từng bước bằng kế thừa mà không viết lại khung xử lý.**",
        "### Ví dụ: nhập sản phẩm từ nhiều nguồn",
        "Backend nhận file **CSV** (dữ liệu dạng bảng phân tách bằng dấu phẩy), **JSON** (dữ liệu dạng đối tượng và mảng) và Excel. Mỗi nguồn đọc khác nhau nhưng cùng khung: mở file, đọc dữ liệu, kiểm tra hợp lệ, lưu database.",
        "Nếu mỗi importer tự viết khung, một importer quên `validate` thì dữ liệu bẩn có thể lọt vào. Code minh hoạ dưới chỉ ghi lại tên bước, không mở file hay ghi database thật.",
        "```java\nclass CsvImporter {\n    java.util.List<String> run() {\n        return java.util.List.of(\"open\", \"read csv\", \"validate\", \"save\");\n    }\n}\n\nclass JsonImporter {\n    java.util.List<String> run() {\n        return java.util.List.of(\"open\", \"read json\", \"save\");\n    }\n}",
        "### Đặt khung chung trong class cha",
        "```java\nabstract class Importer {\n    final java.util.List<String> run() {\n        java.util.List<String> steps = new java.util.ArrayList<>();\n        steps.add(\"open\");\n        steps.add(read());\n        steps.add(\"validate\");\n        steps.add(\"save\");\n        return steps;\n    }\n\n    abstract String read();\n}\n\nclass CsvImporter extends Importer {\n    @Override\n    String read() {\n        return \"read csv\";\n    }\n}",
        "- **Khung cố định:** `run()` là `final`, class con không thể override (viết lại method kế thừa) để đổi thứ tự.",
        "- **Bước thay đổi:** class con viết `read()` theo nguồn dữ liệu.",
        "- **Class cha gọi class con:** `run()` gọi `read()` do class con viết, không phải ngược lại. Đây là {{hollywood|Hollywood Principle}} (nguyên tắc bên điều phối gọi phần mở rộng): \"đừng gọi tôi, tôi sẽ gọi bạn\".",
        "Giống dây chuyền bếp: mọi món đều qua sơ chế, nấu, trình bày. Đầu bếp thay cách sơ chế theo món nhưng không bỏ bước nấu.",
        "| Cách viết | Nơi giữ thứ tự | Rủi ro |\n|---|---|---|\n| Mỗi importer tự viết khung | Lặp trong từng class | Một importer có thể quên `validate` |\n| Template Method | Method `final` trong class cha | Class con phụ thuộc khung của class cha |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Template Method giữ khung thuật toán trong class cha và để class con viết các bước cụ thể bằng kế thừa. Em đặt method điều phối là final để class con không thay thứ tự xử lý. Class cha gọi xuống method do class con viết, đúng Hollywood Principle. Ví dụ nhập sản phẩm, đọc CSV hay JSON có thể khác nhau nhưng khung mở, đọc, kiểm tra và lưu vẫn ở một chỗ.",
      ],
      widgetTitle: "Nhập dữ liệu từ nhiều nguồn",
      compare: [
        way(
          "Mỗi importer tự viết khung",
          `class CsvImporter  { void run() { open(); readCsv();  validate(); save(); } }
class JsonImporter { void run() { open(); readJson(); /* quên validate */ save(); } }`,
          [
            ask("Thêm bước ghi log", bad("Sửa **từng** importer, dễ sót.")),
            ask("Một importer quên bước", bad("Không có gì buộc phải làm đủ các bước.")),
          ],
          "Khung bị lặp ở mọi class nên dễ lệch nhau.",
        ),
        way(
          "Template Method",
          `abstract class Importer {
  final List<String> run() {
    List<String> steps = new ArrayList<>();
    steps.add("open");
    steps.addAll(read());
    if (shouldValidate()) steps.add("validate");
    steps.add("save");
    return steps;
  }
  abstract List<String> read();
  boolean shouldValidate() { return true; }   // hook: chỉ tắt với nguồn nội bộ đã kiểm tra
}
// run(): open, read(), nếu shouldValidate() thì validate, save`,
          [
            ask("Thêm bước ghi log", ok("Sửa một chỗ trong `run()`.")),
            ask("Nguồn nội bộ đã được kiểm tra trước đó", ok("Class con override hook `shouldValidate()` trả `false`, khung không đổi. Đã chạy: `CsvImporter` ra `[open, read csv, validate, save]`; `TrustedJsonImporter` ra `[open, read json, save]`.")),
          ],
          "Khung nằm một chỗ, `final` nên con không phá được thứ tự.",
        ),
      ],
      after: [
        "Template Method dùng **kế thừa**, còn Strategy dùng **composition** (truyền object hành vi vào). Ví dụ Servlet API (Jakarta Servlet 6, không thuộc JDK): `HttpServlet.service()` gọi `doGet` hay `doPost` mà class con override; trong JDK, `AbstractList` viết sẵn `indexOf`, `iterator`... dựa trên `get()` và `size()` do class con viết.",
        "`JdbcTemplate` của Spring thì **không** dùng bằng kế thừa: bạn không viết class con, mà truyền callback vào (`RowMapper`, `PreparedStatementCreator`). Khung cố định (lấy connection, chạy câu lệnh, đóng tài nguyên) nằm trong `JdbcTemplate`, còn bước thay đổi đi vào qua tham số. Đó là **template + callback**, gần với Strategy hơn. Tên có chữ Template nhưng đừng nói nó là Template Method thuần.",
      ],
      takeaway: {
        lines: [
          "**Template Method**: kế thừa, class con viết từng bước.",
          "**Strategy** và **template + callback** (`JdbcTemplate`): truyền hành vi vào qua tham số.",
        ],
      },
      trap: {
        title: "Lạm dụng kế thừa",
        text: "Template Method buộc class con vào class cha. Nếu chỉ khác nhau ở một bước nhỏ, ưu tiên Strategy (truyền hành vi vào) cho linh hoạt.",
      },
      quiz: {
        question: "Vì sao method `run()` trong Template Method nên là `final`?",
        options: [
          "Để class con không đổi được thứ tự các bước",
          "Để chạy nhanh hơn",
          "Để dùng được lambda",
          "Để tự động có getter",
        ],
        answer: 0,
        explain: "Khung thuật toán cố định, chỉ các bước (abstract hay hook) mới được class con thay.",
      },
    },
    {
      id: "state",
      scene: "state",
      title: "State: hành vi đổi theo trạng thái",
      intro: [
        "**State gắn hành vi riêng với từng trạng thái để object đổi cách xử lý khi trạng thái đổi, thay cho `if` theo trạng thái lặp lại ở nhiều method.**",
        "### Ví dụ: đơn hàng chỉ được chuyển đúng bước",
        "Backend có `PENDING` (chưa trả tiền), `PAID` (đã trả) và `SHIPPED` (đã giao). Nếu mỗi method `pay`, `ship`, `cancel`, `refund` đều có chuỗi `if (state == ...)`, thêm trạng thái mới phải sửa mọi method kiểm tra trạng thái.",
        "```java\nclass Order {\n    enum Status { PENDING, PAID, SHIPPED }\n    private Status state = Status.PENDING;\n\n    void ship() {\n        if (state == Status.PAID) {\n            state = Status.SHIPPED;\n        } else {\n            throw new IllegalStateException(\"cannot ship in \" + state);\n        }\n    }\n}",
        "### Đưa hành vi vào từng giá trị enum",
        "**Enum** (kiểu có tập giá trị đặt tên cố định) cũng có thể có method riêng cho từng giá trị. Mỗi trạng thái có thể là một object riêng hoặc một giá trị enum như dưới.",
        "```java\nenum OrderState {\n    PENDING {\n        @Override OrderState pay() { return PAID; }\n    },\n    PAID {\n        @Override OrderState ship() { return SHIPPED; }\n    },\n    SHIPPED;\n\n    OrderState pay() {\n        throw new IllegalStateException(\"cannot pay in \" + this);\n    }\n\n    OrderState ship() {\n        throw new IllegalStateException(\"cannot ship in \" + this);\n    }\n}",
        "Giống đèn giao thông: đỏ thì dừng, vàng thì chuẩn bị dừng, xanh thì đi. Tài xế nhìn màu đèn, không cần học luật riêng cho từng ngã tư.",
        "| Trạng thái hiện tại | Thao tác được phép trong ví dụ | Trạng thái tiếp theo |\n|---|---|---|\n| `PENDING` | Chỉ `pay()` | `PAID` |\n| `PAID` | Chỉ `ship()` | `SHIPPED` |\n| `SHIPPED` | Không có thao tác tiếp | Không chuyển tiếp |",
        "- **Quy tắc ở từng trạng thái:** method mặc định từ chối, trạng thái cho phép thao tác nào thì override thao tác đó.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> State cho object đổi hành vi theo trạng thái hiện tại bằng cách đặt hành vi trong từng object trạng thái hoặc từng giá trị enum. Em dùng nó khi nhiều method cùng lặp lại if theo trạng thái. Ví dụ đơn PENDING chỉ được pay, đơn PAID chỉ được ship, còn SHIPPED không nhận thao tác tiếp trong mô hình này. Thao tác không được trạng thái cho phép sẽ bị từ chối thay vì phải nhớ kiểm tra ở mọi nơi.",
      ],
      predict: {
        question: "Với enum có hành vi ở trên, đơn đang `PENDING` và lần lượt gọi `pay()` rồi `ship()` thì kết quả là gì? Còn nếu gọi `ship()` ngay khi đang `PENDING`?",
        options: [
          "`pay().ship()` ra `SHIPPED`; `PENDING.ship()` ném `IllegalStateException`",
          "`pay().ship()` ném exception vì chưa kiểm tra gì",
          "`PENDING.ship()` âm thầm trả `SHIPPED`",
          "Cả hai đều không làm gì, vẫn `PENDING`",
        ],
        answer: 0,
        explain: "`PENDING.pay()` trả `PAID`, rồi `PAID.ship()` trả `SHIPPED`. `PENDING` không override `ship()` nên rơi về method mặc định ném `cannot ship in PENDING`: chuyển sai bị chặn mà không cần `if` ở đâu cả.",
      },
      widgetTitle: "Vòng đời đơn hàng",
      compare: [
        way(
          "if theo trạng thái",
          `void ship() {
  if (state == PENDING) throw new IllegalStateException();
  else if (state == PAID) state = SHIPPED;
  // pay(), cancel(), refund() đều lặp lại if theo state
}`,
          [
            ask("Thêm trạng thái RETURNED", bad("Sửa **mọi** method có `if (state ...)` để biết `RETURNED` cho phép gì.")),
            ask("Chuyển trạng thái sai", bad("Chỉ chặn được nếu mọi method đều nhớ kiểm tra.")),
          ],
          "Quy tắc chuyển trạng thái rải rác ở nhiều method.",
        ),
        way(
          "Enum có hành vi",
          `enum OrderState {
  PENDING { OrderState pay()  { return PAID; } },
  PAID    { OrderState ship() { return SHIPPED; } },
  SHIPPED { };
  OrderState pay()  { throw new IllegalStateException("cannot pay in " + this); }
  OrderState ship() { throw new IllegalStateException("cannot ship in " + this); }
}`,
          [
            ask("Thêm trạng thái RETURNED", ok("Phải thêm trạng thái đích và transition đi vào nó, ví dụ `SHIPPED.returnOrder()` trả `RETURNED`; các trạng thái khác mặc định từ chối. Không cần sửa `PENDING.pay()` chỉ vì có trạng thái mới. Chỉ thêm enum value chưa tạo đường chuyển trạng thái.")),
            ask("Chuyển trạng thái sai", ok("Đã chạy: `PENDING -> PAID -> SHIPPED` hợp lệ. `PENDING.ship()` ném `cannot ship in PENDING`, `SHIPPED.pay()` ném `cannot pay in SHIPPED`.")),
          ],
          "Mỗi trạng thái tự biết nó cho phép gì, chuyển sai bị chặn mặc định.",
        ),
      ],
      after: [
        "Gặp: vòng đời đơn hàng, thanh toán, Spring StateMachine. Hỏi \"ai quyết định chuyển?\": với State, **trạng thái hiện tại** quyết định chuyển sang đâu (client chỉ gọi `pay()` hay `ship()`, không chọn trạng thái), còn Strategy do **client chọn**.",
      ],
      trap: {
        title: "Nhầm State với Strategy",
        text: "Cả hai đều ủy quyền cho một object cùng interface. Strategy do client chọn và thường cố định trong lúc chạy. Với State, trạng thái hiện tại quyết định chuyển sang trạng thái nào khi nhận sự kiện, client không chọn trạng thái.",
      },
      quiz: {
        question: "Đơn hàng có `PENDING`, `PAID`, `SHIPPED`, và mỗi trạng thái cho phép thao tác khác nhau. Pattern nào hợp?",
        options: ["Singleton", "State", "Builder", "Flyweight"],
        answer: 1,
        explain: "Hành vi đổi theo trạng thái hiện tại: mỗi trạng thái tự định nghĩa thao tác hợp lệ.",
      },
    },
    {
      id: "cheatsheet",
      scene: "recap",
      title: "Bảng nhớ và chọn pattern",
      intro: [
        "**Bảng nhớ đối chiếu năm cách chia trách nhiệm để chọn pattern theo phần đang thay đổi trong backend đơn hàng.**",
        "| Nhu cầu | Pattern phù hợp |\n|---|---|\n| Chọn công thức phí giao hàng | Strategy |\n| Báo sự kiện thanh toán | Observer |\n| Undo ghi chú bản nháp | Command |\n| Nhập sản phẩm theo khung chung | Template Method |\n| Đổi hành vi theo trạng thái đơn hàng | State |",
        "Bấm từng dòng bên dưới để ôn dấu hiệu chọn pattern.",
      ],
      widgetTitle: "Bảng nhớ Behavioral (1)",
      cheat: [
        { name: "Strategy", one: "Đóng gói mỗi cách làm, đổi lúc chạy.", say: "Chuỗi if theo loại cứ dài ra thì em tách thành strategy, thường chỉ là một lambda khi interface có một method. Em chờ tới lần thứ ba mới tách chứ không tách ngay từ đầu." },
        { name: "Observer", one: "Phát sự kiện cho nhiều người nghe.", say: "Publisher không biết ai nghe. Em lưu ý huỷ đăng ký để khỏi rò bộ nhớ, và cô lập lỗi từng listener để một listener hỏng không chặn các listener khác. Nếu chạy async thì mất thứ tự và ranh giới transaction." },
        { name: "Command", one: "Thao tác thành object.", say: "Mỗi thao tác là một object có run và undo nên làm được undo/redo, xếp hàng và ghi log. Thao tác ra ngoài hệ thống như gửi email thì không hoàn tác được." },
        { name: "Template Method", one: "Khung cố định, bước thay đổi.", say: "Class cha định nghĩa thứ tự bước ở method final, con viết từng bước. HttpServlet và AbstractList dùng kiểu này. Nó dùng kế thừa, còn Strategy dùng composition; JdbcTemplate là template + callback, gần Strategy hơn." },
        { name: "State", one: "Hành vi đổi theo trạng thái.", say: "Mỗi trạng thái tự biết nó cho phép thao tác nào. Em dùng enum có method riêng cho từng trạng thái thay cho if theo state rải rác ở nhiều method. Thêm trạng thái mới vẫn phải sửa transition đi vào nó." },
      ],
      quiz: {
        question: "Template Method và Strategy đều tách phần thay đổi ra. Khác nhau cốt lõi là gì?",
        options: [
          "Template Method dùng kế thừa, Strategy dùng composition",
          "Template Method chạy nhanh hơn",
          "Strategy không dùng interface",
          "Không có khác biệt",
        ],
        answer: 0,
        explain: "Template Method đổi bước bằng class con. Strategy truyền hành vi vào, linh hoạt hơn khi chỉ khác một bước.",
      },
    },
    {
      id: "chon-pattern",
      title: "Bài tập: tình huống này dùng pattern nào?",
      intro: [
        "**Bài tập chọn pattern giúp nhận ra phần đang thay đổi để chọn cách chia trách nhiệm phù hợp cho backend đơn hàng.**",
        "- Đọc từng yêu cầu trong năm tình huống bên dưới.",
        "- Chọn pattern theo phần đang thay đổi, rồi xem lý do để đối chiếu.",
      ],
      widgetTitle: "Chọn pattern Behavioral (1)",
      drill: {
        choices: ["Strategy", "Observer", "Command", "Template Method", "State"],
        summary: "Dấu hiệu: nhiều cách làm, nhiều người nghe, thao tác cần hoàn tác, khung cố định, hay trạng thái.",
        items: [
          { q: "Nhiều cách tính phí giao hàng, khách chọn cách nào thì dùng cách đó.", a: "Strategy", why: "Mỗi cách là một strategy, chọn lúc chạy." },
          { q: "Đặt hàng xong cần báo email, SMS và ghi audit mà service đặt hàng không biết ai nghe.", a: "Observer", why: "Publisher phát sự kiện cho nhiều subscriber." },
          { q: "Backend cần undo ghi chú trên bản nháp đơn hàng trước khi lưu.", a: "Command", why: "Thao tác là object có `run()` và `undo()`." },
          { q: "Mọi importer đều mở, đọc, kiểm tra, lưu theo cùng thứ tự, chỉ khác bước đọc.", a: "Template Method", why: "Khung cố định ở class cha, bước đọc để con viết." },
          { q: "Đơn hàng PENDING, PAID, SHIPPED, mỗi trạng thái cho phép thao tác khác nhau.", a: "State", why: "Hành vi đổi theo trạng thái hiện tại." },
        ],
      },
    },
  ],
  cards: [
    { q: "Dấu hiệu nên dùng Strategy?", a: "Chuỗi if / else theo loại cứ dài thêm. Mỗi nhánh thành một strategy (thường là lambda khi interface là SAM). Tới lần thứ ba mới tách." },
    { q: "Observer có bẫy gì?", a: "Một listener ném lỗi mà không bị bắt sẽ chặn các listener sau và lan lên publisher. Ngoài ra phải huỷ đăng ký để tránh rò bộ nhớ, và mặc định listener chạy đồng bộ. Chạy async thì mất thứ tự và ranh giới transaction." },
    { q: "Command giúp được những gì?", a: "Undo/redo, xếp hàng, ghi log, thực thi sau. Command có undo phải giữ đủ dữ liệu để đảo ngược. Thao tác ra ngoài hệ thống thì không hoàn tác được." },
    { q: "Template Method khác Strategy thế nào?", a: "Template Method dùng kế thừa: cha giữ khung final, con viết từng bước. Strategy dùng composition: truyền hành vi vào. HttpServlet.service() là Template Method; JdbcTemplate nhận callback nên gần Strategy hơn." },
    { q: "State khác Strategy thế nào?", a: "Cả hai ủy quyền cho object cùng interface. Strategy do client chọn, ít đổi. Với State, trạng thái hiện tại quyết định chuyển sang trạng thái nào khi nhận sự kiện, client không chọn trạng thái." },
    { q: "Vì sao dùng enum có method riêng cho State?", a: "Mỗi trạng thái tự định nghĩa thao tác hợp lệ, thêm trạng thái chỉ thêm một giá trị và transition đi vào nó, và chuyển sai bị chặn mặc định. Nhưng thêm trạng thái vẫn phải sửa transition đi vào nó." },
  ],
  modelAnswer:
    "Nhóm Behavioral lo việc phân chia trách nhiệm giữa các object. Strategy đóng gói mỗi cách làm, thường là một lambda khi interface có một method, thay cho chuỗi if theo loại. Observer cho publisher báo nhiều subscriber mà không biết họ là ai, em chú ý huỷ đăng ký và cô lập lỗi từng listener; nếu chạy async thì mất thứ tự và ranh giới transaction. Command biến thao tác thành object để xếp hàng; muốn undo phải giữ đủ thông tin đảo ngược. Template Method giữ khung thuật toán ở class cha bằng method final, con viết từng bước, như HttpServlet.service(). State cho mỗi trạng thái hành vi riêng, thay cho if theo state, thường viết bằng enum. Em phân biệt State với Strategy ở chỗ ai quyết định chuyển.",
};
