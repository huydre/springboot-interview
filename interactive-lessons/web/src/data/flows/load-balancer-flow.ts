import type { Flow } from "../../components/flow-sim";

/**
 * Load balancer walked message by message. Facts match the sd-concepts scale section:
 * 3 order-service instances, round robin vs least connections, health check `/actuator/health`,
 * a dead server is removed only after a few failed checks, sticky session, HttpSession in RAM vs Redis.
 * Connection counts, check interval and the 3-failure threshold are illustrative.
 */
export const LOAD_BALANCER_FLOW: Flow = {
  nodes: [
    { id: "client", label: "Khách", sub: "trình duyệt", icon: "client", x: 130, y: 250 },
    { id: "lb", label: "Load balancer", sub: "L7, đọc được HTTP", icon: "service", x: 370, y: 250 },
    { id: "app1", label: "order-service #1", sub: "Spring Boot", icon: "spring", x: 620, y: 95 },
    { id: "app2", label: "order-service #2", sub: "Spring Boot", icon: "spring", x: 860, y: 250 },
    { id: "app3", label: "order-service #3", sub: "Spring Boot", icon: "spring", x: 620, y: 410 },
    { id: "redis", label: "Redis", sub: "Spring Session", icon: "redis", x: 870, y: 250 },
  ],
  scenarios: [
    {
      id: "round-robin",
      name: "Round robin",
      intro: "Ba instance order-service giống hệt nhau, cùng khoẻ. Load balancer dùng round robin. Bốn request `GET /orders` lần lượt tới.",
      nodes: ["client", "lb", "app1", "app2", "app3"],
      steps: [
        { from: "client", to: "lb", label: "GET /orders (request 1)", note: "Client chỉ biết địa chỉ của load balancer, không biết có bao nhiêu instance phía sau." },
        { from: "lb", to: "app1", label: "request 1 → #1", note: "Round robin đi lần lượt từng instance trong danh sách." },
        {
          from: "lb", to: "app2", label: "request 2 → #2",
          guess: { question: "Request 2 tới. Round robin chọn instance nào?", options: ["#1, vì nó vừa xử lý xong", "#2, instance kế tiếp trong vòng", "Instance đang rảnh nhất"], answer: 1 },
          note: "Kế tiếp trong vòng. Round robin không hỏi instance nào đang bận, chỉ đếm lượt.",
        },
        { from: "lb", to: "app3", label: "request 3 → #3", note: "Hết một vòng: mỗi instance nhận một request." },
        {
          from: "lb", to: "app1", label: "request 4 → #1",
          guess: { question: "Request 4 đi đâu?", options: ["Quay lại #1", "#3 lần nữa", "Bị từ chối vì đã đủ 3"], answer: 0 },
          note: "Vòng lặp lại từ đầu. Instance nào cũng nhận khoảng 1/3 số request.",
        },
        { from: "app1", to: "lb", label: "200 [orders]", tone: "ok", note: "Instance trả kết quả về load balancer." },
        { from: "lb", to: "client", label: "200 [orders]", tone: "ok", note: "Khách không biết request nào do instance nào xử lý, và cũng không cần biết, vì app stateless." },
      ],
      end: "Round robin đơn giản và đều **khi các instance khoẻ như nhau**. Bấm **Một instance chậm** để xem khi không đều thì sao.",
      endTone: "good",
    },
    {
      id: "slow",
      name: "Một instance chậm",
      intro: "Instance #2 đang chậm (GC dài hoặc chạy chung máy với job nặng). Nó vẫn sống, health check vẫn qua, chỉ trả lời chậm.",
      nodes: ["client", "lb", "app1", "app2", "app3"],
      steps: [
        { from: "client", to: "lb", label: "nhiều GET /orders", note: "Tải đều đặn từ nhiều khách." },
        { from: "app2", to: "app2", label: "đang giữ 8 kết nối", tone: "warn", note: "Request vào #2 xử lý lâu nên dồn lại, trong khi #1 và #3 trả lời xong rất nhanh." },
        {
          from: "lb", to: "app2", label: "round robin: vẫn → #2", tone: "warn",
          guess: { question: "Round robin có né instance #2 đang chậm không?", options: ["Có, nó thấy #2 bận", "Không: cứ đến lượt là gửi", "Có, health check báo #2 chậm"], answer: 1 },
          note: "Round robin chỉ đếm lượt. Health check chỉ hỏi \"còn sống không\", mà #2 vẫn sống, nên 1/3 request vẫn rơi vào chỗ chậm.",
        },
        { from: "app2", to: "lb", label: "200 (rất chậm)", tone: "bad", note: "Một phần ba khách chờ lâu. p50 vẫn đẹp nhưng p99 vọt lên." },
        { from: "lb", to: "lb", label: "đổi sang least connections", note: "Load balancer đếm số kết nối đang mở tới từng instance và gửi tới chỗ ít nhất." },
        {
          from: "lb", to: "app1", label: "#1:1  #2:8  #3:2 → #1", tone: "ok",
          guess: { question: "Số kết nối đang mở: #1 có 1, #2 có 8, #3 có 2. Least connections chọn ai?", options: ["#1", "#2", "#3"], answer: 0 },
          note: "Ít kết nối nhất là #1. Instance chậm giữ kết nối lâu nên số đếm của nó cao, tự động nhận ít việc hơn.",
        },
        { from: "app1", to: "lb", label: "200 [orders]", tone: "ok", note: "Phần lớn request chảy sang hai instance nhanh, p99 hạ xuống." },
      ],
      end: "Instance không đều tốc độ thì **least connections** tốt hơn round robin. Còn khi một instance chết hẳn thì phải nhờ health check: bấm **Một instance chết**.",
      endTone: "good",
    },
    {
      id: "dead",
      name: "Một instance chết",
      intro: "Instance #3 đang xử lý `POST /orders` thì bị kill (OOM hoặc node hỏng). Load balancer gọi `GET /actuator/health` định kỳ, ví dụ mỗi 5 giây, 3 lần lỗi liền thì gỡ.",
      nodes: ["client", "lb", "app1", "app3"],
      steps: [
        { from: "client", to: "lb", label: "POST /orders", note: "Khách đặt hàng." },
        { from: "lb", to: "app3", label: "POST /orders → #3", note: "Tới lượt #3. Load balancer chưa biết gì bất thường." },
        { from: "app3", to: "app3", label: "kill giữa chừng", tone: "bad", note: "Tiến trình chết khi request đang chạy. Có thể đơn đã được INSERT, có thể chưa." },
        {
          from: "lb", to: "client", label: "502 Bad Gateway", tone: "bad",
          guess: { question: "Kết nối tới #3 đứt. Load balancer có tự gửi lại `POST` sang #1 không?", options: ["Có, luôn thử instance khác", "Mặc định không: `POST` không idempotent, gửi lại có thể tạo đơn hai lần", "Có, nhưng chỉ sau health check"], answer: 1 },
          note: "Load balancer thường chỉ tự thử lại sang instance khác với method idempotent như `GET` (Nginx mặc định như vậy). `POST` không được gửi lại tự động, nên request đang dở trả lỗi cho khách.",
        },
        {
          from: "lb", to: "app3", label: "GET /actuator/health ×3", tone: "warn",
          guess: { question: "Từ lúc #3 chết tới lúc bị gỡ, request mới tới lượt #3 thì sao?", options: ["Không sao, load balancer biết ngay", "Vẫn bị gửi vào và lỗi, tới khi đủ số lần check thất bại"], answer: 1 },
          note: "Health check chạy theo chu kỳ, cần vài lần thất bại liền mới gỡ để tránh gỡ nhầm vì một lần chập chờn. Khoảng trống này có thể là vài chục giây.",
        },
        { from: "lb", to: "lb", label: "gỡ #3 khỏi danh sách", tone: "ok", note: "Từ giờ chỉ chia cho #1 và #2. Khi #3 sống lại và check qua, nó được thêm lại." },
        { from: "client", to: "lb", label: "retry POST + Idempotency-Key", tone: "warn", note: "Client retry có giới hạn, kèm khoá idempotency để server nhận ra nếu đơn lần trước đã được tạo." },
        { from: "lb", to: "app1", label: "POST /orders → #1", tone: "ok", note: "#1 tra khoá: chưa có đơn thì tạo, có rồi thì trả lại đơn cũ. Không có đơn đôi." },
      ],
      end: "Health check **không** cứu request đang dở và không gỡ ngay lập tức. Vì vậy client cần retry có giới hạn, và thao tác ghi cần idempotency key để retry an toàn.",
      endTone: "good",
    },
    {
      id: "session-ram",
      name: "Session trong RAM, sticky session",
      intro: "App lưu đăng nhập trong `HttpSession` mặc định của Tomcat, tức nằm trong RAM của instance. Load balancer dùng round robin.",
      nodes: ["client", "lb", "app1", "app2"],
      steps: [
        { from: "client", to: "lb", label: "POST /login", note: "Khách đăng nhập." },
        { from: "lb", to: "app1", label: "POST /login → #1", note: "Tới lượt #1." },
        { from: "app1", to: "app1", label: "HttpSession trong RAM #1", note: "Thông tin đăng nhập chỉ nằm trong bộ nhớ của JVM #1." },
        { from: "app1", to: "lb", label: "Set-Cookie: JSESSIONID=abc", note: "Trình duyệt giữ session id `abc`, mọi request sau sẽ gửi kèm." },
        { from: "client", to: "lb", label: "GET /cart (JSESSIONID=abc)", note: "Khách mở giỏ hàng." },
        { from: "lb", to: "app2", label: "GET /cart → #2", note: "Round robin: lần này tới lượt #2." },
        {
          from: "app2", to: "lb", label: "401 chưa đăng nhập", tone: "bad",
          guess: { question: "#2 có tìm thấy session `abc` không?", options: ["Có, Tomcat tự chia sẻ session", "Không: session chỉ nằm trong RAM #1"], answer: 1 },
          note: "#2 là một JVM khác, không có session `abc`. Khách đang đăng nhập bỗng bị đá ra.",
        },
        { from: "lb", to: "lb", label: "bật sticky session", tone: "warn", note: "Load balancer ghim client vào một instance (theo cookie hoặc hash IP), nên `abc` luôn về #1. Hết lỗi, nhưng tải có thể lệch vì không chia đều được nữa." },
        {
          from: "app1", to: "app1", label: "#1 chết khi deploy", tone: "bad",
          guess: { question: "#1 bị restart khi deploy bản mới. Khách đang ghim vào #1 thì sao?", options: ["Được chuyển sang #2 và vẫn đăng nhập", "Được chuyển sang #2 nhưng mất đăng nhập, giỏ hàng trong session cũng mất", "Chờ #1 sống lại là có session"], answer: 1 },
          note: "Session nằm trong RAM của #1, tiến trình chết là mất. Sticky session chỉ che lỗi, không làm app stateless.",
        },
      ],
      end: "Sticky session là chữa triệu chứng: mỗi lần deploy hoặc instance chết, mọi khách ghim vào nó bị đăng xuất. Bấm **Session trong Redis** để xem cách chữa.",
      endTone: "bad",
    },
    {
      id: "session-redis",
      name: "Session trong Redis",
      intro: "Thêm Spring Session với Redis: session không nằm trong RAM của instance nào nữa. Load balancer quay lại round robin, không cần sticky.",
      nodes: ["client", "lb", "app1", "app2", "redis"],
      pos: { app2: [620, 410] },
      steps: [
        { from: "client", to: "lb", label: "POST /login", note: "Khách đăng nhập như trước." },
        { from: "lb", to: "app1", label: "POST /login → #1", note: "Tới lượt #1." },
        {
          from: "app1", to: "redis", label: "lưu session abc",
          guess: { question: "Spring Session lưu session ở đâu?", options: ["RAM của #1, rồi copy sang #2", "Redis, chỗ chung mà mọi instance cùng đọc", "Trong cookie của trình duyệt"], answer: 1 },
          note: "Session được ghi vào Redis, key có tiền tố `spring:session:sessions:`. Trình duyệt chỉ giữ session id (cookie mặc định tên `SESSION`).",
        },
        { from: "app1", to: "lb", label: "Set-Cookie: SESSION=abc", note: "Trả cookie như bình thường." },
        { from: "app1", to: "app1", label: "#1 chết khi deploy", tone: "warn", note: "Lần này không sao: trong RAM #1 không có gì cần giữ." },
        { from: "client", to: "lb", label: "GET /cart (SESSION=abc)", note: "Khách mở giỏ hàng, trình duyệt gửi kèm cookie." },
        { from: "lb", to: "app2", label: "GET /cart → #2", note: "Request rơi vào #2." },
        {
          from: "app2", to: "redis", label: "đọc session abc", tone: "ok",
          guess: { question: "#2 chưa từng thấy khách này. Nó biết khách đã đăng nhập không?", options: ["Không, phải đăng nhập lại", "Có: đọc session `abc` từ Redis"], answer: 1 },
          note: "Instance nào cũng tra được, nên request rơi vào đâu cũng đúng. Đổi lại mỗi request tốn thêm một lần đọc Redis.",
        },
        { from: "app2", to: "lb", label: "200 [giỏ hàng]", tone: "ok", note: "Khách vẫn đăng nhập, giỏ hàng còn nguyên." },
      ],
      end: "State đẩy ra Redis thì app stateless: thêm, bớt, restart instance tuỳ ý. Cách khác là JWT, mỗi request tự mang thông tin đăng nhập nên server không cần tra session.",
      endTone: "good",
    },
  ],
};
