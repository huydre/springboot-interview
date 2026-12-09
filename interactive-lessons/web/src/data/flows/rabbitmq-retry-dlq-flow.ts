import type { Flow } from "../../components/flow-sim";

/**
 * One submission through the judge queues. Names match the rabbitmq lesson's own setup: exchanges judge.ex,
 * judge.retry.ex and judge.dlx, queues judge.q, judge.retry.q (TTL 1000 ms, no consumer, dead-letters back to judge.ex)
 * and judge.dlq, routing keys judge / retry / dead, limit 3 attempts counted from x-death, commit DB then ack.
 * Submission ids are illustrative.
 */
export const RABBITMQ_RETRY_DLQ_FLOW: Flow = {
  nodes: [
    { id: "api", label: "submission-api", sub: "producer", icon: "spring", x: 130, y: 250 },
    { id: "ex", label: "judge.ex", sub: "exchange direct", icon: "rabbitmq", x: 380, y: 95 },
    { id: "q", label: "judge.q", sub: "queue chính", icon: "queue", x: 620, y: 250 },
    { id: "worker", label: "judge-worker", sub: "manual ack", icon: "worker", x: 870, y: 95 },
    { id: "retry", label: "judge.retry.q", sub: "TTL 1000 ms", icon: "queue", x: 380, y: 420 },
    { id: "dlq", label: "judge.dlq", sub: "chờ người xem", icon: "queue", x: 870, y: 420 },
  ],
  scenarios: [
    {
      id: "ok",
      name: "Chấm thành công",
      intro: "Thí sinh nộp bài `s-42`. Worker dùng manual ack và `prefetch=1`.",
      nodes: ["api", "ex", "q", "worker"],
      steps: [
        { from: "api", to: "ex", label: "publish key=judge, s-42", note: "Producer không ghi thẳng vào queue mà gửi vào exchange. Message persistent và chờ publisher confirm để biết broker đã nhận." },
        {
          from: "ex", to: "q", label: "route theo binding judge",
          guess: { question: "Exchange `judge.ex` làm gì với message?", options: ["Lưu lại chờ consumer", "Đưa vào queue có binding key bằng `judge`", "Gửi tới mọi queue"], answer: 1 },
          note: "Exchange direct chỉ định tuyến, không lưu. Queue là chỗ duy nhất giữ message.",
        },
        { from: "q", to: "worker", label: "deliver s-42", note: "Với `prefetch=1`, worker chỉ nhận bài mới sau khi ack bài cũ, nên ai rảnh thì được giao." },
        { from: "worker", to: "worker", label: "chấm, ghi DONE, commit", note: "Kết quả phải nằm trong DB trước khi ack. Worker chết lúc này thì message được giao lại, và worker idempotent thấy `DONE` thì chỉ ack." },
        {
          from: "worker", to: "q", label: "basicAck", tone: "ok",
          guess: { question: "Vì sao ack sau commit mà không ack ngay khi nhận?", options: ["Ack sớm thì worker chết là mất bài", "Ack sau thì chấm nhanh hơn", "RabbitMQ bắt buộc thứ tự này"], answer: 0 },
          note: "Nhận ack thì broker mới xoá message khỏi `judge.q`.",
        },
      ],
      end: "Thứ tự: **publish, route, deliver, commit DB, ack**. Bấm **Lỗi tạm: retry** để xem khi sandbox hỏng thì sao.",
    },
    {
      id: "retry",
      name: "Lỗi tạm: retry",
      intro: "Bài `s-43` gặp lỗi hạ tầng: sandbox hết bộ nhớ vì máy đang quá tải. Thử lại sau một lúc có thể được.",
      nodes: ["ex", "q", "worker", "retry"],
      steps: [
        { from: "q", to: "worker", label: "deliver s-43, lần 1", note: "Lần đầu, chưa có header `x-death`." },
        { from: "worker", to: "worker", label: "sandbox hết bộ nhớ", tone: "warn", note: "Lỗi hạ tầng, không phải verdict. Sai đáp án hay compile error thì ghi `DONE` rồi ack, không retry." },
        {
          from: "worker", to: "q", label: "basicNack requeue=false", tone: "warn",
          guess: { question: "Muốn thử lại **sau một khoảng chờ**, worker nack thế nào?", options: ["`requeue=true`, message về lại queue", "`requeue=false`, message đi theo dead-letter exchange", "Không ack, để message treo"], answer: 1 },
          note: "`requeue=false` làm message \"chết\". Vì `judge.q` có `x-dead-letter-exchange`, message không mất mà đi sang đường retry.",
        },
        { from: "q", to: "retry", label: "dead-letter qua judge.retry.ex", note: "RabbitMQ thêm header `x-death` ghi lại: chết ở `judge.q`, lý do `rejected`, count 1." },
        { from: "retry", to: "retry", label: "chờ TTL 1000 ms", note: "Queue này không có consumer. Khoảng chờ chính là thời gian message nằm đây tới khi hết TTL." },
        {
          from: "retry", to: "ex", label: "hết TTL: dead-letter về judge.ex",
          guess: { question: "Hết TTL, message đi đâu?", options: ["Bị xoá", "Theo dead-letter exchange của `judge.retry.q`, quay về `judge.ex` với key `judge`", "Vào thẳng `judge.dlq`"], answer: 1 },
          note: "`judge.retry.q` có DLX trỏ ngược `judge.ex` với routing key `judge`. Đây là cách tạo delay chỉ bằng TTL và dead-letter.",
        },
        { from: "ex", to: "q", label: "route theo binding judge", note: "Message về lại queue chính, sau các bài khác đang chờ." },
        { from: "q", to: "worker", label: "deliver s-43, lần 2", note: "`x-death` của `judge.q` có count 1, worker biết đây là lần thử thứ 2." },
        { from: "worker", to: "q", label: "chấm xong, commit, basicAck", tone: "ok", note: "Máy đã rảnh, lần 2 thành công." },
      ],
      end: "Có delay giữa các lần thử, và trong lúc `s-43` chờ ở retry queue, các bài khác vẫn được chấm bình thường.",
    },
    {
      id: "dlq",
      name: "Hết lượt: DLQ",
      intro: "Bài `s-44` lỗi lần nào cũng như nhau. Giới hạn là 3 lần. Nó đã đi hết vòng retry 2 lần.",
      nodes: ["q", "worker", "retry", "dlq"],
      steps: [
        { from: "q", to: "worker", label: "deliver s-44, lần 3", note: "`x-death` của `judge.q` (lý do `rejected`) có count 2." },
        { from: "worker", to: "worker", label: "lỗi lần 3", tone: "bad", note: "Đây là lần thử cuối theo giới hạn." },
        {
          from: "worker", to: "dlq", label: "publish judge.dlx, key dead",
          guess: { question: "Đủ 3 lần vẫn lỗi. Worker làm gì?", options: ["Nack `requeue=false` thêm lần nữa", "Publish vào DLQ rồi ack bản gốc", "Nack `requeue=true`"], answer: 1 },
          note: "Worker tự đếm và tự đẩy sang `judge.dlx`, exchange này route vào `judge.dlq`. RabbitMQ không tự đếm hộ với queue classic.",
        },
        { from: "worker", to: "q", label: "basicAck bản gốc", tone: "ok", note: "Bản trong DLQ đã có, ack để `judge.q` xoá bản gốc. Quên ack thì message còn treo ở trạng thái chưa ack." },
        { from: "dlq", to: "dlq", label: "1 message, cảnh báo vận hành", tone: "warn", note: "Không ai tự động đọc DLQ. Cần alert theo số message trong DLQ để người vận hành xem rồi gửi lại hoặc bỏ." },
      ],
      end: "Vòng retry có ba thứ: **delay** (TTL), **giới hạn** (đếm `x-death`), **chỗ cất** (DLQ). Bẫy thật: tên queue trong `x-death` là `LongString`, so bằng `equals` với `String` thì không bao giờ khớp và đếm mãi là 1.",
    },
    {
      id: "poison",
      name: "Poison: requeue=true",
      intro: "Bài `s-45` có dữ liệu hỏng, parse lần nào cũng lỗi. Worker xử lý lỗi bằng `basicNack(tag, false, true)`, tức `requeue=true`.",
      nodes: ["q", "worker"],
      pos: { q: [300, 250], worker: [700, 250] },
      steps: [
        { from: "q", to: "worker", label: "deliver s-45", note: "Lần đầu." },
        { from: "worker", to: "worker", label: "parse lỗi", tone: "bad", note: "Dữ liệu hỏng, thử lại bao nhiêu lần cũng vậy." },
        { from: "worker", to: "q", label: "basicNack requeue=true", tone: "warn", note: "Message quay lại queue **ngay**, không delay, không bộ đếm." },
        {
          from: "q", to: "worker", label: "deliver s-45, redelivered", tone: "bad",
          guess: { question: "Message vừa requeue. Chuyện gì xảy ra tiếp?", options: ["RabbitMQ chờ vài giây rồi mới giao", "Giao lại ngay, lỗi lại, lặp vô tận", "Sau 3 lần tự vào DLQ"], answer: 1 },
          note: "Cờ `redelivered=true`, nhưng message vẫn y như cũ. Queue classic không giới hạn số lần giao lại.",
        },
        { from: "worker", to: "q", label: "basicNack requeue=true", tone: "bad", note: "Vòng lặp nóng: ngốn CPU, log tràn, và các bài khác phải chờ." },
        { from: "q", to: "q", label: "s-46, s-47 chờ mãi", tone: "bad", note: "Message hỏng quay về đầu queue nên luôn được giao trước, các bài hợp lệ phía sau bị chặn." },
      ],
      end: "Cách chữa: `requeue=false` để vào retry có delay, đếm `x-death`, hết lượt thì DLQ (hai kịch bản trước); dữ liệu không parse được thì đẩy thẳng vào DLQ rồi ack. Spring AMQP với ack mặc định AUTO **reject kèm requeue** khi listener ném exception, nên cũng lặp y như trên: ném `AmqpRejectAndDontRequeueException` hoặc đặt `default-requeue-rejected=false`. Quorum queue từ RabbitMQ 4.0 có `delivery-limit` mặc định 20, queue classic thì không.",
      endTone: "bad",
    },
  ],
};
