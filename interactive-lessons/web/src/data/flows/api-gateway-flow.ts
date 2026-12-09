import type { Flow } from "../../components/flow-sim";

/**
 * API gateway walked message by message. Facts match sd-concepts (route by path `/api/orders` to
 * order-service and `/api/users` to user-service, auth and rate limit at the gateway, 429, 100 requests
 * per minute, breaker example window of 10 calls and 50%) and the microservices lesson's Spring Cloud Gateway
 * codes: 401 from Spring Security before routing, 429 from RequestRateLimiter, 504 past `response-timeout`,
 * 503 when CircuitBreaker is OPEN without fallback. User ids and order ids are illustrative.
 */
export const API_GATEWAY_FLOW: Flow = {
  nodes: [
    { id: "client", label: "App di động", sub: "user u7", icon: "client", x: 130, y: 250 },
    { id: "gw", label: "api-gateway", sub: "Spring Cloud Gateway", icon: "spring", x: 420, y: 250 },
    { id: "order", label: "order-service", sub: "Spring Boot", icon: "spring", x: 800, y: 95 },
    { id: "user", label: "user-service", sub: "Spring Boot", icon: "spring", x: 800, y: 410 },
    { id: "redis", label: "Redis", sub: "bộ đếm rate limit", icon: "redis", x: 800, y: 410 },
  ],
  scenarios: [
    {
      id: "route",
      name: "Route theo đường dẫn",
      intro: "Gateway có hai route: `/api/orders/**` sang order-service, `/api/users/**` sang user-service. App gửi kèm JWT hợp lệ.",
      nodes: ["client", "gw", "order", "user"],
      steps: [
        { from: "client", to: "gw", label: "GET /api/orders/7 + Bearer", note: "App chỉ biết một địa chỉ: gateway. Nó không biết phía sau có bao nhiêu service." },
        { from: "gw", to: "gw", label: "kiểm tra JWT: chữ ký, hạn", tone: "ok", note: "Gateway kiểm chữ ký bằng public key của auth server (tải một lần rồi cache), không gọi auth server cho mỗi request." },
        {
          from: "gw", to: "order", label: "GET /orders/7",
          guess: { question: "Gateway dựa vào đâu để chọn order-service?", options: ["IP của client", "Đường dẫn `/api/orders/**` trong HTTP request", "Ngẫu nhiên giữa các service"], answer: 1 },
          note: "Route khớp theo path, thứ mà L4 không nhìn thấy. Với `lb://order-service`, gateway còn chọn một trong các instance của order-service.",
        },
        { from: "order", to: "order", label: "tự kiểm tra JWT lần nữa", note: "Service phía sau vẫn tự kiểm tra token, không tin mạng nội bộ. Gateway là lớp chặn đầu, không phải lớp duy nhất." },
        { from: "order", to: "gw", label: "200 {order 7}", tone: "ok", note: "Nghiệp vụ nằm trong order-service; gateway chỉ chuyển tiếp." },
        { from: "gw", to: "client", label: "200 {order 7}", tone: "ok", note: "App nhận kết quả như gọi thẳng một server." },
        { from: "client", to: "gw", label: "GET /api/users/me + Bearer", note: "Cùng một địa chỉ gateway, path khác." },
        {
          from: "gw", to: "user", label: "GET /users/me",
          guess: { question: "Request này đi đâu?", options: ["order-service", "user-service", "Cả hai"], answer: 1 },
          note: "Path `/api/users/**` khớp route của user-service.",
        },
        { from: "user", to: "gw", label: "200 {id: u7}", tone: "ok", note: "Xác thực làm một chỗ ở cửa vào, từng service chỉ lo nghiệp vụ của mình." },
      ],
      end: "Gateway là **cửa vào chung**: route theo API, xác thực, rate limit, không chứa nghiệp vụ. Mọi request đều qua nó nên chính gateway cũng phải chạy nhiều instance.",
      endTone: "good",
    },
    {
      id: "no-token",
      name: "Thiếu hoặc sai token",
      intro: "Ba request tới gateway: một không có token, một có token đã hết hạn, một không có token gửi tới path không tồn tại.",
      nodes: ["client", "gw", "order", "user"],
      steps: [
        { from: "client", to: "gw", label: "GET /api/orders/7 (không token)", note: "Thiếu header `Authorization`." },
        {
          from: "gw", to: "client", label: "401 Unauthorized", tone: "bad",
          guess: { question: "Request thiếu token. order-service có nhận được request này không?", options: ["Có, order-service tự trả 401", "Không: gateway chặn ngay ở cửa", "Có, nhưng không kèm user"], answer: 1 },
          note: "Spring Security chạy trong filter của gateway, chặn trước khi route. order-service không tốn chút tải nào.",
        },
        { from: "client", to: "gw", label: "GET /api/orders/7 + Bearer cũ", note: "Token có chữ ký đúng nhưng claim `exp` đã qua." },
        { from: "gw", to: "gw", label: "exp đã qua", tone: "warn", note: "Chữ ký đúng chưa đủ, gateway còn kiểm thời hạn." },
        {
          from: "gw", to: "client", label: "401 invalid_token", tone: "bad",
          guess: { question: "Token hết hạn nên trả 401 hay 403?", options: ["401: chưa xác thực được là ai", "403: biết là ai nhưng không có quyền"], answer: 0 },
          note: "401 là không xác thực được; app nên dùng refresh token lấy token mới. 403 dành cho token hợp lệ nhưng thiếu quyền.",
        },
        { from: "client", to: "gw", label: "GET /api/khong-co (không token)", note: "Path này không khớp route nào." },
        {
          from: "gw", to: "client", label: "401 Unauthorized", tone: "bad",
          guess: { question: "Path không tồn tại và cũng không có token. Gateway trả gì?", options: ["404, vì không có route", "401, vì bảo mật chạy trước khi tìm route"], answer: 1 },
          note: "Filter bảo mật chạy trước bước tìm route, nên request bị chặn với 401 trước khi gateway biết path có tồn tại hay không.",
        },
      ],
      end: "Cột order-service và user-service không có mũi tên nào: request không hợp lệ bị chặn ngay ở cửa vào.",
      endTone: "good",
    },
    {
      id: "rate-limit",
      name: "Vượt rate limit",
      intro: "Giới hạn 100 request mỗi phút cho mỗi user. Gateway chạy 3 instance, nên bộ đếm nằm chung ở Redis (`RequestRateLimiter` với token bucket). u7 vừa gửi đủ 100 request trong phút này.",
      nodes: ["client", "gw", "order", "redis"],
      steps: [
        { from: "client", to: "gw", label: "GET /api/orders (lần 101)", note: "App lỗi vòng lặp, gọi liên tục." },
        {
          from: "gw", to: "gw", label: "JWT hợp lệ, key = u7",
          guess: { question: "Nên đếm theo gì?", options: ["Theo IP", "Theo user id lấy từ token", "Theo instance gateway"], answer: 1 },
          note: "User đã xác thực thì đếm theo user id: nhiều người chung một IP công ty không bị chặn oan. Request chưa đăng nhập thì mới đếm theo IP.",
        },
        { from: "gw", to: "redis", label: "token bucket script (u7)", note: "Một Lua script đọc, trừ token và đặt hạn trong một thao tác nguyên tử, nên 3 instance gateway cùng gọi cũng không đếm sai." },
        {
          from: "redis", to: "gw", label: "allowed = 0", tone: "warn",
          guess: { question: "Xô của u7 đã hết token. Redis trả gì?", options: ["Lỗi", "Không cho qua: `allowed = 0`", "Cho qua và ghi log"], answer: 1 },
          note: "Hết token thì không cho qua. Token được thêm đều đặn theo thời gian nên u7 chỉ cần chờ.",
        },
        {
          from: "gw", to: "client", label: "429 Too Many Requests", tone: "warn",
          guess: { question: "order-service có nhận request thứ 101 không?", options: ["Có", "Không: gateway trả 429 luôn"], answer: 1 },
          note: "Bị chặn ở cửa vào. Nên kèm header `Retry-After` để client biết chờ bao lâu, thay vì retry dồn dập.",
        },
        { from: "client", to: "gw", label: "GET /api/orders (sau khi chờ)", note: "Client chờ theo `Retry-After` rồi gửi lại." },
        { from: "gw", to: "redis", label: "token bucket script (u7)", note: "Trong lúc chờ, xô đã được thêm token." },
        { from: "redis", to: "gw", label: "allowed = 1", tone: "ok", note: "Còn token, lấy một cái." },
        { from: "gw", to: "order", label: "GET /orders", tone: "ok", note: "Request đi tiếp như bình thường." },
      ],
      end: "Đếm trong RAM của từng gateway thì 3 instance cho qua tới 300 request mỗi phút. Bộ đếm phải nằm ở chỗ chung như Redis thì giới hạn mới đúng.",
      endTone: "good",
    },
    {
      id: "down",
      name: "order-service treo",
      intro: "order-service quá tải, không trả lời. Route `/api/orders/**` có `response-timeout` và filter `CircuitBreaker`, nhưng **chưa** khai báo fallback. Breaker ví dụ: cửa sổ 10 lần gọi, lỗi từ 50% thì mở.",
      nodes: ["client", "gw", "order", "user"],
      steps: [
        { from: "client", to: "gw", label: "GET /api/orders/7", note: "Token hợp lệ, trong hạn mức, route khớp." },
        { from: "gw", to: "order", label: "GET /orders/7", note: "Gateway chuyển tiếp như mọi lần." },
        { from: "order", to: "order", label: "treo, không trả lời", tone: "bad", note: "Quá tải: request nằm chờ mà không có response." },
        {
          from: "gw", to: "client", label: "504 Gateway Timeout", tone: "bad",
          guess: { question: "Quá `response-timeout` mà order-service chưa trả lời. Gateway trả gì?", options: ["500", "503", "504"], answer: 2 },
          note: "504: gateway chờ quá hạn. Nhờ có timeout, kết nối không bị giữ mãi ở gateway.",
        },
        { from: "gw", to: "gw", label: "6/10 lần lỗi: OPEN", tone: "warn", note: "Tỉ lệ lỗi vượt 50% trong cửa sổ 10 lần gọi, breaker chuyển sang OPEN." },
        { from: "client", to: "gw", label: "GET /api/orders/8", note: "Một request mới tới order-service." },
        {
          from: "gw", to: "client", label: "503 Service Unavailable", tone: "bad",
          guess: { question: "Breaker đang OPEN, chưa có fallback. Gateway làm gì?", options: ["Vẫn gọi order-service rồi chờ timeout", "Trả 503 ngay, không gọi order-service", "Chuyển sang user-service"], answer: 1 },
          note: "OPEN thì không gọi nữa, trả lỗi ngay. Khách vẫn lỗi, nhưng nhanh, và order-service có thời gian hồi phục.",
        },
        { from: "client", to: "gw", label: "GET /api/users/me", note: "Request tới service khác." },
        { from: "gw", to: "user", label: "GET /users/me", tone: "ok", note: "Breaker gắn theo route. user-service vẫn chạy bình thường, lỗi không lan sang." },
      ],
      end: "Lỗi được cô lập trong route `/api/orders/**`, nhưng khách thấy trang lỗi. Khi mọi instance order-service đều chết, `lb://order-service` không còn instance để chọn và gateway cũng trả 503. Bấm **Fallback** để trả lời tử tế hơn.",
      endTone: "bad",
    },
    {
      id: "fallback",
      name: "Fallback",
      intro: "Cùng tình huống, route thêm `fallbackUri: forward:/fallback/orders`. Breaker đang OPEN.",
      nodes: ["client", "gw", "order"],
      steps: [
        { from: "client", to: "gw", label: "GET /api/orders/8", note: "Khách mở danh sách đơn." },
        { from: "gw", to: "gw", label: "breaker OPEN: không gọi", tone: "warn", note: "Như trước, gateway không gọi order-service." },
        {
          from: "gw", to: "gw", label: "forward:/fallback/orders",
          guess: { question: "Có `fallbackUri`. Gateway làm gì thay vì trả 503 trơn?", options: ["Retry order-service 3 lần", "Chuyển request vào endpoint fallback ngay trong gateway", "Trả 404"], answer: 1 },
          note: "Fallback là một endpoint trong chính gateway, chạy ngay mà không qua mạng tới order-service.",
        },
        { from: "gw", to: "client", label: "503 + \"đang bảo trì, thử lại\"", tone: "warn", note: "Trả thông báo rõ ràng hoặc dữ liệu dự phòng, app hiển thị tử tế thay vì trang trắng. Fallback không được giả là đặt hàng thành công." },
        {
          from: "gw", to: "order", label: "HALF_OPEN: gọi thử",
          guess: { question: "Hết thời gian chờ ở OPEN. Breaker làm gì?", options: ["Đóng lại luôn", "Sang HALF_OPEN, cho vài request gọi thử", "Mở mãi tới khi restart gateway"], answer: 1 },
          note: "HALF_OPEN cho một số request thật đi qua để kiểm tra order-service đã hồi phục chưa.",
        },
        { from: "order", to: "gw", label: "200 (nhanh)", tone: "ok", note: "order-service đã ổn." },
        { from: "gw", to: "gw", label: "CLOSED", tone: "ok", note: "Request đi qua bình thường trở lại." },
      ],
      end: "Timeout cắt chờ lâu, breaker ngừng gọi chỗ đang hỏng, fallback trả lời tử tế. Cả ba đặt ở gateway là một chỗ cho mọi route, còn service gọi nhau bên trong vẫn cần breaker riêng.",
      endTone: "good",
    },
  ],
};
