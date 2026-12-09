import type { Flow } from "../../components/flow-sim";

/**
 * Idempotency-Key on POST /api/payments, walked message by message. Facts match the rest lesson:
 * key inserted as PROCESSING before calling the gateway, hash of the body stored with the result,
 * retry with same key and body gives 200 replayed (paymentId 1001), concurrent duplicate gets 409,
 * same key with another body gets 422. Amounts and gateway ids are illustrative.
 */
export const IDEMPOTENCY_KEY_FLOW: Flow = {
  nodes: [
    { id: "app", label: "App", sub: "khách trả tiền", icon: "client", x: 130, y: 110 },
    { id: "svc", label: "payment-service", sub: "Spring Boot", icon: "spring", x: 480, y: 300 },
    { id: "gw", label: "Cổng thanh toán", sub: "bên ngoài", icon: "external", x: 840, y: 110 },
    { id: "pg", label: "PostgreSQL", sub: "bảng idempotency_key", icon: "postgres", x: 840, y: 420 },
  ],
  scenarios: [
    {
      id: "first",
      name: "Lần đầu",
      intro: "Khách bấm Thanh toán cho đơn 77, số tiền 500.000đ. App sinh một UUID `K1` cho ý định thanh toán này.",
      nodes: ["app", "svc", "gw", "pg"],
      steps: [
        { from: "app", to: "svc", label: "POST /api/payments + K1", note: "Header `Idempotency-Key: K1`, body `{orderId: 77, amount: 500000}`. Key sinh một lần cho mỗi ý định thanh toán, không phải cho mỗi lần gửi." },
        {
          from: "svc", to: "pg", label: "INSERT K1 PROCESSING, hash body",
          guess: { question: "Server ghi key vào DB lúc nào?", options: ["Sau khi cổng trả kết quả", "Trước khi gọi cổng, với trạng thái `PROCESSING`", "Không ghi, chỉ giữ trong bộ nhớ"], answer: 1 },
          note: "Insert trước khi gọi cổng, commit ngay trong một transaction ngắn. Request trùng sẽ đụng PRIMARY KEY lúc insert nên không gọi cổng. Hash body dùng để bắt việc dùng nhầm key.",
        },
        { from: "svc", to: "gw", label: "charge 500.000đ, key K1", note: "Nếu cổng nhận header idempotency của riêng họ thì truyền luôn key, để chính cổng cũng không trừ hai lần." },
        { from: "gw", to: "svc", label: "OK, mã giao dịch G-551", tone: "ok", note: "Cổng đã trừ tiền." },
        { from: "svc", to: "pg", label: "UPDATE K1 SUCCEEDED + response", note: "Lưu cả response trả cho client, để lần gửi lại với `K1` nhận đúng response này." },
        { from: "svc", to: "app", label: "201 {paymentId: 1001}", tone: "ok", note: "Khách thấy thanh toán thành công." },
      ],
      end: "Cổng bị gọi đúng 1 lần, và DB giữ đủ thứ để trả lời mọi lần gửi lại với `K1`: trạng thái, hash body, response. Bấm **Không có key** để xem thiếu nó thì hỏng ra sao.",
    },
    {
      id: "nokey",
      name: "Không có key",
      intro: "App cũ không gửi `Idempotency-Key`. Server trừ tiền xong nhưng response rớt giữa đường, app chờ hết 10 giây rồi tự gửi lại.",
      nodes: ["app", "svc", "gw", "pg"],
      steps: [
        { from: "app", to: "svc", label: "POST /api/payments", note: "Body `{orderId: 77, amount: 500000}`, không có header key." },
        { from: "svc", to: "gw", label: "charge 500.000đ", note: "Server không lưu gì để nhận ra lần gửi sau." },
        { from: "gw", to: "svc", label: "OK, G-551", tone: "ok", note: "Tiền đã trừ lần thứ nhất." },
        { from: "svc", to: "app", label: "201 (rớt giữa đường)", tone: "bad", note: "Server đã làm xong nhưng app không nhận được gì. Với app, timeout không cho biết server đã làm hay chưa." },
        { from: "app", to: "svc", label: "POST /api/payments (retry)", tone: "warn", note: "App retry vì nghĩ lần đầu thất bại." },
        {
          from: "svc", to: "gw", label: "charge 500.000đ", tone: "bad",
          guess: { question: "Server có cách nào biết đây là lần gửi lại không?", options: ["Có, vì body giống hệt lần trước", "Không: hai POST độc lập, cổng bị gọi lần nữa", "Có, HTTP tự chống trùng POST"], answer: 1 },
          note: "POST không idempotent. Body giống nhau cũng chưa chắc là trùng: khách có thể cố ý mua hai lần cùng số tiền.",
        },
        { from: "gw", to: "svc", label: "OK, G-552", tone: "bad", note: "Tiền bị trừ lần thứ hai cho cùng một đơn." },
        { from: "svc", to: "app", label: "201 {paymentId: 1002}", note: "App nhận response của lần thứ hai và không biết có lần thứ nhất." },
      ],
      end: "Khách bị trừ 1.000.000đ cho một đơn 500.000đ. Unique trên `orderId` có thể chặn, nhưng cũng cấm thanh toán lại khi lần đầu thất bại thật. Bấm **Retry cùng key** để xem cách sửa.",
      endTone: "bad",
    },
    {
      id: "retry",
      name: "Retry cùng key",
      intro: "Cùng tình huống timeout, nhưng app gửi `K1` và dùng lại đúng `K1` khi retry. Lần đầu đã xong ở server: `K1` là `SUCCEEDED`, `paymentId 1001`.",
      nodes: ["app", "svc", "gw", "pg"],
      steps: [
        { from: "svc", to: "app", label: "201 (rớt giữa đường)", tone: "warn", note: "Server đã trừ tiền và lưu response cho `K1`, nhưng response không tới app." },
        { from: "app", to: "svc", label: "POST /api/payments + K1 (retry)", note: "App dùng lại key cũ. Sinh key mới khi retry là mất hết tác dụng." },
        { from: "svc", to: "pg", label: "INSERT K1 → trùng PRIMARY KEY", tone: "warn", note: "Insert thất bại: server đã gặp key này rồi." },
        { from: "svc", to: "pg", label: "SELECT K1: SUCCEEDED, hash", note: "Đọc trạng thái, hash body và response đã lưu." },
        { from: "svc", to: "svc", label: "so hash body: khớp", note: "Cùng key, cùng body: đúng là một lần gửi lại." },
        {
          from: "svc", to: "app", label: "200 {paymentId: 1001, replayed}", tone: "ok",
          guess: { question: "Hash khớp, trạng thái `SUCCEEDED`. Server làm gì?", options: ["Gọi cổng lần nữa cho chắc", "Trả lại response đã lưu, không gọi cổng", "Trả 409 vì key đã tồn tại"], answer: 1 },
          note: "Trả lại kết quả cũ với `replayed: true`. Lần này cột cổng thanh toán không có mũi tên nào.",
        },
      ],
      end: "Khách bị trừ đúng một lần. Đây là lần gọi **B** trong thử nghiệm ở trên: 200, `replayed true`, cổng không bị gọi.",
      endTone: "good",
    },
    {
      id: "inflight",
      name: "Retry khi đang chạy",
      intro: "Khách bấm đúp. Request A đã insert `K1` và đang chờ cổng thì request B cùng `K1` tới.",
      nodes: ["app", "svc", "gw", "pg"],
      steps: [
        { from: "app", to: "svc", label: "POST /api/payments + K1 (A)", note: "Lần bấm thứ nhất." },
        { from: "svc", to: "pg", label: "INSERT K1 PROCESSING", tone: "ok", note: "A giành được key và commit ngay." },
        { from: "svc", to: "gw", label: "charge 500.000đ, key K1", note: "Cổng xử lý chậm, A còn đang chờ." },
        { from: "app", to: "svc", label: "POST /api/payments + K1 (B)", note: "Lần bấm thứ hai, cùng key vì cùng một ý định thanh toán." },
        {
          from: "svc", to: "pg", label: "INSERT K1 → trùng PRIMARY KEY", tone: "warn",
          guess: { question: "A chưa xong. B insert `K1` thì sao?", options: ["Cả hai insert được, cổng bị gọi 2 lần", "B đụng PRIMARY KEY ngay, A vẫn chạy tiếp", "B đứng chờ tới khi A xong"], answer: 1 },
          note: "A đã commit dòng `PROCESSING` trước khi gọi cổng nên B đụng khoá ngay. Nếu A giữ transaction mở trong lúc gọi cổng thì B sẽ đứng chờ khoá của A.",
        },
        {
          from: "svc", to: "app", label: "409 Conflict (đang xử lý)", tone: "warn",
          guess: { question: "Key đang `PROCESSING`. B nhận gì?", options: ["201 với một paymentId mới", "409: đang xử lý, thử lại sau", "200 với response rỗng"], answer: 1 },
          note: "B không gọi cổng. Chưa có kết quả để trả lại nên báo xung đột, có thể kèm `Retry-After`.",
        },
        { from: "gw", to: "svc", label: "OK, G-551", tone: "ok", note: "Cổng trả kết quả cho A." },
        { from: "svc", to: "pg", label: "UPDATE K1 SUCCEEDED + response", note: "Từ giờ ai gửi lại `K1` cũng nhận response này." },
        { from: "svc", to: "app", label: "201 {paymentId: 1001} (A)", tone: "ok", note: "A hoàn tất." },
      ],
      end: "Hai request nhưng cổng chỉ bị gọi 1 lần. App nhận 409 thì chờ rồi gửi lại `K1`, lúc đó nhận 200 với kết quả của A.",
      endTone: "good",
    },
    {
      id: "mismatch",
      name: "Cùng key, body khác",
      intro: "Bug ở app: dùng lại `K1` cho một đơn khác, body `{orderId: 78, amount: 200000}`.",
      nodes: ["app", "svc", "pg"],
      steps: [
        { from: "app", to: "svc", label: "POST /api/payments + K1", note: "Key cũ, nhưng là một khoản thanh toán khác." },
        { from: "svc", to: "pg", label: "INSERT K1 → trùng PRIMARY KEY", tone: "warn", note: "Key đã có từ đơn 77." },
        { from: "svc", to: "pg", label: "SELECT K1: hash body cũ", note: "Lấy hash body đã lưu lúc đầu." },
        { from: "svc", to: "svc", label: "so hash body: khác", tone: "bad", note: "Cùng key mà body khác: client dùng nhầm key." },
        {
          from: "svc", to: "app", label: "422 Unprocessable Content", tone: "warn",
          guess: { question: "Server trả gì?", options: ["201, tạo khoản thanh toán mới", "200, trả lại kết quả của đơn 77", "422, từ chối vì body khác", "500, vì trùng PRIMARY KEY"], answer: 2 },
          note: "Trả lại kết quả của đơn 77 là trả nhầm; tạo khoản mới thì key mất ý nghĩa. Từ chối là an toàn nhất.",
        },
      ],
      end: "Đây là lần gọi **C** trong thử nghiệm ở trên. Không lưu hash body thì server sẽ trả nhầm `paymentId 1001` cho đơn 78, và app tưởng đơn 78 đã thu tiền trong khi cổng chưa hề bị gọi.",
      endTone: "good",
    },
  ],
};
