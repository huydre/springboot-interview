import timeline from "../timelines/web-vulns.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Outputs below were run on JDK 21 (SecDemo.java): query text, HTML escaping, IDOR owner check, InetAddress checks for SSRF, Path.normalize and toRealPath with a symlink for traversal, SHA-256 vs PBKDF2 (600000 iterations) timings on the author's machine.
export const webVulns: Lesson = {
  slug: "web-vulns",
  crumb: "Web Vulnerabilities",
  videoDir: "/videos/web-vulns",
  videoVersion: "97ffb296",
  scenes: timeline as Scene[],
  title: "Lỗ hổng web hay bị hỏi: SQL injection, XSS, IDOR, SSRF",
  subtitle:
    "Mỗi lỗ hổng đi theo một khuôn: đầu vào không tin cậy, vì sao nguy hiểm, và cách chặn ở đúng chỗ. Kèm code Java chạy thật cho SQL injection, XSS, IDOR, SSRF, path traversal và lưu mật khẩu.",
  openingQuiz: {
    question: "Nguyên tắc chung chặn hầu hết lỗ hổng injection là gì?",
    options: [
      "Coi mọi dữ liệu từ ngoài là dữ liệu, không bao giờ để nó thành lệnh (tham số hoá, mã hoá đầu ra)",
      "Lọc bỏ các ký tự lạ ở form",
      "Giấu thông báo lỗi",
      "Dùng HTTPS",
    ],
    answer: 0,
    explain: "Injection xảy ra khi dữ liệu bị diễn giải như lệnh. Cách bền vững là tách rõ hai thứ: câu lệnh cố định, dữ liệu truyền riêng.",
  },
  roadmap: [
    "Chặng 1: SQL injection và XSS. Dữ liệu bị diễn giải thành lệnh.",
    "Chặng 2: IDOR và SSRF. Kiểm tra quyền theo object, và server bị lừa gọi nội bộ.",
    "Chặng 3: path traversal và lưu mật khẩu, rồi bài tập ghép lỗ hổng với cách chặn.",
  ],
  sections: [
    {
      id: "sqli",
      scene: "sqli",
      title: "SQL injection: dữ liệu thành câu lệnh",
      intro: [
        "**SQL injection là lỗi đầu vào của người dùng bị hiểu thành câu lệnh SQL, cho phép họ sửa truy vấn để đọc dữ liệu ngoài ý muốn.**",
        "### Ví dụ: tìm người dùng bằng cách nối chuỗi",
        "```java\nString sql = \"SELECT * FROM users WHERE name = '\" + input + \"'\";",
        "- Đầu vào `' OR '1'='1` đóng phần tên rồi thêm điều kiện luôn đúng.",
        "- Truy vấn không còn tìm một tên nữa mà trả về mọi dòng trong bảng `users`.",
        "### Sửa: prepared statement",
        "**Prepared statement** (câu lệnh tham số hoá) giữ cấu trúc SQL cố định và truyền giá trị riêng.",
        "```java\ntry (var ps = conn.prepareStatement(\"SELECT * FROM users WHERE name = ?\")) {\n    ps.setString(1, input);\n    try (var rows = ps.executeQuery()) {\n        while (rows.next()) {\n            String name = rows.getString(\"name\");\n            // Xử lý tên người dùng tìm được.\n        }\n    }\n}",
        "| Cách viết | Đầu vào được hiểu là gì? | Khi nhập `' OR '1'='1` |\n|---|---|---|\n| Nối chuỗi vào SQL | Một phần câu lệnh | Điều kiện luôn đúng, trả mọi dòng |\n| Prepared statement | Giá trị cần so khớp | Chỉ tìm tên chứa đúng chuỗi đó |",
        "- Giá trị truyền riêng luôn được coi là dữ liệu, không thể đổi cấu trúc câu lệnh. Đây là cách chặn bền vững.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> SQL injection xảy ra khi app nối đầu vào người dùng vào SQL, khiến dữ liệu trở thành câu lệnh. Ví dụ, chuỗi `' OR '1'='1` có thể biến điều kiện tìm tên thành điều kiện luôn đúng và trả mọi dòng. Tôi dùng prepared statement để giữ SQL cố định, truyền giá trị riêng và để database coi giá trị đó là dữ liệu.",
      ],
      board: {
        title: "SQL injection: nối chuỗi với tham số hoá",
        highlight: "tham số hoá",
        chips: ["Dữ liệu không được thành câu lệnh"],
        cards: [
          {
            title: "Cùng đầu vào, hai kết quả",
            diagram: {
              kind: "flow",
              steps: ["Nhập ' OR '1'='1", "Truy vấn theo name"],
              ok: ["Tham số hoá", "Chỉ là dữ liệu"],
              bad: ["Nối chuỗi", "Trả mọi dòng"],
            },
            notes: ["Nối chuỗi làm điều kiện luôn đúng và sửa cả câu lệnh."],
            takeaway: "Câu SQL cố định, giá trị truyền riêng",
          },
          {
            title: "Prepared statement",
            diagram: {
              kind: "pipe",
              from: "Đầu vào người dùng",
              via: "Câu SQL cố định + ?",
              to: "Giá trị là dữ liệu",
              skipped: ["Nối chuỗi vào SQL", "Tự escape dấu nháy"],
              skippedLabel: "Không làm",
            },
            code: `var ps = con.prepareStatement("SELECT * FROM users WHERE name = ?");
ps.setString(1, name);`,
            takeaway: "Giá trị truyền riêng luôn được coi là dữ liệu",
          },
        ],
        conclusion: "**Kết luận:** chặn bền vững bằng câu lệnh tham số hoá, không bằng tự escape.",
      },
      predict: {
        question: "Câu SQL được ghép bằng cách nối chuỗi đầu vào vào `WHERE name = '...'`, người dùng nhập `' OR '1'='1`. Truy vấn trả về gì?",
        options: [
          "Không dòng nào, vì không ai tên như vậy",
          "Mọi người dùng, vì điều kiện luôn đúng",
          "Lỗi cú pháp SQL",
          "Đúng một người dùng đầu tiên",
        ],
        answer: 1,
        explain: "Đầu vào đóng dấu nháy rồi thêm `OR '1'='1'`, nên câu lệnh bị sửa thành điều kiện luôn đúng.",
      },
      widgetTitle: "Đăng nhập với tên ' OR '1'='1",
      compare: [
        way(
          "Nối chuỗi",
          `String sql = "SELECT * FROM users WHERE name = '" + input + "'";`,
          [
            ask("Đầu vào là ' OR '1'='1", bad("Đã chạy, câu SQL thành `SELECT * FROM users WHERE name = '' OR '1'='1'`. Điều kiện luôn đúng nên trả về **mọi người dùng**.")),
          ],
          "Đầu vào trở thành một phần của câu lệnh.",
        ),
        way(
          "Prepared statement",
          `PreparedStatement ps = conn.prepareStatement("SELECT * FROM users WHERE name = ?");
ps.setString(1, input);        // giá trị truyền riêng, luôn là dữ liệu`,
          [
            ask("Đầu vào là ' OR '1'='1", ok("Câu SQL vẫn là `... WHERE name = ?`, giá trị `' OR '1'='1` chỉ là một chuỗi cần so khớp, không thể đổi cấu trúc câu lệnh.")),
            ask("Trong Spring Data JPA", ok("Dùng tham số có tên: `@Query(\"... where u.name = :name\")` kèm `@Param(\"name\")`, hoặc query method như `findByName`.")),
          ],
          "Cấu trúc câu lệnh và dữ liệu được tách riêng.",
        ),
      ],
      after: [
        "Phần không bind được là **tên cột, tên bảng, hướng sắp xếp** (`ORDER BY`). Với chúng hãy so khớp trong một danh sách cho phép (allowlist) rồi mới đưa vào câu lệnh.",
      ],
      trap: {
        title: "Tự \"escape\" ký tự nháy thay cho tham số hoá",
        text: "Tự thay `'` bằng `''` dễ sót trường hợp (encoding, kiểu số, ngữ cảnh khác). Dùng tham số hoá của driver hay ORM, đừng tự chế.",
      },
      quiz: {
        question: "Phần nào của truy vấn KHÔNG thể bind bằng tham số `?`?",
        options: ["Tên cột và hướng `ORDER BY`", "Giá trị so sánh", "Giá trị `LIMIT`", "Giá trị `IN`"],
        answer: 0,
        explain: "Tham số chỉ thay được **giá trị**. Tên cột hay hướng sắp xếp phải kiểm tra bằng allowlist.",
      },
    },
    {
      id: "xss",
      scene: "xss",
      title: "XSS: dữ liệu thành mã chạy trên trình duyệt",
      intro: [
        "**{{xss}} (Cross-Site Scripting, chèn mã chạy trên trình duyệt) là lỗi dữ liệu người dùng được in ra HTML mà không mã hoá đầu ra, khiến trình duyệt chạy dữ liệu đó như mã.**",
        "### Ví dụ: in thẳng bình luận vào HTML",
        "```java\nString comment = \"<script>alert(1)</script>\";\nout.print(\"<p>\" + comment + \"</p>\");",
        "### Sửa: mã hoá đầu ra cho nội dung HTML",
        "```java\nString safeComment = org.springframework.web.util.HtmlUtils.htmlEscape(comment);\nout.print(\"<p>\" + safeComment + \"</p>\");",
        "- Bản nối chuỗi cho trình duyệt hiểu bình luận là mã HTML và chạy script bên trong.",
        "- Bản mã hoá đầu ra đổi ký tự đặc biệt thành dạng trình duyệt hiển thị như chữ, không phải mã.",
        "- Nếu khai thác được XSS, kẻ tấn công có thể lấy phiên đăng nhập hoặc thao tác thay nạn nhân.",
        "| Lỗi | Dữ liệu bị hiểu thành gì? | Nơi chạy |\n|---|---|---|\n| SQL injection | Câu lệnh SQL | Database |\n| XSS | Mã trong trang web | Trình duyệt |",
        "### Quy tắc phòng chống",
        "- **Mã hoá đầu ra theo ngữ cảnh** là cách chặn chính: HTML, thuộc tính HTML, JavaScript và URL có quy tắc khác nhau.",
        "- **Content-Security-Policy** (chính sách giới hạn tài nguyên và mã được phép chạy) là lớp phòng thủ thứ hai, không thay thế mã hoá đầu ra.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> XSS xảy ra khi dữ liệu không tin cậy được đưa vào trang và trình duyệt chạy nó như mã. Khác SQL injection chạy ở database, XSS chạy trên trình duyệt nạn nhân nên có thể lấy phiên hoặc thao tác thay họ. Tôi mã hoá đầu ra đúng ngữ cảnh HTML, thuộc tính, JavaScript hoặc URL. Tôi thêm Content-Security-Policy làm lớp phòng thủ thứ hai, không dùng nó thay cho mã hoá đầu ra.",
      ],
      widgetTitle: "Bình luận chứa thẻ script",
      compare: [
        way(
          "In thẳng dữ liệu vào HTML",
          `out.print("<p>" + comment + "</p>");     // comment = <script>alert(1)</script>`,
          [
            ask("Bình luận là <script>alert(1)</script>", bad("Trình duyệt thực thi đoạn script cho **mọi người xem** bình luận đó.")),
          ],
          "Dữ liệu được hiểu là mã HTML.",
        ),
        way(
          "Mã hoá đầu ra",
          `static String esc(String s) {
  return s.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;")
          .replace("\\"","&quot;").replace("'","&#x27;");
}`,
          [
            ask("Bình luận là <script>alert(1)</script>", ok("Đã chạy: ra `&lt;script&gt;alert(1)&lt;/script&gt;`, trình duyệt hiển thị thành chữ chứ không chạy.")),
            ask("Chèn vào thuộc tính HTML", ok("Đã chạy: `\" onmouseover=\"x()` thành `&quot; onmouseover=&quot;x()`, không thoát khỏi thuộc tính được.")),
          ],
          "Ký tự đặc biệt được đổi thành thực thể, trình duyệt coi là chữ.",
        ),
      ],
      after: [
        "Template engine hiện đại (Thymeleaf `th:text`, React) mã hoá mặc định. Nguy hiểm khi bạn **tự tắt** nó (Thymeleaf `th:utext`, React `dangerouslySetInnerHTML`). Cookie đặt `HttpOnly` để script không đọc được session.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["Dữ liệu in thẳng ra HTML → trình duyệt chạy nó như mã → kẻ tấn công lấy phiên hoặc thao tác thay nạn nhân."],
      },
      trap: {
        title: "Chỉ mã hoá một chỗ, hoặc sai ngữ cảnh",
        text: "Mã hoá HTML không đủ khi chèn vào JavaScript hay URL: mỗi ngữ cảnh có quy tắc riêng. Dùng thư viện của framework theo đúng ngữ cảnh thay vì tự viết.",
      },
      quiz: {
        question: "Cách chặn XSS chính là gì?",
        options: [
          "Mã hoá đầu ra theo ngữ cảnh khi in dữ liệu ra HTML",
          "Chặn từ khoá `script` ở form",
          "Dùng POST thay GET",
          "Tắt JavaScript trên server",
        ],
        answer: 0,
        explain: "Lọc từ khoá luôn có cách vượt qua. Mã hoá đầu ra làm dữ liệu không bao giờ được hiểu là mã.",
      },
    },
    {
      id: "idor",
      scene: "idor",
      title: "IDOR (BOLA): đổi id để xem dữ liệu người khác",
      intro: [
        "**{{idor}} (Insecure Direct Object Reference, truy cập object chỉ bằng id mà thiếu kiểm tra quyền) là lỗi API trả dữ liệu mà không kiểm tra người gọi có sở hữu object đó hay không.**",
        "### Ví dụ: đổi id để xem đơn người khác",
        "```java\n@GetMapping(\"/orders/{id}\")\nOrder get(@PathVariable long id) {\n    return repo.findById(id).orElseThrow();\n}",
        "Người dùng đổi `/orders/1` thành `/orders/2` là có thể xem đơn người khác. Code vẫn truy vấn đúng id, nhưng không kiểm tra chủ sở hữu.",
        "### Sửa: truy vấn kèm người dùng đang đăng nhập",
        "```java\n@GetMapping(\"/orders/{id}\")\nOrder get(@PathVariable long id) {\n    return repo.findByIdAndUserId(id, currentUserId())\n        .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(\n            org.springframework.http.HttpStatus.NOT_FOUND));\n}",
        "- `currentUserId()` phải lấy từ danh tính đã xác thực trên server, không lấy từ id do client tự gửi.",
        "| Lỗi | Điều gì bị thiếu? |\n|---|---|\n| SQL injection, XSS | Tách dữ liệu khỏi mã hoặc câu lệnh |\n| IDOR | Kiểm tra quyền với từng object, dù code chạy đúng |",
        "- OWASP xếp **BOLA** (Broken Object Level Authorization, thiếu phân quyền ở mức object) đứng đầu danh sách rủi ro API; IDOR là dạng lỗi này.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> IDOR là lỗi API cho truy cập object chỉ vì người gọi biết id, không kiểm tra họ có quyền với object đó. Đổi id đơn hàng có thể làm lộ đơn người khác dù người gọi đã đăng nhập. Tôi kiểm tra quyền theo từng object ở mọi endpoint, thường bằng truy vấn kèm id người dùng đang đăng nhập. OWASP gọi nhóm lỗi thiếu phân quyền ở mức object này là BOLA và xếp nó đứng đầu danh sách rủi ro API.",
      ],
      widgetTitle: "An xem đơn hàng số 2 của Bình",
      compare: [
        way(
          "Chỉ kiểm tra đã đăng nhập",
          `@GetMapping("/orders/{id}")
Order get(@PathVariable long id) { return repo.findById(id); }   // ai đăng nhập cũng xem được mọi đơn`,
          [
            ask("An gọi /orders/2", bad("Đã chạy: trả về đơn hàng của **Bình**. Chỉ cần đoán id là xem được dữ liệu người khác.")),
          ],
          "Xác thực (là ai) có nhưng thiếu phân quyền theo object (được xem cái nào).",
        ),
        way(
          "Kiểm tra sở hữu ở mọi truy cập",
          `@GetMapping("/orders/{id}")
@PreAuthorize("@orderSecurity.isOwner(#id, authentication)")
Order get(@PathVariable long id) { return repo.findById(id); }
// hoặc truy vấn kèm chủ sở hữu: findByIdAndOwner(id, currentUser)`,
          [
            ask("An gọi /orders/2", ok("Đã chạy: `403 forbidden` vì đơn 2 thuộc về Bình.")),
            ask("Dùng id khó đoán (UUID)", bad("UUID chỉ làm khó việc đoán, **không thay thế** việc kiểm tra quyền: id bị lộ ở đâu đó là xem được.")),
          ],
          "Quyền được kiểm tra theo từng object ở mọi endpoint.",
        ),
      ],
      after: [
        "Trả **403** hay **404** khi không phải chủ? Cả hai đều chấp nhận được, miễn API dùng nhất quán. 403 nói thẳng là không có quyền. 404 giấu luôn việc đơn đó có tồn tại, nên kẻ dò không biết id nào có thật; truy vấn `findByIdAndUserId` không ra dòng nào thì tự nhiên thành 404.",
        "Cách gọn nhất: luôn truy vấn **kèm chủ sở hữu** (`findByIdAndUserId`) thay vì tìm theo id rồi mới kiểm tra, để không quên.",
      ],
      takeaway: {
        lines: ["Xác thực trả lời \"là ai\", còn IDOR cần thêm \"được xem object nào\". Luôn truy vấn kèm chủ sở hữu."],
      },
      trap: {
        title: "Tin vào việc id khó đoán",
        text: "UUID hay id ngẫu nhiên không phải cơ chế phân quyền. Nó lộ qua log, URL chia sẻ, hay đối tác. Luôn kiểm tra quyền theo object.",
      },
      quiz: {
        question: "Cách phòng IDOR hiệu quả nhất là gì?",
        options: [
          "Kiểm tra người gọi có quyền với object đó ở mọi endpoint",
          "Dùng id ngẫu nhiên dài",
          "Ẩn id khỏi giao diện",
          "Giới hạn số request",
        ],
        answer: 0,
        explain: "Id ngẫu nhiên hay ẩn id chỉ che giấu. Quyền theo object mới là phòng thủ thật.",
      },
      parts: [
        {
          id: "mass-assignment",
          title: "Mass assignment: client tự gán field không được phép",
          intro: [
            "**Mass assignment (gán hàng loạt field từ request) là lỗi server nhận cả field nhạy cảm do client gửi, khiến client sửa được giá trị đáng lẽ chỉ server được đặt.**",
            "### Ví dụ: cập nhật hồ sơ nhưng tự gán quyền ADMIN",
            "```java\n@PutMapping(\"/users/me\")\nUser update(@RequestBody User user) {\n    user.setId(currentUserId());\n    return repo.save(user);\n}",
            "Entity `User` có `name`, `phone` nhưng cũng có `role`, `balance`, `enabled`. Client gửi `PUT /users/me` với nội dung:",
            "```text\n{\"name\":\"An\",\"role\":\"ADMIN\"}",
            "- **Jackson** (thư viện chuyển JSON thành object Java) thấy setter `setRole` nên gán `ADMIN` vào entity.",
            "- `repo.save(user)` ghi quyền `ADMIN` vào DB, dù endpoint chỉ định dùng để sửa hồ sơ.",
            "### Sửa: DTO chỉ chứa field cho phép",
            "**DTO** (Data Transfer Object, object nhận dữ liệu truyền vào) tách field client được sửa khỏi entity lưu trong DB.",
            "```java\nrecord UpdateProfileRequest(String name, String phone) {}\n\n@PutMapping(\"/users/me\")\nvoid update(@RequestBody UpdateProfileRequest request) {\n    User user = repo.findById(currentUserId()).orElseThrow();\n    user.setName(request.name());\n    user.setPhone(request.phone());\n    repo.save(user);\n}",
            "- Copy từng field được phép vào entity hiện có, không nhận thẳng toàn bộ entity từ request.",
            "- Spring Boot mặc định bỏ qua field JSON không có trong DTO, nên gửi thêm `role` cũng không sửa được quyền.",
            "### Cách khác: chặn field trên entity",
            "```java\n@JsonIgnore\npublic void setRole(String role) {\n    this.role = role;\n}",
            "```java\n@JsonProperty(access = JsonProperty.Access.READ_ONLY)\npublic String getRole() {\n    return role;\n}",
            "Hai đoạn trên là hai cách thay thế nhau khi dùng Jackson. Chúng chặn nhận `role` từ JSON, nhưng vẫn dựa vào việc nhớ đánh dấu từng field nhạy cảm.",
            "| Cách | Quy tắc | Khi thêm field nhạy cảm mới vào entity |\n|---|---|---|\n| DTO riêng | Danh sách cho phép | Mặc định không nhận field mới |\n| `@JsonIgnore` hoặc `@JsonProperty(access = READ_ONLY)` | Danh sách cấm | Quên đánh dấu là client có thể gán |",
            "### Bẫy hay gặp",
            "- **Nhầm với IDOR:** IDOR cho xem object người khác; mass assignment cho tự gán field không được phép, kể cả trên object của chính mình.",
            "- **Chỉ đánh dấu field nhạy cảm hiện có:** thêm `balance` hay field mới mà quên chặn sẽ mở lại lỗi. DTO giữ field mới ngoài danh sách cho phép.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Mass assignment xảy ra khi server bind request vào entity và nhận cả field mà client không được phép sửa, như role hay balance. Tôi dùng DTO chỉ chứa name và phone rồi copy từng field vào entity hiện có. DTO là danh sách cho phép, nên field nhạy cảm mới thêm vào entity mặc định không nhận từ client. `@JsonIgnore` hoặc `@JsonProperty(access = READ_ONLY)` cũng chặn được nhưng dễ sót khi thêm field mới.",
          ],
          widgetTitle: "Client gửi thêm role ADMIN",
          compare: [
            way(
              "Nhận thẳng entity",
              `@PutMapping("/users/me")
User update(@RequestBody User user) {
  user.setId(currentUserId());
  return repo.save(user);
}`,
              [
                ask("Client gửi thêm `\"role\":\"ADMIN\"`", bad("Jackson gọi `setRole`, `save` ghi ADMIN vào DB: leo quyền.")),
                ask("Tuần sau thêm field `balance` vào entity", bad("Tự động thành field client sửa được, không ai đụng tới controller nên không ai nhận ra.")),
              ],
              "Entity nhận mọi field có setter, kể cả field nhạy cảm.",
            ),
            way(
              "DTO chỉ chứa field cho phép",
              `record UpdateProfile(String name, String phone) {}

@PutMapping("/users/me")
UserView update(@RequestBody UpdateProfile req) {
  User u = repo.findById(currentUserId()).orElseThrow();
  u.setName(req.name());
  u.setPhone(req.phone());
  return UserView.of(repo.save(u));
}`,
              [
                ask("Client gửi thêm `\"role\":\"ADMIN\"`", ok("`UpdateProfile` không có `role`, nên giá trị bị bỏ qua.")),
                ask("Tuần sau thêm field `balance` vào entity", ok("Không nằm trong DTO nên vẫn không sửa được.")),
              ],
              "Chỉ field được liệt kê mới nhận từ client.",
            ),
          ],
          takeaway: {
            lines: [
              "Đừng bind thẳng request vào entity. Dùng DTO làm danh sách cho phép, rồi copy từng field; `@JsonIgnore` chỉ là lớp phụ.",
            ],
          },
          quiz: {
            question: "Vì sao DTO an toàn hơn đánh dấu `@JsonIgnore` trên các field nhạy cảm của entity?",
            options: [
              "DTO chạy nhanh hơn",
              "DTO là danh sách cho phép: field mới thêm vào entity mặc định không nhận từ client",
              "`@JsonIgnore` không hoạt động với Jackson",
              "DTO tự mã hoá dữ liệu",
            ],
            answer: 1,
            explain: "`@JsonIgnore` là danh sách cấm, quên đánh dấu một field mới là lộ. DTO chỉ nhận đúng những field được khai báo.",
          },
        },
      ],
    },
    {
      id: "ssrf",
      scene: "ssrf",
      senior: true,
      title: "SSRF: server bị lừa gọi vào mạng nội bộ",
      intro: [
        "**{{ssrf}} (Server-Side Request Forgery, lừa server gửi request) là lỗi người dùng điều khiển URL server gọi, qua đó mượn quyền mạng của server để tới nơi họ không tự truy cập được.**",
        "### Ví dụ: xem trước liên kết do người dùng gửi",
        "```java\nString url = request.getParameter(\"url\");\nvar client = java.net.http.HttpClient.newHttpClient();\nvar outbound = java.net.http.HttpRequest.newBuilder(java.net.URI.create(url))\n    .GET().build();\nvar response = client.send(outbound,\n    java.net.http.HttpResponse.BodyHandlers.ofString());",
        "- Xem trước liên kết, tải ảnh và webhook đều có thể cần server gọi URL do người dùng đưa.",
        "- Kẻ tấn công thay URL bằng địa chỉ dịch vụ nội bộ. Request xuất phát từ server nên có thể tới nơi máy của kẻ tấn công không với tới được.",
        "- Trên cloud, đích tấn công có thể là địa chỉ **metadata** (thông tin về máy chủ cloud) tại `169.254.169.254`.",
        "| Lỗi | Kẻ tấn công lợi dụng gì? |\n|---|---|\n| IDOR | API trả dữ liệu không thuộc về người gọi |\n| SSRF | Server gọi URL bằng quyền truy cập mạng của chính server |",
        "### Chặn ở đích kết nối",
        "- Dùng **allowlist** (danh sách cho phép) cho tên miền được gọi.",
        "- Kiểm tra IP thật của mỗi kết nối sau khi phân giải tên miền, chặn địa chỉ nội bộ; không chỉ kiểm tra chuỗi URL ban đầu.",
        "- Tắt theo dõi redirect tự động để URL được kiểm tra không tự chuyển sang đích khác.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> SSRF xảy ra khi server gọi URL do người dùng điều khiển và bị lợi dụng để truy cập mạng nội bộ. Các tính năng như xem trước liên kết, tải ảnh hay webhook đều có thể gặp lỗi này. Trên cloud, kẻ tấn công có thể trỏ URL vào metadata tại `169.254.169.254`. Tôi giới hạn tên miền được phép, kiểm tra IP thật của từng kết nối và tắt redirect tự động.",
      ],
      predict: {
        question: "Server chỉ cho gọi URL có chứa chuỗi `good.com`. Kẻ tấn công gửi `http://good.com@127.0.0.1/x`. Server thật ra gọi tới host nào?",
        options: ["good.com", "127.0.0.1", "Không gọi được vì URL sai cú pháp", "Cả hai host"],
        answer: 1,
        explain: "Phần trước `@` là userinfo (tên đăng nhập), không phải host. Host thật là `127.0.0.1`, nên kiểm tra chuỗi bị qua mặt.",
      },
      widgetTitle: "Chức năng xem trước liên kết",
      compare: [
        way(
          "Gọi thẳng URL người dùng đưa",
          `String url = request.getParameter("url");
http.get(url);         // có thể là http://169.254.169.254/ hay http://localhost:8080/admin`,
          [
            ask("URL trỏ vào metadata của cloud", bad("Server tự gọi và trả nội dung nhạy cảm (thường chứa thông tin xác thực tạm thời) về cho kẻ tấn công.")),
            ask("Lừa kiểm tra chuỗi bằng userinfo", bad("Đã chạy: host của `http://good.com@127.0.0.1/x` thực ra là `127.0.0.1`. Kiểm tra chuỗi \"chứa good.com\" bị qua mặt.")),
          ],
          "Server dùng quyền mạng của nó thay cho kẻ tấn công.",
        ),
        way(
          "Allowlist và chặn địa chỉ nội bộ",
          `URI u = URI.create(url);
InetAddress ad = InetAddress.getByName(u.getHost());     // phân giải DNS rồi mới kiểm tra
if (ad.isLoopbackAddress() || ad.isSiteLocalAddress() || ad.isLinkLocalAddress()) reject;
// chỉ cho phép host trong allowlist, tắt tự động theo redirect`,
          [
            ask("Địa chỉ nội bộ", ok("Đã chạy: `127.0.0.1` là loopback, `10.0.0.5` là private, `169.254.169.254` là link-local, đều bị chặn. `8.8.8.8` thì không bị cờ nào.")),
            ask("Đổi qua redirect hay DNS", bad("Kiểm tra ở bước đầu chưa đủ: redirect và DNS rebinding (tên miền trả IP công khai lúc kiểm tra, rồi trả IP nội bộ lúc kết nối thật) có thể đổi đích sau đó. Phải kiểm tra IP thật của **mỗi** kết nối và tắt theo dõi redirect tự động.")),
          ],
          "Kiểm tra địa chỉ IP sau khi phân giải, không kiểm tra chuỗi URL.",
        ),
      ],
      after: [
        "Phòng thủ nhiều lớp:",
        "- **Allowlist**: chỉ cho tên miền được phép.",
        "- **Chặn dải IP nội bộ**: kiểm tra IP thật sau khi phân giải.",
        "- **Tách mạng**: mạng của dịch vụ này không với được dịch vụ nhạy cảm.",
        "- **IMDSv2**: trên cloud bật phiên bản metadata yêu cầu token.",
      ],
      trap: {
        title: "Chỉ kiểm tra chuỗi URL",
        text: "Kiểm tra bằng `contains` hay regex dễ bị qua mặt (userinfo, mã hoá IP dạng số, redirect). Phân giải ra địa chỉ IP thật rồi kiểm tra mới đáng tin.",
      },
      quiz: {
        question: "Vì sao SSRF nguy hiểm trên cloud?",
        options: [
          "Server có thể bị lừa gọi tới dịch vụ metadata nội bộ và lộ thông tin xác thực",
          "Vì làm chậm mạng",
          "Vì làm đầy ổ đĩa",
          "Vì lộ mật khẩu người dùng",
        ],
        answer: 0,
        explain: "Địa chỉ `169.254.169.254` chỉ truy cập được từ bên trong máy chủ. SSRF để kẻ tấn công mượn quyền đó.",
      },
    },
    {
      id: "traversal",
      scene: "traversal",
      title: "Path traversal: thoát khỏi thư mục cho phép",
      intro: [
        "**Path traversal (vượt ra ngoài thư mục cho phép) là lỗi server tin tên file người dùng đưa, khiến họ đọc được file ngoài thư mục gốc.**",
        "### Ví dụ: ghép đường dẫn từ đầu vào",
        "```java\nPath base = Path.of(\"/srv/files\");\nPath file = base.resolve(userInput);\nbyte[] content = Files.readAllBytes(file);",
        "Đầu vào `../../etc/passwd` có thể thoát khỏi thư mục gốc. SSRF lừa server gọi ra mạng; path traversal lừa server đọc file.",
        "### Lớp 1: kiểm tra cú pháp đường dẫn",
        "```java\nPath base = Path.of(\"/srv/files\").toAbsolutePath().normalize();\nPath file = base.resolve(userInput).normalize();\nif (!file.startsWith(base)) {\n    throw new SecurityException(\"outside base\");\n}",
        "- `normalize()` rút gọn các thành phần `..` về mặt chữ, rồi `startsWith(base)` kiểm tra đường dẫn còn nằm trong thư mục gốc hay không.",
        "- Lớp này chỉ xét **cú pháp**, chưa biết file thật nằm ở đâu.",
        "### Lớp 2: kiểm tra đường dẫn thật",
        "```java\nPath realBase = base.toRealPath();\nPath realFile = realBase.resolve(userInput).toRealPath();\nif (!realFile.startsWith(realBase)) {\n    throw new SecurityException(\"outside base\");\n}\nbyte[] content = Files.readAllBytes(realFile);",
        "**Symlink** (liên kết tượng trưng) là đường dẫn trỏ tới file hoặc thư mục khác. Một symlink nằm trong thư mục gốc vẫn có thể trỏ ra ngoài.",
        "| Cách kiểm tra | Kiểm tra được gì? | Symlink trong thư mục gốc trỏ ra ngoài |\n|---|---|---|\n| `normalize()` rồi `startsWith(base)` | Cú pháp đường dẫn | Có thể lọt qua |\n| `toRealPath()` rồi so với thư mục gốc thật | Vị trí file sau khi giải symlink | Bị từ chối |",
        "### Cách chắc nhất: chỉ nhận id do hệ thống cấp",
        "- Người dùng gửi id, không gửi đường dẫn. Server tra tên file đã lưu theo id rồi mới mở file có đường dẫn thật nằm trong thư mục được phép.",
        "- Thư mục đó không được cho bên ngoài ghi hay tạo symlink vào; nếu không, file có thể bị đổi giữa lúc kiểm tra và lúc mở.",
        "Hình dung tủ hồ sơ: khách chỉ nên đưa **mã hồ sơ**, không tự ghi địa chỉ kệ. Nhận địa chỉ kệ từ khách thì họ có thể chỉ tới một chỗ ngoài tủ.",
        "### Bẫy hay gặp",
        "- **Đường dẫn nhìn đúng chưa chắc file đúng:** `normalize()` không giải symlink, nên không thay thế được `toRealPath()`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Path traversal xảy ra khi server đọc file theo đường dẫn người dùng điều khiển và bị dẫn ra ngoài thư mục cho phép. `normalize()` rồi `startsWith(base)` chỉ kiểm tra cú pháp, còn symlink cần `toRealPath()` để kiểm tra vị trí thật. Tôi ưu tiên chỉ nhận id do hệ thống cấp, tra file phía server rồi kiểm tra đường dẫn thật với thư mục gốc thật. Thư mục lưu file cũng phải ngăn bên ngoài ghi hoặc tạo symlink để không bị đổi file giữa lúc kiểm tra và mở.",
      ],
      widgetTitle: "Tải file theo tên",
      compare: [
        way(
          "Ghép thẳng đường dẫn",
          `Path p = base.resolve(userInput);     // userInput = "../../etc/passwd"
Files.readAllBytes(p);`,
          [
            ask("Đầu vào ../../etc/passwd", bad("Đã chạy: đường dẫn thành `/etc/passwd`, **nằm ngoài** thư mục `/srv/files`. File hệ thống bị đọc.")),
          ],
          "Không kiểm tra đích cuối cùng.",
        ),
        way(
          "normalize rồi kiểm tra startsWith",
          `Path p = base.resolve(userInput).normalize();
if (!p.startsWith(base)) throw new SecurityException("outside base");`,
          [
            ask("Đầu vào ../../etc/passwd", ok("Đã chạy: `inside base: false`, bị từ chối.")),
            ask("Đầu vào report.pdf", ok("Đã chạy: `/srv/files/report.pdf`, `inside base: true`, cho phép.")),
            ask("Một symlink trong thư mục gốc trỏ ra ngoài", bad("Đã chạy: `shortcut.txt` qua kiểm tra (`startsWith` là `true`) nhưng đọc ra nội dung file **ngoài** thư mục. Lớp 1 không thấy symlink.")),
          ],
          "Đủ cho cú pháp `..`, chưa đủ làm quy tắc truy cập file.",
        ),
      ],
      after: [
        "Đã chạy (Java thuần, JDK 21, thư mục tạm có một symlink): với `report.pdf` cả hai kiểm tra đều `true`; với `../private.txt` cả hai `false`; với `shortcut.txt` (symlink trỏ ra ngoài) `normalize + startsWith` cho `true` còn `toRealPath + startsWith` cho `false`.",
        "Quy tắc dùng được: tra file bằng **id do hệ thống cấp** (id không có trong bảng thì không có file, đã chạy: id lạ cho `null`), rồi mở file thực nằm trong thư mục được phép, tức so `toRealPath()` của file với `toRealPath()` của thư mục gốc. Kiểm tra rồi mở là hai bước: nếu người ngoài còn ghi được vào thư mục thì giữa hai bước họ có thể đổi file, nên thư mục tải lên phải do tài khoản của server sở hữu và không cho tạo symlink từ bên ngoài. Điểm cuối này mô tả theo cách Java hoạt động, chưa chạy thử.",
      ],
      trap: {
        title: "Kiểm tra chuỗi có chứa \"..\"",
        text: "Chặn chuỗi `..` bằng so khớp chuỗi dễ bị qua mặt (mã hoá URL, đường dẫn tuyệt đối). Chuẩn hoá rồi kiểm tra thư mục gốc tốt hơn, nhưng vẫn chỉ xét cú pháp: symlink trong thư mục gốc vẫn dẫn ra ngoài. Hãy dùng id cấp bởi hệ thống và kiểm tra đường dẫn thật.",
      },
      quiz: {
        question: "Cách phòng path traversal đáng tin nhất cho chức năng tải file?",
        options: [
          "Chỉ `normalize` rồi `startsWith(base)`",
          "Tra file bằng id do hệ thống cấp, rồi chỉ mở file có đường dẫn thật (`toRealPath`) nằm trong thư mục được phép",
          "Tìm chuỗi `..` trong tên file",
          "Chỉ cho phép đuôi `.pdf`",
        ],
        answer: 1,
        explain: "Đã chạy: `normalize + startsWith` chặn `../private.txt` nhưng cho qua symlink `shortcut.txt` trỏ ra ngoài; `toRealPath + startsWith` chặn cả hai. Id do hệ thống cấp bỏ luôn việc tin đường dẫn do khách gửi. Giả định: người ngoài không ghi được vào thư mục tải lên.",
      },
    },
    {
      id: "password",
      scene: "password",
      title: "Lưu mật khẩu: hash phải chậm",
      intro: [
        "**Hash mật khẩu (băm một chiều để kiểm tra mật khẩu) cần chậm và có {{salt}} (giá trị ngẫu nhiên riêng cho mỗi mật khẩu được lưu) để mỗi lần đoán của kẻ trộm dữ liệu tốn công hơn.**",
        "### Ví dụ: SHA-256 nhanh nhưng không phù hợp để lưu mật khẩu",
        "```java\nbyte[] hash = java.security.MessageDigest.getInstance(\"SHA-256\")\n    .digest(password.getBytes(java.nio.charset.StandardCharsets.UTF_8));",
        "Đã chạy thử: hash nhanh như SHA-256 cho phép thử hàng triệu mật khẩu mỗi giây, nên kẻ trộm dữ liệu dò được nhiều mật khẩu trong thời gian ngắn.",
        "### Sửa: dùng hash chậm có salt",
        "- Salt giúp cùng mật khẩu không tạo cùng hash. Các lựa chọn hash chậm có salt gồm bcrypt, PBKDF2 và Argon2.",
        "```java\nvar encoder = new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder();\nString storedHash = encoder.encode(password);\nboolean matches = encoder.matches(candidatePassword, storedHash);",
        "| Cách lưu | Vấn đề hoặc mục đích |\n|---|---|\n| Mật khẩu thô | Lộ dữ liệu là lộ ngay mật khẩu, không được dùng |\n| Hash nhanh như SHA-256 | Mỗi lần đoán quá rẻ, không phù hợp cho mật khẩu |\n| Hash chậm có salt: bcrypt, PBKDF2, Argon2 | Tăng chi phí mỗi lần thử và phân biệt hash của cùng mật khẩu |",
        "- Độ chậm là có chủ đích: app kiểm tra một mật khẩu, còn kẻ tấn công phải lặp lại chi phí đó cho từng lần đoán.",
        "- Bài Spring Security đã giới thiệu BCrypt. Phần này tập trung vào lý do **độ chậm** là điều cốt lõi.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi không lưu mật khẩu thô và không dùng hash nhanh như SHA-256 để lưu mật khẩu. Hash nhanh khiến kẻ trộm dữ liệu thử được quá nhiều mật khẩu trong thời gian ngắn. Tôi dùng hash chậm có salt như bcrypt, PBKDF2 hoặc Argon2 để tăng chi phí mỗi lần đoán. Trong Spring, tôi dùng PasswordEncoder thay vì tự viết cơ chế băm và kiểm tra.",
      ],
      widgetTitle: "Một lần băm mất bao lâu",
      compare: [
        way(
          "SHA-256 thường",
          `MessageDigest.getInstance("SHA-256").digest(password.getBytes());`,
          [
            ask("Kẻ trộm thử mật khẩu hàng loạt", bad("Đã chạy (máy tác giả, một luồng, JVM đã chạy nóng): khoảng **10 triệu** lần băm mỗi giây. Con số tùy phần cứng, nhưng luôn ở mức hàng triệu mỗi giây trên CPU, và GPU còn nhanh hơn nhiều. Mật khẩu yếu bị dò ra rất nhanh.")),
          ],
          "Nhanh là điểm yếu khi dùng cho mật khẩu.",
        ),
        way(
          "PBKDF2 nhiều vòng và có salt",
          `SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
    .generateSecret(new PBEKeySpec(password, salt, 600_000, 256));`,
          [
            ask("Kẻ trộm thử mật khẩu hàng loạt", ok("Đã chạy: mỗi lần băm mất khoảng **200 ms** với 600.000 vòng, tức chậm hơn SHA-256 cỡ hàng triệu lần cho mỗi lần thử.")),
            ask("Hai người dùng cùng mật khẩu", ok("Salt riêng cho mỗi người nên hai hash khác nhau, không dùng được bảng tra sẵn (rainbow table).")),
          ],
          "Tốn thời gian có chủ đích, mỗi lần thử của kẻ tấn công đắt hơn rất nhiều.",
        ),
      ],
      after: [
        "Trong Spring dùng `PasswordEncoder` (`BCryptPasswordEncoder`, `Argon2PasswordEncoder`, hoặc `DelegatingPasswordEncoder`) thay vì tự viết. Số vòng nên tăng theo thời gian khi phần cứng mạnh lên.",
      ],
      trap: {
        title: "Mã hoá hai chiều hoặc hash nhanh cho mật khẩu",
        text: "Mật khẩu không cần giải mã ngược, chỉ cần so sánh. Dùng hash một chiều chậm có salt. Số trên đây là của một máy, chỉ để thấy tương quan.",
      },
      quiz: {
        question: "Vì sao hash mật khẩu cần chậm?",
        options: [
          "Để kẻ trộm cơ sở dữ liệu không thử được hàng triệu mật khẩu mỗi giây",
          "Để người dùng chờ lâu hơn",
          "Để tiết kiệm bộ nhớ",
          "Để dùng được salt",
        ],
        answer: 0,
        explain: "Đã chạy: SHA-256 thử khoảng 10 triệu mật khẩu mỗi giây, PBKDF2 600.000 vòng chỉ khoảng 5 lần mỗi giây trên một luồng.",
      },
    },
    {
      id: "encryption-at-rest",
      scene: "encryption-at-rest",
      title: "Mã hoá file nhạy cảm: AES-GCM cho nội dung, RSA bọc khoá",
      intro: [
        "**Mã hoá file là biến nội dung thành dữ liệu chỉ đọc lại được khi có khoá, để ảnh CCCD hay hợp đồng trên MinIO hoặc S3 không lộ bản gốc chỉ vì bucket bị lấy cắp.**",
        "### Ví dụ: RSA không mã hoá thẳng được file lớn",
        "**RSA** là thuật toán dùng cặp **public key** (khoá công khai để mã hoá) và **private key** (khoá bí mật để giải mã). **OAEP** là cách đệm dữ liệu trước khi mã hoá RSA.",
        "```java\nvar oaep = new javax.crypto.spec.OAEPParameterSpec(\n    \"SHA-256\", \"MGF1\", java.security.spec.MGF1ParameterSpec.SHA256,\n    javax.crypto.spec.PSource.PSpecified.DEFAULT);\nvar rsa = javax.crypto.Cipher.getInstance(\"RSA/ECB/OAEPWithSHA-256AndMGF1Padding\");\nrsa.init(javax.crypto.Cipher.ENCRYPT_MODE, publicKey, oaep);\nbyte[] encrypted = rsa.doFinal(fileBytes); // Không dùng cho cả file 1 MB.",
        "- **Giới hạn kích thước:** RSA-2048 với OAEP SHA-256 chỉ nhận tối đa **190 byte** mỗi lần: `256 - 2 x 32 - 2`. File 1 MB không vừa.",
        "- **Chia nhỏ vẫn chậm:** file 1 MB chia thành khối tối đa 190 byte cần 5264 khối, mỗi khối thêm một phép toán RSA.",
        "Đã chạy thử: mỗi lần giải mã RSA-2048 tốn khoảng 0,96 ms trên máy tác giả, tức cỡ mili giây; 5264 khối mất khoảng 5 giây để mở file 1 MB.",
        "### Sửa: mã hoá lai, AES-GCM cho nội dung",
        "**Hybrid** (mã hoá lai) dùng thuật toán nhanh cho nội dung lớn và RSA cho khoá nhỏ. **AES-256-GCM** dùng khoá AES 256 bit, vừa mã hoá vừa kiểm tra nội dung có bị sửa hay không.",
        "```java\nvar keyGen = javax.crypto.KeyGenerator.getInstance(\"AES\");\nkeyGen.init(256);\nvar dataKey = keyGen.generateKey();\nbyte[] iv = new byte[12];\nnew java.security.SecureRandom().nextBytes(iv);\n\nvar aes = javax.crypto.Cipher.getInstance(\"AES/GCM/NoPadding\");\naes.init(javax.crypto.Cipher.ENCRYPT_MODE, dataKey,\n    new javax.crypto.spec.GCMParameterSpec(128, iv));\nbyte[] ciphertext = aes.doFinal(fileBytes);",
        "- **Data key** (khoá mã hoá nội dung) là khoá AES ngẫu nhiên 32 byte, sinh riêng cho mỗi file.",
        "- **IV**, còn gọi là **nonce** (giá trị dùng một lần), là 12 byte ngẫu nhiên cho mỗi lần mã hoá.",
        "- **Auth tag** (mã kiểm tra tính toàn vẹn) dài 16 byte được GCM gắn vào **ciphertext** (nội dung đã mã hoá). Sửa dù một byte thì giải mã báo lỗi thay vì trả dữ liệu rác.",
        "### RSA-OAEP chỉ bọc khoá AES",
        "```java\nrsa.init(javax.crypto.Cipher.ENCRYPT_MODE, publicKey, oaep);\nbyte[] encryptedKey = rsa.doFinal(dataKey.getEncoded());",
        "- RSA-OAEP mã hoá 32 byte khoá AES thành **encrypted key** (khoá đã bọc) dài 256 byte với RSA-2048.",
        "- Cách dùng một khoá để bọc khoá nội dung gọi là **envelope encryption** (mã hoá phong bì).",
        "### Giải mã: mở khoá trước, mở nội dung sau",
        "```java\nrsa.init(javax.crypto.Cipher.DECRYPT_MODE, privateKey, oaep);\nbyte[] rawKey = rsa.doFinal(encryptedKey);\nvar restoredKey = new javax.crypto.spec.SecretKeySpec(rawKey, \"AES\");\naes.init(javax.crypto.Cipher.DECRYPT_MODE, restoredKey,\n    new javax.crypto.spec.GCMParameterSpec(128, iv));\nbyte[] restoredFile = aes.doFinal(ciphertext); // Kiểm tra tag trước khi trả bản rõ.",
        "| Dữ liệu | App cần gì? | Cách bảo vệ |\n|---|---|---|\n| Mật khẩu | Chỉ so sánh, không cần đọc lại | Hash một chiều |\n| Ảnh CCCD, hợp đồng khách tải lên | Mở lại bản gốc | Mã hoá hai chiều, có khoá để giải mã |",
        "| Thành phần lưu cùng file | Vai trò | Có cần bí mật không? |\n|---|---|---|\n| Encrypted key | Bản đã bọc của khoá AES | Lưu bản đã bọc, không lưu khoá AES rõ |\n| IV | Tham số để giải mã GCM | Không, nhưng không được trùng với cùng khoá |\n| Ciphertext kèm tag | Nội dung mã hoá và kiểm tra toàn vẹn | Không lưu bản rõ thay cho nó |",
        "### Bẫy hay gặp",
        "- **Dùng lại IV với cùng khoá:** GCM có thể lộ XOR (phép hoặc loại trừ theo bit) của hai bản rõ và cho phép kẻ tấn công giả tag.",
        "- **Tưởng IV không bí mật thì được dùng lại:** sinh IV bằng `SecureRandom` cho mỗi lần mã hoá. Mỗi file một khoá mới càng an toàn, nhưng vẫn không được lặp cặp khoá và IV.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Mật khẩu chỉ cần so sánh nên dùng hash, còn file cần đọc lại thì phải mã hoá. Tôi dùng AES-256-GCM với khoá riêng cho mỗi file và IV ngẫu nhiên 12 byte, rồi dùng RSA-OAEP bọc khoá AES thay vì mã hoá cả file bằng RSA. Tôi lưu encrypted key, IV và ciphertext kèm tag cùng nhau. Khi đọc, private key mở khoá AES, sau đó AES-GCM giải mã và kiểm tra tag. Không được dùng lại IV với cùng khoá vì có thể lộ thông tin bản rõ và bị giả tag.",
      ],
      predict: {
        question: "Mã hoá 1.000.000 byte bằng AES-GCM (tag 128 bit). Ciphertext dài bao nhiêu byte?",
        options: [
          "1.000.000, mã hoá không đổi độ dài",
          "1.000.016",
          "1.000.012, cộng thêm IV",
          "1.000.000 làm tròn lên bội số của 16",
        ],
        answer: 1,
        explain: "Đã chạy (JDK 21, `javax.crypto`): plaintext 1000000 byte, ciphertext 1000016 byte. GCM không cần padding, 16 byte thêm vào là auth tag. IV 12 byte phải tự lưu riêng.",
      },
      widgetTitle: "Mã hoá file 1 MB trước khi lưu",
      compare: [
        way(
          "RSA mã hoá thẳng cả file",
          `Cipher rsa = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
rsa.init(Cipher.ENCRYPT_MODE, publicKey, OAEP_SHA256);
byte[] ct = rsa.doFinal(fileBytes);   // fileBytes: 1 MB`,
          [
            ask("File 1 MB", bad("Đã chạy: `javax.crypto.IllegalBlockSizeException: Data must not be longer than 190 bytes`. 190 byte thì chạy, 191 byte là lỗi.")),
            ask("Chia thành khối 190 byte rồi RSA từng khối", bad("Đã đo (máy tác giả): 5264 khối, mỗi lần giải mã RSA-2048 khoảng 0,96 ms, tức khoảng **5 giây** để mở 1 MB. AES-GCM giải mã cùng 1 MB khoảng 11 ms.")),
          ],
          "RSA chỉ hợp để mã hoá dữ liệu rất nhỏ như một khoá.",
        ),
        way(
          "Hybrid: AES-GCM cho nội dung, RSA-OAEP bọc khoá",
          `SecretKey dataKey = aesKeyGen.generateKey();          // AES-256, mỗi file một khoá
byte[] iv = new byte[12];
secureRandom.nextBytes(iv);                            // IV mới cho mỗi lần mã hoá

Cipher aes = Cipher.getInstance("AES/GCM/NoPadding");
aes.init(Cipher.ENCRYPT_MODE, dataKey, new GCMParameterSpec(128, iv));
byte[] ct = aes.doFinal(fileBytes);                    // nội dung + tag 16 byte

Cipher rsa = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
rsa.init(Cipher.ENCRYPT_MODE, publicKey, OAEP_SHA256);
byte[] encKey = rsa.doFinal(dataKey.getEncoded());     // bọc 32 byte khoá AES

store(encKey, iv, ct);`,
          [
            ask("File 1 MB", ok("Đã chạy: ciphertext 1000016 byte, khoá AES 32 byte bọc thành encrypted key **256 byte**, giải mã lại so `Arrays.equals` ra `true`.")),
            ask("Ai đó sửa một byte trong file trên bucket", ok("Đã chạy (lật một bit ở byte thứ 100): `javax.crypto.AEADBadTagException: Tag mismatch`. Không có byte dữ liệu giả nào được trả ra.")),
          ],
          "Thuật toán nhanh lo dữ liệu lớn, RSA chỉ bọc khoá nhỏ.",
        ),
      ],
      after: [
        "`OAEP_SHA256` ở trên là `new OAEPParameterSpec(\"SHA-256\", \"MGF1\", MGF1ParameterSpec.SHA256, PSource.PSpecified.DEFAULT)`. Truyền rõ như vậy để bên giải mã (có thể là thư viện khác ngôn ngữ) dùng cùng tham số.",
        "Đã chạy thêm: gọi `init` lại **cùng một object** `Cipher` với cùng khoá và IV để mã hoá thì JDK chặn bằng `InvalidAlgorithmParameterException: Cannot reuse iv for GCM encryption`. Nhưng JDK chỉ nhớ trong object đó; tạo `Cipher` mới với IV cũ thì không ai chặn, nên việc sinh IV ngẫu nhiên là trách nhiệm của code.",
      ],
      takeaway: {
        lines: [
          "Hash cho thứ chỉ cần so sánh (mật khẩu). Mã hoá cho thứ phải đọc lại (file, số CCCD).",
          "Dữ liệu lớn: AES-GCM với IV 12 byte ngẫu nhiên. Khoá AES: RSA-OAEP bọc. Lưu encrypted key + IV + ciphertext.",
        ],
      },
      trap: {
        title: "`Cipher.getInstance(\"AES\")` trần",
        text: "Không ghi mode thì JDK dùng `AES/ECB/PKCS5Padding`: không IV, không tag, hai khối rõ giống nhau ra hai khối mã giống nhau nên lộ cấu trúc dữ liệu, và bị sửa cũng không phát hiện. Luôn ghi rõ `AES/GCM/NoPadding`.",
      },
      quiz: {
        question: "Vì sao không dùng RSA public key mã hoá thẳng file khách tải lên?",
        options: [
          "RSA không an toàn bằng AES",
          "RSA-2048 OAEP chỉ nhận tối đa 190 byte mỗi lần và rất chậm; dùng AES-GCM cho nội dung, RSA chỉ bọc khoá AES",
          "RSA không giải mã ngược được",
          "Java không hỗ trợ RSA",
        ],
        answer: 1,
        explain: "Đã chạy: file 1 MB báo `Data must not be longer than 190 bytes`. Hybrid giữ ưu điểm của RSA (chỉ cần public key để mã hoá) mà không chịu giới hạn kích thước.",
      },
      parts: [
        {
          id: "envelope-key-management",
          senior: true,
          title: "Envelope encryption và quản lý khoá: private key để ở đâu",
          intro: [
            "**Envelope encryption (mã hoá phong bì) dùng khoá nội dung riêng cho từng file và một khoá khác để bọc nó, giúp giữ khoá quan trọng ngoài app và xoay khoá mà không mã hoá lại nội dung.**",
            "### Ví dụ: hybrid vẫn nguy hiểm nếu private key nằm trong repo",
            "```text\nsrc/main/resources/private-key.pem\napplication.yml: chứa chuỗi private key",
            "Hybrid đã giải quyết kích thước và tốc độ, chưa giải quyết nơi giữ private key. Ai lấy được private key dùng chung là mở được mọi file.",
            "- File **PEM** (định dạng văn bản để lưu khoá) trong `src/main/resources` có thể đi theo bản build.",
            "- Chuỗi khoá trong `application.yml` có thể lộ cùng repo. Xoá khỏi bản hiện tại không thu hồi được bản đã lộ vì khoá còn trong lịch sử git và các bản clone.",
            "### Sửa: tách khoá nội dung và khoá bọc khoá",
            "- **DEK** (Data Encryption Key, khoá mã hoá nội dung) là khoá AES riêng cho mỗi file.",
            "- **KEK** (Key Encryption Key, khoá bọc khoá) dùng để bọc và mở DEK, không rời nơi giữ khoá.",
            "```text\nMã hoá: xin DEK rõ và DEK đã bọc, dùng DEK rõ mã hoá file.\nLưu: DEK đã bọc + keyId + version KEK + IV + ciphertext.\nGiải mã: gửi DEK đã bọc tới dịch vụ giữ KEK, nhận DEK rõ trong RAM.\nDùng DEK rõ để giải mã nội dung file.",
            "| Khoá | Vai trò | Nằm ở đâu? |\n|---|---|---|\n| **DEK** (Data Encryption Key, khoá mã hoá nội dung) | Khoá AES riêng cho mỗi file | Chỉ rõ trong RAM lúc mã hoá hoặc giải mã; trên đĩa chỉ có bản đã bọc |\n| **KEK** (Key Encryption Key, khoá bọc khoá) | Bọc và mở DEK | Trong dịch vụ giữ khoá hoặc thiết bị chuyên dụng, không rời khỏi đó |",
            "### Giữ KEK ở đâu?",
            "- **KMS** (Key Management Service, dịch vụ quản lý khoá) của cloud: AWS KMS, GCP Cloud KMS, Azure Key Vault giữ khoá không cho xuất ra. Quyền dùng quản lý qua **IAM** (quản lý danh tính và quyền truy cập), mỗi lần dùng có **audit log** (nhật ký kiểm toán).",
            "- App có thể gửi DEK đã bọc lên để mở. Hoặc app xin sinh sẵn bằng `GenerateDataKey` của AWS KMS, nhận cả DEK rõ và DEK đã bọc.",
            "- **HashiCorp Vault Transit**: tự host, app gửi dữ liệu tới dịch vụ để bọc hoặc mở khoá theo cùng mô hình.",
            "- **HSM** (Hardware Security Module, thiết bị phần cứng chuyên giữ khoá): ngân hàng hay dùng vì có chứng nhận như FIPS 140.",
            "### Xoay khoá: bọc lại DEK, giữ nguyên nội dung",
            "**Rotation** (xoay khoá) là đổi KEK định kỳ hoặc khi nghi bị lộ.",
            "```text\nMở DEK đã bọc bằng KEK cũ.\nBọc lại DEK bằng KEK mới.\nGiữ nguyên ciphertext của file, cập nhật keyId và version KEK đi kèm.",
            "- Chỉ bọc lại các DEK vài trăm byte mỗi file, không phải mã hoá lại cả terabyte nội dung.",
            "- Lưu `keyId` và version KEK cạnh mỗi file để biết dùng khoá nào mở. KMS giữ các version cũ để dữ liệu cũ vẫn giải mã được.",
            "### App mã hoá trước hay storage tự mã hoá?",
            "| Cách | Khi nào mã hoá? | Bảo vệ được gì? | Giới hạn |\n|---|---|---|---|\n| **Server-side encryption** (storage mã hoá), như SSE-S3, SSE-KMS, MinIO SSE với KMS | Storage tự mã hoá lúc ghi đĩa, trong suốt với app | Mất ổ đĩa hoặc lộ bản sao lưu vật lý | Ai có quyền đọc object vẫn nhận bản rõ; credential lộ hoặc policy sai vẫn nguy hiểm |\n| **Client-side encryption** (app mã hoá trước khi upload) | App mã hoá rồi mới `putObject` | Storage chỉ giữ ciphertext, lộ bucket vẫn không đọc được nếu không có quyền mở khoá | App tự lo khoá; không xem trước trên console, không quét virus hay tìm kiếm nội dung phía storage |",
            "### Bẫy hay gặp",
            "- **Khoá bọc an toàn nhưng private key vẫn ở trong repo:** người có khoá đó vẫn mở được dữ liệu. Private key hay KEK phải ở nơi giữ khoá chuyên dụng, app chỉ gọi API.",
            "- **Coi SSE là chống lộ bucket:** storage giải mã cho người có quyền đọc, nên credential lộ hoặc policy sai vẫn có thể làm lộ bản rõ.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Tôi dùng DEK riêng cho mỗi file và KEK trong KMS, Vault hoặc HSM để bọc DEK. KEK không rời nơi giữ khoá, còn DEK rõ chỉ ở RAM khi app cần mã hoá hoặc giải mã. Khi xoay KEK, tôi bọc lại DEK và lưu keyId cùng version, không mã hoá lại toàn bộ nội dung. SSE bảo vệ dữ liệu trên đĩa nhưng người có quyền đọc object vẫn nhận bản rõ. Nếu cần bảo vệ cả khi bucket bị lộ, app mã hoá trước khi upload và tự quản lý việc gọi dịch vụ giữ khoá.",
          ],
          widgetTitle: "Private key để ở đâu",
          compare: [
            way(
              "Private key trong code hoặc config",
              `# application.yml
app:
  crypto:
    private-key: |
      -----BEGIN PRIVATE KEY-----
      MIIEvQIBADANBgkqhkiG9w0BAQEFAASC...`,
              [
                ask("Repo git bị lộ hoặc một dev nghỉ việc giữ bản clone", bad("Có private key là mở được mọi file, kể cả bản sao lưu cũ. Xoá commit cũng không thu hồi được bản đã clone.")),
                ask("Cần xoay khoá hằng năm", bad("Phải giải mã và mã hoá lại mọi file, rồi deploy lại app với key mới.")),
                ask("Kiểm toán hỏi ai đã giải mã file nào", bad("Không có log, key nằm trong bộ nhớ của mọi instance.")),
              ],
              "Bí mật mạnh nhất hệ thống nằm ở chỗ dễ lộ nhất.",
            ),
            way(
              "Envelope: KEK trong KMS, DEK mỗi file",
              `// mã hoá
var dk = kms.generateDataKey(keyId);          // plaintext + encrypted DEK
byte[] ct = aesGcm(dk.plaintext(), iv, fileBytes);
store(dk.encrypted(), keyId, iv, ct);
wipe(dk.plaintext());

// giải mã
byte[] dek = kms.decrypt(encryptedDek);       // IAM + audit log
byte[] file = aesGcmDecrypt(dek, iv, ct);`,
              [
                ask("Repo git bị lộ hoặc một dev nghỉ việc giữ bản clone", ok("Không có khoá nào trong repo. DEK đã bọc vô dụng nếu không gọi được KMS.")),
                ask("Cần xoay khoá hằng năm", ok("KMS tạo version KEK mới; chỉ bọc lại DEK, nội dung file giữ nguyên.")),
                ask("Kiểm toán hỏi ai đã giải mã file nào", ok("Mỗi lần `Decrypt` có trong audit log của KMS, kèm danh tính gọi.")),
              ],
              "KEK không rời KMS, app chỉ cầm DEK trong RAM khi cần.",
            ),
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Private key hay KEK không nằm trong code, git hay file config: để trong KMS, Vault hoặc HSM, app chỉ gọi API.",
              "Envelope: DEK riêng mỗi file, KEK bọc DEK, nên xoay khoá chỉ là bọc lại DEK.",
              "SSE của S3 hay MinIO chống mất đĩa; muốn lộ bucket vẫn an toàn thì mã hoá trước khi upload.",
            ],
          },
          trap: {
            title: "Coi server-side encryption là đủ",
            text: "Với SSE, storage tự giải mã cho bất kỳ ai có quyền đọc object. Credential lộ hay bucket policy sai thì kẻ tấn công nhận bản rõ. Dữ liệu cực nhạy cảm cần client-side encryption hoặc ít nhất SSE-KMS với quyền dùng key tách riêng khỏi quyền đọc bucket.",
          },
          quiz: {
            question: "Hệ thống có 10 TB file đã mã hoá theo envelope encryption, cần xoay KEK. Việc chính phải làm là gì?",
            options: [
              "Giải mã rồi mã hoá lại toàn bộ 10 TB bằng khoá mới",
              "Mở các DEK đã bọc bằng KEK cũ rồi bọc lại bằng KEK mới; nội dung file giữ nguyên",
              "Đổi IV của mọi file",
              "Không làm được, phải tạo bucket mới",
            ],
            answer: 1,
            explain: "KEK chỉ bọc DEK, mỗi DEK vài trăm byte. Đó là lý do envelope encryption cho phép xoay khoá rẻ.",
          },
        },
      ],
    },
    {
      id: "ghep-chan",
      scene: "ghep-chan",
      title: "Bài tập: lỗ hổng nào, chặn thế nào?",
      intro: [
        "**Bài tập ghép lỗ hổng với cách chặn giúp bạn chọn biện pháp bảo vệ đúng chỗ cho từng tình huống.**",
        "- Mỗi dòng là một tình huống riêng.",
        "- Chọn cách chặn phù hợp nhất cho tình huống đó.",
      ],
      widgetTitle: "Chọn cách chặn",
      drill: {
        choices: [
          "Prepared statement",
          "Mã hoá đầu ra",
          "Kiểm tra quyền theo object",
          "Allowlist và chặn IP nội bộ",
          "Chuẩn hoá đường dẫn rồi kiểm tra",
          "Hash chậm có salt",
        ],
        summary: "Mỗi lỗ hổng có một cách chặn đúng chỗ: tách dữ liệu khỏi lệnh, mã hoá đầu ra, quyền theo object, kiểm tra đích, chuẩn hoá, hay làm chậm kẻ dò.",
        items: [
          { q: "Ô tìm kiếm ghép chuỗi vào câu SQL, đầu vào `' OR '1'='1` trả về mọi dòng.", a: "Prepared statement", why: "Câu SQL cố định, giá trị truyền riêng." },
          { q: "Bình luận chứa `<script>` chạy trên trình duyệt của mọi người xem.", a: "Mã hoá đầu ra", why: "Ký tự đặc biệt thành thực thể, được hiển thị chứ không chạy." },
          { q: "Đổi `/orders/1` thành `/orders/2` xem được đơn của người khác.", a: "Kiểm tra quyền theo object", why: "Phải kiểm tra người gọi sở hữu object ở mọi endpoint." },
          { q: "Chức năng xem trước liên kết bị trỏ tới `http://169.254.169.254/`.", a: "Allowlist và chặn IP nội bộ", why: "Phân giải DNS rồi chặn loopback, private, link-local." },
          { q: "Tải file theo tên bị dùng với `../../etc/passwd`.", a: "Chuẩn hoá đường dẫn rồi kiểm tra", why: "`normalize` rồi `startsWith(base)` chặn `..`; thêm `toRealPath` để bắt symlink, và tốt nhất tra file bằng id do hệ thống cấp." },
          { q: "Cơ sở dữ liệu bị lộ, kẻ trộm dò mật khẩu hàng loạt.", a: "Hash chậm có salt", why: "bcrypt, PBKDF2, Argon2 làm mỗi lần thử đắt." },
        ],
      },
    },
  ],
  cards: [
    { q: "SQL injection chặn thế nào?", a: "Prepared statement hoặc tham số có tên: câu SQL cố định, giá trị truyền riêng. Tên cột và ORDER BY không bind được nên dùng allowlist. Đừng tự escape." },
    { q: "XSS chặn thế nào?", a: "Mã hoá đầu ra theo ngữ cảnh (HTML, thuộc tính, JS, URL), dùng template engine mã hoá mặc định, thêm Content-Security-Policy, cookie HttpOnly. Cẩn thận th:utext và dangerouslySetInnerHTML." },
    { q: "IDOR là gì, chặn thế nào?", a: "Biết id là xem được dữ liệu người khác vì thiếu kiểm tra quyền theo object. Kiểm tra sở hữu ở mọi endpoint, truy vấn kèm chủ sở hữu. UUID không thay thế phân quyền." },
    { q: "SSRF là gì, chặn thế nào?", a: "Server bị lừa gọi URL do người dùng đưa, tới dịch vụ nội bộ hay metadata cloud (169.254.169.254). Allowlist, phân giải DNS rồi chặn IP loopback/private/link-local, tắt redirect, IMDSv2." },
    { q: "Path traversal chặn thế nào?", a: "Tốt nhất: người dùng đưa id do hệ thống cấp, server tra tên file đã lưu. Nếu phải nhận đường dẫn: normalize rồi startsWith chỉ xét cú pháp; thêm toRealPath để bắt symlink trỏ ra ngoài, và không cho bên ngoài ghi vào thư mục đó." },
    { q: "Vì sao không dùng SHA-256 thường cho mật khẩu?", a: "Quá nhanh (khoảng 10 triệu lần mỗi giây một luồng). Dùng bcrypt, PBKDF2, Argon2 có salt: mỗi lần băm mất cỡ trăm mili giây, kẻ dò đắt hơn hàng triệu lần." },
  ],
  modelAnswer:
    "Hầu hết lỗ hổng injection đến từ việc để dữ liệu bị hiểu thành lệnh. SQL injection em chặn bằng prepared statement, tên cột thì allowlist. XSS em chặn bằng mã hoá đầu ra theo ngữ cảnh và Content-Security-Policy. IDOR em chặn bằng kiểm tra quyền theo object ở mọi endpoint, id ngẫu nhiên không thay được phân quyền. SSRF em allowlist, phân giải DNS rồi chặn IP nội bộ và tắt redirect. Path traversal thì em ưu tiên tra file bằng id do hệ thống cấp thay cho đường dẫn của khách; nếu phải nhận đường dẫn thì normalize rồi startsWith chỉ xét cú pháp, nên em thêm toRealPath để bắt symlink trỏ ra ngoài và không cho bên ngoài ghi vào thư mục đó. Mật khẩu em dùng hash chậm có salt như bcrypt hay Argon2 qua PasswordEncoder.",
};
