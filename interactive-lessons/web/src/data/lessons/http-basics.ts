import type { Lesson } from "../types";

// Foundation layer under the REST, MVC flow and Security lessons. The curl -v outputs below were run against a minimal
// JDK 21 com.sun.net.httpserver server (curl 8.7.1, localhost:8089); the HTTP/2 lines come from `curl -v https://example.com`.
// Outputs are trimmed (some User-Agent, Accept and Date lines removed). The JDK server prints header names as "Content-type" and "Set-cookie": header names are case-insensitive.
export const httpBasics: Lesson = {
  slug: "http-basics",
  crumb: "HTTP nhập môn",
  videoDir: "/videos/http-basics",
  videoVersion: "0",
  scenes: [],
  title: "HTTP nhập môn: request và response thật sự trông thế nào",
  subtitle:
    "Một request và response trên dây gồm những gì, method an toàn và idempotent, các họ status code, những header phải biết, cookie với session và token, debug bằng curl -v và DevTools, keep-alive với HTTP/2, HTTPS.",
  openingQuiz: {
    question: "Bạn gọi `POST /orders` và nhận `HTTP/1.1 201 Created`. Thông tin nào cho biết đơn vừa tạo nằm ở đâu?",
    options: ["Header `Host`", "Header `Location`", "Header `Content-Length`", "Không có, phải gọi `GET /orders` để tìm"],
    answer: 1,
    explain:
      "Response `201` thường kèm header `Location` trỏ tới resource mới, ví dụ `Location: /orders/43`. `Host` là header của request, nói client gọi tới máy nào.",
  },
  roadmap: [
    "Chặng 1: một request và response trên dây gồm start line, header, dòng trống, body; method nào an toàn, method nào idempotent.",
    "Chặng 2: các họ status code 1xx tới 5xx và những code hay gặp; các header quan trọng; cookie, session và token ở mức nhập môn.",
    "Chặng 3: debug bằng `curl -v` và tab Network của DevTools; HTTP/1.1 keep-alive với HTTP/2; HTTPS trong một đoạn.",
  ],
  sections: [
    {
      id: "wire-format",
      title: "Phần 1: Request và response trên dây",
      intro: [
        "**HTTP là giao thức trao đổi request (yêu cầu) và response (phản hồi) giữa client (bên gửi yêu cầu) và server (bên xử lý), để client yêu cầu và nhận dữ liệu.**",
        "HTTP/1.1 có phần mở đầu và header dạng văn bản, gửi qua kết nối **TCP** (kết nối truyền dữ liệu tin cậy). Đây là dữ liệu được trao đổi khi bạn gọi API bằng Postman hay viết `@GetMapping`, không chỉ là annotation trong code.",
        "### Ví dụ: request đọc một đơn hàng",
        "```text\nGET /orders/42 HTTP/1.1\nHost: localhost:8089\nAccept: */*\n\n",
        "### Bốn phần của request, theo đúng thứ tự",
        "| Phần | Nội dung | Ví dụ hoặc quy tắc |\n|---|---|---|\n| Start line, còn gọi là request line (dòng yêu cầu) | Method (thao tác), path (đường dẫn), phiên bản | `GET /orders/42 HTTP/1.1` |\n| Header (thông tin đi kèm) | Mỗi dòng một cặp `Tên: giá trị` | `Host: localhost:8089`, `Accept: */*` |\n| Dòng trống | Báo hết phần header | Nằm giữa header và body |\n| Body (nội dung gửi kèm), có thể không có | Dữ liệu như JSON của `POST` | `GET` thường không có body |",
        "### Response khác request ở đâu?",
        "Response có cùng thứ tự các phần, nhưng mở đầu bằng **status line** (dòng trạng thái), thay vì method và path. Dòng này gồm phiên bản, mã trạng thái và cụm mô tả, ví dụ `HTTP/1.1 200 OK`.",
        "### Quy tắc về header và độ dài body",
        "- Tên header **không phân biệt hoa thường**.",
        "- `Host` là header bắt buộc của request HTTP/1.1. Một máy chủ có thể phục vụ nhiều tên miền trên cùng IP (địa chỉ mạng), nên server cần biết client gọi tên miền nào.",
        "- `Content-Length` cho biết độ dài body bằng **byte**, không phải số ký tự.",
        "- `Transfer-Encoding: chunked` cho phép gửi body từng khúc khi chưa biết trước tổng độ dài.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> HTTP trao đổi request và response giữa client và server; HTTP/1.1 gửi phần mở đầu và header dạng văn bản qua TCP. Request gồm request line, header, dòng trống và body nếu có. Response có cấu trúc tương tự nhưng bắt đầu bằng status line chứa phiên bản, mã trạng thái và cụm mô tả. Request HTTP/1.1 cần `Host` để xác định tên miền; độ dài body được xác định bằng `Content-Length` hoặc gửi từng khúc với `Transfer-Encoding: chunked`.",
      ],
      predict: {
        question: "Gọi `curl -v http://localhost:8089/orders/42`. Dòng nào curl in ra là dòng **đầu tiên** server nhận được?",
        options: ["`Host: localhost:8089`", "`GET /orders/42 HTTP/1.1`", "`HTTP/1.1 200 OK`", "`{\"id\":42,\"status\":\"PAID\"}`"],
        answer: 1,
        explain:
          "Request luôn mở đầu bằng request line: method, path, phiên bản. Header đứng sau. `HTTP/1.1 200 OK` là dòng đầu của response, server gửi về chứ không nhận.",
      },
      board: {
        title: "Một request và response thật, in bằng curl -v",
        highlight: "curl -v",
        chips: ["Request line", "Header", "Dòng trống", "Body", "Status line"],
        cards: [
          {
            title: "GET một đơn hàng",
            diagram: {
              kind: "flow",
              steps: ["Request line: GET /orders/42 HTTP/1.1", "Header: Host, User-Agent, Accept", "Dòng trống: hết header", "Server xử lý"],
              ok: ["Status line", "HTTP/1.1 200 OK"],
              bad: ["Header và body", "Content-Type, Content-Length, rồi JSON"],
              neutral: true,
            },
            notes: [
              "Dòng bắt đầu bằng `>` là curl **gửi đi**, dòng bắt đầu bằng `<` là server **trả về**, dòng `{ [25 bytes data]` là curl báo nhận body.",
              "Đây là output thật từ một server Java tối giản (JDK 21 `HttpServer`). Server này in `Content-type` chữ thường, vẫn đúng vì tên header không phân biệt hoa thường.",
            ],
            code: `$ curl -v http://localhost:8089/orders/42
> GET /orders/42 HTTP/1.1
> Host: localhost:8089
> User-Agent: curl/8.7.1
> Accept: */*
>
< HTTP/1.1 200 OK
< Date: Thu, 26 Nov 2026 10:28:23 GMT
< Content-type: application/json
< Content-length: 25
< Cache-control: private, max-age=60
<
{"id":42,"status":"PAID"}`,
            takeaway: "Start line, header, dòng trống, body: cả request lẫn response",
          },
          {
            title: "POST có body",
            diagram: {
              kind: "flow",
              steps: ["POST /orders HTTP/1.1", "Content-Type: application/json", "Content-Length: 30", "Dòng trống, rồi 30 byte JSON"],
              ok: ["Status line", "HTTP/1.1 201 Created"],
              bad: ["Header Location", "/orders/43: đơn mới nằm ở đây"],
              neutral: true,
            },
            notes: ["`Content-Type` nói body là gì, `Content-Length` nói body dài bao nhiêu byte. Thiếu `Content-Type: application/json` thì Spring không biết đọc body thành object."],
            code: `$ curl -v -X POST -H 'Content-Type: application/json' \\
       -d '{"product":"Keyboard","qty":1}' http://localhost:8089/orders
> POST /orders HTTP/1.1
> Host: localhost:8089
> Content-Type: application/json
> Content-Length: 30
>
< HTTP/1.1 201 Created
< Content-type: application/json
< Content-length: 24
< Location: /orders/43
<
{"id":43,"status":"NEW"}`,
            takeaway: "Body đi kèm Content-Type và Content-Length",
          },
        ],
        conclusion: "**Kết luận:** mọi thứ Spring cho bạn (`@RequestBody`, `@RequestHeader`, `ResponseEntity`) chỉ là cách đọc và viết mấy dòng chữ này.",
      },
      takeaway: {
        lines: [
          "Request: request line, header, dòng trống, body. Response: status line, header, dòng trống, body.",
          "`Host` là header bắt buộc của HTTP/1.1. Tên header không phân biệt hoa thường.",
        ],
      },
      quiz: {
        question: "Server đọc tới đâu thì biết phần header của request đã hết?",
        options: ["Khi gặp header `Content-Length`", "Khi gặp một dòng trống", "Sau đúng 10 dòng", "Khi kết nối TCP đóng"],
        answer: 1,
        explain:
          "Một dòng trống ngăn header với body. Sau dòng trống, server dùng `Content-Length` (hoặc `chunked`) để biết đọc body bao nhiêu byte.",
      },
    },
    {
      id: "methods",
      title: "Phần 2: Method, safe và idempotent",
      intro: [
        "**HTTP method là thao tác ở đầu request line, cho server biết client muốn làm gì với resource (tài nguyên).**",
        "### Ví dụ: gửi lại request khi mạng chập chờn",
        "```text\nPUT /orders/42 HTTP/1.1\nHost: localhost:8089\nContent-Type: application/json\nContent-Length: 17\n\n{\"status\":\"PAID\"}",
        "Gửi lại cùng yêu cầu đặt trạng thái đơn `42` thành `PAID` thì trạng thái cuối vẫn như nhau. Ngược lại, gửi `POST /orders` hai lần có thể tạo hai đơn.",
        "### Safe và idempotent khác nhau thế nào?",
        "| Tính chất | Nghĩa theo chuẩn HTTP | Vì sao cần biết? |\n|---|---|---|\n| Safe (an toàn, chỉ đọc) | Client không yêu cầu thay đổi trạng thái server | Trình duyệt, crawler (công cụ thu thập trang) và cache (bộ nhớ đệm) có thể gọi lại mà không yêu cầu sửa dữ liệu |\n| Idempotent (lặp lại không đổi kết quả cuối) | Gửi một lần hay nhiều lần thì trạng thái cuối trên server như nhau | Client có thể gửi lại khi mạng chập chờn mà không gây thêm thay đổi ngoài yêu cầu ban đầu |",
        "### Bảng method cần nhớ",
        "| Method | Safe? | Idempotent? | Ý nghĩa |\n|---|---|---|---|\n| `GET` | Có | Có | Đọc resource |\n| `HEAD` | Có | Có | Giống `GET` nhưng chỉ trả header, không có body |\n| `OPTIONS` | Có | Có | Hỏi các method được phép; trình duyệt dùng cho CORS preflight (yêu cầu kiểm tra trước khi gọi khác nguồn) |\n| `PUT` | Không | Có | Đặt lại cùng giá trị thì trạng thái cuối không đổi |\n| `DELETE` | Không | Có | Xoá lại cùng resource thì trạng thái cuối vẫn là đã xoá |\n| `POST` | Không | Không được đảm bảo | Gửi hai lần có thể tạo hai đơn |\n| `PATCH` | Không | Tuỳ nội dung sửa | Phải xét thao tác sửa cụ thể |",
        "- Method safe cũng idempotent vì client không yêu cầu sửa trạng thái server.",
        "- `PUT` và `DELETE` không safe vì có thay đổi dữ liệu, dù chúng idempotent.",
        "- Cách đặt URL và chọn method cho API được bàn kỹ trong bài REST API Design; ở đây cần nắm ý nghĩa và tính chất của từng method.",
        "### Bẫy hay gặp",
        "- **Resource không hỗ trợ method thì trả `405 Method Not Allowed`.** Header `Allow` liệt kê các method được phép.",
        "- **Có URL không có nghĩa gọi method nào cũng được.** Trong Spring Boot, gọi `DELETE` vào URL chỉ có `@PostMapping` cũng nhận `405`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> HTTP method cho biết thao tác client muốn thực hiện với resource. Safe nghĩa là không yêu cầu sửa trạng thái server, còn idempotent nghĩa là gọi lặp lại vẫn có cùng trạng thái cuối. `GET`, `HEAD`, `OPTIONS` có cả hai tính chất; `PUT`, `DELETE` chỉ idempotent. `POST` không đảm bảo idempotent, còn `PATCH` tuỳ nội dung sửa. Method không được resource hỗ trợ sẽ nhận `405` kèm `Allow`.",
      ],
      board: {
        title: "Gọi sai method: 405 và header Allow",
        highlight: "405",
        chips: ["Safe", "Idempotent", "Allow"],
        cards: [
          {
            title: "DELETE vào URL chỉ nhận POST",
            diagram: {
              kind: "pipe",
              from: "DELETE /orders",
              via: "Server: /orders chỉ nhận POST",
              to: "405 Method Not Allowed + Allow: POST",
              skipped: ["404 (URL có tồn tại)", "500 (server không hỏng)"],
              skippedLabel: "Không phải",
            },
            notes: ["URL có thật, chỉ method sai, nên không phải 404. Header `Allow` giúp client biết phải gọi gì."],
            code: `$ curl -v -X DELETE http://localhost:8089/orders
> DELETE /orders HTTP/1.1
> Host: localhost:8089
>
< HTTP/1.1 405 Method Not Allowed
< Allow: POST
< Content-type: application/json
< Content-length: 30
<
{"error":"Method Not Allowed"}`,
            takeaway: "URL đúng, method sai: 405 kèm Allow",
          },
        ],
        conclusion: "**Kết luận:** safe là chỉ đọc, idempotent là gửi lại không gây thêm hậu quả. Mọi method safe đều idempotent, chiều ngược lại thì không.",
      },
      cheat: [
        { name: "GET", one: "Đọc resource. Safe, idempotent", say: "GET chỉ để đọc, không được đổi dữ liệu, nên cache và retry thoải mái." },
        { name: "HEAD", one: "Như GET nhưng chỉ lấy header", say: "HEAD dùng để kiểm tra resource có tồn tại, kích thước hay thời điểm sửa mà không tải body." },
        { name: "OPTIONS", one: "Hỏi server cho phép những gì", say: "OPTIONS trả các method được phép; trình duyệt gửi nó làm preflight trước request CORS phức tạp." },
        { name: "POST", one: "Tạo mới hoặc chạy một hành động. Không idempotent", say: "POST gửi hai lần có thể tạo hai bản ghi, nên retry POST cần thêm cơ chế như Idempotency-Key." },
        { name: "PUT", one: "Thay toàn bộ resource. Idempotent", say: "PUT gửi lại cùng nội dung thì trạng thái cuối vẫn vậy." },
        { name: "PATCH", one: "Sửa một phần. Tùy nội dung", say: "PATCH đặt giá trị thì idempotent, PATCH kiểu tăng thêm 1 thì không." },
        { name: "DELETE", one: "Xoá resource. Idempotent", say: "DELETE lần hai có thể trả 404 nhưng trạng thái cuối vẫn là resource không còn." },
      ],
      takeaway: {
        lines: ["Safe: GET, HEAD, OPTIONS. Idempotent: thêm PUT và DELETE. POST thì không cả hai."],
      },
      quiz: {
        question: "Vì sao trình duyệt được phép tự gửi lại một `GET` khi kết nối đứt giữa chừng, nhưng lại hỏi người dùng trước khi gửi lại form `POST`?",
        options: [
          "Vì GET nhanh hơn POST",
          "Vì GET là safe và idempotent, còn POST không idempotent nên gửi lại có thể tạo thêm một đơn hay trừ tiền lần nữa",
          "Vì POST không có header",
          "Vì GET luôn được cache",
        ],
        answer: 1,
        explain: "Retry chỉ an toàn khi gửi lại không gây thêm hậu quả. POST không có bảo đảm đó, nên trình duyệt hỏi \"Gửi lại biểu mẫu?\".",
      },
    },
    {
      id: "status-codes",
      title: "Phần 3: Status code: năm họ và những code hay gặp",
      intro: [
        "**Status code (mã trạng thái) là con số trong status line của response, giúp client biết yêu cầu thành công, cần chuyển hướng hay gặp lỗi.**",
        "### Ví dụ: đọc một đơn hàng không tồn tại",
        "```text\nGET /orders/99 HTTP/1.1\nHost: localhost:8089\n\n",
        "Nếu không có đơn `99`, server trả `404 Not Found`. Client, **gateway** (cổng trung gian) và **dashboard** (bảng theo dõi) nhìn status code trước tiên để biết kết quả.",
        "### Chữ số đầu chia status code thành năm họ",
        "| Họ | Ý nghĩa | Điểm cần nhớ |\n|---|---|---|\n| `1xx` | Thông tin | Ít gặp khi viết API; `101 Switching Protocols` dùng khi nâng cấp lên WebSocket (giao thức kết nối hai chiều) |\n| `2xx` | Thành công | Yêu cầu đã được xử lý thành công |\n| `3xx` | Chuyển hướng hoặc dùng lại bản đang giữ | `301`, `302` chỉ địa chỉ mới; `304` không gửi lại body |\n| `4xx` | Lỗi phía client | Request có vấn đề; thường cần sửa yêu cầu trước khi gửi lại |\n| `5xx` | Lỗi phía server | Request có thể đúng nhưng server không xử lý được |",
        "### Thành công và chuyển hướng",
        "| Code | Khi nào dùng? | Header hoặc body |\n|---|---|---|\n| `200 OK` | Thành công, có dữ liệu trả về | Có body trong response thông thường |\n| `201 Created` | Tạo resource mới | Kèm `Location` chỉ resource vừa tạo |\n| `204 No Content` | Thành công, chẳng hạn xoá hoặc đăng xuất | Không có body |\n| `301` | Chuyển vĩnh viễn | `Location` chỉ địa chỉ mới |\n| `302` | Chuyển tạm thời | `Location` chỉ địa chỉ mới |\n| `304 Not Modified` | Bản client đang giữ vẫn còn mới | Server không gửi lại body |",
        "### Lỗi phía client: 4xx",
        "| Code | Vấn đề |\n|---|---|\n| `400` | Request sai định dạng |\n| `401` | Chưa xác thực |\n| `403` | Không đủ quyền |\n| `404` | Không có resource |\n| `405` | Resource không hỗ trợ method |\n| `409` | Xung đột trạng thái |\n| `415` | Sai `Content-Type` |\n| `429` | Gọi quá nhiều |",
        "- Với lỗi do nội dung request, gửi lại y hệt mà không sửa vấn đề thì vẫn hỏng.",
        "### Lỗi phía server: 5xx",
        "| Code | Vấn đề |\n|---|---|\n| `500` | Lỗi chưa được bắt trong code |\n| `502 Bad Gateway` | Proxy (máy chủ trung gian) nhận response hỏng từ service phía sau |\n| `503` | Service tạm không phục vụ, chẳng hạn quá tải hoặc bảo trì |\n| `504 Gateway Timeout` | Proxy chờ service phía sau quá lâu |",
        "- Cách nhớ nhanh: **4xx là lỗi phía người gọi, 5xx là lỗi phía người được gọi**.",
        "- Cách phân biệt `401` với `403`, chọn `409` hay `422`, và code nào nên retry (gửi lại) được bàn kỹ trong bài REST API Design.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Status code nằm trong status line và cho client biết kết quả xử lý request. Chữ số đầu chia thành năm họ: thông tin, thành công, chuyển hướng, lỗi client và lỗi server. `201` dùng khi tạo mới và kèm `Location`, còn `204` thành công nhưng không có body. Với lỗi, tôi phân biệt `4xx` là vấn đề phía người gọi và `5xx` là vấn đề phía server; `502` báo response phía sau bị hỏng, còn `504` báo chờ quá lâu.",
      ],
      board: {
        title: "Ba status thật: 201, 404, 204",
        highlight: "status",
        chips: ["2xx", "3xx", "4xx", "5xx"],
        cards: [
          {
            title: "201 Created kèm Location",
            diagram: {
              kind: "flow",
              steps: ["POST /orders với body JSON", "Server lưu đơn, cấp id 43"],
              ok: ["201 Created", "Location: /orders/43"],
              bad: ["Không phải 200", "200 không nói rằng có resource mới"],
            },
            notes: ["Client đọc `Location` để biết URL của đơn mới, không cần đoán id."],
            code: `< HTTP/1.1 201 Created
< Content-type: application/json
< Content-length: 24
< Location: /orders/43
<
{"id":43,"status":"NEW"}`,
            takeaway: "Tạo mới: 201 và Location",
          },
          {
            title: "404 Not Found",
            diagram: {
              kind: "flow",
              steps: ["GET /orders/99", "Server không tìm thấy đơn 99"],
              ok: ["404 Not Found", "Lỗi của client: id không tồn tại"],
              bad: ["Không phải 200 + body rỗng", "Client tưởng thành công"],
            },
            code: `$ curl -v http://localhost:8089/orders/99
> GET /orders/99 HTTP/1.1
>
< HTTP/1.1 404 Not Found
< Content-type: application/json
< Content-length: 21
<
{"error":"Not Found"}`,
            takeaway: "Không có resource: 404",
          },
        ],
        conclusion: "**Kết luận:** chọn status theo câu hỏi \"lỗi của ai, và gửi lại có khác gì không\". Body lỗi chỉ để giải thích thêm, không thay được status.",
      },
      drill: {
        choices: ["200", "201", "204", "304", "400", "401", "403", "404", "405", "415", "500", "502", "503", "504"],
        items: [
          { q: "`POST /orders` tạo đơn thành công, trả về đơn mới", a: "201", why: "Tạo mới resource: 201 Created, kèm `Location` tới đơn vừa tạo." },
          { q: "`DELETE /orders/42` xoá xong, không cần trả body", a: "204", why: "Thành công, không có gì để trả: 204 No Content." },
          { q: "`GET /orders/42` trả về JSON của đơn", a: "200", why: "Đọc thành công, có body: 200 OK." },
          { q: "Client gửi `{\"qty\": \"abc\"` (JSON thiếu ngoặc đóng)", a: "400", why: "Request sai định dạng, server không đọc được: 400 Bad Request." },
          { q: "Gọi API không kèm header `Authorization`", a: "401", why: "Chưa xác thực, server không biết bạn là ai: 401." },
          { q: "User thường gọi `DELETE /admin/users/7`, token hợp lệ", a: "403", why: "Đã biết là ai nhưng không đủ quyền: 403 Forbidden." },
          { q: "`GET /orders/99999`, đơn này không tồn tại", a: "404", why: "Resource không có: 404 Not Found." },
          { q: "`PUT /orders` trong khi URL này chỉ nhận `POST`", a: "405", why: "URL có, method không được hỗ trợ: 405, kèm header `Allow`." },
          { q: "Gửi body XML với `Content-Type: application/xml` vào API chỉ nhận JSON", a: "415", why: "Server không hỗ trợ kiểu nội dung này: 415 Unsupported Media Type." },
          { q: "Trình duyệt gửi `If-None-Match` với ETag cũ, file chưa đổi", a: "304", why: "Bản trong cache còn dùng được, server không gửi lại body: 304 Not Modified." },
          { q: "Code ném `NullPointerException` chưa ai bắt", a: "500", why: "Lỗi bên trong server: 500 Internal Server Error." },
          { q: "Nginx đứng trước app, app đã chết nên Nginx không nối được tới nó", a: "502", why: "Proxy không nhận được response hợp lệ từ phía sau: 502 Bad Gateway." },
          { q: "Nginx chờ app trả lời quá 60 giây, hết thời gian chờ", a: "504", why: "Phía sau còn sống nhưng không trả lời kịp: 504 Gateway Timeout." },
          { q: "Service đang quá tải, chủ động từ chối và báo `Retry-After: 30`", a: "503", why: "Tạm thời không phục vụ được: 503 Service Unavailable." },
        ],
        summary: "2xx thành công, 3xx đi chỗ khác hoặc dùng bản cache, 4xx người gọi sai, 5xx người được gọi hỏng. 502 và 504 là lỗi do proxy báo về service phía sau.",
      },
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Chữ số đầu là họ: 2xx ổn, 3xx chuyển hướng, 4xx lỗi người gọi, 5xx lỗi server.",
          "Trả `200` kèm `{\"error\": ...}` làm client, gateway và monitoring đều tưởng thành công.",
        ],
      },
      trap: {
        title: "502 và 504 không phải lỗi của gateway",
        text: "Thấy `502` hay `504` từ Nginx hoặc API gateway, đừng vội đi sửa gateway. Hai code này là gateway báo rằng **service phía sau** chết, trả response hỏng (502) hoặc trả lời quá chậm (504). Xem log của app trước.",
      },
      quiz: {
        question: "Status nào nói rằng request **có thể đúng** nhưng phía server gặp sự cố?",
        options: ["404", "401", "503", "405"],
        answer: 2,
        explain: "Họ 5xx là lỗi phía server. 503 nghĩa là service tạm không phục vụ, thử lại sau có thể được. Ba code còn lại đều là 4xx, lỗi phía client.",
      },
    },
    {
      id: "headers-state",
      title: "Phần 4: Header quan trọng; cookie, session và token",
      intro: [
        "**Header là thông tin đi kèm request hoặc response, giúp hai bên mô tả body, xác thực người gọi và điều khiển cách lưu dữ liệu.**",
        "### Ví dụ: gửi JSON và yêu cầu nhận JSON",
        "```text\nPOST /orders HTTP/1.1\nHost: localhost:8089\nContent-Type: application/json\nAccept: application/json\nContent-Length: 17\n\n{\"status\":\"PAID\"}",
        "### Phân biệt các header thường gặp",
        "| Header | Trả lời câu hỏi gì? | Ví dụ và quy tắc |\n|---|---|---|\n| `Content-Type` | Body này có kiểu gì? | Có ở cả request lẫn response; `application/json`, `application/x-www-form-urlencoded` cho form HTML, `multipart/form-data` cho upload file |\n| `Accept` | Client muốn nhận kiểu gì? | `Accept: application/json`; curl mặc định gửi `Accept: */*`, nghĩa là nhận kiểu nào cũng được |\n| `Authorization` | Client gửi thông tin xác thực gì? | Thường là `Authorization: Bearer <token>`; thiếu hoặc sai thông tin xác thực ở API yêu cầu đăng nhập thì nhận `401` |\n| `Cache-Control` | Response được cache ở đâu, bao lâu? | `private, max-age=60`: chỉ cache riêng như trình duyệt được giữ, trong 60 giây; `no-store`: không lưu ở đâu cả, hợp cho dữ liệu nhạy cảm |\n| `Location` | Địa chỉ cần biết tiếp theo là gì? | Resource mới với `201`, địa chỉ chuyển tới với `301` hoặc `302` |\n| `Set-Cookie` | Trình duyệt cần lưu cookie nào? | Server yêu cầu lưu cookie để trình duyệt tự gửi lại qua header `Cookie` |",
        "- Server không trả được kiểu nội dung client yêu cầu trong `Accept` thì trả `406 Not Acceptable`.",
        "### HTTP stateless: vì sao cần mang thông tin đăng nhập?",
        "**Stateless** (không tự giữ trạng thái giữa các request) nghĩa là mỗi request đứng riêng, server không tự nhớ request trước. Để nhận ra người vừa đăng nhập, mỗi request phải mang theo thông tin nhận diện.",
        "### Cookie, session và token không phải cùng một thứ",
        "| Khái niệm | Vai trò | Dữ liệu nằm đâu và được dùng thế nào? |\n|---|---|---|\n| Cookie (cặp tên và giá trị trình duyệt lưu) | Cách chuyên chở | Trình duyệt tự đính vào request qua `Cookie`; nội dung có thể là session id hoặc token |\n| Session (trạng thái lưu ở server) | Lưu thông tin user ở server | Trong bộ nhớ hoặc Redis (kho dữ liệu trong bộ nhớ); client giữ session id (mã phiên), thường trong cookie như `JSESSIONID` của Tomcat; server tra id để biết user |\n| Token (thông tin client mang theo), ví dụ JWT (token chứa dữ liệu có chữ ký) | Mang thông tin user để server kiểm tra | Với JWT đã ký, thông tin user nằm trong token; server kiểm tra chữ ký mà không cần tra session; thường gửi qua `Authorization: Bearer`, cũng có thể đặt trong cookie |",
        "Cookie giống **cái túi**: nó chuyên chở dữ liệu, không quyết định bên trong là session id hay token. JWT giống **giấy tờ client tự mang** để server kiểm tra.",
        "- Sau khi nhận `Set-Cookie`, trình duyệt tự gửi cookie trong các request tới cùng site phù hợp với phạm vi của cookie.",
        "- Cấu trúc JWT, so sánh đăng nhập bằng session với JWT, và chống **CSRF** (giả mạo yêu cầu từ site khác) khi dùng cookie được bàn sâu trong bài Spring Security & JWT.",
        "### Bẫy hay gặp",
        "- **`Content-Type` không thay cho `Accept`.** Một header mô tả body đang gửi, header còn lại nói kiểu response muốn nhận.",
        "- **Cookie không đồng nghĩa với session.** Cookie là cách mang dữ liệu; session là trạng thái server lưu, còn JWT có thể được mang trong cookie.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Header giúp mô tả body, gửi thông tin xác thực và điều khiển cache. `Content-Type` cho biết kiểu body đang gửi, còn `Accept` cho biết kiểu client muốn nhận. HTTP stateless nên request sau vẫn phải mang thông tin để server nhận diện người dùng. Cookie là cách trình duyệt lưu và tự gửi dữ liệu; session lưu trạng thái ở server và để client giữ id, còn JWT đã ký mang thông tin user để server kiểm tra chữ ký mà không tra session. Token thường đi qua `Authorization: Bearer`, nhưng cũng có thể nằm trong cookie.",
      ],
      board: {
        title: "Server đặt cookie bằng Set-Cookie",
        highlight: "Set-Cookie",
        chips: ["Content-Type", "Accept", "Authorization", "Cache-Control", "Location", "Set-Cookie"],
        cards: [
          {
            title: "Đăng nhập trả về một session cookie",
            diagram: {
              kind: "flow",
              steps: ["POST /login với form u, p", "Server kiểm tra, tạo session", "204 kèm Set-Cookie: SESSION=abc123"],
              ok: ["Request sau", "Trình duyệt tự gửi Cookie: SESSION=abc123"],
              bad: ["JavaScript đọc cookie", "Bị chặn vì HttpOnly"],
            },
            notes: [
              "Không cần `-H`: khi dùng `-d`, curl tự thêm `Content-Type: application/x-www-form-urlencoded`.",
              "`HttpOnly`: JavaScript không đọc được cookie, giảm thiệt hại khi bị XSS. `Secure`: chỉ gửi qua HTTPS. `SameSite=Lax`: không gửi kèm phần lớn request do site khác khởi tạo, giảm rủi ro CSRF.",
            ],
            code: `$ curl -v -X POST -d 'u=an&p=x' http://localhost:8089/login
> POST /login HTTP/1.1
> Host: localhost:8089
> Content-Length: 8
> Content-Type: application/x-www-form-urlencoded
>
< HTTP/1.1 204 No Content
< Set-cookie: SESSION=abc123; Path=/; HttpOnly; Secure; SameSite=Lax
<`,
            takeaway: "Set-Cookie đặt cookie, trình duyệt tự gửi lại bằng Cookie",
          },
        ],
        conclusion: "**Kết luận:** cookie là cái túi, session là dữ liệu nằm ở server, token là giấy tờ đã ký client tự mang. Một hệ thống có thể dùng session id trong cookie, hoặc JWT trong header, hoặc JWT trong cookie.",
      },
      cheat: [
        { name: "Cookie", one: "Trình duyệt lưu và tự gửi kèm request", say: "Cookie là cơ chế chuyên chở: server đặt bằng Set-Cookie, trình duyệt tự gửi lại bằng header Cookie. Nên bật HttpOnly, Secure, SameSite." },
        { name: "Session", one: "Trạng thái user giữ ở server, client cầm id", say: "Session lưu thông tin đăng nhập ở server, client chỉ giữ session id, thường trong cookie. Thu hồi dễ, nhưng nhiều instance thì cần nơi lưu chung như Redis." },
        { name: "Token (JWT)", one: "Thông tin user đã ký, client tự mang", say: "Token chứa sẵn thông tin và chữ ký, server chỉ verify chữ ký nên không cần tra session. Đổi lại, thu hồi trước hạn khó hơn." },
      ],
      takeaway: {
        lines: [
          "`Content-Type` nói mình gửi gì, `Accept` nói mình muốn nhận gì.",
          "HTTP stateless: cookie chở, session nằm ở server, token client tự mang.",
        ],
      },
      quiz: {
        question: "Câu nào đúng về quan hệ giữa cookie và session?",
        options: [
          "Cookie và session là một thứ",
          "Session nằm ở server; cookie thường chỉ chở session id để server tra ra session",
          "Session lưu trong trình duyệt, cookie lưu ở server",
          "Dùng session thì không bao giờ cần cookie",
        ],
        answer: 1,
        explain: "Cookie là cách chuyên chở, session là dữ liệu ở server. Cách phổ biến nhất là cookie `JSESSIONID` chở session id. Gửi session id qua URL hay header cũng được nhưng ít dùng.",
      },
    },
    {
      id: "debug-versions",
      title: "Phần 5: Debug bằng curl và DevTools; HTTP/2 và HTTPS",
      intro: [
        "**Debug HTTP là kiểm tra request và response thật để tìm nguyên nhân API lỗi, thay vì đoán từ thông báo của frontend.**",
        "### Ví dụ: xem request và response bằng curl",
        "```text\ncurl -v http://localhost:8089/orders/42\ncurl -v -H 'Content-Type: application/json' -d '{\"status\":\"PAID\"}' http://localhost:8089/orders",
        "### Các tuỳ chọn curl thường dùng",
        "| Tuỳ chọn | Tác dụng |\n|---|---|\n| `-v` | In request line và header gửi đi với dấu `>`, status và header nhận về với dấu `<` |\n| `-X` | Chọn method |\n| `-H` | Thêm header |\n| `-d` | Gửi body |\n| `-i` | In header response kèm body, không in chi tiết request như `-v` |\n| `-I` | Gửi `HEAD` |",
        "### Xem request trong DevTools",
        "- Mở **DevTools** (công cụ dành cho lập trình viên trong trình duyệt), chọn tab **Network** (mạng) rồi bấm vào request cần xem.",
        "- **Headers** chứa header request và response; **Payload** chứa body gửi đi; **Response** chứa nội dung nhận về.",
        "- **Timing** cho biết thời gian chờ **DNS** (tra tên miền thành địa chỉ IP), mở kết nối và chờ server.",
        "- Bật **Preserve log** để giữ request khi trang chuyển hướng.",
        "- Chuột phải chọn **Copy as cURL** để chạy lại đúng request đó trong terminal.",
        "### Đọc lỗi theo thứ tự nào?",
        "| Bước | Kiểm tra |\n|---|---|\n| 1 | Status thuộc họ nào? |\n| 2 | Header: `Content-Type` có đúng không, có `Authorization` hay `Location` không? |\n| 3 | Đọc body lỗi để biết chi tiết |",
        "### HTTP/1.1 keep-alive: dùng lại kết nối",
        "```text\ncurl -v http://localhost:8089/orders/42 http://localhost:8089/orders/99",
        "- Request HTTP/1.1 cần kết nối TCP; mở kết nối tốn thời gian, với HTTPS còn có bước **TLS** (giao thức bảo vệ dữ liệu trên đường truyền).",
        "- **Keep-alive** (giữ kết nối mở) giữ kết nối sau response để request tiếp theo dùng lại, không phải mở kết nối mới mỗi lần.",
        "- Khi gọi hai URL trong cùng một lệnh như trên, curl hiển thị việc giữ và dùng lại kết nối.",
        "### HTTP/1.1 và HTTP/2 khác nhau ở đâu?",
        "| Điểm so sánh | HTTP/1.1 | HTTP/2 |\n|---|---|---|\n| Cách gửi trên dây | Phần mở đầu và header dạng văn bản | Dạng nhị phân, nén header |\n| Ý nghĩa request và response | Method, header, status | Giữ nguyên ý nghĩa method, header, status |\n| Nhiều request trên một kết nối | Response phải trả đúng thứ tự request | Multiplexing (truyền đan xen): nhiều request cùng dùng một kết nối, response không phải chờ theo thứ tự request |",
        "Hình dung hai khách đặt món qua cùng một quầy. Quầy HTTP/1.1 phải giao theo lượt: món khách trước chưa xong thì món khách sau dù xong rồi vẫn chờ; quầy HTTP/2 có thể giao món nào xong trước.",
        "- **Pipelining** (gửi liên tiếp nhiều request khi chưa chờ response) có trong HTTP/1.1 theo RFC 9112, nhưng response vẫn phải về đúng thứ tự.",
        "- Trình duyệt gần như không bật pipelining, nên mỗi kết nối HTTP/1.1 thường chỉ có một request đang chờ; trình duyệt bù bằng cách mở nhiều kết nối song song tới mỗi host (máy chủ đích).",
        "Theo mô tả trong bài, trình duyệt thường mở khoảng 6 kết nối HTTP/1.1 song song tới mỗi host. Phần pipelining và cách trình duyệt dùng kết nối dựa trên RFC, **chưa chạy thử trong bài**; đây không phải số đo.",
        "- Khi dùng HTTP/2 qua HTTPS, client và server thoả thuận phiên bản trong lúc bắt tay TLS bằng **ALPN** (cơ chế chọn giao thức ứng dụng).",
        "- HTTP/3 chạy trên **QUIC** (giao thức truyền tải dựa trên UDP), thay cho TCP; **UDP** là giao thức truyền các gói dữ liệu độc lập.",
        "### HTTPS bảo vệ những gì?",
        "**HTTPS là HTTP chạy trong kết nối TLS để mã hoá nội dung và chống sửa đổi trên đường truyền**, dùng cổng mặc định `443`.",
        "| Bước | Việc xảy ra |\n|---|---|\n| 1 | Server gửi certificate (chứng chỉ) cho tên miền client gọi, được CA (tổ chức cấp chứng chỉ) tin cậy ký |\n| 2 | Client kiểm tra chứng chỉ, hai bên thoả thuận khoá |\n| 3 | Path, header, cookie, `Authorization` và body được mã hoá, bảo vệ khỏi sửa đổi trên đường đi |",
        "- Người ở giữa vẫn có thể thấy IP và tên miền được kết nối, nhưng không đọc được nội dung HTTP.",
        "- Cookie có thuộc tính `Secure` chỉ được gửi qua HTTPS; token `Bearer` cũng chỉ nên gửi qua HTTPS.",
        "### Bẫy hay gặp",
        "- **Keep-alive không có nghĩa HTTP/1.1 trả response tuỳ thứ tự.** Nó cho dùng lại kết nối; quy tắc trả theo thứ tự vẫn giữ nguyên.",
        "- **HTTPS không che mọi dấu vết kết nối.** Nội dung HTTP được bảo vệ, nhưng IP và tên miền vẫn có thể bị quan sát.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Khi API lỗi, tôi dùng `curl -v` hoặc tab Network để xem request và response thật, đọc status trước rồi header và body. DevTools có Preserve log để giữ request khi chuyển hướng và Copy as cURL để chạy lại trong terminal. HTTP/1.1 keep-alive giúp dùng lại kết nối nhưng response vẫn theo thứ tự request, còn HTTP/2 dùng nhị phân, nén header và multiplexing trên một kết nối. Với HTTPS, HTTP được bảo vệ bằng TLS: chứng chỉ xác thực tên miền, còn nội dung được mã hoá và chống sửa đổi. Token Bearer và cookie Secure cần đi qua HTTPS.",
      ],
      board: {
        title: "Dùng lại kết nối, và HTTP/2 qua TLS",
        highlight: "kết nối",
        chips: ["curl -v", "DevTools", "keep-alive", "HTTP/2", "TLS"],
        cards: [
          {
            title: "HTTP/1.1 keep-alive: hai request, một kết nối",
            diagram: {
              kind: "flow",
              steps: ["Mở kết nối TCP tới localhost:8089", "Request 1: GET /orders/42", "Giữ kết nối mở (left intact)"],
              ok: ["Request 2", "Re-using existing connection"],
              bad: ["Không keep-alive", "Mỗi request mở kết nối mới"],
            },
            notes: ["Dòng bắt đầu bằng `*` là curl kể việc nó làm với kết nối. Request thứ hai không mở kết nối mới."],
            code: `$ curl -v http://localhost:8089/orders/42 http://localhost:8089/orders/42
* Connected to localhost (::1) port 8089
* Connection #0 to host localhost left intact
* Re-using existing connection with host localhost
* Connection #0 to host localhost left intact`,
            takeaway: "Keep-alive tiết kiệm bước mở kết nối",
          },
          {
            title: "HTTPS chọn HTTP/2 lúc bắt tay TLS",
            diagram: {
              kind: "flow",
              steps: ["Bắt tay TLS, kiểm tra certificate", "ALPN: curl đề nghị h2 và http/1.1", "Server chọn h2"],
              ok: ["Request đi bằng HTTP/2", "GET / HTTP/2, nhận HTTP/2 200"],
              bad: ["Server không hỗ trợ h2", "Quay về HTTP/1.1"],
              neutral: true,
            },
            code: `$ curl -v https://example.com -o /dev/null
* ALPN: curl offers h2,http/1.1
* SSL connection using TLSv1.3 / AEAD-CHACHA20-POLY1305-SHA256
* ALPN: server accepted h2
> GET / HTTP/2
< HTTP/2 200`,
            takeaway: "HTTP/2 được thỏa thuận ngay trong bắt tay TLS",
          },
        ],
        conclusion: "**Kết luận:** HTTP/1.1, HTTP/2 hay HTTPS thì method, header và status vẫn y nguyên. Cái đổi là cách bytes đi trên dây: dùng lại kết nối, đan xen nhiều request, và mã hóa.",
      },
      takeaway: {
        lines: [
          "Debug: xem status, rồi header, rồi body. Dùng `curl -v` hoặc tab Network, Copy as cURL để chạy lại.",
          "Keep-alive dùng lại kết nối, nhưng HTTP/1.1 phải trả lời theo thứ tự đã hỏi; HTTP/2 cho phản hồi đan xen trên một kết nối.",
          "HTTPS = HTTP trong TLS: certificate chứng minh danh tính server, nội dung được mã hóa.",
        ],
      },
      trap: {
        title: "Postman chạy được, trình duyệt thì lỗi",
        text: "Gọi bằng curl hay Postman thành công nhưng trên trình duyệt lại lỗi: mở tab Network xem request thật. Thường là trình duyệt gửi thêm thứ mà Postman không gửi (header `Origin` dẫn tới CORS, cookie, preflight `OPTIONS`), hoặc thiếu thứ Postman tự thêm (header `Authorization`). Dùng Copy as cURL để so hai request.",
      },
      quiz: {
        question: "Điểm khác chính của HTTP/2 so với HTTP/1.1 keep-alive là gì?",
        options: [
          "HTTP/2 có thêm method mới",
          "HTTP/2 cho nhiều request và response đan xen trên một kết nối (multiplexing), response nào xong trước có thể về trước",
          "HTTP/2 không dùng status code",
          "HTTP/1.1 không thể dùng lại kết nối",
        ],
        answer: 1,
        explain: "Keep-alive của HTTP/1.1 đã dùng lại kết nối, nhưng response phải về theo đúng thứ tự request (trên thực tế trình duyệt thường chỉ để một request chờ trên mỗi kết nối). HTTP/2 đổi sang khung nhị phân nên nhiều stream đan xen, response xong trước về trước. Method, header và status giữ nguyên.",
      },
    },
  ],
  modelAnswer:
    "Em hiểu HTTP là giao thức request và response dạng văn bản chạy trên TCP. Request gồm request line như `GET /orders/42 HTTP/1.1`, các header như `Host`, `Accept`, `Authorization`, một dòng trống, rồi body nếu có. Response cũng vậy nhưng mở đầu bằng status line như `HTTP/1.1 201 Created`. Về method, GET, HEAD, OPTIONS là safe; PUT và DELETE thêm vào nhóm idempotent; POST thì không, nên retry POST phải cẩn thận. Status code em chia theo họ: 2xx thành công, 3xx chuyển hướng hoặc dùng cache, 4xx lỗi của người gọi như 400, 401, 403, 404, 405, còn 5xx lỗi phía server như 500, 502, 503, 504. Header em hay dùng là `Content-Type` và `Accept` cho định dạng, `Authorization` cho token, `Cache-Control`, `Location` khi trả 201, và `Set-Cookie`. HTTP stateless nên phải mang trạng thái theo: cookie là cách chở, session lưu ở server, token thì client tự mang. Khi debug em dùng `curl -v` hoặc tab Network để xem status, header rồi mới đến body. Cuối cùng, HTTP/2 cho nhiều request song song trên một kết nối, và HTTPS là HTTP chạy trong TLS để xác thực server và mã hóa nội dung.",
  cards: [
    { q: "Bốn phần của một HTTP request?", a: "Request line (method, path, phiên bản), header, dòng trống, body (có thể không có)." },
    { q: "Header bắt buộc trong HTTP/1.1?", a: "`Host`, vì một IP có thể phục vụ nhiều tên miền." },
    { q: "Safe khác idempotent thế nào?", a: "Safe: chỉ đọc, không đổi server. Idempotent: gửi N lần trạng thái cuối như 1 lần. Safe thì luôn idempotent." },
    { q: "Method nào idempotent nhưng không safe?", a: "PUT và DELETE." },
    { q: "405 và 404 khác nhau thế nào?", a: "404: không có resource ở URL đó. 405: URL có, nhưng method không được hỗ trợ; kèm header `Allow`." },
    { q: "502 với 504?", a: "Cả hai do proxy báo về service phía sau. 502: nhận về response hỏng hoặc không nối được. 504: chờ quá lâu, hết thời gian." },
    { q: "`Content-Type` với `Accept`?", a: "`Content-Type`: body mình gửi là gì. `Accept`: mình muốn nhận kiểu gì." },
    { q: "Response 201 nên có header gì?", a: "`Location` trỏ tới resource vừa tạo." },
    { q: "Cookie, session, token khác nhau thế nào?", a: "Cookie là cách chuyên chở trong trình duyệt. Session là trạng thái lưu ở server, client giữ id. Token là thông tin đã ký client tự mang." },
    { q: "Ba thuộc tính cookie nên bật cho session?", a: "`HttpOnly` (JS không đọc được), `Secure` (chỉ đi HTTPS), `SameSite` (giảm CSRF)." },
    { q: "Keep-alive và HTTP/2 multiplexing?", a: "Keep-alive dùng lại kết nối nhưng HTTP/1.1 phải trả lời theo thứ tự đã hỏi. HTTP/2 chạy nhiều request đan xen trên một kết nối, response xong trước có thể về trước." },
    { q: "HTTPS bảo vệ những gì?", a: "Xác thực server qua certificate, mã hóa và chống sửa path, header, cookie, body. Tên miền và IP đích vẫn lộ." },
  ],
};
