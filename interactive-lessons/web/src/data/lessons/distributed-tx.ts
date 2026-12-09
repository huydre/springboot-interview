import timeline from "../timelines/distributed-tx.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Outbox outputs below were run on JDK 21, Spring Boot 3.5.16, spring-kafka 3.3, PostgreSQL 16 and Apache Kafka 3.9.1 in Docker.
// Each step was a separate JVM killed with kill -9 at a marked point: dual write lost the event, the outbox row survived the crash,
// a relay killed after send but before marking re-sent the row (two records, same message_id), and the inbox consumer ignored the copy.
// 2PC, saga isolation and TCC are described, not run.
export const distributedTx: Lesson = {
  slug: "distributed-tx",
  crumb: "Distributed Transaction",
  videoDir: "/videos/distributed-tx",
  videoVersion: "76e6ce20",
  scenes: timeline as Scene[],
  title: "Giao dịch phân tán: Saga, Outbox, 2PC",
  subtitle:
    "Khi một nghiệp vụ chạm nhiều database và message broker: vì sao `@Transactional` không đủ, dual write hỏng ở đâu, 2PC chạy thế nào và vì sao ít dùng, saga với bước bù và bước pivot, transactional outbox cùng consumer idempotent, isolation trong saga, TCC, và cách trả lời phỏng vấn.",
  openingQuiz: {
    question:
      "Service lưu đơn bằng `@Transactional`, commit xong rồi mới gọi `kafkaTemplate.send(\"order-events\", ...)`. Pod bị kill đúng lúc vừa commit, chưa kịp send. Kết quả?",
    options: [
      "Spring tự rollback đơn vì message chưa gửi",
      "Đơn nằm trong DB nhưng event không bao giờ tới Kafka, service khác không biết có đơn",
      "Kafka tự gửi lại khi pod khởi động",
      "Không sao vì producer idempotent đã bật",
    ],
    answer: 1,
    explain:
      "Đã chạy: kill -9 ngay sau commit, DB có đơn `1 alice PENDING` nhưng topic `order-events holds 0 record(s)`. Hai lần ghi vào hai hệ thống khác nhau không có transaction chung (dual write). Phần 4 sửa bằng outbox.",
  },
  roadmap: [
    "Chặng 1: vì sao `@Transactional` không bao được nhiều service; dual write; 2PC/XA chạy thế nào và vì sao microservices né nó.",
    "Chặng 2: saga (choreography và orchestration), bước bù, bước pivot, bù cũng có thể lỗi; transactional outbox, relay bằng polling hoặc CDC, consumer idempotent bằng inbox.",
    "Chặng 3: isolation trong saga (semantic lock, commutative update, reread value), timeout và saga treo, TCC; chọn giải pháp và cách trả lời phỏng vấn.",
  ],
  sections: [
    {
      id: "problem",
      scene: "problem",
      title: "Phần 1: Vấn đề: một đơn hàng, ba database",
      intro: [
        "**Giao dịch phân tán là nghiệp vụ ghi vào nhiều hệ thống, cần cơ chế phối hợp để tránh mỗi nơi lưu một trạng thái khác nhau.**",
        "### Ví dụ: đặt hàng qua ba service",
        "| Service | Việc cần làm | Database |\n|---|---|---|\n| Order | Tạo đơn | `order_db` |\n| Inventory | Giữ hàng | `inventory_db` |\n| Payment | Thu tiền, thường gọi thêm cổng thanh toán bên ngoài | `payment_db` |",
        "`@Transactional` giúp các câu lệnh trong phạm vi transaction cùng **commit** (chốt thay đổi) hoặc **rollback** (huỷ thay đổi chưa chốt). Với transaction local (cục bộ) đang xét, phạm vi này chỉ là một connection tới một database, không tự bao cả ba service.",
        "- Order đã commit mà Payment lỗi thì đơn vẫn nằm trong `order_db`.",
        "- `ROLLBACK` ở Payment không thể kéo dữ liệu đã commit của Order về trạng thái cũ.",
        "### Ví dụ: một service cũng có dual write",
        "**Dual write** (ghi hai nơi) là hai lần ghi vào hai hệ thống mà không có transaction chung. Ghi đơn vào PostgreSQL rồi gửi event (thông báo sự kiện) lên Kafka cũng gặp vấn đề này.",
        "```sql\nBEGIN;\nINSERT INTO orders (customer, status) VALUES ('alice', 'PENDING');\nCOMMIT;\n-- Nếu tiến trình chết ở đây, lệnh gửi event lên Kafka chưa chạy.",
        "| Thứ tự | Lỗi ở giữa | Hậu quả |\n|---|---|---|\n| Send trong transaction, rồi DB rollback | Message đã tới Kafka nhưng đơn không được lưu | Consumer (bên nhận message) xử lý đơn không tồn tại, gọi là event ma |\n| Commit DB rồi mới send | Tiến trình chết trước khi gửi | Đơn có thật nhưng event mất vĩnh viễn; Inventory không giữ hàng, email không gửi |",
        "Đã chạy thử: commit đơn, dùng `kill -9` dừng tiến trình trước khi send, rồi đọc toàn bộ topic để kiểm tra event.",
        "### Bẫy hay gặp",
        "- **Commit rồi mới send chưa đủ an toàn.** Vẫn có khoảng trống giữa hai lần ghi; cần lưu cả ý định gửi event, như transactional outbox ở Phần 4.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> `@Transactional` local chỉ bảo vệ transaction trong một database, không tự bao các service khác hay Kafka. Nếu Order commit rồi Payment lỗi, rollback ở Payment không xoá được đơn đã lưu. Ngay trong một service, ghi DB và gửi Kafka vẫn là dual write: có thể mất event hoặc tạo event ma. Vì vậy cần cơ chế phối hợp cho nghiệp vụ phân tán và cách gửi event đáng tin cậy.",
      ],
      predict: {
        question: "Commit đơn xong, kill -9 tiến trình trước dòng `kafkaTemplate.send(...)`. Topic `order-events` có bao nhiêu message?",
        options: ["1, vì Kafka producer có buffer", "0", "2, vì retry", "Không biết, tuỳ `acks`"],
        answer: 1,
        explain: "Lệnh send chưa từng chạy nên producer chưa có gì trong buffer để gửi. Không có cơ chế nào nhớ rằng còn một event phải gửi.",
      },
      board: {
        title: "Dual write: hai lần ghi, không có transaction chung",
        highlight: "Dual write",
        chips: ["Một DB thì `@Transactional` đủ", "DB cộng Kafka thì không"],
        cards: [
          {
            title: "Commit rồi mới send",
            diagram: {
              kind: "flow",
              steps: ["INSERT đơn", "COMMIT", "kafka.send(OrderCreated)"],
              ok: ["Không crash", "Đơn và event đều có"],
              bad: ["Crash sau COMMIT", "Đơn có, event mất"],
            },
            notes: [
              "Đã chạy (mỗi bước là một JVM riêng, kill -9 tại điểm đánh dấu). Log và trạng thái thật:",
            ],
            code: `OrderPlacement : COMMITTED order 1 (naive, event not sent yet)
Crash          : PAUSED at after-commit (waiting for kill -9)
  [kill -9]
  orders in DB: 1 alice PENDING
TopicDump      : TOPIC order-events holds 0 record(s)`,
            takeaway: "Đơn tồn tại, event không bao giờ tới",
          },
          {
            title: "Vì sao `@Transactional` không cứu được",
            diagram: {
              kind: "hub",
              inputs: [
                { label: "order_db", mark: "ok" },
                { label: "inventory_db", mark: "minus" },
                { label: "payment_db", mark: "minus" },
                { label: "Kafka", mark: "minus" },
              ],
              center: "@Transactional",
              rulesTitle: "Chỉ bao được",
              rules: ["Một connection tới một database", "Kafka có transaction riêng, không chung với DB", "Service khác có transaction của riêng nó"],
            },
            takeaway: "Ranh giới transaction là ranh giới database",
          },
        ],
        conclusion:
          "**Kết luận:** khi nghiệp vụ chạm hơn một hệ thống lưu trữ, phải chọn: transaction phân tán thật (2PC, Phần 2) hoặc chấp nhận nhất quán sau cùng bằng saga và outbox (Phần 3, 4).",
      },
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["Mỗi service một database → không có transaction chung → mỗi bước commit riêng → lỗi giữa chừng để lại trạng thái nửa vời, phải có cơ chế khác để sửa."],
      },
      trap: {
        title: "\"Kafka có transaction rồi mà\"",
        text: "Kafka transaction chỉ bao các lần ghi vào Kafka (và offset). Nó không cùng transaction với PostgreSQL. `ChainedKafkaTransactionManager` (đã deprecated) chỉ commit hai cái lần lượt, crash giữa hai lần commit vẫn lệch. Đừng trả lời rằng bật Kafka transaction là hết dual write.",
      },
      quiz: {
        question: "Vì sao \"commit DB trước, send Kafka sau\" vẫn chưa an toàn?",
        options: [
          "Vì Kafka chậm hơn DB",
          "Vì tiến trình có thể chết giữa commit và send, event mất mà không ai biết để gửi lại",
          "Vì send sẽ bị rollback cùng DB",
          "Vì Kafka không nhận message khi DB đang commit",
        ],
        answer: 1,
        explain: "Hai lần ghi tách rời. Không có bản ghi nào nhớ rằng \"còn event chưa gửi\", nên crash ở giữa là mất hẳn. Outbox biến \"việc phải gửi\" thành một dòng DB commit cùng đơn.",
      },
    },
    {
      id: "two-phase-commit",
      scene: "two-phase-commit",
      title: "Phần 2: 2PC và XA: transaction phân tán thật",
      intro: [
        "**Two-phase commit (2PC, commit hai pha) là giao thức phối hợp để nhiều database cùng commit hoặc cùng rollback một transaction. XA là chuẩn cho database và message broker; trong Java dùng JTA và transaction manager như Atomikos hoặc Narayana, Spring Boot 3 không còn tự cấu hình sẵn.**",
        "### Ví dụ: hai database cùng chốt một đơn hàng",
        "**Coordinator** (bên điều phối) quyết định kết quả chung; **participant** (bên tham gia) là từng database cần thực hiện quyết định đó.",
        "| Pha | Coordinator làm gì? | Participant làm gì? |\n|---|---|---|\n| 1: prepare, bỏ phiếu | Hỏi từng bên có commit được không | Ghi đủ dữ liệu xuống đĩa để commit được về sau, giữ lock rồi trả YES hoặc NO |\n| 2: commit hoặc abort, huỷ | Nếu tất cả YES, ghi quyết định commit vào log rồi yêu cầu mọi bên commit; có NO hoặc timeout khi chờ phiếu thì yêu cầu rollback | Thực hiện quyết định chung |",
        "- Sau khi trả YES, participant ở trạng thái **in-doubt** (chưa biết quyết định cuối cùng).",
        "- Participant không được tự commit hay tự rollback, mà phải chờ coordinator.",
        "### Vì sao microservices gần như không dùng 2PC",
        "- **Blocking**: coordinator chết sau pha 1 thì participant in-doubt giữ lock tới khi coordinator hoạt động lại. Giao dịch khác chạm các dòng đó phải chờ.",
        "- **Coordinator là điểm chết và nút cổ chai**: mọi giao dịch đi qua coordinator, cần ít nhất hai vòng mạng, và giữ lock suốt thời gian đó làm giảm throughput.",
        "- **Không phải hệ thống nào cũng hỗ trợ XA**: Kafka không tham gia XA; phần lớn NoSQL và REST API bên thứ ba như cổng thanh toán cũng không.",
        "- **Các service bị gắn chặt**: tất cả phải dùng chung transaction manager và cùng online, trái với tính tự chủ của từng service.",
        "2PC vẫn phù hợp khi hệ thống nguyên khối chạm hai database ở cùng nơi, hoặc bên trong database phân tán; nhiều database phân tán dùng biến thể 2PC nội bộ.",
        "Trong Java, hỗ trợ XA dùng **JTA** và transaction manager như Atomikos hoặc Narayana; Spring Boot 3 không còn tự cấu hình sẵn. PostgreSQL có `PREPARE TRANSACTION`, nhưng `max_prepared_transactions` mặc định là `0`, tức tắt sẵn.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> 2PC dùng coordinator và participant để các database commit hoặc rollback cùng nhau qua prepare rồi commit hoặc abort. Sau khi participant trả YES, nó giữ lock và phải chờ coordinator, nên coordinator chết có thể làm giao dịch khác bị block. Kafka, phần lớn NoSQL và API bên ngoài không tham gia XA, còn các service phải dùng chung transaction manager. Vì các ràng buộc đó, microservices thường chọn saga và outbox thay vì 2PC.",
      ],
      board: {
        title: "2PC: hai pha và điểm treo",
        highlight: "điểm treo",
        chips: ["Coordinator", "Participant", "In-doubt"],
        cards: [
          {
            title: "Đường đi bình thường",
            diagram: {
              kind: "flow",
              steps: ["Coordinator: PREPARE?", "Order DB: YES (giữ lock)", "Payment DB: YES (giữ lock)", "Coordinator ghi COMMIT vào log"],
              ok: ["Mọi bên YES", "COMMIT ở mọi bên, nhả lock"],
              bad: ["Một bên NO hoặc timeout", "ROLLBACK ở mọi bên"],
            },
            takeaway: "Quyết định nằm ở coordinator",
          },
          {
            title: "Coordinator chết sau pha 1",
            diagram: {
              kind: "hub",
              inputs: [
                { label: "Order DB: in-doubt", mark: "minus" },
                { label: "Payment DB: in-doubt", mark: "minus" },
                { label: "Giao dịch khác chờ lock", mark: "minus" },
              ],
              center: "Coordinator chết",
              rulesTitle: "Hệ quả",
              rules: ["Participant không được tự commit hay rollback", "Lock giữ tới khi coordinator hồi phục", "Đây là lý do 2PC gọi là blocking protocol"],
            },
            takeaway: "Một điểm chết làm đứng nhiều database",
          },
        ],
        conclusion: "**Kết luận:** 2PC cho nhất quán mạnh nhưng trả bằng lock giữ lâu, coordinator là điểm chết, và đòi mọi bên hỗ trợ XA. Microservices thường đổi sang saga.",
      },
      takeaway: {
        lines: [
          "2PC: prepare (bỏ phiếu, giữ lock) rồi commit/abort theo quyết định của coordinator.",
          "Sau khi bỏ phiếu YES, participant phải chờ: coordinator chết là treo, giữ lock.",
        ],
      },
      trap: {
        title: "Nói \"2PC chậm\" là chưa đủ",
        text: "Phỏng vấn viên muốn nghe lý do cụ thể: participant in-doubt không tự quyết được nên giữ lock khi coordinator chết (blocking), Kafka và API bên ngoài không tham gia XA, và mọi service bị buộc chung một transaction manager. Chậm chỉ là hệ quả.",
      },
      quiz: {
        question: "Participant đã trả lời YES ở pha prepare thì coordinator chết. Participant làm gì?",
        options: [
          "Tự commit vì đã YES",
          "Tự rollback sau timeout",
          "Ở trạng thái in-doubt, giữ lock và chờ coordinator quyết định",
          "Hỏi participant khác rồi tự quyết theo số đông",
        ],
        answer: 2,
        explain: "Tự commit có thể sai nếu bên khác đã NO; tự rollback có thể sai nếu coordinator đã quyết COMMIT. Nên nó phải chờ, và đó là điểm blocking của 2PC.",
      },
    },
    {
      id: "saga",
      scene: "saga",
      title: "Phần 3: Saga: chuỗi local transaction có bước bù",
      intro: [
        "**Saga là chuỗi local transaction (giao dịch cục bộ) do từng service commit riêng; bước bù tạo nghiệp vụ mới để khôi phục trạng thái sau khi bước sau thất bại.**",
        "### Ví dụ: saga đặt hàng",
        "Bước bù không phải rollback: dữ liệu cũ đã commit và có thể đã được service khác nhìn thấy. Bù là làm mất tác dụng của bước trước, như hoàn tiền thay vì xoá giao dịch thu tiền, hoặc chuyển đơn sang `CANCELLED` thay vì xoá đơn.",
        "| Bước | Service, hành động | Bù hoặc quy tắc sau lỗi |\n|---|---|---|\n| B1 | Order tạo đơn `PENDING` | Chuyển sang `CANCELLED`, kèm lý do |\n| B2 | Inventory giữ hàng bằng reservation | Nhả reservation, trả hàng về kho |\n| B3 | Payment thu tiền | **Pivot**: nếu thành công, saga chắc chắn đi tới cùng |\n| B4 | Order chuyển đơn sang `APPROVED` | Chỉ retry, không bù |\n| B5 | Shipping tạo vận đơn, Notification gửi email | Chỉ retry, không bù |",
        "### Hai tình huống lỗi",
        "| Lỗi tại | Các bước đã xong | Cách xử lý |\n|---|---|---|\n| Hết hàng ở B2 | Chỉ B1 | Bù B1: đơn `CANCELLED`, lý do `OUT_OF_STOCK`; B3 chưa chạy nên không hoàn tiền |\n| Thẻ bị từ chối ở B3 | B1 và B2 | Bù B2 để nhả hàng, rồi bù B1: đơn `CANCELLED`, lý do `PAYMENT_DECLINED` |",
        "Hai kiểu điều phối là choreography (service phản ứng theo event) và orchestration (một orchestrator điều khiển luồng); so sánh ở phần dưới.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Saga chia nghiệp vụ thành các local transaction do từng service commit riêng. Nếu bước sau lỗi, saga chạy bước bù theo thứ tự ngược; bước bù là nghiệp vụ mới chứ không rollback dữ liệu đã commit. Ví dụ đặt hàng có thể tạo đơn `PENDING`, giữ hàng, thu tiền ở pivot, rồi duyệt đơn và gửi thông báo. Hết hàng thì huỷ đơn; thẻ bị từ chối thì nhả hàng rồi huỷ đơn.",
      ],
      predict: {
        question: "Saga có 5 bước như trên. Bước nào nên đặt TRƯỚC bước thu tiền?",
        options: [
          "Gửi email xác nhận, để khách biết sớm",
          "Các bước bù được dễ dàng như tạo đơn PENDING và giữ hàng",
          "Tạo vận đơn với hãng vận chuyển",
          "Không quan trọng thứ tự",
        ],
        answer: 1,
        explain: "Trước pivot chỉ đặt bước bù được. Email đã gửi thì không thu hồi, vận đơn đã tạo có thể tốn phí huỷ. Những bước như vậy đặt sau pivot, nơi saga chỉ còn đi tiếp.",
      },
      widgetTitle: "Choreography hay orchestration: ai biết toàn bộ luồng?",
      compare: [
        way(
          "Choreography (nghe event)",
          `// order-service
createOrder()      -> publish OrderCreated
on PaymentFailed   -> order.cancel("PAYMENT_DECLINED")

// inventory-service
on OrderCreated    -> reserve() -> publish StockReserved
on PaymentFailed   -> release()

// payment-service
on StockReserved   -> charge()  -> publish PaymentCompleted | PaymentFailed`,
          [
            ask("Có 3 bước, 2 service phản ứng lại khi lỗi", ok("Ít code, không có service trung tâm, mỗi service tự quyết khi nghe event.")),
            ask("Thêm bước kiểm tra gian lận giữa giữ hàng và thu tiền", bad("Phải sửa payment để nghe event mới, và nhớ ai nghe ai. Luồng không nằm ở một chỗ.")),
            ask("Khách hỏi đơn 123 đang kẹt ở đâu", bad("Phải ghép log của nhiều service theo traceId mới biết; dễ có vòng event khó thấy.")),
          ],
          "Hợp saga ngắn, ít bước. Nhiều bước thì luồng rải rác, khó đọc và khó debug.",
        ),
        way(
          "Orchestration (state machine)",
          `// order-service giữ OrderSaga, lưu state vào bảng saga_instance
start:            send ReserveStock         state = RESERVING
on StockReserved: send ChargePayment        state = CHARGING
on PaymentOk:     approve(); send Ship      state = APPROVED
on PaymentFailed: send ReleaseStock         state = COMPENSATING
on StockReleased: order.cancel(reason)      state = CANCELLED`,
          [
            ask("Thêm bước kiểm tra gian lận", ok("Thêm một state và một lệnh trong orchestrator, các service khác không đổi.")),
            ask("Khách hỏi đơn 123 đang kẹt ở đâu", ok("Đọc `saga_instance`: state hiện tại, bước đang chờ, thời điểm bắt đầu.")),
            ask("Orchestrator restart giữa chừng", ok("State nằm trong DB, nên đọc lại và đi tiếp. Lệnh gửi đi cũng nên qua outbox (Phần 4).")),
          ],
          "Luồng nằm ở một chỗ, dễ đọc, dễ theo dõi. Đổi lại orchestrator dễ phình thành nơi chứa logic của người khác.",
        ),
      ],
      after: [
        "Orchestrator chỉ nên ra lệnh và giữ trạng thái, logic nghiệp vụ vẫn ở service sở hữu dữ liệu. Có thể tự viết state machine với bảng `saga_instance`, hoặc dùng công cụ như Temporal, Camunda, Axon.",
        "Dù kiểu nào, mỗi bước \"commit local rồi gửi event/lệnh\" lại chính là dual write ở Phần 1. Vì vậy saga thực tế luôn đi cùng **transactional outbox** (Phần 4).",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Mỗi bước commit local → bước sau lỗi → chạy bước bù theo thứ tự ngược → hệ thống nhất quán sau cùng, không bao giờ rollback được thật.",
          "Ít bước, ít service: choreography. Nhiều bước, cần theo dõi: orchestration.",
        ],
      },
      quiz: {
        question: "Thẻ bị từ chối ở bước thu tiền (B3). Saga làm gì?",
        options: [
          "Xoá đơn và xoá reservation khỏi database",
          "Nhả hàng đã giữ (bù B2), rồi chuyển đơn sang CANCELLED với lý do PAYMENT_DECLINED (bù B1)",
          "Gửi email xin lỗi rồi để nguyên đơn PENDING",
          "Gọi ROLLBACK trên cả ba database",
        ],
        answer: 1,
        explain: "Bù theo thứ tự ngược và bằng nghiệp vụ mới. Không xoá, để còn dấu vết và để service khác (đã có thể nhìn thấy đơn) thấy trạng thái cuối rõ ràng.",
      },
      parts: [
        {
          id: "saga-flow",
          title: "Mô phỏng: saga đặt hàng từng bước",
          intro: [
            "### Ví dụ: lần theo saga qua orchestrator `OrderSaga`",
            "Mô phỏng đi qua từng lệnh trong luồng saga đặt hàng. Ở bước có câu hỏi, hãy tự trả lời trước khi xem lời giải.",
            "| Tình huống trong cùng sơ đồ | Nội dung cần theo dõi |\n|---|---|\n| Đặt hàng thành công | Các bước chạy tới cùng |\n| Hết hàng ở B2 | Bù đơn đã tạo ở B1 |\n| Thẻ bị từ chối ở B3 | Bù B2 rồi B1 |\n| Bước bù chạy hai lần | Tác động khi lặp bước bù |\n| Bước bù idempotent | Cách xử lý lặp an toàn |",
          ],
          widget: "flow-saga",
          widgetTitle: "Saga orchestration từng bước",
        },
        {
          id: "compensation-pivot",
          senior: true,
          title: "Bước bù cũng có thể lỗi, và bước pivot",
          intro: [
            "**Compensation (bước bù) là nghiệp vụ mới để làm mất tác dụng của bước saga đã commit; bước bù phải xử lý được retry, lỗi và bước gốc đến muộn.**",
            "### Ví dụ: timeout khi thu tiền",
            "- Lệnh thu tiền bị timeout nghĩa là **chưa biết kết quả**, không đồng nghĩa với chưa thu.",
            "- Nếu Payment nhận lệnh bù mà chưa thấy giao dịch, trả OK nhưng ghi bền rằng `paymentId` đã bị huỷ.",
            "- Nếu lệnh thu đến muộn, Payment từ chối. Nếu cổng thanh toán đã thu tiền, hoàn tiền bằng khoá chống trùng.",
            "| Thời điểm | Sự kiện |\n|---|---|\n| 10:00:00 | Gửi lệnh thu |\n| 10:00:05 | Lệnh thu timeout |\n| 10:00:06 | Gửi lệnh bù, Payment ghi nhận đã huỷ `paymentId` |\n| 10:00:09 | Lệnh thu đến muộn, Payment từ chối |",
            "### Quy tắc retry và lỗi",
            "- **Retry tới khi xong**: dùng backoff (khoảng chờ tăng dần), lưu lệnh trong outbox hoặc state của orchestrator để chạy tiếp sau crash.",
            "- **Idempotent** (lặp lại không đổi kết quả): hoàn tiền giao dịch X lần nữa phải nhận ra đã hoàn và trả OK, không hoàn hai lần. Dùng `paymentId` hoặc `reservationId` làm khoá chống trùng.",
            "- **Không có lỗi nghiệp vụ**: lệnh nhả hàng không được trả lỗi kiểu không đủ hàng. Nếu lỗi kéo dài do bug hoặc dữ liệu hỏng, chuyển saga sang `COMPENSATION_FAILED` và bắn alert để người xử lý.",
            "### Ba loại bước trong saga",
            "- **Compensatable**: có thể bù, nằm trước pivot, như tạo đơn `PENDING` và giữ hàng.",
            "- **Pivot**: điểm không quay lại. Nếu thành công, saga đi tới cùng; nếu thất bại, bù các bước trước. Thường là bước khó bù hoặc dễ bị từ chối nhất, như thu tiền.",
            "- **Retriable**: nằm sau pivot; chỉ retry, không thất bại vì lý do nghiệp vụ, như duyệt đơn, tạo vận đơn, gửi email.",
            "### Bẫy hay gặp",
            "- **Không phải bước nào cũng bù được như cũ.** Email xác nhận đã gửi thì không thu hồi được; cần gửi email báo đơn đã huỷ, nên đặt loại bước này sau pivot.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Bước bù cũng có thể lỗi, và không có bước bù thứ hai. Tôi lưu bền lệnh bù, retry tới khi xong và làm thao tác idempotent bằng id của bước gốc. Timeout khi thu tiền là chưa biết kết quả, nên Payment cần ghi nhận lệnh huỷ để từ chối lệnh thu đến muộn. Nếu lỗi kéo dài, saga chuyển sang `COMPENSATION_FAILED` để người xử lý nhận alert.",
          ],
          board: {
            title: "Ba loại bước trong saga",
            highlight: "pivot",
            chips: ["Compensatable", "Pivot", "Retriable"],
            cards: [
              {
                title: "Thứ tự đặt bước",
                diagram: {
                  kind: "flow",
                  steps: ["Tạo đơn PENDING (bù được)", "Giữ hàng (bù được)", "Thu tiền (pivot)"],
                  ok: ["Pivot thành công", "Duyệt đơn, vận đơn, email: chỉ retry"],
                  bad: ["Pivot thất bại", "Nhả hàng, huỷ đơn: retry tới khi xong"],
                },
                notes: ["Bước bù và bước retriable đều phải idempotent, vì chúng được retry."],
                takeaway: "Sau pivot chỉ có đi tiếp",
              },
              {
                title: "Bước bù idempotent",
                diagram: {
                  kind: "pipe",
                  from: "Lệnh RefundPayment(paymentId)",
                  via: "Tra theo paymentId",
                  to: "Đã hoàn hoặc không có: trả OK",
                  skipped: ["Hoàn tiền lần hai", "Trả lỗi \"không tìm thấy\""],
                  skippedLabel: "Không làm",
                },
                notes: ["Lệnh gốc timeout thì không biết đã trừ tiền hay chưa, nên bước bù phải chịu được cả hai trường hợp."],
                takeaway: "Bù chạy hai lần vẫn như một lần",
              },
            ],
            conclusion: "**Kết luận:** đặt bước khó bù sau pivot, và thiết kế bước bù retry được, idempotent, chịu được bước gốc chưa xảy ra.",
          },
          trap: {
            title: "\"Bù lỗi thì bù cái bù\"",
            text: "Không có tầng bù thứ hai. Trả lời đúng: bước bù được retry tới khi xong (lệnh lưu bền trong outbox hoặc state của saga), idempotent, và nếu lỗi mãi thì saga sang trạng thái chờ người xử lý kèm alert.",
          },
          quiz: {
            question: "Lệnh thu tiền bị timeout, không rõ tiền đã trừ chưa. Saga quyết định bù. Payment nhận RefundPayment nhưng không tìm thấy giao dịch. Nên làm gì?",
            options: [
              "Trả lỗi để orchestrator retry mãi",
              "Coi như đã bù xong và trả OK; nếu giao dịch đến muộn thì cũng phải bị từ chối hoặc hoàn",
              "Tạo một giao dịch âm bằng số tiền đơn hàng",
              "Bỏ qua lệnh, không trả lời",
            ],
            answer: 1,
            explain: "Bước bù phải chịu được việc bước gốc chưa từng xảy ra. Trả OK mà không ghi gì thì lệnh thu đến muộn vẫn thu tiền được. Payment cần ghi nhớ \"đã bù paymentId này\" để từ chối nó, hoặc hoàn tiền nếu cổng đã thu (Phần 5 nói thêm về chuyện này ở TCC).",
          },
        },
      ],
    },
    {
      id: "outbox",
      scene: "outbox",
      title: "Phần 4: Transactional outbox: không bao giờ mất event",
      intro: [
        "**Transactional outbox là cách ghi event bền vững cùng transaction với dữ liệu nghiệp vụ, rồi relay gửi event lên Kafka.**",
        "### Ví dụ: lưu đơn và event cùng transaction",
        "```sql\nBEGIN;\nINSERT INTO orders (customer, status) VALUES ('alice', 'PENDING');\nINSERT INTO outbox (id, aggregate_type, aggregate_id, event_type, payload, created_at)\nVALUES ('00000000-0000-0000-0000-000000000001', 'Order', '1', 'OrderCreated', '{\"orderId\":\"1\"}'::jsonb, now());\nCOMMIT;",
        "Đơn và event hoặc cùng commit, hoặc cùng không. Relay là tiến trình riêng đọc dòng `outbox` rồi publish lên Kafka.",
        "| Cột tối thiểu | Ý nghĩa |\n|---|---|\n| `id` | UUID, đồng thời là message id |\n| `aggregate_type` | Loại aggregate (đối tượng nghiệp vụ gốc) |\n| `aggregate_id` | ID aggregate, dùng làm Kafka key |\n| `event_type`, `payload` | Loại event và nội dung |\n| `created_at`, `published_at` | Thời điểm tạo và đã gửi |",
        "### Bốn bước đã chạy trên cùng PostgreSQL và Kafka",
        "| Bước | Thao tác |\n|---|---|\n| 2 | Tạo đơn qua outbox, dừng JVM bằng `kill -9` ngay sau commit; relay chưa chạy |\n| 3 | Bật relay, nó gửi lên Kafka rồi bị dừng bằng `kill -9` trước khi đánh dấu `published_at` |\n| 4 | Bật lại relay và để nó chạy bình thường |\n| 5 | Consumer đọc topic |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Transactional outbox ghi event vào cùng transaction với dữ liệu nghiệp vụ, nên hai thứ cùng commit hoặc cùng rollback. Relay đọc dòng outbox rồi gửi lên Kafka; nếu chết sau khi gửi nhưng trước khi đánh dấu, event có thể được gửi lại. Vì thế outbox đảm bảo at-least-once chứ không exactly-once, và consumer cần idempotent. Có thể dùng polling hoặc CDC để đọc outbox.",
      ],
      predict: {
        question: "Relay send thành công rồi chết trước khi `UPDATE outbox SET published_at = now()`. Khởi động lại relay, topic có bao nhiêu bản của event này?",
        options: ["1, vì Kafka tự chống trùng", "2, vì dòng outbox vẫn chưa đánh dấu nên relay gửi lại", "0, vì transaction của relay rollback cả message", "Không đoán được"],
        answer: 1,
        explain: "Đã chạy: offset 0 và offset 1 cùng `message_id`. Rollback DB của relay không kéo được message đã nằm trên Kafka. Outbox đảm bảo at-least-once, không phải exactly-once.",
      },
      widgetTitle: "Dual write và outbox khi tiến trình chết",
      compare: [
        way(
          "Dual write",
          `long id = tx.execute(s -> insertOrder(customer, total));
// <- kill -9 ở đây
kafka.send("order-events", String.valueOf(id), payload).get();`,
          [
            ask(
              "Crash sau commit, trước send",
              bad("Đã chạy: `COMMITTED order 1 (naive, event not sent yet)`, kill -9. DB có `1 alice PENDING`, topic `holds 0 record(s)`. Event mất, không ai biết để gửi lại."),
            ),
          ],
          "Không có bản ghi nào nhớ việc còn phải gửi.",
        ),
        way(
          "Outbox",
          `tx.execute(s -> {
  long orderId = insertOrder(customer, total);
  jdbc.update("""
    INSERT INTO outbox(id, aggregate_type, aggregate_id, event_type, payload)
    VALUES (?, 'Order', ?, 'OrderCreated', ?::jsonb)""",
    UUID.randomUUID(), String.valueOf(orderId), payload(orderId, total));
  return orderId;
});`,
          [
            ask(
              "Crash ngay sau commit, relay chưa chạy",
              ok("Đã chạy: `COMMITTED order 2 with its outbox row`, kill -9. Bảng outbox còn dòng `2 published_at=NULL`, việc phải gửi được nhớ trong DB."),
            ),
            ask(
              "Relay send xong, chết trước khi đánh dấu",
              ok("Đã chạy: `RELAY sent outbox 94d744c7... key=2 -> partition 2 offset 0`, kill -9, dòng vẫn `published_at=NULL`. Relay mới gửi lại: `offset 1`, rồi `marked ... published`."),
              bad("Topic có **hai** record cùng `message_id`. Consumer bắt buộc phải idempotent."),
            ),
          ],
          "Event không bao giờ mất khi đơn đã commit, đổi lại có thể bị gửi trùng.",
        ),
      ],
      after: [
        "Toàn bộ log từ bước 2 tới bước 4 (trích nguyên văn, đã bỏ phần đầu dòng):",
        "- `OrderPlacement : COMMITTED order 2 with its outbox row`, rồi kill -9.",
        "- `OutboxRelay : RELAY sent outbox 94d744c7-4455-49c9-8567-81c3f2ff3411 key=2 -> partition 2 offset 0`, rồi kill -9.",
        "- Relay mới: `RELAY sent outbox 94d744c7-... key=2 -> partition 2 offset 1` và `RELAY marked outbox 94d744c7-... published`.",
        "- Đọc topic: `partition 2 offset 0 key=2 message_id=94d744c7-...` và `partition 2 offset 1 key=2 message_id=94d744c7-...`.",
        "Cả hai bản nằm cùng partition 2 vì key là `aggregate_id` (`2`). Đó là cách giữ thứ tự event của cùng một đơn.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Event ghi vào bảng outbox cùng transaction với đơn → crash ở đâu cũng không mất → relay gửi lại tới khi đánh dấu được → at-least-once, consumer phải idempotent.",
        ],
      },
      quiz: {
        question: "Outbox đảm bảo điều gì về việc gửi event?",
        options: [
          "Exactly-once tới consumer",
          "Event được gửi ít nhất một lần khi và chỉ khi transaction nghiệp vụ đã commit",
          "Event được gửi trước khi DB commit",
          "Không bao giờ có bản trùng trên Kafka",
        ],
        answer: 1,
        explain: "Rollback thì dòng outbox cũng biến mất (không có event ma). Commit thì dòng còn đó tới khi relay đánh dấu, nên crash chỉ có thể sinh bản trùng, không làm mất.",
      },
      parts: [
        {
          id: "outbox-flow",
          title: "Mô phỏng: dual write và outbox từng bước",
          intro: [
            "### Ví dụ: lần theo đơn và event qua outbox",
            "Mô phỏng đi qua order-service, PostgreSQL, relay và Kafka. Ở bước có câu hỏi, hãy tự trả lời trước khi xem lời giải.",
            "| Tình huống trong cùng sơ đồ | Điều xảy ra |\n|---|---|\n| Dual write chết sau commit | Đơn commit nhưng event chưa gửi |\n| Send rồi rollback | Có event cho đơn không tồn tại |\n| Outbox | Đơn và event commit cùng nhau |\n| Relay chết trước khi đánh dấu | Event có thể được gửi lại |\n| Consumer nhận bản trùng | Cần xử lý idempotent |",
          ],
          widget: "flow-outbox",
          widgetTitle: "Dual write và outbox từng bước",
        },
        {
          id: "outbox-relay",
          senior: true,
          title: "Relay: polling hay CDC, thứ tự và dọn bảng",
          intro: [
            "**Relay đưa dòng outbox lên Kafka bằng polling hoặc CDC; mỗi cách có đánh đổi về độ trễ, tải DB và hạ tầng.**",
            "### Hai cách gửi dòng outbox",
            "| Cách | Cách chạy | Ưu điểm | Đánh đổi |\n|---|---|---|---|\n| **Polling publisher** | Job `@Scheduled` query `WHERE published_at IS NULL ORDER BY created_at`, gửi rồi đánh dấu | Dễ làm, chỉ cần DB và Kafka | Độ trễ bằng chu kỳ poll; query liên tục tạo tải DB, cần index cho dòng chưa gửi |\n| **CDC (change data capture, đọc thay đổi dữ liệu)** | Đọc log DB: WAL PostgreSQL qua logical replication hoặc binlog MySQL; mỗi INSERT vào `outbox` thành message | Độ trễ thấp, không query DB | Cần Kafka Connect và replication slot vận hành |",
            "**Debezium** chạy trên Kafka Connect, có Outbox Event Router để route theo `aggregate_type` và dùng `aggregate_id` làm key.",
            "### Thứ tự gửi, nhiều relay và dọn bảng",
            "- **Giữ thứ tự**: dùng `aggregate_id` làm Kafka key để event của cùng đơn vào cùng partition; relay gửi tuần tự và chờ ack, như `.get()`. Gửi song song có thể làm event sau tới trước.",
            "- **Nhiều instance**: `SELECT ... FOR UPDATE SKIP LOCKED` ngăn hai relay lấy cùng dòng, nhưng không giữ thứ tự giữa hai dòng của cùng đơn nếu hai instance xử lý chúng song song. Dùng một relay duy nhất qua leader election, hoặc chia việc theo hash của `aggregate_id`.",
            "- **Dọn bảng**: job riêng xoá dòng đã gửi cũ hơn vài ngày để bảng và query poll không phình chậm. Với CDC có thể xoá ngay sau insert vì Debezium đọc log, không đọc bảng.",
            "Spring Modulith Event Publication Registry cũng lưu event trong cùng transaction và gửi lại event chưa hoàn tất; bảo đảm vẫn là at-least-once.",
          ],
          board: {
            title: "Relay polling đã chạy thử",
            highlight: "polling",
            chips: ["FOR UPDATE SKIP LOCKED", "key = aggregate_id", "Gửi tuần tự"],
            cards: [
              {
                title: "Một vòng poll",
                diagram: {
                  kind: "flow",
                  steps: ["SELECT dòng chưa gửi, khoá lại", "send(key = aggregate_id).get()", "UPDATE published_at = now()"],
                  ok: ["Không crash", "COMMIT, dòng không gửi lại"],
                  bad: ["Crash trước UPDATE", "Dòng vẫn chưa gửi, vòng sau gửi lại"],
                },
                code: `@Scheduled(fixedDelay = 500)
@Transactional
public void publishBatch() throws Exception {
  var rows = jdbc.queryForList("""
    SELECT id, aggregate_id, payload::text AS payload FROM outbox
    WHERE published_at IS NULL ORDER BY created_at LIMIT 100
    FOR UPDATE SKIP LOCKED""");
  for (var row : rows) {
    var rec = new ProducerRecord<String, String>("order-events",
        (String) row.get("aggregate_id"), (String) row.get("payload"));
    rec.headers().add("message_id", row.get("id").toString().getBytes(UTF_8));
    kafka.send(rec).get(10, TimeUnit.SECONDS);
    jdbc.update("UPDATE outbox SET published_at = now() WHERE id = ?::uuid", row.get("id"));
  }
}`,
                takeaway: "Đánh dấu sau khi Kafka ack, nên chỉ có thể trùng, không thể mất",
              },
              {
                title: "Polling hay CDC",
                diagram: {
                  kind: "hub",
                  inputs: [
                    { label: "Polling: dễ, chỉ cần DB", mark: "plus" },
                    { label: "Polling: trễ theo chu kỳ, tải DB", mark: "minus" },
                    { label: "CDC: trễ thấp, không query", mark: "plus" },
                    { label: "CDC: thêm Kafka Connect", mark: "minus" },
                  ],
                  center: "Relay",
                  rulesTitle: "Chọn khi",
                  rules: ["Ít event, đội nhỏ: polling", "Nhiều event, đã có Kafka Connect: Debezium", "Cả hai đều at-least-once"],
                },
                takeaway: "Cách relay không đổi đảm bảo: vẫn at-least-once",
              },
            ],
            conclusion: "**Kết luận:** relay gửi theo key là `aggregate_id`, tuần tự, đánh dấu sau ack. Polling cho đơn giản, CDC cho độ trễ và tải DB.",
          },
          trap: {
            title: "Đánh dấu trước rồi mới gửi",
            text: "Nếu relay `UPDATE published_at` rồi mới send, crash giữa hai bước là event mất, quay về đúng lỗi dual write. Thứ tự đúng: send, chờ ack, rồi mới đánh dấu. Cái giá là có thể trùng.",
          },
          quiz: {
            question: "Chạy 3 instance relay polling với `FOR UPDATE SKIP LOCKED`. Rủi ro còn lại là gì?",
            options: [
              "Hai instance gửi cùng một dòng",
              "Event của cùng một đơn có thể được hai instance gửi song song, làm sai thứ tự",
              "Event bị mất",
              "Kafka từ chối vì trùng key",
            ],
            answer: 1,
            explain: "SKIP LOCKED chống lấy trùng dòng, nhưng không giữ thứ tự giữa các dòng của cùng aggregate. Dùng một relay duy nhất hoặc chia việc theo hash của `aggregate_id`.",
          },
        },
        {
          id: "cdc-flow",
          title: "Mô phỏng: CDC với Debezium từng bước",
          intro: [
            "### Ví dụ: lần theo thay đổi từ PostgreSQL tới consumer",
            "Mô phỏng luồng WAL của PostgreSQL qua Debezium trên Kafka Connect, rồi tới Kafka và consumer. Ở bước có câu hỏi, hãy tự trả lời trước khi xem lời giải.",
            "| Tình huống | Nội dung cần theo dõi |\n|---|---|\n| Bắt thay đổi bình thường | Thay đổi đi qua CDC |\n| Debezium sập | Replication slot giữ WAL |\n| Outbox qua CDC | Dòng outbox thành message |\n| Connector restart | Có thể sinh event trùng |\n| Consumer idempotent | Xử lý event trùng an toàn |",
          ],
          widget: "flow-cdc",
          widgetTitle: "CDC với Debezium từng bước",
        },
        {
          id: "inbox-consumer",
          title: "Consumer idempotent bằng inbox",
          intro: [
            "**Inbox là cách consumer ghi nhận `message_id` đã xử lý cùng transaction với nghiệp vụ để event at-least-once không tạo tác động lặp.** Outbox có thể gửi hai record cùng id; bài Kafka đã giới thiệu cách lưu id đã xử lý bằng khoá chính, còn inbox (hay bảng `processed_message`) là bản chạy cùng outbox.",
            "### Ba quy tắc chống xử lý trùng",
            "- **Dùng id từ outbox**: `outbox.id` theo message trong header `message_id`. Relay gửi lại thì id giữ nguyên, offset đổi (0 rồi 1); không dùng offset để chống trùng.",
            "- **Khoá chính `(message_id, consumer)`**: cùng event có thể được nhiều service như inventory và notification nghe, mỗi service đánh dấu riêng.",
            "- **Ghi cùng transaction với nghiệp vụ**: chạy `INSERT ... ON CONFLICT DO NOTHING` vào inbox rồi ghi reservation. Nếu insert được 0 dòng, event đã xử lý nên bỏ qua.",
          ],
          board: {
            title: "Inbox chặn bản trùng",
            highlight: "Inbox",
            chips: ["Cùng message_id, khác offset"],
            cards: [
              {
                title: "Consumer đã chạy thử",
                diagram: {
                  kind: "flow",
                  steps: ["Đọc header message_id", "INSERT processed_message ON CONFLICT DO NOTHING", "Ghi stock_reservation"],
                  ok: ["Insert 1 dòng", "Giữ hàng, COMMIT cả hai"],
                  bad: ["Insert 0 dòng", "Đã xử lý, bỏ qua"],
                },
                code: `@KafkaListener(topics = "order-events", groupId = "inventory")
@Transactional
public void on(ConsumerRecord<String, String> rec) {
  UUID messageId = UUID.fromString(new String(
      rec.headers().lastHeader("message_id").value(), UTF_8));
  int inserted = jdbc.update("""
      INSERT INTO processed_message(message_id, consumer) VALUES (?, 'inventory')
      ON CONFLICT DO NOTHING""", messageId);
  if (inserted == 0) return;                      // đã xử lý
  jdbc.update("INSERT INTO stock_reservation(order_id) VALUES (?)",
      Long.parseLong(rec.key()));
}`,
                takeaway: "Database chặn bản trùng, không cần SELECT trước",
              },
              {
                title: "Kết quả thật",
                diagram: {
                  kind: "pipe",
                  from: "2 record, cùng message_id",
                  via: "processed_message (PK)",
                  to: "1 reservation",
                  skipped: ["So offset", "Giữ hàng hai lần"],
                  skippedLabel: "Không xảy ra",
                },
                code: `CONSUMER offset 0 message 94d744c7-... -> reserved stock for order 2
CONSUMER offset 1 message 94d744c7-... already processed, ignored
  stock_reservation: 1 row(s); processed_message: 1 row(s)`,
                takeaway: "At-least-once cộng inbox cho kết quả như đúng một lần",
              },
            ],
            conclusion: "**Kết luận:** outbox ở phía gửi và inbox ở phía nhận là một cặp. Thiếu một trong hai thì hoặc mất event, hoặc xử lý trùng.",
          },
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["Relay gửi lại → hai record cùng `message_id` → inbox insert lần hai được 0 dòng → bỏ qua → chỉ một reservation."],
          },
          quiz: {
            question: "Vì sao khoá chính của inbox nên là `(message_id, consumer)` chứ không chỉ `message_id`?",
            options: [
              "Để bảng nhỏ hơn",
              "Vì cùng một event được nhiều consumer xử lý độc lập, mỗi consumer cần đánh dấu riêng nếu dùng chung bảng",
              "Vì Kafka yêu cầu",
              "Để sắp xếp theo thứ tự",
            ],
            answer: 1,
            explain: "Nếu inventory và notification dùng chung bảng mà khoá chỉ là `message_id`, consumer xử lý sau sẽ tưởng event đã xong và bỏ qua. Mỗi service có database riêng thì không đụng nhau, nhưng ghi rõ `consumer` vẫn an toàn hơn.",
          },
        },
      ],
    },
    {
      id: "saga-isolation",
      scene: "saga-isolation",
      senior: true,
      title: "Phần 5: Isolation trong saga, saga treo, và TCC",
      intro: [
        "**Saga không có isolation xuyên các bước: mỗi local transaction commit ngay, nên service khác có thể đọc hoặc ghi trạng thái dở dang.**",
        "### Ba bất thường khi saga chạy đồng thời",
        "| Bất thường | Ví dụ |\n|---|---|\n| **Dirty read** | Saga A giữ 5 sản phẩm cuối; saga B thấy hết hàng và từ chối khách. A sau đó được bù, hàng trở lại kho, nhưng B đã từ chối dựa trên dữ liệu tạm thời. |\n| **Lost update** | Saga A đang bù bằng cách huỷ đơn; saga B cập nhật địa chỉ giao cùng lúc rồi ghi đè trạng thái. |\n| **Fuzzy read** | Một bước đọc số dư hai lần; saga khác đổi số dư ở giữa. |",
        "Không có lock xuyên service. Chặn bất thường bằng countermeasure (biện pháp phòng vệ) ở mức nghiệp vụ:",
        "- **Semantic lock**: đặt cờ như `PENDING` hoặc `CANCELLING` để bên đọc biết trạng thái chưa chắc chắn và từ chối, chờ hoặc xử lý khác. Ví dụ không cho sửa địa chỉ khi đơn đang `PENDING`.",
        "- **Commutative updates** (cập nhật giao hoán): chọn thao tác đổi thứ tự vẫn ra cùng kết quả, như `stock = stock - 2` và `stock = stock + 2` thay vì ghi `stock = 8`. Bù bằng cộng lại không ghi đè cập nhật của saga khác.",
        "- **Pessimistic view**: sắp thứ tự bước để giảm hậu quả dirty read. Ví dụ tăng số dư khả dụng ở bước retriable cuối, giảm số dư thì làm sớm.",
        "- **Reread value**: đọc lại trước khi ghi; nếu `version` đổi thì huỷ hoặc làm lại bước. Đây là optimistic lock áp lên saga.",
        "### Xử lý saga treo và timeout thanh toán",
        "Một service có thể không trả lời vì message mất hoặc service chết lâu. Saga khi đó có thể kẹt ở `CHARGING`, giữ hàng và để khách chờ.",
        "- Lưu **deadline** trong `saga_instance` và chạy job quét saga quá hạn.",
        "- Khi quá hạn, hỏi service kia trạng thái giao dịch, ví dụ Payment đã ghi giao dịch này chưa; rồi quyết định đi tiếp hay bù.",
        "- **Timeout thanh toán là chưa biết kết quả, không phải thất bại.** Nếu máy quẹt thẻ treo nhưng khách thấy đã bị trừ tiền, cửa hàng tra mã giao dịch trước khi thu lại hoặc huỷ đơn.",
        "- Nếu chưa hỏi được Payment, để đơn ở `PAYMENT_UNKNOWN`, hỏi lại và đối soát với cổng thanh toán theo `paymentId`. Chỉ nhả hàng và huỷ đơn khi biết chắc chưa thu, hoặc đã ghi nhận `paymentId` bị huỷ để từ chối lệnh thu đến muộn. Nếu phát hiện đã thu tiền, hoàn tiền và không mở lại đơn.",
        "- Đặt **TTL** riêng cho reservation trong Inventory; reservation tự nhả khi hết hạn mà chưa xác nhận, không phụ thuộc hoàn toàn vào orchestrator.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Saga không có isolation xuyên các bước vì mỗi local transaction commit ngay, nên service khác có thể đọc trạng thái tạm thời. Tôi dùng semantic lock, commutative updates hoặc đọc lại kèm `version` để hạn chế dirty read, lost update và fuzzy read. Saga treo cần deadline, job quét và hỏi lại service kia; timeout thanh toán là chưa biết kết quả, không phải thất bại. Reservation có TTL riêng để tự nhả nếu chưa xác nhận.",
      ],
      drill: {
        choices: ["Semantic lock", "Commutative updates", "Reread value", "Deadline và hỏi lại trạng thái"],
        items: [
          { q: "Khách sửa địa chỉ giao trong lúc đơn đang chờ thu tiền, rồi đơn bị huỷ và ghi đè thay đổi", a: "Semantic lock", why: "Đơn mang cờ `PENDING`, thao tác sửa địa chỉ bị từ chối hoặc xếp hàng tới khi đơn có trạng thái cuối." },
          { q: "Bước bù trả hàng ghi `stock = 10` (giá trị đọc lúc giữ hàng), xoá mất 3 sản phẩm saga khác vừa giữ", a: "Commutative updates", why: "Giữ hàng là `stock - n`, bù là `stock + n`. Thứ tự không còn quan trọng nên không ghi đè lẫn nhau." },
          { q: "Bước duyệt đơn cần chắc giá sản phẩm không đổi kể từ khi tạo đơn", a: "Reread value", why: "Đọc lại kèm `version`, khác thì huỷ hoặc làm lại bước. Giống optimistic lock." },
          { q: "Saga kẹt ở CHARGING 30 phút, Payment không gửi kết quả", a: "Deadline và hỏi lại trạng thái", why: "Job quét saga quá hạn, hỏi Payment theo paymentId, rồi đi tiếp hoặc bù. Chưa hỏi được thì giữ trạng thái chưa rõ, không coi là chưa thu." },
        ],
        summary: "Saga không có isolation, nên ta chặn bất thường bằng cờ trạng thái, phép cộng trừ đổi chỗ được, đọc lại kèm version, và deadline.",
      },
      takeaway: {
        lines: [
          "Saga thiếu I trong ACID: service khác thấy trạng thái dở dang.",
          "Chặn bằng semantic lock (`PENDING`), commutative updates (`+n`/`-n`), reread value (`version`); saga treo xử lý bằng deadline, hỏi lại trạng thái, TTL cho reservation. Timeout thanh toán là chưa biết kết quả.",
        ],
      },
      trap: {
        title: "Đặt isolation SERIALIZABLE cho saga",
        text: "Isolation level chỉ có tác dụng trong một transaction của một database. Saga gồm nhiều transaction ở nhiều database, nên SERIALIZABLE ở từng bước không chặn được dirty read giữa các bước. Phải dùng countermeasure ở mức nghiệp vụ.",
      },
      quiz: {
        question: "Saga A đang giữ hàng, saga B đọc thấy hết hàng và từ chối khách, rồi A bị bù. Đây là bất thường gì và chặn bằng gì phù hợp nhất?",
        options: [
          "Lost update, chặn bằng SERIALIZABLE",
          "Dirty read; chặn bằng semantic lock (reservation mang trạng thái chờ, B biết đó là hàng chưa chắc bán) hoặc pessimistic view",
          "Phantom read, chặn bằng index",
          "Không phải bất thường",
        ],
        answer: 1,
        explain: "B đọc dữ liệu chưa chắc chắn của saga khác: dirty read ở mức saga. Đánh dấu reservation là tạm thời giúp B biết có thể còn hàng sau một lúc, ví dụ báo \"đang có người giữ, thử lại sau\".",
      },
      parts: [
        {
          id: "tcc",
          senior: true,
          title: "TCC: Try, Confirm, Cancel",
          intro: [
            "**TCC (Try, Confirm, Cancel) là biến thể gần saga orchestration: service giữ tài nguyên trước, rồi xác nhận dùng hoặc huỷ giữ chỗ.** TCC thường gặp trong hệ thống thanh toán và framework như Seata.",
            "### Ví dụ: giữ trước 500.000đ",
            "| Thao tác | Tác dụng |\n|---|---|\n| **Try** | Kiểm tra và giữ chỗ, chưa dùng thật. Đóng băng 500.000đ làm số dư khả dụng giảm nhưng số dư thật chưa đổi. |\n| **Confirm** | Dùng phần đã giữ, chuyển 500.000đ đã đóng băng đi thật. |\n| **Cancel** | Nhả phần đã giữ. |",
            "### TCC khác saga ở đâu",
            "| Saga | TCC |\n|---|---|\n| Mỗi bước commit thay đổi thật ngay; bù sau nếu bước sau lỗi, nên service khác thấy trạng thái dở dang | Try chỉ giữ chỗ; thay đổi thật chỉ xảy ra ở Confirm, nên isolation tốt hơn, gần như có semantic lock sẵn |\n| Bù đảo tác dụng của bước đã commit | Mỗi service phải viết ba API và thêm cột dữ liệu cho phần đang giữ |",
            "### Hai bẫy của TCC",
            "- **Empty cancel (huỷ rỗng)**: Try timeout nên coordinator gửi Cancel, nhưng Try chưa từng tới. Cancel phải trả OK khi không có gì để nhả.",
            "- **Suspension (treo do yêu cầu đến muộn)**: Try tới sau Cancel vì mạng chậm. Service phải nhớ giao dịch đã cancel và từ chối Try đến muộn; nếu không, tài nguyên bị giữ mãi.",
            "Confirm và Cancel đều có thể retry, nên phải idempotent (lặp lại không đổi kết quả).",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> TCC chia thao tác thành Try để kiểm tra và giữ chỗ, Confirm để dùng tài nguyên, và Cancel để nhả chỗ. Khác saga ở chỗ thay đổi thật chỉ xảy ra khi Confirm, nên isolation tốt hơn, nhưng mỗi service phải cài ba API. Cancel phải chấp nhận empty cancel và ghi nhớ để từ chối Try đến muộn. Confirm và Cancel đều cần idempotent vì có thể retry.",
          ],
          cheat: [
            { name: "2PC / XA", one: "Prepare rồi commit, coordinator quyết", say: "Nhất quán mạnh nhưng blocking khi coordinator chết, và Kafka hay API ngoài không tham gia XA, nên em không dùng giữa các microservice." },
            { name: "Saga", one: "Local transaction, sai thì bù", say: "Mỗi bước commit thật rồi bù nếu bước sau lỗi. Nhất quán sau cùng, không có isolation nên em dùng trạng thái PENDING." },
            { name: "TCC", one: "Try giữ chỗ, Confirm dùng, Cancel nhả", say: "Giữ chỗ trước nên isolation tốt hơn saga, nhưng mỗi service phải có ba API và xử lý empty cancel, suspension." },
          ],
          quiz: {
            question: "Trong TCC, Cancel tới service trước khi Try (bị trễ mạng) tới. Service nên làm gì?",
            options: [
              "Cancel trả lỗi vì chưa có gì để huỷ, rồi xử lý Try bình thường",
              "Cancel trả OK và ghi nhớ giao dịch đã huỷ; Try đến sau thì bị từ chối",
              "Chờ Try tới rồi mới chạy Cancel",
              "Bỏ qua cả hai",
            ],
            answer: 1,
            explain: "Đó là empty cancel cộng suspension. Không ghi nhớ thì Try đến muộn sẽ giữ tài nguyên mà không bao giờ có Confirm hay Cancel nào nhả nó.",
          },
        },
      ],
    },
    {
      id: "choose-answer",
      scene: "choose-answer",
      title: "Phần 6: Chọn giải pháp và cách trả lời phỏng vấn",
      intro: [
        "**Chọn giải pháp giao dịch phân tán bằng cách bắt đầu từ ranh giới service và mức nhất quán nghiệp vụ cần có, rồi mới chọn cơ chế.**",
        "### Cách trả lời câu hỏi: đặt hàng chạm ba service thì làm sao đảm bảo nhất quán?",
        "1. **Kiểm tra có thật cần phân tán không**: nếu Order và Inventory luôn đi cùng nhau, có thể đặt trong một service và database rồi dùng `@Transactional`. Ranh giới service sai tạo ra nhiều saga không cần thiết.",
        "2. **Xác nhận nhất quán sau cùng có chấp nhận được không**: khách thấy đơn đang xử lý vài giây thường là bình thường. Nếu nghiệp vụ không chấp nhận được, cân nhắc gộp service.",
        "3. **Chọn cách điều phối saga**: orchestration cho nhiều bước, choreography cho hai hoặc ba bước. Nêu pivot và bước bù.",
        "4. **Dùng outbox cho mỗi lần ghi DB rồi gửi message**, kể cả trong orchestrator.",
        "5. **Làm consumer idempotent** ở mọi nơi nhận message, kể cả bước bù.",
        "6. **Nêu isolation và xử lý saga treo**: trạng thái `PENDING`, deadline, job quét và alert khi bước bù thất bại.",
        "Kết bằng số liệu hoặc trải nghiệm cụ thể nếu có; nếu chưa có thì nói rõ đã thử ở lab.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Trước hết kiểm tra xem Order và Inventory có thật cần nằm ở service riêng không; nếu không, một database với `@Transactional` đơn giản hơn. Nếu giữ ranh giới riêng, xác nhận nghiệp vụ chấp nhận nhất quán sau cùng rồi dùng saga, chọn orchestration hay choreography theo số bước và nêu pivot cùng bước bù. Dùng outbox cho từng lần ghi DB rồi gửi message, đồng thời làm consumer idempotent. Cuối cùng giải thích cách xử lý trạng thái dở dang và saga treo bằng trạng thái, deadline, job quét và alert.",
      ],
      drill: {
        choices: ["@Transactional một DB", "Saga + outbox", "2PC / XA", "Outbox (không cần saga)", "TCC"],
        items: [
          { q: "Lưu đơn và phát `OrderCreated` cho service email và báo cáo nghe, không ai cần bù", a: "Outbox (không cần saga)", why: "Chỉ một bước ghi DB rồi thông báo. Không có bước nào sau có thể làm đơn thất bại." },
          { q: "Đặt hàng qua Order, Inventory, Payment, mỗi service một database", a: "Saga + outbox", why: "Nhiều service, cần bù khi một bước thất bại, mỗi bước gửi message qua outbox." },
          { q: "Một ứng dụng nguyên khối cũ ghi vào hai database Oracle trong cùng một server ứng dụng, đã có JTA", a: "2PC / XA", why: "Cả hai bên hỗ trợ XA, cùng một nơi, đã có transaction manager. Ít thành phần mạng, chấp nhận được." },
          { q: "Tạo đơn và trừ kho, cả hai bảng nằm chung một database của một service", a: "@Transactional một DB", why: "Không có gì phân tán. Dùng transaction thường." },
          { q: "Chuyển tiền giữa hai ví ở hai service, không được để người khác thấy số dư tạm âm", a: "TCC", why: "Try đóng băng số tiền trước, Confirm mới chuyển thật, nên không ai thấy trạng thái dở như saga." },
        ],
        summary: "Không phân tán thì đừng phân tán. Một bước kèm thông báo: outbox. Nhiều service cần bù: saga + outbox. Cần giữ chỗ chặt: TCC. 2PC chỉ khi mọi bên hỗ trợ XA và nằm gần nhau.",
      },
      takeaway: {
        lines: [
          "Thứ tự trả lời: ranh giới service, nhất quán sau cùng, saga có pivot và bù, outbox, consumer idempotent, isolation và treo.",
        ],
      },
      trap: {
        title: "Nhảy thẳng vào framework",
        text: "Trả lời \"em dùng Seata\" hoặc \"em dùng Temporal\" mà không nói vì sao cần saga, bước nào là pivot, event có thể trùng thì xử lý thế nào, là dấu hiệu chỉ biết tên công cụ. Framework là chi tiết sau cùng.",
      },
      quiz: {
        question: "Service chỉ cần lưu đơn và báo cho service email gửi thư xác nhận. Giải pháp vừa đủ là gì?",
        options: [
          "Saga orchestration với bước bù gửi email huỷ",
          "2PC giữa DB và Kafka",
          "Outbox cho event OrderCreated, consumer email idempotent",
          "Gửi Kafka trong @Transactional",
        ],
        answer: 2,
        explain: "Không có bước nào sau có thể làm đơn thất bại nên không cần bù. Vấn đề duy nhất là dual write, outbox giải quyết; email phải idempotent để không gửi hai thư.",
      },
    },
  ],
  modelAnswer:
    "Dạ, `@Transactional` chỉ bao được một database, nên khi đặt hàng chạm Order, Inventory và Payment ở ba service thì em không có transaction chung. 2PC làm được về lý thuyết nhưng blocking khi coordinator chết, giữ lock lâu, và Kafka hay cổng thanh toán không tham gia XA, nên em dùng saga. Mỗi bước commit local: tạo đơn PENDING, giữ hàng, rồi thu tiền là bước pivot; thu tiền bị từ chối rõ ràng thì bù ngược lại, nhả hàng và huỷ đơn có lý do. Thu tiền timeout là chưa biết kết quả: em hỏi lại cổng theo paymentId và đối soát, chỉ huỷ khi chắc chưa thu, còn tiền đã thu thì hoàn. Bước không bù được như gửi email em đặt sau pivot. Bước bù phải idempotent và retry tới khi xong, lỗi mãi thì alert để xử lý tay. Mỗi bước \"ghi DB rồi gửi message\" em dùng transactional outbox: ghi event vào bảng outbox cùng transaction, relay gửi lên Kafka với key là orderId để giữ thứ tự. Em đã thử kill -9 relay sau khi gửi mà chưa kịp đánh dấu, khởi động lại thì nó gửi lần hai cùng message_id, nên consumer dùng bảng inbox có khoá chính message_id, bản thứ hai bị bỏ qua. Vì saga không có isolation, em dùng trạng thái PENDING làm semantic lock, cập nhật kho kiểu cộng trừ, và có deadline cùng job quét saga treo.",
  cards: [
    { q: "Vì sao `@Transactional` không đủ khi đặt hàng chạm ba service?", a: "Nó chỉ bao một connection tới một database. Ba service có ba database, mỗi cái commit riêng." },
    { q: "Dual write là gì, hỏng thế nào?", a: "Ghi DB rồi gửi Kafka không chung transaction. Send trong transaction rồi rollback: event ma. Commit rồi crash trước send: mất event." },
    { q: "2PC chạy thế nào?", a: "Pha prepare: participant ghi đủ để commit, giữ lock, bỏ phiếu. Pha 2: coordinator quyết commit nếu mọi bên YES, ngược lại rollback." },
    { q: "Vì sao 2PC ít dùng trong microservices?", a: "Blocking khi coordinator chết (participant in-doubt giữ lock), coordinator là nút cổ chai, Kafka và API ngoài không hỗ trợ XA, buộc chặt các service." },
    { q: "Choreography khác orchestration?", a: "Choreography: service nghe event và phản ứng, luồng rải rác. Orchestration: một state machine ra lệnh, luồng ở một chỗ, dễ theo dõi." },
    { q: "Pivot transaction là gì?", a: "Bước không quay lại: thành công thì saga đi tới cùng, chỉ retry các bước sau; thất bại thì bù các bước trước. Thường là thu tiền." },
    { q: "Bước bù thất bại thì sao?", a: "Không có bù cho bù. Bước bù retry tới khi xong, idempotent, chịu được bước gốc chưa xảy ra; lỗi mãi thì trạng thái chờ người xử lý kèm alert." },
    { q: "Outbox đảm bảo gì?", a: "Event gửi ít nhất một lần khi và chỉ khi transaction nghiệp vụ commit. Có thể trùng (relay chết sau send trước khi đánh dấu), nên consumer phải idempotent." },
    { q: "Polling relay hay CDC?", a: "Polling: dễ, chỉ cần DB, nhưng trễ theo chu kỳ và tải DB. CDC (Debezium đọc WAL/binlog): trễ thấp, không query, thêm Kafka Connect phải vận hành." },
    { q: "Giữ thứ tự event của một đơn qua outbox thế nào?", a: "Key là aggregate_id để cùng partition, relay gửi tuần tự và chờ ack, không để nhiều relay xử lý cùng aggregate song song." },
    { q: "Saga thiếu tính chất nào của ACID, chặn ra sao?", a: "Thiếu isolation. Dùng semantic lock (PENDING), commutative updates (+n/-n), pessimistic view, reread value (version)." },
    { q: "TCC khác saga?", a: "Try chỉ giữ chỗ, Confirm mới dùng thật, Cancel nhả. Isolation tốt hơn nhưng ba API mỗi service, phải xử lý empty cancel và Try đến sau Cancel." },
    { q: "Lệnh thu tiền timeout thì saga làm gì?", a: "Timeout là chưa biết kết quả, không phải chưa thu. Hỏi lại cổng theo paymentId và đối soát; chỉ huỷ khi chắc chưa thu hoặc đã ghi \"paymentId bị huỷ\" để lệnh muộn bị từ chối; tiền đã thu thì hoàn." },
  ],
};
