import type { Flow } from "../../components/flow-sim";

/**
 * CQRS walked message by message, in the microservices lesson's order domain: order-service owns the write side
 * (order_db), an event on order-events feeds the read model order_view, queries never touch order_db.
 * The lesson only states "read model built from events, fast reads, a little late"; ids, offsets and versions here
 * are illustrative, not measured. Event replay to rebuild the read model is not taught in the lesson, so it is left out.
 */
export const CQRS_FLOW: Flow = {
  nodes: [
    { id: "client", label: "Khách", sub: "app đặt hàng", icon: "client", x: 220, y: 380 },
    { id: "cmd", label: "order-service", sub: "phía command", icon: "spring", x: 420, y: 95 },
    { id: "wdb", label: "PostgreSQL", sub: "order_db (ghi)", icon: "postgres", x: 140, y: 95 },
    { id: "kafka", label: "Kafka", sub: "order-events", icon: "kafka", x: 680, y: 95 },
    { id: "query", label: "order-query-service", sub: "projector + API đọc", icon: "spring", x: 600, y: 380 },
    { id: "rdb", label: "Read DB", sub: "PostgreSQL: order_view", icon: "postgres", x: 870, y: 380 },
  ],
  scenarios: [
    {
      id: "happy",
      name: "Ghi rồi đọc",
      intro: "Khách đặt đơn 7. Lệnh ghi đi vào `order-service`, câu đọc đi vào `order-query-service`. Hai phía có database riêng.",
      nodes: ["client", "cmd", "wdb", "kafka", "query", "rdb"],
      steps: [
        { from: "client", to: "cmd", label: "POST /orders", note: "Command: một yêu cầu thay đổi trạng thái. Phía command kiểm tra nghiệp vụ trên model chuẩn hoá của nó." },
        { from: "cmd", to: "wdb", label: "INSERT orders + outbox", note: "Đơn và event `OrderCreated` ghi cùng một transaction (outbox), để đơn đã commit thì event chắc chắn được gửi." },
        { from: "cmd", to: "client", label: "201 {orderId: 7}", tone: "ok", note: "Command chỉ trả id và kết quả, không trả màn hình danh sách đơn. Việc đọc để phía query lo." },
        { from: "cmd", to: "kafka", label: "OrderCreated(7)", note: "Relay của outbox đẩy event lên `order-events`, key là id đơn để các event của một đơn giữ thứ tự." },
        { from: "kafka", to: "query", label: "poll order-events", note: "Projector là một consumer trong `order-query-service`. Nó chỉ làm một việc: biến event thành dòng của read model." },
        {
          from: "query", to: "rdb", label: "UPSERT order_view id=7",
          guess: { question: "Dòng `order_view` lưu dạng nào?", options: ["Giống hệt bảng `orders`, chuẩn hoá", "Đã join sẵn: tên khách, tên sản phẩm, tổng tiền", "Chỉ lưu id rồi lúc đọc gọi các service khác"], answer: 1 },
          note: "Read model được dựng sẵn đúng hình màn hình cần, ghép từ event của nhiều service. Lúc đọc không còn join hay gọi qua mạng.",
        },
        { from: "client", to: "query", label: "GET /orders/7", note: "Query đi thẳng sang phía đọc, không chạm `order_db`." },
        {
          from: "query", to: "rdb", label: "SELECT order_view id=7",
          guess: { question: "Câu đọc này có join bảng nào không?", options: ["Có, join `orders` với `customers`", "Không: một dòng đã đủ dữ liệu", "Có, gọi API customer-service"], answer: 1 },
          note: "Một lần đọc theo khoá chính. Đây là lý do CQRS đọc nhanh: phần việc nặng đã làm lúc ghi read model.",
        },
        { from: "query", to: "client", label: "200 {đơn 7, tên khách, tổng}", tone: "ok", note: "Hai phía scale riêng: đọc nhiều thì thêm instance và replica cho phía query." },
      ],
      end: "Ghi đi một đường, đọc đi một đường, nối với nhau bằng event. Bấm **Đọc ngay sau khi ghi** để xem cái giá \"trễ một chút\".",
    },
    {
      id: "stale",
      name: "Đọc ngay sau khi ghi",
      intro: "Khách đặt đơn 7, app nhận `201` rồi chuyển ngay sang trang chi tiết đơn. Event chưa tới projector.",
      nodes: ["client", "cmd", "wdb", "kafka", "query", "rdb"],
      steps: [
        { from: "client", to: "cmd", label: "POST /orders", note: "Như luồng bình thường." },
        { from: "cmd", to: "wdb", label: "INSERT orders + outbox, COMMIT", tone: "ok", note: "Đơn 7 đã nằm bền trong `order_db`." },
        { from: "cmd", to: "client", label: "201 {orderId: 7}", tone: "ok", note: "Khách thấy đặt hàng thành công." },
        { from: "client", to: "query", label: "GET /orders/7", note: "App gọi trang chi tiết ngay lập tức, nhanh hơn đường đi của event." },
        {
          from: "query", to: "rdb", label: "SELECT order_view id=7", tone: "warn",
          guess: { question: "Event `OrderCreated(7)` chưa được projector xử lý. Câu SELECT trả về gì?", options: ["Dòng đơn 7, vì `order_db` đã commit", "Không có dòng nào", "Chờ tới khi projector cập nhật xong"], answer: 1 },
          note: "Read DB là database khác, chỉ đổi khi projector ghi. Commit bên `order_db` không làm read model đổi theo.",
        },
        { from: "query", to: "client", label: "404 Not Found", tone: "bad", note: "Khách vừa thấy \"đặt thành công\" giờ lại thấy \"không có đơn\". Đây là eventual consistency lộ ra màn hình." },
        { from: "cmd", to: "kafka", label: "OrderCreated(7)", note: "Event lúc này mới lên topic qua relay outbox." },
        { from: "query", to: "rdb", label: "UPSERT order_view id=7", tone: "ok", note: "Read model khớp lại. Tải lại trang là thấy đơn, nhưng lần đọc đầu đã sai." },
      ],
      end: "Read model trễ sau phía ghi, dù chỉ một chút. Ai đọc ngay sau khi chính mình ghi sẽ thấy dữ liệu cũ. Bấm **Đọc lại bản mình vừa ghi** để xem cách chữa.",
      endTone: "bad",
    },
    {
      id: "read-own-write",
      name: "Đọc lại bản mình vừa ghi",
      intro: "Mỗi event mang `version` của đơn, projector lưu `version` vào `order_view`. Command trả version về để client biết cần đọc ít nhất bản nào.",
      nodes: ["client", "cmd", "wdb", "kafka", "query", "rdb"],
      steps: [
        { from: "client", to: "cmd", label: "POST /orders", note: "Như luồng bình thường." },
        { from: "cmd", to: "wdb", label: "INSERT orders + outbox, COMMIT", tone: "ok", note: "Đơn 7 tạo ra ở `version = 1`, event mang cùng version." },
        {
          from: "cmd", to: "client", label: "201 {orderId: 7, version: 1}", tone: "ok",
          guess: { question: "Command trả thêm `version` để làm gì?", options: ["Để client tự ghi vào read DB", "Để phía query biết bản tối thiểu client cần thấy", "Để Kafka chống trùng"], answer: 1 },
          note: "Client không cần biết projector chạy tới đâu, chỉ cần nói \"tôi cần thấy ít nhất version 1\".",
        },
        { from: "client", to: "query", label: "GET /orders/7?minVersion=1", note: "Màn hình vừa đặt hàng có thể hiện luôn dữ liệu từ response của command, rồi mới gọi đọc." },
        { from: "query", to: "rdb", label: "SELECT order_view id=7", tone: "warn", note: "Chưa có dòng hoặc `version < 1`: projector chưa bắt kịp." },
        {
          from: "query", to: "client", label: "202 đang cập nhật",
          guess: { question: "Read model chưa đủ version. Phía query nên trả gì?", options: ["404 Not Found", "Báo đang cập nhật để client thử lại sau một chút", "Tự đọc `order_db` của order-service"], answer: 1 },
          note: "Không trả 404 vì đơn có tồn tại. Đọc thẳng database của service khác thì phá ranh giới đã chia ở Phần 1.",
        },
        { from: "kafka", to: "query", label: "OrderCreated(7) v1", note: "Projector nhận event." },
        { from: "query", to: "rdb", label: "UPSERT ... version=1", tone: "ok", note: "Ghi bằng `ON CONFLICT DO UPDATE ... WHERE order_view.version < EXCLUDED.version`, nên event cũ hay bản trùng không ghi đè bản mới." },
        { from: "client", to: "query", label: "GET (thử lại) → 200", tone: "ok", note: "Lần thử lại thấy version 1, khách thấy đúng đơn vừa đặt." },
      ],
      end: "Chữa bằng cách cho client đọc lại chính bản mình vừa ghi: hiện dữ liệu từ response của command, và đọc read model kèm version tối thiểu. Người khác vẫn có thể thấy trễ một chút, và thường chấp nhận được.",
      endTone: "good",
    },
    {
      id: "projector-down",
      name: "Phía query sập rồi bắt kịp",
      intro: "`order-query-service` (chạy projector, consumer group `order-view-projector`) sập vài phút. Trong lúc đó khách vẫn đặt đơn 8, 9, 10.",
      nodes: ["client", "cmd", "wdb", "kafka", "query", "rdb"],
      steps: [
        { from: "query", to: "query", label: "sập", tone: "bad", note: "Offset đã commit cuối cùng của group là 120: mọi event trước đó đã vào read model." },
        {
          from: "client", to: "cmd", label: "POST /orders (đơn 8)",
          guess: { question: "Phía query đang sập. Đặt đơn có lỗi không?", options: ["Có, vì không cập nhật được read model", "Không: phía command chỉ cần `order_db` và outbox", "Có, Kafka từ chối event khi không ai đọc"], answer: 1 },
          note: "Phía ghi không gọi phía đọc. Đây là lợi ích của việc nối hai phía bằng event thay vì gọi đồng bộ.",
        },
        { from: "cmd", to: "wdb", label: "INSERT orders + outbox, COMMIT", tone: "ok", note: "Đơn 8, 9, 10 đều commit bình thường." },
        { from: "cmd", to: "kafka", label: "OrderCreated(8), (9), (10)", tone: "warn", note: "Event nằm chờ trên topic. Consumer lag của `order-view-projector` tăng lên 3." },
        { from: "query", to: "query", label: "khởi động lại", note: "Consumer join lại group và được gán lại partition." },
        {
          from: "query", to: "kafka", label: "poll từ offset 121",
          guess: { question: "Projector đọc lại từ đâu?", options: ["Từ đầu topic", "Từ offset đã commit của group", "Chỉ event mới nhất, bỏ phần lỡ"], answer: 1 },
          note: "Group đã có offset commit nên tiếp tục từ đó. `auto.offset.reset` chỉ dùng khi group chưa có offset nào.",
        },
        { from: "kafka", to: "query", label: "3 event: đơn 8, 9, 10", note: "Event còn trên topic vì Kafka giữ theo retention, không xoá khi chưa ai đọc." },
        { from: "query", to: "rdb", label: "UPSERT order_view x3", tone: "ok", note: "Ghi idempotent theo `version`: sập lần nữa trước khi commit offset thì xử lý lại cũng không sai." },
        { from: "query", to: "kafka", label: "commit offset, lag = 0", tone: "ok", note: "Read model đã bắt kịp phía ghi." },
      ],
      end: "Phía query sập thì đọc lỗi nhưng ghi vẫn chạy, và read model tự bắt kịp nhờ event còn trên Kafka. Cần theo dõi consumer lag: lag tăng là read model đang trễ.",
      endTone: "good",
    },
  ],
};
