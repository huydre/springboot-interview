import type { Flow } from "../../components/flow-sim";

/**
 * One consumer group walked message by message. Facts match the kafka lesson: topic orders, group billing,
 * key orderId picks the partition, one partition per consumer in a group, committed offset = next offset to read,
 * commit after processing is at-least-once, commit before is at-most-once, extra consumers sit idle.
 * Offsets, order ids and the 2-partition topic are illustrative.
 */
export const KAFKA_CONSUMER_GROUP_FLOW: Flow = {
  nodes: [
    { id: "producer", label: "order-service", sub: "producer", icon: "spring", x: 130, y: 250 },
    { id: "kafka", label: "Kafka", sub: "topic orders: p0, p1", icon: "kafka", x: 480, y: 250 },
    { id: "c1", label: "billing-1", sub: "group billing", icon: "spring", x: 840, y: 95 },
    { id: "c2", label: "billing-2", sub: "group billing", icon: "spring", x: 840, y: 400 },
    { id: "c3", label: "billing-3", sub: "group billing", icon: "spring", x: 860, y: 250 },
  ],
  scenarios: [
    {
      id: "normal",
      name: "Bình thường",
      intro: "Topic `orders` có 2 partition. Group `billing` có 2 consumer: `billing-1` giữ p0, `billing-2` giữ p1. Đơn 1001 vừa được tạo.",
      nodes: ["producer", "kafka", "c1", "c2"],
      steps: [
        { from: "producer", to: "kafka", label: "send key=1001 → p1", note: "Producer chọn partition bằng hash của key chia lấy dư cho số partition. Mọi event của đơn 1001 (`CREATED`, `PAID`) đều vào p1 nên giữ đúng thứ tự." },
        { from: "c2", to: "kafka", label: "poll p1 từ offset 42", note: "Consumer chủ động hỏi broker, broker không đẩy. Position 42 là chỗ lần poll này bắt đầu đọc." },
        {
          from: "kafka", to: "c2", label: "record 42: đơn 1001 CREATED",
          guess: { question: "Record nằm ở p1. Consumer nào trong group `billing` nhận nó?", options: ["Cả `billing-1` và `billing-2`", "`billing-2`, vì nó đang giữ p1", "Ai poll trước thì được"], answer: 1 },
          note: "Trong một group, mỗi partition chỉ thuộc đúng một consumer. `billing-1` không bao giờ thấy record của p1, trừ khi rebalance chia lại.",
        },
        { from: "c2", to: "c2", label: "xử lý: tạo hoá đơn 1001", note: "Listener chạy xong và ghi DB xong thì mới tính là xử lý xong." },
        {
          from: "c2", to: "kafka", label: "commit offset 43",
          guess: { question: "Vừa xử lý xong record 42. Consumer commit số nào?", options: ["42, offset vừa xử lý", "43, offset sẽ đọc tiếp theo", "1, số record đã xử lý"], answer: 1 },
          note: "Committed offset là vị trí đọc tiếp, nghĩa là \"mọi thứ trước 43 đã xong\". Nó được lưu trong topic nội bộ `__consumer_offsets`.",
        },
        { from: "kafka", to: "c2", label: "committed = 43", tone: "ok", note: "Từ giờ ai nhận p1 (kể cả sau restart) cũng đọc tiếp từ 43." },
      ],
      end: "Thứ tự an toàn: **poll, xử lý, rồi commit**. Bấm **Crash trước commit** để xem cái giá của thứ tự này.",
    },
    {
      id: "crash-before-commit",
      name: "Crash trước commit",
      intro: "`billing-2` đã tạo hoá đơn 1001 từ record 42 nhưng chết trước khi commit. Committed offset của p1 vẫn là 42.",
      nodes: ["kafka", "c1", "c2"],
      pos: { kafka: [180, 250], c1: [700, 95], c2: [700, 420] },
      steps: [
        { from: "c2", to: "kafka", label: "poll p1 từ offset 42", note: "Như kịch bản bình thường." },
        { from: "kafka", to: "c2", label: "record 42: đơn 1001 CREATED", note: "Position trong bộ nhớ của `billing-2` tiến lên 43, nhưng broker chưa biết." },
        { from: "c2", to: "c2", label: "tạo hoá đơn 1001: xong", tone: "ok", note: "Tác dụng phụ đã xảy ra: hoá đơn nằm trong DB." },
        { from: "c2", to: "c2", label: "pod bị kill, chưa commit", tone: "bad", note: "Committed offset của p1 trên broker vẫn là 42." },
        { from: "kafka", to: "c1", label: "rebalance: giao p0, p1", tone: "warn", note: "Hết `session.timeout.ms` (mặc định 45 giây) không thấy heartbeat, group coordinator coi `billing-2` đã chết và chia lại partition." },
        {
          from: "c1", to: "kafka", label: "poll p1 từ offset 42",
          guess: { question: "`billing-1` vừa nhận p1. Nó đọc p1 từ offset nào?", options: ["43, vì record 42 đã xử lý rồi", "42, committed offset của p1", "Từ cuối log theo `latest`"], answer: 1 },
          note: "Consumer mới nhận partition đọc từ committed offset. Position 43 chỉ nằm trong bộ nhớ của pod đã chết.",
        },
        { from: "kafka", to: "c1", label: "record 42 lần nữa", tone: "warn", note: "Đây là at-least-once: message không mất, nhưng được giao hai lần." },
        {
          from: "c1", to: "c1", label: "INSERT processed_event: trùng", tone: "ok",
          guess: { question: "Làm sao để đơn 1001 không bị tạo hai hoá đơn?", options: ["Commit trước khi xử lý", "Consumer idempotent: lưu id event đã xử lý, gặp lại thì bỏ qua", "Tăng `session.timeout.ms`"], answer: 1 },
          note: "Consumer idempotent ghi id event vào `processed_event` có khoá chính, cùng transaction với hoá đơn. Bản trùng bị khoá chặn nên chỉ commit offset rồi đi tiếp.",
        },
      ],
      end: "Xử lý trước, commit sau thì crash giữa hai bước là **giao lại**. Kafka không chống trùng hộ bạn: consumer phải idempotent (Phần 5).",
      endTone: "good",
    },
    {
      id: "commit-first",
      name: "Commit trước xử lý",
      intro: "Code đảo thứ tự: commit offset ngay khi nhận record, rồi mới xử lý. Cũng giống khi listener đẩy việc sang thread pool rồi trả về ngay.",
      nodes: ["kafka", "c1", "c2"],
      pos: { kafka: [180, 250], c1: [700, 95], c2: [700, 420] },
      steps: [
        { from: "c2", to: "kafka", label: "poll p1 từ offset 42", note: "Bắt đầu như mọi lần." },
        { from: "kafka", to: "c2", label: "record 42: đơn 1001 CREATED", note: "Record đã về tới consumer." },
        { from: "c2", to: "kafka", label: "commit offset 43", tone: "warn", note: "Broker ghi nhận \"mọi thứ trước 43 đã xong\", trong khi hoá đơn 1001 chưa được tạo." },
        { from: "c2", to: "c2", label: "pod bị kill khi đang xử lý", tone: "bad", note: "Hoá đơn chưa ghi vào DB." },
        { from: "kafka", to: "c1", label: "rebalance: giao p0, p1", tone: "warn", note: "Group chia lại partition cho consumer còn sống." },
        {
          from: "c1", to: "kafka", label: "poll p1 từ offset 43", tone: "bad",
          guess: { question: "`billing-1` đọc p1 từ đâu, và record 42 ra sao?", options: ["Từ 42, record 42 được xử lý lại", "Từ 43, record 42 không bao giờ được xử lý", "Kafka tự phát hiện và giao lại 42"], answer: 1 },
          note: "Kafka chỉ lưu một con số cho mỗi partition. Số đó đã là 43 nên record 42 bị bỏ qua mãi mãi, không có lỗi nào báo.",
        },
      ],
      end: "Đây là at-most-once: **đơn 1001 không bao giờ có hoá đơn**. Cách chữa là quay về thứ tự xử lý xong rồi mới commit, và để listener chỉ trả về khi việc thật đã xong.",
      endTone: "bad",
    },
    {
      id: "idle",
      name: "Thừa consumer",
      intro: "Topic vẫn 2 partition. Scale `billing` lên 3 pod, mong đọc nhanh hơn.",
      nodes: ["kafka", "c1", "c2", "c3"],
      pos: { kafka: [180, 250], c1: [560, 95], c2: [560, 420], c3: [860, 250] },
      steps: [
        { from: "c3", to: "kafka", label: "JoinGroup billing", note: "Pod mới vào group, kích hoạt rebalance." },
        { from: "kafka", to: "kafka", label: "rebalance: chia 2 partition", tone: "warn", note: "Trong lúc chia lại, group tạm ngừng đọc. Mỗi lần thêm hoặc bớt pod là một lần như vậy." },
        { from: "kafka", to: "c1", label: "assign [p0]", note: "Mỗi partition chỉ giao cho đúng một consumer trong group." },
        { from: "kafka", to: "c2", label: "assign [p1]", note: "Hai partition đã có chủ." },
        {
          from: "kafka", to: "c3", label: "assign []", tone: "warn",
          guess: { question: "Topic có 2 partition, group có 3 consumer. `billing-3` nhận gì?", options: ["Một nửa của p0", "Không partition nào", "Kafka tự tạo p2 cho nó"], answer: 1 },
          note: "Không có partition thì không có message. Số consumer có ích tối đa bằng số partition.",
        },
        { from: "c3", to: "kafka", label: "poll → rỗng", tone: "warn", note: "Pod vẫn chạy, vẫn tốn tài nguyên, nhưng không làm gì. Nó chỉ có việc khi một consumer khác chết." },
      ],
      end: "Muốn đọc song song hơn phải **tăng partition**, không phải thêm pod. Chọn số partition dư từ đầu, vì tăng sau làm đổi mapping key.",
    },
  ],
};
