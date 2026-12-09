import timeline from "../timelines/patterns-behavioral-2.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Java fragments compiled and exercised on JDK 21; harness: omp-patterns-java/behavioral-2.
export const patternsBehavioral2: Lesson = {
  slug: "patterns-behavioral-2",
  crumb: "Behavioral Patterns 2",
  // chain.mp4 is the stick-figure clip rendered in stick-video/chain-order-validation, not part of the HyperFrames render: re-copy it after a publish.
  videoDir: "/videos/patterns-behavioral-2",
  videoVersion: "48b25028",
  scenes: timeline as Scene[],
  title: "Design Patterns 4: Behavioral, phân chia trách nhiệm (2)",
  subtitle:
    "Chain of Responsibility, Iterator, Mediator, Memento, Visitor, Interpreter. Sáu pattern còn lại của nhóm Behavioral: ít gặp hơn nhưng hay có trong JDK và Spring.",
  openingQuiz: {
    question: "Servlet Filter chain và Spring Security filter chain là ví dụ của pattern nào?",
    options: ["Chain of Responsibility", "Singleton", "Prototype", "Flyweight"],
    answer: 0,
    explain: "Yêu cầu đi qua một chuỗi filter. Mỗi filter tự quyết định xử lý và dừng, hoặc cho qua filter kế tiếp.",
  },
  roadmap: [
    "Chặng 1: Chain of Responsibility và Iterator. Chuỗi xử lý, và duyệt mà không lộ cấu trúc.",
    "Chặng 2: Mediator và Memento. Một người điều phối, và lưu rồi khôi phục trạng thái.",
    "Chặng 3: Visitor, Interpreter và bảng nhớ chọn pattern.",
  ],
  sections: [
    {
      id: "chain",
      scene: "chain",
      title: "Chain of Responsibility: chuyền yêu cầu qua chuỗi xử lý",
      intro: [
        "**Chain of Responsibility là cách chuyền yêu cầu qua một chuỗi handler (bước xử lý), để mỗi bước tự quyết định chặn hay chuyển tiếp.**",
        "### Ví dụ: kiểm tra đơn hàng",
        "Đơn hàng cần qua ba cửa: có khách không, có vượt giới hạn gọi không, giỏ hàng có rỗng không. Nếu gom vào một hàm `if` dài, mỗi lần thêm cửa kiểm tra lại phải mở hàm và chen vào đúng chỗ.",
        "```java\nimport java.util.List;\n\nclass OrderChecks {\n    record Order(String customerId, int callsThisMinute, List<String> items) {}\n\n    static String handle(Order order) {\n        if (order.customerId() == null || order.customerId().isBlank())\n            return \"401 no customer\";\n        if (order.callsThisMinute() > 100) return \"429 too many requests\";\n        if (order.items() == null || order.items().isEmpty()) return \"400 empty order\";\n        return \"200 accepted\";\n    }\n}",
        "### Tách thành chuỗi handler",
        "```java\nimport java.util.List;\nimport java.util.Optional;\n\nclass OrderChecks {\n    record Order(String customerId, int callsThisMinute, List<String> items) {}\n    interface Handler { Optional<String> handle(Order order); }\n\n    static String handle(Order order) {\n        Handler auth = o -> o.customerId() == null || o.customerId().isBlank()\n            ? Optional.of(\"401 no customer\") : Optional.empty();\n        Handler rateLimit = o -> o.callsThisMinute() > 100\n            ? Optional.of(\"429 too many requests\") : Optional.empty();\n        Handler validate = o -> o.items() == null || o.items().isEmpty()\n            ? Optional.of(\"400 empty order\") : Optional.empty();\n\n        for (Handler handler : List.of(auth, rateLimit, validate)) {\n            Optional<String> result = handler.handle(order);\n            if (result.isPresent()) return result.get();\n        }\n        return \"200 accepted\";\n    }\n}",
        "- `Optional<String>` biểu diễn kết quả có thể vắng mặt: có chuỗi kết quả thì dừng, `Optional.empty()` thì cho qua bước kế tiếp.",
        "- Thứ tự trong danh sách chính là thứ tự kiểm tra: khách, hạn mức, rồi giỏ hàng.",
        "Giống đơn hàng đi qua quầy kiểm vé, quầy kiểm hạn mức, rồi quầy kiểm món: quầy nào từ chối thì đơn không đi tiếp.",
        "### Liên hệ Servlet và Spring Security",
        "Servlet `FilterChain` và Spring Security trong Spring Boot 3.x dùng ý tưởng này. **Filter** (bộ lọc yêu cầu) còn có thể chạy code trước và sau khi gọi bước kế tiếp.",
        "### Bẫy hay gặp",
        "- **Tạo response không tự động dừng chain.** Filter phải quyết định có gọi bước kế tiếp hay không.",
        "- **Không tin `customerId` và số lượt gọi từ body.** Trong mô phỏng này, server cung cấp hai giá trị sau khi xác thực và đọc bộ đếm.",
        "- **Kiểm tra ID không thay thế xác thực hay phân quyền.** Có ID không có nghĩa token hợp lệ hoặc người gọi được phép truy cập đơn.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Chain of Responsibility tách việc xử lý yêu cầu thành một chuỗi handler. Mỗi handler tự quyết định xử lý rồi dừng, hoặc chuyển tiếp cho bước sau. Cách này giúp thêm bước mà không phải chen vào một hàm kiểm tra dài. Servlet FilterChain và Spring Security là ví dụ, nhưng tạo response không tự động làm chain dừng.",
      ],
      board: {
        title: "Chain of Responsibility: dừng hoặc cho qua",
        highlight: "dừng hoặc cho qua",
        chips: ["Mỗi handler tự quyết", "Giống filter chain"],
        cards: [
          {
            title: "Yêu cầu đi qua chuỗi",
            diagram: {
              kind: "flow", neutral: true,
              steps: ["auth", "rateLimit", "validate"],
              ok: ["Qua cả ba", "200 handled"],
              bad: ["Một handler dừng", "401, 429 hoặc 400"],
            },
            notes: ["Handler trả kết quả thì chuỗi dừng, `validate` không được gọi nữa. Trả rỗng thì cho qua."],
            code: `String runChain(List<Handler> chain, Order order) {
  for (Handler h : chain) {
    var out = h.handle(order);
    if (out.isPresent()) return out.get();
  }
  return "200 accepted";
}`,
            takeaway: "Mỗi bước là một handler độc lập",
          },
          {
            title: "Dựng chuỗi theo config",
            diagram: {
              kind: "hub",
              inputs: [{ label: "auth", mark: "plus" }, { label: "rateLimit", mark: "plus" }, { label: "validate", mark: "plus" }],
              center: "List<Handler>",
              rulesTitle: "Thêm bớt dễ",
              rules: ["Thêm bước: thêm một handler", "Bật tắt theo profile", "Không handler nào phải sửa"],
            },
            takeaway: "Thứ tự trong danh sách quyết định kết quả",
          },
        ],
        conclusion: "**Kết luận:** xác thực trước, giới hạn tốc độ sau, kiểm tra dữ liệu cuối. Đảo thứ tự thì kết quả đổi.",
      },
      predict: {
        question: "Chain `[auth, rateLimit, validate]`, giới hạn 100 lần mỗi phút. Một request có token, body hợp lệ, nhưng người gửi đã gọi 500 lần trong phút này. Kết quả?",
        options: ["`200 handled`", "`401 no token`", "`429 too many requests`", "`400 empty body`"],
        answer: 2,
        explain: "`auth` thấy có token nên cho qua. `rateLimit` thấy vượt giới hạn nên trả 429 và **dừng**: `validate` không bao giờ được gọi.",
      },
      widgetTitle: "Kiểm tra một yêu cầu HTTP",
      compare: [
        way(
          "Một hàm if dài",
          `record Order(String customerId, int callsThisMinute, List<String> items) {}
String handle(Order o) {
  if (o.customerId() == null || o.customerId().isBlank()) return "401 no customer";
  if (o.callsThisMinute() > 100) return "429 too many requests";
  if (o.items() == null || o.items().isEmpty()) return "400 empty order";
  return "200 accepted";
}`,
          [
            ask("Thêm bước kiểm tra IP", bad("Mở hàm lớn ra và chen vào đúng thứ tự.")),
            ask("Bật tắt một bước theo môi trường", bad("Thêm cờ `if` vào hàm.")),
          ],
          "Mọi bước dồn trong một hàm, khó thêm, bớt hay đổi thứ tự.",
        ),
        way(
          "Chain of Responsibility",
          `record Order(String customerId, int callsThisMinute, List<String> items) {}
interface Handler { Optional<String> handle(Order o); }
String handle(Order o) {
  Handler auth = x -> x.customerId() == null || x.customerId().isBlank()
      ? Optional.of("401 no customer") : Optional.empty();
  Handler rateLimit = x -> x.callsThisMinute() > 100
      ? Optional.of("429 too many requests") : Optional.empty();
  Handler validate = x -> x.items() == null || x.items().isEmpty()
      ? Optional.of("400 empty order") : Optional.empty();
  List<Handler> chain = List.of(auth, rateLimit, validate);
  for (Handler h : chain) {
    var out = h.handle(o);
    if (out.isPresent()) return out.get();
  }
  return "200 accepted";
}`,
          [
            ask("Chạy bốn đơn mẫu", ok("Đã chạy trên JDK 21: đơn hợp lệ ra `200 accepted`, thiếu khách ra `401 no customer`, giỏ rỗng ra `400 empty order`, đơn có số lượt 500 vượt giới hạn ra `429 too many requests`.")),
            ask("Thêm cửa kiểm tra IP", ok("Thêm một handler vào danh sách.")),
            ask("Bật tắt một cửa theo môi trường", ok("Dựng danh sách theo config hoặc profile. Không bỏ cửa xác thực hay phân quyền khỏi đường nhận request thật.")),
          ],
          "Mỗi bước là một handler độc lập, thêm bớt hay đổi thứ tự rất dễ.",
        ),
      ],
      after: [
        "Spring Boot 3.x dùng `jakarta.servlet.Filter`, không phải package `javax.servlet` của thế hệ cũ. Mẫu trên chỉ kiểm tra số lượt đã có; rate limiter thật phải cập nhật bộ đếm nguyên tử và chia sẻ hạn mức khi chạy nhiều máy.",
        "Chi phí: thứ tự và lỗi nằm rải qua nhiều handler, khó lần vết hơn một hàm nhỏ. Chain vẫn có thể truyền context giữa các bước, như principal đã xác thực. Nếu chỉ có ba kiểm tra cố định thì một hàm `if` rõ ràng là đủ; không cần tách class chỉ để có pattern.",
      ],
      trap: {
        title: "Thứ tự handler quyết định kết quả",
        text: "Xác thực trước, rồi giới hạn tốc độ, rồi mới kiểm tra dữ liệu. Đảo thứ tự có thể tốn tài nguyên cho yêu cầu đáng lẽ bị chặn sớm, hoặc để lộ thông tin cho người chưa xác thực.",
      },
      quiz: {
        question: "Trong Chain of Responsibility, một handler có thể làm gì với yêu cầu?",
        options: [
          "Xử lý rồi dừng, hoặc cho qua handler kế tiếp",
          "Chỉ được xử lý, không được cho qua",
          "Luôn phải gọi mọi handler",
          "Chỉ được log",
        ],
        answer: 0,
        explain: "Mỗi handler tự quyết dừng hay cho qua. Đó là điểm khác với chuỗi gọi bắt buộc.",
      },
    },
    {
      id: "iterator",
      scene: "iterator",
      title: "Iterator: duyệt mà không lộ cấu trúc bên trong",
      intro: [
        "**Iterator là cách duyệt từng phần tử mà không cần biết cấu trúc bên trong là mảng, danh sách liên kết hay cây.**",
        "### Ví dụ: duyệt chỉ số lô từ một đến bốn",
        "Một job (tác vụ) xuất đơn cần duyệt các chỉ số lô từ một đến bốn. Nếu nơi nào cũng tự giữ cận vòng lặp, quy tắc kết thúc dễ lệch nhau.",
        "```java\nclass ExportJob {\n    int sumBatchNumbers() {\n        int sum = 0;\n        for (int batch = 1; batch < 5; batch++) sum += batch;\n        return sum;\n    }\n}",
        "### Đưa quy tắc duyệt vào Iterable",
        "```java\nimport java.util.Iterator;\nimport java.util.NoSuchElementException;\n\nrecord Range(int from, int to) implements Iterable<Integer> {\n    public Iterator<Integer> iterator() {\n        return new Iterator<>() {\n            private int current = from;\n            public boolean hasNext() { return current < to; }\n            public Integer next() {\n                if (!hasNext()) throw new NoSuchElementException();\n                return current++;\n            }\n        };\n    }\n}\n\nclass ExportJob {\n    int sumBatchNumbers() {\n        int sum = 0;\n        for (int batch : new Range(1, 5)) sum += batch;\n        return sum;\n    }\n}",
        "- `Iterable` (đối tượng có thể duyệt) cung cấp `iterator()`. Iterator giữ vị trí hiện tại, trả lời còn phần tử không qua `hasNext()`, rồi lấy phần tử qua `next()`.",
        "- `Range` giữ quy tắc kết thúc ở một nơi. Nơi dùng không cần tự viết lại cận vòng lặp.",
        "Giống người phát số thứ tự: nơi nhận chỉ hỏi còn số không và lấy số tiếp, không cần biết số được cất trong hộp nào.",
        "### Hai cách Java thực hiện for-each",
        "| Dữ liệu | Cách duyệt |\n|---|---|\n| Object implement `Iterable` | Gọi `iterator()`, rồi dùng `hasNext()` và `next()` |\n| Mảng | Duyệt trực tiếp, không cần `Iterator` |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Iterator cho phép duyệt phần tử mà không để nơi dùng phụ thuộc vào cấu trúc lưu trữ. Nơi dùng hỏi còn phần tử qua hasNext() rồi lấy phần tử qua next(). Với Iterable, for-each gọi iterator() để thực hiện việc đó. Với mảng, for-each không cần Iterator.",
      ],
      widgetTitle: "Duyệt một khoảng số",
      compare: [
        way(
          "Tự viết vòng duyệt",
          `int sum = 0;
for (int i = 1; i < 5; i++) sum += i;
System.out.println("sum 1..4 = " + sum);`,
          [
            ask("Đổi cấu trúc dữ liệu (mảng sang cây)", bad("Sửa mọi vòng duyệt ở nơi dùng.")),
            ask("Dùng for-each", bad("Không dùng được vì class không là `Iterable`.")),
          ],
          "Cách duyệt gắn chặt với cấu trúc dữ liệu.",
        ),
        way(
          "Iterator",
          `class Range implements Iterable<Integer> {
  private final int from, to;
  Range(int from, int to) { this.from = from; this.to = to; }
  public Iterator<Integer> iterator() {
    return new Iterator<>() {
      int cur = from;
      public boolean hasNext() { return cur < to; }
      public Integer next() {
        if (!hasNext()) throw new NoSuchElementException();
        return cur++;
      }
    };
  }
}
int sum = 0;
for (int i : new Range(1, 5)) sum += i;
System.out.println("sum 1..4 = " + sum);`,
          [
            ask("Đổi cấu trúc dữ liệu", ok("Chỉ viết lại `iterator()`, nơi dùng không đổi.")),
            ask("Dùng for-each", ok("Dùng được. Đã chạy: `sum 1..4 = 10`.")),
            ask("Gọi `next()` khi đã hết phần tử", ok("Theo hợp đồng của `Iterator`, `next()` phải ném `NoSuchElementException`. Đã chạy với `Range(1, 2)`: lần đầu trả `1`, lần hai ném `NoSuchElementException`. `for-each` không bao giờ gọi `next()` khi `hasNext()` là false nên không lộ lỗi này; nếu `next()` chỉ `return cur++` thì lần hai sẽ trả `2`, ngoài phạm vi.")),
          ],
          "Nơi dùng chỉ biết `Iterable`, không biết cấu trúc bên trong.",
        ),
      ],
      after: [
        "`List`, `Set`, `Map.entrySet()` đều trả về `Iterator`. Muốn xoá phần tử khi duyệt thì dùng `iterator.remove()`: đã chạy, xoá `2` khỏi `[1, 2, 3, 4]` ra `[1, 3, 4]`.",
        "Chi phí: iterator có trạng thái và có thể cấp phát object; `Range<Integer>` còn boxing số nguyên. Với một vòng lặp cận cố định, dùng `for` là đủ. Iterator trên dữ liệu DB không tự bảo đảm phân trang hay đóng connection.",
        "Nhưng `remove()` là **optional operation**: không phải `Iterator` nào cũng hỗ trợ. `List.of(1, 2, 3)` là immutable, `iterator().remove()` ném `UnsupportedOperationException`. `CopyOnWriteArrayList` cũng vậy. Đọc hợp đồng collection trước khi xoá. Với `ArrayList`, gọi `next()` rồi `remove()` là hợp lệ; không gọi hai lần `remove()` cho cùng phần tử.",
      ],
      trap: {
        title: "Xoá trong for-each (fail-fast)",
        text: "Với `ArrayList`, gọi `list.remove()` giữa lúc `for-each` có thể ném `ConcurrentModificationException`; đây không phải bảo đảm cho mọi `List`. Đã chạy: xoá `2` trong `[1, 2, 3, 4]` bị lỗi. Riêng xoá phần tử **gần cuối** (xoá `2` trong `[1, 2, 3]`) lại không báo lỗi. Lý do: việc kiểm tra list bị sửa nằm trong `next()`, còn sau khi xoá thì size còn 2, bằng đúng vị trí con trỏ, nên `hasNext()` trả `false` và vòng lặp dừng trước khi kịp gọi `next()`. Vì vậy lỗi lúc có lúc không (xem bài Collections).",
      },
      quiz: {
        question: "Đang duyệt một `ArrayList` bằng iterator, vừa gọi `next()`. Cách xoá phần tử vừa nhận?",
        options: [
          "`list.remove()` bên trong for-each",
          "`iterator.remove()`",
          "Dùng thêm một thread khác",
          "Không thể xoá",
        ],
        answer: 1,
        explain: "Với `ArrayList`, `Iterator.remove()` xoá phần tử vừa nhận và cập nhật trạng thái iterator. Đây là thao tác tuỳ chọn, không phải cam kết cho mọi `List`: `List.of()` và `CopyOnWriteArrayList` không hỗ trợ.",
      },
    },
    {
      id: "mediator",
      scene: "mediator",
      title: "Mediator: một người điều phối thay vì nói chuyện chéo",
      intro: [
        "**Mediator là object điều phối giao tiếp giữa các thành phần, để chúng không phải tự gọi chéo và giữ từng mảnh của quy trình.**",
        "### Ví dụ: xử lý đơn sau thanh toán",
        "Backend cần giữ hàng, tạo vận đơn, rồi gửi thư. Nếu kho tự gọi vận chuyển và vận chuyển tự gọi thư, quy trình bị rải qua ba nơi.",
        "```java\nimport java.util.function.Consumer;\n\nrecord Shipping(Consumer<String> createShipment, Consumer<String> email) {\n    void ship(String orderId) {\n        createShipment.accept(orderId);\n        email.accept(orderId);\n    }\n}\n\nrecord Inventory(Consumer<String> reserve, Shipping shipping) {\n    void fulfill(String orderId) {\n        reserve.accept(orderId);\n        shipping.ship(orderId);\n    }\n}",
        "### Đưa thứ tự gọi vào mediator",
        "```java\nimport java.util.function.Consumer;\n\nrecord FulfillmentMediator(\n    Consumer<String> inventory,\n    Consumer<String> shipping,\n    Consumer<String> email\n) {\n    void fulfill(String orderId) {\n        inventory.accept(orderId);\n        shipping.accept(orderId);\n        email.accept(orderId);\n    }\n}",
        "- **Adapter** (thành phần nối với chức năng bên ngoài) được truyền vào dưới dạng `Consumer<String>`, nhận ID đơn để thực hiện công việc.",
        "- Mediator giữ thứ tự gọi. Kho không phải biết vận chuyển, vận chuyển không phải biết gửi thư.",
        "Giống điều phối viên bếp: nhận phiếu, báo bếp nấu, gọi người giao, rồi báo khách. Đầu bếp không phải gọi từng người còn lại.",
        "### Giới hạn của ví dụ",
        "- Các adapter được gọi **đồng bộ**: lời gọi trước trả về rồi mới đến lời gọi sau, trong cùng một tiến trình.",
        "- Đây không phải **giao dịch phân tán** (giao dịch trải qua nhiều hệ thống), nên không bảo đảm mọi bước cùng thành công toàn bộ.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Mediator tập trung việc điều phối giao tiếp vào một object. Trong quy trình xử lý đơn, nó gọi giữ hàng, tạo vận đơn rồi gửi thư, thay vì để các thành phần tự gọi chéo. Ví dụ này gọi adapter đồng bộ trong cùng tiến trình. Có mediator không đồng nghĩa có giao dịch phân tán bảo đảm mọi bước cùng thành công.",
      ],
      widgetTitle: "Phòng chat",
      compare: [
        way(
          "Nói chuyện chéo",
          `void fulfill(String orderId) {
  inventory.accept(orderId); // kho tự gọi shipping, shipping tự gọi email
}`,
          [
            ask("Thêm service mới (ví dụ loyalty)", bad("Phải tìm adapter nào đang giữ bước kế tiếp để nối thêm, dễ sót nhánh.")),
            ask("Đổi quy tắc gửi tin", bad("Quy tắc nằm rải rác trong từng service.")),
          ],
          "Bước tiếp theo nằm rải trong các adapter.",
        ),
        way(
          "Mediator",
          `record FulfillmentMediator(
    java.util.function.Consumer<String> inventory,
    java.util.function.Consumer<String> shipping,
    java.util.function.Consumer<String> email) {
  void fulfill(String orderId) {
    inventory.accept(orderId);
    shipping.accept(orderId);
    email.accept(orderId);
  }
}`,
          [
            ask("Thêm service mới (ví dụ loyalty)", ok("Thêm bước vào mediator; kho và vận chuyển không phải biết loyalty.")),
            ask("Đổi quy tắc gửi tin", ok("Sửa trong `FulfillmentMediator`. Đã chạy: `inventory:o1`, `shipping:o1`, `email:o1`, đúng thứ tự.")),
          ],
          "Mediator biết các adapter; adapter không phải biết nhau. Quy tắc nằm một chỗ.",
        ),
      ],
      after: [
        "Mediator điều phối ai làm gì, theo thứ tự nào. Observer báo sự kiện cho bên đăng ký; Kafka và RabbitMQ là hạ tầng truyền tin, không tự định nghĩa quy trình nghiệp vụ. Mediator có thể nhận phản hồi hai chiều, nhưng không bắt buộc mọi lời gọi phải hai chiều.",
        "Chi phí: điều phối tập trung dễ thành God class, tức class ôm quá nhiều trách nhiệm. Ví dụ này truyền lỗi ra caller: nếu tạo vận đơn lỗi thì không gửi thư, nhưng giữ hàng đã xảy ra. Trong production cần quyết định bù trừ, tính lặp an toàn và lưu tiến độ. Chỉ hai lời gọi cố định thì một service method đủ, không cần một tầng mediator mới.",
      ],
      trap: {
        title: "Mediator thành God class",
        text: "Dồn mọi logic vào mediator thì nó phình to. Chỉ để nó **điều phối** việc ai nói với ai.",
      },
      quiz: {
        question: "Mediator giải quyết vấn đề gì?",
        options: [
          "Quá nhiều liên kết trực tiếp giữa các object",
          "Tạo object tốn kém",
          "Thiếu bộ nhớ",
          "Cần đúng một instance",
        ],
        answer: 0,
        explain: "Các object chỉ giao tiếp qua mediator, nên không còn phụ thuộc chéo lẫn nhau.",
      },
    },
    {
      id: "memento",
      scene: "memento",
      title: "Memento: lưu và khôi phục trạng thái",
      intro: [
        "**Memento lưu trạng thái của object vào một object bất biến (không sửa được sau khi tạo), để khôi phục về sau mà không phá đóng gói.**",
        "### Ví dụ: quay lại bản nháp đơn hàng",
        "Khách An có `sku-1`, rồi thêm nhầm `sku-2` và ghi chú `giao gấp`. Nút quay lại phải khôi phục cả món lẫn ghi chú, không chỉ đảo một lệnh.",
        "```java\nclass OrderDraft {\n    String customer = \"An\"; // Bên ngoài đọc và sửa trực tiếp field nội bộ.\n}\n\nclass DraftBackup {\n    void editAndRestore(OrderDraft draft) {\n        String backup = draft.customer;\n        draft.customer = \"Bình\";\n        draft.customer = backup;\n    }\n}",
        "Cách sao lưu trực tiếp field để lộ trạng thái nội bộ; khi thêm món và ghi chú, nơi sao lưu cũng phải biết thêm các field đó.",
        "### Để bản nháp tự tạo và khôi phục snapshot",
        "```java\nimport java.util.ArrayList;\nimport java.util.List;\n\nclass OrderDraft {\n    private String customer = \"An\";\n    private List<String> items = new ArrayList<>(List.of(\"sku-1\"));\n    private String note = \"\";\n\n    record Snapshot(String customer, List<String> items, String note) {\n        Snapshot { items = List.copyOf(items); }\n    }\n\n    Snapshot save() { return new Snapshot(customer, items, note); }\n\n    void restore(Snapshot snapshot) {\n        customer = snapshot.customer();\n        items = new ArrayList<>(snapshot.items());\n        note = snapshot.note();\n    }\n}",
        "- **Snapshot** (bản chụp trạng thái) giữ khách, danh sách món và ghi chú tại lúc gọi `save()`.",
        "- `List.copyOf()` tạo danh sách không cho sửa; các phần tử `String` cũng bất biến. Bản chụp không bị đổi theo danh sách món của bản nháp.",
        "- `restore()` để chính `OrderDraft` khôi phục các field riêng tư. Nơi giữ snapshot không cần trực tiếp đọc hay sửa các field đó.",
        "- **Undo** (hoàn tác) dùng bản chụp để quay lại trạng thái trước; **checkpoint** (điểm lưu) giữ trạng thái để có thể khôi phục sau.",
        "Giống chụp ảnh bàn làm việc trước khi sắp xếp lại: nhìn ảnh để đặt mọi thứ về chỗ cũ.",
        "### Memento và Command",
        "| Pattern | Cách quay lại |\n|---|---|\n| Memento | Khôi phục trạng thái đã chụp |\n| Command ở bài trước | Đảo thao tác đã thực hiện |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Memento lưu một bản chụp trạng thái để phục vụ undo hoặc checkpoint. Chính object tạo và khôi phục bản chụp nên không cần để bên ngoài sửa trực tiếp field nội bộ. Bản chụp nên bất biến để giữ đúng trạng thái đã lưu. Memento khôi phục trạng thái, còn Command ở bài trước đảo thao tác.",
      ],
      widgetTitle: "Hộp soạn thảo có checkpoint",
      compare: [
        way(
          "Lộ field ra ngoài để sao lưu",
          `String backup = draft.customer;      // lộ field nội bộ
draft.customer = backup;             // ai cũng sửa được trạng thái`,
          [
            ask("Thêm field mới vào trạng thái", bad("Mọi nơi tự sao lưu phải sửa theo.")),
            ask("Kiểm soát cái gì được lưu", bad("Không kiểm soát được vì field bị lộ.")),
          ],
          "Bên ngoài biết và đụng vào chi tiết nội bộ.",
        ),
        way(
          "Memento",
          `class OrderDraft {
  private String customer = "An";
  private List<String> items = new ArrayList<>(List.of("sku-1"));
  private String note = "";
  record Snapshot(String customer, List<String> items, String note) {
    Snapshot { items = List.copyOf(items); }
  }
  Snapshot save() { return new Snapshot(customer, items, note); }
  void restore(Snapshot s) {
    customer = s.customer();
    items = new ArrayList<>(s.items());
    note = s.note();
  }
}`,
          [
            ask("Thêm field mới vào trạng thái", ok("Sửa schema `Snapshot`, `save()` và `restore()` trong chính class; bên giữ checkpoint không đọc field.")),
            ask("Khôi phục", ok("Đã chạy: lưu snapshot, thêm `sku-2` và ghi chú `giao gấp`, rồi restore. Kết quả: `items=[sku-1], note=`. Snapshot cũng không cho sửa danh sách món.")),
          ],
          "Chỉ chính object biết cách lưu và khôi phục trạng thái của mình.",
        ),
      ],
      after: [
        "Snapshot ở đây an toàn vì các phần tử là `String` bất biến. `record` chỉ làm field final, không tự sao chép sâu object mutable. Nếu món có số lượng mutable thì phải sao chép từng món. Restore bản nháp không hoàn tiền, không trả kho, không rollback tác động ngoài tiến trình; cần kiểm tra version nếu nhiều request sửa cùng bản nháp.",
        "Chi phí: ví dụ chụp toàn bộ trạng thái; Memento không bắt buộc mọi implementation sao chép toàn bộ. Nếu trạng thái lớn (giỏ hàng 1000 món, form 50 field) và user thao tác liên tục thì bộ nhớ phình nhanh. Chỉ chụp khi cần (bước wizard, nút Lưu nháp), không chụp mỗi keystroke. Nếu vẫn nhiều, lưu delta hoặc giới hạn số snapshot.",
      ],
      trap: {
        title: "Lưu quá nhiều tốn bộ nhớ",
        text: "Mỗi snapshot là một bản sao. Chụp sau mỗi phím gõ cho văn bản 1MB sẽ ngốn bộ nhớ. Giới hạn số bản, hoặc chỉ lưu **phần thay đổi** (delta).",
      },
      quiz: {
        question: "Vì sao Memento thường là object bất biến?",
        options: [
          "Để snapshot không bị sửa lén, khôi phục luôn đúng trạng thái đã lưu",
          "Để chạy nhanh hơn",
          "Để dùng được reflection",
          "Vì Java bắt buộc",
        ],
        answer: 0,
        explain: "Nếu snapshot đổi được thì không còn là bản chụp đáng tin để quay về.",
      },
    },
    {
      id: "visitor",
      scene: "visitor",
      title: "Visitor: thêm thao tác mới mà không sửa các class",
      intro: [
        "**Visitor tách thao tác khỏi cấu trúc object, để thêm thao tác mới bằng một class visitor thay vì sửa từng class dữ liệu.**",
        "### Ví dụ: thêm cách tính diện tích cho hình đóng gói",
        "Backend báo giá đóng gói nhận mặt đáy tròn `Circle` và chữ nhật `Rect`. Hai loại hình ổn định, nhưng liên tục cần thêm thao tác: tính diện tích vật liệu, xuất JSON, kiểm tra kích thước.",
        "```java\nrecord Circle(double radius) {\n    double area() { return Math.PI * radius * radius; }\n    String toJson() { return \"{\\\"radius\\\":\" + radius + \"}\"; }\n}\n\nrecord Rect(double width, double height) {\n    double area() { return width * height; }\n    String toJson() {\n        return \"{\\\"width\\\":\" + width + \",\\\"height\\\":\" + height + \"}\";\n    }\n}",
        "Mỗi thao tác mới lại phải thêm method vào từng class hình.",
        "### Tách thao tác thành visitor",
        "```java\ninterface Visitor<R> {\n    R visitCircle(Circle circle);\n    R visitRect(Rect rect);\n}\n\ninterface Shape {\n    <R> R accept(Visitor<R> visitor);\n}\n\nrecord Circle(double radius) implements Shape {\n    public <R> R accept(Visitor<R> visitor) {\n        return visitor.visitCircle(this);\n    }\n}\n\nrecord Rect(double width, double height) implements Shape {\n    public <R> R accept(Visitor<R> visitor) {\n        return visitor.visitRect(this);\n    }\n}\n\nclass AreaVisitor implements Visitor<Double> {\n    public Double visitCircle(Circle circle) {\n        return Math.PI * circle.radius() * circle.radius();\n    }\n    public Double visitRect(Rect rect) {\n        return rect.width() * rect.height();\n    }\n}",
        "- Mỗi class hình viết `accept(visitor)` một lần để nhận visitor và gọi đúng method cho loại hình của mình.",
        "- Mỗi thao tác mới là một class visitor mới, có một method cho mỗi loại hình. Ví dụ tính diện tích dùng `AreaVisitor`, xuất JSON dùng `JsonVisitor`.",
        "Giống hai mẫu phiếu cố định đi qua chuyên viên tính phí hoặc chuyên viên xuất hồ sơ. Thêm chuyên viên không cần đổi mẫu phiếu.",
        "### Vì sao gọi đúng cặp hình và thao tác?",
        "**Double dispatch** (chọn method hai lần) dùng kiểu thật của hình và kiểu thật của visitor để tìm đúng phần xử lý.",
        "| Bước | Lời gọi | Java chọn theo gì? |\n|---|---|---|\n| 1 | `shape.accept(v)` | Kiểu thật của `shape`: `Circle` hay `Rect` |\n| 2 | Trong `Circle.accept`: `v.visitCircle(this)` | Kiểu thật của `v`: `AreaVisitor` hay `JsonVisitor` |",
        "- Hai lần chọn đưa tới đúng code cho cặp hình và thao tác, không cần `instanceof`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Visitor tách thao tác khỏi các class dữ liệu. Mỗi class hình chỉ cần viết accept() một lần, còn mỗi thao tác mới có một visitor với method cho từng loại hình. Double dispatch chọn accept() theo kiểu thật của hình, rồi chọn method xử lý theo kiểu thật của visitor. Nhờ vậy, thêm cách tính diện tích hay xuất JSON không cần sửa các class hình.",
      ],
      widgetTitle: "Thêm thao tác cho các hình",
      compare: [
        way(
          "Thêm method vào từng class",
          `record Circle(double r) {
  double area() { return Math.PI * r * r; }
  String toJson() { return "{\\"r\\":" + r + "}"; }
}
record Rect(double w, double h) {
  double area() { return w * h; }
  String toJson() { return "{\\"w\\":" + w + ",\\"h\\":" + h + "}"; }
}`,
          [
            ask("Thêm thao tác mới", bad("Sửa **từng** class hình.")),
          ],
          "Mỗi thao tác mới chạm vào mọi class trong cây.",
        ),
        way(
          "Visitor",
          `interface Visitor<R> { R visitCircle(Circle c); R visitRect(Rect r); }
interface Shape { <R> R accept(Visitor<R> v); }
record Circle(double r) implements Shape {
  public <R> R accept(Visitor<R> v) { return v.visitCircle(this); }   // tự gọi đúng method của mình
}
record Rect(double w, double h) implements Shape {
  public <R> R accept(Visitor<R> v) { return v.visitRect(this); }
}
class AreaVisitor implements Visitor<Double> {
  public Double visitCircle(Circle c) { return Math.PI * c.r() * c.r(); }
  public Double visitRect(Rect r)     { return r.w() * r.h(); }
}`,
          [
            ask("Thêm thao tác mới", ok("Viết thêm một visitor mới, các class hình không đổi. Đã chạy với hình tròn r = 1 và hình chữ nhật 2 × 3: `AreaVisitor` ra tổng diện tích `9.14` (π + 6). Các kích thước mẫu đều dương và hữu hạn; API thật phải kiểm tra điều kiện này trước khi dựng object.")),
            ask("Thêm loại hình mới", bad("Phải thêm `visitTriangle` vào interface và sửa **mọi** visitor đang có.")),
          ],
          "Visitor dễ thêm thao tác, khó thêm loại hình. Kế thừa thông thường thì ngược lại: dễ thêm loại hình (một class con mới), khó thêm thao tác (sửa mọi class).",
        ),
      ],
      after: [
        "Lưu ý: Visitor cổ điển cần `accept()` trong mỗi class hình, nên không áp được cho class thư viện mà bạn không sửa được. Phần Java 21 ngay bên dưới cho cách ngắn hơn.",
        "Gặp: `FileVisitor` của `Files.walkFileTree`, trình biên dịch duyệt cây cú pháp.",
        "Giới hạn: Visitor chỉ hợp khi **cấu trúc ổn định** và thao tác hay thêm. Nếu loại hình mới xuất hiện thường xuyên (thêm loại khuyến mãi mỗi sprint) thì Visitor phản tác dụng: mỗi loại mới buộc sửa mọi visitor. Khi đó dùng polymorphism thông thường nếu thao tác ổn định. `sealed + switch` cũng phải sửa mọi switch khi thêm loại mới, không xoá được chi phí đó.",
      ],
      trap: {
        title: "Visitor khi cấu trúc hay đổi",
        text: "Mỗi loại hình mới buộc sửa mọi visitor. Chỉ dùng khi **cấu trúc ổn định** còn thao tác thì hay thêm.",
      },
      quiz: {
        question: "Visitor tiện nhất trong tình huống nào?",
        options: [
          "Cây class ổn định, và cần thêm nhiều thao tác mới",
          "Hay thêm loại class mới, thao tác thì cố định",
          "Cần đúng một instance",
          "Cần tạo object tốn kém",
        ],
        answer: 0,
        explain: "Thêm thao tác chỉ là thêm một visitor. Ngược lại, thêm loại class mới phải sửa mọi visitor.",
      },
      parts: [
        {
          id: "visitor-sealed",
          scene: "visitor-sealed",
          title: "Java 21: sealed + switch thay cho accept",
          intro: [
            "**`sealed` kết hợp `switch` theo kiểu là cách Java 21 tách thao tác khỏi một nhóm kiểu đã biết, mà không cần `accept()` hay interface visitor.**",
            "### Ví dụ: tính diện tích với Circle và Rect",
            "Visitor cổ điển cần `accept()` trong mỗi class hình và một interface visitor. Với chính hai hình `Circle` và `Rect`, có thể viết ngắn hơn:",
            "```java\nsealed interface Shape permits Circle, Rect {}\nrecord Circle(double radius) implements Shape {}\nrecord Rect(double width, double height) implements Shape {}\n\nclass ShapeOperations {\n    static double area(Shape shape) {\n        return switch (shape) {\n            case Circle circle -> Math.PI * circle.radius() * circle.radius();\n            case Rect rect -> rect.width() * rect.height();\n        };\n    }\n}",
            "- **`sealed`** (kín) giới hạn những kiểu được implement `Shape`. Khai báo `permits Circle, Rect` giúp compiler (bộ biên dịch) biết đủ các loại hình trong ví dụ.",
            "- **Pattern matching** (khớp mẫu) trong `switch` chọn nhánh theo kiểu của object, đồng thời đặt tên biến để dùng trong nhánh.",
            "- Mỗi thao tác mới là một hàm có `switch` riêng. Compiler kiểm tra các nhánh đã xử lý đủ trường hợp, không bỏ sót loại hình.",
            "### So với Visitor cổ điển",
            "| Việc cần làm | Visitor cổ điển | `sealed` và `switch` |\n|---|---|---|\n| Tính diện tích | `AreaVisitor` | `area(Shape s)` |\n| Xuất JSON | `JsonVisitor` | `toJson(Shape s)` |\n| Kiểm tra kích thước | `ValidateVisitor` | `validate(Shape s)` |\n| Code trong class hình | Có `accept()` và interface visitor đi kèm | Không cần `accept()` hay interface visitor |",
          ],
          predict: {
            question: "Dùng `sealed interface Shape` và hàm `area` là một `switch` theo kiểu. Bạn thêm hình `Triangle` vào `permits` nhưng quên thêm nhánh cho nó trong `switch`. Chuyện gì xảy ra?",
            options: [
              "Chạy bình thường, diện tích Triangle tính là 0",
              "Compiler báo lỗi ngay ở `switch` chưa xử lý đủ",
              "Ném exception lúc chạy",
              "Java tự gọi nhánh `default` có sẵn",
            ],
            answer: 1,
            explain: "`sealed` cho compiler biết đủ mọi loại hình, nên `switch` thiếu một loại là lỗi biên dịch. Visitor cổ điển cũng báo lỗi, nhưng chỉ sau khi bạn tự thêm `visitTriangle` vào interface rồi sửa từng visitor.",
          },
          widgetTitle: "Visitor cổ điển và sealed + switch",
          compare: [
            way(
              "Visitor cổ điển",
              `class AreaVisitor implements Visitor<Double> {
  public Double visitCircle(Circle c) { return Math.PI * c.r() * c.r(); }
  public Double visitRect(Rect r)     { return r.w() * r.h(); }
}
double a = shape.accept(new AreaVisitor());   // accept chọn visitCircle hay visitRect`,
              [
                ask("Thêm loại hình mới", bad("Thêm `visitTriangle` vào interface `Visitor` rồi sửa từng visitor, tất cả bằng tay.")),
                ask("Class thư viện không sửa được", bad("Không thêm được `accept()` nên không dùng được.")),
              ],
              "Cần `accept()` trong mỗi class hình.",
            ),
            way(
              "sealed + switch",
              `sealed interface Shape permits Circle, Rect {}
record Circle(double r) implements Shape {}
record Rect(double w, double h) implements Shape {}
static double area(Shape s) {
  return switch (s) {
    case Circle c -> Math.PI * c.r() * c.r();
    case Rect r   -> r.w() * r.h();
  };
}`,
              [
                ask("Thêm thao tác mới", ok("Viết thêm một hàm `switch`, class hình không đổi. Đã chạy với hình tròn r = 1 và hình chữ nhật 2 × 3: ra `9.14`, cùng kết quả với `AreaVisitor`.")),
                ask("Thêm loại hình mới", ok("Compiler **báo lỗi** ngay ở mọi `switch` chưa xử lý, nên không sót.")),
              ],
              "Không cần `accept()`, compiler kiểm tra đủ trường hợp.",
            ),
          ],
          after: [
            "Chỉ seal được hierarchy mình kiểm soát. Không thể tự ý seal class thư viện. Với hierarchy mở, `switch` theo kiểu cần nhánh `default`; compiler không bảo đảm bạn đã xử lý riêng mọi subtype. `null` vẫn gây `NullPointerException` trong ví dụ, nên API phải từ chối null trước đó.",
          ],
        },
      ],
    },
    {
      id: "interpreter",
      scene: "interpreter",
      title: "Interpreter: biểu diễn ngữ pháp thành cây",
      intro: [
        "**Interpreter biểu diễn một ngôn ngữ nhỏ gồm luật hoặc biểu thức thành cây object, để mỗi nút tự tính giá trị của phần mình.**",
        "### Ví dụ: ghép điều kiện khuyến mãi",
        "Backend kiểm tra: có mã và tổng ít nhất 100, hoặc không có mã và tổng ít nhất 200. Tổng dùng số nguyên theo đơn vị nghìn đồng, không dùng số thực tính tiền.",
        "```java\nrecord Ctx(String coupon, int orderTotal) {}\n\nclass Promotion {\n    static boolean eligible(Ctx context) {\n        boolean hasCoupon = context.coupon() != null && !context.coupon().isBlank();\n        return (hasCoupon && context.orderTotal() >= 100)\n            || (!hasCoupon && context.orderTotal() >= 200);\n    }\n}",
        "Hàm trên viết trực tiếp một luật cố định. Để biểu diễn luật bằng các nút ghép được với nhau, chuyển sang cây object:",
        "### Dựng cây điều kiện bằng tay",
        "```java\nrecord Ctx(String coupon, int orderTotal) {}\ninterface Expr { boolean eval(Ctx context); }\n\nrecord HasCoupon() implements Expr {\n    public boolean eval(Ctx context) {\n        return context.coupon() != null && !context.coupon().isBlank();\n    }\n}\nrecord TotalAtLeast(int min) implements Expr {\n    public boolean eval(Ctx context) { return context.orderTotal() >= min; }\n}\nrecord And(Expr left, Expr right) implements Expr {\n    public boolean eval(Ctx context) {\n        return left.eval(context) && right.eval(context);\n    }\n}\nrecord Or(Expr left, Expr right) implements Expr {\n    public boolean eval(Ctx context) {\n        return left.eval(context) || right.eval(context);\n    }\n}\nrecord Not(Expr expression) implements Expr {\n    public boolean eval(Ctx context) { return !expression.eval(context); }\n}\n\nclass Promotion {\n    static final Expr RULE = new Or(\n        new And(new HasCoupon(), new TotalAtLeast(100)),\n        new And(new Not(new HasCoupon()), new TotalAtLeast(200))\n    );\n}",
        "- `HasCoupon` và `TotalAtLeast` là các nút điều kiện. `And`, `Or`, `Not` ghép chúng thành cây và gọi `eval()` của nút con để tính kết quả.",
        "- Đây chỉ là cây điều kiện cho biết có đủ điều kiện khuyến mãi không, không phải bộ tính giá sau giảm.",
        "Giống ghép mảnh giấy điều kiện bằng kẹp VÀ, HOẶC, KHÔNG. Mỗi mảnh trả đúng hoặc sai, cả bảng ghép cho kết quả cuối.",
        "### Parser và Interpreter làm hai việc khác nhau",
        "**Parser** (bộ phân tích cú pháp) đọc chuỗi và dựng cây. Ví dụ trên dựng cây bằng tay để chỉ ra phần cây tự tính giá trị.",
        "| Thành phần | Trách nhiệm |\n|---|---|\n| Parser | Đọc chuỗi như `\"(2+3)*4\"` và dựng thành cây |\n| Interpreter | Các nút trong cây tự tính giá trị, không tự lo việc đọc chuỗi |",
        "### Khi dùng trong thực tế",
        "- Hiếm khi cần tự viết Interpreter; thường dùng thư viện có sẵn.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Interpreter biểu diễn một ngôn ngữ nhỏ thành cây object, mỗi nút biết tự tính giá trị. Ví dụ khuyến mãi ghép các điều kiện bằng And, Or và Not để xét có đủ điều kiện hay không, chứ không tính giá sau giảm. Parser mới là phần đọc chuỗi và dựng cây; ví dụ này dựng cây bằng tay. Trong thực tế thường dùng thư viện có sẵn thay vì tự viết.",
      ],
      widgetTitle: "Đánh giá luật khuyến mãi",
      compare: [
        way(
          "Một luật cố định bằng if",
          `boolean eligible(Ctx c) {
  boolean hasCoupon = c.coupon() != null && !c.coupon().isBlank();
  return (hasCoupon && c.orderTotal() >= 100)
      || (!hasCoupon && c.orderTotal() >= 200);
}`,
          [
            ask("Thêm loại luật mới (ví dụ khách VIP)", bad("Sửa hàm điều kiện. Với một luật cố định thì đây là cách ngắn, rõ.")),
            ask("Tái sử dụng luật", bad("Có thể gọi lại hàm; nhưng chưa ghép được các nút luật theo cấu hình.")),
          ],
          "Một luật cố định không cần dựng cả cây object.",
        ),
        way(
          "Interpreter",
          `interface Expr { boolean eval(Ctx ctx); }
record Ctx(String coupon, int orderTotal) {}
record HasCoupon() implements Expr { public boolean eval(Ctx c) { return c.coupon() != null && !c.coupon().isBlank(); } }
record TotalAtLeast(int min) implements Expr { public boolean eval(Ctx c) { return c.orderTotal() >= min; } }
record And(Expr l, Expr r) implements Expr { public boolean eval(Ctx c) { return l.eval(c) && r.eval(c); } }
record Or(Expr l, Expr r) implements Expr { public boolean eval(Ctx c) { return l.eval(c) || r.eval(c); } }
record Not(Expr e) implements Expr { public boolean eval(Ctx c) { return !e.eval(c); } }
Expr rule = new Or(new And(new HasCoupon(), new TotalAtLeast(100)),
                   new And(new Not(new HasCoupon()), new TotalAtLeast(200)));`,
          [
            ask("Thêm loại luật mới (ví dụ khách VIP)", ok("Thêm `record IsVip`, các nút khác không đổi.")),
            ask("Tính luật", ok("Đã chạy: `rule(coupon,150)=true`, `rule(null,150)=false`, `rule(null,250)=true`, `rule(coupon,50)=false`. Cây dựng một lần, đánh giá nhiều lần.")),
          ],
          "Mỗi quy tắc ngữ pháp là một class, thêm quy tắc không đụng nút cũ.",
        ),
      ],
      after: [
        "Gặp: `Pattern` (regex), Spring Expression Language (SpEL) trong `@Value(\"#{1 + 2}\")` và `@PreAuthorize(\"hasRole('ADMIN')\")`.",
        "Chi phí: cây tạo thêm object và các lần gọi; ngữ pháp lớn cần parser như ANTLR hoặc engine phù hợp. Với một luật cố định, giữ hàm boolean. Nếu nhận luật ngoài hệ thống, giới hạn độ sâu, kích thước và tập phép toán. Không đánh giá SpEL toàn quyền do người dùng gửi; có thể mở đường gọi method hay truy cập dữ liệu ngoài ý muốn.",
      ],
      takeaway: {
        lines: [
          "**Parser** dựng chuỗi thành cây. **Interpreter** chỉ là phần cây tự tính giá trị: dựng một lần, tính nhiều lần.",
        ],
      },
      trap: {
        title: "Ngữ pháp lớn dần",
        text: "Mỗi quy tắc là một class, nên ngữ pháp lớn thì rất nhiều class. Khi đó hãy dùng thư viện hay bộ sinh parser (ANTLR, SpEL) thay vì tự viết.",
      },
      quiz: {
        question: "Spring Expression Language (SpEL) gần với pattern nào nhất?",
        options: ["Interpreter", "Singleton", "Flyweight", "Prototype"],
        answer: 0,
        explain: "SpEL phân tích biểu thức thành cây rồi tính, đúng ý tưởng của Interpreter.",
      },
    },
    {
      id: "cheatsheet",
      scene: "recap",
      title: "Bảng nhớ và chọn pattern",
      intro: [
        "**Bảng nhớ là nơi ôn lại ý chính của từng pattern để tập trả lời phỏng vấn bằng lời của mình.**",
        "- Bấm từng dòng để xem câu nên nói ra miệng.",
      ],
      widgetTitle: "Bảng nhớ Behavioral (2)",
      cheat: [
        { name: "Chain of Responsibility", one: "Chuyền yêu cầu qua chuỗi handler.", say: "Mỗi handler tự quyết xử lý và dừng, hay cho qua. Filter chain của Servlet và Spring Security là ví dụ, và thứ tự handler quyết định kết quả. Đặt thứ tự rõ ràng và định nghĩa context giữa các bước." },
        { name: "Iterator", one: "Duyệt không lộ cấu trúc.", say: "Em implement Iterable để dùng được for-each. Với ArrayList, dùng iterator.remove() sau next() khi xoá lúc duyệt. remove() là optional: List.of và CopyOnWriteArrayList không hỗ trợ. Fail-fast chỉ giúp phát hiện lỗi, không bảo đảm luôn ném exception." },
        { name: "Mediator", one: "Một người điều phối.", say: "Thay vì các object nói chuyện chéo, chúng chỉ nói với mediator. Em giữ mediator chỉ điều phối để nó không thành God class." },
        { name: "Memento", one: "Lưu và khôi phục trạng thái.", say: "Snapshot là object bất biến do chính object tạo, nên khôi phục không phá đóng gói. Em giới hạn số snapshot hoặc lưu delta để đỡ tốn bộ nhớ." },
        { name: "Visitor", one: "Thêm thao tác, không sửa class.", say: "Visitor dễ thêm thao tác nhưng khó thêm loại class. Với Java 21, sealed interface kết hợp switch cho compiler kiểm tra đủ trường hợp." },
        { name: "Interpreter", one: "Ngữ pháp thành cây.", say: "Mỗi quy tắc là một class tự tính giá trị. Em ít khi tự viết, thường dùng SpEL hay regex. Ngữ pháp lớn thì dùng parser generator." },
      ],
      quiz: {
        question: "Chọn câu ĐÚNG về Observer và Mediator.",
        options: [
          "Observer báo sự kiện cho bên đăng ký. Mediator tập trung logic điều phối",
          "Hai pattern hoàn toàn giống nhau",
          "Mediator luôn nhanh hơn Observer",
          "Observer chỉ dùng cho I/O",
        ],
        answer: 0,
        explain: "Observer báo sự kiện cho bên đăng ký. Mediator quyết định các thành phần phối hợp thế nào; không bắt buộc giao tiếp hai chiều.",
      },
    },
    {
      id: "chon-pattern",
      title: "Bài tập: tình huống này dùng pattern nào?",
      intro: [
        "**Bài tập chọn pattern giúp bạn nhận ra cách phân chia trách nhiệm phù hợp với từng tình huống.**",
        "- Mỗi dòng là một tình huống.",
        "- Chọn pattern phù hợp, rồi xem lý do của lựa chọn đó.",
      ],
      widgetTitle: "Chọn pattern Behavioral (2)",
      drill: {
        choices: ["Chain of Responsibility", "Iterator", "Mediator", "Memento", "Visitor", "Interpreter"],
        summary: "Dấu hiệu: chuỗi xử lý, duyệt, điều phối, lưu trạng thái, thêm thao tác, hay ngữ pháp.",
        items: [
          { q: "Đơn hàng phải qua xác thực, giới hạn tốc độ, rồi kiểm tra dữ liệu, mỗi bước có thể chặn lại.", a: "Chain of Responsibility", why: "Chuỗi handler, mỗi handler dừng hoặc cho qua." },
          { q: "Muốn dùng `for-each` trên một cấu trúc dữ liệu tự viết.", a: "Iterator", why: "Implement `Iterable` để duyệt không lộ cấu trúc." },
          { q: "Nhiều service xử lý đơn hàng, thêm service mới mà không phải sửa các service cũ.", a: "Mediator", why: "Mọi tin nhắn đi qua một mediator trung gian." },
          { q: "Form tạo đơn hàng nhiều bước cần checkpoint để quay về trạng thái trước đó.", a: "Memento", why: "Chụp trạng thái vào object bất biến rồi khôi phục." },
          { q: "Cây hình ổn định, nhưng thường xuyên cần thêm thao tác mới như xuất JSON, tính diện tích.", a: "Visitor", why: "Mỗi thao tác mới là một visitor, không sửa các class hình." },
          { q: "Đánh giá luật khuyến mãi \"giảm 10% nếu đơn trên 500k và có mã SALE\" bằng cây object.", a: "Interpreter", why: "Mỗi nút của ngữ pháp tự tính giá trị." },
        ],
      },
    },
  ],
  cards: [
    { q: "Filter chain của Servlet là pattern nào?", a: "Chain of Responsibility. Mỗi filter xử lý và dừng, hoặc gọi filter kế tiếp. Thứ tự filter quyết định kết quả." },
    { q: "Vì sao không nên list.remove() trong for-each trên ArrayList?", a: "Iterator của ArrayList có thể ném ConcurrentModificationException khi danh sách bị sửa ngoài nó, nhưng fail-fast không bảo đảm phát hiện mọi lần. Dùng iterator.remove() sau next(). List.of và CopyOnWriteArrayList không hỗ trợ iterator.remove()." },
    { q: "Mediator khác Observer thế nào?", a: "Observer thông báo qua hợp đồng observer. Mediator tập trung logic ai gọi ai và theo thứ tự nào; không bắt buộc giao tiếp hai chiều." },
    { q: "Memento khác Command ở đâu?", a: "Command đảo thao tác bằng undo. Memento khôi phục nguyên trạng thái đã chụp. Hai pattern hay dùng cùng nhau cho undo." },
    { q: "Khi nào Visitor hợp lý?", a: "Cấu trúc class ổn định, thao tác hay thêm. Thêm loại class mới thì phải sửa mọi visitor. Java 21: sealed + switch cho compiler kiểm tra đủ trường hợp." },
    { q: "SpEL gần pattern nào?", a: "Interpreter: biểu thức được phân tích thành cây rồi tính. Ngữ pháp lớn thì dùng thư viện thay vì tự viết." },
  ],
  modelAnswer:
    "Chain of Responsibility chuyền yêu cầu qua chuỗi handler, mỗi handler dừng hoặc cho qua, như filter chain của Servlet. Iterator cho duyệt mà không lộ cấu trúc, với ArrayList em dùng iterator.remove() sau next() khi xoá lúc duyệt, không áp dụng cho mọi List. Mediator đưa giao tiếp chéo vào một điểm trung gian, em giữ nó chỉ điều phối. Memento lưu trạng thái vào object bất biến để khôi phục, hay đi cùng Command cho undo. Visitor dễ thêm thao tác nhưng khó thêm loại class, và Java 21 có sealed kết hợp switch để compiler kiểm tra đủ trường hợp. Interpreter biểu diễn ngữ pháp thành cây như SpEL, ngữ pháp lớn thì dùng thư viện.",
};
