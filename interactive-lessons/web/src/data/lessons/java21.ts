import timeline from "../timelines/java21.json";
import type { Lesson, Scene } from "../types";
import { ask, ok, way } from "./pattern-kit";

// Every Java output and compiler message quoted below was produced by JDK 21 (java / javac).
export const java21: Lesson = {
  slug: "java21",
  crumb: "Java 17 & 21",
  // Per-scene clips cut by `video-kit/pipeline.py <project> publish`, which also rewrites videoVersion.
  videoDir: "/videos/java-17-21",
  videoVersion: "75683167",
  scenes: timeline as Scene[],
  title: "Java 17 & 21: record, sealed, pattern matching, virtual threads",
  subtitle:
    "Bản đồ các bản LTS, var và text block, record sinh ra gì và dùng ở đâu trong Spring, sealed đóng hệ phân cấp, switch expression, pattern matching cho switch, Sequenced Collections và virtual threads.",
  openingQuiz: {
    question: "sealed interface Shape permits Circle, Square, Rect. switch (shape) có case cho cả 3 loại, không có default. Thêm Triangle vào permits mà không sửa switch thì sao?",
    options: [
      "Chạy bình thường, Triangle trả về 0",
      "Lỗi biên dịch: the switch expression does not cover all possible input values",
      "Ném MatchException lúc chạy",
      "Compile được nhưng có warning",
    ],
    answer: 1,
    explain:
      "Shape là sealed nên compiler biết đủ các loại và kiểm tra switch đã phủ hết. Đã biên dịch thật với javac 21: báo đúng lỗi này. Nếu có default thì lại compile được và Triangle âm thầm rơi vào default.",
  },
  roadmap: [
    "Chặng 1: bản đồ phiên bản LTS, var, text block.",
    "Chặng 2: record sinh ra gì, compact constructor, dùng record ở đâu trong dự án Spring.",
    "Chặng 3: sealed, switch expression, pattern matching cho switch; Sequenced Collections và virtual threads.",
  ],
  sections: [
    {
      id: "versions",
      title: "Phần 1: Bản đồ phiên bản",
      scene: "lts",
      intro: [
        "LTS (Long-Term Support) là các bản được hỗ trợ dài hạn, và doanh nghiệp gần như chỉ dùng LTS: **8, 11, 17, 21, 25**. Spring Boot 3 yêu cầu tối thiểu Java 17.",
        "Các tính năng theo phiên bản:",
        "- **Java 10**: `var`.",
        "- **Java 14**: switch expression.",
        "- **Java 15**: text block.",
        "- **Java 16**: record và pattern matching `instanceof`.",
        "- **Java 17**: `sealed`, tính năng chính của bản LTS mà Spring Boot 3 đòi.",
        "- **Java 21**: virtual threads, pattern matching cho switch, record pattern và Sequenced Collections.",
      ],
      widget: "java-version",
      widgetTitle: "Tính năng này có từ bản nào?",
      quiz: {
        question: "Spring Boot 3 yêu cầu tối thiểu Java bản nào?",
        options: ["8", "11", "17", "21"],
        answer: 2,
        explain: "Spring Boot 3 (và Spring Framework 6) cần Java 17 trở lên, nên record, sealed, switch expression xuất hiện trong code hằng ngày.",
      },
      parts: [
        {
          id: "java-8-11",
          title: "Java 8 và Java 11 có gì mới",
          intro: [
            "Bản đồ ở trên bắt đầu từ Java 10. Nhưng rất nhiều dự án vẫn chạy Java 8 hoặc 11, và câu \"Java 8 có gì mới? Java 11 thêm gì?\" xuất hiện trong rất nhiều buổi phỏng vấn. Trả lời được bằng 4 tới 5 ý mỗi bản là đủ.",
            "**Java 8 (2014)**, bản đổi cách viết Java nhiều nhất:",
            "- **Lambda và functional interface**: truyền hành vi như một giá trị, `s -> s.length() > 2`.",
            "- **Stream API**: lọc, biến đổi, gom nhóm collection theo kiểu khai báo.",
            "- **`Optional`**: nói rõ \"có thể không có giá trị\" thay vì trả `null`.",
            "- **Method `default` và `static` trong interface**: thêm method vào interface mà không làm hỏng các class đang implement.",
            "- **`java.time`** (`LocalDate`, `Instant`...) thay `Date`/`Calendar`; **`CompletableFuture`**; và **Metaspace** thay PermGen.",
            "**Java 11 (2018)**, bản LTS tiếp theo:",
            "- **Method mới của `String`**: `isBlank()`, `strip()`, `repeat()`, `lines()`.",
            "- **`var` trong tham số lambda**: `(var x, var y) -> x + y`, để gắn được annotation lên tham số.",
            "- **`HttpClient` chuẩn** (`java.net.http`), hỗ trợ HTTP/2 và gọi bất đồng bộ.",
            "- **`Files.readString` / `writeString`**, và chạy thẳng file nguồn `java Hello.java`.",
            "- **Bỏ bớt**: các module Java EE như JAXB bị gỡ khỏi JDK, Oracle không phát hành JRE riêng nữa.",
            "Giữa hai bản: Java 9 thêm module và `List.of`, Java 10 thêm `var` cho biến local và `List.copyOf`.",
          ],
          widgetTitle: "Chạy thử vài tính năng của Java 8 và 11",
          compare: [
            way(
              "Java 8",
              `List<String> names = List.of("an", "binh", "chi");   // List.of có từ Java 9
names.stream()
     .filter(s -> s.length() > 2)
     .map(String::toUpperCase)
     .collect(Collectors.toList());
Optional.ofNullable(null).orElse("không có");`,
              [
                ask("Stream lọc tên dài hơn 2 ký tự rồi viết hoa", ok("Đã chạy: `[BINH, CHI]`.")),
                ask("`Optional.ofNullable(null).orElse(...)`", ok("Đã chạy: `không có`, không cần `if (x == null)`.")),
              ],
              "Lambda, Stream và Optional là ba ý phải nói khi được hỏi về Java 8.",
            ),
            way(
              "Java 11",
              `"  ".isBlank();  "  hi  ".strip();  "ab".repeat(3);  "a\\nb\\nc".lines().count();
BiFunction<Integer, Integer, Integer> add = (var x, var y) -> x + y;

// file Hello.java, chạy không cần javac:
java Hello.java`,
              [
                ask("Bốn method mới của String", ok("Đã chạy: `true`, `[hi]`, `ababab`, `3`.")),
                ask("Lambda với `var`", ok("Đã chạy: `add.apply(2, 3)` ra `5`.")),
                ask("`java Hello.java`", ok("Đã chạy: in kết quả ngay, `java` tự biên dịch file nguồn trong bộ nhớ.")),
              ],
              "Java 11 chủ yếu là tiện ích nhỏ và dọn dẹp, cộng `HttpClient` chuẩn.",
            ),
          ],
          takeaway: {
            lines: [
              "Java 8: lambda, Stream, Optional, default method, java.time. Java 11: method mới của String, `var` trong lambda, `HttpClient`, chạy thẳng file `.java`.",
            ],
          },
          quiz: {
            question: "Tính năng nào **không** có từ Java 8?",
            options: ["Stream API", "Optional", "Method default trong interface", "`String.isBlank()`"],
            answer: 3,
            explain: "`isBlank()`, `strip()`, `repeat()` và `lines()` được thêm vào `String` ở Java 11. Ba đáp án còn lại là các tính năng chính của Java 8.",
          },
        },
      ],
    },
    {
      id: "var-textblock",
      title: "Phần 2: var và text block",
      scene: "var",
      intro: [
        "`var` để compiler tự suy kiểu từ vế phải, nhưng kiểu vẫn được xác định lúc compile: bytecode y hệt khi viết kiểu đầy đủ. Chỉ dùng cho biến local có khởi tạo ngay; không dùng cho field, tham số hay kiểu trả về. Nên dùng khi kiểu đã hiển nhiên từ vế phải.",
        "Text block (`\"\"\"...\"\"\"`) viết chuỗi nhiều dòng không cần `\\n` và `+`; phần thụt lề chung tự bị loại bỏ. Hợp cho JSON trong test, câu SQL dài.",
      ],
      widget: "var-check",
      widgetTitle: "Dòng nào compile được?",
      quiz: {
        question: "var n = 10; n = \"ten\"; thì sao?",
        options: ["Chạy được, n thành String", "Lỗi biên dịch: incompatible types: String cannot be converted to int", "Lỗi lúc chạy ClassCastException", "Warning"],
        answer: 1,
        explain: "var không làm Java thành kiểu động: n được suy là int ngay lúc compile. javac báo đúng câu này.",
      },
    },
    {
      id: "record",
      title: "Phần 3: record",
      scene: "record",
      intro: [
        "Bạn đã bao giờ viết một class **chỉ để cầm dữ liệu** chưa? Ví dụ một khoản tiền gồm số tiền và loại tiền.",
        "Trước Java 16, class đó dài khoảng 40 dòng, và bạn phải tự viết từng thứ:",
        "- Hai field `private final`: `amount` và `currency`.",
        "- Một constructor nhận hai giá trị đó.",
        "- Hai getter: `getAmount()` và `getCurrency()`.",
        "- `equals`, `hashCode`, `toString`: so sánh và in từng field.",
        "Toàn việc lặp lại, dễ gõ sai, và quên `hashCode` là lỗi kinh điển (xem bài equals và hashCode).",
        "**record** giải quyết bằng cách để compiler viết hộ. Bạn chỉ khai báo dữ liệu cần giữ:",
        "`public record Money(BigDecimal amount, String currency) {}`",
        "Từ đúng một dòng đó, compiler sinh sẵn:",
        "- **Field `private final`** cho từng thành phần (gọi là component).",
        "- **Constructor** nhận đủ các component.",
        "- **Accessor** `amount()` và `currency()`: lấy giá trị ra, tên trùng tên component, **không có tiền tố `get`**.",
        "- **`equals`, `hashCode`, `toString`** dựa trên **mọi** field: hai `Money` bằng nhau khi **từng component** bằng nhau theo quy tắc `equals` của kiểu component đó. Hai `Money(100, \"VND\")` giống hệt thì bằng nhau, và in ra dạng `Money[amount=100, currency=VND]`. Nhưng `BigDecimal.equals` còn so cả scale: đã chạy trên JDK 21, `new Money(new BigDecimal(\"2.0\"), \"VND\").equals(new Money(new BigDecimal(\"2.00\"), \"VND\"))` trả `false`, dù hai số bằng nhau về giá trị (`compareTo` ra 0).",
        "Cách nghĩ dễ nhất: record giống một **phiếu thông tin đã điền xong**. Đã điền thì không sửa, chỉ đọc và so sánh. Vì vậy record **không có setter**. Muốn đổi thì tạo record mới: `new Money(newAmount, m.currency())`.",
        "Muốn chặn dữ liệu sai (ví dụ số tiền âm), viết **compact constructor**: là constructor **không có dấu ngoặc tham số**, code trong đó chạy trước khi giá trị được gán vào field. Ví dụ `public Money { if (amount.signum() < 0) throw new IllegalArgumentException(\"amount < 0\"); }`. Cũng chuẩn hoá được ngay trong đó, ví dụ `currency = currency.toUpperCase();`: gán lại tham số, record tự gán vào field sau.",
        "Giới hạn cần nhớ: record là `final` và tự kế thừa `java.lang.Record`, nên **không `extends` class khác** và không ai kế thừa nó. Vẫn `implements` interface, thêm method thường và `static` được. Không thêm được field ngoài các component.",
        "Hợp với dữ liệu chỉ để mang đi: DTO, kết quả trả về, key của `Map`. **Không hợp với entity JPA**, vì entity cần field đổi được và constructor không tham số. Phần 4 nói kỹ chỗ dùng trong dự án Spring.",
      ],
      trap: {
        title: "Record bất biến nông",
        text: "Record chỉ khoá **tham chiếu** của field, không khoá nội dung bên trong. Với `record Team(List<String> members)`, nếu truyền vào một `ArrayList` thì ai đó vẫn gọi được `team.members().add(\"x\")` và đổi nội dung. Cách chặn: trong compact constructor viết `members = List.copyOf(members);` để giữ một bản sao không sửa được.",
      },
      takeaway: {
        lines: [
          "record = class chỉ để cầm dữ liệu, compiler viết hộ field, constructor, accessor, equals, hashCode, toString.",
          "Accessor không có `get`. Không có setter. Muốn đổi thì tạo record mới.",
        ],
      },
      predict: {
        question: "Tạo hai object riêng: `new Money(new BigDecimal(\"100\"), \"VND\")`. `m.equals(other)` ra gì?",
        options: ["true", "false, vì là hai object khác nhau", "Lỗi biên dịch, record không có equals", "false, trừ khi tự override equals"],
        answer: 0,
        explain: "Record sinh sẵn `equals` và `hashCode` so theo giá trị của mọi field, nên hai object cùng dữ liệu là bằng nhau. Đây đúng là thứ bài equals và hashCode bảo phải tự viết cho class thường.",
      },
      widget: "record-play",
      widgetTitle: "Thử record Money",
      quiz: {
        question: "Accessor của record Money(BigDecimal amount, String currency) là gì?",
        options: ["getAmount()", "amount()", "amount (field public)", "Không có, phải tự viết"],
        answer: 1,
        explain: "Accessor trùng tên component. Gọi m.getAmount() là lỗi biên dịch cannot find symbol.",
      },
    },
    {
      id: "record-spring",
      title: "Phần 4: Dùng record ở đâu trong dự án Spring",
      scene: "where",
      intro: [
        "Phần 3 cho biết record sinh ra gì. Câu hỏi thực tế hơn: đặt nó ở đâu trong dự án Spring? Nên dùng cho:",
        "- **DTO request/response** của REST API (Jackson hỗ trợ record từ 2.12).",
        "- **Projection** trong Spring Data JPA: query chỉ lấy vài cột, ví dụ id và tên, và đổ thẳng vào một record thay vì cả entity.",
        "- **`@ConfigurationProperties`**: class đọc một nhóm cấu hình như `app.mail.*` từ `application.yml`.",
        "- **Value object** như `Money`, `Address`.",
        "Không dùng làm JPA entity: Hibernate cần constructor rỗng, field sửa được, và cần tạo **proxy** cho lazy loading. Proxy là một class con do Hibernate sinh ra lúc chạy, đứng thay entity thật và chỉ query database khi bạn đọc tới dữ liệu. Muốn sinh class con thì class gốc không được `final`, trong khi record là final với field final. Record thay được Lombok `@Data` cho class dữ liệu immutable; Lombok vẫn hữu ích cho `@Builder`, `@Slf4j`, `@RequiredArgsConstructor`.",
      ],
      quiz: {
        question: "Vì sao record không làm được JPA entity?",
        options: [
          "Vì record không có annotation",
          "Vì Hibernate cần constructor rỗng, field sửa được và proxy kế thừa class, mà record là final với field final",
          "Vì record không có equals",
          "Vì JPA chỉ hỗ trợ Java 8",
        ],
        answer: 1,
        explain: "Entity có vòng đời được Hibernate quản lý (tạo rỗng rồi set field, lazy proxy). Record là data carrier bất biến, hợp cho DTO và projection hơn.",
      },
    },
    {
      id: "sealed",
      title: "Phần 5: sealed",
      scene: "sealed",
      intro: [
        "`sealed interface Shape permits Circle, Square, Rect` liệt kê chính xác những class được kế thừa: hệ phân cấp bị đóng lại. Class không có trong `permits` mà cố implement là lỗi: `class is not allowed to extend sealed class: Shape (as it is not listed in its 'permits' clause)`.",
        "Class con phải là `final`, `sealed` hoặc `non-sealed`; record mặc định đã final. Use case: kết quả thanh toán `sealed interface PaymentResult permits Success, Failed, Pending`, trạng thái đơn hàng, các loại event.",
        "**Vì sao lại muốn đóng?** Với những thứ như kết quả thanh toán, tập trạng thái là cố định theo nghiệp vụ: chỉ có Success, Failed, Pending. Khi danh sách đã đóng, compiler **biết đủ mọi loại con**. Nhờ vậy khi bạn `switch` trên `PaymentResult`, compiler kiểm tra được bạn đã xử lý hết các loại chưa (gọi là switch **exhaustive**, tức đầy đủ), và báo lỗi biên dịch nếu thiếu. Phần 7 sẽ cho chạy thử điều này.",
        "Đây là sự đánh đổi với nguyên tắc Open/Closed của SOLID: sealed không cho người khác thêm loại mới từ bên ngoài, đổi lại mọi chỗ xử lý đều được compiler kiểm tra đủ.",
      ],
      quiz: {
        question: "Lợi ích lớn nhất của sealed khi kết hợp với switch là gì?",
        options: [
          "Chạy nhanh hơn",
          "Compiler biết đủ các loại con nên kiểm tra được switch đã phủ hết các case",
          "Không cần viết class con",
          "Cho phép đa kế thừa",
        ],
        answer: 1,
        explain: "Thêm một loại mới mà quên xử lý thì lỗi biên dịch ngay, thay vì lỗi lúc chạy.",
      },
    },
    {
      id: "switch",
      title: "Phần 6: switch hiện đại",
      scene: "switch",
      intro: [
        "Switch kiểu cũ dùng `case \"SAT\":` và có **fall-through**: chạy xong một case mà không có `break` thì chạy tiếp xuống case bên dưới. Ví dụ `int h = 8; switch (day) { case \"SAT\": h = 0; case \"FRI\": h = 6; }` (quên `break`). Đã chạy: với \"SAT\" thì `h` là 6 chứ không phải 0.",
        "Switch expression (Java 14) sửa các điểm đó:",
        "- **Trả về giá trị**: dùng được ngay sau `return` hay phép gán.",
        "- **Mũi tên `->`**: không fall-through.",
        "- **Gộp nhãn**: nhiều nhãn cách nhau bằng dấu phẩy.",
        "- **`yield`**: trả giá trị khi một case có nhiều lệnh.",
        "Ví dụ `return switch (day) { case \"SAT\", \"SUN\" -> 0; case \"FRI\" -> { int base = 8; yield base - 2; } default -> 8; };`. Đã chạy: `hours(\"SAT\")` ra 0, `hours(\"FRI\")` ra 6, `hours(\"MON\")` ra 8.",
      ],
      quiz: {
        question: "yield dùng khi nào?",
        options: [
          "Để thoát vòng lặp",
          "Để trả giá trị từ một case có nhiều lệnh trong switch expression",
          "Để nhường thread",
          "Thay cho return trong lambda",
        ],
        answer: 1,
        explain: "case \"X\" -> giá trị dùng cho một biểu thức; khi cần một khối nhiều lệnh thì trả giá trị bằng yield.",
      },
    },
    {
      id: "pattern-switch",
      title: "Phần 7: Pattern matching cho switch",
      scene: "pattern",
      intro: [
        "Ta vừa thấy switch expression trả về giá trị. Java 21 cho switch kiểm tra được cả kiểu của object, giống `instanceof` kiểu mới (Java 16) kiểm tra và ép kiểu trong một bước: `if (obj instanceof String s && s.length() > 3)` in `HELLO` khi `obj` là \"HELLO\".",
        "Ví dụ với hệ hình dạng đóng (sealed, Phần 5):",
        "- `sealed interface Shape permits Circle, Square, Rect {}`",
        "- `record Circle(double radius) implements Shape {}`",
        "- `record Square(double side) implements Shape {}`",
        "- `record Rect(double w, double h) implements Shape {}`",
        "Trong switch: `case Circle c ->` ép kiểu và đặt tên `c`; record pattern `case Rect(double w, double h) ->` tách luôn hai field; `when` thêm điều kiện, ví dụ `case Rect(double w, double h) when w == h -> \"chữ nhật vuông\"` đặt trước `case Rect(double w, double h) -> \"chữ nhật\"`. Đã chạy: `Rect(2, 3)` ra \"chữ nhật 6.0\", `Rect(2, 2)` ra \"chữ nhật vuông 4.0\" (rơi vào nhánh `when`), `Square(3)` ra \"vuông 9.0\". Nhánh có `when` phải đứng trước nhánh tổng quát cùng kiểu; đảo ngược thì javac báo lỗi `this case label is dominated by a preceding case label`.",
        "Ba thứ phối hợp: sealed (biết đủ các loại) + record (dữ liệu rõ ràng) + pattern switch (xử lý từng loại, compiler kiểm tra thiếu sót). Đừng thêm `default` khi switch đã đủ case. Widget bên dưới dùng đúng `Shape` này (bản `area` không có `when`); thử bật tắt hai nút để thấy vì sao.",
      ],
      widget: "sealed-switch",
      widgetTitle: "Thêm Triangle, thêm default",
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "`sealed` liệt kê đủ loại con → compiler biết switch đã phủ hết chưa → thêm loại mới mà quên xử lý là lỗi biên dịch ngay, miễn là không có `default`.",
        ],
      },
      quiz: {
        question: "Vì sao không nên thêm default vào switch trên sealed interface đã đủ case?",
        options: [
          "Vì default làm code chạy chậm",
          "Vì khi thêm loại mới, code vẫn compile và loại mới âm thầm rơi vào default",
          "Vì Java 21 cấm default",
          "Vì default gây NullPointerException",
        ],
        answer: 1,
        explain: "Đã chạy thử: có default thì Triangle compile được và area(new Triangle(4, 3)) ra 0.0, một lỗi logic lọt qua compiler.",
      },
    },
    {
      id: "modern",
      title: "Phần 8: Sequenced Collections và Virtual Threads",
      scene: "modern",
      intro: [
        "Sequenced Collections (Java 21): `List` và `LinkedHashSet` có thêm `getFirst()`, `getLast()`, `reversed()` (`Deque` vốn đã có `getFirst`/`getLast`); `LinkedHashMap` có `firstEntry()`, `lastEntry()`, `reversed()`. Ví dụ `List.of(1, 2, 3).getFirst()` là 1 thay cho `list.get(0)`.",
        "Virtual threads: thread nhẹ do JVM quản lý, tạo được hàng triệu cái, hợp cho tác vụ chờ I/O. Bên dưới, JVM chạy chúng trên một ít thread thật của hệ điều hành, gọi là **carrier thread**; khi một virtual thread phải chờ I/O, JVM tháo nó khỏi carrier để carrier chạy virtual thread khác. Đã đo: 100.000 virtual thread, mỗi thread `sleep(1000)`, xong sau 1.6 giây. Spring Boot 3.2+ bật bằng `spring.threads.virtual.enabled=true`; chi tiết ở tuần 3.",
      ],
      quiz: {
        question: "Virtual threads hợp nhất với loại tác vụ nào?",
        options: ["Tính toán nặng CPU", "Tác vụ chờ I/O như gọi DB, gọi HTTP", "Vẽ giao diện", "Thay cho parallel stream"],
        answer: 1,
        explain: "Khi một virtual thread chờ I/O, JVM tháo nó khỏi carrier thread để chạy việc khác; với tác vụ CPU-bound thì không lợi gì thêm.",
      },
    },
  ],
  modelAnswer:
    "Dự án em chạy Java 17 hoặc 21 vì Spring Boot 3 yêu cầu tối thiểu 17. Em dùng record cho DTO và projection: một dòng khai báo thì compiler sinh field final, constructor, accessor, equals, hashCode và toString, có thể validate trong compact constructor; em không dùng record làm JPA entity vì Hibernate cần constructor rỗng, field sửa được và proxy. Em dùng text block cho JSON trong test và SQL dài, switch expression để tránh quên break. Với Java 21 em dùng pattern matching cho switch kết hợp sealed interface để xử lý các loại kết quả thanh toán; compiler kiểm tra giúp em đã xử lý đủ trường hợp, nên em không thêm default. Ngoài ra em biết virtual threads giúp xử lý nhiều request chờ I/O mà không cần chuyển sang reactive.",
};
