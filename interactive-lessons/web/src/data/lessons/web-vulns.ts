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
        "Nối chuỗi đầu vào của người dùng vào câu SQL cho phép họ **sửa câu lệnh**. Đầu vào `' OR '1'='1` làm điều kiện luôn đúng và trả về mọi dòng.",
        "Cách chặn bền vững: **câu lệnh tham số hoá** (prepared statement). Câu SQL cố định, giá trị truyền riêng và luôn được coi là dữ liệu.",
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
        "SQL injection biến dữ liệu thành lệnh chạy trên database. XSS là cùng kiểu lỗi đó, nhưng chạy trên trình duyệt. {{xss}} xảy ra khi dữ liệu người dùng được in ra HTML mà **không mã hoá**, nên trình duyệt chạy nó như mã. Kẻ tấn công lấy được phiên đăng nhập hay thao tác thay nạn nhân.",
        "Cách chặn chính: **mã hoá đầu ra** theo ngữ cảnh (HTML, thuộc tính, JavaScript, URL). Thêm **Content-Security-Policy** làm lớp phòng thủ thứ hai.",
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
        "Hai lỗi trước là dữ liệu bị hiểu thành mã. IDOR thì khác: mã chạy đúng, nhưng thiếu kiểm tra quyền. {{idor}}: API trả dữ liệu chỉ nhờ biết **id**, không kiểm tra người gọi có **sở hữu** object. Đổi `/orders/1` thành `/orders/2` là xem được đơn người khác.",
        "Đứng đầu danh sách rủi ro API của OWASP (gọi là Broken Object Level Authorization).",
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
            "IDOR là xem được object của người khác. Một lỗi họ hàng: client **tự gán field** mà đáng lẽ chỉ server được đặt.",
            "Controller nhận thẳng entity: `PUT /users/me` với `@RequestBody User user` rồi `repo.save(user)`. Entity có `name`, `phone` nhưng cũng có `role`, `balance`, `enabled`. Client gửi `{\"name\":\"An\",\"role\":\"ADMIN\"}`. Jackson thấy entity có setter `setRole` nên gán, và `save` ghi `ADMIN` vào DB.",
            "Cách chặn: **DTO riêng** chỉ chứa field cho phép (`UpdateProfileRequest(name, phone)`), rồi copy từng field vào entity. Field không có trong DTO thì client gửi gì cũng bị bỏ qua (Spring Boot mặc định bỏ qua field lạ).",
            "`@JsonIgnore` hoặc `@JsonProperty(access = READ_ONLY)` trên entity cũng chặn được, nhưng đó là **danh sách cấm**: thêm field nhạy cảm mới mà quên đánh dấu là lộ. DTO là **danh sách cho phép**: field mới mặc định không nhận.",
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
        "IDOR là người dùng đọc dữ liệu không phải của mình. SSRF là người dùng mượn chính server để gọi tới chỗ họ không với tới được. {{ssrf}} xảy ra khi server gọi một URL do người dùng đưa (xem trước liên kết, tải ảnh, webhook). Kẻ tấn công trỏ URL vào **dịch vụ nội bộ** hay địa chỉ metadata của cloud (`169.254.169.254`).",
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
        "Ví dụ đời thường: tủ hồ sơ chỉ nên nhận **mã hồ sơ** từ khách, không nhận địa chỉ kệ do khách tự ghi. Khách ghi địa chỉ kệ thì có thể ghi một chỗ ngoài tủ.",
        "SSRF lừa server gọi ra mạng; path traversal lừa server đọc file. Khi server đọc file theo tên người dùng đưa, đầu vào kiểu `../../etc/passwd` có thể thoát khỏi thư mục gốc. Có hai lớp phòng thủ:",
        "- **Lớp 1, đường dẫn nhìn có nằm trong thư mục gốc không**: `normalize` bỏ các `..` về mặt chữ rồi `startsWith(base)`. Lớp này chỉ xét **cú pháp**.",
        "- **Lớp 2, file thật sự nằm ở đâu**: một liên kết tượng trưng (symlink) nằm trong thư mục gốc có thể trỏ ra ngoài. Đường dẫn nhìn đúng nhưng file mở ra là file khác. `toRealPath()` giải các symlink rồi mới so với thư mục gốc.",
        "Cách chắc nhất là **không nhận đường dẫn**: người dùng chỉ đưa một id do hệ thống cấp, server tra tên file đã lưu theo id, rồi mở file nằm trong thư mục được phép. Thư mục đó cũng không được cho bên ngoài ghi hay tạo symlink vào.",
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
        "Không lưu mật khẩu thô, cũng không dùng hash nhanh như SHA-256: kẻ trộm dữ liệu thử được **hàng triệu mật khẩu mỗi giây**. Dùng hash **chậm** có {{salt}}: bcrypt, PBKDF2, Argon2.",
        "Bài Spring Security đã nói BCrypt. Ở đây xem vì sao độ chậm là điều cốt lõi.",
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
        "Mật khẩu thì băm một chiều vì app không bao giờ cần đọc lại, chỉ cần so sánh. Nhưng ảnh CCCD, hợp đồng khách tải lên thì app phải **mở lại được**, nên cần **mã hoá** (hai chiều, có khoá là giải ra bản gốc) chứ không phải hash.",
        "Yêu cầu hay gặp: file khách tải lên lưu ở MinIO hay S3 phải được mã hoá, ai lấy được bucket cũng không đọc được. Ý đầu tiên thường là \"dùng RSA public key mã hoá cả file\". Có hai vấn đề:",
        "- **Giới hạn kích thước**: RSA-2048 với padding OAEP SHA-256 chỉ nhận tối đa **190 byte** mỗi lần (256 - 2 x 32 - 2). Một file 1 MB không vừa.",
        "- **Chậm**: chia file thành khối 190 byte thì 1 MB thành 5264 khối, mỗi khối là một phép toán RSA tốn cỡ mili giây.",
        "Cách làm chuẩn là **mã hoá lai (hybrid)**, mỗi thuật toán làm đúng việc của nó:",
        "- **AES-256-GCM cho nội dung**: mỗi file một khoá AES ngẫu nhiên 32 byte (gọi là data key) và một **IV** (còn gọi nonce) ngẫu nhiên **12 byte**. GCM vừa mã hoá vừa sinh **auth tag** 16 byte, nên ai sửa một byte thì lúc giải mã báo lỗi thay vì trả rác.",
        "- **RSA-OAEP bọc khoá**: dùng public key mã hoá 32 byte của khoá AES, ra **encrypted key** 256 byte với RSA-2048. Cách bọc khoá này gọi là envelope encryption.",
        "- **Lưu cùng nhau**: encrypted key + IV + ciphertext (đã kèm tag). IV không bí mật, chỉ cần không trùng.",
        "- **Giải mã**: private key mở encrypted key ra khoá AES, rồi AES-GCM giải mã nội dung và kiểm tra tag.",
        "**Không bao giờ dùng lại IV với cùng khoá**: GCM mà lặp cặp (khoá, IV) thì lộ XOR của hai bản rõ và kẻ tấn công có thể giả được tag. Sinh IV bằng `SecureRandom` cho mỗi lần mã hoá; mỗi file một khoá mới thì càng an toàn.",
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
            "Hybrid đã giải quyết kích thước và tốc độ. Câu hỏi senior tiếp theo: **private key nằm ở đâu**? Ai có nó là mở được mọi file.",
            "Hay gặp trong dự án: file PEM nằm trong `src/main/resources`, hoặc chuỗi key trong `application.yml`. Lộ repo hay một bản build là lộ toàn bộ dữ liệu, và không thu hồi được vì key đã nằm vĩnh viễn trong lịch sử git.",
            "**Envelope encryption** tách hai loại khoá:",
            "- **Data key (DEK)**: khoá AES riêng cho mỗi file, chỉ ở dạng rõ trong RAM lúc mã hoá hay giải mã, trên đĩa chỉ có bản đã bọc.",
            "- **Key encryption key (KEK)**: khoá bọc DEK, nằm trong KMS, Vault hoặc HSM và **không bao giờ rời khỏi đó**. App gửi DEK đã bọc lên để mở, hoặc xin sinh sẵn: `GenerateDataKey` của AWS KMS trả cả DEK rõ lẫn DEK đã bọc.",
            "Chỗ giữ KEK:",
            "- **KMS của cloud** (AWS KMS, GCP Cloud KMS, Azure Key Vault): key không xuất ra được, quyền dùng qua IAM, mỗi lần dùng có audit log.",
            "- **HashiCorp Vault (Transit)**: tự host, cùng mô hình gửi dữ liệu lên để bọc hay mở.",
            "- **HSM**: thiết bị phần cứng chuyên giữ khoá, ngân hàng hay dùng vì có chứng nhận như FIPS 140.",
            "**Xoay khoá (rotation)**: đổi KEK định kỳ hoặc khi nghi lộ. Nhờ envelope, chỉ cần bọc lại các DEK (vài trăm byte mỗi file) bằng KEK mới, không phải mã hoá lại cả terabyte nội dung. Lưu kèm `keyId` và version của KEK cạnh mỗi file để biết dùng key nào mở; KMS giữ các version cũ để vẫn giải mã được dữ liệu cũ.",
            "**Mã hoá trước khi upload hay để storage tự mã hoá?**",
            "- **Server-side encryption** (SSE-S3, SSE-KMS, MinIO SSE với KMS): storage mã hoá khi ghi đĩa, trong suốt với app. Chống mất ổ đĩa hay lộ bản sao lưu vật lý, nhưng ai có quyền đọc bucket (credential lộ, policy sai) vẫn tải về **bản rõ**.",
            "- **Client-side encryption** (app mã hoá rồi mới `putObject`): storage chỉ giữ ciphertext, lộ bucket vẫn không đọc được. Đổi lại app tự lo khoá, không xem trước file trên console, không quét virus hay tìm kiếm theo nội dung ở phía storage.",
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
      intro: ["Mỗi dòng là một tình huống. Chọn cách chặn phù hợp nhất."],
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
