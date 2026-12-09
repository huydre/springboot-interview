import timeline from "../timelines/observability.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Builds on microservices.ts (Phần 6 "observe-ship"): traceId, MDC, RestClient.Builder, Kafka observation and the 10% default
// sampling are only referenced here, not retold.
// Run on a copy of labs/order-service (Spring Boot 3.5.16, Java 21) with micrometer-registry-prometheus,
// micrometer-tracing-bridge-otel and opentelemetry-exporter-otlp added, H2 in memory, sampling 1.0, and Jaeger all-in-one 1.62
// as the OTLP receiver. Every log line, /actuator/prometheus line and Jaeger span quoted below comes from those runs.
// The p99 incident in Phần 5 is a worked scenario, not something that was run.
export const observability: Lesson = {
  slug: "observability",
  crumb: "Observability",
  videoDir: "/videos/observability",
  videoVersion: "1f3e648d",
  scenes: timeline as Scene[],
  title: "Observability: log, metric, trace trong Spring Boot 3",
  subtitle:
    "Ba trụ cột và thứ tự dùng khi có sự cố, log có cấu trúc với MDC và traceId, metric bằng Micrometer và Actuator, cardinality, RED và USE, SLO và error budget, distributed tracing với OpenTelemetry, và cách debug một API chậm ở p99.",
  openingQuiz: {
    question: "Dashboard báo API checkout có thời gian phản hồi trung bình 80 ms, nhưng khách vẫn kêu chậm. Con số nào nên nhìn tiếp?",
    options: ["Số request mỗi giây", "p99 (99% request nhanh hơn mức này)", "CPU trung bình của máy", "Số dòng log mỗi phút"],
    answer: 1,
    explain:
      "Trung bình bị kéo xuống bởi số đông request nhanh, nên giấu mất nhóm khách gặp 3 giây. p99 cho biết 1% request chậm nhất chậm cỡ nào (Phần 3 và Phần 5).",
  },
  roadmap: [
    "Chặng 1: ba trụ cột log, metric, trace, và thứ tự dùng khi có sự cố; log có cấu trúc, MDC, log level, dữ liệu nhạy cảm.",
    "Chặng 2: metric với Micrometer và Actuator: counter, gauge, timer, histogram; cardinality; RED, USE, SLI, SLO, error budget.",
    "Chặng 3: distributed tracing: span, header traceparent, sampling, OTLP, mất context ở thread khác; alert theo triệu chứng và debug p99.",
  ],
  sections: [
    {
      id: "three-pillars",
      scene: "three-pillars",
      title: "Phần 1: Ba trụ cột: log, metric, trace",
      intro: [
        "**Observability (khả năng quan sát) là khả năng dùng dữ liệu hệ thống tự phát ra để giải thích cả những vấn đề chưa nghĩ tới trước.**",
        "### Monitoring và observability khác gì?",
        "| Cách nhìn | Câu hỏi cần trả lời |\n|---|---|\n| Monitoring (theo dõi) | Câu hỏi đã biết trước: CPU có quá 80% không, service có sống không? |\n| Observability | Câu hỏi mới khi điều tra: vì sao riêng khách dùng ví MoMo bị chậm từ 14 giờ? |",
        "### Ba loại dữ liệu bổ sung cho nhau",
        "| Dữ liệu | Chứa gì? | Trả lời câu hỏi nào? |\n|---|---|---|\n| Metric (số đo) | Con số đã gộp theo thời gian: số request mỗi giây, tỉ lệ lỗi, p99 (mốc mà 99% request nhanh hơn) | Có vấn đề không, từ lúc nào, nặng cỡ nào? |\n| Trace (dấu vết request) | Đường đi của một request qua các service và từng bước, kèm thời gian | Chậm hay lỗi ở chặng nào? |\n| Log (bản ghi sự kiện) | Sự kiện chi tiết tại một thời điểm, kèm orderId, thông báo lỗi, stack trace (chuỗi lời gọi khi lỗi) | Chính xác chuyện gì đã xảy ra? |",
        "### Điều tra từ rộng tới hẹp",
        "- **Metric trước:** nhìn toàn hệ thống trên một biểu đồ. Metric rẻ để lưu lâu, hợp với dashboard (bảng theo dõi) và alert (cảnh báo).",
        "- **Trace tiếp theo:** thu hẹp về một request và chặng có vấn đề. Metric có thể trỏ tới trace mẫu qua **exemplar** (mẫu tham chiếu trace trong Prometheus).",
        "- **Log sau cùng:** lấy `traceId` (mã định danh trace) từ trace, tìm các dòng log in cùng mã đó để đọc chi tiết.",
        "### Bẫy hay gặp",
        "- **Ba loại dữ liệu không nối được với nhau:** cần liên kết metric với trace mẫu và in `traceId` của trace vào log.",
        "- **Grep log trước khi khoanh vùng:** tìm trên 20 pod ngay từ đầu là cách chậm nhất. Chỉ đọc log khi đã biết cần tìm request và chặng nào.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Observability giúp giải thích vấn đề từ dữ liệu hệ thống phát ra, kể cả câu hỏi chưa dự kiến trước. Metric cho biết tình trạng chung, trace chỉ ra chặng chậm hoặc lỗi của một request, còn log giải thích sự kiện cụ thể. Khi có sự cố, tôi đi từ metric tới trace rồi mới đọc log. Tôi dùng exemplar và traceId để nối ba loại dữ liệu, tránh tìm mù trên log của mọi pod.",
      ],
      board: {
        title: "Khi có sự cố: đi từ rộng tới hẹp",
        highlight: "rộng tới hẹp",
        chips: ["Metric", "Trace", "Log", "traceId"],
        cards: [
          {
            title: "Ba bước điều tra",
            diagram: {
              kind: "flow",
              steps: [
                "Metric: p99 checkout tăng từ 14:05, chỉ ở /orders",
                "Trace: request chậm dừng 1,8 s ở span gọi DB",
                "Log theo traceId: câu SQL nào, tham số gì, lỗi gì",
              ],
              ok: ["Đã có traceId trong log", "Nối ngay từ trace sang log"],
              bad: ["Log không có traceId", "Phải đoán theo giờ và grep"],
            },
            notes: ["Metric cho biết có chuyện và ở đâu, trace cho biết chặng nào, log cho biết vì sao."],
            takeaway: "Metric, rồi trace, rồi log",
          },
        ],
        conclusion: "**Kết luận:** mỗi trụ cột trả lời một câu hỏi. Thiếu `traceId` để nối thì ba thứ thành ba hòn đảo riêng.",
      },
      drill: {
        choices: ["Metric", "Trace", "Log"],
        items: [
          { q: "Tỉ lệ lỗi 5xx của order-service trong 1 giờ qua có tăng không?", a: "Metric", why: "Câu hỏi về xu hướng và tổng thể, cần con số đã gộp theo thời gian." },
          { q: "Một request checkout mất 4 giây: 4 giây đó nằm ở payment-service hay ở database?", a: "Trace", why: "Cần thấy từng chặng của đúng một request và thời gian của mỗi chặng." },
          { q: "Đơn ord-42 bị từ chối: lỗi validate nào, giá trị nào gửi lên?", a: "Log", why: "Cần chi tiết của một sự kiện cụ thể, có ngữ cảnh và thông báo lỗi." },
          { q: "Đặt cảnh báo khi p99 của /checkout vượt 500 ms trong 10 phút", a: "Metric", why: "Alert chạy trên metric: rẻ, liên tục, có ngưỡng rõ ràng." },
        ],
        summary: "Metric hỏi có vấn đề không, trace hỏi ở chặng nào, log hỏi chính xác chuyện gì.",
      },
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["Alert từ metric, mở trace mẫu để thấy chặng chậm, lấy traceId đọc log của đúng request đó."],
      },
      quiz: {
        question: "Vì sao khi có sự cố nên nhìn metric trước, rồi mới tới trace và log?",
        options: [
          "Vì log thường bị mất",
          "Vì metric cho cái nhìn toàn hệ thống với chi phí thấp, rồi trace và log thu hẹp dần về đúng request và nguyên nhân",
          "Vì trace chỉ dùng được sau khi đọc log",
          "Vì Spring Boot chỉ bật metric mặc định",
        ],
        answer: 1,
        explain: "Đi từ rộng tới hẹp: metric khoanh vùng thời điểm và endpoint, trace chỉ ra chặng chậm, log giải thích vì sao. Grep log trước là tìm kim đáy bể.",
      },
    },
    {
      id: "logging",
      scene: "logging",
      title: "Phần 2: Logging đúng cách",
      intro: [
        "**Structured logging (ghi log có cấu trúc) là cách ghi mỗi sự kiện thành object JSON có field rõ tên để tìm và lọc log chính xác.**",
        "### Ví dụ: thay câu văn tự do bằng log có field",
        "```java\nlog.info(\"Checkout ok for order 42 by user abc\");",
        "Với 20 pod và hàng triệu dòng mỗi giờ, muốn tìm mọi đơn của user abc phải viết regex (biểu thức tìm mẫu) cho từng kiểu câu. Log vẫn cần giải thích chính xác chuyện gì đã xảy ra, nhưng field riêng giúp tìm dễ hơn.",
        "Từ Spring Boot 3.4, bật JSON ngay bằng cấu hình có sẵn, không cần thêm thư viện:",
        "```text\nlogging.structured.format.console=ecs",
        "```java\nlog.atInfo()\n    .addKeyValue(\"orderId\", \"ord-42\")\n    .addKeyValue(\"userId\", \"abc\")\n    .log(\"Checkout ok\");",
        "Hệ thống gom log như ELK, Loki hoặc Datadog có thể lọc theo field như truy vấn database: `orderId = \"ord-42\"`. Các field có tên gồm `message`, `traceId`, `orderId`.",
        "### Chọn định dạng và nơi ghi",
        "| Cấu hình | Ý nghĩa |\n|---|---|\n| `logging.structured.format.console=ecs` | JSON theo Elastic Common Schema trên console |\n| `logging.structured.format.console=logstash` | JSON theo định dạng Logstash trên console |\n| `logging.structured.format.console=gelf` | JSON theo định dạng GELF của Graylog trên console |\n| `logging.structured.format.file` | Chọn định dạng JSON khi ghi ra file |",
        "### Thêm ngữ cảnh vào log",
        "- **MDC** (Mapped Diagnostic Context, vùng chứa ngữ cảnh log gắn với thread) giữ các field dùng chung cho log trong ngữ cảnh đó. Có thể thêm field riêng bằng `MDC.put`.",
        "- **Micrometer Tracing** (thư viện tích hợp tracing) đặt `traceId` và `spanId` (mã định danh một bước trong trace) vào MDC, nên JSON tự có hai field này. Nội dung nền đã có trong bài Microservices (Phần 6).",
        "- API fluent (chuỗi lời gọi) của SLF4J 2 cho phép thêm field cho từng sự kiện bằng `addKeyValue`, như ví dụ trên.",
        "Dòng log trong bảng bên dưới là dữ liệu đã chạy thật.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi dùng structured logging để log có field JSON thay vì chỉ là câu văn khó lọc. Từ Spring Boot 3.4, có thể bật sẵn bằng logging.structured.format.console=ecs mà không thêm thư viện. Micrometer Tracing đưa traceId và spanId vào MDC để nối log với trace. Field nghiệp vụ có thể thêm qua MDC.put hoặc addKeyValue của SLF4J 2.",
      ],
      board: {
        title: "Một dòng log có cấu trúc",
        highlight: "có cấu trúc",
        chips: ["ECS", "traceId", "MDC", "addKeyValue"],
        cards: [
          {
            title: "Code ghi log",
            diagram: {
              kind: "hub",
              inputs: [{ label: "MDC.put(\"orderId\", ...)" }, { label: "addKeyValue(\"paymentMethod\", ...)" }, { label: "traceId, spanId từ tracing" }],
              center: "Một object JSON",
              rulesTitle: "Mỗi giá trị thành một field",
              rules: ["Lọc theo field, không cần regex", "MDC phải xoá trong finally", "traceId tự có, không tự đặt"],
            },
            code: `MDC.put("orderId", "ord-42");
try {
    log.atInfo().addKeyValue("paymentMethod", method).log("Checkout ok");
} finally {
    MDC.remove("orderId");   // thread của Tomcat được dùng lại cho request sau
}`,
            takeaway: "Ngữ cảnh đi vào field, không nhét vào câu văn",
          },
          {
            title: "Kết quả thật với logging.structured.format.console=ecs",
            diagram: {
              kind: "pipe",
              from: "log.atInfo()...log(\"Checkout ok\")",
              via: "Boot 3.5 structured logging (ECS)",
              to: "JSON một dòng",
              skipped: ["logstash-logback-encoder", "logback.xml tự viết"],
              skippedLabel: "Không cần nữa từ Boot 3.4",
            },
            code: `{"@timestamp":"2026-11-24T15:10:13.085174Z","log":{"level":"INFO","logger":"com.shop.orderservice.demo.DemoController"},
 "process":{"pid":5667,"thread":{"name":"http-nio-8099-exec-2"}},"service":{"name":"order-service","node":{}},
 "message":"Checkout ok","traceId":"11de9b7c283ca840df1fbc4ac632da54","spanId":"08e0b1fad81c9a91",
 "orderId":"ord-42","paymentMethod":"momo","ecs":{"version":"8.11"}}`,
            notes: ["Đã chạy trên Spring Boot 3.5.16 (in ra một dòng, ở đây ngắt dòng cho dễ đọc). Không bật structured logging thì pattern mặc định in `[traceId-spanId]` sau tên thread."],
            takeaway: "traceId, orderId, paymentMethod đều là field lọc được",
          },
        ],
        conclusion: "**Kết luận:** log JSON có `traceId` là cầu nối từ trace sang log. Ở local vẫn có thể giữ log dạng chữ cho dễ đọc, chỉ bật JSON ở môi trường chạy thật.",
      },
      takeaway: {
        lines: [
          "Boot 3.4+: `logging.structured.format.console=ecs` (hoặc `logstash`, `gelf`) là có log JSON.",
          "Ngữ cảnh đặt bằng MDC hoặc `addKeyValue`, và luôn xoá MDC trong `finally`.",
        ],
      },
      trap: {
        title: "Quên xoá MDC",
        text: "MDC gắn với thread. Tomcat dùng lại thread cho request kế tiếp, nên `MDC.put` mà không `remove` thì request sau mang `orderId` của request trước. Log sai còn tệ hơn không có log.",
      },
      quiz: {
        question: "Spring Boot 3.5 cần gì để in log console dạng JSON theo Elastic Common Schema?",
        options: [
          "Thêm thư viện logstash-logback-encoder và viết logback-spring.xml",
          "Đặt `logging.structured.format.console=ecs`",
          "Đặt `logging.pattern.console=json`",
          "Không làm được, phải dùng Log4j2",
        ],
        answer: 1,
        explain: "Structured logging có sẵn từ Boot 3.4 với ba định dạng ecs, logstash, gelf. Đã chạy: mỗi dòng log thành một object JSON có cả traceId và field MDC.",
      },
      parts: [
        {
          id: "log-level-safety",
          title: "Log level, dữ liệu nhạy cảm và chi phí log",
          intro: [
            "**Log level (mức log) giúp chọn độ quan trọng của sự kiện, để log đủ ích cho điều tra mà không lộ dữ liệu hay tốn chi phí vô ích.**",
            "### Ví dụ: chỉ ghi field đã chọn",
            "```java\n// Tránh: request có thể chứa mật khẩu hoặc token.\nlog.info(\"Login {}\", request);\n\n// Chỉ ghi mã định danh cần cho điều tra.\nlog.info(\"Login userId={}\", userId);\nlog.debug(\"x={}\", x);",
            "### Chọn mức log",
            "Thứ tự từ thấp tới cao là `TRACE`, `DEBUG`, `INFO`, `WARN`, `ERROR`. Production thường đặt `INFO`.",
            "| Mức | Khi dùng |\n|---|---|\n| `ERROR` | Thao tác thất bại cần người xem: thanh toán lỗi, không ghi được DB. Mỗi dòng phải đáng để đọc |\n| `WARN` | Bất thường nhưng hệ thống tự xử lý được: retry lần 2 thành công, dùng giá trị mặc định |\n| `INFO` | Mốc nghiệp vụ quan trọng: đơn tạo xong, job chạy xong. Không log mỗi vòng lặp |\n| `DEBUG` | Chi tiết dò lỗi, tắt ở production |",
            "Có thể bật `DEBUG` tạm cho một package qua `POST /actuator/loggers/{tên}` mà không restart. Phải bảo vệ endpoint này.",
            "### Giữ dữ liệu nhạy cảm ngoài log",
            "- Không log mật khẩu, token, số thẻ, CVV (mã bảo mật thẻ), OTP (mã dùng một lần), số CCCD. Hạn chế email và số điện thoại.",
            "- Log được copy sang nhiều hệ thống, giữ hàng tháng và nhiều người đọc được. Dữ liệu lộ trong log có phạm vi lộ rất rộng.",
            "- Chỉ log id và field đã chọn. Khi thật cần, che bớt giá trị, chẳng hạn `****1234`.",
            "### Chi phí log đến từ đâu?",
            "- CPU phải format chuỗi và serialize (chuyển dữ liệu thành) JSON.",
            "- Ghi log tốn I/O (đọc ghi dữ liệu), còn hệ thống gom log tính tiền lưu trữ theo GB.",
            "- Một dòng `INFO` trong vòng lặp 10.000 phần tử, nhân 20 pod, có thể tốn hơn cả máy chạy app. Đây là ví dụ về chi phí, không phải số đo đã chạy.",
            "- Dùng placeholder (chỗ thế giá trị) như `log.debug(\"x={}\", x)` thay vì nối chuỗi, để không format khi level tắt.",
            "### Bẫy hay gặp",
            "- **Log cả request hoặc entity:** `toString()` của entity có thể in hết field, gồm dữ liệu nhạy cảm.",
            "- **Log từng request chỉ để đếm:** log dùng để giải thích sự kiện. Muốn đếm thì dùng metric.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Tôi chọn log level theo mức quan trọng: INFO cho mốc nghiệp vụ, WARN cho bất thường tự xử lý được, ERROR cho thất bại cần người xem. DEBUG dùng để dò lỗi và thường tắt ở production, có thể bật tạm theo package qua endpoint được bảo vệ. Tôi không log dữ liệu nhạy cảm hay nguyên request, chỉ ghi id và field đã chọn. Log tốn CPU, I/O và lưu trữ, nên tôi dùng placeholder và dùng metric cho việc đếm.",
          ],
          trap: {
            title: "Log nguyên entity hoặc request body",
            text: "`log.info(\"Login {}\", request)` với record có field `password` sẽ in mật khẩu ra log. Tương tự `toString()` do Lombok sinh cho entity Customer in cả số điện thoại và địa chỉ. Chỉ log id và những field đã chọn.",
          },
          quiz: {
            question: "Cần đếm số đơn tạo thành công mỗi phút để vẽ dashboard. Cách nào hợp lý?",
            options: [
              "Log INFO mỗi đơn rồi đếm số dòng log trong hệ thống gom log",
              "Tăng một Counter của Micrometer mỗi khi tạo đơn",
              "Log ERROR mỗi đơn cho dễ thấy",
              "Ghi vào một bảng đếm trong database",
            ],
            answer: 1,
            explain: "Đếm là việc của metric: một con số trong bộ nhớ, gửi đi định kỳ, gần như không tốn gì. Đếm bằng log tốn I/O, tiền lưu trữ, và chậm khi truy vấn.",
          },
        },
      ],
    },
    {
      id: "metrics",
      scene: "metrics",
      title: "Phần 3: Metric với Micrometer và Actuator",
      intro: [
        "**Micrometer là API trung gian để ghi metric một lần và đưa số đo tới hệ thống lưu, theo dõi metric mình chọn.**",
        "### Ví dụ: đếm đơn đã tạo",
        "```java\nCounter.builder(\"orders.placed\")\n    .register(registry)\n    .increment();",
        "`registry` là `MeterRegistry` của Micrometer, nơi đăng ký các **meter** (bộ đo). Log giải thích từng sự kiện, còn metric cho biết hệ thống có đang khoẻ không.",
        "### Bật metric trong Spring Boot",
        "Thêm `spring-boot-starter-actuator` và `micrometer-registry-prometheus`, rồi mở endpoint:",
        "```text\nmanagement.endpoints.web.exposure.include=health,info,prometheus",
        "- **Actuator** (bộ endpoint quản trị của Boot) cung cấp endpoint metric. Boot tự đo `http_server_requests_seconds` cho mọi controller, cùng metric JVM, HikariCP và Tomcat.",
        "- Micrometer giống SLF4J cho log: code ghi một lần, chọn **backend** (hệ thống nhận metric) bằng dependency `micrometer-registry-*`. Có thể dùng Prometheus, Datadog hoặc CloudWatch.",
        "### Chọn đúng loại meter",
        "| Meter | Đo gì? | Cách đọc |\n|---|---|---|\n| Counter (bộ đếm) | Số chỉ tăng: số đơn đã tạo, số lỗi | Xem tốc độ tăng, không chỉ giá trị tuyệt đối |\n| Gauge (số đo hiện tại) | Giá trị lên xuống: số phần tử trong queue, connection đang dùng | Micrometer đọc giá trị lúc thu thập |\n| Timer (bộ đo thời gian) | Thời gian và số lần thực hiện | Xuất `count`, `sum`, `max` |\n| DistributionSummary (bộ đo phân phối giá trị) | Như Timer nhưng không đo thời gian: kích thước payload, số tiền | Theo dõi phân phối giá trị |",
        "### Prometheus lấy dữ liệu thế nào?",
        "- Prometheus dùng **pull** (chủ động kéo dữ liệu): cứ vài chục giây gọi `GET /actuator/prometheus` của mỗi instance (bản chạy ứng dụng).",
        "- Tên metric đổi dấu chấm thành gạch dưới. Counter thêm hậu tố `_total`, Timer dùng đơn vị `_seconds`.",
        "Code và output trong bảng bên dưới lấy từ lần chạy thật.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Micrometer là API trung gian cho metric, tương tự SLF4J cho log. Trong Spring Boot, tôi dùng Actuator và registry phù hợp để xuất metric, chẳng hạn cho Prometheus kéo từ /actuator/prometheus. Counter đo số lần, Gauge đo giá trị hiện tại, Timer đo thời gian, còn DistributionSummary đo phân phối giá trị không phải thời gian. Boot đã đo sẵn HTTP, JVM và pool, nên tôi bổ sung metric nghiệp vụ thay vì tự đo lại mọi thứ.",
      ],
      board: {
        title: "Từ code tới /actuator/prometheus",
        highlight: "/actuator/prometheus",
        chips: ["Counter", "Timer", "Histogram", "Prometheus"],
        cards: [
          {
            title: "Timer và Counter tự định nghĩa",
            diagram: {
              kind: "hub",
              inputs: [{ label: "Timer checkout.duration", mark: "calc" }, { label: "Counter orders.placed", mark: "plus" }, { label: "tag payment_method" }],
              center: "MeterRegistry",
              rulesTitle: "Registry lo phần còn lại",
              rules: ["Đổi tên sang kiểu Prometheus", "Giữ giá trị trong bộ nhớ", "Trả về khi Prometheus gọi"],
            },
            code: `Timer checkoutTimer = Timer.builder("checkout.duration")
        .description("Thời gian xử lý checkout")
        .publishPercentileHistogram()          // xuất bucket cho p95, p99
        .register(registry);

checkoutTimer.recordCallable(() -> {
    // ... xử lý checkout
    Counter.builder("orders.placed").tag("payment_method", method)
           .register(registry).increment();
    return "ok";
});`,
            takeaway: "Ghi metric một lần, backend chọn bằng dependency",
          },
          {
            title: "Output thật sau 4 request (3 card, 1 momo)",
            diagram: {
              kind: "pipe",
              from: "GET /actuator/prometheus",
              via: "PrometheusMeterRegistry",
              to: "Text format của Prometheus",
              skipped: ["Tự viết endpoint", "Ghi metric vào DB"],
              skippedLabel: "Không cần",
            },
            code: `# TYPE orders_placed_total counter
orders_placed_total{payment_method="card"} 3.0
orders_placed_total{payment_method="momo"} 1.0
# TYPE checkout_duration_seconds histogram
checkout_duration_seconds_bucket{le="0.022369621"} 2
checkout_duration_seconds_bucket{le="0.027962026"} 3
checkout_duration_seconds_bucket{le="+Inf"} 4
checkout_duration_seconds_count 4
checkout_duration_seconds_sum 0.130600999
checkout_duration_seconds_max 0.062756541
http_server_requests_seconds_count{error="none",exception="none",method="GET",outcome="SUCCESS",status="200",uri="/demo/checkout"} 4`,
            notes: ["Đã chạy trên Spring Boot 3.5.16, đã lược bớt các bucket ở giữa. Bucket là luỹ kế: `le=\"0.027962026\"} 3` nghĩa là 3 request xong trong 28 ms."],
            takeaway: "Trung bình 32,7 ms (sum/count), chậm nhất 62,8 ms",
          },
        ],
        conclusion: "**Kết luận:** `uri` trong `http_server_requests` là **template** (`/orders/{id}`), không phải đường dẫn thật, chính là để tránh vấn đề ở phần sau.",
      },
      takeaway: {
        lines: [
          "Counter chỉ tăng, Gauge lên xuống, Timer đo thời gian và đếm, DistributionSummary cho giá trị khác thời gian.",
          "Actuator + `micrometer-registry-prometheus` + mở `prometheus` trong exposure là có `/actuator/prometheus`.",
        ],
      },
      trap: {
        title: "Gauge trỏ vào object bị dọn",
        text: "`registry.gauge(\"queue.size\", new ArrayList<>(), List::size)` chỉ giữ **tham chiếu yếu** tới object. Không ai khác giữ list đó thì GC dọn và gauge trả `NaN`. Truyền vào object đang được giữ ở nơi khác (một field của bean).",
      },
      quiz: {
        question: "Muốn biết số message đang chờ trong một queue nội bộ (lên xuống liên tục). Dùng loại meter nào?",
        options: ["Counter", "Gauge", "Timer", "Không cần metric, log là đủ"],
        answer: 1,
        explain: "Giá trị hiện tại, tăng giảm được là Gauge. Counter chỉ tăng nên chỉ hợp cho số lần một việc đã xảy ra.",
      },
      parts: [
        {
          id: "cardinality",
          title: "Tag và cardinality explosion",
          intro: [
            "**Cardinality (số chuỗi dữ liệu riêng) là số time series mà metric tạo ra, cần giới hạn để không làm cạn bộ nhớ và chậm truy vấn.**",
            "**Tag** (nhãn, Prometheus gọi là label) tách metric theo chiều như `payment_method=\"card\"` hoặc `\"momo\"`. Mỗi tổ hợp giá trị tag tạo một **time series** (chuỗi số đo theo thời gian) riêng mà Prometheus phải lưu.",
            "### Ví dụ: đổi tag theo user thành nhóm có giới hạn",
            "```java\n// Tránh: mỗi user tạo một series mới.\nCounter.builder(\"orders.by.user\")\n    .tag(\"user_id\", userId)\n    .register(registry).increment();\n\n// Dùng nhóm có giới hạn giá trị.\nCounter.builder(\"orders.placed\")\n    .tag(\"payment_method\", method) // card, momo, cod\n    .register(registry).increment();",
            "### Tag nào nên dùng?",
            "| Tag | Số giá trị | Hệ quả |\n|---|---|---|\n| `method`, `status`, `payment_method` | Ít, có giới hạn và biết trước | Số series được kiểm soát |\n| `userId`, `orderId`, email, URL thô | Tăng theo dữ liệu mới | Mỗi giá trị mới tạo series mới; 1 triệu user tạo 1 triệu series cho một counter |",
            "### Histogram nhân thêm số series",
            "**Histogram** (phân phối theo khoảng) chia giá trị vào các **bucket** (khoảng đếm). Với Timer, mỗi bucket lại cần series riêng.",
            "Đã chạy thử: một Timer không có tag đã xuất **69 dòng** `_bucket`. Nhân số bucket với số tổ hợp giá trị tag sẽ ra số series bucket cần lưu.",
            "- Prometheus tốn RAM hơn, truy vấn chậm hơn khi số series tăng vọt.",
            "- App cũng tốn bộ nhớ vì giữ từng meter.",
            "### Bẫy hay gặp",
            "- **Dùng metric để tra từng user:** không gắn `userId` làm tag. Muốn tìm một user thì tra log hoặc trace bằng `userId`.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Cardinality là số time series mà metric tạo ra từ các tổ hợp giá trị tag. Tôi chỉ dùng tag có tập giá trị hữu hạn, biết trước như method, status hoặc phương thức thanh toán. userId, orderId hay URL thô làm số series tăng theo dữ liệu, khiến Prometheus và app tốn bộ nhớ, truy vấn chậm. Histogram còn nhân thêm series theo bucket, nên dữ liệu từng user phải tra qua log hoặc trace.",
          ],
          compare: [
            way(
              "Tag theo userId",
              `Counter.builder("orders.by.user")
       .tag("user_id", userId)      // mỗi user một series
       .register(registry).increment();`,
              [
                ask("5 user khác nhau gọi, mỗi người 1 lần", bad("Đã chạy: `/actuator/prometheus` có 5 dòng `orders_by_user_total{user_id=\"user-1\"} 1.0` tới `user-5`. Mỗi user mới là một series mới.")),
                ask("Hệ thống có 1 triệu user", bad("1 triệu series cho một counter. Prometheus hết RAM, dashboard truy vấn không nổi.")),
              ],
              "Số series tăng theo số user: cardinality explosion.",
            ),
            way(
              "Tag có giới hạn",
              `Counter.builder("orders.placed")
       .tag("payment_method", method)   // card, momo, cod
       .register(registry).increment();`,
              [
                ask("4 đơn từ nhiều user", ok("Đã chạy: chỉ 2 dòng, `payment_method=\"card\"} 3.0` và `\"momo\"} 1.0`.")),
                ask("Cần biết user nào đặt đơn nào", ok("Tra log JSON theo field `userId` hoặc trace. Metric không phải nơi lưu từng user.")),
              ],
              "Số series cố định theo số phương thức thanh toán.",
            ),
          ],
          widgetTitle: "Chọn cách gắn tag, xem số series",
          takeaway: {
            lines: ["Tag chỉ nhận giá trị có giới hạn và biết trước. userId, orderId, email, URL thô thuộc về log và trace."],
          },
          trap: {
            title: "Tag theo userId",
            text: "Câu hỏi phỏng vấn kinh điển: “Muốn đo latency theo từng user thì sao?”. Trả lời: không gắn tag userId vào metric. Gắn tag theo nhóm có giới hạn (gói dịch vụ, khu vực), còn từng user thì tìm qua log và trace.",
          },
          quiz: {
            question: "Tag nào an toàn để gắn vào metric `http_server_requests`?",
            options: ["`orderId`", "`status` (200, 404, 500...)", "Đường dẫn thô `/orders/12345`", "`email` của khách"],
            answer: 1,
            explain: "status có vài chục giá trị là cùng. orderId, email và URL thô có số giá trị không giới hạn, mỗi giá trị là một time series mới.",
          },
        },
        {
          id: "percentiles",
          senior: true,
          title: "Histogram và percentile: vì sao không dùng trung bình",
          intro: [
            "**Percentile (phân vị) cho biết ngưỡng thời gian của một tỉ lệ request, giúp thấy nhóm chậm mà số trung bình che mất.**",
            "### Ví dụ: trung bình ổn nhưng khách vẫn chờ lâu",
            "Đây là ví dụ tính toán: 99 request mất 50 ms và 1 request mất 5 giây có trung bình gần 100 ms. Trông có vẻ ổn, nhưng cứ 100 khách có 1 người chờ 5 giây.",
            "Một trang gọi 20 API có xác suất khoảng 18% gặp ít nhất một lời gọi thuộc nhóm 1% chậm. **p99** là mức mà 99% request nhanh hơn.",
            "### Cách 1: app tính sẵn percentile",
            "```java\nTimer.builder(\"checkout.duration\")\n    .publishPercentiles(0.95, 0.99)\n    .register(registry);",
            "App tự tính rồi xuất sẵn p95, p99. Không thể cộng hoặc lấy trung bình p99 của từng instance để ra p99 của cả cụm.",
            "### Cách 2: xuất histogram rồi tính ở Prometheus",
            "```java\nTimer.builder(\"checkout.duration\")\n    .publishPercentileHistogram()\n    .register(registry);",
            "App xuất bucket đếm luỹ kế, như output đã có ở trên. Prometheus cộng bucket của mọi instance rồi tính percentile cho cả cụm:",
            "```text\nhistogram_quantile(0.99, sum by (le) (rate(checkout_duration_seconds_bucket[5m])))",
            "Với metric HTTP có sẵn của Boot, bật histogram bằng property:",
            "```text\nmanagement.metrics.distribution.percentiles-histogram.http.server.requests=true",
            "### Chọn cách xuất",
            "| Cách | Tính ở đâu? | Gộp nhiều instance? | Chi phí |\n|---|---|---|---|\n| `publishPercentiles(...)` | Trong app | Không gộp các p99 bằng cộng hay trung bình | Xuất sẵn con số percentile |\n| `publishPercentileHistogram()` | Prometheus, sau khi cộng bucket | Tính được percentile cho cả cụm | Mỗi Timer thêm vài chục series bucket, phải kiểm soát cardinality |",
            "### Bẫy hay gặp",
            "- **Lấy trung bình các p99:** không ra p99 của cả cụm. Dùng histogram để gộp phân phối trước khi tính.",
            "- **Dùng `_max` thay percentile:** `_max` chỉ là giá trị lớn nhất trong một cửa sổ thời gian ngắn. Nó hữu ích nhưng không thay được percentile.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Tôi nhìn p95 và p99 vì trung bình có thể che nhóm request rất chậm. publishPercentiles tính percentile trong từng app, nhưng không thể lấy trung bình các p99 để ra p99 của cụm. Với nhiều instance, tôi xuất histogram, cộng bucket ở Prometheus rồi dùng histogram_quantile để tính. Đổi lại histogram tăng số series, còn max chỉ phản ánh giá trị lớn nhất trong một cửa sổ ngắn.",
          ],
          takeaway: {
            lines: ["Nhìn p95, p99 thay vì trung bình. Chạy nhiều instance thì xuất histogram và tính percentile ở Prometheus, đừng lấy trung bình các p99."],
          },
          quiz: {
            question: "Có 5 instance, mỗi instance tự xuất p99 bằng `publishPercentiles(0.99)`. Lấy trung bình 5 con số đó có ra p99 của cả cụm không?",
            options: [
              "Có, vì 5 instance nhận tải như nhau",
              "Không, percentile không cộng hay lấy trung bình được; cần xuất histogram rồi tính trên tổng bucket",
              "Có, nếu lấy max thay vì trung bình",
              "Không cần quan tâm, p99 nào cũng như nhau",
            ],
            answer: 1,
            explain: "Percentile là giá trị trên phân phối. Gộp phân phối (cộng bucket) rồi mới tính được percentile; gộp các percentile đã tính thì sai.",
          },
        },
        {
          id: "red-use-slo",
          senior: true,
          title: "RED, USE, SLI, SLO và error budget",
          intro: [
            "**RED và USE là hai khung chọn metric để nhìn sức khoẻ service và tài nguyên, thay vì lạc giữa hàng trăm số đo.**",
            "### Ví dụ: nhìn service rồi nhìn connection pool",
            "| Khung | Dùng cho | Cần đo | Ví dụ metric |\n|---|---|---|---|\n| RED | Service nhận request | Rate (số request mỗi giây), Errors (tỉ lệ lỗi), Duration (phân phối thời gian, p99) | Cả ba lấy từ `http_server_requests_seconds` |\n| USE | CPU, connection pool, thread pool, ổ đĩa | Utilization (mức sử dụng), Saturation (mức xếp hàng chờ), Errors (lỗi) | `hikaricp_connections_active` cho biết utilization; `hikaricp_connections_pending` lớn hơn 0 cho thấy saturation |",
            "### Từ số đo tới mục tiêu với người dùng",
            "| Khái niệm | Nghĩa | Ví dụ hoặc vai trò |\n|---|---|---|\n| SLI, Service Level Indicator (chỉ số mức dịch vụ) | Tỉ lệ đo được | Phần trăm request checkout thành công và xong dưới 500 ms |\n| SLO, Service Level Objective (mục tiêu mức dịch vụ) | Mục tiêu nội bộ cho SLI | Đạt 99,9% trong 30 ngày |\n| SLA, Service Level Agreement (thoả thuận mức dịch vụ) | Hợp đồng với khách, có phạt | Thường lỏng hơn SLO |\n| Error budget (ngân sách lỗi) | Phần được phép hỏng, bằng 100% trừ SLO | Quyết định còn dư địa thử nghiệm hay cần ưu tiên ổn định |",
            "### Error budget theo request",
            "- SLO 99,9% cho phép tối đa **1 request không đạt SLI trên mỗi 1.000 request** trong kỳ đo. Với SLI checkout ở trên, request lỗi hoặc thành công nhưng quá 500 ms đều không đạt.",
            "- Ví dụ 30 ngày có 1 triệu lượt checkout thì budget là **1.000 lượt không đạt SLI**. Các lượt này dồn vào một phút hay rải cả tháng vẫn tính vào cùng budget.",
            "- Còn budget thì có thể deploy nhanh và thử nghiệm. Hết budget thì dừng tính năng mới, ưu tiên độ ổn định.",
            "### Error budget theo thời gian",
            "Nếu SLI tính bằng số phút dịch vụ được coi là khoẻ, SLO 99,9% trong 30 ngày cho phép hỏng 0,1% của 43.200 phút, tức khoảng **43,2 phút**. Đây là phép tính theo mục tiêu, không phải số đo thử nghiệm.",
            "### Bẫy hay gặp",
            "- **Đổi budget theo phút thành budget theo request:** hai cách đo không đổi qua lại được, trừ khi tải đều.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Tôi dùng RED để nhìn rate, lỗi và thời gian của service, còn USE để nhìn mức dùng, hàng chờ và lỗi của tài nguyên. SLI là tỉ lệ đo được, SLO là mục tiêu nội bộ, SLA là hợp đồng có phạt với khách. Error budget bằng 100% trừ SLO, nhưng phải phân biệt cách đếm request với cách đếm thời gian. Còn budget thì có thể thử nghiệm và deploy nhanh; hết budget thì ưu tiên ổn định thay vì tính năng mới.",
          ],
          drill: {
            choices: ["RED", "USE"],
            items: [
              { q: "Số request mỗi giây vào /orders tăng gấp đôi", a: "RED", why: "Rate của một service nhận request." },
              { q: "`hikaricp_connections_pending` đứng ở 15 suốt 10 phút", a: "USE", why: "Saturation của tài nguyên connection pool: request đang xếp hàng chờ connection." },
              { q: "Tỉ lệ 5xx của payment-service lên 3%", a: "RED", why: "Errors của một service." },
              { q: "Thread pool của @Async dùng 100% thread và queue bắt đầu đầy", a: "USE", why: "Utilization và saturation của một tài nguyên bên trong." },
            ],
            summary: "RED nhìn service từ phía người gọi, USE nhìn tài nguyên bên trong. Triệu chứng thấy ở RED, nguyên nhân thường lộ ra ở USE.",
          },
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["SLI đo được, SLO là mục tiêu, error budget = 100% trừ SLO. SLI theo request: 99,9% trên 1 triệu request cho 1.000 request lỗi. SLI theo thời gian: 43,2 phút trong 30 ngày."],
          },
          quiz: {
            question: "SLO: 99,9% request checkout thành công trong 30 ngày (SLI đếm theo request). Tháng này có 2 triệu lượt checkout. Error budget là bao nhiêu?",
            options: ["Khoảng 2.000 request lỗi, bất kể chúng dồn vào một phút hay rải cả tháng", "Khoảng 43,2 phút downtime, tính bằng 0,1% của 43.200 phút", "20.000 request lỗi, vì 1% của 2 triệu", "Không có, SLO 99,9% nghĩa là không được lỗi request nào"],
            answer: 0,
            explain: "SLI đếm theo request thì budget = 0,1% của tổng request = 2.000. Con số 43,2 phút chỉ đúng khi SLI đo theo thời gian. 20.000 là 1%, tức SLO 99%.",
          },
        },
      ],
    },
    {
      id: "tracing",
      scene: "tracing",
      title: "Phần 4: Distributed tracing đi sâu",
      intro: [
        "**Distributed tracing (theo dấu request qua nhiều service) nối các đoạn xử lý thành một hành trình để biết thời gian và lỗi nằm ở đâu.**",
        "### Ví dụ: truyền trace qua HTTP header",
        "```text\ntraceparent: 00-<traceId>-<parentSpanId>-<flags>",
        "Đây là khuôn dạng header, không phải output chương trình. Service nhận header sẽ tiếp tục trace đó thay vì tạo trace mới.",
        "### Trace gồm những gì?",
        "| Thành phần | Ý nghĩa | Dữ liệu |\n|---|---|---|\n| Trace | Toàn bộ hành trình của một request | `traceId` dài 32 ký tự hex (hệ thập lục phân) |\n| Span (đoạn xử lý) | Một việc như xử lý HTTP, chạy SQL, gọi service khác | `spanId` dài 16 ký tự hex, thời điểm bắt đầu, thời lượng, parent span (span cha) |",
        "Các span nối theo quan hệ cha con thành cây. `traceId` cũng nối log của nhiều service, nhưng HTTP client phải được **instrument** (gắn cơ chế tracing) mới truyền được context. Nội dung nền đã có trong bài Microservices (Phần 6).",
        "### Context propagation qua W3C Trace Context",
        "**Context propagation** (truyền ngữ cảnh trace) dùng header `traceparent` theo chuẩn W3C Trace Context.",
        "- `00` là version (phiên bản).",
        "- `traceId` xác định trace, `parentSpanId` xác định span cha để nối cây xử lý.",
        "- `flags` (cờ điều khiển) bằng `01` nghĩa là trace đã được chọn lấy mẫu.",
        "### Spring Boot gửi span đi đâu?",
        "| Lớp | Vai trò | Cách chọn |\n|---|---|---|\n| Micrometer Tracing | API tracing, giống SLF4J cho log | Code dùng API chung |\n| Bridge (cầu nối) | Chọn thư viện tracing thực sự | `micrometer-tracing-bridge-otel` dùng OpenTelemetry, hoặc `micrometer-tracing-bridge-brave` dùng Brave |\n| Exporter (bộ gửi dữ liệu) | Gửi span qua OTLP, giao thức truyền dữ liệu của OpenTelemetry | Thêm `opentelemetry-exporter-otlp` |\n| Collector (bộ nhận dữ liệu) | Nhận span: Jaeger, Tempo, OpenTelemetry Collector | Đặt địa chỉ ở `management.otlp.tracing.endpoint` |",
        "Bảng bên dưới dùng request có `traceparent` tự đặt để đối chiếu log và span nhận ở Jaeger.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Một trace là hành trình của một request, gồm các span có thời gian và quan hệ cha con. W3C Trace Context truyền traceId cùng span cha qua header traceparent để service sau tiếp tục cùng trace. Trong Spring Boot 3, Micrometer Tracing cung cấp API và bridge chọn OpenTelemetry hoặc Brave. Với OpenTelemetry, exporter gửi span qua OTLP tới địa chỉ collector đã cấu hình. Client cần được instrument thì context mới đi qua lời gọi giữa các service.",
      ],
      board: {
        title: "Một header traceparent đi qua app",
        highlight: "traceparent",
        chips: ["W3C", "traceId", "spanId", "OTLP", "Jaeger"],
        cards: [
          {
            title: "Gửi request với traceId có sẵn",
            diagram: {
              kind: "flow",
              steps: ["Client gửi traceparent", "Tracing filter đọc header", "Span mới, cùng traceId, parent là span của client", "Log in traceId đó"],
              ok: ["Có header hợp lệ", "Tiếp tục trace của bên gọi"],
              bad: ["Không có header", "Bắt đầu trace mới"],
              neutral: true,
            },
            code: `$ curl -H 'traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01' \\
       localhost:8099/demo/checkout

... "message":"Checkout ok method=card","traceId":"4bf92f3577b34da6a3ce929d0e0e4736","spanId":"67906c1b470aba3e" ...`,
            notes: ["Đã chạy: traceId trong log đúng bằng traceId gửi trong header. spanId thì mới, vì đây là span của order-service."],
            takeaway: "Cùng traceId, span mới, parent là bên gọi",
          },
          {
            title: "Span mà Jaeger nhận qua OTLP",
            diagram: {
              kind: "pipe",
              from: "Span trong app",
              via: "OTLP HTTP tới :4318/v1/traces",
              to: "Jaeger, Tempo, OTel Collector",
              skipped: ["Gửi đồng bộ trong request", "Ghi span vào log"],
              skippedLabel: "Exporter gửi theo lô ở thread riêng",
            },
            code: `span                         spanID            parent            thời lượng
http get /demo/checkout      6d065a517449c948  00f067aa0ba902b7  167141 µs
security filterchain before  287875d40ddffaad  6d065a517449c948    1503 µs
authorize request            c47e724e4b4b9cf4  287875d40ddffaad     647 µs
secured request              67906c1b470aba3e  6d065a517449c948  141342 µs
security filterchain after   96bda908415f5a77  6d065a517449c948     387 µs`,
            notes: ["Đã chạy: lấy từ API của Jaeger 1.62 theo traceId trên. Span gốc của app có parent là `00f067aa0ba902b7`, đúng spanId của client trong header."],
            takeaway: "Cây span cho thấy thời gian nằm ở đâu",
          },
        ],
        conclusion: "**Kết luận:** `traceparent` mang traceId và span cha qua ranh giới service. Exporter gửi span ra ngoài bất đồng bộ, collector chết thì app vẫn chạy.",
      },
      after: [
        "Khi chạy mà chưa có collector ở địa chỉ cấu hình, app vẫn trả lời bình thường, chỉ in `ERROR ... HttpExporter : Failed to export spans` (đã chạy). Đó là lý do tracing không được làm request chậm hay lỗi: exporter gom span theo lô và gửi ở thread riêng.",
      ],
      takeaway: {
        lines: [
          "Micrometer Tracing là API, bridge OTel hoặc Brave là bản cài đặt, OTLP exporter gửi span tới collector.",
          "`traceparent` = version, traceId, span cha, flags. Có header thì tiếp tục trace, không có thì tạo trace mới.",
        ],
      },
      quiz: {
        question: "Service B nhận request có header `traceparent: 00-4bf9...4736-00f0...02b7-01`. Span đầu tiên B tạo ra có đặc điểm gì?",
        options: [
          "traceId mới, không liên quan tới A",
          "Cùng traceId 4bf9...4736, spanId mới, parent là 00f0...02b7",
          "Cùng traceId và cùng spanId 00f0...02b7",
          "B không tạo span vì A đã tạo rồi",
        ],
        answer: 1,
        explain: "Đã chạy: log và Jaeger đều cho thấy cùng traceId, span mới 6d06...c948 với parent là 00f067aa0ba902b7 từ header.",
      },
      parts: [
        {
          id: "sampling",
          senior: true,
          title: "Sampling: lấy mẫu bao nhiêu trace",
          intro: [
            "**Sampling (lấy mẫu trace) là chọn một phần trace để lưu, nhằm giảm CPU, băng thông và tiền lưu trữ span.**",
            "### Ví dụ: cấu hình tỉ lệ lấy mẫu",
            "```text\nmanagement.tracing.sampling.probability=0.1",
            "Spring Boot mặc định lấy mẫu 10%. Trong bài lab, giá trị là `1.0` để request nào cũng có trace.",
            "### Hai cách quyết định giữ trace",
            "| Cách | Quyết định lúc nào? | Lợi ích | Đánh đổi |\n|---|---|---|---|\n| Head-based (quyết định ở đầu) | Tại service đầu tiên, ghi quyết định vào flags của `traceparent` | Rẻ, đơn giản; Micrometer Tracing dùng cách này | Có thể bỏ sót trace lỗi hoặc chậm |\n| Tail-based (quyết định ở cuối) | Collector đệm mọi span, đợi trace xong rồi giữ hoặc bỏ | Có thể giữ mọi trace lỗi hoặc chậm, chỉ lấy ít trace bình thường | Collector phải đệm nhiều dữ liệu; làm ở OpenTelemetry Collector, không phải app |",
            "### Quyết định đi theo trace",
            "- **Parent-based** (theo quyết định của span cha) nghĩa là service sau tôn trọng cờ lấy mẫu từ cha. Với các chặng được instrument và truyền context đầy đủ, trace được chọn sẽ có các span nối nhau, trace không được chọn thì không có span lưu lại.",
            "- Với head-based 10%, request lỗi đang tìm có 90% khả năng không có trace để xem.",
            "- `traceId` vẫn được tạo dù không lấy mẫu, nên log vẫn có thể dùng mã này để nối các dòng với nhau.",
            "Đã chạy thử: đặt `probability=0.0`, dòng log vẫn in `[aa5a90f0c27bbde0462a98886ed9a131-e564c10f9c003a42]`.",
            "### Bẫy hay gặp",
            "- **Không thấy trace thì nghĩ không có request:** sampling có thể bỏ trace đó. Vẫn tìm log theo `traceId` được.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Sampling giảm chi phí bằng cách chỉ lưu một phần trace. Head-based quyết định ở đầu, các service sau tôn trọng quyết định của cha, nên rẻ nhưng có thể bỏ sót request lỗi. Tail-based đợi trace xong ở collector rồi chọn giữ, nhờ đó có thể giữ trace lỗi và chậm nhưng cần đệm nhiều dữ liệu. Spring Boot mặc định lấy mẫu 10%, còn log vẫn có traceId ngay cả khi trace không được lưu.",
          ],
          takeaway: {
            lines: ["Head-based: quyết định ở đầu, rẻ, có thể bỏ sót trace lỗi. Tail-based: quyết định ở cuối tại collector, giữ được trace lỗi và chậm."],
          },
          quiz: {
            question: "Muốn chắc chắn giữ lại mọi trace có lỗi nhưng chỉ lưu 5% trace bình thường. Dùng cách nào?",
            options: [
              "Đặt `management.tracing.sampling.probability=0.05`",
              "Tail-based sampling ở OpenTelemetry Collector",
              "Đặt probability bằng 1.0 ở service đầu và 0.05 ở các service sau",
              "Tắt tracing, chỉ dùng log",
            ],
            answer: 1,
            explain: "Head-based quyết định trước khi biết request có lỗi hay không. Chỉ tail-based, đợi trace xong, mới chọn được theo kết quả.",
          },
        },
        {
          id: "async-context",
          title: "Thread khác thì mất context",
          intro: [
            "**Context propagation giữa các thread là chụp và khôi phục ngữ cảnh request để log và span con vẫn nối đúng trace khi chạy bất đồng bộ.**",
            "### Ví dụ: task chạy ở thread khác mất traceId",
            "```java\n@Async\npublic void send() {\n    log.info(\"Sending confirmation mail\");\n}",
            "**Trace context** (ngữ cảnh trace) và MDC nằm trong **ThreadLocal** (vùng dữ liệu riêng của từng thread). Thread chạy task không tự có context của thread đang xử lý request.",
            "- Chuyển việc qua `@Async`, `CompletableFuture.supplyAsync` hoặc `ExecutorService` tự tạo có thể làm log mất `traceId`.",
            "- Span con tạo ở thread mới cũng không nối vào trace request nếu context không được truyền.",
            "### Sửa executor do Boot tự cấu hình",
            "Khai báo bean sau trong class cấu hình Spring. `ContextPropagatingTaskDecorator` có từ Spring Framework 6.1, dùng được với các bản Spring Boot 3 dựa trên phiên bản này trở lên.",
            "```java\n@Bean\nContextPropagatingTaskDecorator contextPropagatingTaskDecorator() {\n    return new ContextPropagatingTaskDecorator();\n}",
            "- **Task decorator** (bộ bọc task) chụp context lúc submit (gửi task), khôi phục trong thread chạy task và dọn khi xong.",
            "- Executor do Boot tự cấu hình, cũng là executor `@Async` dùng khi không tuỳ chỉnh, sẽ áp decorator này.",
            "### Executor nào cần tự xử lý?",
            "| Executor | Cách truyền context |\n|---|---|\n| Do Boot tự cấu hình | Khai báo bean `ContextPropagatingTaskDecorator` |\n| Tự tạo bằng `new` | Tự gắn decorator hoặc bọc bằng `ContextExecutorService.wrap(...)` của Micrometer Context Propagation |",
            "### Bẫy hay gặp",
            "- **Có bean decorator thì mọi executor đều nhận:** Boot không biết executor tự tạo, nên chúng vẫn mất context nếu không được bọc.",
            "Chọn một cách trong bảng tương tác bên dưới để xem log thật ở thread `task-1`.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Trace context và MDC gắn với thread qua ThreadLocal nên task chạy ở thread khác không tự nhận chúng. Với executor do Boot tự cấu hình, tôi khai báo ContextPropagatingTaskDecorator để chụp context lúc submit, khôi phục khi chạy và dọn lúc xong. Executor tự tạo phải tự gắn decorator hoặc bọc bằng ContextExecutorService.wrap. Nhờ vậy log và span con trong task vẫn nối đúng trace của request.",
          ],
          compare: [
            way(
              "Không có decorator",
              `@Async
public void send() {
    log.info("Sending confirmation mail");
}`,
              [
                ask("Log trong controller", ok("Đã chạy: `[nio-8099-exec-4] [0f94c550cbd92a3e742c0b6e049fd33f-1e19c70261c6af7a] ... Checkout ok method=card`")),
                ask("Log trong @Async ở thread task-1", bad("Đã chạy: `[task-1] [                                                 ] ... Sending confirmation mail`. Ô traceId trống.")),
              ],
              "Thread của executor không thừa hưởng context.",
            ),
            way(
              "Bean ContextPropagatingTaskDecorator",
              `@Bean
ContextPropagatingTaskDecorator contextPropagatingTaskDecorator() {
    return new ContextPropagatingTaskDecorator();
}`,
              [
                ask("Log trong controller", ok("Đã chạy: `\"thread\":{\"name\":\"http-nio-8099-exec-2\"} ... \"traceId\":\"4bf92f3577b34da6a3ce929d0e0e4736\"`")),
                ask("Log trong @Async ở thread task-1", ok("Đã chạy: `\"thread\":{\"name\":\"task-1\"} ... \"traceId\":\"4bf92f3577b34da6a3ce929d0e0e4736\"`. Cùng traceId với controller.")),
              ],
              "Executor của Boot tự áp decorator, context đi theo task.",
            ),
          ],
          widgetTitle: "Chọn cấu hình, xem log ở thread task-1",
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["Context nằm trong ThreadLocal → task chạy ở thread khác không có → cần decorator chụp và khôi phục context."],
          },
          trap: {
            title: "Executor tự new",
            text: "Bean `ContextPropagatingTaskDecorator` chỉ được Boot áp vào executor do Boot tự cấu hình (hoặc builder của Boot). `Executors.newFixedThreadPool(10)` tự tạo thì vẫn mất context, phải tự bọc.",
          },
          quiz: {
            question: "Log trong method `@Async` không có traceId dù log ở controller có. Nguyên nhân là gì?",
            options: [
              "Sampling chỉ 10% nên log bị mất traceId",
              "Trace context nằm trong ThreadLocal của thread request; thread của executor không có nếu không dùng decorator",
              "Logback không in được MDC ở thread khác",
              "@Async tắt tracing",
            ],
            answer: 1,
            explain: "Đã chạy: không decorator thì dòng log ở `task-1` trống traceId; thêm bean ContextPropagatingTaskDecorator thì cùng traceId với controller.",
          },
        },
      ],
    },
    {
      id: "alerting-debug",
      scene: "alerting-debug",
      senior: true,
      title: "Phần 5: Alerting và debug sự cố thật",
      intro: [
        "**Alerting (cảnh báo vận hành) dùng triệu chứng ảnh hưởng người dùng để gọi người trực đúng lúc, còn metric nguyên nhân giúp chẩn đoán sau đó.**",
        "### Ví dụ: CPU cao chưa chắc khách gặp lỗi",
        "Một job batch (xử lý theo đợt) đẩy CPU lên 90% nhưng khách không bị ảnh hưởng. Alert chỉ dựa vào CPU vẫn có thể gọi người trực lúc 3 giờ sáng.",
        "| Loại tín hiệu | Ví dụ | Dùng làm gì? |\n|---|---|---|\n| Triệu chứng người dùng cảm nhận | Tỉ lệ lỗi tăng, p99 vượt SLO, error budget cháy nhanh | Alert gọi người trực |\n| Nguyên nhân bên trong | CPU 90%, một pod restart, GC (thu gom rác) dài, pool đầy | Dashboard để chẩn đoán |",
        "### Vì sao không gọi người chỉ vì metric nguyên nhân?",
        "- **Gây ồn:** CPU cao khi chạy batch có thể không làm khách chậm. Alert không đáng xử lý lặp lại nhiều lần khiến người trực bắt đầu bỏ qua.",
        "- **Bỏ sót:** không liệt kê hết được nguyên nhân. Lock DB, DNS (phân giải tên miền) chậm hoặc đối tác chậm có thể không làm CPU tăng.",
        "### Một alert cần những gì?",
        "- Ngưỡng gắn với SLO để phản ánh mục tiêu phục vụ người dùng.",
        "- Thời gian kéo dài, chẳng hạn `for: 10m`, để bỏ qua nhiễu ngắn.",
        "- Link tới dashboard hoặc **runbook** (hướng dẫn xử lý sự cố).",
        "- Cách nâng cao là **burn rate** (tốc độ tiêu ngân sách lỗi): alert khi error budget cháy nhanh gấp nhiều lần mức cho phép.",
        "### Bố trí dashboard cho từng service",
        "| Vị trí | Nội dung |\n|---|---|\n| Hàng trên: RED | Rate, error, p50, p95, p99 theo endpoint |\n| Hàng dưới: USE | Connection pool, thread, heap (vùng nhớ object), GC |\n| Mốc thời gian | Deploy để đối chiếu lúc metric thay đổi |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi đặt alert theo triệu chứng như lỗi tăng, p99 vượt SLO hoặc error budget cháy nhanh. CPU, pool và GC vẫn cần trên dashboard để tìm nguyên nhân, nhưng không nên tự động gọi người trực khi khách chưa bị ảnh hưởng. Alert cần ngưỡng gắn SLO, thời gian kéo dài và link dashboard hoặc runbook. Khi alert kêu, tôi khoanh vùng bằng metric, mở trace chậm rồi đọc log theo traceId.",
      ],
      drill: {
        choices: ["Nên alert (triệu chứng)", "Chỉ để trên dashboard (nguyên nhân)"],
        items: [
          { q: "p99 của /checkout trên 1 giây trong 10 phút liên tục, SLO là 500 ms", a: "Nên alert (triệu chứng)", why: "Người dùng đang chờ lâu, và vi phạm SLO." },
          { q: "CPU của một pod lên 92% trong lúc job đối soát chạy", a: "Chỉ để trên dashboard (nguyên nhân)", why: "Nếu latency và lỗi vẫn bình thường thì khách không bị ảnh hưởng." },
          { q: "Tỉ lệ 5xx của API đặt hàng vượt 2% trong 5 phút", a: "Nên alert (triệu chứng)", why: "Lỗi người dùng thấy trực tiếp." },
          { q: "Heap dùng 75%", a: "Chỉ để trên dashboard (nguyên nhân)", why: "Heap cao là bình thường với JVM; chỉ thành vấn đề khi kéo theo GC dài và latency tăng, lúc đó alert latency sẽ kêu." },
        ],
        summary: "Alert gọi người dậy khi người dùng bị ảnh hưởng. Nguyên nhân để trên dashboard, dùng lúc chẩn đoán.",
      },
      takeaway: {
        lines: ["Alert theo triệu chứng gắn với SLO, có thời gian kéo dài và link runbook. Nguyên nhân để trên dashboard."],
      },
      trap: {
        title: "Alert theo trung bình",
        text: "Alert “latency trung bình lớn hơn 1 giây” gần như không bao giờ kêu, vì đa số request nhanh kéo trung bình xuống. Alert theo p99 hoặc theo tỉ lệ request chậm hơn ngưỡng SLO.",
      },
      quiz: {
        question: "Vì sao không nên đặt alert gọi người trực khi CPU lớn hơn 85%?",
        options: [
          "Vì CPU không đo được trong Spring Boot",
          "Vì đó là nguyên nhân, có thể không ảnh hưởng người dùng (gây ồn), và nhiều sự cố không làm CPU tăng (bỏ sót)",
          "Vì Prometheus không lưu metric CPU",
          "Vì CPU luôn dưới 85%",
        ],
        answer: 1,
        explain: "Alert theo triệu chứng (lỗi, latency so với SLO) vừa ít ồn vừa bắt được cả những nguyên nhân chưa nghĩ tới. CPU để trên dashboard.",
      },
      parts: [
        {
          id: "debug-p99",
          senior: true,
          title: "Tình huống: API chậm ở p99",
          intro: [
            "**Debug p99 là lần theo nhóm request chậm từ metric tới trace và log, để sửa nguyên nhân mà số trung bình hoặc p50 che mất.**",
            "### Ví dụ: POST /orders chậm dù p50 vẫn thấp",
            "Đây là tình huống mẫu để luyện trả lời, **không phải sự cố đã chạy lại**. Mọi số dưới đây thuộc đề bài, không phải số đo thử nghiệm.",
            "| Thời điểm báo động | Endpoint | p99 | SLO | p50 |\n|---|---|---|---|---|\n| 14:10 | `POST /orders` | 2,5 giây | 500 ms | 60 ms |",
            "### Bước 1: khoanh vùng bằng metric",
            "- Hỏi: mọi endpoint hay chỉ `/orders`, mọi instance hay một pod, bắt đầu lúc nào? Có trùng deploy hoặc đợt tải tăng không?",
            "- Trong đề: chỉ `/orders`, mọi pod, bắt đầu từ 14:05. Rate tăng gấp 3 vì khuyến mãi, không có deploy.",
            "### Bước 2: nhìn USE của connection pool",
            "| Metric | Tình trạng trong đề |\n|---|---|\n| `hikaricp_connections_active` | Chạm max 10 |\n| `hikaricp_connections_pending` | Lên 40 |\n| `hikaricp_connections_acquire_seconds` | Tăng |\n| CPU, GC | Bình thường |",
            "Nghi ngờ lúc này là request đang **xếp hàng chờ connection**, chưa phải kết luận cuối.",
            "### Bước 3: mở trace của request chậm",
            "- Mở exemplar trên biểu đồ p99 hoặc lọc trace có thời lượng lớn hơn 2 giây.",
            "- Span HTTP mất 2,4 giây. Gần 2 giây là khoảng trống trước span SQL đầu tiên, tương ứng chờ lấy connection.",
            "- Span gọi `payment-service` mất 300 ms và nằm **bên trong transaction** (nhóm thao tác DB cùng commit hoặc rollback).",
            "### Bước 4: đọc log theo traceId",
            "- Log cho thấy `SELECT ... FOR UPDATE` trên bảng `stock` và lời gọi payment chạy trong cùng `@Transactional`.",
            "- Mỗi đơn giữ connection và lock suốt lúc chờ payment, khiến request tới sau khó lấy connection.",
            "### Bước 5: sửa rồi kiểm chứng",
            "- Chuyển lời gọi payment ra ngoài transaction hoặc tách bước. Đặt **timeout** (giới hạn thời gian chờ) cho client gọi payment.",
            "- Có thể tạm nâng pool, nhưng đó không phải cách sửa gốc.",
            "- Sau deploy, kiểm chứng p99 trên chính biểu đồ cũ và xác nhận `pending` về 0.",
            "- Cuối cùng viết **postmortem** (bản tổng kết sự cố), thêm panel (ô biểu đồ) hoặc alert còn thiếu.",
            "### Vì sao p50 không đổi mà p99 tăng?",
            "- Phần lớn request vẫn lấy connection ngay. Chỉ nhóm tới lúc pool đã hết mới phải xếp hàng.",
            "- Trung bình và p50 đều giấu nhóm này, nên không đủ để kết luận API vẫn nhanh.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Tôi khoanh vùng endpoint, pod và thời điểm bằng metric trước, rồi nhìn USE để tìm tài nguyên đang xếp hàng. Trong tình huống này, pool hết connection trong khi CPU và GC bình thường, nên tôi mở trace chậm để kiểm tra thời gian chờ connection. Log theo traceId cho thấy transaction giữ cả connection lẫn lock trong lúc gọi payment. Tôi đưa lời gọi ngoài transaction hoặc tách bước, đặt timeout, rồi kiểm chứng p99 và pending sau deploy. Tăng pool chỉ là biện pháp tạm, sau xử lý vẫn cần postmortem và bổ sung tín hiệu còn thiếu.",
          ],
          board: {
            title: "Debug p99 theo năm bước",
            highlight: "năm bước",
            chips: ["RED", "USE", "Trace", "Log", "Kiểm chứng"],
            cards: [
              {
                title: "Đi từ triệu chứng tới nguyên nhân gốc",
                diagram: {
                  kind: "flow",
                  steps: [
                    "Metric RED: chỉ /orders, mọi pod, từ 14:05, tải gấp 3",
                    "Metric USE: Hikari pending 40, active chạm max",
                    "Trace: 2 s chờ trước span SQL, payment nằm trong transaction",
                    "Log theo traceId: FOR UPDATE và gọi payment cùng một transaction",
                  ],
                  ok: ["Sửa gốc", "Gọi payment ngoài transaction, có timeout"],
                  bad: ["Chỉ chữa triệu chứng", "Tăng pool lên 100 rồi thôi"],
                },
                notes: ["Mỗi bước dùng đúng một trụ cột và thu hẹp phạm vi. Kết thúc bằng kiểm chứng trên chính metric đã báo động."],
                takeaway: "Khoanh vùng, chẩn đoán, sửa gốc, kiểm chứng",
              },
            ],
            conclusion: "**Kết luận:** câu trả lời tốt kể theo thứ tự metric, trace, log, và luôn kết thúc bằng việc chứng minh đã hết bằng số liệu.",
          },
          trap: {
            title: "Tăng pool là xong",
            text: "Nâng pool từ 10 lên 100 làm `pending` giảm lúc đầu, nhưng database phải gánh 100 connection mỗi pod nhân số pod, và lock vẫn bị giữ trong lúc chờ payment. Sửa gốc là rút ngắn thời gian giữ connection.",
          },
          quiz: {
            question: "p99 tăng từ 200 ms lên 2,5 s nhưng p50 vẫn 60 ms, `hikaricp_connections_pending` lên 40. Giả thuyết hợp lý nhất?",
            options: [
              "Mạng giữa client và server chậm đều",
              "Một phần request phải xếp hàng chờ connection vì pool đã hết, do mỗi request giữ connection quá lâu",
              "JVM thiếu CPU",
              "Logback ghi log quá nhiều",
            ],
            answer: 1,
            explain: "pending lớn hơn 0 là saturation của pool. Chỉ những request tới lúc pool đầy mới chậm, nên p99 tăng còn p50 không đổi. Trace sẽ cho thấy khoảng chờ trước span SQL.",
          },
        },
      ],
    },
  ],
  modelAnswer:
    "Em chia observability thành ba trụ cột. Metric cho biết có vấn đề không và từ lúc nào, trace cho biết chậm ở chặng nào, log cho biết chính xác chuyện gì đã xảy ra; ba thứ nối với nhau bằng traceId. Trong Spring Boot 3, em dùng Actuator với Micrometer và registry Prometheus: Boot đã đo sẵn http.server.requests, em thêm Counter và Timer cho nghiệp vụ, tag chỉ dùng giá trị có giới hạn để tránh cardinality explosion, không bao giờ tag theo userId. Latency em nhìn p95, p99 bằng histogram chứ không nhìn trung bình. Tracing dùng Micrometer Tracing với bridge OpenTelemetry, header W3C traceparent, gửi span qua OTLP; với @Async em khai báo ContextPropagatingTaskDecorator để không mất traceId. Log em bật structured logging dạng ECS, thêm field qua MDC, không log mật khẩu hay token. Alert em đặt theo triệu chứng gắn với SLO và error budget. Khi API chậm ở p99, em đi metric RED, rồi USE như connection pool, mở trace của request chậm, đọc log theo traceId, sửa gốc và kiểm chứng lại trên chính metric đó.",
  cards: [
    { q: "Ba trụ cột của observability và câu hỏi mỗi cái trả lời?", a: "Metric: có vấn đề không, từ lúc nào. Trace: chậm hay lỗi ở chặng nào. Log: chính xác chuyện gì. Nối bằng traceId." },
    { q: "Thứ tự điều tra khi có sự cố?", a: "Metric để khoanh vùng, trace để tìm chặng, log theo traceId để biết nguyên nhân. Đi từ rộng tới hẹp." },
    { q: "Bật log JSON trong Spring Boot 3.4+ thế nào?", a: "`logging.structured.format.console=ecs` (hoặc logstash, gelf). traceId, spanId và giá trị MDC tự thành field." },
    { q: "Vì sao phải xoá MDC trong finally?", a: "MDC gắn với thread, Tomcat dùng lại thread, không xoá thì request sau mang giá trị của request trước." },
    { q: "Counter, Gauge, Timer khác nhau thế nào?", a: "Counter chỉ tăng. Gauge là giá trị hiện tại, lên xuống được. Timer đo thời gian và đếm số lần (count, sum, max, bucket)." },
    { q: "Cardinality explosion là gì?", a: "Mỗi tổ hợp giá trị tag là một time series. Tag theo userId, orderId, URL thô làm số series tăng không giới hạn, Prometheus hết RAM." },
    { q: "publishPercentiles khác publishPercentileHistogram?", a: "publishPercentiles tính p99 trong app, không gộp được giữa instance. Histogram xuất bucket, Prometheus cộng rồi tính bằng histogram_quantile." },
    { q: "RED và USE?", a: "RED cho service: Rate, Errors, Duration. USE cho tài nguyên: Utilization, Saturation, Errors (ví dụ Hikari active và pending)." },
    { q: "Error budget của SLO 99,9% trong 30 ngày?", a: "0,1%. Đếm theo request: 1.000 request lỗi trên 1 triệu request. Đo theo thời gian: khoảng 43,2 phút. Hết budget thì dừng tính năng mới, ưu tiên ổn định." },
    { q: "Header traceparent gồm gì?", a: "version-traceId(32 hex)-parentSpanId(16 hex)-flags. Flags 01 là đã được lấy mẫu." },
    { q: "Head-based và tail-based sampling?", a: "Head quyết định ở đầu trace, rẻ, có thể bỏ sót trace lỗi; mặc định Boot 10%. Tail quyết định ở collector sau khi trace xong, giữ được trace lỗi và chậm." },
    { q: "@Async làm mất traceId, sửa thế nào?", a: "Khai báo bean ContextPropagatingTaskDecorator; executor của Boot tự áp. Executor tự new thì phải tự bọc." },
  ],
};
