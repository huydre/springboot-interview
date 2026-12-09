import timeline from "../timelines/kafka.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Outputs from Kafka 3.9.1 via Testcontainers, kafka-clients 3.9.2 and Spring Kafka 3.3 on JDK 21; see study note 03.11.
// Retry/DLT and RabbitMQ are described, not run.
// auto.offset.reset, --reset-offsets and --describe ran with the CLI tools in the apache/kafka:3.9.1 Docker image.
// Manual ack, nack and the poison-pill runs used a standalone KafkaMessageListenerContainer (Spring Kafka 3.3.16, no Boot) against that broker.
// "Why Kafka is fast" and async send() are described, not measured.
// The no-commit re-read check (earliest vs latest) ran with kafka-console-consumer.sh in apache/kafka:3.9.1. The processed_event SQL
// (UNIQUE error in a failed transaction vs ON CONFLICT DO NOTHING) ran on PostgreSQL 16.15 with psql; no Kafka consumer was wired to it.
// Retention, compaction and transactions are described from the Kafka docs, not run.
export const kafka: Lesson = {
  slug: "kafka",
  crumb: "Kafka Basics",
  videoDir: "/videos/kafka-basics",
  // Per-scene clips cut by `video-kit/pipeline.py kafka-video publish`, which also rewrites videoVersion.
  videoVersion: "ca053f25",
  scenes: timeline as Scene[],
  title: "Kafka Basics",
  subtitle:
    "Topic, partition, offset, vì sao Kafka nhanh, thứ tự theo key, consumer group, auto.offset.reset và replay, commit offset, manual ack, delivery semantics, producer an toàn, send() bất đồng bộ, idempotent consumer, retry, DLT và poison pill, consumer lag, Kafka với RabbitMQ, transactional outbox.",
  openingQuiz: {
    question: "Topic có 4 partition, scale service lên 6 pod cùng group.id. Chuyện gì xảy ra?",
    options: ["6 pod chia đều message", "4 pod mỗi pod 1 partition, 2 pod ngồi chơi", "Kafka tự tạo thêm 2 partition", "Lỗi khởi động"],
    answer: 1,
    explain: "Đã chạy 6 consumer: consumer-4 và consumer-5 nhận []. Mỗi partition chỉ giao cho đúng 1 consumer trong group.",
  },
  roadmap: [
    "Chặng 1: topic, partition, offset, thứ tự theo key, consumer group.",
    "Chặng 2: commit offset, delivery semantics, producer an toàn, idempotent consumer.",
    "Chặng 3: retry và DLT, Kafka với RabbitMQ, transactional outbox.",
  ],
  sections: [
    {
      id: "log",
      title: "Phần 1: Topic, partition, offset",
      scene: "log",
      intro: [
        "**Kafka là log (sổ ghi sự kiện) chỉ ghi thêm, giữ message (bản tin) sau khi đọc để nhiều consumer group (nhóm bên đọc) đọc độc lập và đọc lại lịch sử.**",
        "### Ví dụ: một luồng đơn hàng",
        "```text\nTopic: orders\nPartition: một log con của orders\nOffset: vị trí của message trong partition đó",
        "- **Producer** (bên gửi) ghi message vào **topic** (tên luồng sự kiện).",
        "- **Partition** (phần log con): có thứ tự riêng và là đơn vị chạy song song.",
        "- **Offset** (số thứ tự): xác định vị trí trong một partition, không phải toàn topic.",
        "Hình dung một cuốn sổ chỉ viết thêm vào trang cuối: đọc xong không ai xé trang, mỗi người tự kẹp đánh dấu vị trí mình đọc.",
        "### Message được giữ và đọc thế nào?",
        "- **Retention** (chính sách giữ dữ liệu) mặc định là 7 ngày: message vẫn còn dù đã có người đọc, nên nhiều group đọc độc lập và **replay** (đọc lại) được.",
        "- **Broker** (máy chủ Kafka): Kafka chạy trên nhiều broker; partition được chép giữa các broker như phần con bên dưới giải thích.",
        "- **Consumer** (bên đọc) chủ động **poll** (hỏi broker xin message mới), không chờ broker tự đẩy message.",
        "- **Committed offset** (vị trí đã lưu của group) nằm trong topic nội bộ `__consumer_offsets`, giúp group nhớ đã đọc tới đâu.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Kafka là log chỉ ghi thêm, không phải queue xoá message sau khi đọc. Topic được chia thành partition, mỗi partition có thứ tự riêng và dùng offset để đánh dấu vị trí. Consumer chủ động poll và lưu committed offset trong `__consumer_offsets`. Message còn tới hết retention nên nhiều group có thể đọc độc lập và replay.",
      ],
      quiz: {
        question: "Khác biệt lớn nhất giữa Kafka và một queue truyền thống?",
        options: ["Kafka nhanh hơn", "Message vẫn còn sau khi đọc tới hết retention, nhiều group đọc độc lập và replay được", "Kafka không có thứ tự", "Kafka chỉ dùng cho log"],
        answer: 1,
        explain: "Queue truyền thống xoá message sau khi consumer ack.",
      },
      parts: [
        {
          id: "kafka-replication",
          title: "Broker, replica và ISR",
          intro: [
            "**Replication (sao chép) giữ nhiều bản của mỗi partition trên các broker khác nhau để tránh mất dữ liệu khi một broker chết.**",
            "### Ví dụ: replica trên nhiều broker",
            "```text\nPartition orders-0\nBroker A: leader\nBroker B: follower, chép dữ liệu từ leader",
            "Partition là log con có thứ tự. Nếu chỉ nằm trên một broker, broker đó chết có thể làm mất dữ liệu; Kafka giữ nhiều **replica** (bản sao) trên broker khác nhau.",
            "| Vai trò | Công việc |\n|---|---|\n| **Leader** (bản sao chính) | Producer ghi vào và consumer đọc từ replica này |\n| **Follower** (bản sao theo sau) | Liên tục chép dữ liệu từ leader |",
            "### Khi leader chết",
            "- **In-sync** (theo kịp): replica đang theo kịp leader.",
            "- **ISR** (in-sync replicas, tập replica theo kịp leader): Kafka chọn leader mới trong tập này vì các bản sao đó có đủ dữ liệu.",
            "- Follower tụt lại có thể thiếu message cuối, nên không được chọn làm leader mới.",
            "- Replica và ISR còn được dùng để giải thích **ack** (xác nhận ghi dữ liệu) qua cấu hình `acks` (Phần 5).",
          ],
          quiz: {
            question: "Broker giữ leader của một partition bị chết. Kafka chọn leader mới từ đâu, và vì sao?",
            options: [
              "Từ ISR, vì chỉ các replica đang theo kịp leader chắc chắn có đủ dữ liệu",
              "Từ bất kỳ broker nào còn sống, cho nhanh",
              "Từ consumer có committed offset lớn nhất",
              "Không chọn, partition ngừng nhận message",
            ],
            answer: 0,
            explain: "Một follower tụt lại phía sau thiếu các message cuối. Chọn nó làm leader sẽ làm mất các message đó, nên Kafka chỉ chọn trong ISR.",
          },
        },
        {
          id: "kafka-fast",
          senior: true,
          title: "Vì sao Kafka nhanh dù ghi xuống đĩa",
          intro: [
            "**Kafka đạt throughput (lượng dữ liệu mỗi đơn vị thời gian) cao nhờ ghi tuần tự, page cache (RAM do OS quản lý) và giảm chi phí truyền dữ liệu dù lưu log trên đĩa.**",
            "### Ví dụ: đường đi của batch (lô message)",
            "```text\nProducer gom và nén batch\nBroker ghi batch vào cuối file log, dữ liệu nằm trong page cache\nConsumer fetch batch từ broker",
            "Đĩa chậm hơn RAM, nhưng cách Kafka dùng đĩa tránh nhiều chi phí của một queue ngây thơ. Đây là câu hỏi thường gặp khi phỏng vấn.",
            "### Ghi nối đuôi",
            "- Mỗi partition gồm các **segment** (file log con); message mới luôn ghi cuối file, nên đĩa làm việc tuần tự thay vì ngẫu nhiên.",
            "- Không update hay delete từng message; hết retention thì xoá nguyên segment cũ.",
            "### Page cache của OS",
            "- **Page cache** (vùng RAM do OS quản lý) giữ dữ liệu vừa ghi; consumer đọc gần đuôi log thường đọc từ RAM.",
            "- Broker không tự cache message trong **heap JVM** (vùng nhớ object Java). Heap nhỏ giúp **GC** (thu gom bộ nhớ) nhẹ hơn; restart process broker không xoá page cache của OS.",
            "### Zero-copy",
            "```java\nfileChannel.transferTo(position, count, socketChannel);",
            "- **Zero-copy** (tránh copy qua bộ nhớ process): OS dùng `sendfile`, Java dùng `FileChannel.transferTo` để gửi dữ liệu từ page cache ra socket.",
            "- Bật **TLS** (mã hoá kết nối) thì mất lợi thế này vì dữ liệu phải được mã hoá bên trong process.",
            "### Batching và nén",
            "```text\nbatch.size: giới hạn batch producer gom\nlinger.ms: thời gian chờ gom thêm message\ncompression.type: lz4 hoặc zstd",
            "- **Batching** (gom nhiều message): producer gửi batch, broker thường giữ nguyên batch đã nén, consumer fetch cả batch.",
            "- Gom batch giảm số request mạng; nén batch giảm số byte.",
            "### Partition để chạy song song",
            "- Chia topic thành nhiều partition cho nhiều broker và consumer chạy song song.",
            "- Bốn kỹ thuật đầu né chi phí ghi, xoá và copy; partition cho phép chạy song song.",
            "| Queue ngây thơ | Cách Kafka tránh chi phí |\n|---|---|\n| Ghi vào vị trí ngẫu nhiên | Ghi nối đuôi file |\n| Xoá từng message sau khi đọc | Xoá nguyên segment khi hết retention |\n| Copy dữ liệu nhiều lần trong bộ nhớ ứng dụng | Page cache và zero-copy |",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Ghi nối đuôi → đĩa làm việc tuần tự. Page cache → đọc message mới từ RAM. Zero-copy → gửi ra mạng không qua heap. Batch và nén → ít request, ít byte.",
            ],
          },
          quiz: {
            question: "Máy broker có 64 GB RAM, nhưng heap JVM của broker thường chỉ vài GB. Vì sao?",
            options: [
              "Vì Kafka không cần RAM",
              "Vì broker dựa vào page cache của OS để cache dữ liệu log; để RAM cho OS, heap nhỏ thì GC nhẹ",
              "Vì JVM không dùng được quá vài GB",
              "Vì message bị nén nên không cần RAM",
            ],
            answer: 1,
            explain: "Dữ liệu log nằm trong page cache do OS quản lý, ngoài heap. Heap lớn không giúp đọc nhanh hơn mà chỉ làm GC nặng hơn.",
          },
        },
        {
          id: "kafka-retention",
          title: "Retention và compaction: Kafka giữ message bao lâu",
          intro: [
            "**Retention (giữ dữ liệu) và compaction (dọn bản cũ cùng key, tức khoá message) quyết định Kafka giữ lịch sử hay giá trị mới nhất.**",
            "### Ví dụ: giữ hồ sơ mới nhất",
            "```text\ncleanup.policy=compact\nCác lần ghi: u1=A, u2=B, u1=C\nMục tiêu: giữ giá trị mới nhất u1=C và u2=B",
            "Hồ sơ người dùng hoặc trạng thái đơn có thể chỉ cần **giá trị mới nhất của mỗi key**, không cần toàn lịch sử. Mỗi topic có `cleanup.policy` để broker biết cách dọn log.",
            "### Segment và offset",
            "- **Segment** (file log con của partition): retention dọn nguyên segment, không xoá từng message.",
            "- Segment đang ghi (**active**) chưa bị xoá, nên message có thể sống lâu hơn `retention.ms` một chút.",
            "- Compaction giữ offset gốc của message còn lại; vì vậy offset có thể có khoảng trống.",
            "### Xoá key bằng tombstone",
            "```text\nkey=u7, value=null",
            "- **Tombstone** (message có value null) báo broker xoá key đó khi compaction chạy.",
            "- Broker giữ tombstone thêm `delete.retention.ms` (mặc định 24 giờ) để consumer kịp thấy, rồi mới dọn.",
            "| Chính sách | Cách dọn | Cấu hình |\n|---|---|---|\n| `delete` (mặc định) | Dọn message cũ | Quá `retention.ms` (mặc định 7 ngày) hoặc partition vượt `retention.bytes` (mặc định không giới hạn) |\n| `compact` | Dọn dần các bản cũ hơn của cùng key, giữ giá trị mới nhất | Mọi message phải có key |",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Kafka có thể dọn log theo thời gian hoặc dung lượng với `delete`, hoặc compact để giữ bản mới nhất của mỗi key. Broker dọn theo segment nên message có thể tồn tại lâu hơn mốc retention một chút. Compaction giữ nguyên offset nên log có thể có khoảng trống. Muốn xoá key, producer gửi tombstone có value null; topic compact phải có key trên mọi message.", 
          ],
          predict: {
            question: "Topic `user-profile` dùng `compact`, nhận lần lượt `u1=A`, `u2=B`, `u1=C`. Sau khi broker dọn xong, consumer mới đọc từ đầu chắc chắn thấy gì?",
            options: [
              "Cả ba message vì chưa hết 7 ngày",
              "Ít nhất `u2=B` và `u1=C`: mỗi key còn giá trị mới nhất",
              "Chỉ `u1=C`, vì key cuối cùng ghi đè hết",
              "Không còn gì, compaction xoá hết",
            ],
            answer: 1,
            explain: "Compaction giữ tối thiểu bản mới nhất của mỗi key. Thời điểm dọn là việc của broker nên bản cũ như `u1=A` có thể còn một lúc.",
          },
          widgetTitle: "Hai chính sách dọn log",
          compare: [
            way(
              "cleanup.policy=delete",
              `kafka-topics.sh --bootstrap-server localhost:9092 --create --topic order-events \\
  --config cleanup.policy=delete --config retention.ms=604800000`,
              [
                ask("Key `u1` được ghi 3 lần, đọc lại từ đầu", ok("Còn đủ lịch sử cả 3 lần ghi trong thời hạn retention; quá hạn thì mất hết, kể cả bản mới nhất.")),
                ask("Cần giá trị hiện tại của `u1` sau vài tháng", bad("Không có gì bảo đảm: bản mới nhất cũng bị xoá khi quá hạn.")),
              ],
              "Hợp với luồng sự kiện: ai đọc cũng chỉ cần các sự kiện gần đây.",
            ),
            way(
              "cleanup.policy=compact",
              `kafka-topics.sh --bootstrap-server localhost:9092 --create --topic user-profile \\
  --config cleanup.policy=compact --config delete.retention.ms=86400000`,
              [
                ask("Key `u1` được ghi 3 lần, đọc lại từ đầu", ok("Luôn còn bản mới nhất của `u1`, không cần retention theo thời gian.")),
                ask("Xoá hẳn `u1`", ok("Gửi message key `u1` với value null (tombstone); sau `delete.retention.ms` key biến mất khỏi log.")),
                ask("Cần lịch sử đầy đủ mọi lần đổi", bad("Bản cũ bị dọn, không còn lịch sử.")),
              ],
              "Hợp với trạng thái hiện tại theo key: changelog, bảng tham chiếu. Topic `__consumer_offsets` của Kafka cũng là topic compact.",
            ),
          ],
          takeaway: {
            lines: [
              "Luồng sự kiện cần lịch sử gần đây thì `delete`; trạng thái mới nhất theo key thì `compact`. Xoá một key trong topic compact bằng tombstone (value null).",
            ],
          },
          quiz: {
            question: "Topic compact chứa hồ sơ người dùng theo `userId`. Muốn xoá hẳn người dùng `u7` khỏi topic thì làm gì?",
            options: [
              "Gửi message key `u7` với value null (tombstone)",
              "Gửi message key `u7` với value rỗng `\"\"`",
              "Chờ 7 ngày retention",
              "Xoá offset của `u7`",
            ],
            answer: 0,
            explain: "Tombstone là message có value null. Compaction coi đó là lệnh xoá key và giữ thêm `delete.retention.ms` cho consumer kịp thấy. Value rỗng vẫn là một giá trị bình thường.",
          },
        },
      ],
    },
    {
      id: "ordering",
      title: "Phần 2: Thứ tự chỉ trong một partition",
      scene: "order",
      intro: [
        "**Kafka giữ thứ tự trong một partition; cùng key (khoá của message) được gửi vào cùng partition để giữ thứ tự các event liên quan.**",
        "### Ví dụ: trạng thái của một đơn",
        "```text\nkey=orderId\nCREATED → PAID → SHIPPED\nCùng key: cùng partition",
        "Producer chọn partition bằng `hash(key) % số partition`. Vì vậy, dùng `orderId` làm key sẽ đưa các event của một đơn vào cùng partition.",
        "### Bẫy hay gặp",
        "- **Gửi không có key**: event cùng đơn có thể rải ra nhiều partition; `PAID` có thể được xử lý trước `CREATED`.",
        "- **Tăng số partition của topic đang chạy**: mapping key thay đổi; message mới có thể sang partition khác message cũ.",
        "- **Key nóng** (key nhận quá nhiều event): dồn tải vào một partition và làm partition đó quá tải.",
        "- **Nhầm thứ tự partition với thứ tự toàn topic**: Kafka không có thứ tự chung giữa các partition.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Kafka chỉ bảo đảm thứ tự trong từng partition. Producer chọn partition theo key, nên các event cùng key luôn vào cùng partition. Với đơn hàng, dùng `orderId` để giữ thứ tự `CREATED`, `PAID`, rồi `SHIPPED`. Không gửi thiếu key hoặc tăng số partition tuỳ tiện nếu cần giữ thứ tự theo key.",
      ],
      board: {
        title: "Cùng key thì cùng partition, nên giữ thứ tự",
        highlight: "cùng partition",
        chips: ["Thứ tự chỉ có trong một partition"],
        cards: [
          {
            title: "Chọn partition theo key",
            diagram: {
              kind: "pipe",
              from: "Event có key = orderId",
              via: "hash(key) % số partition",
              to: "Cùng một partition",
              skipped: ["Gửi không có key"],
              skippedLabel: "Bẫy",
            },
            notes: ["`CREATED`, `PAID`, `SHIPPED` của một đơn vào cùng partition nên đúng thứ tự.", "Tăng số partition của topic đang chạy làm đổi mapping key."],
            takeaway: "Muốn đúng thứ tự theo đơn thì dùng orderId làm key",
          },
        ],
        conclusion: "**Kết luận:** Kafka chỉ bảo đảm thứ tự trong một partition, nên chọn key đúng.",
      },
      predict: {
        question: "Gửi xen kẽ 5 key (A, B, C, D, E), mỗi key 4 message, vào topic 4 partition. Đọc lại thì thứ tự thế nào?",
        options: [
          "Giữ nguyên thứ tự gửi của toàn bộ 20 message",
          "Thứ tự toàn cục mất, nhưng mỗi key vẫn đúng thứ tự",
          "Mất cả thứ tự toàn cục lẫn thứ tự theo key",
          "Ngẫu nhiên mỗi lần đọc",
        ],
        answer: 1,
        explain: "Cùng key vào cùng partition, và trong một partition thứ tự được giữ. Giữa các partition thì không có thứ tự chung.",
      },
      widget: "kafka-ordering",
      widgetTitle: "Gửi xen kẽ, nhận theo partition",
      after: [
        "Đã chạy 5 key gửi xen kẽ vào topic 4 partition: thứ tự toàn cục mất, thứ tự theo từng key giữ nguyên.",
      ],
      quiz: {
        question: "Vì sao không nên tăng số partition của topic đang chạy một cách tuỳ tiện?",
        options: ["Vì Kafka cấm", "Công thức hash % N đổi nên key cũ có thể sang partition khác, mất thứ tự giữa message cũ và mới của cùng key", "Vì tốn ổ đĩa", "Vì consumer phải restart"],
        answer: 1,
        explain: "Chọn số partition dư từ đầu.",
      },
    },
    {
      id: "group",
      title: "Phần 3: Consumer group",
      scene: "group",
      intro: [
        "**Consumer group chia partition cho các consumer cùng group, mỗi partition chỉ giao cho một consumer để đọc song song mà vẫn giữ thứ tự trong partition.**",
        "### Ví dụ: hai service cùng nhận event",
        "```text\nTopic orders: partition 0, 1, 2\nGroup billing: consumer chia nhau partition\nGroup notification: đọc độc lập, có offset riêng",
        "- **`group.id`** định danh group; consumer cùng group chia nhau các partition.",
        "- Mỗi partition có đúng một consumer đọc trong group, nên thứ tự partition được giữ.",
        "- Group khác nhau có offset riêng: `billing` và `notification` đều nhận đủ event.",
        "### Số consumer, rebalance và thời gian xử lý",
        "- **Rebalance** (chia lại partition): xảy ra khi consumer vào hoặc rời group.",
        "- Số consumer có ích tối đa bằng số partition; muốn tăng song song thì tăng partition.",
        "- Nếu xử lý batch lâu hơn `max.poll.interval.ms` (mặc định 5 phút), consumer bị coi là chết, group rebalance và message có thể được xử lý lại.",
        "- Spring Kafka `concurrency = 3` tạo 3 consumer trong cùng group.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Consumer cùng `group.id` chia nhau các partition, mỗi partition chỉ có một consumer trong group. Các group khác nhau đọc độc lập với offset riêng, nên nhiều service đều nhận đủ event. Consumer vào hoặc rời group gây rebalance. Số consumer có ích không vượt quá số partition; xử lý batch quá `max.poll.interval.ms` cũng có thể dẫn tới rebalance và xử lý lại.",
      ],
      board: {
        title: "Mỗi partition đúng một consumer trong group",
        highlight: "đúng một consumer",
        chips: ["Group khác nhau đọc độc lập"],
        cards: [
          {
            title: "Chia partition trong group",
            diagram: {
              kind: "hub",
              inputs: [{ label: "partition 0" }, { label: "partition 1" }, { label: "partition 2" }],
              center: "Group billing",
              rulesTitle: "Luật của group",
              rules: ["Mỗi partition đúng 1 consumer", "Consumer vào hoặc ra: rebalance", "Consumer có ích tối đa = số partition"],
            },
            notes: ["`billing` và `notification` là hai group nên đều nhận đủ event, offset riêng.", "Xử lý batch lâu hơn `max.poll.interval.ms` bị coi là chết và gây rebalance."],
            takeaway: "Muốn song song hơn thì tăng partition",
          },
        ],
        conclusion: "**Kết luận:** partition là đơn vị song song, và group quyết định ai đọc partition nào.",
      },
      widget: "consumer-group",
      predict: {
        question: "Topic có 4 partition. Chạy **6 consumer** cùng `group.id`. Chuyện gì xảy ra?",
        options: [
          "Cả 6 consumer cùng chia việc, nhanh hơn 4 consumer",
          "4 consumer mỗi người một partition, 2 consumer ngồi chơi",
          "Kafka từ chối 2 consumer thừa",
          "Mỗi partition được 2 consumer đọc chung",
        ],
        answer: 1,
        explain: "Mỗi partition chỉ giao cho đúng 1 consumer trong group, nên số consumer có ích tối đa bằng số partition.",
      },
      widgetTitle: "Số consumer so với số partition",
      quiz: {
        question: "Muốn một event tới cả service billing và service email?",
        options: ["Gửi 2 lần", "Cho hai service khác group.id, mỗi group có offset riêng nên đều nhận đủ", "Dùng chung group.id", "Không làm được"],
        answer: 1,
        explain: "Đây là điểm khác lớn với queue truyền thống.",
      },
      parts: [
        {
          id: "kafka-sim",
          title: "Mô phỏng: key, partition, consumer group và lag",
          intro: [
            "**Mô phỏng cho thấy cách key chọn partition, group chia consumer và lag (lượng message còn tồn) tăng khi consumer xử lý chậm.**",
            "### Cách chạy thử",
            "- Chọn partition cho message có key bằng `(murmur2(key) & 0x7fffffff) % số partition`.",
            "Đã chạy thử: đối chiếu với `Utils.murmur2` của kafka-clients 3.9.2 trên cùng key, gồm key tiếng Việt có dấu, khớp từng giá trị.",
            "- Partition được chia cho consumer theo `RangeAssignor`.",
            "- Gửi cùng key nhiều lần, thêm consumer vượt số partition, rồi bật consumer chậm để xem lag.",
          ],
          widget: "kafka-sim",
          widgetTitle: "Gửi message, thêm bớt consumer, xem rebalance và lag",
          after: [
            "Cùng key luôn vào cùng partition, nên thứ tự các message của một key được giữ. Đổi số partition thì công thức ra kết quả khác: key cũ có thể sang partition mới, đó là lý do tăng partition làm vỡ thứ tự theo key.",
            "Consumer nhiều hơn partition thì phần dư ngồi không. Muốn đọc song song hơn phải tăng partition, không phải thêm consumer.",
            "Mỗi lần thêm hoặc bớt consumer là một lần rebalance: các partition bị thu lại rồi chia lại, trong lúc đó group không đọc.",
          ],
          takeaway: { lines: ["Số consumer làm việc thật = min(số consumer, số partition).", "Lag tăng đều ở một partition: consumer của partition đó chậm, không phải cả group chậm."] },
          quiz: {
            question: "Topic có 4 partition, group có 6 consumer. Bao nhiêu consumer thực sự nhận message?",
            options: ["6", "4", "2", "Tuỳ số message"],
            answer: 1,
            explain: "Mỗi partition chỉ giao cho một consumer trong group, nên tối đa 4 consumer có việc, 2 consumer còn lại rảnh.",
          },
        },
        {
          id: "offset-reset",
          title: "auto.offset.reset và cách đọc lại (replay)",
          intro: [
            "**`auto.offset.reset` chỉ chọn vị trí bắt đầu khi group không có committed offset hợp lệ cho partition.**",
            "### Ví dụ: group mới bỏ qua dữ liệu cũ",
            "Topic `orders` đã có 6 đơn. Team deploy service mới với group `g-latest`, không cấu hình gì thêm; service chạy không lỗi nhưng không xử lý đơn nào.",
            "### Đặt điểm bắt đầu cho group mới",
            "```text\nspring.kafka.consumer.auto-offset-reset=earliest",
            "Group nhớ vị trí bằng **committed offset**. Group mới chưa commit, nên cần biết bắt đầu đọc ở đâu; ví dụ trên xảy ra vì mặc định là `latest`.",
            "| Giá trị | Vị trí bắt đầu khi không có offset hợp lệ |\n|---|---|\n| `latest` | Cuối log, chỉ đọc message gửi sau khi group vào; mặc định kafka-clients và Spring Boot không đổi mặc định này |\n| `earliest` | Message cũ nhất còn giữ |\n| `none` | Ném exception, buộc ứng dụng tự quyết |",
            "Đã chạy thử: với `none`, nhận `NoOffsetForPartitionException: Undefined offset with no reset policy`.",
            "### Khi cấu hình được áp dụng lại",
            "- Cấu hình chỉ áp dụng khi group chưa có committed offset cho partition, hoặc offset cũ không còn hợp lệ, ví dụ message đã bị xoá theo retention.",
            "- Offset của group không còn consumer nào bị xoá sau `offsets.retention.minutes` (mặc định 7 ngày). Nếu service dừng lâu hơn, khi bật lại `auto.offset.reset` được áp dụng.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> `auto.offset.reset` không reset group đang có committed offset hợp lệ. Nó chỉ chọn điểm bắt đầu cho partition chưa có offset hoặc offset không còn hợp lệ. `latest` bắt đầu ở cuối log, còn `earliest` bắt đầu từ message cũ nhất còn giữ. Nếu offset của group bị xoá sau thời gian retention, cấu hình này lại quyết định cách đọc.", 
          ],
          predict: {
            question: "Topic `orders` đã có 6 message. Group mới `g-latest` không cấu hình gì, group mới `g-early` đặt `auto.offset.reset=earliest`. Mỗi group đọc được bao nhiêu message?",
            options: ["6 và 6", "0 và 6", "6 và 0", "0 và 0"],
            answer: 1,
            explain: "Đã chạy: `g-latest` in `Processed a total of 0 messages`, `g-early` đọc đủ 6. Mặc định `latest` bắt đầu từ cuối log nên bỏ qua mọi thứ gửi trước đó.",
          },
          widgetTitle: "Muốn group đọc lại từ đầu",
          compare: [
            way(
              "Đổi auto.offset.reset",
              `# group g-latest đã commit offset, giờ đổi cấu hình rồi chạy lại
spring.kafka.consumer.auto-offset-reset=earliest`,
              [
                ask("Group đã có committed offset", bad("Đã chạy: sau khi gửi thêm `o7..o10`, `g-latest` với `earliest` chỉ nhận 4 message mới, không đọc lại 6 message cũ. Group đã có offset nên cấu hình này bị bỏ qua.")),
              ],
              "Chỉ có tác dụng với group chưa có offset. Không phải công cụ để replay.",
            ),
            way(
              "Reset offset của group",
              `# 1. Dừng mọi consumer của group
# 2. Xem trước (không có --execute thì chỉ in kế hoạch)
kafka-consumer-groups.sh --bootstrap-server localhost:9092 \\
  --group g-early --topic orders --reset-offsets --to-earliest
# 3. Chạy thật
kafka-consumer-groups.sh ... --reset-offsets --to-earliest --execute
# khác: --to-offset 42, --to-datetime 2026-11-22T09:00:00.000, --shift-by -100`,
              [
                ask("Chạy `--execute` khi consumer còn đang chạy", bad("Đã chạy: `Error: Assignments can only be reset if the group 'g-early' is inactive, but the current state is Stable.`")),
                ask("Dừng consumer rồi chạy `--to-earliest --execute`", ok("Đã chạy: `NEW-OFFSET` về `0` ở cả 2 partition. Bật consumer lên, group đọc lại đủ 10 message `o1..o10`.")),
              ],
              "Đổi chính committed offset của group, nên lần chạy sau đọc lại đúng từ chỗ muốn.",
            ),
          ],
          after: [
            "Trong code cũng seek được: `consumer.seek(partition, offset)`, `seekToBeginning(...)`, hoặc `offsetsForTimes(...)` để tìm offset theo thời điểm. Spring Kafka có `AbstractConsumerSeekAware` để seek khi consumer vừa được giao partition.",
            "Replay nghĩa là xử lý lại message cũ: consumer phải idempotent (Phần 5), và cẩn thận với tác dụng phụ như gửi lại email.",
          ],
          takeaway: {
            lines: [
              "`auto.offset.reset` chỉ dùng khi group **chưa có** offset. Muốn đọc lại thì dừng consumer rồi reset offset của group, hoặc `seek` trong code.",
            ],
          },
          trap: {
            title: "Service mới với `latest` mặc định",
            text: "Group mới vào sau khi producer đã gửi thì các message trước đó không bao giờ được xử lý, và không có lỗi nào báo. Service cần xử lý cả dữ liệu đã có thì đặt `spring.kafka.consumer.auto-offset-reset=earliest` **trước** lần chạy đầu tiên.",
          },
          quiz: {
            question: "Group `billing` đang chạy ổn, đã commit offset. Đổi `auto.offset.reset` từ `latest` sang `earliest` rồi restart. Chuyện gì xảy ra?",
            options: [
              "Group đọc lại toàn bộ topic từ đầu",
              "Không đổi gì: group đã có committed offset nên đọc tiếp từ đó",
              "Kafka báo lỗi cấu hình",
              "Group bỏ qua message mới",
            ],
            answer: 1,
            explain: "Cấu hình này chỉ dùng khi không có offset. Muốn đọc lại thì dùng `kafka-consumer-groups.sh --reset-offsets` khi group đã dừng.",
          },
        },
      ],
    },
    {
      id: "delivery",
      title: "Phần 4: Commit offset và delivery semantics",
      scene: "delivery",
      intro: [
        "**Delivery semantics (cách giao message) phụ thuộc vào thứ tự xử lý và commit offset (chốt vị trí đã đọc): commit trước có thể mất message, xử lý trước có thể tạo bản giao lại.**",
        "### Ví dụ: crash giữa xử lý và commit",
        "```text\nAt-most-once (nhiều nhất một lần): commit offset, rồi xử lý\nAt-least-once (ít nhất một lần): xử lý, rồi commit offset\nCrash giữa hai bước: cách đầu có thể mất, cách sau có thể trùng",
        "Consumer nhớ vị trí bằng committed offset. Xử lý message và commit offset là hai bước riêng, nên thứ tự hai bước quyết định điều gì xảy ra khi crash.",
        "| Kiểu giao | Thứ tự | Rủi ro khi crash giữa hai bước |\n|---|---|---|\n| **At-most-once** | Commit rồi xử lý | Message có thể mất |\n| **At-least-once** | Xử lý rồi commit | Message có thể được giao lại và xử lý lần nữa |",
        "### Exactly-once (đúng một lần) có ranh giới",
        "- Exactly-once của Kafka trọn vẹn khi kết quả cũng được ghi vào Kafka: **transaction** (giao dịch) commit message đầu ra và offset cùng lúc.",
        "- Kafka transaction không bao được database hay API; khi ghi DB hoặc gọi API, vẫn cần consumer **idempotent** (xử lý lại mà kết quả như một lần) (Phần 5).",
        "### Commit của Spring Kafka",
        "- Spring Kafka tắt auto commit của client và commit theo `AckMode` (chế độ chọn thời điểm commit).",
        "- Mặc định `BATCH`: commit sau khi listener xử lý xong cả lô vừa poll.",
        "- Commit xảy ra sau khi listener trả về. Nếu listener đẩy việc sang thread pool rồi trả về ngay, offset có thể được commit trước khi việc thật hoàn tất; crash khi đó làm mất message.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> At-most-once commit offset trước khi xử lý nên crash có thể làm mất message. At-least-once xử lý trước rồi commit nên crash giữa hai bước có thể khiến message được giao lại. Exactly-once của Kafka cần ghi kết quả và offset trong cùng Kafka transaction; DB và API nằm ngoài transaction đó nên vẫn cần idempotency. Spring Kafka mặc định dùng `AckMode.BATCH`, commit sau khi listener xử lý xong batch.",
      ],
      predict: {
        question: "Topic có sẵn 20 message cũ. Group `billing` (mới, chưa từng commit), `enable.auto.commit=false`, `auto.offset.reset=earliest`. Vòng 1 xử lý 20 message nhưng **không commit** rồi đóng consumer. Vòng 2, cùng group và cùng cấu hình, nhận bao nhiêu message?",
        options: ["0, vì đã xử lý rồi", "Đủ 20: chưa có committed offset nên `earliest` đưa consumer về đầu log", "10", "Chỉ message cuối"],
        answer: 1,
        explain: "Đã chạy: Kafka 3.9.1, vòng nào cũng nhận 20. Kafka chỉ biết group đã đọc tới đâu qua committed offset; chưa có thì `auto.offset.reset` quyết định điểm bắt đầu. Cùng thí nghiệm với `auto.offset.reset=latest` thì cả hai vòng nhận 0, vì consumer bắt đầu ở cuối log. Nếu group đã có committed offset thì cấu hình này bị bỏ qua và consumer đọc tiếp từ offset đó.",
      },
      widget: "delivery-semantics",
      widgetTitle: "Crash giữa xử lý và commit",
      after: [
        "Thử nghiệm đã chạy trên Kafka 3.9.1 (image `apache/kafka:3.9.1`, `kafka-console-consumer.sh`, topic 1 partition có sẵn 20 message): `enable.auto.commit=false`, hai vòng liên tiếp cùng group, không vòng nào commit. Với `auto.offset.reset=earliest` mỗi vòng nhận đủ 20 message; với `latest` mỗi vòng nhận 0. `--describe` của group `earliest` sau đó không có dòng offset nào, tức chưa từng có committed offset. Kết luận: 'chưa commit' không tự có nghĩa là 'đọc lại từ đầu'; điểm bắt đầu do `auto.offset.reset` chọn, và chỉ khi group chưa có offset. Consumer idempotent (cách làm ở Phần 5) bỏ qua các message đã thấy, nên bảng `processed_event` không bị ghi trùng. Nhớ các ranh giới của một message: **xử lý và commit DB, rồi commit offset**; crash giữa hai bước là giao lại; Phần 5 vẽ timeline đầy đủ.",
      ],
      takeaway: {
        lines: ["Commit trước thì có thể mất. Xử lý trước thì có thể trùng, nên consumer phải idempotent."],
      },
      quiz: {
        question: "Listener đẩy việc sang thread pool rồi trả về ngay. Rủi ro gì?",
        options: ["Không rủi ro", "Offset được commit trong khi việc thật chưa xong: crash là mất message", "Chạy chậm hơn", "Mất thứ tự là duy nhất"],
        answer: 1,
        explain: "Xử lý xong rồi mới để listener trả về.",
      },
      parts: [
        {
          id: "consumer-group-flow",
          title: "Mô phỏng: poll, xử lý, commit trong một consumer group",
          intro: [
            "**Mô phỏng lần theo record (bản ghi) từ producer tới partition và consumer để thấy ảnh hưởng của crash, commit và số consumer.**",
            "### Bốn tình huống trong sơ đồ",
            "- Luồng bình thường: producer gửi record, partition giữ record, một consumer trong group đọc và commit offset.",
            "- Crash sau xử lý nhưng trước commit: record có thể được giao lại.",
            "- Commit trước xử lý: crash có thể làm mất record.",
            "- Consumer nhiều hơn partition: consumer dư không nhận partition.",
            "Bấm từng bước để xem record đi qua sơ đồ; với câu hỏi consumer chết giữa chừng có mất message không, tự trả lời trước khi xem đáp án.",
          ],
          widget: "flow-kafka-consumer-group",
          widgetTitle: "Consumer group và commit offset từng bước",
        },
        {
          id: "manual-ack",
          title: "Không gọi ack.acknowledge() thì message có được giao lại không",
          intro: [
            "**Trong `AckMode.MANUAL`, bỏ gọi `ack.acknowledge()` không tự yêu cầu Kafka giao lại record.**",
            "### Ví dụ: bỏ ack một record giữa batch",
            "```java\nvoid on(ConsumerRecord<String, String> record, Acknowledgment ack) {\n    if (!process(record)) return;\n    ack.acknowledge();\n}",
            "`AckMode.BATCH` là mặc định. Với `AckMode.MANUAL`, listener nhận `Acknowledgment` và tự gọi `ack.acknowledge()` sau khi xử lý xong.",
            "| Con số | Nằm ở đâu | Khi nào tiến lên? |\n|---|---|---|\n| **Position** (vị trí đọc tiếp) | Bộ nhớ consumer | Mỗi lần `poll` trả record, dù có ack hay không |\n| **Committed offset** (vị trí đã lưu) | Broker | Được dùng khi consumer bắt đầu lại hoặc partition chuyển sang consumer khác sau rebalance |",
            "- Kafka chỉ lưu một committed offset cho mỗi partition, không lưu trạng thái ack từng message.",
            "- Commit offset `6` nghĩa là mọi message trước offset 6 đã xong.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Bỏ ack trong `AckMode.MANUAL` không làm Kafka giao lại record ngay. Position đã tiến khi `poll` trả record, còn committed offset chỉ được dùng khi consumer bắt đầu lại hoặc partition được giao lại. Kafka lưu một offset cho cả partition, không lưu ack riêng từng message. Ack record sau có thể commit vượt qua record bị bỏ ack; muốn giao lại cần `nack` hoặc ném exception để error handler seek lại.",
          ],
          predict: {
            question: "Topic 1 partition có `o0..o5`. Listener `MANUAL` gọi `acknowledge()` cho mọi record **trừ `o2`**. Trong cùng phiên chạy, `o2` có được giao lại không?",
            options: [
              "Có, Kafka giao lại o2 ở lần poll sau",
              "Không: listener nhận o0..o5 đúng một lần, ack của o5 commit offset 6 và che luôn o2",
              "Consumer dừng ở o2 chờ ack",
              "o2 tự chuyển sang DLT",
            ],
            answer: 1,
            explain: "Đã chạy: listener nhận `[o0, o1, o2, o3, o4, o5]`, committed offset sau đó là `6`. Position đã qua o2 từ lúc poll, và ack của o5 commit vượt qua nó.",
          },
          widgetTitle: "Xử lý lỗi với AckMode.MANUAL",
          compare: [
            way(
              "Không ack, chờ Kafka giao lại",
              `@KafkaListener(topics = "acks")
void on(ConsumerRecord<String, String> r, Acknowledgment ack) {
  if (!process(r)) return;     // lỗi: bỏ ack, tưởng sẽ được giao lại
  ack.acknowledge();
}`,
              [
                ask("Bỏ ack `o2`, ack các record khác", bad("Đã chạy: nhận `[o0, o1, o2, o3, o4, o5]`, `o2` không được giao lại, committed offset = `6`. `o2` coi như mất.")),
                ask("Bỏ ack record **cuối** `o7`, dừng rồi chạy lại", bad("Đã chạy: committed offset dừng ở `7`, nên lần chạy sau nhận lại `o7` trước tiên. Chỉ restart hoặc rebalance mới giao lại.")),
              ],
              "Không ack không phải là retry: chỉ committed offset đứng lại, và ack của record sau sẽ đè qua.",
            ),
            way(
              "nack hoặc ném exception",
              `void on(ConsumerRecord<String, String> r, Acknowledgment ack) {
  try {
    process(r);
    ack.acknowledge();
  } catch (TransientException e) {
    ack.nack(Duration.ofMillis(200));   // seek lại record này, giao lại sau 200 ms
  }
}
// hoặc ném exception: DefaultErrorHandler seek lại, retry có giới hạn, rồi sang DLT`,
              [
                ask("`nack` `o8` một lần, lần sau ack", ok("Đã chạy: listener nhận `[o7, o8, o8]`, `o8` được giao lại trong cùng phiên; committed offset = `9`.")),
                ask("Lỗi mãi không hết", ok("Ném exception để `DefaultErrorHandler` retry có giới hạn rồi đẩy sang DLT (Phần 6), thay vì `nack` mãi và chặn partition.")),
              ],
              "Muốn giao lại thì phải nói rõ: `nack`, hoặc ném exception để error handler seek lại.",
            ),
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Poll trả record → position tiến lên → bỏ ack chỉ làm committed offset đứng lại → ack record sau commit vượt qua → record bị bỏ ack coi như mất. Muốn giao lại: `nack` hoặc ném exception.",
            ],
          },
          quiz: {
            question: "Listener `MANUAL` không gọi ack cho một record lỗi, các record sau vẫn ack bình thường. Record lỗi được xử lý lại khi nào?",
            options: [
              "Ngay ở lần poll sau",
              "Không bao giờ: ack của record sau đã commit vượt qua nó",
              "Sau `max.poll.interval.ms`",
              "Khi broker hết retention",
            ],
            answer: 1,
            explain: "Committed offset là một con số cho cả partition. Ack record đứng sau là nói \"mọi thứ trước đây đã xong\", kể cả record bị bỏ ack.",
          },
        },
        {
          id: "kafka-transactions",
          senior: true,
          title: "Transaction của Kafka: ghi kết quả và commit offset cùng lúc",
          intro: [
            "**Kafka transaction ghi các record đầu ra và offset đã đọc trong một lần commit, tránh khoảng hở giữa hai bước trong Kafka.**",
            "### Ví dụ: chuyển orders sang payments",
            "```text\nĐọc orders → ghi payments → commit offset\nCrash giữa ghi payments và commit offset: đọc lại orders, ghi payments lần hai",
            "Producer idempotent chỉ chống trùng do retry trong một phiên ghi vào một partition. Restart tạo phiên mới, nên không ngăn được bản ghi trùng trong tình huống trên.",
            "### Mở và hoàn tất transaction",
            "```java\nproducer.initTransactions();\nproducer.beginTransaction();\nproducer.send(new ProducerRecord<>(\"payments\", key, value));\nvar offsets = Map.of(partition, new OffsetAndMetadata(lastProcessedOffset + 1));\nproducer.sendOffsetsToTransaction(offsets, consumer.groupMetadata());\nproducer.commitTransaction();",
            "- Cấu hình producer với `transactional.id`, consumer tắt auto commit. `partition` là partition vừa xử lý; offset cần commit là `lastProcessedOffset + 1`, tức vị trí đọc tiếp, không phải vị trí record cuối vừa xử lý.",
            "- Có thể gửi record vào nhiều topic hoặc partition, rồi đưa offset đọc tiếp của từng partition vào `sendOffsetsToTransaction(...)` trong cùng transaction.",
            "- `commitTransaction()` làm record và offset cùng có hiệu lực; abort thì không cái nào có hiệu lực.",
            "- Consumer phía sau cần `isolation.level=read_committed` để bỏ qua record của transaction chưa commit hoặc đã abort. Mặc định `read_uncommitted` đọc cả chúng.",
            "- **Epoch** (số thế hệ producer) tăng ở producer mới cùng `transactional.id`; broker dùng nó để từ chối instance cũ bị treo rồi tỉnh lại, chống **zombie** (instance cũ còn chạy ngoài dự kiến).",
            "- Trong Spring Boot, đặt `spring.kafka.producer.transaction-id-prefix` để bật transaction cho `KafkaTemplate`.",
            "### Giới hạn",
            "- Kafka transaction không bao được database; ghi DB trong lúc xử lý lại vẫn cần consumer idempotent.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Kafka transaction gộp ghi record đầu ra và commit offset đã đọc, nên cả hai cùng commit hoặc cùng abort. Producer cần `transactional.id`, còn consumer đọc kết quả transaction cần `read_committed`. Producer idempotent không thay thế transaction qua restart, vì nó chỉ chống retry trong một phiên. Transaction chỉ bao Kafka, nên thay đổi database vẫn cần idempotent consumer.", 
          ],
          widgetTitle: "Crash giữa ghi kết quả và commit offset",
          compare: [
            way(
              "Idempotent producer, commit offset riêng",
              `for (ConsumerRecord<String, String> r : records) {
  producer.send(new ProducerRecord<>("payments", r.key(), charge(r)));
}
producer.flush();
consumer.commitSync();          // crash trước dòng này: lần sau gửi lại`,
              [
                ask("Mạng chập chờn, `send` retry", ok("Idempotent producer chặn trùng do retry trong cùng phiên.")),
                ask("Crash sau `flush`, trước `commitSync`", bad("Restart đọc lại cùng `orders` và gửi lần hai: `payments` có bản trùng.")),
              ],
              "Ghi kết quả và commit offset là hai bước riêng, nên giữa chúng luôn có một khe để crash.",
            ),
            way(
              "Transaction: ghi kết quả và offset cùng commit",
              `producer.initTransactions();          // transactional.id đã cấu hình
producer.beginTransaction();
for (ConsumerRecord<String, String> r : records) {
  producer.send(new ProducerRecord<>("payments", r.key(), charge(r)));
}
producer.sendOffsetsToTransaction(offsets, consumer.groupMetadata());
producer.commitTransaction();`,
              [
                ask("Crash giữa chừng", ok("Transaction không commit nên bị abort: với `read_committed` không thấy record nào trong `payments`, offset chưa tiến, lần sau xử lý lại trọn vẹn.")),
                ask("Trong vòng đó còn ghi thêm vào database", bad("Transaction của Kafka không bao được DB: lần xử lý lại vẫn ghi DB thêm lần nữa, nên vẫn cần consumer idempotent.")),
              ],
              "Chỉ bao được những gì nằm trong Kafka. Phần ngoài Kafka vẫn cần idempotent.",
            ),
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Ghi kết quả và commit offset là hai bước riêng → crash giữa chừng sinh bản trùng → transaction gộp hai bước thành một, nhưng consumer phía sau phải `read_committed` và phần ngoài Kafka vẫn cần idempotent.",
            ],
          },
          quiz: {
            question: "Producer abort một transaction. Consumer của topic đó không đặt `isolation.level`. Nó thấy gì?",
            options: [
              "Không thấy record nào của transaction bị abort",
              "Vẫn thấy chúng, vì mặc định là `read_uncommitted`",
              "Chỉ thấy record đầu tiên",
              "Consumer bị lỗi",
            ],
            answer: 1,
            explain: "Chỉ `read_committed` mới ẩn record của transaction chưa commit hoặc đã abort. Mặc định `read_uncommitted` đọc tất cả.",
          },
        },
      ],
    },
    {
      id: "producer",
      title: "Phần 5: Producer an toàn",
      scene: "idem",
      intro: [
        "**`acks` chọn mức xác nhận producer cần chờ; idempotent producer ngăn bản trùng do retry (thử gửi lại) nội bộ.**",
        "### Ví dụ: cấu hình producer an toàn",
        "```text\n# Cấu hình producer\nacks=all\nenable.idempotence=true",
        "### Cấu hình topic trên cluster có ít nhất 3 broker",
        "```text\nkafka-topics.sh --bootstrap-server localhost:9092 --create --topic orders --partitions 1 --replication-factor 3 --config min.insync.replicas=2",
        "| Giá trị | Producer chờ gì? |\n|---|---|\n| `acks=0` | Không chờ xác nhận |\n| `acks=1` | Leader ghi xong |\n| `acks=all` | Leader và mọi replica in-sync ghi xong |",
        "- Trong code và log, `all` còn được viết là `-1`; hai giá trị cùng nghĩa.",
        "- Để an toàn, kết hợp `acks=all`, replication factor 3 và cấu hình topic `min.insync.replicas=2`. Nếu ISR chỉ còn leader, chờ mọi replica in-sync cũng chỉ là chờ một máy; `min.insync.replicas=2` bắt broker từ chối ghi lúc đó.",
        "### Mặc định và phạm vi chống trùng",
        "- Đã đọc mặc định `kafka-clients` 3.9.2: `acks=-1  enable.idempotence=true`, tức `acks=all` và idempotent producer bật sẵn.",
        "- Tài liệu cũ ghi mặc định `acks=1` là hành vi trước phiên bản 3.0.",
        "- **Idempotent producer** (producer chống trùng khi retry) chỉ chống retry nội bộ do mất ack, không chống ứng dụng tự gọi `send` lần nữa.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> `acks` xác định producer chờ xác nhận nào: không chờ với `0`, chờ leader với `1`, chờ mọi replica in-sync với `all`. Trong log, `all` hiện thành `-1`. Em kết hợp `acks=all` với replication factor 3 và `min.insync.replicas=2` để broker từ chối ghi khi còn quá ít replica an toàn. Idempotent producer chống retry nội bộ, không chống ứng dụng gửi lại.",
      ],
      takeaway: {
        lines: ["`acks=all` chỉ thật sự an toàn khi topic có replication factor 3 và `min.insync.replicas=2`."],
      },
      quiz: {
        question: "Log cấu hình producer in ra `acks=-1`. Nghĩa là gì?",
        options: [
          "Không chờ xác nhận nào",
          "Giống acks=all: chờ leader và mọi replica in-sync ghi xong",
          "Cấu hình lỗi, Kafka sẽ dùng acks=1",
          "Chỉ chờ một follower",
        ],
        answer: 1,
        explain: "-1 là cách Kafka ghi giá trị all. Từ kafka-clients 3.0 đây là mặc định.",
      },
      parts: [
        {
          id: "acks-flow",
          title: "Mô phỏng: acks, ISR và min.insync.replicas",
          intro: [
            "**Mô phỏng cho thấy ack bảo vệ message thế nào khi một lần ghi đi qua leader và hai follower.**",
            "### Bốn tình huống",
            "- Topic có replication factor 3 và `min.insync.replicas=2`: `acks=all` hoạt động bình thường.",
            "- Một follower tụt khỏi ISR.",
            "- ISR còn ít hơn 2 replica.",
            "- Producer dùng `acks=1` rồi leader chết.",
            "Bấm từng bước; khi gặp câu hỏi, tự trả lời trước khi xem kết quả.",
          ],
          widget: "flow-kafka-acks",
          widgetTitle: "Một lần ghi với acks=all và acks=1",
        },
        {
          id: "async-send",
          title: "send() trả về ngay, chưa phải đã gửi xong",
          intro: [
            "**`KafkaTemplate.send(...)` trả về trước khi broker xác nhận; phải đọc kết quả bất đồng bộ để biết gửi thành công hay thất bại.**",
            "### Ví dụ: gửi rồi trả `201` ngay",
            "```java\nkafkaTemplate.send(\"orders\", order.id(), event(order));\n// Trả 201 ở đây chưa chứng minh broker đã nhận event.",
            "- `send()` đặt record vào buffer trong bộ nhớ producer; thread nền gom batch rồi gửi.",
            "- Kết quả về sau qua `CompletableFuture<SendResult>` ở Spring Kafka 3.x; bản 2.x trả `ListenableFuture`.",
            "- Broker không nhận sau khi retry hết `delivery.timeout.ms` (mặc định 2 phút) thì lỗi nằm trong future. `KafkaTemplate` mặc định chỉ log qua `LoggingProducerListener`; nếu code bỏ qua future, nghiệp vụ không biết event đã mất dù user đã nhận `201`.",
            "### Cách 1: callback",
            "```java\nkafkaTemplate.send(\"orders\", order.id(), event(order))\n    .whenComplete((result, error) -> {\n        if (error != null) {\n            log.error(\"send failed key={}\", order.id(), error);\n            sendFailures.increment();\n        }\n    });",
            "- Không chặn thread; khi lỗi, log kèm key, tăng metric để alert hoặc lưu lại để gửi lại.",
            "### Cách 2: chờ kết quả",
            "```java\nkafkaTemplate.send(\"orders\", order.id(), event(order))\n    .get(10, java.util.concurrent.TimeUnit.SECONDS);",
            "- Biết kết quả trước khi đi tiếp, nhưng mỗi lần gửi phải chờ một vòng mạng nên throughput giảm mạnh. Hợp khi gửi ít và cần biết ngay.",
            "### Cách 3: outbox",
            "- Event phải đi cùng ghi DB thì dùng outbox, không dựa vào callback (Phần 7).",
            "| Cách | Khi nên dùng | Đánh đổi |\n|---|---|---|\n| Callback | Cần xử lý kết quả mà không chờ từng lần gửi | Log lỗi, đo metric hoặc lưu để gửi lại |\n| Chờ future | Gửi ít, cần biết ngay | Chờ vòng mạng, giảm throughput |\n| Outbox | Event phải đi cùng ghi DB | Ghi event chờ gửi trong cùng transaction DB |",
            "### Bẫy hay gặp",
            "- **Trả về không nghĩa là đã nhận ack**: `acks=all` chỉ có ích khi ứng dụng xử lý kết quả ack.",
            "- **Bất đồng bộ vẫn có thể chặn lúc gọi**: `send()` có thể chờ tới `max.block.ms` (mặc định 60 giây) khi chưa lấy được metadata topic hoặc buffer đầy.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> `send()` chỉ đưa record vào buffer, còn thread nền gom batch và gửi. Kết quả của Spring Kafka 3.x nằm trong `CompletableFuture`, nên em dùng callback để biết lỗi thay vì coi trả về là gửi xong. Chờ bằng `get` phù hợp khi ít message và cần biết ngay, nhưng giảm throughput. Nếu event gắn với ghi DB thì dùng outbox.", 
          ],
          widgetTitle: "Gửi event sau khi lưu đơn",
          compare: [
            way(
              "Gửi rồi quên",
              `public Order place(Order o) {
  repo.save(o);
  kafkaTemplate.send("orders", o.id(), event(o));   // trả về ngay
  return o;                                         // user nhận 201
}`,
              [
                ask("Broker không tới được trong 3 phút", bad("Hết `delivery.timeout.ms`, future thất bại. Chỉ có một dòng log của `LoggingProducerListener`; user đã nhận 201, event mất.")),
                ask("Cần biết bao nhiêu event gửi lỗi", bad("Không có số liệu nào, trừ khi đi đọc log.")),
              ],
              "Không ai biết khi gửi thất bại.",
            ),
            way(
              "Callback xử lý kết quả",
              `kafkaTemplate.send("orders", o.id(), event(o))
    .whenComplete((res, ex) -> {
      if (ex != null) {
        log.error("send failed key={}", o.id(), ex);
        sendFailures.increment();                   // metric để alert
      }
    });`,
              [
                ask("Broker không tới được trong 3 phút", ok("Callback chạy với `ex`: có log kèm key và metric để alert. Event quan trọng thì dùng outbox để gửi lại được.")),
                ask("Hiệu năng", ok("Không chặn thread gọi; producer vẫn gom batch như bình thường.")),
              ],
              "Biết được lỗi mà không phải chờ từng lần gửi.",
            ),
          ],
          after: [
            "Một bẫy liên quan tới thứ tự: retry có thể **đảo thứ tự** trong một partition nếu tắt idempotence mà `max.in.flight.requests.per.connection` lớn hơn 1. Batch 1 lỗi, batch 2 thành công, batch 1 gửi lại nên nằm sau batch 2. Idempotent producer (bật sẵn từ kafka-clients 3.0) giữ đúng thứ tự với tối đa 5 request đang gửi dở.",
          ],
          takeaway: {
            lines: [
              "`send()` chỉ đưa record vào buffer. Luôn xử lý kết quả trong future (`whenComplete`), hoặc dùng outbox khi event không được phép mất.",
            ],
          },
          quiz: {
            question: "`kafkaTemplate.send(...)` vừa trả về. Điều đó nghĩa là gì?",
            options: [
              "Broker đã ghi xong vào mọi replica",
              "Record mới vào buffer của producer; broker chưa chắc đã nhận, kết quả nằm trong future",
              "Consumer đã nhận message",
              "Message đã được commit offset",
            ],
            answer: 1,
            explain: "Gửi là bất đồng bộ. Kết quả (thành công kèm offset, hoặc exception) chỉ có trong `CompletableFuture<SendResult>`.",
          },
        },
        {
          id: "idempotent-consumer",
          senior: true,
          title: "Consumer idempotent",
          intro: [
            "**Consumer idempotent xử lý cùng message nhiều lần mà kết quả vẫn như một lần, để chịu được bản giao lại của at-least-once.**",
            "### Ví dụ: đánh dấu event trong cùng transaction",
            "```sql\nBEGIN;\nINSERT INTO processed_event(event_id) VALUES ('e1')\nON CONFLICT DO NOTHING;\n-- 0 dòng: đã xử lý, COMMIT và bỏ qua.\n-- 1 dòng: ghi thay đổi nghiệp vụ trong transaction này, rồi COMMIT.\nCOMMIT;\n-- Chỉ commit offset Kafka sau khi DB đã commit.",
            "- Producer sinh `eventId` duy nhất cho mỗi event; consumer dùng `eventId` làm **PRIMARY KEY** (khoá chính) của bảng `processed_event`.",
            "- Ghi marker `eventId` và thay đổi nghiệp vụ trong cùng transaction để không có chuyện một bên commit còn bên kia chưa ghi.",
            "- `INSERT ... ON CONFLICT DO NOTHING` không ném lỗi khi trùng: 0 dòng nghĩa là bỏ qua rồi commit, 1 dòng nghĩa là ghi nghiệp vụ rồi commit.",
            "- Kafka chỉ commit offset sau khi transaction DB đã commit.",
            "### Vì sao không bắt lỗi trùng khoá rồi ghi tiếp?",
            "- **UNIQUE violation** (vi phạm ràng buộc duy nhất): `INSERT` thường bị trùng làm PostgreSQL đánh dấu transaction là lỗi.",
            "- Ví dụ `INSERT` event `e1` bị trùng, Java bắt `DuplicateKeyException` rồi tiếp tục `INSERT` vào `payment`: PostgreSQL từ chối với `current transaction is aborted, commands ignored until end of transaction block`.",
            "- Bắt exception ở Java không phục hồi transaction DB; `COMMIT` khi đó thực chất thành `ROLLBACK`.",
            "### Cách khác: cập nhật theo trạng thái",
            "```sql\nUPDATE orders SET status = 'PAID'\nWHERE id = 42 AND status = 'CREATED';",
            "Lần chạy thứ hai thấy trạng thái đã đổi nên cập nhật 0 dòng, không thực hiện lại thay đổi trạng thái đó.", 
            "### Bẫy hay gặp",
            "- **SELECT rồi mới INSERT**: hai consumer có thể cùng thấy chưa có rồi cùng xử lý. Để khoá chính của database chặn bản trùng.",
            "- **Dùng offset làm id**: ứng dụng gửi lại message sẽ tạo offset mới; `eventId` đi theo nội dung event vẫn giữ nguyên nên mới nhận ra bản trùng.",
            "- **Dọn marker quá sớm**: giữ ít nhất retention topic cộng biên an toàn, và chỉ xoá khi hết cửa sổ replay hoặc gửi lại được hỗ trợ. Không coi riêng `retention.ms` là bằng chứng message không thể quay lại: segment có thể chưa được dọn và topic compact có thể giữ dữ liệu lâu hơn.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> At-least-once có thể giao lại message nên consumer cần idempotent. Em dùng `eventId` duy nhất, insert vào `processed_event` có khoá chính trong cùng transaction với nghiệp vụ. PostgreSQL dùng `ON CONFLICT DO NOTHING`: 0 dòng thì bỏ qua, 1 dòng thì xử lý nghiệp vụ rồi commit. Offset Kafka chỉ commit sau DB; không dùng offset để nhận diện event trùng.", 
          ],
          board: {
            title: "Consumer idempotent: bản trùng bị khoá chính chặn",
            highlight: "khoá chính chặn",
            chips: ["At-least-once nên message có thể đến hai lần"],
            cards: [
              {
                title: "Cùng một transaction",
                diagram: {
                  kind: "flow",
                  steps: ["Message có eventId", "INSERT eventId (PK)", "Ghi thay đổi nghiệp vụ"],
                  ok: ["Insert được", "COMMIT cả hai"],
                  bad: ["Trùng (ON CONFLICT ghi 0 dòng)", "Đã xử lý, bỏ qua"],
                },
                notes: ["Cùng transaction để không có chuyện ghi nghiệp vụ mà chưa ghi `eventId`, hoặc ngược lại.", "Đã chạy trên PostgreSQL 16.15: `ON CONFLICT DO NOTHING` lần đầu ra `INSERT 0 1`, lần trùng ra `INSERT 0 0` và transaction vẫn commit được (thẻ cuối bảng)."],
                code: `BEGIN;
INSERT INTO processed_event(event_id) VALUES (?) ON CONFLICT DO NOTHING;
-- số dòng ghi = 0: đã xử lý rồi, COMMIT và bỏ qua
-- số dòng ghi = 1: ghi thay đổi nghiệp vụ, rồi
COMMIT;
-- chỉ sau COMMIT mới commit offset của Kafka`,
                takeaway: "Lần giao lại ghi 0 dòng nên không xử lý lần hai, và transaction không bị hỏng",
              },
              {
                title: "Dùng id nào",
                diagram: {
                  kind: "pipe",
                  from: "Message gửi lại",
                  via: "eventId (PRIMARY KEY)",
                  to: "Nhận ra bản trùng",
                  skipped: ["So offset", "SELECT rồi INSERT"],
                  skippedLabel: "Không dùng",
                },
                notes: ["Bản gửi lại có offset mới nhưng `eventId` cũ.", "SELECT rồi INSERT: hai consumer cùng thấy chưa có."],
                takeaway: "Để database chặn bản trùng, đừng tự kiểm tra",
              },
              {
                title: "Hai cách xử lý trùng khoá trên PostgreSQL, và timeline crash",
                diagram: {
                  kind: "flow",
                  steps: [
                    "Poll event e1 (offset 5)",
                    "BEGIN; INSERT processed_event ON CONFLICT DO NOTHING",
                    "Ghi nghiệp vụ; COMMIT DB",
                    "Commit offset 6 lên Kafka",
                  ],
                  ok: ["Crash sau COMMIT DB, trước commit offset", "Giao lại e1: ON CONFLICT ghi 0 dòng, bỏ qua, commit offset"],
                  bad: ["Crash trước COMMIT DB", "Rollback cả hai: giao lại và xử lý đúng một lần"],
                },
                notes: [
                  "Đã chạy trên PostgreSQL 16.15 (postgres:16-alpine, Docker, psql). Chưa chạy một consumer Kafka thật ghi vào PostgreSQL; thí nghiệm chỉ phủ phần SQL.",
                  "Ca A: INSERT thường bị trùng rồi vẫn cố ghi nghiệp vụ trong cùng transaction thì hỏng. Ca B: ON CONFLICT DO NOTHING chạy đúng. Ca C: crash trước COMMIT thì marker và nghiệp vụ cùng mất, nên message được xử lý lại từ đầu.",
                ],
                code: `A) INSERT thường, trùng khoá, rồi ghi tiếp trong cùng transaction
ERROR:  duplicate key value violates unique constraint "processed_event_pkey"
ERROR:  current transaction is aborted, commands ignored until end of transaction block
ROLLBACK            -- lệnh COMMIT hoá ra là ROLLBACK
payments_after_a = 0

B) ON CONFLICT DO NOTHING
lần đầu e2:   INSERT 0 1 ... ghi nghiệp vụ ... COMMIT
lần trùng e2: INSERT 0 0 ... COMMIT       -- bỏ qua, transaction vẫn tốt
payment: chỉ một dòng e2

C) crash (ROLLBACK) trước COMMIT
marker = 0, payment = 0   -- không dòng nào được giữ lại`,
                takeaway: "Trùng khoá không được làm hỏng transaction: dùng ON CONFLICT và commit DB trước offset",
              },
            ],
            conclusion: "**Kết luận:** at-least-once cộng consumer idempotent cho kết quả như xử lý đúng một lần.",
          },
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["`INSERT eventId ... ON CONFLICT DO NOTHING` cùng transaction với nghiệp vụ → lần giao lại ghi 0 dòng → bỏ qua, kết quả vẫn như xử lý một lần. Commit DB trước, commit offset sau."],
          },
          quiz: {
            question: "Đã bật idempotent producer, sao consumer vẫn phải idempotent?",
            options: [
              "Không cần nữa",
              "Producer idempotent chỉ chống trùng khi ghi vào Kafka; trùng phía consumer đến từ crash hoặc rebalance trước khi commit",
              "Vì Kafka không tin producer",
              "Vì consumer chậm",
            ],
            answer: 1,
            explain: "Hai lớp trùng khác nhau, hai biện pháp khác nhau.",
          },
        },
      ],
    },
    {
      id: "dlt",
      title: "Phần 6: Retry và Dead Letter Topic",
      scene: "dlt",
      intro: [
        "**Retry có giới hạn thử lại lỗi tạm thời; Dead Letter Topic (DLT, topic giữ message lỗi) tách message không xử lý được để partition đi tiếp.**",
        "### Ví dụ: cấu hình error handler của Spring Kafka",
        "```java\nvar recoverer = new DeadLetterPublishingRecoverer(kafkaTemplate);\nvar handler = new DefaultErrorHandler(recoverer, new FixedBackOff(1000L, 2L));\nfactory.setCommonErrorHandler(handler);",
        "`factory` là listener container factory dùng cho listener này. Ví dụ cấu hình chưa chạy; consumer idempotent lo được message giao lại, nhưng retry mãi lỗi vĩnh viễn vẫn chặn cả partition phía sau.",
        "- **Backoff** (khoảng nghỉ giữa lần thử): retry vài lần có backoff; vẫn lỗi thì đưa sang `<topic>.DLT` để xem xét rồi đi tiếp.",
        "- Spring Kafka dùng `DefaultErrorHandler`, `DeadLetterPublishingRecoverer` và `FixedBackOff`; lỗi dữ liệu đánh dấu **not-retryable** (không thử lại).",
        "| Cách retry | Đánh đổi |\n|---|---|\n| **Blocking retry** (chờ xử lý xong lỗi) | Giữ thứ tự nhưng chặn partition |\n| **Non-blocking retry** với `@RetryableTopic` | Chạy tiếp nhưng mất thứ tự |",
        "### Theo dõi consumer lag",
        "- **Consumer lag** (lượng message còn tồn) là khoảng cách giữa offset cuối log của partition và offset group đã commit.",
        "- Lag tăng mãi báo consumer chậm hơn tốc độ ghi, hoặc đang kẹt ở message lỗi retry mãi.",
        "### Bẫy hay gặp",
        "- **Không cấu hình recoverer/DLT**: `DefaultErrorHandler` mặc định thử tổng 10 lần rồi chỉ log và bỏ qua; message lỗi bị mất khỏi luồng xử lý.",
        "- **DLT không có người theo dõi**: cần alert và quy trình replay, không chỉ đưa message sang topic khác rồi quên.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em retry có giới hạn và backoff cho lỗi tạm thời, còn lỗi dữ liệu vĩnh viễn thì không retry. Hết retry, message được đưa sang DLT có alert và quy trình replay. Blocking retry giữ thứ tự nhưng chặn partition; `@RetryableTopic` cho chạy tiếp nhưng mất thứ tự. Em theo dõi consumer lag để phát hiện consumer chậm hoặc message đang chặn partition.",
      ],
      takeaway: {
        lines: ["Retry có giới hạn rồi đẩy sang DLT, kèm alert và quy trình replay. Không cấu hình DLT thì message lỗi bị bỏ qua và mất."],
      },
      quiz: {
        question: "Consumer lag tăng mãi, nên làm gì?",
        options: [
          "Thêm consumer vượt số partition",
          "Tối ưu xử lý, tăng consumer tới tối đa bằng số partition hoặc tăng partition, và kiểm tra message lỗi đang retry chặn partition",
          "Tắt commit",
          "Giảm retention",
        ],
        answer: 1,
        explain: "Lag là số message còn tồn giữa offset mới nhất và offset đã commit.",
      },
      parts: [
        {
          id: "poison-pill",
          senior: true,
          title: "Poison pill: message không đọc nổi",
          intro: [
            "**Poison pill là message không deserialize được, làm lỗi ngay trong `poll()` trước khi listener chạy.**",
            "### Ví dụ: bọc deserializer thật",
            "```text\nspring.kafka.consumer.value-deserializer=org.springframework.kafka.support.serializer.ErrorHandlingDeserializer\nspring.kafka.consumer.properties.spring.deserializer.value.delegate.class=org.apache.kafka.common.serialization.LongDeserializer",
            "- **Deserializer** (bộ đổi byte thành object) đọc message được lưu dưới dạng byte.",
            "- JSON sai, sai kiểu hoặc producer đổi format có thể làm deserialize lỗi ngay trong `poll()`. Listener chưa được gọi nên try/catch trong listener không bắt được.",
            "- `DefaultErrorHandler` xử lý lỗi listener; dùng `ErrorHandlingDeserializer` để biến lỗi deserialize thành record mang thông tin lỗi và chuyển tới error handler.",
            "- `DeserializationException` đã nằm trong danh sách không retry của `DefaultErrorHandler`, nên đi thẳng tới recoverer, sang DLT nếu đã cấu hình, thay vì thử lại vô ích.",
            "### Phân loại lỗi trước khi retry",
            "| Loại lỗi | Ví dụ | Cách xử lý |\n|---|---|---|\n| Tạm thời | Timeout, `503`, DB đang failover | Retry có backoff |\n| Vĩnh viễn | Dữ liệu hỏng, sai schema, validate không qua | Dùng `addNotRetryableExceptions(...)` để đi thẳng DLT |",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Poison pill lỗi ở bước deserialize trong `poll()`, trước khi listener được gọi nên try/catch trong listener không giúp được. Em bọc deserializer thật bằng `ErrorHandlingDeserializer` để chuyển lỗi tới error handler. `DeserializationException` mặc định không retry, nên recoverer có thể đưa message sang DLT. Lỗi tạm thời thì retry có backoff, còn lỗi dữ liệu vĩnh viễn thì không thử lại.",
          ],
          predict: {
            question: "Topic có 3 message kiểu Long: `1`, `abc` (3 byte, không phải Long), `3`. Consumer dùng `LongDeserializer`, listener có try/catch bọc toàn bộ. Listener nhận gì?",
            options: [
              "`[1, 3]`: try/catch bắt được `abc`",
              "`[1]` rồi kẹt: lỗi xảy ra trong `poll()`, trước khi listener chạy",
              "`[1, abc, 3]`",
              "Không nhận gì",
            ],
            answer: 1,
            explain: "Đã chạy: listener chỉ nhận `[1]`, trong 15 giây chạy thử `3` không bao giờ tới. Lỗi xảy ra lúc deserialize `abc`, listener không có cơ hội bắt.",
          },
          widgetTitle: "Cùng 3 message, hai cách cấu hình",
          compare: [
            way(
              "Deserializer thường",
              `spring.kafka.consumer.value-deserializer=\\
  org.apache.kafka.common.serialization.LongDeserializer`,
              [
                ask("Topic có `1`, `abc`, `3`", bad("Đã chạy: listener chỉ nhận `[1]`; `3` không tới trong 15 giây. Partition kẹt ở `abc`, lag tăng dần.")),
              ],
              "Một message hỏng chặn cả partition phía sau.",
            ),
            way(
              "ErrorHandlingDeserializer",
              `spring.kafka.consumer.value-deserializer=\\
  org.springframework.kafka.support.serializer.ErrorHandlingDeserializer
spring.kafka.consumer.properties.spring.deserializer.value.delegate.class=\\
  org.apache.kafka.common.serialization.LongDeserializer`,
              [
                ask("Topic có `1`, `abc`, `3`", ok("Đã chạy: listener nhận `[1, 3]`. `abc` đi sang error handler; ở đây chưa cấu hình DLT nên nó chỉ bị log rồi bỏ qua.")),
                ask("Muốn giữ lại `abc` để xem", ok("Thêm `DeadLetterPublishingRecoverer` vào `DefaultErrorHandler`: `abc` sang `<topic>.DLT` kèm header ghi lý do lỗi.")),
              ],
              "Message hỏng được tách ra, partition chạy tiếp.",
            ),
          ],
          trap: {
            title: "DLT phá thứ tự theo key",
            text: "Đẩy một message sang DLT rồi đi tiếp nghĩa là các message sau của **cùng key** được xử lý trước nó. Với dữ liệu cần đúng thứ tự tuyệt đối như sổ cái hay số dư, dừng partition và alert thay vì đẩy DLT.",
          },
          takeaway: {
            lines: [
              "Lỗi deserialize xảy ra trong `poll()`, trước listener. Luôn bọc bằng `ErrorHandlingDeserializer` và cấu hình DLT; lỗi vĩnh viễn thì không retry.",
            ],
          },
          quiz: {
            question: "Vì sao try/catch trong `@KafkaListener` không bắt được message JSON hỏng?",
            options: [
              "Vì Spring nuốt mọi exception",
              "Vì deserialize chạy trong `poll()` trước khi listener được gọi; cần `ErrorHandlingDeserializer`",
              "Vì JSON hỏng không phải exception",
              "Vì listener chạy trên thread khác",
            ],
            answer: 1,
            explain: "`ErrorHandlingDeserializer` biến lỗi deserialize thành record mang lỗi, để error handler xử lý và partition không bị kẹt.",
          },
        },
        {
          id: "lag-monitor",
          senior: true,
          title: "Xem consumer lag ở đâu và khi nào báo động",
          intro: [
            "**Theo dõi consumer lag theo từng partition giúp phân biệt thiếu sức xử lý với một partition bị kẹt.**",
            "### Ví dụ: xem offset bằng CLI",
            "```text\nkafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group billing",
            "| Cột | Ý nghĩa |\n|---|---|\n| `CURRENT-OFFSET` | Offset group đã commit |\n| `LOG-END-OFFSET` | Offset mà message tiếp theo sẽ được ghi vào |\n| `LAG` | `LOG-END-OFFSET - CURRENT-OFFSET`, lượng message còn tồn |",
            "Đã chạy thử: group `g-early` đã đọc 6 message rồi dừng, producer gửi thêm 4. Partition 1 có `CURRENT-OFFSET 6`, `LOG-END-OFFSET 10`, `LAG 4`; CLI còn báo `Consumer group 'g-early' has no active members`.",
            "### Theo dõi liên tục",
            "- **Metric từ consumer**: ví dụ `records-lag-max`; Spring Boot có Micrometer xuất metric Kafka client qua Actuator.",
            "- **Đo bên ngoài**: Kafka Exporter cho Prometheus hoặc Burrow đọc offset group trên broker. Cần cách này vì consumer chết thì metric trong consumer cũng mất, đúng lúc lag tăng.",
            "### Khi nào báo động?",
            "- Báo theo xu hướng, không chỉ một con số tuyệt đối: ví dụ lag tăng liên tục 10 phút đáng lo, còn tăng lúc cao điểm rồi giảm là bình thường.",
            "- Lag theo thời gian, tức message cũ nhất chưa xử lý đã chờ bao lâu, dễ đặt ngưỡng hơn số message.",
            "| Dấu hiệu | Nghi ngờ |\n|---|---|\n| Mọi partition cùng tăng lag | Consumer xử lý chậm hơn tốc độ ghi hoặc thiếu consumer |\n| Chỉ một partition tăng lag | Poison pill, message retry mãi hoặc key nóng; thêm consumer không giúp vì mỗi partition chỉ có một consumer |",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Em xem lag bằng `kafka-consumer-groups.sh --describe` hoặc metric, theo từng partition. Em đo cả bên ngoài consumer bằng exporter hoặc Burrow vì consumer chết thì metric nội bộ cũng mất. Báo động dựa trên xu hướng và thời gian chờ, không chỉ số message tuyệt đối. Tất cả partition cùng tăng thường là thiếu sức xử lý, còn một partition tăng thì kiểm tra poison pill, retry và key nóng.", 
          ],
          takeaway: {
            lines: [
              "`LAG = LOG-END-OFFSET - CURRENT-OFFSET`, theo từng partition. Báo động khi lag tăng liên tục, và đo từ bên ngoài consumer.",
            ],
          },
          quiz: {
            question: "`--describe` cho thấy partition 3 lag tăng mãi, các partition khác lag 0. Nghi gì trước tiên?",
            options: [
              "Cần thêm consumer",
              "Partition 3 đang kẹt (poison pill, message retry mãi) hoặc nhận một key nóng",
              "Broker chứa partition 3 hết đĩa",
              "Retention quá ngắn",
            ],
            answer: 1,
            explain: "Các partition khác chạy tốt nên consumer không thiếu sức. Một partition mà mỗi lúc một chậm thì nhìn vào message đang xử lý ở đó.",
          },
        },
      ],
    },
    {
      id: "outbox",
      senior: true,
      title: "Phần 7: Transactional outbox (và Kafka với RabbitMQ)",
      scene: "outbox",
      intro: [
        "**Transactional outbox ghi nghiệp vụ và event chờ gửi trong cùng transaction DB để không mất event hoặc gửi event của dữ liệu đã rollback.**",
        "### Ví dụ: lưu đơn và gửi OrderCreated",
        "```java\n@Transactional\npublic void place(Order order) {\n    orderRepository.save(order);\n    kafkaTemplate.send(\"orders\", order.id(), event(order));\n}",
        "| Thời điểm lỗi | Hậu quả |\n|---|---|\n| Broker nhận event rồi DB rollback | **Event ma**: event của đơn không tồn tại |\n| DB commit nhưng app crash trước khi broker nhận lần gửi bất đồng bộ | Mất event |",
        "### Sửa: ghi đơn và outbox cùng transaction",
        "```java\n@Transactional\npublic void place(Order order) {\n    orderRepository.save(order);\n    outboxRepository.save(event(order));\n}",
        "- Insert đơn và dòng `outbox` cùng transaction: commit giữ cả hai, rollback bỏ cả hai.",
        "- Tiến trình khác đọc `outbox` rồi publish lên Kafka. **Poller** (tiến trình query định kỳ) đọc bảng, hoặc **CDC** (change data capture, đọc log thay đổi database), ví dụ Debezium, lấy thay đổi để gửi.",
        "| Cách gửi | Tránh event ma? | Còn mất event khi crash sau DB commit? |\n|---|---|---|\n| Gửi trực tiếp trong `@Transactional` | Không | Có thể |\n| `AFTER_COMMIT` | Có | Có |\n| Outbox cùng transaction DB | Có | Dòng outbox còn để poller hoặc CDC gửi |",
        "### Bẫy hay gặp",
        "- **`AFTER_COMMIT` chưa đủ**: `@TransactionalEventListener(phase = AFTER_COMMIT)` tránh event ma vì chỉ gửi sau DB commit, nhưng crash sau commit và trước khi gửi vẫn mất event.",
        "- **Outbox không loại bỏ bản trùng**: event được gửi ít nhất một lần khi và chỉ khi DB commit, nên consumer vẫn phải idempotent.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em ghi đơn và một dòng outbox trong cùng transaction DB, rồi poller hoặc CDC publish event lên Kafka. Gửi trực tiếp trong `@Transactional` có thể tạo event ma khi DB rollback, hoặc mất event nếu crash sau commit. `AFTER_COMMIT` chỉ tránh event ma, chưa tránh crash trước khi gửi. Outbox gửi ít nhất một lần nên consumer vẫn cần idempotent.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["Ghi đơn và dòng `outbox` cùng transaction → poller hoặc CDC publish lên Kafka → event gửi ít nhất một lần khi DB đã commit → consumer vẫn phải idempotent."],
      },
      quiz: {
        question: "@TransactionalEventListener(phase = AFTER_COMMIT) so với outbox?",
        options: ["Giống hệt", "Không có event ma nhưng vẫn có thể mất event nếu crash ngay sau commit; outbox thì không mất", "Outbox kém an toàn hơn", "AFTER_COMMIT là exactly-once"],
        answer: 1,
        explain: "Outbox biến gửi event thành ghi một dòng DB trong cùng transaction.",
      },
      parts: [
        {
          id: "kafka-vs-rabbitmq",
          title: "Kafka hay RabbitMQ: chọn theo bài toán",
          intro: [
            "**Chọn Kafka khi cần giữ và đọc lại luồng event; chọn RabbitMQ khi cần hàng đợi tác vụ với routing (định tuyến message) linh hoạt và ưu tiên message.**",
            "### Ví dụ: chọn theo vòng đời message",
            "```text\nNhiều service cùng nghe event, cần replay lịch sử: Kafka\nJob cho một worker, xử lý xong bỏ, có ưu tiên: RabbitMQ",
            "| Tiêu chí | Kafka | RabbitMQ |\n|---|---|---|\n| Mô hình | Log phân tán | Broker hàng đợi |\n| Cách nhận | Consumer kéo theo offset | Broker đẩy message |\n| Sau khi đọc | Giữ tới hết retention, replay được | Xoá sau ack |\n| Thế mạnh | Throughput rất cao, event streaming, nhiều service cùng nghe, CDC | Routing linh hoạt qua exchange direct, topic, fanout; task queue, RPC, ưu tiên message |",
            "- **Routing** (định tuyến message) của RabbitMQ qua **exchange** (bộ phận định tuyến) hỗ trợ direct, topic và fanout.",
            "- **RPC** (gọi xử lý từ xa) và task queue phù hợp với cách RabbitMQ giao và xoá message sau ack.",
            "Phần này mô tả từ tài liệu, không chạy RabbitMQ trong bài.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Em chọn theo vòng đời message, không chỉ theo tốc độ. Kafka giữ log theo retention, cho nhiều group đọc độc lập và replay nên hợp event streaming, CDC và nhiều service cùng nghe. RabbitMQ đẩy message và xoá sau ack, có routing linh hoạt nên hợp task queue, RPC và ưu tiên message. Bài này chỉ mô tả RabbitMQ từ tài liệu, chưa chạy thử.", 
          ],
          quiz: {
            question: "Cần một hàng đợi tác vụ: mỗi job chỉ một worker xử lý, xong thì bỏ, có job ưu tiên cao. Chọn gì?",
            options: [
              "RabbitMQ, vì xoá sau ack, routing linh hoạt và hỗ trợ ưu tiên message",
              "Kafka, vì luôn nhanh hơn",
              "Kafka, vì job cần replay",
              "Cả hai giống nhau",
            ],
            answer: 0,
            explain: "Task queue cần xoá sau ack và ưu tiên message, đúng thế mạnh của RabbitMQ. Kafka mạnh khi cần giữ log để nhiều group đọc lại và replay.",
          },
        },
      ],
    },
  ],
  modelAnswer:
    "Kafka là log phân tán: topic chia partition, mỗi partition có thứ tự và offset riêng, message giữ theo retention nên nhiều group đọc độc lập. Thứ tự chỉ đảm bảo trong một partition, nên em dùng orderId làm key; em đã gửi xen kẽ 5 key vào topic 4 partition và thấy thứ tự theo từng key được giữ. Mỗi partition chỉ giao cho một consumer trong group, em chạy 6 consumer cho 4 partition thì 2 consumer ngồi chơi. Em dùng at-least-once: xử lý xong mới commit, và consumer idempotent bằng bảng processed_event có eventId là khoá chính trong cùng transaction; em thử crash trước khi commit thì 20 message được giao lại và cả 20 bị bỏ qua. Producer mới mặc định đã acks=all và idempotence nhưng em vẫn ghi tường minh. Message lỗi em retry có giới hạn rồi đẩy sang DLT, và để gửi event cùng với ghi DB em dùng transactional outbox.",
};
