import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";
import timeline from "../timelines/patterns-creational.json";

// Java snippets verified on JDK 21; scratch harnesses and outputs recorded in creational-evidence.md.
export const patternsCreational: Lesson = {
  slug: "patterns-creational",
  crumb: "Creational Patterns",
  // singleton.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 27_singleton_hotel), not part of the HyperFrames render: re-copy it after a publish.
  // factory-method.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 28_factory_notify), not part of the HyperFrames render: re-copy it after a publish.
  // abstract-factory.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 29_abstract_uniform), not part of the HyperFrames render: re-copy it after a publish.
  // builder.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 30_builder_slip), not part of the HyperFrames render: re-copy it after a publish.
  // prototype.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 31_prototype_news), not part of the HyperFrames render: re-copy it after a publish.
  // recap.mp4 is the 3D-world clip rendered outside the repo (~/lesson-3d-kit, video 32_recap_creational), not part of the HyperFrames render: re-copy it after a publish.
  videoDir: "/videos/patterns-creational",
  videoVersion: "4a12ad23",
  scenes: timeline as Scene[],
  title: "Design Patterns 1: Creational, tạo object",
  subtitle:
    "Singleton, Factory Method, Abstract Factory, Builder, Prototype. Mỗi pattern có code chạy thật trên JDK 21, so sánh khi không dùng và khi dùng pattern, và bẫy hay bị hỏi.",
  openingQuiz: {
    question: "Design pattern là gì?",
    options: [
      "Một thư viện bắt buộc phải thêm vào dự án",
      "Giải pháp đã được kiểm chứng cho một vấn đề thiết kế hay gặp, kèm tên gọi chung để trao đổi",
      "Cú pháp riêng của Java",
      "Công cụ tự sinh code",
    ],
    answer: 1,
    explain: "Pattern không phải code có sẵn mà là một khuôn giải pháp. Giá trị lớn nhất là ngôn ngữ chung: nói \"Factory\" hay \"Observer\" là cả nhóm hiểu ngay.",
  },
  roadmap: [
    "Chặng 1: Singleton và Factory Method. Một instance duy nhất, và để class con quyết định tạo gì.",
    "Chặng 2: Abstract Factory và Builder. Tạo cả họ object khớp nhau, và dựng object nhiều tham số.",
    "Chặng 3: Prototype và bảng nhớ chọn pattern.",
  ],
  sections: [
    {
      id: "singleton",
      scene: "singleton",
      title: "Singleton: một instance duy nhất",
      intro: [
        "Bối cảnh xuyên suốt bài: backend bán hàng Spring Boot. `OrderService` cần một connection pool tới MySQL. Nếu mỗi request lại `new HikariDataSource()` một lần thì pool mới mỗi lần, connection không được tái dùng, và database sập vì quá nhiều kết nối mở cùng lúc.",
        "Ví dụ đời thường: cả toà nhà chỉ có một bếp chung. Đầu bếp nào cũng nấu ở đó, không ai tự xây một bếp riêng trong phòng mình.",
        "**Singleton**: cả ứng dụng chỉ có **một** instance của class, và có điểm truy cập chung. Dùng cho thứ dùng chung như cấu hình, connection pool, cache.",
        "Cách viết lazy ngây thơ (`if (inst == null) inst = new ...`) **không an toàn khi nhiều thread**. Thử cả hai cách viết.",
      ],
      predict: {
        question: "8 thread cùng gọi `LazyBad.get()` lần đầu (bản lazy, không đồng bộ). Constructor bị gọi mấy lần?",
        options: ["Luôn đúng 1 lần", "Có thể nhiều hơn 1 lần", "Không lần nào", "Luôn đúng 8 lần"],
        answer: 1,
        explain: "Nhiều thread có thể cùng thấy `inst == null` trước khi ai kịp gán, nên mỗi thread đó tự gọi `new`. Số lần cụ thể tuỳ lịch chạy của thread.",
      },
      widgetTitle: "Singleton an toàn thread",
      compare: [
        way(
          "Lazy, không đồng bộ",
          `class LazyBad {
  private static LazyBad inst;
  private LazyBad() {}
  static LazyBad get() {
    if (inst == null) inst = new LazyBad();   // hai thread cùng thấy null
    return inst;
  }
}`,
          [
            ask("8 thread gọi get() cùng lúc", bad("Đã chạy: constructor bị gọi **nhiều hơn 1 lần**, tức là tạo ra nhiều instance.")),
            ask("Dùng reflection", bad("`setAccessible(true)` rồi `newInstance()` vẫn tạo thêm một instance dù constructor là `private`. Đã chạy: instance mới khác instance gốc.")),
          ],
          "Singleton phải bảo đảm đúng một instance dù nhiều thread hay reflection. Cách viết lazy đơn giản không bảo đảm điều đó.",
        ),
        way(
          "Holder idiom hoặc enum",
          `class Holder {
  private Holder() {}
  private static class H { static final Holder I = new Holder(); }   // JVM khởi tạo H khi cần, an toàn thread
  static Holder get() { return H.I; }
}
enum Config { INSTANCE; int port = 8080; }   // ngắn nhất, chống cả reflection`,
          [
            ask("8 thread gọi get() cùng lúc", ok("Đã chạy: constructor chỉ được gọi **1 lần**. JVM bảo đảm khởi tạo class là an toàn thread.")),
            ask("Dùng reflection", ok("Với enum: `IllegalArgumentException: Cannot reflectively create enum objects`. Holder thì **không** chặn được: đã chạy `setAccessible(true)` rồi `newInstance()` trên `Holder`, instance mới khác `Holder.get()`.")),
            ask("Serialize rồi deserialize", ok("Deserialize (đọc object từ byte) tạo ra một object mới mà không gọi constructor. Đã chạy: Holder `implements Serializable` sau một lượt ghi rồi đọc thì ra instance **khác**; enum thì ra **đúng** `INSTANCE` cũ.")),
          ],
          "Holder idiom và enum cho đúng một instance mà không cần `synchronized`. Chỉ enum chặn được thêm cả reflection và serialization.",
        ),
      ],
      after: [
        "Trong Spring, bean mặc định đã là singleton do **container** quản lý, nên hiếm khi cần tự viết. Singleton viết tay là trạng thái toàn cục nên khó test.",
        "Scope đó tính theo **bean definition trong một container**, không phải theo class: hai `@Bean` cùng kiểu vẫn là hai instance. Cần instance mới mỗi lần container cấp bean thì khai báo `@Scope(\"prototype\")`: Spring tạo một instance mới khi container được yêu cầu cấp bean; không sao chép instance cũ. Inject vào một singleton chỉ diễn ra một lần, muốn lấy mới mỗi lần gọi thì dùng `ObjectProvider.getObject()`, nên 'một instance duy nhất' chỉ đúng trong phạm vi một bean definition.",
      ],
      takeaway: {
        lines: [
          "Holder idiom và enum: đúng một instance mà không cần `synchronized`.",
          "Chỉ **enum** chặn được thêm cả reflection và serialization.",
        ],
      },
      trap: {
        title: "Double-checked locking thiếu volatile",
        text: "Double-checked locking: `if (inst == null) { synchronized (X.class) { if (inst == null) inst = new X(); } } return inst;` (kiểm tra một lần không khoá cho nhanh, rồi kiểm tra lại trong khoá cho đúng). Biến `inst` phải là `volatile`. Lý do: `new X()` gồm ba việc: cấp phát bộ nhớ, chạy constructor, gán tham chiếu vào `inst`. CPU và {{jit|JIT}} được phép đảo thứ tự, gán tham chiếu trước khi constructor xong. Thread khác ở lần kiểm tra ngoài (không khoá) thấy `inst != null` và dùng một object chưa khởi tạo xong. `volatile` cấm việc đảo thứ tự đó. Dùng Holder idiom hoặc enum cho đỡ rủi ro.",
      },
      quiz: {
        question: "Cách nào tạo Singleton an toàn thread và chống reflection ngắn gọn nhất?",
        options: ["Lazy với `if (inst == null)`", "Enum một phần tử", "Biến `static` không `final`", "Constructor `public`"],
        answer: 1,
        explain: "Enum được JVM bảo đảm một instance và chặn tạo bằng reflection (đã chạy: Cannot reflectively create enum objects).",
      },
    },
    {
      id: "factory-method",
      scene: "factory-method",
      title: "Factory Method: tách việc new ra khỏi nơi dùng",
      intro: [
        "Vẫn backend bán hàng: `OrderService` phải báo cho khách khi đơn chuyển trạng thái. Kênh báo tuỳ loại đơn: đơn thường gửi email, đơn VIP gửi SMS, và sắp thêm Zalo.",
        "Ví dụ đời thường: quầy lễ tân có sẵn mẫu đơn in. Nhân viên thường dùng mẫu email; ca đêm được dạy dùng mẫu SMS. Mẫu nào được in do **người phụ trách quầy** quyết định, khách chỉ cần nhận được đơn.",
        "**Factory Method** đưa việc `new` vào một method của class cha (creator). Method đó **không bắt buộc `abstract`**: GoF cho phép implementation mặc định, và class con override khi cần loại khác. Nơi dùng chỉ biết interface kết quả.",
        "Đừng nhầm với **static factory** (`List.of()`, `Integer.valueOf()`): một method tĩnh trả object, không class con nào override. Đó là static factory, không phải Factory Method của GoF.",
      ],
      widgetTitle: "Thêm kênh thông báo Zalo",
      compare: [
        way(
          "new rải rác",
          `class OrderService {
  void done(String channel, String msg) {
    if (channel.equals("email")) new Email().send(msg);
    else if (channel.equals("sms")) new Sms().send(msg);   // thêm Zalo: sửa tiếp
  }
}`,
          [
            ask("Thêm kênh Zalo", bad("Phải sửa `OrderService` và mọi chỗ khác có chuỗi `if` giống vậy.")),
            ask("Viết unit test", bad("Không thay được bằng bản giả vì `new` nằm cứng trong code.")),
          ],
          "Nơi dùng biết hết các class cụ thể, nên mỗi lần thêm loại mới là một lần sửa lan rộng.",
        ),
        way(
          "Factory Method (GoF)",
          `interface Notification { String send(String msg); }
record Email() implements Notification { public String send(String m) { return "email: " + m; } }
record Sms()   implements Notification { public String send(String m) { return "sms: " + m; } }
record Zalo()  implements Notification { public String send(String m) { return "zalo: " + m; } }

class OrderNotifier {                              // creator
    Notification channel() { return new Email(); } // factory method, có default
    String notifyUser(String m) { return channel().send(m); }
}
class SmsOrderNotifier extends OrderNotifier {
    @Override Notification channel() { return new Sms(); }
}
class ZaloNotifier extends OrderNotifier {
    @Override Notification channel() { return new Zalo(); }
}

// nơi dùng chỉ giữ một OrderNotifier; Spring/config chọn bản theo loại đơn
class OrderService {
    private final OrderNotifier notifier;
    OrderService(OrderNotifier n) { this.notifier = n; }
    void done(String m) { notifier.notifyUser(m); }
}`,
          [
            ask("Thêm kênh Zalo", ok("Viết `ZaloNotifier extends OrderNotifier` override `channel()`. `OrderNotifier` và `OrderService` **không đổi**; chỉ chỗ chọn notifier (config hoặc Spring DI) thêm một dòng. Đã chạy: `new OrderNotifier().notifyUser(\"hi\")` ra `email: hi`, `new SmsOrderNotifier().notifyUser(\"hi\")` ra `sms: hi`, `new ZaloNotifier().notifyUser(\"hi\")` ra `zalo: hi`.")),
            ask("Viết unit test", ok("Truyền một `OrderNotifier` giả override `channel()` trả `Notification` giả, không cần gửi thật.")),
          ],
          "Nơi dùng chỉ phụ thuộc interface. Loại mới chỉ là một class con mới, method factory có default nên class con không bắt buộc override.",
        ),
      ],
      after: [
        "Ví dụ GoF thật trong JDK: `Collection.iterator()`. `Collection` khai báo method, còn mỗi class con (`ArrayList`, `HashSet`...) tự quyết định tạo iterator nào; `AbstractList` còn cho một implementation mặc định.",
        "Hai thứ hay bị gọi nhầm là Factory Method nhưng không phải: **static factory method** như `Calendar.getInstance()`, `List.of()`, `Integer.valueOf()` là method tĩnh trả object, có thể tạo mới hoặc lấy từ cache, không class con nào override; **registry map** `Map<String, Supplier<Notification>>` tra hàm tạo theo khoá rồi gọi `get()`. Chúng đều không phải GoF Factory Method; registry cũng có thể giữ hàm tạo thay vì object sẵn có. Trong Spring, chọn notifier theo loại đơn thường làm bằng `Map` inject từ config hoặc `@Qualifier`, đó là DI chứ không phải pattern này.",
        "Giá phải trả: thêm một tầng class (creator và subclass) cho mỗi loại sản phẩm. Khi nào không dùng: chỉ có một loại và không đổi thì cứ `new` (YAGNI).",
      ],
      takeaway: {
        lines: [
          "Class con override method tạo object, method có default cũng được: **Factory Method** của GoF.",
          "Method tĩnh trả object hay registry tra theo khoá không phải GoF Factory Method.",
        ],
      },
      trap: {
        title: "Factory cho mọi class",
        text: "Chỉ có một implementation và không đổi thì cứ `new`. Pattern phục vụ thay đổi, không phải để thêm class cho đủ bộ (YAGNI).",
      },
      quiz: {
        question: "Khi nào Factory Method đáng dùng?",
        options: [
          "Mọi class đều cần một factory",
          "Khi nơi dùng chỉ nên biết interface, còn loại cụ thể có thể thêm hoặc đổi",
          "Khi muốn class chạy nhanh hơn",
          "Khi dự án dùng Spring",
        ],
        answer: 1,
        explain: "Giá trị của factory là che class cụ thể khỏi nơi dùng. Không có nhu cầu đổi thì chỉ là thêm lớp gián tiếp.",
      },
    },
    {
      id: "abstract-factory",
      scene: "abstract-factory",
      title: "Abstract Factory: tạo cả họ object khớp nhau",
      intro: [
        "Vẫn backend bán hàng: `PaymentService` tích hợp cổng thanh toán. Mỗi provider (Stripe, VNPay) cung cấp **ba** thứ phải đi cùng nhau: client charge, client refund, và bộ verify chữ ký webhook. Lấy charge của Stripe mà refund của VNPay là lỗi nghiêm trọng.",
        "Ví dụ đời thường: mua nguyên bộ đồng phục của một trường thay vì chọn lẻ áo và quần. Không thể lỡ mặc áo trường này với quần trường kia.",
        "**Abstract Factory** tạo **cả một họ** object liên quan mà không nêu class cụ thể. Khác Factory Method: Factory Method tạo **một** sản phẩm, Abstract Factory tạo **cả bộ**.",
        "Chỗ dễ sai trong phỏng vấn: interface `PaymentKit` chỉ khai báo ba method. **Invariant \"cả ba cùng một provider\" nằm ở concrete factory** (`StripeKit`, `VnPayKit`), không phải do interface tự bảo đảm. Compiler không cấm bạn `new StripePayments()` trộn với `new VnPayRefunds()`.",
      ],
      widgetTitle: "Ba client thanh toán cùng một provider",
      compare: [
        way(
          "Tự chọn từng cái",
          `PaymentKit kit = new StripeKit();
Charge charge = kit.charge();
Refund refund = new VnPayKit().refund(); // nhầm: refund khác provider`,
          [
            ask("Quên đổi một chỗ", bad("Charge đi Stripe nhưng refund đi VNPay. Compiler không biết hai client phải cùng provider.")),
            ask("Thêm provider", bad("Phải rà mọi nơi tự chọn charge và refund.")),
          ],
          "Việc giữ cả bộ khớp nhau nằm ở trí nhớ người viết.",
        ),
        way(
          "Abstract Factory",
          `interface Charge { String pay(); }
interface Refund { String refund(); }
interface Verify { String verify(); }
interface PaymentKit { Charge charge(); Refund refund(); Verify verify(); }
class StripeKit implements PaymentKit {
  public Charge charge() { return () -> "stripe charge"; }
  public Refund refund() { return () -> "stripe refund"; }
  public Verify verify() { return () -> "stripe verify"; }
}
class VnPayKit implements PaymentKit {
  public Charge charge() { return () -> "vnpay charge"; }
  public Refund refund() { return () -> "vnpay refund"; }
  public Verify verify() { return () -> "vnpay verify"; }
}
String checkout(PaymentKit kit) {
  return kit.charge().pay() + " + " + kit.refund().refund() + " + " + kit.verify().verify();
}`,
          [
            ask("Quên đổi một chỗ", ok("Concrete factory giữ bộ cùng provider. Interface không cấm implementation trộn sai. Đã chạy: `stripe charge + stripe refund + stripe verify` và `vnpay charge + vnpay refund + vnpay verify`. Đây là client giả chỉ trả tên thao tác, không gọi cổng thanh toán thật.")),
            ask("Thêm provider", ok("Viết factory mới. `checkout()` không đổi.")),
          ],
          "Một lần chọn factory quyết định cả bộ client. Cần kiểm tra concrete factory để giữ invariant cùng provider.",
        ),
      ],
      after: [
        "Java 21 có ví dụ tương tự: một `Connection` JDBC tạo `Statement` và `PreparedStatement` gắn với chính kết nối đó. Đổi họ dễ, thêm loại sản phẩm buộc sửa mọi factory. Chỉ có một provider và một sản phẩm thì constructor đủ dùng.",
      ],
      trap: {
        title: "Thêm loại sản phẩm mới vào họ thì khó",
        text: "Thêm client đối soát vào `PaymentKit` thì phải sửa mọi factory. Abstract Factory dễ thêm **họ** mới nhưng khó thêm **loại sản phẩm** mới.",
      },
      quiz: {
        question: "Abstract Factory khác Factory Method ở điểm nào?",
        options: [
          "Tạo cả họ object liên quan; concrete factory chịu trách nhiệm giữ chúng khớp nhau",
          "Chỉ dùng được với enum",
          "Luôn là singleton",
          "Không dùng interface",
        ],
        answer: 0,
        explain: "Factory Method tạo một sản phẩm. Abstract Factory tạo một bộ sản phẩm cùng họ.",
      },
    },
    {
      id: "builder",
      scene: "builder",
      title: "Builder: dựng object nhiều tham số từng bước",
      intro: [
        "Backend bán hàng gửi yêu cầu xuất báo cáo sang API nội bộ. URL, method, header và timeout đều là tham số; hai chuỗi đặt sai vị trí vẫn biên dịch.",
        "Giống phiếu gọi món: ghi tên từng lựa chọn rồi nhân viên kiểm tra cả phiếu trước khi nhận. **Builder** là object gom lựa chọn từng bước, tạo kết quả ở `build()`.",
        "API xuất báo cáo mẫu yêu cầu mọi POST có Content-Type. Đây là hợp đồng riêng của API này, không phải quy tắc HTTP: POST không body vẫn có thể không cần header đó. Class `HttpRequest` dưới đây là class tự viết, không phải `java.net.http.HttpRequest`.",
      ],
      predict: {
        question: "Builder dựng một request `POST` nhưng quên gọi `.header(\"Content-Type\", ...)`. Chuyện gì xảy ra?",
        options: [
          "Không biên dịch được",
          "`build()` ném exception, không có object nào được tạo",
          "Tạo object bình thường, lỗi lộ ra khi gửi request",
          "Builder tự thêm Content-Type mặc định",
        ],
        answer: 1,
        explain: "Builder kiểm tra hợp lệ ở `build()`: thiếu Content-Type thì ném `IllegalStateException: POST needs Content-Type`. Compiler không biết quy tắc này, nên lỗi bắt ở lúc dựng chứ không phải lúc biên dịch.",
      },
      widgetTitle: "Dựng HttpRequest",
      compare: [
        way(
          "Constructor dài",
          `String uri = "https://api.x.com/exports", method = "POST";
String contentType = null; int timeoutSeconds = 5;
// Các biến cùng kiểu vẫn dễ bị truyền sai vị trí ở API constructor dài.`,
          [
            ask("Đọc code", bad("Các biến đã có tên nhưng chữ ký constructor dài vẫn buộc nhớ đúng thứ tự khi truyền.")),
            ask("Đảo hai tham số cùng kiểu", bad("Vẫn biên dịch được. Lỗi chỉ lộ ra lúc chạy.")),
          ],
          "Càng nhiều tham số, constructor càng dễ đọc sai và dùng sai.",
        ),
        way(
          "Builder",
          `class HttpRequest {
  final String uri, method;
  final java.util.Map<String, String> headers;
  final int timeout;
  private HttpRequest(Builder b) {
    uri = b.uri; method = b.method; timeout = b.timeout;
    headers = java.util.Map.copyOf(b.headers);
  }
  public String toString() {
    return method + " " + uri + " " + headers + " timeout=" + timeout + "s";
  }
  static class Builder {
    final String uri;
    String method = "GET";
    int timeout = 5;
    final java.util.Map<String, String> headers = new java.util.HashMap<>();
    Builder(String uri) { this.uri = uri; }
    Builder method(String m) { method = m; return this; }
    Builder header(String k, String v) { headers.put(k, v); return this; }
    Builder timeout(int seconds) { timeout = seconds; return this; }
    HttpRequest build() {
      if ("POST".equals(method) && !headers.containsKey("Content-Type"))
        throw new IllegalStateException("POST needs Content-Type");
      return new HttpRequest(this);
    }
  }
}
HttpRequest r = new HttpRequest.Builder("https://api.x.com/exports")
    .method("POST")
    .header("Content-Type", "application/json")
    .timeout(5)
    .build();               // kiểm tra hợp lệ ở đây`,
          [
            ask("Đọc code", ok("Mỗi giá trị có tên. Đã chạy: `POST https://api.x.com/exports {Content-Type=application/json} timeout=5s`.")),
            ask("POST mà thiếu Content-Type", ok("`build()` ném `IllegalStateException: POST needs Content-Type`. Request POST thiếu header bị chặn trước khi tạo.")),
          ],
          "Builder cho code dễ đọc và gom kiểm tra hợp đồng mẫu ở build(). URI, timeout và các quy tắc HTTP khác chưa được kiểm tra; production nên dùng builder của JDK cùng validation của API.",
        ),
      ],
      after: [
        "Java 21 có `java.net.http.HttpRequest.newBuilder()`; đó là Builder sẵn có nhưng không áp quy tắc Content-Type riêng bên trên. `StringBuilder` cũng dựng chuỗi từng bước. Builder thêm object trung gian và code quản lý lựa chọn. Hai tham số rõ nghĩa thì constructor hoặc record đủ dùng. Field final chưa đủ bất biến nếu còn giữ List hay Map đổi được: cần sao chép dữ liệu đầu vào.",
      ],
      trap: {
        title: "Builder cho class chỉ có 2 tham số",
        text: "Ít tham số thì constructor hoặc `record` là đủ. Builder chỉ đáng khi có nhiều tham số tuỳ chọn hoặc cần kiểm tra chéo giữa các field.",
      },
      quiz: {
        question: "Lợi ích lớn nhất của việc kiểm tra trong `build()` là gì?",
        options: ["Chạy nhanh hơn", "Object không hợp lệ không bao giờ được tạo ra", "Không cần getter", "Tự sinh `equals`"],
        answer: 1,
        explain: "Quy tắc mẫu nằm ở build(): POST thiếu Content-Type không tạo được request. Các quy tắc khác vẫn phải được định nghĩa và kiểm tra riêng.",
      },
    },
    {
      id: "prototype",
      scene: "prototype",
      title: "Prototype: tạo object mới bằng cách sao chép",
      intro: [
        "Backend bán hàng tạo bản nháp tài liệu cho từng đơn từ mẫu có sẵn. Sửa tag của đơn An không được làm đổi bản nháp của Bình.",
        "Giống photocopy phiếu mẫu: mỗi khách cần phiếu riêng, không phải hai người cùng viết trên một phiếu. **Prototype** tạo object bằng cách sao chép mẫu thay vì dựng lại từ đầu.",
        "Sao chép **nông** giữ tham chiếu tới dữ liệu bên trong. Sao chép **sâu** tạo bản riêng cho phần dữ liệu đổi được. Giá phải trả là thời gian và bộ nhớ sao chép; object nhỏ hoặc dữ liệu bất biến thì constructor hay dùng chung an toàn đơn giản hơn.",
        "Ví dụ đời thường: hai giỏ riêng chứa cùng một chai. Bỏ chai khỏi giỏ A thì giỏ B không đổi (hai giỏ là hai danh sách), nhưng dán lại nhãn lên chai thì cả hai giỏ cùng thấy (chai là một object dùng chung). `new ArrayList<>(tags)` giống chép giỏ chứ không chép chai.",
      ],
      widgetTitle: "Sao chép một Doc có danh sách tag",
      compare: [
        way(
          "Sao chép nông",
          `Doc shallow() { return new Doc(title, tags); }      // dùng chung cùng một List`,
          [
            ask("Thêm tag vào bản gốc", bad("Đã chạy: bản sao nông **thấy luôn** tag mới, `[a, b]`. Hai object dùng chung một `List`.")),
            ask("Sửa bản sao", bad("Làm hỏng cả bản gốc cùng lúc.")),
          ],
          "Bản sao nông chỉ chép tham chiếu. Phần tử bên trong vẫn là của chung.",
        ),
        way(
          "Sao chép danh sách (đủ khi phần tử bất biến)",
          `Doc deep() { return new Doc(title, new ArrayList<>(tags)); }   // List mới, phần tử vẫn dùng chung`,
          [
            ask("Thêm tag vào bản gốc", ok("Đã chạy: bản sao vẫn là `[a]`.")),
            ask("Sửa bản sao", ok("Bản gốc không bị ảnh hưởng, vì hai bên là hai `List`.")),
            ask("Tag là object đổi được, đổi tên tag của bản gốc", bad("Đã chạy với `class Tag { String name; }`: `new ArrayList<>(tags)` vẫn dùng chung cùng các `Tag`, nên bản sao thấy tên mới (`[A!]`). Với `String` hay record mà mọi thành phần đều bất biến thì không sao; record chứa List đổi được vẫn chưa bất biến. Muốn tách hẳn phải chép từng phần tử (`t.copy()`): bản sao sâu thật vẫn là `[a]`.")),
          ],
          "Chép danh sách tách được danh sách, chưa tách được phần tử. Sao chép sâu thật chép cả phần tử.",
        ),
      ],
      after: [
        "Trong Java đừng dựa vào `Cloneable` và `clone()`: mặc định chỉ sao chép nông và không gọi constructor, rất dễ sai. Hãy dùng **copy constructor** hoặc một factory method sao chép.",
      ],
      takeaway: {
        lines: [
          "**Nông**: chép tham chiếu, phần bên trong dùng chung. **Sâu**: chép cả phần bên trong.",
          "Trong Java dùng copy constructor thay cho `clone()`.",
        ],
      },
      trap: {
        title: "Tưởng clone() là sao chép sâu",
        text: "`Object.clone()` chỉ chép nông các field. Phần tử bên trong như `List` vẫn dùng chung giữa bản gốc và bản sao.",
      },
      quiz: {
        question: "Bản sao nông có một `List` bên trong. Thêm phần tử vào `List` của bản gốc thì sao?",
        options: ["Bản sao không đổi", "Bản sao cũng thấy phần tử mới", "Ném exception", "Bản gốc bị khoá"],
        answer: 1,
        explain: "Hai object trỏ cùng một `List` (đã chạy: bản sao nông ra `[a, b]`, bản sao sâu vẫn `[a]`).",
      },
    },
    {
      id: "cheatsheet",
      scene: "recap",
      title: "Bảng nhớ và chọn pattern",
      intro: [
        "Bấm từng dòng để xem câu nên nói ra miệng. Sau đó làm bài chọn pattern bên dưới.",
      ],
      widgetTitle: "Bảng nhớ Creational",
      cheat: [
        { name: "Singleton", one: "Đúng một instance, có điểm truy cập chung.", say: "Em dùng enum hoặc holder idiom cho an toàn thread. Trong Spring em để container quản lý bean singleton thay vì tự viết, vì singleton tự viết là trạng thái toàn cục khó test." },
        { name: "Factory Method", one: "Tách new ra khỏi nơi dùng.", say: "Nơi dùng chỉ biết interface, còn loại cụ thể do factory quyết định. Thêm loại mới chỉ là thêm một class, nhưng em chỉ dùng khi thật sự có nhiều loại." },
        { name: "Abstract Factory", one: "Tạo cả họ object khớp nhau.", say: "Concrete factory giữ invariant cùng họ. Interface không tự cấm trộn sai. Dễ thêm họ mới, khó thêm loại sản phẩm mới." },
        { name: "Builder", one: "Dựng object nhiều tham số, kiểm tra ở build().", say: "Constructor nhiều tham số khó đọc và dễ đảo thứ tự. Builder cho mỗi giá trị một cái tên, và chặn object không hợp lệ ngay ở build()." },
        { name: "Prototype", one: "Tạo object mới bằng cách sao chép.", say: "Em chú ý sao chép nông hay sâu. Trong Java em dùng copy constructor thay cho clone() vì clone() chỉ chép nông và khó dùng đúng." },
      ],
      quiz: {
        question: "Bạn cần đúng một object cấu hình dùng chung cả ứng dụng. Trong Spring, cách nào hợp lý nhất?",
        options: [
          "Tự viết Singleton có `static` instance",
          "Khai báo một bean (mặc định đã là singleton) và inject vào nơi cần",
          "Tạo `new Config()` ở mỗi class",
          "Dùng biến toàn cục `public static`",
        ],
        answer: 1,
        explain: "Container quản lý vòng đời và cho phép thay bằng bản giả khi test. Singleton viết tay là trạng thái toàn cục.",
      },
    },
    {
      id: "chon-pattern",
      title: "Bài tập: tình huống này dùng pattern nào?",
      intro: ["Mỗi dòng là một tình huống. Chọn pattern phù hợp rồi xem lý do."],
      widgetTitle: "Chọn pattern Creational",
      drill: {
        choices: ["Singleton", "Factory Method", "Abstract Factory", "Builder", "Prototype"],
        summary: "Nhận ra dấu hiệu quan trọng hơn thuộc tên: một instance, che new, cả họ, nhiều tham số, hoặc sao chép.",
        items: [
          { q: "Cấu hình dùng chung cả ứng dụng, chỉ cần đúng một bản.", a: "Singleton", why: "Đúng một instance và có điểm truy cập chung." },
          { q: "OrderNotifier có method channel() mặc định tạo Email. SmsOrderNotifier override channel() để tạo Sms; luồng notifyUser() giữ nguyên.", a: "Factory Method", why: "Class con override method tạo sản phẩm của creator, không phải static factory hay registry." },
          { q: "Bộ client charge, refund, verify phải cùng cổng Stripe hoặc cùng cổng VNPay.", a: "Abstract Factory", why: "Cả họ sản phẩm phải khớp nhau." },
          { q: "Object có 8 tham số, nhiều cái tuỳ chọn, và cần kiểm tra chéo trước khi tạo.", a: "Builder", why: "Dựng từng bước, kiểm tra ở `build()`." },
          { q: "Tạo hàng nghìn object gần giống nhau mà mỗi lần dựng từ đầu rất tốn kém.", a: "Prototype", why: "Sao chép từ một mẫu rẻ hơn dựng mới (nhớ chọn sao chép sâu nếu có dữ liệu thay đổi được)." },
        ],
      },
    },
  ],
  cards: [
    { q: "Singleton an toàn thread viết thế nào?", a: "Enum một phần tử hoặc holder idiom. Lazy không đồng bộ có thể tạo nhiều instance khi nhiều thread, và private constructor vẫn bị reflection phá. Enum chặn được cả reflection." },
    { q: "Vì sao Spring không cần Singleton viết tay?", a: "Bean mặc định đã là singleton do container quản lý, và có thể thay bằng bản giả khi test. Singleton tự viết là trạng thái toàn cục." },
    { q: "Factory Method giúp gì?", a: "Creator có method tạo sản phẩm để class con override; method có thể có implementation mặc định. Static factory và registry không phải GoF Factory Method." },
    { q: "Abstract Factory khác Factory Method thế nào?", a: "Factory Method tạo một sản phẩm. Abstract Factory tạo cả họ sản phẩm khớp nhau. Dễ thêm họ mới, khó thêm loại sản phẩm mới." },
    { q: "Khi nào dùng Builder?", a: "Nhiều tham số, nhiều cái tuỳ chọn, hoặc cần kiểm tra chéo. Kiểm tra trong build() để object sai không tồn tại. Ít tham số thì constructor hoặc record." },
    { q: "Sao chép nông và sâu khác nhau thế nào?", a: "Nông chỉ chép tham chiếu nên phần tử bên trong dùng chung. Sâu chép cả phần bên trong. Trong Java ưu tiên copy constructor, không dựa vào clone()." },
  ],
  modelAnswer:
    "Nhóm Creational lo việc tạo object. Singleton bảo đảm một instance: em dùng enum hoặc holder idiom cho an toàn thread, và trong Spring để container quản lý bean thay vì tự viết. Factory Method che việc new để nơi dùng chỉ biết interface, thêm loại mới chỉ là thêm một class. Abstract Factory tạo cả họ object khớp nhau, như bộ client charge, refund và verify cùng cổng thanh toán. Builder dựng object nhiều tham số và kiểm tra quy tắc đã định nghĩa ở build(). Prototype tạo bản sao, và em chú ý sao chép nông hay sâu. Em chỉ áp dụng khi có nhu cầu thật, tránh thêm factory cho mọi class.",
};
