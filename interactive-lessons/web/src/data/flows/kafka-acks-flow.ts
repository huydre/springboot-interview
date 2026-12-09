import type { Flow } from "../../components/flow-sim";

/**
 * One produce request under acks=all and acks=1. Facts match the kafka lesson: replication factor 3,
 * min.insync.replicas=2, leader and followers, ISR, new leader chosen from the ISR. Kafka defaults used in notes:
 * replica.lag.time.max.ms 30 s, delivery.timeout.ms 120 s. Offsets and broker numbers are illustrative.
 */
export const KAFKA_ACKS_FLOW: Flow = {
  nodes: [
    { id: "producer", label: "order-service", sub: "producer", icon: "spring", x: 130, y: 250 },
    { id: "b1", label: "Broker 1", sub: "leader p0", icon: "kafka", x: 480, y: 250 },
    { id: "b2", label: "Broker 2", sub: "follower", icon: "kafka", x: 840, y: 95 },
    { id: "b3", label: "Broker 3", sub: "follower", icon: "kafka", x: 840, y: 400 },
  ],
  scenarios: [
    {
      id: "normal",
      name: "acks=all bình thường",
      intro: "Topic `orders` có replication factor 3, `min.insync.replicas=2`. Partition p0 có leader ở broker 1, ISR = {1, 2, 3}. Producer dùng mặc định `acks=all`.",
      nodes: ["producer", "b1", "b2", "b3"],
      steps: [
        { from: "producer", to: "b1", label: "Produce p0, acks=all", note: "Producer chỉ nói chuyện với leader của partition. Follower không nhận ghi từ producer." },
        { from: "b1", to: "b1", label: "ghi offset 100 vào log", note: "Leader ghi vào log của nó trước. Lúc này mới có một bản." },
        { from: "b1", to: "b2", label: "chép record 100", note: "Follower liên tục gửi `Fetch` để kéo dữ liệu mới từ leader, giống một consumer đặc biệt. Mũi tên này là phần trả về của `Fetch`." },
        { from: "b1", to: "b3", label: "chép record 100", note: "Broker 3 cũng kéo về như vậy." },
        { from: "b2", to: "b1", label: "Fetch từ offset 101", note: "Xin offset 101 nghĩa là broker 2 đã có tới 100. Leader biết từng follower đã chép tới đâu nhờ chính các `Fetch` này." },
        {
          from: "b1", to: "producer", label: "ack offset 100", tone: "ok",
          guess: { question: "Với `acks=all`, leader gửi ack khi nào?", options: ["Ngay khi leader ghi xong", "Khi mọi replica trong ISR đã có offset 100", "Khi có consumer đọc được record"], answer: 1 },
          note: "Leader chờ mọi replica in-sync chép xong mới ack. Lúc đó offset 100 cũng nằm dưới high watermark, nghĩa là consumer mới được đọc nó. Consumer không bao giờ thấy record chưa đủ bản sao.",
        },
      ],
      end: "Ack về nghĩa là record đã nằm trên **cả ba broker**. Một broker chết, record vẫn còn.",
    },
    {
      id: "isr-shrink",
      name: "Một follower tụt khỏi ISR",
      intro: "Broker 3 bị treo vì một lần GC dài, không `Fetch` được nữa. Producer vẫn gửi với `acks=all`.",
      nodes: ["producer", "b1", "b2", "b3"],
      steps: [
        { from: "b3", to: "b3", label: "treo, ngừng Fetch", tone: "bad", note: "Broker 3 không chép gì thêm từ leader." },
        {
          from: "b1", to: "b1", label: "ISR = {1, 2}", tone: "warn",
          guess: { question: "Leader làm gì khi broker 3 không theo kịp?", options: ["Chờ broker 3 mãi, mọi lần ghi bị treo", "Sau `replica.lag.time.max.ms` thì loại broker 3 khỏi ISR", "Chuyển leader sang broker 3"], answer: 1 },
          note: "Follower không bắt kịp leader quá `replica.lag.time.max.ms` (mặc định 30 giây) thì bị loại khỏi ISR. Nhờ vậy `acks=all` không phải chờ một máy đang hỏng.",
        },
        { from: "producer", to: "b1", label: "Produce p0, acks=all", note: "Request ghi mới." },
        { from: "b1", to: "b2", label: "chép record 101", note: "Giờ \"mọi replica in-sync\" chỉ còn broker 1 và broker 2." },
        { from: "b2", to: "b1", label: "Fetch từ offset 102", note: "Broker 2 đã có 101." },
        {
          from: "b1", to: "producer", label: "ack offset 101", tone: "ok",
          guess: { question: "ISR còn 2, `min.insync.replicas=2`. Lần ghi này ra sao?", options: ["Thành công, vì ISR vẫn đủ 2", "Lỗi, vì replication factor là 3", "Chờ broker 3 quay lại"], answer: 0 },
          note: "Đủ 2 bản in-sync nên ghi được. Record 101 có 2 bản, một broker nữa chết vẫn chưa mất.",
        },
      ],
      end: "Mất một replica, hệ thống vẫn ghi bình thường. Khi broker 3 tỉnh lại và chép kịp leader, nó được đưa lại vào ISR.",
    },
    {
      id: "not-enough",
      name: "ISR dưới min.insync",
      intro: "Broker 2 và broker 3 cùng sập. ISR chỉ còn mỗi leader. Producer vẫn gửi với `acks=all`.",
      nodes: ["producer", "b1", "b2", "b3"],
      steps: [
        { from: "b2", to: "b2", label: "broker 2 sập", tone: "bad", note: "Mất một follower." },
        { from: "b3", to: "b3", label: "broker 3 sập", tone: "bad", note: "Mất nốt follower còn lại." },
        { from: "b1", to: "b1", label: "ISR = {1}", tone: "warn", note: "\"Mọi replica in-sync\" giờ chỉ là một máy. Nếu leader nhận ghi lúc này thì `acks=all` cũng chẳng hơn `acks=1`." },
        { from: "producer", to: "b1", label: "Produce p0, acks=all", note: "Request ghi mới." },
        {
          from: "b1", to: "producer", label: "NOT_ENOUGH_REPLICAS", tone: "bad",
          guess: { question: "ISR = 1, `min.insync.replicas=2`. Leader trả gì?", options: ["Ack bình thường, vì leader đã ghi", "Từ chối ghi: `NotEnoughReplicasException`", "Ghi rồi tự chép sau khi follower sống lại"], answer: 1 },
          note: "Broker từ chối ghi để không ack một record chỉ có một bản. Đây đúng là việc `min.insync.replicas=2` làm.",
        },
        { from: "producer", to: "producer", label: "retry tới delivery.timeout.ms", tone: "warn", note: "Lỗi này là lỗi tạm thời nên producer tự retry, tối đa `delivery.timeout.ms` (mặc định 120 giây). Hết hạn thì future của `send()` báo lỗi, code phải xử lý." },
        { from: "b2", to: "b1", label: "quay lại, Fetch bắt kịp", tone: "ok", note: "Broker 2 chép kịp leader, ISR = {1, 2}. Lần retry tiếp theo của producer thành công." },
      ],
      end: "Kafka chọn **an toàn hơn sẵn sàng**: thà từ chối ghi còn hơn ack một bản duy nhất. Consumer vẫn đọc được p0 trong lúc này, chỉ có ghi bị chặn.",
    },
    {
      id: "acks-1",
      name: "acks=1, leader chết",
      intro: "Một service tự đặt `acks=1` cho nhanh (idempotent producer mặc định cũng tự tắt theo). ISR = {1, 2, 3}, follower đã chép tới offset 101.",
      nodes: ["producer", "b1", "b2", "b3"],
      steps: [
        { from: "producer", to: "b1", label: "Produce p0, acks=1", note: "Producer chỉ chờ leader." },
        { from: "b1", to: "b1", label: "ghi offset 102 vào log", note: "Mới có một bản, trên broker 1." },
        {
          from: "b1", to: "producer", label: "ack offset 102", tone: "ok",
          guess: { question: "Với `acks=1`, leader ack khi nào?", options: ["Ngay khi chính nó ghi xong", "Khi ít nhất một follower đã chép", "Khi cả ISR đã chép"], answer: 0 },
          note: "Producer coi như gửi xong, code đi tiếp và báo khách đã đặt đơn thành công.",
        },
        { from: "b1", to: "b1", label: "broker 1 sập", tone: "bad", note: "Sập trước khi follower kịp `Fetch` offset 102." },
        {
          from: "b2", to: "b2", label: "lên leader, log tới 101", tone: "warn",
          guess: { question: "Broker 2 vẫn trong ISR nhưng chưa có 102. Kafka có chọn nó làm leader không?", options: ["Có: ISR tính theo độ trễ thời gian, không bảo đảm có từng record đã ack với `acks=1`", "Không, phải chờ broker 1 quay lại", "Không, Kafka chọn broker 3"], answer: 0 },
          note: "Leader mới được chọn trong ISR. Nó chưa bao giờ có offset 102, nên offset 102 kế tiếp sẽ là một record khác.",
        },
        { from: "b1", to: "b1", label: "quay lại, cắt bỏ offset 102", tone: "bad", note: "Broker 1 trở thành follower và cắt log cho khớp leader mới. Record đã được ack biến mất, không có lỗi nào báo cho producer." },
      ],
      end: "**Mất một message đã ack.** Cách chữa: `acks=all` cùng replication factor 3 và `min.insync.replicas=2`, như kịch bản đầu.",
      endTone: "bad",
    },
  ],
};
