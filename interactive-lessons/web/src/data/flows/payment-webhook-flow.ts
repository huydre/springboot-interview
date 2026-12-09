import type { Flow } from "../../components/flow-sim";

/**
 * Payment webhook (IPN) from a gateway to the shop, walked message by message. Facts match the
 * api-reliability lesson: HMAC-SHA256 over timestamp + "." + raw body, MessageDigest.isEqual,
 * 300 s window, dedupe by event id in a unique-keyed table written in the same transaction as the
 * payment change, 2xx only after commit. Order 77, txn_7781 and the job period are illustrative.
 */
export const PAYMENT_WEBHOOK_FLOW: Flow = {
  nodes: [
    { id: "client", label: "Khách", sub: "trình duyệt", icon: "client", x: 130, y: 110 },
    { id: "attacker", label: "Kẻ giả mạo", sub: "biết URL webhook", icon: "client", x: 130, y: 110 },
    { id: "svc", label: "shop-service", sub: "Spring Boot", icon: "spring", x: 480, y: 300 },
    { id: "gw", label: "Cổng thanh toán", sub: "gửi IPN", icon: "external", x: 840, y: 110 },
    { id: "pg", label: "PostgreSQL", sub: "orders, webhook_inbox", icon: "postgres", x: 840, y: 420 },
  ],
  scenarios: [
    {
      id: "happy",
      name: "Khách về trước IPN",
      intro: "Đơn 77 đang `PENDING`, 500.000đ. Khách trả tiền trên trang của cổng, cổng chuyển trình duyệt về shop. IPN (webhook báo kết quả từ server cổng tới server shop) tới sau vài giây.",
      nodes: ["client", "svc", "gw", "pg"],
      steps: [
        { from: "client", to: "gw", label: "trả 500.000đ cho đơn 77", note: "Khách nhập thẻ trên trang của cổng. Shop không thấy bước này." },
        { from: "client", to: "svc", label: "GET /payment/return?order=77", note: "Cổng chuyển trình duyệt về shop, URL có thể kèm `status=success`. Ai cũng sửa được URL này." },
        {
          from: "svc", to: "pg", label: "SELECT status → PENDING",
          guess: { question: "URL báo `success`. Trang trả về nên làm gì?", options: ["Cập nhật đơn thành `PAID` theo URL", "Chỉ đọc trạng thái đơn trong DB để hiển thị", "Gọi cổng trừ tiền lần nữa cho chắc"], answer: 1 },
          note: "Trang trả về chỉ đọc, không đổi gì. Trạng thái đơn chỉ đổi theo IPN đã ký hoặc theo đối soát.",
        },
        { from: "svc", to: "client", label: "Đang xác nhận thanh toán…", tone: "warn", note: "Trang hiện chờ và gọi lại `GET /orders/77` vài giây một lần." },
        { from: "gw", to: "svc", label: "POST /webhooks/payment (IPN)", note: "Body có `event_id: txn_7781`, `order: 77`, `status: SUCCESS`. Header có chữ ký và mốc thời gian." },
        { from: "svc", to: "svc", label: "kiểm HMAC + mốc thời gian", tone: "ok", note: "Tính lại HMAC-SHA256 trên `timestamp + \".\" + body` gốc, so bằng `MessageDigest.isEqual`, mốc lệch không quá 300 giây." },
        {
          from: "svc", to: "pg", label: "INSERT inbox + UPDATE PAID", tone: "ok",
          note: "Một transaction: `INSERT INTO webhook_inbox(event_id) ... ON CONFLICT DO NOTHING`, rồi `UPDATE orders SET status = 'PAID' WHERE id = 77 AND status = 'PENDING'`, rồi COMMIT.",
        },
        {
          from: "svc", to: "gw", label: "200 OK", tone: "ok",
          guess: { question: "Trả 200 cho cổng lúc nào?", options: ["Ngay khi nhận request, trước khi làm gì", "Sau khi transaction đã commit", "Sau khi gửi email xác nhận cho khách"], answer: 1 },
          note: "200 nghĩa là \"đã nhận, đừng gửi lại\". Trả trước commit mà server chết thì sự kiện mất. Việc chậm như gửi email để worker làm sau.",
        },
        { from: "svc", to: "client", label: "lần poll sau: PAID", tone: "ok", note: "Trang trả về thấy `PAID` và báo thành công." },
      ],
      end: "Khách về trước hay IPN tới trước đều ra cùng kết quả, vì chỉ IPN đã ký mới đổi trạng thái đơn. Bấm **Tin URL trả về** để xem làm ngược lại thì hỏng ra sao.",
      endTone: "good",
    },
    {
      id: "trust-redirect",
      name: "Tin URL trả về",
      intro: "Code cũ: trang `/payment/return` thấy `status=success` trên URL là cập nhật đơn 78 thành `PAID`. Khách mở trang cổng rồi bấm Huỷ.",
      nodes: ["client", "svc", "gw", "pg"],
      steps: [
        { from: "client", to: "gw", label: "huỷ thanh toán đơn 78", tone: "warn", note: "Không có tiền nào được trừ." },
        { from: "client", to: "svc", label: "GET /payment/return?status=success", tone: "bad", note: "Khách tự sửa `status=cancel` thành `status=success` trên thanh địa chỉ. Request này đi thẳng từ trình duyệt, không có chữ ký của cổng." },
        {
          from: "svc", to: "pg", label: "UPDATE orders 78 → PAID", tone: "bad",
          guess: { question: "Code tin URL. Đơn 78 thành gì?", options: ["Vẫn `PENDING` vì cổng chưa báo", "`PAID` dù chưa ai trả tiền", "`CANCELLED` vì khách đã huỷ"], answer: 1 },
          note: "Server không có cách nào biết URL bị sửa.",
        },
        { from: "svc", to: "client", label: "Thanh toán thành công", tone: "bad", note: "Kho bắt đầu đóng gói đơn 78." },
        { from: "gw", to: "svc", label: "IPN đơn 78: CANCELLED", note: "IPN thật tới muộn và báo đúng sự thật." },
        { from: "svc", to: "pg", label: "UPDATE ... WHERE PENDING → 0", tone: "bad", note: "Đơn đã là `PAID` nên câu cập nhật có điều kiện `status = 'PENDING'` không khớp dòng nào. Sự thật bị bỏ qua." },
      ],
      end: "Shop giao hàng mà không thu được đồng nào. Redirect chỉ để hiển thị; trạng thái đơn chỉ đổi theo IPN đã ký hoặc theo kết quả hỏi lại cổng, như kịch bản **Khách về trước IPN**. Khách đóng tab trước khi được chuyển về thì redirect cũng không bao giờ tới.",
      endTone: "bad",
    },
    {
      id: "duplicate",
      name: "IPN gửi trùng",
      intro: "IPN `txn_7781` đã được xử lý và commit, nhưng 200 về tới cổng chậm quá thời gian chờ của cổng. Cổng coi là lỗi và gửi lại.",
      nodes: ["gw", "svc", "pg"],
      steps: [
        { from: "gw", to: "svc", label: "POST /webhooks/payment (lần 2)", tone: "warn", note: "Cùng `event_id: txn_7781`. Lần gửi lại được ký lại với mốc thời gian mới." },
        { from: "svc", to: "svc", label: "kiểm HMAC + mốc thời gian", tone: "ok", note: "Chữ ký đúng: đây là IPN thật, chỉ là bị trùng." },
        {
          from: "svc", to: "pg", label: "INSERT txn_7781 → 0 dòng", tone: "warn",
          guess: { question: "`txn_7781` đã có trong `webhook_inbox`. Câu INSERT ... ON CONFLICT DO NOTHING ra gì?", options: ["Ghi thêm một dòng nữa", "0 dòng, không lỗi", "Lỗi và transaction bị huỷ"], answer: 1 },
          note: "Khoá chính `event_id` chặn bản trùng. `ON CONFLICT DO NOTHING` tránh lỗi duplicate key làm hỏng cả transaction trong PostgreSQL.",
        },
        { from: "svc", to: "svc", label: "0 dòng → bỏ qua UPDATE", note: "Không cập nhật đơn, không gửi email lần hai." },
        {
          from: "svc", to: "gw", label: "200 OK", tone: "ok",
          guess: { question: "Bản trùng thì trả cổng mã gì?", options: ["200, để cổng ngừng gửi lại", "409, báo trùng", "500, vì không xử lý gì"], answer: 0 },
          note: "Với bên gửi, mã khác 2xx nghĩa là chưa giao được, nên 409 hay 500 chỉ làm cổng gửi lại thêm nhiều lần.",
        },
      ],
      end: "Cổng gửi bao nhiêu lần thì đơn 77 cũng chỉ được ghi `PAID` một lần. Đây là bên nhận idempotent theo `event id` ở phần trên, nhưng lưu trong DB thay vì `Set` trong bộ nhớ.",
      endTone: "good",
    },
    {
      id: "missing",
      name: "IPN không tới",
      intro: "Khách đã trả tiền đơn 77, nhưng shop sập đúng lúc cổng gửi IPN. Cổng thử lại vài lần rồi bỏ. Đơn vẫn `PENDING`.",
      nodes: ["gw", "svc", "pg"],
      steps: [
        { from: "gw", to: "svc", label: "IPN txn_7781 (thất bại)", tone: "bad", note: "Shop không nhận được. Sau nhiều lần thử với backoff, cổng ngừng gửi." },
        {
          from: "svc", to: "pg", label: "SELECT PENDING quá 15 phút",
          guess: { question: "Không có IPN. Shop biết đơn 77 đã trả tiền bằng cách nào?", options: ["Không biết được, chờ khách khiếu nại", "Job định kỳ hỏi lại cổng theo mã đơn", "Đánh dấu `CANCELLED` khi quá hạn"], answer: 1 },
          note: "Job `@Scheduled` chạy vài phút một lần, lấy các đơn `PENDING` đã lâu. Chạy nhiều instance thì cần ShedLock để chỉ một instance chạy job.",
        },
        { from: "svc", to: "gw", label: "GET giao dịch của đơn 77", note: "Gọi API tra cứu của cổng (tên API tuỳ cổng). Đây là request shop chủ động gọi qua HTTPS, nên không cần kiểm chữ ký như IPN." },
        { from: "gw", to: "svc", label: "SUCCESS, txn_7781", tone: "ok", note: "Cổng là nguồn sự thật về tiền." },
        {
          from: "svc", to: "pg", label: "INSERT inbox + UPDATE PAID", tone: "ok",
          note: "Đi chung đường với IPN: cùng ghi `txn_7781` vào `webhook_inbox`, nên nếu IPN tới muộn sau đó thì nó bị coi là bản trùng.",
        },
      ],
      end: "Đối soát là lưới an toàn cho mọi lần IPN thất lạc. Đơn quá hạn mà cổng báo không có giao dịch thì mới huỷ.",
      endTone: "good",
    },
    {
      id: "forged",
      name: "Webhook giả",
      intro: "Kẻ giả mạo biết URL `/webhooks/payment` và muốn đơn 79 thành `PAID` mà không trả tiền. Hắn không có bí mật dùng chung.",
      nodes: ["attacker", "svc", "pg"],
      steps: [
        { from: "attacker", to: "svc", label: "POST /webhooks/payment (giả)", note: "Body `{order: 79, status: SUCCESS}`, header chữ ký tự bịa." },
        {
          from: "svc", to: "svc", label: "HMAC tính lại ≠ header", tone: "bad",
          guess: { question: "Không có bí mật, kẻ giả mạo có ký đúng được không?", options: ["Có, chỉ cần biết thuật toán HMAC-SHA256", "Không, chữ ký tính lại không khớp", "Có, nếu gửi trong 5 phút"], answer: 1 },
          note: "Chữ ký phụ thuộc bí mật dùng chung. So bằng `MessageDigest.isEqual` để thời gian so sánh không lộ gì.",
        },
        { from: "svc", to: "attacker", label: "401, không ghi gì", tone: "ok", note: "Kiểm chữ ký là việc đầu tiên, trước khi chạm DB." },
        { from: "attacker", to: "svc", label: "phát lại IPN thật sau 10 phút", tone: "warn", note: "Hắn bắt được một IPN thật và gửi lại nguyên văn." },
        {
          from: "svc", to: "attacker", label: "401, mốc thời gian quá cũ", tone: "ok",
          note: "Chữ ký đúng nhưng mốc lệch hơn 300 giây. Phát lại trong 5 phút thì qua bước này, nhưng bị `webhook_inbox` coi là bản trùng.",
        },
      ],
      end: "Cột PostgreSQL không có mũi tên nào: request giả bị chặn trước khi chạm dữ liệu. Chữ ký chặn giả mạo, mốc thời gian chặn phát lại cũ, `event_id` chặn phát lại mới.",
      endTone: "good",
    },
  ],
};
