import type { Flow } from "../../components/flow-sim";

/**
 * One query walked through the PostgreSQL planner, the B+Tree and the heap. Numbers match the index lesson
 * (orders 1M rows, index idx_orders_customer_created on (customer_id, created_at), PostgreSQL 16, study note 03.06):
 * no index Seq Scan removes 999987 rows in 99 ms; with the index Bitmap Index Scan + Bitmap Heap Scan returns 13 rows in 0.26 ms;
 * customer_id + 0 is a Seq Scan; created_at alone is a Seq Scan removing 998616 rows; latest 5 orders is Index Scan Backward with no Sort;
 * selecting only customer_id, created_at is Index Only Scan with Heap Fetches: 0 after VACUUM; INCLUDE (total) keeps it covering.
 */
export const BTREE_INDEX_FLOW: Flow = {
  nodes: [
    { id: "app", label: "order-service", sub: "gửi câu SQL", icon: "spring", x: 150, y: 400 },
    { id: "planner", label: "Planner", sub: "PostgreSQL 16", icon: "postgres", x: 380, y: 400 },
    { id: "root", label: "Root", sub: "page gốc của index", icon: "db", x: 380, y: 95 },
    { id: "branch", label: "Branch", sub: "page chỉ đường", icon: "db", x: 620, y: 95 },
    { id: "leaf", label: "Leaf", sub: "key + ctid, nối 2 chiều", icon: "db", x: 860, y: 95 },
    { id: "heap", label: "Heap", sub: "bảng orders, 1 triệu dòng", icon: "db", x: 860, y: 400 },
  ],
  scenarios: [
    {
      id: "seek",
      name: "Có index: customer_id = 4242",
      intro: "Bảng `orders` 1 triệu dòng, đã có `idx_orders_customer_created` trên `(customer_id, created_at)`. Câu `SELECT * FROM orders WHERE customer_id = 4242`.",
      nodes: ["app", "planner", "root", "branch", "leaf", "heap"],
      steps: [
        { from: "app", to: "planner", label: "WHERE customer_id = 4242", note: "Planner đọc thống kê của bảng để ước lượng bao nhiêu dòng khớp, rồi so chi phí các cách đọc." },
        {
          from: "planner", to: "root", label: "Bitmap Index Scan",
          guess: {
            question: "`customer_id` là cột đầu của index và chỉ vài dòng khớp. Planner chọn gì?",
            options: ["Seq Scan cả bảng", "Đi theo index `idx_orders_customer_created`", "Index Only Scan, không mở bảng"],
            answer: 1,
          },
          note: "Plan thật trong bài: `Bitmap Index Scan on idx_orders_customer_created`, `Index Cond: (customer_id = 4242)`. Không phải Index Only Scan vì `SELECT *` cần cột ngoài index.",
        },
        { from: "root", to: "branch", label: "key đầu tiên >= 4242", note: "Ở mỗi node, đi theo key đầu tiên lớn hơn hoặc bằng giá trị cần tìm. Mỗi tầng đọc đúng một page." },
        { from: "branch", to: "leaf", label: "xuống page lá chứa 4242", note: "Root và branch được dùng liên tục nên thường nằm sẵn trong RAM; lần đọc thật sự chạm đĩa thường ở tầng lá." },
        {
          from: "leaf", to: "leaf", label: "gom 13 ctid, dừng ở 4243",
          guess: {
            question: "Index không unique. Tìm thấy entry 4242 đầu tiên thì dừng được chưa?",
            options: ["Dừng ngay, một entry là đủ", "Đọc tiếp sang phải tới khi gặp key khác 4242", "Đọc hết tầng lá"],
            answer: 1,
          },
          note: "Dấu `=` trên index không unique vẫn là quét một đoạn: đi ngang theo liên kết giữa các lá tới key đầu tiên khác 4242. Mỗi entry mang `ctid`, vị trí dòng trong heap.",
        },
        { from: "leaf", to: "heap", label: "Bitmap Heap Scan", note: "Danh sách `ctid` được sắp theo vị trí trong bảng, mỗi page heap chỉ mở một lần." },
        { from: "heap", to: "planner", label: "actual rows=13", tone: "ok", note: "Chỉ chạm các page chứa 13 dòng khớp, không đọc cả bảng." },
        { from: "planner", to: "app", label: "13 dòng, 0,26 ms", tone: "ok", note: "Số đo trong bài: `Execution Time: 0.255 ms`." },
      ],
      end: "Đường đi: planner, root, branch, leaf, rồi heap. Số page phải đọc gần như không đổi khi bảng to lên. Bấm **Không có index** để so.",
      endTone: "good",
    },
    {
      id: "seq",
      name: "Không có index",
      intro: "Cùng câu `WHERE customer_id = 4242`, nhưng bảng chưa có index nào trên `customer_id`.",
      nodes: ["app", "planner", "heap"],
      steps: [
        { from: "app", to: "planner", label: "WHERE customer_id = 4242", note: "Câu SQL giống hệt kịch bản trước." },
        { from: "planner", to: "planner", label: "không có index phù hợp", tone: "warn", note: "Cách đọc duy nhất còn lại là quét cả bảng." },
        {
          from: "planner", to: "heap", label: "Seq Scan on orders", tone: "warn",
          guess: {
            question: "Dòng khớp đầu tiên nằm ở page đầu. Seq Scan dừng khi nào?",
            options: ["Ngay khi gặp dòng khớp đầu tiên", "Đọc tới page cuối, vì phía sau có thể còn dòng khớp", "Sau 13 dòng khớp"],
            answer: 1,
          },
          note: "Cột không UNIQUE và câu không có `LIMIT`, nên database không biết đã đủ dòng chưa. Nó đọc mọi page.",
        },
        { from: "heap", to: "heap", label: "Rows Removed by Filter: 999987", tone: "bad", note: "`Filter: (customer_id = 4242)` kiểm tra từng dòng sau khi đã đọc. Gần 1 triệu dòng đọc rồi bỏ." },
        { from: "heap", to: "planner", label: "actual rows=13", note: "Cùng 13 dòng như khi có index." },
        { from: "planner", to: "app", label: "13 dòng, 99 ms", tone: "bad", note: "Số đo trong bài: 99 ms so với 0,26 ms, chậm khoảng 400 lần. Bảng to gấp 10 thì chậm gấp 10." },
      ],
      end: "`Seq Scan` cộng `Rows Removed by Filter` rất lớn mà chỉ trả vài dòng là dấu hiệu thiếu index. Sửa: `create index idx_orders_customer_created on orders(customer_id, created_at)`, rồi đo lại.",
      endTone: "bad",
    },
    {
      id: "func",
      name: "Biến đổi cột",
      intro: "Index vẫn còn. Ai đó viết `WHERE customer_id + 0 = 4242` (hoặc `created_at::date = '2026-11-01'`, `lower(email) = ...`).",
      nodes: ["app", "planner", "root", "heap"],
      pos: { root: [620, 95] },
      steps: [
        { from: "app", to: "planner", label: "WHERE customer_id + 0 = 4242", note: "Về logic, kết quả giống hệt `customer_id = 4242`." },
        {
          from: "planner", to: "planner", label: "index không chứa customer_id + 0", tone: "warn",
          guess: {
            question: "Index có cột `customer_id`. Planner dùng nó cho `customer_id + 0 = 4242` không?",
            options: ["Có, planner tự rút gọn biểu thức", "Không: index lưu giá trị gốc, không lưu kết quả phép tính", "Có, nhưng chỉ khi bảng nhỏ"],
            answer: 1,
          },
          note: "Index sắp theo giá trị gốc của cột. Biến đổi phía cột tạo ra giá trị không có trong cây, nên không biết bắt đầu tìm ở đâu.",
        },
        { from: "planner", to: "heap", label: "Seq Scan on orders", tone: "bad", note: "Index nằm đó nhưng không được chạm tới. Cột Root trên sơ đồ không có mũi tên nào." },
        { from: "heap", to: "heap", label: "Filter: customer_id + 0 = 4242", tone: "bad", note: "Tính biểu thức cho từng dòng trong 1 triệu dòng." },
        { from: "heap", to: "planner", label: "actual rows=13", note: "Kết quả đúng, chỉ là đắt." },
        {
          from: "planner", to: "app", label: "13 dòng, Seq Scan", tone: "bad",
          guess: {
            question: "Viết lại `created_at::date = '2026-11-01'` thế nào để dùng được index?",
            options: ["`created_at::date >= '2026-11-01'`", "`created_at >= '2026-11-01' and created_at < '2026-11-02'`", "`date(created_at) = '2026-11-01'`"],
            answer: 1,
          },
          note: "Quy tắc: biến đổi phía hằng số, đừng biến đổi phía cột. Cần `lower(email)` thật thì tạo expression index `on customer (lower(email))`.",
        },
      ],
      end: "Bọc cột trong hàm, phép tính hay ép kiểu (`customer_id = 4242.0` ép cột sang numeric) đều làm mất index. Viết lại thành `customer_id = 4242` là về **Có index**.",
      endTone: "bad",
    },
    {
      id: "prefix",
      name: "Thiếu cột đầu",
      intro: "Index `(customer_id, created_at)`. Báo cáo cần đơn trong một ngày: `WHERE created_at >= '2026-11-01' AND created_at < '2026-11-02'`.",
      nodes: ["app", "planner", "root", "heap"],
      pos: { root: [620, 95] },
      steps: [
        { from: "app", to: "planner", label: "WHERE created_at >= ... < ...", note: "Không có điều kiện nào trên `customer_id`." },
        {
          from: "planner", to: "planner", label: "vi phạm leftmost prefix", tone: "warn",
          guess: {
            question: "`created_at` có nằm trong index. Vì sao planner không đi theo cây?",
            options: [
              "Vì điều kiện là khoảng, không phải `=`",
              "Index sắp theo `customer_id` trước; không cố định cột đầu thì các ngày rải khắp tầng lá",
              "Vì thống kê cũ",
            ],
            answer: 1,
          },
          note: "Như danh bạ sắp theo họ rồi tới tên: tìm theo tên mà không biết họ thì phải lật cả cuốn.",
        },
        { from: "planner", to: "heap", label: "Seq Scan on orders", tone: "bad", note: "Đọc cả bảng như chưa có index." },
        { from: "heap", to: "heap", label: "Rows Removed by Filter: 998616", tone: "bad", note: "Số đo trong bài: bỏ qua 998.616 dòng." },
        { from: "heap", to: "planner", label: "các đơn của ngày 01/11", note: "Kết quả đúng, chậm ngang như chưa có index." },
        { from: "planner", to: "app", label: "Seq Scan, chậm", tone: "bad", note: "Muốn nhanh thì thêm index riêng có `created_at` đứng đầu. Thứ tự viết điều kiện trong `WHERE` không quan trọng, thứ tự cột trong index mới quan trọng." },
      ],
      end: "Index `(a, b)` dùng được cho `a`, cho `a` cộng `b`, không dùng được cho riêng `b`. Còn `customer_id = 4242 ORDER BY created_at DESC LIMIT 5` thì ra `Index Scan Backward`, không có node Sort, 2 ms: đi ngược tầng lá của cùng index.",
      endTone: "bad",
    },
    {
      id: "covering",
      name: "Covering index",
      intro: "Chỉ lấy hai cột có sẵn trong index: `SELECT customer_id, created_at FROM orders WHERE customer_id = 4242`. Bảng đã được `VACUUM`.",
      nodes: ["app", "planner", "root", "branch", "leaf", "heap"],
      steps: [
        { from: "app", to: "planner", label: "SELECT customer_id, created_at", note: "Mọi cột câu này cần đều nằm trong `idx_orders_customer_created`." },
        { from: "planner", to: "root", label: "Index Only Scan", note: "Planner biết có thể trả kết quả từ index mà không cần mở bảng." },
        { from: "root", to: "branch", label: "key đầu tiên >= 4242", note: "Đi xuống cây giống hệt kịch bản đầu." },
        { from: "branch", to: "leaf", label: "xuống page lá chứa 4242", note: "Entry ở lá có đủ `customer_id` và `created_at`." },
        {
          from: "leaf", to: "planner", label: "Heap Fetches: 0", tone: "ok",
          guess: {
            question: "Bảng vừa insert nhiều dòng, chưa `VACUUM`. Còn được `Heap Fetches: 0` không?",
            options: [
              "Có, vì cột đã nằm trong index",
              "Không chắc: page chưa được visibility map đánh dấu thì vẫn phải mở bảng kiểm tra",
              "Không, Index Only Scan cần index UNIQUE",
            ],
            answer: 1,
          },
          note: "Index không ghi dòng còn nhìn thấy được với transaction hiện tại hay không. PostgreSQL tra visibility map; page đã được `VACUUM` đánh dấu thì bỏ qua heap.",
        },
        { from: "planner", to: "app", label: "13 dòng, không mở bảng", tone: "ok", note: "Cột Heap không có mũi tên nào. Thêm `total` vào `SELECT` thì phải sang bảng lại; `INCLUDE (total)` đưa cột đó vào lá để lại được Index Only Scan." },
      ],
      end: "Covering index: index chứa đủ cột query cần. `SELECT *` làm mất lợi ích này. Cần thêm cột chỉ để đọc thì dùng `INCLUDE`, nó chỉ nằm ở lá nên không làm root và branch to ra.",
      endTone: "good",
    },
  ],
};
