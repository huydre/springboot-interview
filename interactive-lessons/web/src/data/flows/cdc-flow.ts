import type { Flow } from "../../components/flow-sim";

/**
 * Change data capture with Debezium walked message by message. Matches the distributed-tx lesson:
 * order-service and order_db, order 2, outbox with aggregate_type / aggregate_id, topic order-events,
 * Debezium on Kafka Connect reading the PostgreSQL WAL through a logical replication slot, at-least-once.
 * Debezium/PostgreSQL behaviour used here is standard: pgoutput, topic <topic.prefix>.<schema>.<table>,
 * key = primary key, offsets flushed by Kafka Connect every offset.flush.interval.ms (default 60 s),
 * slot keeps WAL from restart_lsn, max_slot_wal_keep_size (PostgreSQL 13+, default -1). LSN values are illustrative.
 */
export const CDC_FLOW: Flow = {
  nodes: [
    { id: "svc", label: "order-service", sub: "Spring Boot", icon: "spring", x: 150, y: 95 },
    { id: "pg", label: "PostgreSQL", sub: "order_db + WAL", icon: "postgres", x: 150, y: 420 },
    { id: "dbz", label: "Debezium", sub: "Kafka Connect", icon: "worker", x: 400, y: 250 },
    { id: "kafka", label: "Kafka", sub: "topic", icon: "kafka", x: 640, y: 95 },
    { id: "cons", label: "order-sync", sub: "consumer", icon: "spring", x: 640, y: 420 },
    { id: "inv", label: "inventory-service", sub: "consumer", icon: "spring", x: 640, y: 420 },
    { id: "redis", label: "Redis", sub: "cache order::2", icon: "redis", x: 870, y: 250 },
  ],
  scenarios: [
    {
      id: "capture",
      name: "Bắt thay đổi",
      intro: "Đơn 2 được thanh toán. order-service chỉ ghi DB, không gọi Kafka. Debezium giữ một logical replication slot trên `order_db`; consumer `order-sync` giữ cache Redis (search index cũng làm y hệt).",
      nodes: ["svc", "pg", "dbz", "kafka", "cons", "redis"],
      steps: [
        { from: "svc", to: "pg", label: "UPDATE orders SET status='PAID'", note: "Code nghiệp vụ bình thường, không có `kafkaTemplate`. Chỉ có một lần ghi, vào database." },
        { from: "svc", to: "pg", label: "COMMIT", tone: "ok", note: "PostgreSQL ghi thay đổi vào WAL trước khi báo commit xong. Với `wal_level=logical`, WAL đủ thông tin để giải mã lại thành từng dòng thay đổi." },
        {
          from: "pg", to: "dbz", label: "pgoutput: UPDATE orders id=2",
          guess: { question: "Debezium biết đơn 2 vừa đổi bằng cách nào?", options: ["Định kỳ SELECT bảng `orders`", "Đọc WAL qua logical replication slot", "order-service gọi API của Debezium"], answer: 1 },
          note: "PostgreSQL giải mã WAL bằng plugin `pgoutput` và đẩy qua replication slot. Chỉ transaction đã commit mới được gửi, theo thứ tự commit.",
        },
        { from: "dbz", to: "dbz", label: "đóng gói event op=u", note: "Value có `before`, `after`, `op` (`c` insert, `u` update, `d` delete) và `source.lsn` là vị trí trong WAL. Key là khoá chính `{id: 2}`." },
        {
          from: "dbz", to: "kafka", label: "orderdb.public.orders key=2",
          guess: { question: "Vì sao key của event là khoá chính của dòng?", options: ["Để Kafka chống trùng", "Mọi thay đổi của một dòng vào cùng partition, giữ thứ tự", "Để nén tốt hơn"], answer: 1 },
          note: "Topic mặc định là `<topic.prefix>.<schema>.<table>`. Cùng key thì cùng partition, nên PENDING luôn tới trước PAID của cùng đơn.",
        },
        { from: "kafka", to: "cons", label: "op=u, after.status=PAID", note: "Consumer không cần biết order-service tồn tại. Thêm consumer mới không phải sửa code ghi." },
        { from: "cons", to: "redis", label: "SET order::2 {status: PAID}", tone: "ok", note: "Cache đi theo DB với độ trễ thấp, không phụ thuộc order-service có nhớ xoá cache hay không." },
        { from: "dbz", to: "pg", label: "confirm LSN đã xử lý", note: "Sau khi Kafka Connect commit offset, Debezium báo slot đã xử lý tới LSN đó. Lúc này PostgreSQL mới được dọn đoạn WAL cũ." },
      ],
      end: "Một lần ghi DB, còn lại do log lo. Đổi lại phải vận hành thêm Kafka Connect và replication slot. Bấm **Debezium sập** để xem cái giá của slot.",
    },
    {
      id: "down",
      name: "Debezium sập",
      intro: "Worker Kafka Connect chết lúc 2 giờ sáng, không ai biết. order-service vẫn nhận đơn. Slot `debezium` vẫn còn trên PostgreSQL.",
      nodes: ["svc", "pg", "dbz", "kafka"],
      steps: [
        { from: "dbz", to: "dbz", label: "worker chết", tone: "bad", note: "Slot chuyển sang `active = false`. Không ai đọc WAL nữa." },
        { from: "svc", to: "pg", label: "INSERT/UPDATE orders, COMMIT", tone: "ok", note: "App không bị ảnh hưởng: ghi vẫn thành công vì không ai chờ Kafka. Đây là điểm mạnh so với dual write." },
        {
          from: "pg", to: "pg", label: "giữ WAL từ restart_lsn", tone: "warn",
          guess: { question: "Slot không có ai đọc. PostgreSQL làm gì với WAL cũ?", options: ["Xoá sau checkpoint như thường", "Giữ lại mọi WAL từ `restart_lsn` của slot", "Chặn mọi câu ghi mới"], answer: 1 },
          note: "Slot hứa với consumer rằng chưa đọc thì chưa xoá. Kiểm tra bằng `pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)` trong `pg_replication_slots`.",
        },
        { from: "pg", to: "pg", label: "pg_wal phình, đĩa đầy dần", tone: "bad", note: "Càng nhiều ghi, WAL giữ lại càng lớn. Đĩa đầy thì cả database ngừng nhận ghi, không riêng CDC." },
        {
          from: "pg", to: "pg", label: "max_slot_wal_keep_size", tone: "warn",
          guess: { question: "Đặt `max_slot_wal_keep_size` (PostgreSQL 13+) thì vượt ngưỡng sẽ ra sao?", options: ["Database dừng ghi", "Slot bị vô hiệu (`wal_status = lost`), connector phải snapshot lại", "WAL được nén lại"], answer: 1 },
          note: "Mặc định là `-1`, không giới hạn. Đặt ngưỡng thì cứu được đĩa, nhưng mất slot nghĩa là mất vị trí đọc: phải chụp lại dữ liệu từ đầu.",
        },
        { from: "dbz", to: "dbz", label: "khởi động lại, đọc offset", note: "Kafka Connect lưu offset (LSN đã gửi) trong topic offset của nó. Connector biết mình dừng ở đâu." },
        {
          from: "pg", to: "dbz", label: "stream từ LSN đã lưu",
          guess: { question: "Debezium đọc tiếp từ đâu?", options: ["Snapshot lại toàn bộ bảng", "Từ vị trí đã lưu, nhờ slot còn giữ WAL", "Chỉ các thay đổi mới từ lúc khởi động"], answer: 1 },
          note: "Slot còn giữ đủ WAL nên không mất thay đổi nào trong lúc sập. Các event tới muộn nhưng đúng thứ tự commit.",
        },
        { from: "dbz", to: "kafka", label: "đẩy bù event tồn đọng", tone: "ok", note: "Consumer thấy một đợt event dồn, rồi trở lại bình thường." },
        { from: "dbz", to: "pg", label: "confirm LSN, dọn WAL", tone: "ok", note: "`restart_lsn` tiến lên, PostgreSQL xoá được WAL cũ và đĩa nhẹ lại." },
      ],
      end: "Không mất event, chỉ trễ. Nhưng slot không ai đọc là quả bom đĩa: cần cảnh báo theo độ trễ của slot, và xoá slot của connector đã bỏ đi.",
    },
    {
      id: "outbox",
      name: "Outbox qua CDC",
      intro: "Cùng outbox như phần trước, nhưng relay polling được thay bằng Debezium. Connector chỉ theo dõi bảng `outbox` và bật Outbox Event Router.",
      nodes: ["svc", "pg", "dbz", "kafka", "inv"],
      steps: [
        { from: "svc", to: "pg", label: "INSERT orders (order 2)", note: "Transaction nghiệp vụ như cũ." },
        { from: "svc", to: "pg", label: "INSERT outbox OrderCreated", note: "Cùng transaction. `aggregate_type = order`, `aggregate_id = 2`, `id` là UUID làm message id." },
        { from: "svc", to: "pg", label: "COMMIT", tone: "ok", note: "Đơn và event commit cùng nhau hoặc cùng không, đúng như outbox polling." },
        {
          from: "pg", to: "dbz", label: "WAL: INSERT outbox",
          guess: { question: "Với CDC, có cần cột `published_at` không?", options: ["Có, Debezium UPDATE nó sau khi gửi", "Không: vị trí đọc là LSN trong offset của connector", "Có, để chống trùng"], answer: 1 },
          note: "Debezium không query bảng, nên không cần đánh dấu dòng. Vì đọc từ log, dòng outbox có thể xoá ngay sau khi insert mà event vẫn đi.",
        },
        {
          from: "dbz", to: "dbz", label: "Outbox Event Router",
          guess: { question: "Event đi topic nào?", options: ["`orderdb.public.outbox`, topic theo bảng", "Topic tính từ `aggregate_type`, ở đây là `order-events`", "Topic do consumer chọn"], answer: 1 },
          note: "Router lấy topic theo cột `aggregate_type` (cấu hình `route.by.field` và `route.topic.replacement`), key là `aggregate_id`, value là `payload`. Consumer không thấy envelope `before`/`after`.",
        },
        { from: "dbz", to: "kafka", label: "order-events key=2", tone: "ok", note: "Key `2` nên mọi event của đơn 2 vào cùng partition, giữ thứ tự." },
        { from: "kafka", to: "inv", label: "OrderCreated(2)", tone: "ok", note: "Inventory giữ hàng. Vẫn cần inbox `processed_message`, vì CDC cũng at-least-once." },
      ],
      end: "Đảm bảo không đổi: đơn đã commit thì event chắc chắn đi. Khác polling ở chỗ trễ thấp và không query DB, đổi lại thêm Kafka Connect và slot phải canh.",
      endTone: "good",
    },
    {
      id: "dup",
      name: "Restart: event trùng",
      intro: "Consumer `order-sync` đếm số đơn đã thanh toán bằng `HINCRBY`. Debezium bị kill -9 ngay sau khi gửi event PAID của đơn 2.",
      nodes: ["pg", "dbz", "kafka", "cons", "redis"],
      steps: [
        { from: "dbz", to: "kafka", label: "op=u id=2 PAID lsn 0/16B3748", note: "Event đã nằm trên topic. LSN là ví dụ minh hoạ." },
        { from: "kafka", to: "cons", label: "op=u id=2 PAID", note: "Consumer xử lý bình thường." },
        { from: "cons", to: "redis", label: "HINCRBY stats paid 1", note: "Bộ đếm thành 1. Đúng, nhưng thao tác này không idempotent." },
        {
          from: "dbz", to: "dbz", label: "kill -9 trước khi lưu offset", tone: "bad",
          note: "Kafka Connect commit offset theo chu kỳ (`offset.flush.interval.ms`, mặc định 60 giây). Event đã lên Kafka nhưng LSN của nó chưa được lưu, slot cũng chưa được confirm.",
        },
        {
          from: "pg", to: "dbz", label: "stream lại từ offset cũ", tone: "warn",
          guess: { question: "Connector khởi động lại đọc từ đâu?", options: ["Ngay sau event PAID đã gửi", "Từ offset đã commit gần nhất, cũ hơn event PAID", "Từ đầu WAL"], answer: 1 },
          note: "Nó chỉ tin offset đã commit. WAL từ đó vẫn còn trong slot, nên các event sau offset được đọc và gửi lại.",
        },
        {
          from: "dbz", to: "kafka", label: "op=u id=2 PAID (lần 2)", tone: "warn",
          guess: { question: "Topic giờ có mấy bản event PAID của đơn 2?", options: ["1, Kafka tự bỏ bản trùng", "2, cùng `source.lsn`"], answer: 1 },
          note: "Đây là tiến trình producer mới gửi lại, broker coi là record mới với offset mới.",
        },
        { from: "kafka", to: "cons", label: "op=u id=2 PAID (lần 2)", tone: "warn", note: "Consumer không biết đây là bản trùng." },
        { from: "cons", to: "redis", label: "HINCRBY stats paid 1", tone: "bad", note: "Bộ đếm thành 2 cho một đơn." },
      ],
      end: "Debezium là at-least-once: chạy êm thì mỗi thay đổi một event, crash thì có thể gửi lại. Consumer không idempotent là số liệu lệch. Bấm **Consumer idempotent**.",
      endTone: "bad",
    },
    {
      id: "idem",
      name: "Consumer idempotent",
      intro: "Cùng hai bản event PAID. Lần này `order-sync` chỉ dùng thao tác chạy lại vẫn ra cùng kết quả.",
      nodes: ["kafka", "cons", "redis"],
      pos: { kafka: [200, 250], cons: [500, 420], redis: [800, 250] },
      steps: [
        { from: "kafka", to: "cons", label: "op=u id=2 PAID lsn 0/16B3748", note: "Bản thứ nhất." },
        { from: "cons", to: "redis", label: "SET order::2 {status: PAID}", tone: "ok", note: "Ghi đè cả trạng thái theo key, không cộng dồn." },
        { from: "cons", to: "redis", label: "SADD paid_orders 2 → 1", tone: "ok", note: "Thay `HINCRBY` bằng set: đếm bằng `SCARD`, thêm cùng phần tử hai lần vẫn là một." },
        {
          from: "kafka", to: "cons", label: "PAID lần 2, lsn 0/16B3748", tone: "warn",
          guess: { question: "Nhận diện bản trùng bằng gì?", options: ["Offset Kafka", "`source.lsn` của event", "Thời điểm nhận"], answer: 1 },
          note: "Offset đổi khi gửi lại. LSN thì giữ nguyên vì đọc lại đúng bản ghi WAL đó.",
        },
        { from: "cons", to: "redis", label: "SET order::2 {status: PAID}", tone: "ok", note: "Cùng giá trị, cache không đổi." },
        {
          from: "cons", to: "redis", label: "SADD paid_orders 2",
          guess: { question: "Lần này `SADD` trả về gì?", options: ["1", "0", "Lỗi vì phần tử đã có"], answer: 1 },
          note: "Phần tử đã có nên thêm 0, không lỗi. Bộ đếm vẫn là 1.",
        },
      ],
      end: "Chạy lại không đổi kết quả. Thao tác không tự idempotent (gửi email, trừ kho) thì lưu id đã xử lý như inbox, hoặc chỉ ghi khi `source.lsn` lớn hơn LSN đã lưu cho đơn đó.",
      endTone: "good",
    },
  ],
};
