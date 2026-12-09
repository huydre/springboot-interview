import type { Lesson } from "../types";

// Interview lesson: RabbitMQ and an online-judge style grading system under load.
// The ack, prefetch, retry via DLX and idempotency outputs quoted below were produced by running RabbitMQ 3.13.7 (docker image
// rabbitmq:3-management) with the Java amqp-client 5.21.0 on JDK 21. The outbox timeline SQL (claim, lease,
// conditional DONE) ran on PostgreSQL 16.15 (postgres:16-alpine) with psql, and the mandatory/basic.return output ran on
// the same RabbitMQ 3.13.7 image with the Python pika client. The relay and the full chain RabbitMQ + PostgreSQL together
// were not built. Contest-scale design (priority, rate limit, autoscaling,
// SSE) is described from general practice and was not load tested.
export const rabbitmq: Lesson = {
  slug: "rabbitmq",
  crumb: "RabbitMQ",
  videoDir: "/videos/rabbitmq",
  videoVersion: "0",
  scenes: [],
  title: "RabbitMQ và thiết kế hệ thống chấm bài khi nhiều người thi cùng lúc",
  subtitle:
    "Vì sao chấm bài cần queue, mô hình producer, exchange, queue, consumer, ack và prefetch, retry có delay với dead-letter, worker idempotent, thiết kế cả hệ thống contest và so với Kafka",
  openingQuiz: {
    question:
      "Cuối giờ thi có 5.000 người bấm Nộp bài trong vài phút, mỗi bài chấm mất vài giây. Cách nào hợp lý nhất để API nộp bài không sập?",
    options: [
      "Chấm ngay trong request nộp bài, tăng timeout lên thật lớn",
      "Lưu bài với trạng thái PENDING, đẩy một message vào queue, trả 202 ngay; worker lấy dần để chấm",
      "Tạo một thread mới cho mỗi bài nộp",
      "Bắt người dùng nộp lại sau vài phút",
    ],
    answer: 1,
    explain:
      "Việc chấm nặng và lệch pha với tốc độ nộp. Queue làm đệm: API chỉ ghi và trả 202, số worker quyết định tốc độ chấm. Chấm trong request thì giữ thread cả vài giây; thread không giới hạn thì sập CPU và RAM (Phần 1).",
  },
  roadmap: [
    "Chặng 1: vì sao chấm bài cần queue; mô hình RabbitMQ: producer, exchange, queue, binding, consumer.",
    "Chặng 2: ack, nack, requeue, prefetch cho công bằng, message bền vững và publisher confirms; lỗi, retry có delay bằng TTL và dead-letter, DLQ, worker idempotent.",
    "Chặng 3: thiết kế cả hệ thống contest (priority, sandbox, rate limit, SSE hay polling, scale theo độ dài queue) và so sánh với Kafka.",
  ],
  sections: [
    {
      id: "why-queue",
      title: "Phần 1: Vì sao chấm bài cần queue",
      intro: [
        "**Hàng đợi tách việc nhận bài khỏi việc chấm bài, để tải nộp dồn cục không làm cạn thread của API.**",
        "### Ví dụ: chấm đồng bộ làm nghẽn server",
        "```text\nPOST /submissions -> biên dịch -> chạy test -> trả kết quả\n```",
        "Mỗi bài giữ một thread web server vài giây. Với 5.000 bài cùng lúc, thread cạn, request chờ ở load balancer rồi timeout; API xem đề và bảng điểm cũng chết theo vì dùng chung server.",
        "Nộp bài nhanh và dồn vào cuối giờ, còn chấm bài chậm và tốn CPU. Queue làm bộ đệm giữa hai nhịp đó:",
        "- API kiểm tra hợp lệ, ghi `submission` trạng thái `PENDING`, gửi message chứa `submission_id`, rồi trả `202 Accepted` kèm id.",
        "- Worker lấy message, chấm, ghi kết quả và đổi trạng thái thành `DONE`.",
        "- Client hỏi trạng thái theo id để xem kết quả (cách client biết kết quả ở Phần 5).",
        "Lợi ích: API trả lời trong vài chục mili giây dù queue dài; số worker, không phải số người nộp, quyết định tốc độ chấm; bài vẫn nằm trong queue khi worker chết; thêm worker tăng tốc.",
        "Đánh đổi: kết quả đến muộn, cần vận hành thêm thành phần và xử lý message mất hoặc chấm hai lần.",
        "### Khe hở giữa database và broker",
        "Ghi DB rồi publish là hai việc riêng. API có thể commit bài 42 rồi bị kill trước khi gửi message, khiến bài nằm `PENDING` mãi mà broker không báo lỗi.",
        "Publish trước rồi ghi DB cũng hỏng: worker có thể nhận message khi DB chưa có bài, hoặc DB ghi lỗi khiến message trỏ tới bài không tồn tại.",
        "Cách làm: **transactional outbox**. Trong cùng transaction, API ghi bài nộp và dòng `outbox` ghi 'cần gửi message cho bài 42'. Commit giữ cả hai, rollback bỏ cả hai.",
        "Relay đọc outbox chưa gửi, publish lên RabbitMQ, chờ broker xác nhận rồi đánh dấu đã gửi. Relay chết giữa publish và đánh dấu thì gửi lại, nên message có thể trùng và worker cần idempotent (Phần 4). Đánh đổi: thêm bảng, relay và độ trễ nhỏ; loại khe hở làm mất việc.",
        "### Bốn ranh giới có thể chết",
        "| Ranh giới | Phục hồi |\n|---|---|\n| Commit DB | Relay gửi từ outbox |\n| Publish và broker confirm | Nếu chưa đánh dấu đã gửi, relay gửi lại và có thể tạo message trùng |\n| Worker ghi kết quả vào DB | Nếu chưa ack, broker giao lại; worker thấy `DONE` |\n| Worker ack | Nếu worker chết khi đang chấm, lease hết hạn rồi worker khác chấm lại (Phần 4) |",
        "Timeline đầy đủ nằm ở thẻ cuối bảng bên dưới.",
        "Message chỉ nên chứa `submission_id`, không chứa source code. Worker lấy code từ database hoặc object storage; queue không phải nơi lưu dữ liệu lâu dài và message nhỏ giúp broker nhanh.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em dùng queue để tách API nhận bài khỏi worker chấm bài, vì nộp nhanh nhưng chấm tốn CPU. API ghi `PENDING` và trả `202`, worker chấm rồi ghi `DONE`. Em dùng transactional outbox để tránh khe hở giữa ghi DB và publish, chấp nhận relay có thể gửi trùng nên worker phải idempotent.",
      ],
      predict: {
        question: "Hàng đợi có 3.000 bài chưa chấm. Người dùng bấm Nộp thêm một bài. API nên phản ứng thế nào?",
        options: [
          "Từ chối vì hàng đợi đang dài",
          "Vẫn nhận, ghi PENDING, đẩy vào queue và trả 202; bài sẽ được chấm khi tới lượt",
          "Chấm ngay bài đó trong request cho nhanh",
          "Chờ tới khi hàng đợi hết mới nhận",
        ],
        answer: 1,
        explain:
          "Queue sinh ra để nhận tải dồn cục. API vẫn rẻ và nhanh. Từ chối chỉ đặt ra khi có chính sách giới hạn (ví dụ rate limit theo người dùng, Phần 5), không phải vì queue dài.",
      },
      board: {
        title: "Chấm đồng bộ và chấm qua queue",
        highlight: "queue",
        chips: ["202 Accepted", "PENDING", "worker", "đệm tải"],
        cards: [
          {
            title: "Nộp bài qua queue",
            diagram: {
              kind: "flow",
              steps: ["Client: POST /submissions", "API: ghi submission PENDING", "Publish submission_id vào queue", "Trả 202 + id ngay"],
              ok: ["Worker lấy từ queue", "Chấm, ghi kết quả, trạng thái DONE"],
              bad: ["Worker chết giữa chừng", "Message chưa ack nên trả về queue, worker khác chấm lại"],
            },
            notes: [
              "API không phụ thuộc thời gian chấm. Hàng đợi dài chỉ làm kết quả chậm hơn, không làm API chậm.",
              "Muốn nhanh hơn thì thêm worker, không phải thêm máy web.",
            ],
            takeaway: "Queue tách tốc độ nhận bài khỏi tốc độ chấm bài",
          },
          {
            title: "Timeline: bốn ranh giới của một bài nộp",
            diagram: {
              kind: "flow",
              steps: [
                "(1) API: một transaction ghi submission PENDING và dòng outbox, COMMIT",
                "(2) Relay: publish message, broker confirm, rồi đánh dấu outbox đã gửi",
                "(3) Worker: giành quyền chấm, chấm, ghi DONE vào DB",
                "(4) Worker: ack message",
              ],
              ok: ["Cả bốn bước xong", "Bài DONE, message biến khỏi queue"],
              bad: ["Chết giữa hai ranh giới", "Mỗi chỗ có một cách phục hồi (xem timeline)"],
            },
            notes: [
              "Thiết kế này không có bước nào 'một lần duy nhất': relay có thể gửi trùng, broker có thể giao trùng, nên chỗ chống trùng là câu UPDATE có điều kiện của worker.",
              "Phần PostgreSQL của timeline (claim, lease, ghi DONE có điều kiện) đã chạy trên PostgreSQL 16.15, kết quả ở Phần 4. Cả luồng outbox, relay và worker nối với nhau chưa dựng và chưa chạy trong bài.",
            ],
            code: `t0  API     BEGIN; INSERT submission(42,'PENDING'); INSERT outbox(42,'chưa gửi'); COMMIT
t1  API     bị kill. Không sao: bài 42 và dòng outbox đã nằm trong DB
t2  Relay   đọc outbox 42, publish (mandatory) tới judge.ex, broker confirm
t3  Relay   chết trước khi đánh dấu 'đã gửi'. Lần sau relay gửi 42 lần nữa: tin trùng
t4  Worker A nhận 42, UPDATE giành quyền (JUDGING, lease 2 phút), bắt đầu chấm
t5  Worker A bị kill khi đang chấm. Kết nối đứt nên message 42 chưa ack được trả về queue
t6  Worker B nhận lại 42, lease của A còn hạn nên claim thất bại: nack, thử lại sau
t7  Lease của A hết hạn. B nhận lại 42, claim thành công, chấm, ghi DONE
t8  B chết trước khi ack: broker giao lại, worker C thấy DONE, chỉ ack`,
            takeaway: "Hỏi ở mỗi ranh giới: chết ngay đây thì ai làm tiếp, và có chạy trùng được không",
          },
        ],
        conclusion: "**Kết luận:** đừng làm việc nặng trong request. Ghi lại cùng outbox, xếp hàng, trả 202, để worker làm sau.",
      },
      takeaway: {
        lines: [
          "Chấm đồng bộ giữ thread cả vài giây nên sập khi tải dồn; queue làm đệm giữa nộp nhanh và chấm chậm.",
          "Luồng: ghi PENDING cùng dòng outbox trong một transaction, relay publish submission_id, trả 202; worker chấm rồi ghi DONE. Cái giá là kết quả đến sau và phải xử lý lỗi message.",
          "Ghi DB rồi publish là hai việc riêng, giữa hai việc có khe mất bài; outbox vá khe đó và đổi lại có thể gửi trùng.",
        ],
      },
      quiz: {
        question: "Vì sao message trong queue chỉ nên chứa submission_id mà không chứa cả source code?",
        options: [
          "Vì RabbitMQ không gửi được chuỗi dài",
          "Vì queue không phải nơi lưu dữ liệu lâu dài; message nhỏ thì broker nhanh, code lấy từ database khi chấm",
          "Vì source code phải được mã hoá",
          "Vì worker không đọc được database",
        ],
        answer: 1,
        explain:
          "Dữ liệu thật nằm ở database hoặc object storage. Message nhỏ giúp broker nhanh, và khi chấm lại ta luôn lấy bản code đúng theo id thay vì bản sao trong message.",
      },
    },
    {
      id: "rabbitmq-model",
      title: "Phần 2: Mô hình RabbitMQ: producer, exchange, queue, consumer",
      intro: [
        "**RabbitMQ định tuyến message từ producer tới queue qua exchange, rồi consumer lấy message để xử lý.**",
        "Các thành phần:",
        "- **Producer** (bên gửi message): API nộp bài.",
        "- **Exchange** (bộ định tuyến): nhận message và quyết định queue đích theo quy tắc; không lưu message.",
        "- **Binding** (liên kết): nối exchange với queue, kèm routing key hoặc pattern.",
        "- **Queue** (hàng đợi): nơi message chờ; đây là thành phần duy nhất giữ message.",
        "- **Consumer** (bên nhận message): worker chấm bài.",
        "### Ba loại exchange thường gặp",
        "| Loại | Quy tắc định tuyến | Ví dụ |\n|---|---|---|\n| `direct` | Binding key phải bằng routing key | `judge` tới queue chấm bài |\n| `topic` | Pattern dùng `*` cho đúng một từ, `#` cho nhiều từ | `submission.java.contest42` khớp `submission.java.*` và `submission.#` |\n| `fanout` | Bỏ qua routing key, gửi tới mọi queue đã bind | Queue cập nhật bảng điểm và queue gửi email cùng nhận tin chấm xong |",
        "**Default exchange** là exchange rỗng. Publish với routing key bằng tên queue sẽ gửi message thẳng vào queue; đây là cách đơn giản nhất và dùng trong các thí nghiệm sau.",
        "### Nhiều worker cùng một queue",
        "Nhiều consumer nghe một queue thì mỗi message chỉ tới một consumer. Đây là **competing consumers**: worker tranh việc, thêm worker tăng sức chấm.",
        "Khác với fanout: fanout gửi một bản sao tới mỗi queue đã bind.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Producer gửi message vào exchange, exchange định tuyến theo binding tới queue, consumer nhận từ queue. Direct khớp routing key, topic dùng pattern, fanout gửi tới mọi queue đã bind. Nhiều consumer cùng queue chia việc, còn fanout gửi bản sao cho nhiều queue.",
      ],
      board: {
        title: "Đường đi của một message trong RabbitMQ",
        highlight: "exchange",
        chips: ["producer", "exchange", "binding", "queue", "competing consumers"],
        cards: [
          {
            title: "Producer tới consumer",
            diagram: {
              kind: "hub",
              inputs: [
                { label: "API nộp bài (producer)" },
                { label: "Routing key: judge" },
                { label: "Binding: judge.ex tới judge.q", mark: "calc" },
              ],
              center: "Exchange",
              rulesTitle: "Quy tắc cần nhớ",
              rules: [
                "Producer chỉ biết exchange, không biết queue",
                "Exchange không lưu message, queue mới lưu",
                "Nhiều worker trên một queue: mỗi message chỉ tới một worker",
                "Muốn nhiều bên cùng nhận bản sao: mỗi bên một queue, bind vào fanout hoặc topic",
              ],
            },
            notes: ["Tách producer khỏi queue giúp đổi cách định tuyến (thêm queue cho contest mới) mà không sửa code gửi."],
            takeaway: "Exchange định tuyến, queue lưu, consumer cạnh tranh trên cùng một queue",
          },
        ],
        conclusion: "**Kết luận:** exchange định tuyến, queue lưu giữ, và competing consumers là cách scale việc chấm.",
      },
      cheat: [
        { name: "direct", one: "Routing key khớp đúng binding key", say: "Direct exchange chuyển message tới queue có binding key trùng đúng routing key, hợp việc định tuyến cố định như gửi bài vào queue chấm." },
        { name: "topic", one: "Binding là pattern, * một từ, # nhiều từ", say: "Topic exchange cho phép bind theo pattern như submission.java.* nên em có thể tách queue theo ngôn ngữ hoặc theo contest mà không đổi code gửi." },
        { name: "fanout", one: "Gửi cho mọi queue đã bind, bỏ qua routing key", say: "Fanout phát một bản sao tới mọi queue đã bind, hợp thông báo sự kiện chấm xong cho nhiều bên cùng nghe." },
        { name: "Competing consumers", one: "Nhiều worker một queue, mỗi message một worker", say: "Nhiều consumer cùng nghe một queue thì mỗi message chỉ tới một consumer, nên thêm worker là tăng tốc chấm." },
      ],
      takeaway: {
        lines: [
          "Producer gửi vào exchange, exchange theo binding đẩy vào queue, consumer lấy từ queue.",
          "Một queue nhiều consumer là chia việc; nhiều queue bind vào fanout là chia bản sao.",
        ],
      },
      quiz: {
        question: "Ba worker cùng nghe queue judge.q. Có 9 bài được publish vào. Mỗi bài được xử lý thế nào (không có lỗi)?",
        options: [
          "Mỗi bài được cả ba worker nhận, chấm ba lần",
          "Mỗi bài chỉ tới một worker; ba worker chia nhau chín bài",
          "Chỉ worker đầu tiên nhận hết",
          "Bài nào cũng bị từ chối vì quá nhiều consumer",
        ],
        answer: 1,
        explain:
          "Đó là competing consumers. Muốn mỗi bên nhận một bản sao thì phải tách thành các queue riêng bind vào fanout hoặc topic.",
      },
    },
    {
      id: "delivery-reliability",
      title: "Phần 3: Ack, prefetch và message không được mất",
      intro: [
        "**Ack cho broker biết consumer xử lý xong message; manual ack giúp giao lại việc chưa hoàn tất khi worker chết.**",
        "### Auto ack và manual ack",
        "| Chế độ | Khi nào broker coi message xong? | Nếu consumer chết sau đó |\n|---|---|---|\n| Auto ack | Ngay khi giao message cho consumer | Message mất |\n| Manual ack | Consumer gọi `basicAck` sau khi chấm xong và ghi kết quả | Nếu chưa ack và kết nối đứt, broker đưa message về queue và giao cho consumer khác với `redelivered=true` |",
        "`basicNack` hoặc `basicReject` báo xử lý lỗi. `requeue=true` đưa message về đầu queue ngay; `requeue=false` bỏ message hoặc gửi tới dead-letter exchange nếu queue có cấu hình (Phần 4). Requeue ngay có thể lặp vô tận với message lỗi.",
        "Manual ack cho **at-least-once**: worker có thể chấm xong rồi chết trước ack, nên message được giao nhiều lần. Worker cần idempotent (Phần 4).",
        "### Prefetch chia việc theo worker rảnh",
        "**Prefetch (QoS)** là số message chưa ack tối đa broker được phép giao cho consumer.",
        "Nếu không đặt prefetch, broker đẩy hết message theo vòng tròn dù consumer có bận hay rảnh. Bài chấm nhẹ mất 100 ms, bài nặng vài giây; vòng tròn có thể dồn bài nặng vào một worker trong khi worker kia rảnh.",
        "Đặt `prefetch=1` thì worker chỉ nhận bài mới sau khi ack bài cũ. Việc tiếp theo tới worker đang rảnh.",
        "### Giữ message qua lần broker khởi động lại",
        "Cần đủ ba điều kiện: queue **durable**, message **persistent** (`deliveryMode=2`), và producer bật **publisher confirms** để biết broker đã nhận. Thiếu một điều kiện thì message vẫn có thể mất; publish chưa có confirm thì chưa biết broker đã nhận hay chưa.",
        "Confirm không chứng minh message đã tới đúng queue. Nếu API publish vào exchange `judge.ex` với routing key `judge` nhưng quên bind queue hoặc gõ sai `jugde`, exchange không tìm thấy queue và bỏ message. Broker vẫn confirm vì đã xử lý xong, kể cả xử lý bằng cách bỏ message.",
        "Dùng `mandatory=true` để broker trả message không định tuyến được về producer qua `basic.return`, mã `NO_ROUTE`, trước khi confirm tới. Producer phải lắng nghe return, nếu không vẫn không biết message bị trả.",
        "### Năm trạng thái, năm xác nhận",
        "| Trạng thái | Ai xác nhận | Ý nghĩa |\n|---|---|---|\n| Đã nhận | Broker confirm | Broker nhận message, chưa biết queue đích |\n| Đã định tuyến | Broker không trả qua `mandatory` | Có ít nhất một queue nhận message |\n| Đã xử lý | Worker | Chấm xong, kết quả mới nằm trong bộ nhớ, chưa bền |\n| Đã commit | Database | Kết quả đã ghi DB và commit; từ đây an toàn |\n| Đã ack | Broker | Worker báo broker xoá message; ack trước commit có thể làm mất bài nếu worker chết |",
        "Quy tắc: **commit DB trước, ack sau**. Chết giữa hai bước thì broker giao lại; worker idempotent thấy `DONE` rồi chỉ ack. Worker chết khi đang chấm, trước commit, được xử lý ở Phần 4.",
        "### Spring AMQP mặc định",
        "Listener prefetch mặc định là 250; ack mặc định là AUTO. Listener trả về bình thường thì ack, ném exception thì reject kèm requeue. Đây là thông tin theo tài liệu, bài không chạy Spring. Hai mặc định này khiến message lỗi có thể bị giao lại liên tục và bài nặng dồn vào một worker.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em dùng manual ack và chỉ ack sau khi worker ghi kết quả. Nếu worker chết trước ack, broker giao lại, nên worker cần idempotent. Durable queue, persistent message và publisher confirms giúp message sống qua lần broker khởi động lại; `mandatory` bắt trường hợp không định tuyến được. Prefetch nhỏ chia việc theo worker rảnh.",
      ],
      predict: {
        question:
          "Hai worker, 10 bài nộp xen kẽ: bài lẻ nặng (1000 ms), bài chẵn nhẹ (100 ms). Nếu không đặt prefetch (broker đẩy hết ngay, chia vòng tròn), điều gì xảy ra?",
        options: [
          "Hai worker chia đều tải, xong sau khoảng 2,75 giây",
          "Một worker nhận toàn bài nặng, một worker nhận toàn bài nhẹ rồi ngồi chờ; tổng thời gian khoảng 5 giây",
          "Broker tự đoán độ nặng và chia lại",
          "Worker nhẹ lấy bớt việc của worker nặng",
        ],
        answer: 1,
        explain:
          "Chia vòng tròn theo thứ tự đến, không theo độ nặng: worker A trúng toàn bài lẻ. Đã chạy: 5039 ms. Với prefetch=1 xong sau 3322 ms (số liệu dưới).",
      },
      board: {
        title: "Ack, prefetch và độ bền của message",
        highlight: "ack",
        chips: ["manual ack", "redelivered", "prefetch=1", "durable", "persistent", "confirms"],
        cards: [
          {
            title: "Worker chết giữa chừng: auto ack và manual ack",
            diagram: {
              kind: "flow",
              steps: ["Publish 3 bài vào queue", "Worker 1 nhận cả ba", "Worker 1 chết (đứt kết nối)", "Worker 2 vào nhận bài"],
              ok: ["Manual ack, chưa ack", "Cả 3 bài trở lại queue, redelivered=true"],
              bad: ["Auto ack", "Không còn bài nào: 3 bài mất"],
            },
            notes: [
              "Đã chạy với RabbitMQ 3.13.7 và amqp-client 5.21.0 (queue không durable, chỉ để quan sát redelivery).",
              "Dòng 'worker1 chet' là ngắt kết nối bằng abort() mà không ack, mô phỏng worker bị kill.",
            ],
            code: `autoAck=true:
worker1 nhan sub-1, sub-2, sub-3
autoAck=true: worker1 chet (dong ket noi)
autoAck=true: worker2 nhan lai 0 message

autoAck=false:
worker1 nhan sub-1, sub-2, sub-3 (chua ack)
autoAck=false: worker1 chet (dong ket noi)
worker2 nhan sub-1 redelivered=true
worker2 nhan sub-2 redelivered=true
worker2 nhan sub-3 redelivered=true
autoAck=false: worker2 nhan lai 3 message`,
            takeaway: "Chỉ ack sau khi đã ghi kết quả; chưa ack thì message không mất",
          },
          {
            title: "Prefetch và công bằng giữa bài nặng, bài nhẹ",
            diagram: {
              kind: "pipe",
              from: "10 bài: lẻ nặng 1000 ms, chẵn nhẹ 100 ms",
              via: "prefetch=1: worker rảnh mới được giao bài tiếp",
              to: "Cả hai worker luôn bận, xong sớm hơn",
              skipped: ["Worker A giữ hết bài nặng", "Worker B ngồi rảnh sau 0,5 giây"],
              skippedLabel: "Tránh được khi đặt prefetch nhỏ",
            },
            notes: [
              "Đã chạy: 2 worker, 10 bài, lẻ ngủ 1000 ms, chẵn ngủ 100 ms; thời gian đo từ lúc publish tới khi bài cuối được ack.",
              "Lý thuyết tốt nhất khoảng 2,75 giây (5.500 ms việc chia hai). Đo được 3,3 giây vì bài nặng nằm lệch nhau.",
            ],
            code: `prefetch=khong gioi han tong 5039 ms
  worker A (5 job): [j1(cham), j3(cham), j5(cham), j7(cham), j9(cham)]
  worker B (5 job): [j2(nhanh), j4(nhanh), j6(nhanh), j8(nhanh), j10(nhanh)]

prefetch=1 tong 3322 ms
  worker A (5 job): [j1(cham), j4(nhanh), j6(nhanh), j7(cham), j9(cham)]
  worker B (5 job): [j2(nhanh), j3(cham), j5(cham), j8(nhanh), j10(nhanh)]`,
            takeaway: "Việc nặng nhẹ khác nhau thì đặt prefetch nhỏ để chia theo ai rảnh",
          },
          {
            title: "Durable, persistent và publisher confirms",
            diagram: {
              kind: "flow",
              steps: ["Declare queue durable=true", "Publish deliveryMode=2 (persistent)", "confirmSelect rồi waitForConfirms", "Broker ghi đĩa rồi confirm"],
              ok: ["Có confirm", "Producer biết message đã vào broker"],
              bad: ["Không có confirm hoặc nack", "Producer phải publish lại, nên message có thể trùng"],
            },
            notes: [
              "Đã chạy: publish 5 message persistent vào queue durable, broker confirm sau 11 ms; sau docker restart broker, queue durable.q vẫn còn 5 message.",
              "Queue không durable thì biến mất sau khi broker khởi động lại (quan sát được với các queue thí nghiệm ở trên). Persistent không có tác dụng nếu queue không durable.",
              "Với hệ thống cần an toàn khi mất node, queue loại quorum (bản 3.8 trở lên) nhân bản qua nhiều node. Phần này nói theo tài liệu, bài không dựng cụm.",
            ],
            code: `5 message persistent, broker da confirm sau 11 ms
(sau docker restart)
durable.q  durable=true  messages=5`,
            takeaway: "Mất message cần đủ ba thứ: durable, persistent, confirm",
          },
          {
            title: "Confirm không chứng minh đã định tuyến: mandatory và basic.return",
            diagram: {
              kind: "flow",
              steps: [
                "Exchange judge.ex chưa có queue nào bind",
                "Publish persistent, routing key judge",
                "Broker confirm (ack) như bình thường",
                "Không queue nào nhận: message bị bỏ",
              ],
              ok: ["mandatory=true", "Broker trả lại NO_ROUTE, producer biết"],
              bad: ["Không mandatory", "Có confirm mà message biến mất, không lỗi"],
            },
            notes: [
              "Đã chạy với RabbitMQ 3.13.7 (docker image rabbitmq:3.13-management) và thư viện Python pika, một lần chạy duy nhất, không đo thời gian.",
              "Chỉ thí nghiệm này dùng pika; các thí nghiệm ack và retry ở trên dùng Java amqp-client. Hành vi mandatory và return thuộc giao thức AMQP nên giống nhau giữa hai thư viện.",
              "Dòng 3 kiểm tra rằng sau khi bind queue, đúng một message (lần publish thứ ba) nằm trong judge.q: hai lần publish trước đã bị bỏ.",
            ],
            code: `1 mandatory=False, chua bind queue: broker confirm, message khong vao dau ca
2 mandatory=True, chua bind queue: UnroutableError, reply_text=NO_ROUTE
3 sau khi bind judge.q: confirm va dinh tuyen, judge.q messages = 1`,
            takeaway: "Confirm = broker đã nhận. Muốn biết đã vào queue thì cần mandatory và nghe return",
          },
        ],
        conclusion:
          "**Kết luận:** manual ack sau khi ghi kết quả để không mất bài; prefetch nhỏ để chia việc công bằng; durable, persistent và confirms để sống sót khi broker khởi động lại.",
      },
      trap: {
        title: "Ack sớm, ack muộn",
        text:
          "Ack **trước** khi chấm xong thì worker chết sẽ làm mất bài (như auto ack). Ack **sau** khi ghi kết quả là đúng, nhưng worker có thể chết ngay sau khi ghi mà trước khi ack, nên bài bị giao lại và chấm lần hai. Vì vậy ack muộn luôn đi kèm worker idempotent.",
      },
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Chưa ack mà worker chết, broker trả message về queue; đó là at-least-once, nên có thể trùng.",
          "Không đặt prefetch thì broker đẩy theo vòng tròn, bài nặng có thể dồn một chỗ; prefetch=1 chia theo ai rảnh.",
        ],
      },
      quiz: {
        question: "Muốn một bài đã nộp không mất ngay cả khi broker khởi động lại, producer cần tối thiểu gì (giả sử đã kiểm tra exchange và binding đúng)?",
        options: [
          "Chỉ cần đặt message persistent",
          "Queue durable, message persistent, và producer dùng publisher confirms để biết broker đã nhận (thêm mandatory nếu muốn biết message có vào queue)",
          "Chỉ cần auto ack",
          "Chỉ cần prefetch=1",
        ],
        answer: 1,
        explain:
          "Persistent mà queue không durable thì queue biến mất khi restart. Không có confirm thì producer không biết message đã tới broker hay chưa. Confirm vẫn có thể tới khi message bị bỏ vì không có binding (đã chạy ở thẻ cuối bảng), nên muốn bắt lỗi đó cần mandatory. Prefetch và ack lo chuyện khác (phân phối và worker chết).",
      },
    },
    {
      id: "retry-idempotent",
      title: "Phần 4: Lỗi, retry có delay và worker idempotent",
      intro: [
        "**Retry dành cho lỗi hạ tầng tạm thời; kết quả chấm hợp lệ, kể cả sai, phải lưu `DONE` rồi ack.**",
        "| Tình huống | Xử lý |\n|---|---|\n| Kết quả hợp lệ nhưng sai: lỗi biên dịch, sai đáp án, quá thời gian | Ghi `DONE` với verdict tương ứng rồi ack; không retry |\n| Lỗi hạ tầng: sandbox hết bộ nhớ, mất kết nối database, worker bị kill | Retry có ích nếu lỗi tạm thời |",
        "### Retry poison message có delay và giới hạn",
        "**Poison message** là message luôn lỗi khi xử lý, chẳng hạn dữ liệu hỏng hoặc bug. `nack` với `requeue=true` đưa nó về queue ngay; worker lấy lại, lỗi lại, ngốn CPU vô tận và chặn bài khác.",
        "Cần delay giữa các lần thử, giới hạn số lần và nơi cất message hết lượt. Cách quen thuộc dùng **dead-letter exchange (DLX)** và **TTL**:",
        "- Queue chính `judge.q` trỏ `x-dead-letter-exchange` tới exchange retry. Worker `nack` với `requeue=false` thì message chết và đi vào exchange đó.",
        "- Retry queue `judge.retry.q` không có consumer, đặt `x-message-ttl` (ví dụ 1000 ms) và dead-letter exchange trỏ ngược tới exchange chính. Hết TTL, message quay về `judge.q`; thời gian chờ tạo delay.",
        "- RabbitMQ cộng header `x-death` mỗi lần message chết, gồm số lần, queue và lý do. Worker đọc số lần; hết giới hạn thì publish message vào **DLQ** (dead-letter queue) rồi ack bản gốc để người vận hành xem xét.",
        "Với từng mức delay, như 5 giây và 30 giây, dùng retry queue riêng. TTL từng message có thể bị message đứng trước chặn vì chỉ message đầu queue được kiểm tra hết hạn.",
        "Trong `x-death`, tên queue có kiểu `LongString`, không phải Java `String`. So sánh trực tiếp bằng `equals` với `String` không khớp, khiến số lần thử luôn là 1 và poison message lặp mãi; chuyển giá trị sang chuỗi trước khi so sánh.",
        "### Worker idempotent theo submission_id",
        "At-least-once cho phép cùng `submission_id` tới worker hai lần: relay có thể gửi lại sau khi chết giữa publish và đánh dấu; worker cũng có thể chết sau khi chấm nhưng trước ack.",
        "Dùng máy trạng thái `PENDING` đến `JUDGING` đến `DONE`. Trước khi chấm, worker giành quyền bằng cập nhật có điều kiện; chỉ chấm khi đúng một dòng đổi trạng thái:",
        "```sql\nUPDATE submission SET status='JUDGING' WHERE id=? AND status='PENDING';\n```", 
        "Chỉ ack bản giao lại thấy trạng thái `DONE`. `JUDGING` chỉ nói có worker bắt đầu, chưa phải kết quả: nếu worker A giành bài 42 rồi bị kill, worker B thấy `JUDGING` mà ack bỏ thì bài mất và DB mắc ở `JUDGING`.",
        "### Lease cho trạng thái JUDGING",
        "Khi giành quyền, worker ghi `worker` và `lease_until = now() + 2 phút`. Có thể giành nếu bài `PENDING`, hoặc `JUDGING` nhưng lease đã hết.",
        "Khi ghi kết quả, cập nhật có điều kiện để worker cũ không ghi đè sau khi tỉnh lại từ GC hoặc lỗi mạng:",
        "```sql\nUPDATE ... SET status='DONE' WHERE id=? AND status='JUDGING' AND worker=?;\n```",
        "| Trạng thái khi nhận lại | Hành động |\n|---|---|\n| `DONE` | Ack và bỏ qua vì kết quả đã commit |\n| `PENDING` hoặc `JUDGING` đã hết lease | Giành quyền, chấm, ghi `DONE`, rồi ack |\n| `JUDGING` còn lease | Không ack; `nack requeue=false` vào retry queue để quay lại sau delay. Worker kia có thể đang chấm hoặc đã chết nhưng lease chưa hết |",
        "Kịch bản: A chết khi chấm bài 42; B nhận lại lúc lease còn hạn, nack vào retry; sau khi lease hết, B nhận lại, giành quyền, ghi `DONE`, ack.",
        "Đoạn SQL của kịch bản chạy trên PostgreSQL 16.15 (thẻ cuối bảng bên dưới). Nack vào retry queue đã chạy ở thẻ retry; cả chuỗi kết hợp chưa chạy cùng nhau.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Kết quả chấm hợp lệ thì ghi `DONE` và ack, không retry. Lỗi hạ tầng dùng DLX và TTL để retry có delay, đếm `x-death` và chuyển poison message hết lượt vào DLQ. Worker giành quyền có điều kiện theo `submission_id`, dùng lease cho trạng thái `JUDGING`, rồi commit kết quả trước khi ack.",
      ],
      predict: {
        question: "Một message có dữ liệu hỏng, worker nào nhận cũng ném exception. Worker nack với requeue=true. Điều gì xảy ra?",
        options: [
          "Message tự vào DLQ sau vài lần",
          "Message quay về queue ngay, bị lấy lại ngay, lặp vô tận ngốn CPU và chặn bài khác",
          "RabbitMQ xoá message",
          "Producer nhận thông báo lỗi",
        ],
        answer: 1,
        explain:
          "RabbitMQ không tự đếm số lần retry của requeue. Muốn có delay và giới hạn phải dùng nack requeue=false cùng DLX, TTL và tự đếm bằng x-death, rồi chuyển vào DLQ.",
      },
      board: {
        title: "Retry có delay, DLQ và idempotent",
        highlight: "DLQ",
        chips: ["nack requeue=false", "DLX", "TTL", "x-death", "DLQ", "idempotent"],
        cards: [
          {
            title: "Vòng retry bằng TTL và dead-letter",
            diagram: {
              kind: "flow",
              steps: [
                "judge.q (DLX trỏ tới judge.retry.ex)",
                "Worker lỗi: nack requeue=false",
                "judge.retry.q (TTL 1000 ms, không consumer)",
                "Hết TTL: dead-letter ngược về judge.ex",
              ],
              ok: ["Thử lại thành công", "Ack, ghi DONE"],
              bad: ["Đủ 3 lần vẫn lỗi", "Publish vào judge.dlq rồi ack bản gốc"],
            },
            notes: [
              "Đã chạy: ba message ok-1, bad-1, ok-2; bad-1 luôn lỗi. Giới hạn 3 lần, TTL 1000 ms.",
              "Các message ok không bị chặn bởi bad-1. Cuối cùng DLQ có đúng 1 message, judge.q và judge.retry.q đều rỗng.",
            ],
            code: `[  110 ms] cham ok-1 lan 1
[  116 ms] ok-1 OK
[  118 ms] cham bad-1 lan 1
[  118 ms] bad-1 loi, nack requeue=false -> retry queue (TTL 1000 ms)
[  119 ms] cham ok-2 lan 1
[  119 ms] ok-2 OK
[ 1137 ms] cham bad-1 lan 2
[ 1137 ms] bad-1 loi, nack requeue=false -> retry queue (TTL 1000 ms)
[ 2145 ms] cham bad-1 lan 3
[ 2145 ms] bad-1 het 3 lan, day vao DLQ
[ 4623 ms] DLQ co 1 message, judge.q 0, retry.q 0`,
            takeaway: "Delay bằng TTL, đếm bằng x-death, hết lượt thì DLQ",
          },
          {
            title: "Khai báo hạ tầng cho vòng retry (Java amqp-client)",
            diagram: {
              kind: "pipe",
              from: "judge.q (chính)",
              via: "judge.retry.q: TTL 1000 ms, DLX trỏ ngược judge.ex",
              to: "judge.q lần sau; judge.dlq khi hết lượt",
              skipped: ["requeue=true tại chỗ", "Vòng lặp nóng không delay"],
              skippedLabel: "Không dùng cho retry",
            },
            notes: ["Đây đúng là đoạn khai báo đã dùng trong thí nghiệm. Hai exchange direct có tên judge.ex và judge.retry.ex (judge.dlx cho DLQ)."],
            code: `ch.queueDeclare("judge.q", true, false, false,
  Map.of("x-dead-letter-exchange", "judge.retry.ex",
         "x-dead-letter-routing-key", "retry"));
ch.queueDeclare("judge.retry.q", true, false, false,
  Map.of("x-message-ttl", 1000,
         "x-dead-letter-exchange", "judge.ex",
         "x-dead-letter-routing-key", "judge"));
ch.queueDeclare("judge.dlq", true, false, false, null);
ch.queueBind("judge.q", "judge.ex", "judge");
ch.queueBind("judge.retry.q", "judge.retry.ex", "retry");
ch.queueBind("judge.dlq", "judge.dlx", "dead");`,
            takeaway: "Retry queue không có consumer, chỉ có TTL và đường dead-letter quay lại",
          },
          {
            title: "Worker idempotent theo submission_id",
            diagram: {
              kind: "flow",
              steps: ["Nhận message submission_id", "Giành quyền: PENDING (hoặc JUDGING hết lease) sang JUDGING", "Chấm", "Ghi kết quả có điều kiện, DONE, rồi ack"],
              ok: ["Giành được quyền", "Chấm thật, kết quả ghi đúng một lần"],
              bad: ["Đã DONE: chỉ ack. JUDGING còn lease: nack vào retry", "Không ack khi chưa chắc có ai chấm"],
            },
            notes: [
              "Đã chạy: publish hai lần cùng submission s-42. Chỗ giành quyền mô phỏng bằng ConcurrentHashMap.replace(id, PENDING, JUDGING); trong hệ thống thật đó là UPDATE có điều kiện trên database.",
              "Thí nghiệm này chỉ phủ ca bản đầu đã DONE. Ca worker chết giữa chừng ở thẻ dưới.",
            ],
            code: `[   96 ms] claim s-42 PENDING -> JUDGING, cham that
[  106 ms] s-42 DONE
[  111 ms] bo qua s-42: trang thai la DONE, chi ack
[  112 ms] so lan cham that: 1`,
            takeaway: "Idempotent bằng cập nhật trạng thái có điều kiện, không bằng hy vọng",
          },
          {
            title: "Worker chết khi đang chấm: lease hết hạn thì worker khác chấm lại",
            diagram: {
              kind: "flow",
              steps: [
                "A giành bài 42 (JUDGING, lease 2 giây) rồi chết",
                "B nhận lại ngay: lease còn hạn, giành quyền thất bại (0 dòng)",
                "Lease hết hạn: B giành quyền (1 dòng), chấm",
                "B ghi DONE có điều kiện worker=B, rồi ack",
              ],
              ok: ["Bài 42 được chấm đúng một lần", "A tỉnh dậy ghi DONE: 0 dòng, bị chặn"],
              bad: ["B ack khi thấy JUDGING", "Message mất, bài kẹt JUDGING mãi"],
            },
            notes: [
              "Đã chạy trên PostgreSQL 16.15 (postgres:16-alpine, Docker), bằng psql. Lease 2 giây chỉ để thí nghiệm nhanh; hệ thống thật dùng cỡ vài phút, lớn hơn thời gian chấm dài nhất.",
              "Đây là phần SQL của kịch bản. Chưa chạy chuỗi gồm RabbitMQ và PostgreSQL cùng nhau.",
              "Lease quá ngắn thì worker chậm bị cướp việc (chấm hai lần, nhưng điều kiện worker=B ở lệnh ghi vẫn chặn bản cũ). Quá dài thì bài chờ lâu sau khi worker chết.",
            ],
            code: `-- A giành quyền (lease 2 giây) rồi chết
UPDATE submission SET status='JUDGING', worker='A', lease_until=now()+interval '2 seconds'
 WHERE id=42 AND (status='PENDING' OR (status='JUDGING' AND lease_until<now()));
UPDATE 1
-- B nhận lại ngay: lease còn hạn
(cùng câu UPDATE, worker='B')
UPDATE 0
-- sau 2,5 giây, B giành lại
UPDATE 1
-- B ghi kết quả: chỉ khi vẫn là chủ quyền
UPDATE submission SET status='DONE', verdict='AC' WHERE id=42 AND status='JUDGING' AND worker='B';
UPDATE 1
-- A tỉnh dậy, ghi muộn
UPDATE submission SET status='DONE', verdict='WA' WHERE id=42 AND status='JUDGING' AND worker='A';
UPDATE 0
 id | status | worker | verdict
 42 | DONE   | B      | AC`,
            takeaway: "JUDGING chỉ là lease, không phải kết quả; chỉ DONE mới cho phép bỏ qua bản giao lại",
          },
        ],
        conclusion:
          "**Kết luận:** nack requeue=false để vào đường retry có delay, đếm số lần, hết lượt thì DLQ; và worker luôn giành quyền bằng cập nhật có điều kiện để bản trùng không chấm lại.",
      },
      drill: {
        choices: ["Ack", "Nack requeue=false (vào retry)", "Đẩy vào DLQ rồi ack"],
        items: [
          { q: "Chấm xong, đã ghi kết quả 'Accepted' vào database", a: "Ack", why: "Việc đã hoàn tất và kết quả đã lưu, ack để broker xoá message." },
          { q: "Source code người dùng không biên dịch được", a: "Ack", why: "Compile Error là kết quả chấm hợp lệ, ghi DONE với verdict rồi ack. Retry chỉ làm lỗi lại y như cũ." },
          { q: "Sandbox hết bộ nhớ vì máy đang quá tải, đây mới là lần thử đầu", a: "Nack requeue=false (vào retry)", why: "Lỗi tạm thời: để TTL tạo delay rồi thử lại, có thể máy đã rảnh." },
          { q: "Message không parse được thành submission_id", a: "Đẩy vào DLQ rồi ack", why: "Thử lại bao nhiêu lần cũng hỏng; đưa thẳng vào DLQ cho người vận hành xem, không tốn lượt retry." },
          { q: "Đã thử 3 lần, lần nào cũng lỗi kết nối sandbox", a: "Đẩy vào DLQ rồi ack", why: "Hết giới hạn thì cất vào DLQ và cảnh báo, đừng lặp vô hạn." },
          { q: "Nhận lại bài 42 do giao lại, trong DB bài đang JUDGING và lease của worker khác còn hạn", a: "Nack requeue=false (vào retry)", why: "JUDGING chưa phải kết quả: nếu worker kia đã chết mà ta ack thì không còn ai chấm. Cho message quay lại sau delay, lúc đó lease đã hết hoặc bài đã DONE." },
        ],
        summary: "Kết quả hợp lệ thì ack; lỗi tạm thời thì retry có delay; lỗi vĩnh viễn hoặc hết lượt thì DLQ.",
      },
      trap: {
        title: "Retry bằng requeue=true",
        text:
          "Requeue=true đưa message về đầu queue, không có delay và không có bộ đếm. Với poison message đây là vòng lặp nóng vô tận. Muốn retry hãy dùng nack requeue=false, DLX, TTL và giới hạn số lần.",
      },
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "At-least-once nên có thể giao trùng; nên worker phải giành quyền bằng cập nhật có điều kiện (PENDING, hoặc JUDGING đã hết lease) và ghi DONE có điều kiện.",
          "Chỉ ack bỏ qua bản giao lại khi bài đã DONE. JUDGING còn lease thì nack vào retry, đừng ack.",
          "Lỗi tạm thời: retry có delay bằng TTL và DLX; lỗi vĩnh viễn hoặc hết lượt: DLQ.",
        ],
      },
      quiz: {
        question: "Trong retry queue dùng TTL, vì sao retry queue không được có consumer?",
        options: [
          "Vì RabbitMQ không cho consumer đọc queue có TTL",
          "Vì nó chỉ để giữ message đủ thời gian TTL rồi dead-letter quay lại queue chính; có consumer thì message bị lấy ra ngay, không còn delay",
          "Vì consumer làm TTL chạy chậm",
          "Vì retry queue phải là fanout",
        ],
        answer: 1,
        explain:
          "Đoạn delay chính là thời gian message nằm chờ ở retry queue tới khi hết TTL. Có consumer ở đó thì message bị lấy ngay và delay biến mất.",
      },
      parts: [
        {
          id: "retry-dlq-flow",
          title: "Mô phỏng: retry có delay, DLQ và poison message",
          intro: [
            "**Mô phỏng cho thấy message đi qua retry queue có delay rồi vào DLQ khi hết lượt.**",
            "### Bốn tình huống",
            "Sơ đồ đi qua `judge.ex`, `judge.q`, retry queue và DLQ. Ở bước có câu hỏi, hãy tự trả lời trước khi xem.",
            "- Chấm thành công.",
            "- Lỗi tạm thời rồi retry có delay.",
            "- Hết 3 lượt thì vào DLQ.",
            "- `nack requeue=true` tạo vòng lặp vô tận.",
          ],
          widget: "flow-rabbitmq-retry-dlq",
          widgetTitle: "Retry bằng TTL và dead-letter từng bước",
        },
      ],
    },
    {
      id: "contest-design",
      senior: true,
      title: "Phần 5: Thiết kế cả hệ thống contest (Senior)",
      intro: [
        "**Thiết kế contest cần nối toàn bộ luồng bài nộp và nêu rõ đánh đổi của từng quyết định.**",
        "### Cửa vào bền vững",
        "API không publish thẳng sau commit: chết giữa hai việc làm mất bài (Phần 1). API ghi bài `PENDING` và dòng outbox trong một transaction, rồi trả 202. Relay publish với `mandatory=true`, chờ confirm rồi đánh dấu đã gửi.",
        "Commit, publish, ghi kết quả và ack là các ranh giới có cách phục hồi riêng. Message có thể trùng, nên worker idempotent ở Phần 4 là chốt cuối.",
        "### Chia queue và ưu tiên contest",
        "Một queue chung đơn giản, nhưng contest lớn có thể chiếm hết worker và bắt người luyện tập chờ lâu. Có thể tách queue theo contest hoặc ngôn ngữ bằng topic exchange, routing key như `submission.java.contest42`.",
        "Dùng **priority queue** với `x-max-priority` và số mức nhỏ như 3 để chấm contest đang diễn ra trước bài luyện tập. Cần chia ngân sách worker cho từng queue, tránh queue ưu tiên cao làm các queue khác đói worker.",
        "### Cô lập sandbox",
        "Code người dùng không đáng tin. Chạy trong container hoặc VM cô lập, giới hạn CPU, bộ nhớ, thời gian và số process; không có mạng, filesystem chỉ đọc ngoài thư mục tạm.",
        "OOM hoặc sandbox timeout là lỗi hạ tầng, đi qua retry. Code vượt thời gian cho phép là verdict Time Limit Exceeded, ghi `DONE`.",
        "### Giới hạn tốc độ nộp",
        "Để một người không làm đầy queue bằng cách nộp liên tục, giới hạn theo người dùng và bài, ví dụ một bài mỗi 10 giây. Dùng token bucket ở API gateway hoặc Redis; quá hạn mức trả 429.",
        "Rate limit bảo vệ trước queue, không thay thế khả năng queue chịu tải.",
        "### Client nhận kết quả",
        "| Cách | Cơ chế | Đánh đổi |\n|---|---|---|\n| **Polling** | Client gọi `GET /submissions/{id}` mỗi vài giây, có thể tăng dần khoảng cách | Đơn giản, chạy qua mọi proxy, dễ cache |\n| **SSE** (server đẩy một chiều qua HTTP) | Giữ kết nối và đẩy sự kiện khi worker ghi xong | Ít request hơn nhưng nhiều kết nối mở; nhiều instance cần kênh chung, như fanout hoặc Redis pub/sub, để instance giữ kết nối nhận sự kiện |",
        "Cuối contest, polling thường đủ dùng và an toàn: nhiều người cùng chờ, mỗi người chỉ cần kết quả trong vài giây.",
        "### Scale theo chiều dài queue",
        "Cuối giờ tải dồn làm queue dài. Thay vì đoán số worker, scale theo số message `ready` và thời gian chờ ước tính: số message chia tốc độ chấm.",
        "Autoscaler lấy số liệu từ management API hoặc metrics, thêm worker rồi giảm khi queue vơi. CPU máy chạy sandbox là giới hạn thực nên cần trần tối đa; prefetch nhỏ giúp worker mới nhận việc ngay.",
        "### Thứ tự xử lý",
        "RabbitMQ giữ thứ tự trong một queue, nhưng nhiều worker cạnh tranh và redelivery khiến bài nộp trước chưa chắc chấm xong trước. Với online judge điều này ổn vì mỗi bài độc lập.",
        "Nếu cần thứ tự theo người dùng, chẳng hạn chỉ chấm bài mới nhất, đừng dựa vào queue. Gắn số thứ tự vào submission để worker bỏ qua bài lỗi thời.",
        "### Theo dõi",
        "Đo độ dài queue, thời gian từ `PENDING` tới `DONE`, số message trong DLQ, số lần retry và tỉ lệ redelivered. Cảnh báo khi DLQ khác 0 hoặc thời gian chờ vượt ngưỡng.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> API ghi `PENDING` cùng outbox trong transaction, relay publish rồi chờ confirm. Em chia queue theo contest hoặc ngôn ngữ khi cần, cô lập code trong sandbox, giới hạn tốc độ nộp và scale worker theo queue. Client polling đơn giản; SSE giảm request nhưng cần kênh chung khi có nhiều instance. Em theo dõi queue, thời gian chờ, retry và DLQ.",
      ],
      board: {
        title: "Kiến trúc hệ thống chấm bài khi thi",
        highlight: "contest",
        chips: ["rate limit", "priority", "sandbox", "scale theo queue", "SSE hoặc polling"],
        cards: [
          {
            title: "Một bài nộp đi qua những gì",
            diagram: {
              kind: "flow",
              steps: [
                "Rate limit: 429 nếu nộp quá nhanh",
                "API ghi PENDING và outbox (một transaction), trả 202; relay publish mandatory, chờ confirm",
                "Topic exchange: queue theo contest, priority",
                "Worker (prefetch nhỏ) giành quyền, chạy trong sandbox",
              ],
              ok: ["Ghi DONE, phát sự kiện", "Client nhận qua polling hoặc SSE"],
              bad: ["Lỗi hạ tầng", "Retry có delay, hết lượt thì DLQ và cảnh báo"],
            },
            notes: [
              "Autoscaler đọc số message ready của queue để tăng giảm số worker, có trần theo tài nguyên sandbox.",
              "Phần này là thiết kế theo thực hành chung, chưa đo tải trong bài.",
            ],
            takeaway: "Bảo vệ ở cửa vào, đệm bằng queue, cô lập khi chấm, scale theo độ dài queue",
          },
        ],
        conclusion: "**Kết luận:** hệ thống chịu tải nhờ nhiều lớp: giới hạn nộp, queue đệm, worker scale được, sandbox cô lập và đường lỗi rõ ràng.",
      },
      drill: {
        choices: ["Polling", "SSE", "Tăng worker", "Rate limit"],
        items: [
          { q: "10.000 người cùng chờ kết quả, mỗi người cần biết trong khoảng vài giây, hạ tầng có proxy cũ", a: "Polling", why: "Đơn giản, chạy qua mọi proxy, không phải giữ hàng nghìn kết nối mở." },
          { q: "Trang theo dõi live cần hiện trạng thái từng test case ngay khi vừa chạy xong", a: "SSE", why: "Cần server đẩy nhiều sự kiện nhỏ theo thời gian, một chiều." },
          { q: "Cuối giờ thi hàng đợi dài, thời gian chờ ước tính tăng đều", a: "Tăng worker", why: "Tốc độ chấm không theo kịp tốc độ nộp, scale worker theo độ dài queue." },
          { q: "Một người viết script nộp 50 bài mỗi giây", a: "Rate limit", why: "Chặn từ cửa vào theo người dùng, đừng để một người lấp đầy queue." },
        ],
        summary: "Nhiều người cùng chờ ít thông tin thì polling; sự kiện dồn dập thì SSE; queue dài thì thêm worker; lạm dụng thì rate limit.",
      },
      takeaway: {
        lines: [
          "Đi theo luồng bài nộp: rate limit, ghi PENDING, queue (theo contest, có priority), worker trong sandbox, client biết kết quả.",
          "Scale worker theo độ dài queue; không dựa vào thứ tự của queue; theo dõi độ dài queue, DLQ và thời gian chờ.",
        ],
      },
      quiz: {
        question: "Vì sao không nên dựa vào RabbitMQ để đảm bảo bài nộp trước được chấm xong trước?",
        options: [
          "Vì RabbitMQ luôn đảo thứ tự message",
          "Vì khi có nhiều worker cạnh tranh và có redelivery, bài đến trước chưa chắc xong trước; cần số thứ tự trên submission nếu thứ tự quan trọng",
          "Vì queue không giữ thứ tự gửi vào",
          "Vì prefetch làm sai thứ tự",
        ],
        answer: 1,
        explain:
          "Trong một queue, thứ tự giao ban đầu được giữ, nhưng nhiều worker chấm với độ nặng khác nhau và message lỗi được giao lại sau, nên thứ tự hoàn thành không đảm bảo.",
      },
    },
    {
      id: "vs-kafka",
      title: "Phần 6: RabbitMQ hay Kafka cho bài toán này",
      intro: [
        "**RabbitMQ hợp với task queue cần xử lý từng message; Kafka hợp với luồng sự kiện cần nhiều bên đọc lại hoặc replay.**",
        "Bài Kafka, phần **Kafka hay RabbitMQ: chọn theo bài toán**, đã giải thích khác biệt đầy đủ: Kafka dùng log và offset, RabbitMQ đẩy message rồi xoá sau ack. Phần này chỉ áp dụng khác biệt vào bài chấm.",
        "### Bài chấm là task queue",
        "Mỗi bài chỉ một worker xử lý rồi bỏ. Cần công bằng khi khối lượng việc khác nhau, ưu tiên contest và retry có delay.",
        "RabbitMQ có sẵn ack từng message, prefetch, priority, DLX và TTL để đáp ứng các yêu cầu đó.",
        "### Kafka có giới hạn và vai trò khác",
        "Một partition Kafka chỉ có một consumer trong group đọc, nên độ song song bị chặn bởi số partition. Ack là commit offset, vì vậy retry riêng từng message khó; delay và priority cũng không có sẵn.",
        "Kafka vẫn phù hợp để phát sự kiện 'bài nộp' và 'chấm xong' cho thống kê, chống gian lận hoặc bảng điểm, là các bên cần đọc lại hoặc replay.",
        "### Chọn theo điều kiện",
        "Dùng RabbitMQ cho queue chấm bài. Nếu hệ thống đã có Kafka và chấp nhận tự làm retry, có thể dùng Kafka nhưng cần nêu rõ phần phải tự xây thêm.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em chọn RabbitMQ cho task queue chấm bài vì có ack từng message, prefetch, priority và retry delay qua DLX với TTL. Kafka giới hạn consumer song song theo số partition, còn retry riêng từng message khó hơn. Em dùng Kafka để phát sự kiện cần nhiều bên đọc lại hoặc replay. Nếu buộc dùng Kafka cho queue, em nêu rõ retry cần tự xây.",
      ],
      quiz: {
        question: "Vì sao RabbitMQ hợp hơn cho chính hàng đợi chấm bài so với Kafka?",
        options: [
          "Vì RabbitMQ luôn nhanh hơn Kafka",
          "Vì đây là task queue: ack từng message, prefetch công bằng, priority, retry có delay bằng DLX và TTL đều có sẵn",
          "Vì Kafka không lưu được message",
          "Vì RabbitMQ không cần worker",
        ],
        answer: 1,
        explain:
          "Kafka mạnh ở log để nhiều bên đọc lại và replay, throughput cực lớn. Task queue với retry, priority và công bằng là sở trường của RabbitMQ.",
      },
    },
  ],
  modelAnswer:
    "Em không chấm trong request. API nộp bài ghi submission trạng thái PENDING cùng một dòng outbox trong một transaction rồi trả 202, một relay publish submission_id vào RabbitMQ, còn các worker chấm sau, nên cuối giờ nộp dồn thì queue làm đệm và em chỉ cần thêm worker. Producer gửi vào exchange, nhiều worker cùng nghe một queue nên mỗi bài chỉ tới một worker. Worker commit kết quả vào DB rồi mới ack thủ công, nên worker chết thì bài trả về queue và giao lại; em đã chạy thử, auto ack thì mất cả ba bài, manual ack thì giao lại đủ. Em đặt prefetch bằng 1 để chia theo ai rảnh: lúc thử với bài nặng nhẹ xen kẽ, không đặt thì mất 5 giây, đặt 1 thì 3,3 giây. Queue durable, message persistent và publisher confirms để không mất bài khi broker khởi động lại; em bật mandatory vì confirm vẫn tới cả khi message không có queue nhận. Lỗi tạm thời thì nack requeue=false vào retry queue có TTL rồi dead-letter quay lại, giới hạn ba lần, hết lượt thì vào DLQ để người vận hành xem. Vì at-least-once nên worker idempotent: giành quyền bằng UPDATE có điều kiện theo submission_id, PENDING sang JUDGING kèm lease; bản giao lại chỉ ack khi bài đã DONE, còn JUDGING mà lease chưa hết thì nack vào retry, để worker chết giữa lúc chấm thì worker khác chấm lại sau khi lease hết hạn. Cả hệ thống có rate limit ở cửa vào, queue theo contest có priority, sandbox cô lập, scale worker theo độ dài queue, và client dùng polling hoặc SSE để biết kết quả. Em chọn RabbitMQ vì đây là task queue; Kafka em dùng khi cần phát sự kiện để nhiều bên đọc lại.",
  cards: [
    { q: "Vì sao chấm bài không nên làm đồng bộ trong request?", a: "Chấm tốn vài giây và dồn cục cuối giờ; giữ thread nên sập server. Dùng queue: ghi PENDING, publish id, trả 202, worker chấm sau." },
    { q: "Producer, exchange, queue, binding, consumer là gì?", a: "Producer gửi vào exchange; exchange theo binding đẩy vào queue; consumer lấy từ queue. Exchange không lưu, queue mới lưu." },
    { q: "Direct, topic, fanout khác nhau thế nào?", a: "Direct: routing key khớp đúng. Topic: pattern với * và #. Fanout: gửi mọi queue đã bind, bỏ qua routing key." },
    { q: "Competing consumers là gì?", a: "Nhiều consumer cùng nghe một queue, mỗi message chỉ tới một consumer, nên thêm worker là tăng sức chấm." },
    { q: "Auto ack khác manual ack thế nào?", a: "Auto ack: coi là xong ngay khi giao, consumer chết thì mất. Manual ack: ack sau khi xử lý xong; chưa ack mà đứt kết nối thì message được giao lại (redelivered=true)." },
    { q: "Prefetch để làm gì?", a: "Giới hạn số message chưa ack cho một consumer. Prefetch nhỏ (1) chia việc theo ai rảnh, tránh dồn bài nặng vào một worker." },
    { q: "Muốn message sống sót khi broker khởi động lại cần gì?", a: "Queue durable, message persistent và publisher confirms để biết broker đã nhận. Confirm không chứng minh đã vào queue: thêm mandatory để nghe return khi không định tuyến được." },
    { q: "Vì sao requeue=true không phải cách retry tốt?", a: "Message về đầu queue ngay, không delay, không đếm; poison message tạo vòng lặp nóng vô tận." },
    { q: "Retry có delay làm thế nào?", a: "Nack requeue=false, DLX đưa vào retry queue có TTL và không consumer, hết TTL dead-letter quay lại queue chính; đếm bằng x-death, hết lượt vào DLQ." },
    { q: "Worker idempotent theo submission_id là gì?", a: "Giành quyền bằng UPDATE có điều kiện (PENDING, hoặc JUDGING đã hết lease); chỉ khi đổi được mới chấm. Bản giao lại thấy DONE thì ack; thấy JUDGING còn lease thì nack vào retry, không ack." },
    { q: "Ghi DB rồi publish có an toàn không?", a: "Không: chết giữa hai việc thì mất bài. Dùng outbox: ghi bài và dòng outbox trong một transaction, relay publish rồi đánh dấu, chấp nhận tin có thể trùng." },
    { q: "Hàng đợi dài cuối contest xử lý thế nào?", a: "Scale worker theo số message ready và thời gian chờ ước tính, có trần theo tài nguyên sandbox; rate limit ở cửa vào; cảnh báo khi DLQ khác 0." },
    { q: "RabbitMQ hay Kafka cho hàng đợi chấm bài?", a: "RabbitMQ: task queue với ack từng message, prefetch, priority, retry có delay. Kafka: log cho nhiều bên đọc lại và replay." },
  ],
};
