import type { Flow } from "../../components/flow-sim";

/**
 * Cache-aside walked message by message. Facts match the redis lesson's own runs:
 * key product::42, TTL 600 s set per cache, default TTL -1, evict after commit,
 * SimpleCacheErrorHandler rethrows when Redis is down, PostgreSQL READ COMMITTED.
 */
export const CACHE_ASIDE_FLOW: Flow = {
  nodes: [
    { id: "client", label: "Khách", sub: "xem giá", icon: "client", x: 130, y: 250 },
    { id: "admin", label: "Admin", sub: "đổi giá", icon: "admin", x: 130, y: 250 },
    { id: "svc", label: "product-service", sub: "Spring Boot", icon: "spring", x: 480, y: 250 },
    { id: "redis", label: "Redis", sub: "cache", icon: "redis", x: 840, y: 95 },
    { id: "pg", label: "PostgreSQL", sub: "nguồn sự thật", icon: "postgres", x: 840, y: 400 },
  ],
  scenarios: [
    {
      id: "miss",
      name: "Đọc lần đầu",
      intro: "Cache đang trống. Khách mở trang sản phẩm 42, `getProduct(42)` có `@Cacheable(\"product\")`.",
      nodes: ["client", "svc", "redis", "pg"],
      steps: [
        { from: "client", to: "svc", label: "GET /products/42", note: "Controller gọi `productService.getProduct(42)`. Method có `@Cacheable` nên lời gọi đi qua proxy trước." },
        { from: "svc", to: "redis", label: "GET product::42", note: "Proxy hỏi cache trước. Key mặc định là tên cache, hai dấu hai chấm, rồi tham số." },
        {
          from: "redis", to: "svc", label: "(nil)", tone: "warn",
          guess: { question: "Cache đang trống. Redis trả về gì?", options: ["Giá trị của sản phẩm 42", "`(nil)`: không có key", "Báo lỗi vì key không tồn tại"], answer: 1 },
          note: "Miss. Không có key thì Redis trả nil, không báo lỗi. Lúc này proxy mới gọi method thật.",
        },
        { from: "svc", to: "pg", label: "SELECT ... WHERE id = 42", note: "Method thật chạy `repo.findById(42)`. Đây là lần đọc DB duy nhất cho tới khi key hết hạn hoặc bị xoá." },
        { from: "pg", to: "svc", label: "price = 100", note: "DB trả bản ghi. Method trả `Product` về cho proxy." },
        {
          from: "svc", to: "redis", label: "SET product::42 … EX 600",
          guess: { question: "Proxy ghi kết quả vào cache thế nào?", options: ["SET không TTL, giữ mãi", "SET kèm TTL", "Không ghi, chỉ trả về"], answer: 1 },
          note: "Ghi kèm TTL 600 giây vì cache `product` được cấu hình `entryTtl(Duration.ofMinutes(10))`. Cache không cấu hình thì TTL là `-1`, không bao giờ hết hạn.",
        },
        { from: "svc", to: "client", label: "200 {price: 100}", tone: "ok", note: "Khách nhận giá. Request này tốn 1 lần đọc DB và 1 lần ghi cache." },
      ],
      end: "Lần miss trả giá đắt nhất: đọc DB rồi ghi cache. Bấm **Đọc lần hai** để xem phần được lợi.",
    },
    {
      id: "hit",
      name: "Đọc lần hai",
      intro: "Vài giây sau, một khách khác mở cùng sản phẩm. Key `product::42` vẫn còn TTL.",
      nodes: ["client", "svc", "redis", "pg"],
      steps: [
        { from: "client", to: "svc", label: "GET /products/42", note: "Cùng request như lần trước." },
        { from: "svc", to: "redis", label: "GET product::42", note: "Proxy hỏi cache trước, như mọi lần." },
        {
          from: "redis", to: "svc", label: "{price: 100}", tone: "ok",
          guess: { question: "Key còn TTL. Request này có chạm PostgreSQL không?", options: ["Có, luôn đọc DB để kiểm tra lại", "Không: hit, method thật không chạy"], answer: 1 },
          note: "Hit. Proxy trả luôn giá trị trong cache, method `getProduct` không chạy.",
        },
        { from: "svc", to: "client", label: "200 {price: 100}", tone: "ok", note: "Xong mà không có câu SELECT nào." },
      ],
      end: "Cột PostgreSQL không có mũi tên nào: đó là tải cache gánh thay. Mọi lần đọc đều như vậy cho tới khi key hết TTL hoặc bị xoá.",
    },
    {
      id: "write",
      name: "Đổi giá",
      intro: "Admin đổi giá sản phẩm 42 thành 90. `updatePrice` có `@Transactional`, cache manager bật `transactionAware()` và method có `@CacheEvict(\"product\", key = \"#id\")`.",
      nodes: ["admin", "svc", "redis", "pg"],
      steps: [
        { from: "admin", to: "svc", label: "PUT /products/42 {price: 90}", note: "Transaction bắt đầu." },
        { from: "svc", to: "pg", label: "UPDATE product SET price = 90", note: "Transaction chưa commit, nên người khác đọc DB vẫn thấy 100." },
        { from: "svc", to: "pg", label: "COMMIT", tone: "ok", note: "Giá 90 đã nằm trong DB. Từ giờ ai đọc DB cũng thấy 90." },
        {
          from: "svc", to: "redis", label: "DEL product::42",
          guess: { question: "DB đã commit giá 90. Làm gì với cache?", options: ["SET product::42 giá 90", "DEL product::42", "Không làm gì, chờ TTL"], answer: 1 },
          note: "Xoá, không SET. Hai request cùng ghi có thể SET lệch thứ tự và để lại giá cũ; DEL xoá mấy lần, theo thứ tự nào cũng ra cùng kết quả. `transactionAware()` hoãn lệnh xoá tới sau commit.",
        },
        { from: "svc", to: "admin", label: "200", tone: "ok", note: "Lần đọc sau sẽ miss và nạp giá 90 từ DB." },
      ],
      end: "Thứ tự đúng: **ghi DB, commit, rồi xoá cache**. Bấm **Xoá trước commit** để xem đảo thứ tự thì hỏng ra sao.",
    },
    {
      id: "race",
      name: "Xoá trước commit",
      intro: "Cùng việc đổi giá, nhưng code tự xoá key ngay đầu method (`redisTemplate.delete(\"product::42\")`), trước khi transaction commit. Đúng lúc đó một khách đọc giá.",
      nodes: ["admin", "client", "svc", "redis", "pg"],
      pos: { admin: [130, 95], client: [130, 400] },
      steps: [
        { from: "admin", to: "svc", label: "PUT /products/42 {price: 90}", note: "Transaction của admin bắt đầu." },
        { from: "svc", to: "redis", label: "DEL product::42", tone: "warn", note: "Cache trống, nhưng DB vẫn là 100 vì chưa ai commit." },
        { from: "svc", to: "pg", label: "UPDATE price = 90 (chưa commit)", note: "Transaction của admin còn mở." },
        { from: "client", to: "svc", label: "GET /products/42", note: "Khách đọc chen vào đúng lúc này." },
        { from: "svc", to: "redis", label: "GET product::42 → (nil)", tone: "warn", note: "Miss, vì key vừa bị xoá." },
        {
          from: "svc", to: "pg", label: "SELECT price",
          guess: { question: "Transaction của admin chưa commit. Câu SELECT của khách đọc ra giá nào?", options: ["90, giá admin vừa UPDATE", "100, giá đã commit", "Bị chặn tới khi admin commit"], answer: 1 },
          note: "PostgreSQL mặc định READ COMMITTED: không thấy dữ liệu chưa commit, và câu đọc không phải chờ khoá của câu ghi. Khách đọc ra 100.",
        },
        { from: "svc", to: "redis", label: "SET product::42 {price: 100} EX 600", tone: "bad", note: "Giá cũ được nạp lại vào cache." },
        { from: "svc", to: "pg", label: "COMMIT price = 90", note: "DB đã là 90, nhưng lệnh xoá cache đã chạy từ trước, không ai xoá nữa." },
      ],
      end: "Cache giữ 100 trong khi DB là 90, sai tới hết TTL 600 giây. Cách chữa: xoá **sau** commit bằng `transactionAware()` hoặc `@TransactionalEventListener(phase = AFTER_COMMIT)` (Phần 4).",
      endTone: "bad",
    },
    {
      id: "down",
      name: "Redis sập",
      intro: "Redis không chạy. PostgreSQL vẫn sống. Khách mở trang sản phẩm 42.",
      nodes: ["client", "svc", "redis", "pg"],
      steps: [
        { from: "client", to: "svc", label: "GET /products/42", note: "Request bình thường." },
        { from: "svc", to: "redis", label: "GET product::42", tone: "bad", note: "Kết nối tới Redis bị từ chối." },
        {
          from: "svc", to: "client", label: "500 Internal Server Error", tone: "bad",
          guess: { question: "Không cấu hình gì thêm, Spring làm gì khi cache lỗi?", options: ["Bỏ qua cache, đọc thẳng DB", "Ném exception lên request", "Trả về rỗng"], answer: 1 },
          note: "Mặc định `SimpleCacheErrorHandler` ném lại exception, nên request lỗi dù DB vẫn sống.",
        },
        { from: "svc", to: "svc", label: "thêm CacheErrorHandler", tone: "warn", note: "Khai báo `CacheErrorHandler` riêng (qua `CachingConfigurer`): log lỗi rồi bỏ qua, coi như miss." },
        { from: "svc", to: "pg", label: "SELECT ... WHERE id = 42", note: "Method thật chạy như một lần miss." },
        { from: "svc", to: "client", label: "200 {price: 100}", tone: "ok", note: "Khách vẫn xem được giá." },
      ],
      end: "Đổi lại, mọi request đều đọc DB. Redis sập lâu thì toàn bộ tải dồn vào PostgreSQL: cần replica cho Redis, và circuit breaker hoặc giới hạn tải để DB không sập theo.",
    },
  ],
};
