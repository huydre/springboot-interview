import type { Flow } from "../../components/flow-sim";

/**
 * Orchestrated order saga walked message by message. Steps and terms match the distributed-tx lesson:
 * OrderSaga in order-service with state in saga_instance, B1 order PENDING, B2 reserve stock, B3 charge (pivot),
 * B4 APPROVED, reasons OUT_OF_STOCK and PAYMENT_DECLINED, compensation in reverse, idempotent compensation keyed
 * by reservationId. Order 123 and the amounts are illustrative; nothing here was run.
 */
export const SAGA_FLOW: Flow = {
  nodes: [
    { id: "client", label: "Khách", sub: "đặt hàng", icon: "client", x: 130, y: 250 },
    { id: "order", label: "order-service", sub: "OrderSaga", icon: "spring", x: 380, y: 250 },
    { id: "inv", label: "inventory-service", sub: "inventory_db", icon: "spring", x: 650, y: 95 },
    { id: "pay", label: "payment-service", sub: "payment_db", icon: "spring", x: 650, y: 400 },
    { id: "gw", label: "Cổng thanh toán", sub: "bên thứ ba", icon: "external", x: 870, y: 250 },
  ],
  scenarios: [
    {
      id: "happy",
      name: "Đặt hàng thành công",
      intro: "Khách đặt đơn 123. Orchestrator `OrderSaga` nằm trong order-service, lưu trạng thái vào bảng `saga_instance`. Mỗi service commit vào database của riêng nó.",
      nodes: ["client", "order", "inv", "pay", "gw"],
      steps: [
        { from: "client", to: "order", label: "POST /orders", note: "Khách nhận ngay `202 Accepted` kèm id đơn rồi theo dõi trạng thái, vì saga chạy qua nhiều service và không xong trong một request." },
        { from: "order", to: "order", label: "B1: INSERT order PENDING", tone: "ok", note: "Local transaction đầu tiên: đơn `PENDING` và `saga_instance` state `RESERVING` commit cùng nhau. Lệnh kế tiếp ghi vào outbox trong cùng transaction." },
        { from: "order", to: "inv", label: "ReserveStock(123)", note: "Orchestrator chỉ ra lệnh. Logic giữ hàng nằm ở inventory, nơi sở hữu dữ liệu kho." },
        { from: "inv", to: "order", label: "B2: StockReserved", tone: "ok", note: "Inventory commit reservation trong `inventory_db`. Orchestrator chuyển state sang `CHARGING`." },
        {
          from: "order", to: "pay", label: "ChargePayment(123)",
          guess: { question: "Sao không bọc ba database trong một transaction 2PC cho gọn?", options: ["2PC không chạy được trên PostgreSQL", "Cổng thanh toán và Kafka không tham gia XA, và coordinator chết là các DB giữ lock chờ", "2PC chỉ chậm hơn một chút, dùng cũng được"], answer: 1 },
          note: "2PC đòi mọi bên hỗ trợ XA và cùng online. Participant đã bỏ phiếu YES thì kẹt in-doubt, giữ lock khi coordinator chết. Saga đổi nhất quán mạnh lấy nhất quán sau cùng.",
        },
        { from: "pay", to: "gw", label: "charge 1.200.000đ", note: "Gọi API bên ngoài, kèm khoá chống trùng là `paymentId`." },
        { from: "gw", to: "pay", label: "approved", tone: "ok", note: "Tiền đã thu. Payment commit giao dịch trong `payment_db`." },
        {
          from: "pay", to: "order", label: "B3: PaymentCompleted", tone: "ok",
          guess: { question: "Thu tiền là bước pivot. Thành công rồi thì các bước sau thế nào?", options: ["Vẫn có thể bù nếu bước sau lỗi", "Saga chắc chắn đi tới cùng, bước sau chỉ retry", "Phải hỏi lại khách"], answer: 1 },
          note: "Sau pivot không quay lại nữa. Duyệt đơn, tạo vận đơn, gửi email là bước retriable: lỗi thì retry, không bù.",
        },
        { from: "order", to: "order", label: "B4: APPROVED, send Ship", tone: "ok", note: "Bước bù được (tạo đơn, giữ hàng) nằm trước pivot, bước khó bù (vận đơn, email) nằm sau." },
      ],
      end: "Ba database, ba local transaction, không có transaction chung. Trạng thái của cả luồng nằm ở một chỗ: `saga_instance` của đơn 123.",
      endTone: "good",
    },
    {
      id: "out-of-stock",
      name: "Hết hàng ở B2",
      intro: "Cùng đơn 123, nhưng kho không còn đủ hàng.",
      nodes: ["client", "order", "inv", "pay", "gw"],
      steps: [
        { from: "client", to: "order", label: "POST /orders", note: "Khách nhận `202 Accepted`." },
        { from: "order", to: "order", label: "B1: INSERT order PENDING", tone: "ok", note: "Đơn `PENDING` đã commit, người khác đã có thể thấy nó." },
        { from: "order", to: "inv", label: "ReserveStock(123)", note: "Lệnh giữ hàng." },
        { from: "inv", to: "order", label: "OutOfStock", tone: "bad", note: "Inventory không giữ được hàng. Bước này thất bại nên không có gì phải nhả." },
        {
          from: "order", to: "order", label: "bù B1: CANCELLED, OUT_OF_STOCK", tone: "warn",
          guess: { question: "Cần chạy những bước bù nào?", options: ["Hoàn tiền rồi huỷ đơn", "Chỉ bù B1: huỷ đơn", "Xoá đơn khỏi `order_db`"], answer: 1 },
          note: "B3 chưa chạy nên không có gì để hoàn. Bù B1 bằng một nghiệp vụ mới: chuyển đơn sang `CANCELLED` kèm lý do, không xoá.",
        },
      ],
      end: "Payment và cổng thanh toán không nhận lệnh nào. Saga chỉ bù những bước đã thực sự xong.",
      endTone: "good",
    },
    {
      id: "declined",
      name: "Thẻ bị từ chối ở B3",
      intro: "B1 và B2 đã commit: đơn `PENDING`, hàng đã giữ. Cổng thanh toán từ chối thẻ.",
      nodes: ["order", "inv", "pay", "gw"],
      steps: [
        { from: "order", to: "pay", label: "ChargePayment(123)", note: "State `CHARGING`." },
        { from: "pay", to: "gw", label: "charge 1.200.000đ", note: "Gọi cổng thanh toán." },
        { from: "gw", to: "pay", label: "declined", tone: "bad", note: "Pivot thất bại, nên saga phải quay lại." },
        { from: "pay", to: "order", label: "PaymentFailed", tone: "bad", note: "Orchestrator chuyển state sang `COMPENSATING`." },
        {
          from: "order", to: "inv", label: "ReleaseStock(123)", tone: "warn",
          guess: { question: "Bù theo thứ tự nào?", options: ["Huỷ đơn trước, nhả hàng sau", "Nhả hàng (bù B2) trước, huỷ đơn (bù B1) sau", "Gọi ROLLBACK trên cả ba DB"], answer: 1 },
          note: "Ngược với thứ tự đã chạy. Không có ROLLBACK nào cả: dữ liệu đã commit, chỉ có nghiệp vụ mới làm mất tác dụng của bước cũ.",
        },
        { from: "inv", to: "order", label: "StockReleased", tone: "ok", note: "Hàng về kho, người khác mua được." },
        { from: "order", to: "order", label: "bù B1: CANCELLED, PAYMENT_DECLINED", tone: "ok", note: "Đơn giữ lại với lý do rõ ràng để còn dấu vết, không xoá." },
      ],
      end: "Hệ thống nhất quán trở lại, sau một khoảng thời gian chứ không ngay lập tức. Trong khoảng đó người khác có thể thấy hàng đang bị giữ: đó là chuyện isolation ở Phần 5.",
      endTone: "good",
    },
    {
      id: "retry-bug",
      name: "Bù chạy hai lần",
      intro: "Inventory nhả hàng bằng `UPDATE stock SET qty = qty + 2` (đơn 123 giữ 2 cái). Inventory commit xong thì chết trước khi kịp trả lời.",
      nodes: ["order", "inv", "pay"],
      pos: { order: [250, 250], inv: [700, 95], pay: [700, 400] },
      steps: [
        { from: "pay", to: "order", label: "PaymentFailed", tone: "bad", note: "Saga sang `COMPENSATING`." },
        { from: "order", to: "inv", label: "ReleaseStock(123)", tone: "warn", note: "Lệnh bù đầu tiên." },
        { from: "inv", to: "inv", label: "qty = qty + 2, COMMIT", note: "Kho cộng lại 2 cái. Đến đây vẫn đúng." },
        { from: "inv", to: "inv", label: "chết trước khi trả lời", tone: "bad", note: "Reply `StockReleased` không bao giờ được gửi." },
        {
          from: "order", to: "order", label: "timeout, retry ReleaseStock", tone: "warn",
          guess: { question: "Orchestrator không nhận được trả lời. Nó nên làm gì?", options: ["Bỏ qua, coi như đã nhả", "Retry lệnh bù tới khi xong", "Bù cho bước bù"], answer: 1 },
          note: "Bước bù không được phép thất bại vĩnh viễn và không có tầng bù thứ hai. Lệnh nằm trong state của saga nên cứ retry. Kafka giao at-least-once cũng có thể giao trùng lệnh y như vậy.",
        },
        { from: "order", to: "inv", label: "ReleaseStock(123)", tone: "warn", note: "Cùng lệnh, lần hai." },
        {
          from: "inv", to: "inv", label: "qty = qty + 2 lần nữa", tone: "bad",
          guess: { question: "Code `qty = qty + 2` chạy lần hai thì sao?", options: ["Không sao, câu UPDATE tự chống trùng", "Kho dư 2 cái không có thật", "Database báo lỗi"], answer: 1 },
          note: "Bước bù không idempotent: retry làm tác dụng nhân đôi.",
        },
        { from: "inv", to: "order", label: "StockReleased", tone: "ok", note: "Orchestrator tưởng mọi thứ ổn và huỷ đơn." },
      ],
      end: "Kho ghi nhiều hơn thực tế 2 cái, sẽ bán ra hàng không có. Retry là bắt buộc, nên bước bù bắt buộc idempotent. Bấm **Bù idempotent**.",
      endTone: "bad",
    },
    {
      id: "retry-fix",
      name: "Bù idempotent",
      intro: "Inventory nhả hàng theo `reservationId`: chỉ cộng kho khi đổi được reservation từ `HELD` sang `RELEASED`. Cùng tình huống chết trước khi trả lời.",
      nodes: ["order", "inv", "pay"],
      pos: { order: [250, 250], inv: [700, 95], pay: [700, 400] },
      steps: [
        { from: "pay", to: "order", label: "PaymentFailed", tone: "bad", note: "Saga sang `COMPENSATING`." },
        { from: "order", to: "inv", label: "ReleaseStock(123)", tone: "warn", note: "Lệnh mang theo id của bước gốc (reservation của đơn 123)." },
        { from: "inv", to: "inv", label: "HELD -> RELEASED, qty + 2", tone: "ok", note: "`UPDATE reservation SET status = 'RELEASED' WHERE order_id = 123 AND status = 'HELD'` được 1 dòng, nên cộng kho. Cả hai commit trong một transaction." },
        { from: "inv", to: "inv", label: "chết trước khi trả lời", tone: "bad", note: "Giống hệt lần trước." },
        { from: "order", to: "inv", label: "ReleaseStock(123) (retry)", tone: "warn", note: "Orchestrator timeout và gửi lại." },
        {
          from: "inv", to: "inv", label: "UPDATE ... WHERE status='HELD'",
          guess: { question: "Reservation đã `RELEASED`. Câu UPDATE lần này được mấy dòng, inventory trả gì?", options: ["1 dòng, cộng kho lần nữa", "0 dòng: đã nhả rồi, không cộng kho, trả OK", "0 dòng, trả lỗi \"không tìm thấy\""], answer: 1 },
          note: "0 dòng nghĩa là đã bù xong, hoặc chưa từng giữ. Cả hai trường hợp đều trả OK: trả lỗi sẽ khiến orchestrator retry mãi.",
        },
        { from: "inv", to: "order", label: "StockReleased", tone: "ok", note: "Bù chạy hai lần cho kết quả như một lần." },
        { from: "order", to: "order", label: "bù B1: CANCELLED", tone: "ok", note: "Nếu lệnh bù vẫn lỗi mãi (bug, dữ liệu hỏng) thì saga sang `COMPENSATION_FAILED` và bắn alert cho người xử lý tay." },
      ],
      end: "Bước bù đúng: lưu bền để retry, idempotent theo id của bước gốc, chịu được bước gốc chưa xảy ra, và không có lỗi nghiệp vụ.",
      endTone: "good",
    },
  ],
};
