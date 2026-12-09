import timeline from "../timelines/solid.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Java snippets and outputs shown in the widgets were run on JDK 21. LSP here uses the read-only-list trap; the Square/Rectangle case is in lessons/oop.ts (Phần 11).
// Per-scene clips and the timeline are written by `video-kit/pipeline.py solid-video publish`, which also rewrites videoVersion.
export const solid: Lesson = {
  slug: "solid",
  crumb: "SOLID",
  videoDir: "/videos/solid",
  videoVersion: "b14ae937",
  scenes: timeline as Scene[],
  title: "SOLID: 5 nguyên tắc thiết kế",
  subtitle:
    "SRP, OCP, LSP, ISP, DIP bằng ví dụ chạy thật: dấu hiệu vi phạm, cách sửa, và các bẫy over-engineering khi phỏng vấn.",
  openingQuiz: {
    question: "Người phỏng vấn hỏi: \"SOLID là gì?\". Câu trả lời nào cho thấy bạn hiểu thật thay vì học thuộc?",
    options: [
      "Đọc đúng 5 tên: Single, Open, Liskov, Interface, Dependency",
      "Nêu từng nguyên tắc kèm dấu hiệu vi phạm trong code, và biết khi nào không nên áp dụng quá tay",
      "Nói SOLID là luật bắt buộc phải theo mọi lúc",
      "Nói SOLID chỉ dùng cho Java",
    ],
    answer: 1,
    explain:
      "SOLID là bộ kinh nghiệm (heuristic), không phải luật. Người phỏng vấn senior chấm khả năng nhận ra dấu hiệu vi phạm và cân nhắc đánh đổi, nên áp dụng máy móc (interface cho mọi class) còn bị trừ điểm.",
  },
  roadmap: [
    "Chặng 1: SRP và OCP. Một class một lý do thay đổi, và thêm tính năng bằng class mới thay vì sửa code cũ.",
    "Chặng 2: LSP và ISP. Class con phải thay được class cha, và interface nhỏ theo vai trò.",
    "Chặng 3: DIP và bảng nhớ. Vì sao Spring inject interface, phân biệt DIP, DI, IoC, và các bẫy over-engineering.",
  ],
  sections: [
    {
      id: "srp",
      title: "S: Single Responsibility, một class một lý do thay đổi",
      scene: "srp",
      intro: [
        "**SRP (Single Responsibility, một trách nhiệm) là nguyên tắc để một class chỉ có một lý do thay đổi, tránh việc sửa cho bên này làm hỏng phần của bên khác.**",
        "### Ví dụ: Invoice làm việc cho ba bên",
        "```java\nclass Invoice {\n    long total(long price, int quantity) { return price * quantity; }\n    String render(long total) { return \"<p>\" + total + \"</p>\"; }\n    void save(java.sql.Connection db, long total) throws java.sql.SQLException {\n        try (var statement = db.prepareStatement(\"INSERT INTO invoice(total) VALUES (?)\")) {\n            statement.setLong(1, total);\n            statement.executeUpdate();\n        }\n    }\n}",
        "`Invoice` vừa tính tiền, vừa dựng giao diện, vừa lưu database. Thử cả ba yêu cầu thay đổi ở hai cách viết bên dưới.",
        "### Vì sao tách theo người yêu cầu?",
        "| Bên yêu cầu | Phần muốn sửa | Nơi nên giữ trách nhiệm |\n|---|---|---|\n| Kế toán | Cách tính tiền, thuế | Class tính tiền |\n| Marketing | Giao diện hoá đơn | Class dựng giao diện |\n| DBA (người quản trị database) | Cách lưu database | Class lưu hoá đơn |",
        "- Mỗi bên đổi ý ở thời điểm khác nhau, vì lý do khác nhau. Một lý do thay đổi nghĩa là một bên yêu cầu sửa, không phải một method.",
        "- Nếu kế toán và marketing cùng sửa một class, sửa cách tính thuế có thể làm hỏng giao diện marketing vừa duyệt.",
        "- Mỗi lần sửa class trộn trách nhiệm, phải test lại cả phần không liên quan.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> SRP yêu cầu một class chỉ có một lý do thay đổi, hiểu là một bên yêu cầu sửa nó. Invoice vừa tính tiền, dựng giao diện và lưu database thì chịu yêu cầu từ kế toán, marketing và DBA. Tôi tách các phần đổi vì lý do khác nhau để sửa một phần không kéo theo việc kiểm tra lại mọi phần. Tôi không đếm số method để quyết định class có vi phạm SRP hay không.",
      ],
      widget: "srp",
      widgetTitle: "Cùng ba yêu cầu, hai cách viết",
      after: [
        "Tự hỏi: \"ai sẽ yêu cầu sửa class này?\" Có hơn một câu trả lời thì nên tách. Nhưng đừng tách quá tay: xem phần ngoại lệ ngay sau.",
      ],
      trap: {
      title: "SRP không phải \"một class một method\"",
      text: "SRP đếm số lý do thay đổi (số bên yêu cầu sửa), không đếm số method. Các thứ luôn đổi cùng nhau thì giữ cùng nhau, nếu không một thao tác nghiệp vụ trải ra 8 class.",
    },
    quiz: {
        question: "Class `Order` có `calculatePrice()`, `sendConfirmationEmail()` và `saveToDb()`. Vấn đề theo SRP là gì?",
        options: [
          "Class có quá nhiều dòng code",
          "Ba nhóm khác nhau (giá, thông báo, lưu trữ) cùng có lý do để sửa một class, nên sửa một chỗ dễ làm hỏng chỗ khác",
          "Class chưa có interface",
          "Class chưa dùng Lombok",
        ],
        answer: 1,
        explain: "SRP đếm số lý do thay đổi (số bên yêu cầu), không đếm số dòng code hay số method.",
      },
      parts: [
        {
          id: "srp-limits",
          title: "Khi nào cố ý không tách class",
          scene: "srp-limits",
          intro: [
            "**Giới hạn của việc tách class là giữ các hành vi cùng mục tiêu ở chung khi tách ra làm mất luật nghiệp vụ, ranh giới transaction hoặc hiệu năng.**",
            "### Ví dụ: tách service nhưng bỏ quên luật đơn hàng",
            "```java\nclass OrderData {\n    public java.util.List<String> lines = new java.util.ArrayList<>();\n    public int discountPercent;\n    public String status;\n}\nclass LineService {\n    void add(OrderData o, String item) { o.lines.add(item); }\n}\nclass DiscountService {\n    void set(OrderData o, int percent) { o.discountPercent = percent; }\n}\nclass PayService {\n    void pay(OrderData o) { o.status = \"PAID\"; }\n}",
            "Class dữ liệu để ngỏ cho ba service sửa thẳng. Không service nào kiểm tra luật; cách tách này được so sánh đầy đủ bên dưới.",
            "### Giữ luật trong Order",
            "```java\nclass Order {\n    private final java.util.List<String> lines = new java.util.ArrayList<>();\n    private int discountPercent;\n    private boolean paid;\n\n    void add(String item) {\n        if (paid || lines.size() >= 3) throw new IllegalStateException();\n        lines.add(item);\n    }\n\n    void setDiscount(int percent) {\n        if (percent < 0 || percent > 30) throw new IllegalArgumentException();\n        discountPercent = percent;\n    }\n\n    void pay() {\n        if (lines.isEmpty()) throw new IllegalStateException();\n        paid = true;\n    }\n}",
            "- **Aggregate (cụm đối tượng giữ chung luật nghiệp vụ):** các luật phải được kiểm tra cùng một chỗ. `Order` là {{aggregate-root}}, giữ cả ba luật: tối đa 3 dòng, giảm tối đa 30%, đã thanh toán thì không thêm hàng.",
            "- **Transaction (giao dịch):** giữ ranh giới để các bước cùng thành công hoặc cùng bị huỷ.",
            "- **Hiệu năng:** với dữ liệu lớn, tách nhiều bước có thể tạo thêm nhiều object trung gian và làm chậm.",
            "- Tách quá tay cũng có giá. Nhiều hành vi trong một class vẫn hợp lý nếu cùng phục vụ một mục tiêu.",
          ],
          board: {
            title: "3 lý do hợp lý để giữ nhiều hành vi trong một class",
            highlight: "giữ nhiều hành vi trong một class",
            chips: ["SRP không có nghĩa: 1 class chỉ có 1 method", "SRP = 1 lý do chính để thay đổi"],
            cards: [
              {
                title: "Aggregate (DDD)",
                diagram: {
                  kind: "hub",
                  inputs: [{ label: "addLine()", mark: "plus" }, { label: "applyDiscount()", mark: "minus" }, { label: "pay()", mark: "ok" }, { label: "lines()", mark: "calc" }],
                  center: "Order",
                  rulesTitle: "Luật của đơn hàng",
                  rules: ["Tối đa 3 dòng", "Giảm tối đa 30%", "Đã `PAID` thì khóa"],
                },
                notes: ["{{aggregate}} ({{ddd}}): nhóm object đi cùng nhau, chung một bộ luật. `Order` là {{aggregate-root}}."],
                code: `class Order {
  private final List<String> lines = new ArrayList<>();
  void addLine(String item)       { /* tối đa 3 dòng */ }
  void applyDiscount(int percent) { /* tối đa 30% */ }
  void pay()                      { /* không trả đơn rỗng */ }
}`,
                takeaway: "1 class, 1 trách nhiệm: giữ luật của đơn hàng",
              },
              {
                title: "Transaction",
                diagram: {
                  kind: "flow",
                  steps: ["transfer()", "withdraw(from, amount)", "deposit(to, amount)"],
                  ok: ["Thành công", "COMMIT"],
                  bad: ["Có lỗi", "ROLLBACK"],
                },
                notes: ["Các bước phải cùng thành công hoặc cùng thất bại.", "Rải ra nhiều class gọi nhau dễ mất ranh giới transaction."],
                code: `@Transactional
public void transfer(long from, long to, long amount) {
  accounts.withdraw(from, amount);
  accounts.deposit(to, amount);
}`,
                takeaway: "Nghiệp vụ chuyển tiền nằm trong một ranh giới giao dịch",
              },
              {
                title: "Hiệu năng",
                diagram: {
                  kind: "pipe",
                  from: "1.000.000 số",
                  via: "sum()",
                  to: "tổng",
                  skipped: ["NumberValidator", "NumberDoubler", "NumberAccumulator"],
                  skippedLabel: "Không cần",
                },
                notes: ["Đoạn code chạy rất nhiều lần: mỗi object thừa là thêm cấp phát và áp lực GC."],
                code: `long sum(int[] numbers) {
  long total = 0;
  for (int n : numbers) if (n > 0) total += n * 2L;
  return total;
}`,
                takeaway: "Ưu tiên đơn giản khi xử lý dữ liệu lớn",
              },
            ],
            conclusion: "**Kết luận:** nhiều method trong một class vẫn đúng SRP nếu chúng phục vụ cùng một mục tiêu.",
          },
          predict: {
            question: "Cách viết \"tách ra nhiều service, sửa thẳng dữ liệu\": thêm 5 dòng hàng, giảm giá 90%, thanh toán rồi thêm tiếp một dòng. Đơn hàng cuối cùng ra sao?",
            options: [
              "Dòng thứ 4 bị chặn, giảm giá bị cắt còn 30%",
              "Đơn có 6 dòng, giảm 90%, đã `PAID` mà vẫn thêm được hàng",
              "Lỗi biên dịch vì field public",
              "Chỉ lệnh thêm hàng sau khi thanh toán bị chặn",
            ],
            answer: 1,
            explain: "Không service nào giữ luật, mỗi service chỉ sửa thẳng dữ liệu, nên mọi thao tác sai luật đều lọt qua. `Order` tự giữ luật thì mọi thay đổi phải đi qua một cửa.",
          },
          widgetTitle: "Cùng ba luật, hai cách viết",
          compare: [
            way(
              "Tách ra nhiều service, sửa thẳng dữ liệu",
              `class OrderData { public List<String> lines; public int discountPercent; public String status; }
class LineService     { void add(OrderData o, String item) { o.lines.add(item); } }
class DiscountService { void set(OrderData o, int percent)  { o.discountPercent = percent; } }
class PayService      { void pay(OrderData o)               { o.status = "PAID"; } }`,
              [
                ask("Thêm 5 dòng hàng, giảm giá 90%, thanh toán rồi thêm tiếp một dòng", bad("Đã chạy: đơn có **6 dòng**, giảm **90%**, trạng thái `PAID` và vẫn thêm được hàng sau khi thanh toán. Không luật nào được giữ.")),
                ask("Ai chịu trách nhiệm giữ luật", bad("Mỗi service phải tự nhớ kiểm tra mọi luật. Thêm một service mới mà quên một luật là dữ liệu sai.")),
              ],
              "Dữ liệu để ngỏ, luật nằm rải rác nên rất dễ bị bỏ qua.",
            ),
            way(
              "Order là aggregate root, giữ luật của chính nó",
              `class Order {
  private final List<String> lines = new ArrayList<>();
  void addLine(String item) { /* kiểm tra còn OPEN và chưa đủ 3 dòng */ }
  void applyDiscount(int percent) { /* tối đa 30% */ }
  void pay() { /* đơn rỗng thì không được thanh toán */ }
  List<String> lines() { return List.copyOf(lines); }   // trả bản sao chỉ đọc
}`,
              [
                ask("Thêm hàng và giảm giá sai luật", ok("Đã chạy: dòng thứ 4 bị `max 3 lines`, giảm 90% bị `discount capped at 30%`. Chỉ còn `[pen, book, bag]`.")),
                ask("Thêm hàng sau khi thanh toán", ok("Đã chạy: `order is PAID, cannot add lines`. Muốn sửa thẳng danh sách qua `lines().add(...)` thì ném `UnsupportedOperationException`.")),
                ask("Thanh toán đơn rỗng", ok("Đã chạy: `cannot pay an empty order`.")),
              ],
              "Mọi thay đổi đi qua một cửa duy nhất nên không thể làm đơn hàng sai luật.",
            ),
          ],
          quiz: {
            question: "Vì sao aggregate `Order` có thể cố ý giữ cả dòng hàng lẫn quy tắc của chúng trong một class?",
            options: [
              "Để bảo vệ quy tắc nhất quán: tách ra ngoài thì code khác sửa dữ liệu mà bỏ qua quy tắc",
              "Vì Java không cho tách class",
              "Vì class lớn luôn chạy nhanh hơn",
              "Vì SRP không áp dụng cho entity",
            ],
            answer: 0,
            explain: "Order là nơi duy nhất được đổi dòng hàng, nên mọi thay đổi đều đi qua quy tắc (giới hạn dòng, giảm giá tối đa). Tách ra rồi cùng sửa Order sẽ phá đóng gói và dễ để đơn hàng sai trạng thái.",
          },
        },
      ],
    },
    {
      id: "ocp",
      title: "O: Open/Closed, thêm bằng class mới, không sửa code cũ",
      scene: "ocp",
      intro: [
        "**OCP (Open/Closed, mở cho mở rộng và đóng với sửa đổi) là nguyên tắc thêm tính năng qua class mới để không phải sửa code đang chạy tốt.**",
        "SRP chia class theo lý do thay đổi. OCP trả lời câu hỏi tiếp theo: có tính năng mới thì sửa ở đâu?",
        "### Ví dụ: thêm giảm giá STUDENT",
        "```java\nclass DiscountCalculator {\n    long discount(String type, long amount) {\n        if (\"VIP\".equals(type)) return amount / 10;\n        return 0;\n    }\n}",
        "Thêm `STUDENT` vào cách viết này phải mở hàm cũ ra thêm nhánh `if / else`.",
        "### Cách viết qua interface Discount",
        "```java\ninterface Discount {\n    long discount(long amount);\n}\nclass VipDiscount implements Discount {\n    public long discount(long amount) { return amount / 10; }\n}\nclass StudentDiscount implements Discount {\n    public long discount(long amount) { return amount / 20; }\n}",
        "| Cách viết | Khi thêm STUDENT |\n|---|---|\n| `if / else` theo loại | Sửa hàm tính giảm giá cũ |\n| `interface Discount` | Thêm class `StudentDiscount`, giữ nguyên class giảm giá cũ |",
        "Thử thêm `STUDENT` ở cả hai cách trong ví dụ tương tác bên dưới.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> OCP là mở cho mở rộng nhưng đóng với sửa đổi. Với giảm giá viết bằng if / else, thêm STUDENT buộc tôi sửa hàm cũ. Khi các cách giảm giá cùng thực hiện interface Discount, tôi thêm class mới mà không sửa các class giảm giá đang chạy tốt. Mục tiêu là đặt tính năng mới vào chỗ mở rộng phù hợp.",
      ],
      widget: "ocp",
      widgetTitle: "Thêm loại giảm giá mới",
      after: [
        "Dấu hiệu: chuỗi `if / else` hoặc `switch` theo loại cứ dài thêm. Cách sửa: **Strategy**, nhưng theo {{rule-of-three}} tới lần thứ ba mới tách.",
      ],
      trap: {
      title: "Tách Strategy từ lần đầu",
      text: "Tạo interface cho thứ có thể không bao giờ đổi chỉ làm code khó đọc. Rule of Three: lần 1 viết thẳng, lần 2 chịu lặp, lần 3 mới tách.",
    },
    quiz: {
        question: "Vì sao chuỗi `if (type.equals(\"VIP\")) ... else if ...` theo loại giảm giá bị coi là vi phạm OCP?",
        options: [
          "Vì `equals` chạy chậm",
          "Vì mỗi loại mới buộc phải mở và sửa hàm đang chạy tốt, thay vì chỉ thêm một class",
          "Vì Java không cho dùng else if",
          "Vì phải dùng `switch` thay cho `if`",
        ],
        answer: 1,
        explain: "OCP hướng tới thêm mà không sửa. Strategy cho phép thêm class mới và để nguyên code cũ (đã chạy thật: STUDENT = 950000 mà checkout() không đổi).",
      },
    },
    {
      id: "lsp",
      title: "L: Liskov Substitution, class con thay được class cha",
      scene: "lsp",
      intro: [
        "**LSP (Liskov Substitution, thay thế kiểu cha) yêu cầu class con giữ lời hứa của class cha để code dùng kiểu cha vẫn đúng khi nhận class con.**",
        "OCP mở rộng bằng class con và interface. LSP kiểm tra class con có thật sự dùng thay cha được không, chứ không chỉ có quan hệ \"là một\" ngoài đời.",
        "### Ví dụ: tài khoản con chặn lần rút hợp lệ",
        "```java\nclass Account {\n    protected long balance;\n    Account(long balance) { this.balance = balance; }\n    void withdraw(long amount) {\n        if (amount < 0 || amount > balance) throw new IllegalArgumentException();\n        balance -= amount;\n    }\n}\nclass LockedAccount extends Account {\n    LockedAccount(long balance) { super(balance); }\n    @Override void withdraw(long amount) {\n        if (amount == balance) throw new IllegalArgumentException();\n        super.withdraw(amount);\n    }\n}",
        "- Cha cho phép rút đến hết số dư. `LockedAccount` từ chối rút đúng bằng số dư nên phá hợp đồng đó.",
        "- Code viết cho `Account` tin rằng rút bằng số dư là được, nhưng nhận class con thì bất ngờ bị chặn.",
        "### Ví dụ: danh sách chỉ đọc kế thừa ArrayList",
        "```java\nclass ReadOnlyList<E> extends java.util.ArrayList<E> {\n    @Override public boolean add(E value) {\n        throw new UnsupportedOperationException();\n    }\n}\nclass Defaults {\n    static void addDefaults(java.util.ArrayList<String> values) {\n        values.add(\"default\");\n    }\n}",
        "`addDefaults(ArrayList)` dựa vào lời hứa thêm được phần tử của `ArrayList`. Truyền `ReadOnlyList` vào thì lời gọi `add()` ném lỗi.",
        "| Kiểu cha | Hợp đồng của add | Từ chối thêm có hợp lệ? |\n|---|---|---|\n| `ArrayList` | Thêm được phần tử | Không, class con phá cam kết |\n| `List` | Thao tác tuỳ chọn, tài liệu nói trước có thể không hỗ trợ | Có, `List.of(...)` được ném `UnsupportedOperationException` |",
        "Thử hai cách kế thừa và tách kiểu trong ví dụ bên dưới.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> LSP yêu cầu class con thay được class cha mà không làm sai code dùng kiểu cha. Tôi kiểm tra lời hứa về hành vi chứ không chỉ quan hệ kế thừa. LockedAccount chặn rút hết số dư trong khi Account cho phép thì vi phạm. Với danh sách, từ chối add chỉ vi phạm nếu kiểu cha đã cam kết hỗ trợ, như ArrayList; List ghi rõ đây là thao tác tuỳ chọn.",
      ],
      widget: "lsp-solid",
      widgetTitle: "Danh sách chỉ đọc: kế thừa hay tách kiểu",
      after: [
        "Dấu hiệu: override ném `UnsupportedOperationException`, hoặc phải `instanceof` / ép kiểu trước khi dùng. Ưu tiên tách kiểu để lỗi lộ ra lúc compile.",
      ],
      trap: {
      title: "Override ném UnsupportedOperationException",
      text: "Đó là dấu hiệu class con không thay được class cha. Tách kiểu (chỉ đọc và ghi được) để lỗi lộ ra lúc compile thay vì nổ ở production.",
    },
    quiz: {
        question: "Dấu hiệu nào trong code gợi ý class con vi phạm LSP?",
        options: [
          "Class con có thêm method riêng",
          "Class con override một method và ném `UnsupportedOperationException`",
          "Class con dùng `super.method()`",
          "Class con ở package khác với class cha",
        ],
        answer: 1,
        explain: "Nếu code dùng class cha phải biết đang cầm class con nào mới an toàn, tức là class con không thay thế được class cha. Điều kiện: thao tác bị từ chối phải là thứ kiểu cha đã cam kết; với thao tác tùy chọn được ghi rõ trong tài liệu của kiểu cha (như `List.add`) thì từ chối là hợp lệ.",
      },
      parts: [
        {
          id: "lsp-rules",
          title: "6 quy tắc của lời hứa",
          scene: "lsp-rules",
          intro: [
            "**Sáu quy tắc của Liskov và Wing mô tả lời hứa class con phải giữ để thay được class cha mà không làm sai bên gọi.**",
            "- Bốn quy tắc đầu thuộc hành vi: compiler (trình biên dịch) không bắt được, người viết phải tự giữ.",
            "- Hai quy tắc cuối được compiler Java kiểm tra.",
            "### 1. Precondition (điều kiện trước khi gọi) không chặt hơn",
            "```java\nclass Person {\n    protected int age;\n    void setAge(int age) { this.age = age; }\n}\nclass PositiveAgePerson extends Person {\n    @Override void setAge(int age) {\n        if (age <= 0) throw new IllegalArgumentException();\n        super.setAge(age);\n    }\n}",
            "- **Siết đầu vào:** cha nhận mọi số nguyên, con từ chối `age <= 0` thì bên gọi `setAge(0)` qua kiểu cha bỗng ném `IllegalArgumentException`.",
            "### 2. Postcondition (điều hứa sau khi chạy) không yếu hơn",
            "```java\nclass Named {\n    String findName() { return \"Lan\"; }\n}\nclass MissingName extends Named {\n    @Override String findName() { return null; }\n}",
            "- **Làm yếu kết quả:** cha hứa `findName()` không bao giờ trả `null`, con trả `null` thì `findName().length()` ném `NullPointerException`.",
            "### 3. Giữ invariant (điều luôn đúng với object)",
            "- **Phá {{invariant}}:** cha `Account` đảm bảo số dư không âm, con cho rút quá số dư thì các báo cáo dựa vào luật này ra sai.",
            "### 4. Giữ history constraint (ràng buộc lịch sử thay đổi)",
            "- **Phá {{history-constraint}}:** cha là điểm toạ độ bất biến, tạo xong không đổi. Con thêm `setX()` làm đổi trạng thái mà cha không cho thì code dùng điểm làm key trong `HashMap` hay cache có thể tìm không ra nữa.",
            "### 5. Checked exception (exception phải khai báo hoặc bắt) hẹp hơn hoặc bằng",
            "```java\nclass ReaderBase {\n    void read() throws java.io.IOException {}\n}\nclass FileReaderChild extends ReaderBase {\n    @Override void read() throws java.io.FileNotFoundException {}\n}",
            "- Cha `read() throws IOException`, con được ném `FileNotFoundException` vì đây là class con của `IOException`.",
            "- Con ném `Exception` rộng hơn thì compiler từ chối. Kết quả `javac` đã có trong bài cũ: `read() in C1 cannot override read() in P1; overridden method does not throw Exception`.",
            "- Quy tắc này dựa trên checked exception; xem bài Exception.",
            "### 6. Covariant return (kiểu trả về hẹp hơn)",
            "```java\nclass Value {\n    Object get() { return \"value\"; }\n}\nclass TextValue extends Value {\n    @Override String get() { return \"value\"; }\n}",
            "- **{{covariant|Kiểu trả về hẹp hơn}}:** cha `Object get()`, con override thành `String get()` là hợp lệ.",
            "- Cha `String get()` mà con trả `Object` thì compiler từ chối. Kết quả `javac` đã có trong bài cũ: `get() in C2 cannot override get() in P2; return type Object is not compatible with String`.",
            "### Cách thư viện xử lý danh sách chỉ đọc",
            "| Nền tảng | Cách xử lý |\n|---|---|\n| JDK | Thoả hiệp: `unmodifiableList().add()` ném lỗi |\n| Kotlin | Tách `List` và `MutableList` ngay trong hệ thống kiểu |",
          ],
          quiz: {
            question: "Quy tắc Liskov nào được compiler Java kiểm tra giúp bạn?",
            options: [
              "Đầu vào không chặt hơn",
              "Checked exception hẹp hơn hoặc bằng, và kiểu trả về hẹp hơn",
              "Giữ invariant của class cha",
              "History constraint",
            ],
            answer: 1,
            explain: "Đã thử trên JDK 21: ném `Exception` rộng hơn, hay trả `Object` thay cho `String`, đều báo \"cannot override\". Bốn quy tắc còn lại là lời hứa về hành vi, compiler không bắt được.",
          },
        },
      ],
    },
    {
      id: "isp",
      title: "I: Interface Segregation, interface nhỏ theo vai trò",
      scene: "isp",
      intro: [
        "**ISP (Interface Segregation, phân tách interface) chia interface theo vai trò để client (code sử dụng interface) không bị ép phụ thuộc method nó không dùng.**",
        "LSP nhìn từ phía class con. ISP nhìn từ phía interface: có đang ép class hứa những việc nó không làm được không?",
        "### Ví dụ: Robot bị ép ăn",
        "```java\ninterface FatWorker {\n    void work();\n    void eat();\n}\nclass Robot implements FatWorker {\n    public void work() { System.out.println(\"Working\"); }\n    public void eat() { throw new UnsupportedOperationException(); }\n}",
        "`FatWorker` có cả `work()` và `eat()`. Thêm `Robot` thì bị ép có `eat()`, dù robot không ăn, nên cách viết này phải ném lỗi.",
        "### Tách theo vai trò làm việc và ăn",
        "```java\ninterface Workable {\n    void work();\n}\ninterface Eatable {\n    void eat();\n}\nclass Robot implements Workable {\n    public void work() { System.out.println(\"Working\"); }\n}",
        "| Cách viết | Hợp đồng Robot phải nhận |\n|---|---|\n| `FatWorker` | Cả `work()` và `eat()`, kể cả việc không làm được |\n| `Workable` và `Eatable` | Chỉ `Workable`, không còn bị ép có `eat()` |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> ISP nói client không nên phụ thuộc method nó không dùng. Tôi chia interface theo vai trò thay vì gom mọi hành vi vào một interface béo. FatWorker ép Robot có eat dù robot không ăn, dẫn tới method ném lỗi. Tách Workable và Eatable thì Robot chỉ nhận hợp đồng làm việc.",
      ],
      widget: "isp",
      widgetTitle: "Thêm Robot vào hệ thống",
      after: [
        "Tự hỏi: \"có client nào dùng **mọi** method của interface này không?\" Đừng tách mỗi method một interface (interface explosion): tách theo vai trò, và dùng `default` method khi muốn thêm hành vi mà không ép class cũ.",
      ],
      trap: {
      title: "Mỗi method một interface",
      text: "Tách quá tay dẫn tới interface explosion. Tách theo vai trò mà client thật sự cần, và hỏi: \"có client nào dùng mọi method của interface này không?\".",
    },
    quiz: {
        question: "Tách một interface 10 method thành 10 interface, mỗi cái 1 method. Nhận xét nào đúng?",
        options: [
          "Đúng ISP nhất, càng nhỏ càng tốt",
          "Quá tay: dẫn tới interface explosion. Nên tách theo vai trò client cần",
          "Sai vì interface chỉ được có một method",
          "Đúng, vì Spring yêu cầu như vậy",
        ],
        answer: 1,
        explain: "ISP là tách theo nhu cầu của client, không phải theo từng method. Nhiều interface một method làm code khó theo dõi.",
      },
    },
    {
      id: "dip",
      title: "D: Dependency Inversion, phụ thuộc interface, không phụ thuộc class cụ thể",
      scene: "dip",
      intro: [
        "**DIP (Dependency Inversion, đảo ngược phụ thuộc) là nguyên tắc để nghiệp vụ và hạ tầng cùng phụ thuộc abstraction (hợp đồng trừu tượng), thay vì buộc nghiệp vụ vào chi tiết database hay email.**",
        "Interface đã nhỏ và đúng vai trò. DIP trả lời câu hỏi cuối: ai định nghĩa interface, ai phụ thuộc vào ai?",
        "### Ví dụ: OrderService tự tạo repository cụ thể",
        "```java\nimport org.springframework.jdbc.core.JdbcTemplate;\n\nclass MySqlOrderRepository {\n    private final JdbcTemplate jdbc;\n    MySqlOrderRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }\n    void save(String id) {\n        jdbc.update(\"INSERT INTO orders(id) VALUES (?)\", id);\n    }\n}\nclass OrderService {\n    private final MySqlOrderRepository repository;\n    OrderService(JdbcTemplate jdbc) {\n        repository = new MySqlOrderRepository(jdbc);\n    }\n    void placeOrder(String id) { repository.save(id); }\n}",
        "Dấu hiệu là `new MySqlOrderRepository()` nằm trong `OrderService`. Khi module (khối code) cấp cao chứa nghiệp vụ gọi thẳng module cấp thấp này, nghiệp vụ phụ thuộc vào chi tiết lưu trữ.",
        "### Nhận interface qua constructor",
        "```java\ninterface OrderRepository {\n    void save(String orderId);\n}\nclass OrderService {\n    private final OrderRepository repository;\n\n    OrderService(OrderRepository repository) {\n        this.repository = repository;\n    }\n\n    void placeOrder(String orderId) {\n        repository.save(orderId);\n    }\n}",
        "- Module cấp cao định nghĩa `OrderRepository` theo nhu cầu nghiệp vụ của nó.",
        "- Module cấp thấp `MySqlOrderRepository` implement (hiện thực) interface đó.",
        "| Cách viết | Hướng phụ thuộc |\n|---|---|\n| Gọi thẳng class cụ thể | `OrderService` cấp cao phụ thuộc `MySqlOrderRepository` cấp thấp |\n| DIP | Hạ tầng cấp thấp phụ thuộc interface do module cấp cao định nghĩa |",
        "Chữ inversion (đảo ngược) nói về hướng phụ thuộc: module cấp thấp giờ phụ thuộc về phía hợp đồng của module cấp cao, ngược với trước.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> DIP yêu cầu nghiệp vụ và hạ tầng phụ thuộc abstraction, không buộc nghiệp vụ vào chi tiết. OrderService tự new MySqlOrderRepository thì phụ thuộc trực tiếp vào hạ tầng. Tôi để module nghiệp vụ định nghĩa OrderRepository, nhận nó qua constructor, còn module hạ tầng implement interface đó. Hướng phụ thuộc của hạ tầng quay về hợp đồng phía nghiệp vụ, đó là ý nghĩa đảo ngược.",
      ],
      widget: "dip",
      widgetTitle: "Đổi database và viết test",
      after: [
        "**DIP** là nguyên tắc. **DI** là kỹ thuật tiêm dependency. **IoC** là việc Spring nắm quyền tạo và nối object ({{hollywood}}).",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Module cấp cao định nghĩa interface theo nhu cầu của nó → module cấp thấp implement interface đó → mũi tên phụ thuộc đổi chiều, đổi database không phải sửa `OrderService`.",
        ],
      },
    quiz: {
        question: "Câu nào phân biệt đúng DIP, DI và IoC?",
        options: [
          "Ba thứ này giống hệt nhau",
          "DIP là nguyên tắc, DI là kỹ thuật tiêm dependency, IoC là việc framework (Spring) kiểm soát việc tạo và nối object",
          "DIP là framework, DI là nguyên tắc, IoC là kỹ thuật",
          "IoC chỉ dùng được với `@Autowired` trên field",
        ],
        answer: 1,
        explain: "DIP (nguyên tắc) được thực hiện bằng DI (kỹ thuật), và IoC container như Spring tự động hoá việc tiêm.",
      },
      parts: [
        {
          id: "dip-history",
          title: "Vì sao có OrderServiceImpl?",
          scene: "dip-history",
          intro: [
            "**Proxy (object bọc ngoài) là object Spring đặt trước bean thật để chen xử lý như mở và đóng transaction quanh method.**",
            "### Ví dụ: transaction quanh method service",
            "```java\nimport org.springframework.jdbc.core.JdbcTemplate;\nimport org.springframework.stereotype.Service;\nimport org.springframework.transaction.annotation.Transactional;\n\n@Service\nclass OrderService {\n    private final JdbcTemplate jdbc;\n\n    OrderService(JdbcTemplate jdbc) { this.jdbc = jdbc; }\n\n    @Transactional\n    public void save(String id) {\n        jdbc.update(\"INSERT INTO orders(id) VALUES (?)\", id);\n    }\n}",
            "Lời gọi từ bên ngoài tới bean đi qua proxy trước khi tới bean thật. Nhờ vậy Spring bao quanh method bằng việc mở và đóng transaction (giao dịch) khi dùng `@Transactional`.",
            "### Vì sao dự án cũ có OrderService và OrderServiceImpl?",
            "| Bối cảnh | Cách tạo proxy | Hệ quả |\n|---|---|---|\n| Spring 1.x và 2.x, bean có interface | Mặc định {{jdk-proxy|JDK proxy}}, chỉ proxy qua interface | Cặp `OrderService` và `OrderServiceImpl` trở thành quy ước |\n| Spring cũ muốn proxy thẳng class | Bật `proxyTargetClass=true`, dùng {{cglib|CGLIB}} | Interface không phải bắt buộc |\n| Spring Boot hiện nay | Mặc định CGLIB, proxy thẳng class thường | Không cần interface chỉ để có proxy |",
            "### Khi nào tách interface?",
            "- Có implementation (bản hiện thực) thứ hai thật.",
            "- Cần mock (đối tượng thay thế khi test).",
            "- Cần ranh giới giữa module.",
          ],
          trap: {
          title: "Interface cho mọi service",
          text: "Chỉ có một implementation và không ai thay thì interface chỉ tăng số file (YAGNI). Dùng khi cần thay thế, mock, hoặc có nhiều implementation.",
        },
          quiz: {
            question: "Vì sao nhiều dự án Spring cũ có `OrderServiceImpl` cho mọi service?",
            options: [
              "Vì proxy mặc định thời đó là JDK proxy, loại chỉ proxy được qua interface",
              "Vì Java bắt buộc mỗi class có interface",
              "Vì CGLIB không hỗ trợ class",
              "Vì Lombok yêu cầu",
            ],
            answer: 0,
            explain: "Spring 1.x và 2.x mặc định dùng JDK dynamic proxy cho AOP và transaction, nên viết interface cho mọi bean thành quy ước (proxy class bằng CGLIB vẫn bật được qua proxyTargetClass=true). Nay Spring Boot mặc định CGLIB, nên interface chỉ có một implementation không còn cần.",
          },
        },
      ],
    },
    {
      id: "playbook",
      title: "Bảng nhớ và các bẫy khi phỏng vấn",
      scene: "playbook",
      intro: [
        "**Bảng nhớ SOLID giúp chọn nguyên tắc đúng chỗ và giải thích khi nào không nên áp dụng, thay vì chỉ thuộc định nghĩa.**",
        "Bấm từng dòng bên dưới để xem câu nên nói ra miệng. Người phỏng vấn senior thường hỏi: **\"Khi nào bạn không áp dụng nó?\"**",
        "### Bẫy hay gặp",
        "- **Interface cho mọi service:** xem lý do lịch sử và lúc thật sự cần interface ở phần \"Vì sao có OrderServiceImpl?\" bên trên.",
        "- **Tách SRP quá nhỏ:** một thao tác nghiệp vụ bị trải ra quá nhiều class.",
        "- **DRY (không lặp lại) máy móc:** hai đoạn giống nhau chỉ vì tình cờ thì để lặp còn hơn gộp.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Khi áp dụng SOLID, tôi cũng giải thích khi nào không nên áp dụng. Tôi không tạo interface cho mọi service chỉ vì quy ước lịch sử. Tôi tránh tách SRP quá nhỏ khiến một thao tác nghiệp vụ trải qua quá nhiều class. Hai đoạn code giống nhau tình cờ thì tôi để lặp thay vì gộp theo DRY máy móc.",
      ],
      widget: "solid-cheatsheet",
      widgetTitle: "Bảng nhớ SOLID và câu nói mẫu",
      quiz: {
        question: "Người phỏng vấn hỏi: \"Em có tạo interface cho mọi service không?\". Câu trả lời tốt nhất?",
        options: [
          "Có, để luôn tuân thủ DIP",
          "Không phải lúc nào cũng vậy: chỉ khi có nhiều implementation hoặc cần thay thế/mock; còn lại giữ đơn giản theo YAGNI",
          "Không, vì interface làm chương trình chạy chậm",
          "Có, vì Spring bắt buộc",
        ],
        answer: 1,
        explain: "Nguyên tắc là kinh nghiệm, cần cân nhắc đánh đổi. Interface thừa chỉ làm tăng số file mà không giảm rủi ro thay đổi.",
      },
    },
    {
      id: "interview",
      senior: true,
      title: "Trả lời như senior",
      scene: "interview",
      intro: [
        "**Trả lời như senior là giải thích cách cân nhắc chỗ cần tách và chỗ cần giữ đơn giản, vì người phỏng vấn chấm quyết định chứ không chỉ tên nguyên tắc.**",
        "### Ví dụ: chọn ranh giới cho đơn hàng",
        "| Cách nghĩ | Quyết định |\n|---|---|\n| Junior áp dụng máy móc | Tạo interface cho mọi thứ |\n| Senior tách đúng chỗ | `Order` tự giữ quy tắc, tách `OrderRepository` vì nơi lưu có thể đổi |",
        "### Khi được hỏi: nếu sau này cần X thì sao?",
        "- **OCP:** thiết kế để thêm X không phải sửa code cũ.",
        "- **YAGNI (chưa cần thì chưa làm):** chưa làm X khi chưa có yêu cầu, theo {{yagni}}.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi tách đúng chỗ thay vì tạo interface cho mọi thứ. Order tự giữ quy tắc nghiệp vụ, còn OrderRepository tách vì nơi lưu có thể đổi. Nếu sau này cần X, tôi thiết kế để có thể thêm X mà không sửa code cũ theo OCP. Nhưng tôi chưa làm X khi chưa có yêu cầu, theo YAGNI.",
      ],
      quiz: {
        question: "Người phỏng vấn hỏi: \"Nếu sau này cần hỗ trợ X thì sao?\". Câu trả lời tốt?",
        options: [
          "Em làm luôn X cho chắc",
          "Em thiết kế để thêm X không phải sửa code cũ, nhưng chưa làm X vì chưa có trong yêu cầu",
          "Em sẽ không hỗ trợ X",
          "Em viết sẵn mọi interface có thể cần",
        ],
        answer: 1,
        explain: "Đó là OCP (dễ thêm sau) cộng YAGNI (chưa làm bây giờ).",
      },
    },
  ],
  cards: [
    { q: "SOLID gồm những nguyên tắc nào?", a: "Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion. Đây là kinh nghiệm thiết kế, không phải luật bắt buộc." },
    { q: "SRP: làm sao biết class có nhiều hơn một trách nhiệm?", a: "Hỏi \"ai sẽ yêu cầu sửa class này?\". Nếu có nhiều hơn một bên (kế toán, marketing, DBA) thì có nhiều lý do thay đổi và nên tách." },
    { q: "OCP: dấu hiệu vi phạm và cách sửa?", a: "Chuỗi `if / else` hoặc `switch` theo loại cứ dài thêm. Sửa bằng Strategy hay polymorphism: thêm class mới mà không sửa code cũ." },
    { q: "LSP: dấu hiệu vi phạm?", a: "Override ném `UnsupportedOperationException`, hoặc phải `instanceof` và ép kiểu trước khi dùng. Class con không thay được class cha." },
    { q: "ISP: dấu hiệu vi phạm và cách sửa?", a: "Có method chỉ để ném `UnsupportedOperationException`. Tách interface theo vai trò client cần, nhưng không tách mỗi method một interface." },
    { q: "DIP, DI, IoC khác nhau thế nào?", a: "DIP là nguyên tắc: phụ thuộc abstraction. DI là kỹ thuật tiêm dependency để đạt DIP. IoC là việc framework như Spring nắm quyền tạo và nối object." },
    { q: "LSP đầy đủ gồm những quy tắc nào?", a: "Đầu vào không chặt hơn, kết quả không yếu hơn, giữ invariant của cha, không thêm thay đổi trạng thái mà cha không cho (history constraint), checked exception hẹp hơn hoặc bằng, kiểu trả về hẹp hơn hoặc bằng. Compiler chỉ kiểm tra hai quy tắc cuối." },
    { q: "Vì sao có thói quen OrderService + OrderServiceImpl?", a: "Spring 1.x và 2.x mặc định dùng JDK dynamic proxy, loại chỉ proxy được qua interface, nên viết interface thành quy ước (dù CGLIB đã bật được qua proxyTargetClass). Nay Boot mặc định CGLIB, proxy được class thường, nên interface một implementation không còn cần. Tách khi có implementation thứ hai hoặc ranh giới module." },
    { q: "\"Nếu sau này cần X thì sao?\" trả lời thế nào?", a: "Thiết kế để thêm X không phải sửa code cũ (OCP), nhưng chưa làm X vì chưa có trong yêu cầu (YAGNI)." },
    { q: "Khi nào không nên áp dụng SOLID máy móc?", a: "Khi chưa có nhu cầu thật: interface cho mọi service, tách SRP quá nhỏ, hay DRY cho code chỉ trùng ngẫu nhiên. Áp dụng khi thấy dấu hiệu, chờ tới lần thứ ba." },
  ],
  modelAnswer:
    "SOLID là 5 nguyên tắc thiết kế hướng đối tượng. SRP: một class chỉ có một lý do thay đổi, tức một bên yêu cầu sửa nó, ví dụ không để tính giá, gửi email và lưu DB trong một class. OCP: thêm tính năng bằng class mới thay vì sửa code đang chạy, thường dùng Strategy thay cho chuỗi if/else, nhưng em chờ tới lần thứ ba mới tách. LSP: class con phải thay được class cha, nên override ném UnsupportedOperationException là dấu hiệu sai. ISP: chia interface nhỏ theo vai trò client cần, tránh ép phụ thuộc method không dùng. DIP: service phụ thuộc interface, nhận qua constructor, nên đổi database hay viết unit test không sửa service; DIP là nguyên tắc, DI là kỹ thuật, IoC là việc Spring giữ quyền tạo object. Em coi đây là kinh nghiệm chứ không phải luật, và tránh over-engineering như interface cho mọi class.",
};
