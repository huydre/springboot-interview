import type { Flow } from "../../components/flow-sim";

/**
 * Dual write and transactional outbox walked message by message. Facts match the distributed-tx lesson's own runs:
 * naive order 1 alice PENDING with 0 records on order-events; outbox order 2, relay killed after send left
 * published_at NULL, re-send gave partition 2 offset 0 and offset 1 with the same message_id 94d744c7;
 * inbox processed_message (message_id, consumer) kept one stock_reservation. The ghost-event branch is described, not run.
 */
export const OUTBOX_FLOW: Flow = {
  nodes: [
    { id: "svc", label: "order-service", sub: "Spring Boot", icon: "spring", x: 150, y: 250 },
    { id: "relay", label: "OutboxRelay", sub: "@Scheduled poll", icon: "worker", x: 450, y: 95 },
    { id: "pg", label: "PostgreSQL", sub: "order_db: orders, outbox", icon: "postgres", x: 450, y: 400 },
    { id: "kafka", label: "Kafka", sub: "order-events", icon: "kafka", x: 750, y: 95 },
    { id: "inv", label: "inventory-service", sub: "consumer", icon: "spring", x: 750, y: 400 },
  ],
  scenarios: [
    {
      id: "crash",
      name: "Dual write: chết sau commit",
      intro: "Code ngây thơ: commit đơn rồi mới `kafkaTemplate.send(\"order-events\", ...)`. Khách alice đặt hàng, tiến trình bị kill -9 đúng giữa hai dòng.",
      nodes: ["svc", "pg", "kafka", "inv"],
      pos: { svc: [150, 250], pg: [520, 400], kafka: [520, 95], inv: [850, 95] },
      steps: [
        { from: "svc", to: "pg", label: "INSERT orders (alice)", note: "Lần ghi thứ nhất, vào database. Đơn 1 ở trạng thái `PENDING`." },
        { from: "svc", to: "pg", label: "COMMIT", tone: "ok", note: "Đơn đã bền trong `order_db`. Từ giờ không `ROLLBACK` nào kéo nó về được." },
        { from: "svc", to: "svc", label: "kill -9 trước send", tone: "bad", note: "Pod bị kill, deploy, OOM: lý do nào cũng được. Dòng `send` chưa từng chạy." },
        {
          from: "svc", to: "svc", label: "khởi động lại",
          guess: { question: "Tiến trình mới lên. Nó có biết còn một event phải gửi không?", options: ["Có, Spring lưu việc dở dang", "Không: không có bản ghi nào nhớ việc đó", "Có, Kafka producer giữ buffer trên đĩa"], answer: 1 },
          note: "Không. Producer buffer nằm trong RAM của tiến trình đã chết, mà lệnh send còn chưa được gọi. Việc phải gửi không được ghi ở đâu cả.",
        },
        {
          from: "inv", to: "kafka", label: "poll order-events", tone: "warn",
          guess: { question: "Inventory đọc topic. Có bao nhiêu record cho đơn 1?", options: ["1", "0", "2, do retry"], answer: 1 },
          note: "Topic trống. Inventory không giữ hàng, email xác nhận không gửi, nhưng đơn vẫn nằm trong DB.",
        },
      ],
      end: "Bản chạy thử trong bài: `orders in DB: 1 alice PENDING` nhưng `TOPIC order-events holds 0 record(s)`. Hai lần ghi vào hai hệ thống không có transaction chung, crash ở giữa là mất hẳn.",
      endTone: "bad",
    },
    {
      id: "ghost",
      name: "Dual write: send rồi rollback",
      intro: "Đảo thứ tự: send ngay trong method `@Transactional`, bằng `KafkaTemplate` không bật transaction. Sau đó một câu INSERT khác lỗi.",
      nodes: ["svc", "pg", "kafka", "inv"],
      pos: { svc: [150, 250], pg: [520, 400], kafka: [520, 95], inv: [850, 95] },
      steps: [
        { from: "svc", to: "pg", label: "INSERT orders (chưa commit)", note: "Transaction DB còn mở. Ngoài transaction này chưa ai thấy đơn 3." },
        {
          from: "svc", to: "kafka", label: "send OrderCreated(3)",
          guess: { question: "Transaction DB chưa commit. Message đã nằm trên Kafka chưa?", options: ["Chưa, Spring giữ lại tới khi commit", "Rồi: producer không biết gì về transaction DB", "Chỉ khi `acks=all`"], answer: 1 },
          note: "Producer không tham gia transaction của PostgreSQL. Gọi `.get()` xong là broker đã ghi record.",
        },
        { from: "svc", to: "pg", label: "INSERT order_item: lỗi", tone: "bad", note: "Vi phạm constraint, exception bay ra khỏi method." },
        {
          from: "svc", to: "pg", label: "ROLLBACK", tone: "bad",
          guess: { question: "DB rollback. Record trên Kafka thì sao?", options: ["Bị xoá theo", "Vẫn còn nguyên trên topic", "Bị đánh dấu huỷ"], answer: 1 },
          note: "Rollback chỉ có tác dụng trong database. Record đã ghi lên Kafka thì không thu hồi được.",
        },
        { from: "kafka", to: "inv", label: "OrderCreated(3)", tone: "warn", note: "Consumer đọc được event của một đơn không tồn tại." },
        { from: "inv", to: "inv", label: "giữ hàng cho đơn 3", tone: "bad", note: "Hàng bị giữ cho một đơn ma, không ai nhả vì không có đơn nào để huỷ." },
      ],
      end: "Event ma. Bật Kafka transaction đồng bộ với transaction DB chỉ thu hẹp khe hở: hai bên vẫn commit lần lượt, crash giữa hai lần commit vẫn lệch. Bấm **Outbox** để xem cách chữa.",
      endTone: "bad",
    },
    {
      id: "outbox",
      name: "Outbox",
      intro: "Đơn và event ghi vào cùng một transaction: event là một dòng trong bảng `outbox`. Một relay polling đưa dòng đó lên Kafka.",
      nodes: ["svc", "relay", "pg", "kafka", "inv"],
      steps: [
        { from: "svc", to: "pg", label: "INSERT orders (order 2)", note: "Transaction nghiệp vụ bắt đầu như bình thường." },
        {
          from: "svc", to: "pg", label: "INSERT outbox OrderCreated",
          guess: { question: "Dòng outbox ghi vào đâu?", options: ["Transaction riêng, sau khi đơn commit", "Cùng transaction với đơn", "Thẳng lên Kafka"], answer: 1 },
          note: "Cùng transaction, cùng database. `id` là UUID dùng làm message id, `aggregate_id` là `2` dùng làm Kafka key.",
        },
        { from: "svc", to: "pg", label: "COMMIT", tone: "ok", note: "Đơn và event commit cùng nhau hoặc cùng không. Rollback thì dòng outbox biến mất, nên không có event ma." },
        { from: "relay", to: "pg", label: "SELECT ... FOR UPDATE SKIP LOCKED", note: "Relay lấy dòng `published_at IS NULL ORDER BY created_at`. `SKIP LOCKED` để instance khác không lấy cùng dòng." },
        { from: "pg", to: "relay", label: "1 dòng, key=2", note: "Việc phải gửi đang nằm bền trong DB, không trong RAM của ai." },
        {
          from: "relay", to: "kafka", label: "send key=2 .get()",
          guess: { question: "Vì sao key là `aggregate_id` (id đơn)?", options: ["Để Kafka chống trùng", "Để mọi event của một đơn vào cùng partition, giữ thứ tự", "Để nén tốt hơn"], answer: 1 },
          note: "Cùng key thì cùng partition, nên `OrderCreated` luôn tới trước `OrderCancelled` của cùng đơn. Gửi tuần tự và chờ ack để không đảo thứ tự.",
        },
        { from: "kafka", to: "relay", label: "ack: partition 2 offset 0", tone: "ok", note: "Broker đã ghi record." },
        {
          from: "relay", to: "pg", label: "UPDATE published_at = now()",
          guess: { question: "Đánh dấu `published_at` trước hay sau khi Kafka ack?", options: ["Trước, để chắc không gửi trùng", "Sau ack"], answer: 1 },
          note: "Sau ack. Đánh dấu trước rồi crash là event mất, quay lại đúng lỗi dual write.",
        },
        { from: "kafka", to: "inv", label: "OrderCreated(2)", tone: "ok", note: "Inventory nhận event và giữ hàng." },
      ],
      end: "Đơn đã commit thì event chắc chắn được gửi, vì việc phải gửi nằm trong DB. Thay relay polling bằng CDC (Debezium đọc WAL) thì đảm bảo vẫn vậy. Bấm **Relay chết** để xem cái giá.",
    },
    {
      id: "relay-crash",
      name: "Relay chết trước khi đánh dấu",
      intro: "Đơn 2 và dòng outbox `94d744c7` đã commit. Relay send thành công rồi bị kill -9 trước câu `UPDATE published_at`.",
      nodes: ["relay", "pg", "kafka"],
      pos: { relay: [480, 95], pg: [150, 400], kafka: [840, 400] },
      steps: [
        { from: "relay", to: "pg", label: "SELECT ... FOR UPDATE SKIP LOCKED", note: "Lấy dòng `94d744c7`, `published_at` đang NULL." },
        { from: "relay", to: "kafka", label: "send key=2", note: "Gửi kèm header `message_id = 94d744c7...`." },
        { from: "kafka", to: "relay", label: "ack: partition 2 offset 0", tone: "ok", note: "Record đã nằm trên topic." },
        {
          from: "relay", to: "relay", label: "kill -9 trước UPDATE", tone: "bad",
          guess: { question: "Transaction của relay chưa commit. Dòng outbox giờ thế nào?", options: ["Đã đánh dấu published", "Vẫn `published_at = NULL`, lock được nhả", "Bị xoá"], answer: 1 },
          note: "Kết nối chết thì PostgreSQL rollback transaction của relay và nhả lock. Rollback DB không kéo được record đã nằm trên Kafka.",
        },
        { from: "relay", to: "pg", label: "SELECT (relay mới)", note: "Relay khởi động lại và poll như mọi vòng." },
        { from: "pg", to: "relay", label: "94d744c7, published_at NULL", tone: "warn", note: "Theo DB, dòng này chưa từng được gửi." },
        {
          from: "relay", to: "kafka", label: "send key=2 (lần 2)", tone: "warn",
          guess: { question: "Sau lần gửi này, topic có bao nhiêu bản của event?", options: ["1, Kafka tự bỏ bản trùng", "2, cùng `message_id`"], answer: 1 },
          note: "Producer idempotent chỉ chống trùng trong một phiên producer khi nó tự retry. Đây là tiến trình mới gửi lại, broker coi là record mới.",
        },
        { from: "kafka", to: "relay", label: "ack: partition 2 offset 1", tone: "warn", note: "Cùng partition 2 vì cùng key, offset khác." },
        { from: "relay", to: "pg", label: "UPDATE published_at = now()", tone: "ok", note: "Lần này đánh dấu được, dòng không bị gửi lại nữa." },
      ],
      end: "Bản chạy thử trong bài: `partition 2 offset 0` và `offset 1` cùng `message_id 94d744c7-...`. Outbox là at-least-once: không mất, nhưng có thể trùng. Bấm **Consumer nhận bản trùng**.",
    },
    {
      id: "inbox",
      name: "Consumer nhận bản trùng",
      intro: "Topic có hai record cùng `message_id`. Inventory dùng bảng inbox `processed_message` với khoá chính `(message_id, consumer)`, ghi cùng transaction với việc giữ hàng.",
      nodes: ["kafka", "inv"],
      pos: { kafka: [250, 250], inv: [750, 250] },
      steps: [
        { from: "kafka", to: "inv", label: "offset 0, message_id 94d744c7", note: "`@KafkaListener` có `@Transactional`, đọc `message_id` từ header." },
        { from: "inv", to: "inv", label: "INSERT processed_message", tone: "ok", note: "`ON CONFLICT DO NOTHING` trả 1 dòng: message mới." },
        { from: "inv", to: "inv", label: "INSERT stock_reservation, COMMIT", tone: "ok", note: "Inbox và reservation commit cùng nhau. Crash trước commit thì cả hai mất, lần giao lại sẽ xử lý lại từ đầu." },
        {
          from: "kafka", to: "inv", label: "offset 1, message_id 94d744c7", tone: "warn",
          guess: { question: "Chống trùng bằng gì?", options: ["Offset: offset 1 khác offset 0", "`message_id`: relay gửi lại vẫn giữ id", "Kafka key"], answer: 1 },
          note: "Offset đổi khi relay gửi lại, key thì mọi event của đơn 2 đều giống nhau. Chỉ `message_id` lấy từ `outbox.id` là ổn định.",
        },
        {
          from: "inv", to: "inv", label: "INSERT ... ON CONFLICT DO NOTHING",
          guess: { question: "Lần này câu INSERT vào inbox trả về mấy dòng?", options: ["1", "0", "Ném lỗi duplicate key"], answer: 1 },
          note: "Khoá chính đã có nên insert 0 dòng, không lỗi. Database chặn trùng, không cần SELECT trước (SELECT rồi INSERT có khe race).",
        },
        { from: "inv", to: "inv", label: "đã xử lý, bỏ qua", tone: "ok", note: "`if (inserted == 0) return;`. Offset vẫn được commit nên record không quay lại." },
      ],
      end: "Bản chạy thử trong bài: `stock_reservation: 1 row(s); processed_message: 1 row(s)`. Outbox phía gửi cộng inbox phía nhận cho kết quả như đúng một lần.",
      endTone: "good",
    },
  ],
};
