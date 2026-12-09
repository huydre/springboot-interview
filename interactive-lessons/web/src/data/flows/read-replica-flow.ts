import type { Flow } from "../../components/flow-sim";

/**
 * Read replica walked message by message. Facts match db-design (bang-nho: async replication lag,
 * read-your-writes reads the master) and sd-concepts Phần 3 (AbstractRoutingDataSource keyed on
 * @Transactional(readOnly = true), wrapped in LazyConnectionDataSourceProxy). Order ids are illustrative;
 * nothing here was measured. Replica fallback uses the pgjdbc multi-host URL with targetServerType=preferSecondary.
 */
export const READ_REPLICA_FLOW: Flow = {
  nodes: [
    { id: "client", label: "Khách", sub: "trình duyệt", icon: "client", x: 150, y: 250 },
    { id: "svc", label: "order-service", sub: "routing DataSource", icon: "spring", x: 480, y: 250 },
    { id: "primary", label: "Primary", sub: "nhận mọi lệnh ghi", icon: "postgres", x: 840, y: 95 },
    { id: "replica", label: "Replica", sub: "chỉ đọc, chép bất đồng bộ", icon: "postgres", x: 840, y: 400 },
  ],
  scenarios: [
    {
      id: "read",
      name: "Đọc từ replica",
      intro: "Khách xem danh sách sản phẩm. `ProductService.list()` có `@Transactional(readOnly = true)`. DataSource là một `AbstractRoutingDataSource` bọc trong `LazyConnectionDataSourceProxy`.",
      nodes: ["client", "svc", "primary", "replica"],
      steps: [
        { from: "client", to: "svc", label: "GET /products", note: "Truy vấn chấp nhận trễ một chút: danh sách sản phẩm thiếu món vừa thêm vài trăm mili giây cũng không sao." },
        {
          from: "svc", to: "svc", label: "readOnly = true → REPLICA",
          guess: {
            question: "Vì sao phải bọc routing DataSource trong `LazyConnectionDataSourceProxy`?",
            options: [
              "Để pool kết nối nhỏ hơn",
              "Connection được lấy ngay khi transaction bắt đầu, trước khi cờ readOnly được đặt, nên routing chọn nhầm primary",
              "Để replica tự chép nhanh hơn",
            ],
            answer: 1,
          },
          note: "`determineCurrentLookupKey()` đọc `TransactionSynchronizationManager.isCurrentTransactionReadOnly()`. Proxy hoãn việc lấy connection tới câu SQL đầu tiên, lúc cờ readOnly đã có.",
        },
        { from: "svc", to: "replica", label: "SELECT ... FROM product", note: "Câu đọc sang replica, primary rảnh tay cho lệnh ghi." },
        { from: "replica", to: "svc", label: "20 dòng", tone: "ok", note: "Replica có dữ liệu tới thời điểm WAL gần nhất nó đã nhận và áp dụng." },
        { from: "svc", to: "client", label: "200 [20 sản phẩm]", tone: "ok", note: "Primary không nhận câu SELECT nào. Thêm replica là chia được thêm tải đọc, nhưng mọi lệnh ghi vẫn dồn về một primary." },
      ],
      end: "Cột Primary không có mũi tên nào: đó là tải đọc replica gánh thay. Bấm **Vừa đặt hàng xong** để xem cái giá của việc chép bất đồng bộ.",
    },
    {
      id: "lag",
      name: "Vừa đặt hàng xong",
      intro: "Khách đặt đơn 1001 rồi được chuyển ngay sang trang \"đơn của tôi\". `findMyOrders()` cũng có `@Transactional(readOnly = true)`, nên đi sang replica.",
      nodes: ["client", "svc", "primary", "replica"],
      steps: [
        { from: "client", to: "svc", label: "POST /orders", note: "Lệnh ghi, method có `@Transactional` không readOnly." },
        { from: "svc", to: "primary", label: "INSERT orders (1001), COMMIT", tone: "ok", note: "Đơn 1001 đã bền trên primary. Replication bất đồng bộ nên primary trả lời ngay, không chờ replica." },
        { from: "svc", to: "client", label: "201 Created", tone: "ok", note: "Trình duyệt chuyển ngay sang trang \"đơn của tôi\"." },
        { from: "client", to: "svc", label: "GET /orders/mine", note: "Chỉ vài mili giây sau lần ghi." },
        { from: "svc", to: "replica", label: "SELECT ... WHERE customer_id = ?", note: "Cờ readOnly đưa câu đọc sang replica như mọi lần." },
        {
          from: "replica", to: "svc", label: "chưa có đơn 1001", tone: "bad",
          guess: {
            question: "Đơn 1001 đã commit trên primary. Vì sao replica chưa trả về?",
            options: [
              "Transaction bị rollback",
              "Độ trễ sao chép: replica chưa nhận hoặc chưa áp dụng WAL chứa đơn 1001",
              "Index trên replica bị hỏng",
              "Replica chỉ chép khi có lệnh `VACUUM`",
            ],
            answer: 1,
          },
          note: "Đây là replication lag. Đơn không mất, chỉ là bản sao chậm hơn primary một chút.",
        },
        { from: "svc", to: "client", label: "200 [] (thiếu đơn 1001)", tone: "bad", note: "Khách tưởng đặt hàng thất bại, bấm đặt lại và có thể sinh đơn trùng." },
        { from: "primary", to: "replica", label: "stream WAL: đơn 1001", tone: "warn", note: "Vài chục hay vài trăm mili giây sau, replica nhận WAL và áp dụng. Giờ đọc lại thì thấy đơn, nhưng khách đã thấy trang trống." },
      ],
      end: "Bẫy read-your-writes: người vừa ghi không đọc thấy dữ liệu của chính mình. Độ trễ xem được ở cột `replay_lag` của `pg_stat_replication` trên primary. Bấm **Đọc primary sau khi ghi** để xem cách chữa.",
      endTone: "bad",
    },
    {
      id: "fix",
      name: "Đọc primary sau khi ghi",
      intro: "Cùng luồng đặt hàng, nhưng trang \"đơn của tôi\" đọc từ primary vì nó phải thấy ngay lần ghi của chính khách.",
      nodes: ["client", "svc", "primary", "replica"],
      steps: [
        { from: "client", to: "svc", label: "POST /orders", note: "Lệnh ghi như trước." },
        { from: "svc", to: "primary", label: "INSERT orders (1001), COMMIT", tone: "ok", note: "Đơn 1001 nằm trên primary. Replica vẫn chậm một chút như cũ." },
        { from: "svc", to: "client", label: "201 Created", tone: "ok", note: "Trình duyệt chuyển sang trang \"đơn của tôi\"." },
        { from: "client", to: "svc", label: "GET /orders/mine", note: "Vẫn chỉ vài mili giây sau lần ghi." },
        {
          from: "svc", to: "svc", label: "routing → PRIMARY",
          guess: {
            question: "Sửa thế nào để khách luôn thấy đơn vừa đặt?",
            options: [
              "Tăng số replica",
              "Đọc ngay sau khi ghi thì đọc primary: bỏ `readOnly` ở method này, hoặc định tuyến user vừa ghi về primary trong vài giây",
              "`Thread.sleep(1000)` trước khi đọc",
            ],
            answer: 1,
          },
          note: "Cách đơn giản: `findMyOrders()` dùng `@Transactional` không readOnly nên routing chọn primary. Cách mềm hơn: lưu thời điểm ghi cuối của user và trong vài giây sau đó đưa mọi câu đọc của user đó về primary.",
        },
        { from: "svc", to: "primary", label: "SELECT ... WHERE customer_id = ?", note: "Primary luôn có lần ghi mới nhất." },
        { from: "primary", to: "svc", label: "có đơn 1001", tone: "ok", note: "Không phụ thuộc replica đã bắt kịp hay chưa." },
        { from: "svc", to: "client", label: "200 [..., đơn 1001]", tone: "ok", note: "Khách thấy đơn vừa đặt. Danh sách sản phẩm, báo cáo vẫn đọc replica như cũ." },
      ],
      end: "Chỉ những truy vấn chấp nhận dữ liệu trễ mới sang replica. Đọc ngay sau ghi, nhất là dữ liệu của chính người vừa ghi, thì đọc primary.",
      endTone: "good",
    },
    {
      id: "down",
      name: "Replica sập",
      intro: "Replica dừng chạy. Primary vẫn sống. Khách mở danh sách sản phẩm, method vẫn `readOnly = true`.",
      nodes: ["client", "svc", "primary", "replica"],
      steps: [
        { from: "client", to: "svc", label: "GET /products", note: "Request đọc bình thường." },
        { from: "svc", to: "replica", label: "connect replica:5432", tone: "bad", note: "Connection refused. Pool của replica không lấy được kết nối mới." },
        {
          from: "svc", to: "client", label: "500 Internal Server Error", tone: "bad",
          guess: {
            question: "Không cấu hình gì thêm, routing DataSource có tự chuyển sang primary không?",
            options: [
              "Có, Spring tự kiểm tra sức khoẻ replica",
              "Không: nó chỉ chọn DataSource theo key, replica lỗi thì request lỗi",
              "Có, nhưng chỉ khi bật `spring.jpa.open-in-view`",
            ],
            answer: 1,
          },
          note: "`AbstractRoutingDataSource` không biết replica sống hay chết. Mọi trang chỉ đọc đều lỗi dù primary vẫn chạy.",
        },
        {
          from: "svc", to: "svc", label: "URL: preferSecondary", tone: "warn",
          note: "Cho DataSource đọc dùng URL nhiều host của driver PostgreSQL: `jdbc:postgresql://replica:5432,primary:5432/shop?targetServerType=preferSecondary`. Driver thử replica trước, không kết nối được thì dùng primary.",
        },
        { from: "svc", to: "primary", label: "SELECT ... FROM product", note: "Câu đọc chạy trên primary như một DataSource bình thường." },
        { from: "svc", to: "client", label: "200 [20 sản phẩm]", tone: "ok", note: "Khách vẫn xem được hàng." },
      ],
      end: "Đổi lại, primary gánh cả đọc lẫn ghi. Replica sập lâu thì tải đọc dồn hết về primary: cần ít nhất hai replica, và theo dõi cả lag lẫn số kết nối của primary.",
    },
  ],
};
