import type { Flow } from "../../components/flow-sim";

/**
 * Timeout and circuit breaker walked message by message. Facts match the sd-concepts resilience
 * section and its widget: example window of 10 calls, 50% failure threshold, 3 trial calls in
 * HALF_OPEN. Tomcat's default max thread count is 200. The 2 s read timeout and 30 s wait are illustrative.
 */
export const CIRCUIT_BREAKER_FLOW: Flow = {
  nodes: [
    { id: "client", label: "Khách", sub: "thanh toán đơn", icon: "client", x: 130, y: 330 },
    { id: "svc", label: "order-service", sub: "Spring Boot + Resilience4j", icon: "spring", x: 480, y: 150 },
    { id: "pay", label: "payment", sub: "cổng thanh toán", icon: "external", x: 840, y: 330 },
  ],
  scenarios: [
    {
      id: "no-timeout",
      name: "Không timeout",
      intro: "Cổng thanh toán đang chậm, có request treo luôn không trả lời. `RestClient` gọi sang nó **không** đặt `setReadTimeout`.",
      nodes: ["client", "svc", "pay"],
      steps: [
        { from: "client", to: "svc", label: "POST /orders/7/pay", note: "Request chiếm một thread Tomcat từ lúc vào tới lúc trả response." },
        { from: "svc", to: "pay", label: "POST /charge", note: "Thread này gọi đồng bộ sang payment và đứng chờ." },
        { from: "pay", to: "pay", label: "treo, không trả lời", tone: "warn", note: "Bên kia quá tải hoặc kẹt. Kết nối TCP vẫn mở nên bên gọi không nhận được lỗi nào." },
        {
          from: "svc", to: "svc", label: "thread chờ mãi", tone: "warn",
          guess: { question: "Không có read timeout. Thread đang chờ payment sẽ làm gì?", options: ["Tự bỏ sau 30 giây", "Chờ vô hạn, tới khi payment trả lời hoặc kết nối đứt", "Chuyển sang xử lý request khác"], answer: 1 },
          note: "Không timeout thì thread chờ vô hạn. Nó không làm được gì khác trong lúc chờ.",
        },
        { from: "client", to: "svc", label: "thêm 199 request /pay", note: "Khách khác cũng thanh toán. Mỗi request lại kẹt một thread theo đúng cách đó." },
        { from: "svc", to: "svc", label: "200/200 thread bận", tone: "bad", note: "Tomcat mặc định có tối đa 200 thread (`server.tomcat.threads.max`). Tất cả đang đứng chờ payment." },
        {
          from: "client", to: "svc", label: "GET /products/42", tone: "bad",
          guess: { question: "Request xem sản phẩm không liên quan payment. Nó được phục vụ không?", options: ["Có, vì không gọi payment", "Không: phải xếp hàng chờ thread rảnh, rồi timeout"], answer: 1 },
          note: "Hết thread thì request mới phải xếp hàng, dù nó không cần payment. Một dependency chậm kéo sập cả service.",
        },
      ],
      end: "Chuỗi nhân quả: **không timeout → thread chờ vô hạn → hết thread Tomcat → request không liên quan cũng xếp hàng**. Lỗi lan dây chuyền ngược lên mọi service gọi order-service.",
      endTone: "bad",
    },
    {
      id: "timeout",
      name: "Timeout và breaker mở",
      intro: "Giờ `RestClient` có `setReadTimeout` 2 giây và method `charge` có `@CircuitBreaker`. Ngưỡng ví dụ: 50% lỗi trong cửa sổ 10 lời gọi. Cửa sổ đã có 4 lỗi trong 9 lời gọi.",
      nodes: ["client", "svc", "pay"],
      steps: [
        { from: "client", to: "svc", label: "POST /orders/7/pay", note: "Request như trước." },
        { from: "svc", to: "pay", label: "POST /charge", note: "Gửi kèm idempotency key của đơn 7, để nếu sau này gọi lại thì payment nhận ra request trùng." },
        { from: "svc", to: "svc", label: "hết readTimeout 2 s", tone: "warn", note: "Sau 2 giây thread bỏ cuộc và được trả về cho Tomcat. Payment chậm chỉ giữ mỗi thread tối đa 2 giây, không còn vô hạn." },
        {
          from: "svc", to: "svc", label: "5/10 lỗi = 50% → OPEN", tone: "bad",
          guess: { question: "Lỗi này là lỗi thứ 5 trong 10 lời gọi, ngưỡng 50%. Breaker chuyển sang trạng thái nào?", options: ["Vẫn CLOSED, phải vượt hẳn 50%", "OPEN: tỉ lệ lỗi đạt ngưỡng", "HALF_OPEN"], answer: 1 },
          note: "Đủ cửa sổ 10 lời gọi và tỉ lệ lỗi từ ngưỡng trở lên thì CLOSED chuyển OPEN.",
        },
        {
          from: "svc", to: "client", label: "202 PENDING", tone: "warn",
          guess: { question: "Timeout không có nghĩa là payment chưa trừ tiền. Trả gì cho khách?", options: ["`200`, thanh toán thành công", "Tự retry `POST /charge` không kèm key", "Trạng thái PENDING, đối soát sau"], answer: 2 },
          note: "Có thể payment đã trừ tiền, chỉ là response về chậm. Trả PENDING rồi đối soát, đừng báo thành công giả hay retry mù.",
        },
      ],
      end: "Timeout giải phóng thread, breaker đếm các lần timeout như lỗi. Đủ ngưỡng thì breaker mở để ngừng dồn thêm tải vào bên đang hấp hối.",
    },
    {
      id: "open",
      name: "OPEN: fail fast",
      intro: "Breaker đang OPEN. Thời gian chờ ví dụ 30 giây chưa hết. Khách khác bấm thanh toán đơn 9.",
      nodes: ["client", "svc", "pay"],
      steps: [
        { from: "client", to: "svc", label: "POST /orders/9/pay", note: "Request như thường." },
        {
          from: "svc", to: "svc", label: "CallNotPermittedException", tone: "warn",
          guess: { question: "Breaker OPEN. order-service có gọi payment không?", options: ["Có, gọi thử xem đã sống chưa", "Không: chặn ngay, không gọi", "Chờ payment hồi phục rồi gọi"], answer: 1 },
          note: "Resilience4j ném `CallNotPermittedException` ngay trong proxy, không mở kết nối nào. Payment có thời gian hồi phục.",
        },
        { from: "svc", to: "svc", label: "fallbackMethod: lưu PENDING", note: "Fallback ghi đơn 9 ở trạng thái chờ thanh toán để xử lý sau, không bịa kết quả." },
        { from: "svc", to: "client", label: "202 PENDING", tone: "ok", note: "Trả lời trong vài mili giây thay vì giữ thread 2 giây chờ một lời gọi gần như chắc chắn hỏng." },
      ],
      end: "Không có mũi tên nào tới payment: đó là fail fast. Thread Tomcat được trả về ngay, phần còn lại của service vẫn chạy bình thường.",
      endTone: "good",
    },
    {
      id: "half-open",
      name: "HALF_OPEN rồi CLOSED",
      intro: "Hết thời gian chờ 30 giây. Payment đã hồi phục. Số request thử ở HALF_OPEN theo ví dụ là 3.",
      nodes: ["client", "svc", "pay"],
      steps: [
        { from: "svc", to: "svc", label: "OPEN → HALF_OPEN", tone: "warn", note: "Breaker không gọi ngay để kiểm tra; nó chờ request thật tiếp theo." },
        { from: "client", to: "svc", label: "POST /orders/9/pay", note: "Request thật đầu tiên sau thời gian chờ." },
        {
          from: "svc", to: "pay", label: "POST /charge (thử 1/3)",
          guess: { question: "Ở HALF_OPEN, breaker cho bao nhiêu request đi qua?", options: ["Tất cả, như CLOSED", "Một số ít đã cấu hình, ở đây là 3", "Không request nào"], answer: 1 },
          note: "Chỉ vài request được đi thử. Các request vượt số đó vẫn bị chặn như OPEN.",
        },
        { from: "pay", to: "svc", label: "200 charged", tone: "ok", note: "Lần thử đầu thành công." },
        { from: "svc", to: "client", label: "200 PAID", tone: "ok", note: "Khách này được thanh toán thật." },
        { from: "svc", to: "svc", label: "thử 2/3, 3/3: đều 200", tone: "ok", note: "Hai request kế tiếp cũng thành công." },
        {
          from: "svc", to: "svc", label: "0% lỗi < 50% → CLOSED", tone: "ok",
          guess: { question: "Đủ 3 lần thử, 0 lỗi. Breaker làm gì?", options: ["CLOSED: gọi bình thường trở lại", "Vẫn HALF_OPEN thêm một vòng", "OPEN lại"], answer: 0 },
          note: "Đủ số lần thử mới so tỉ lệ lỗi với ngưỡng. Dưới ngưỡng thì CLOSED; nếu từ 50% trở lên thì OPEN lại và chờ thêm một vòng.",
        },
      ],
      end: "Ba trạng thái tạo thành vòng: CLOSED đếm lỗi, OPEN chặn để bên kia thở, HALF_OPEN thử vài request rồi quyết định đóng lại hay mở tiếp.",
      endTone: "good",
    },
  ],
};
