import timeline from "../timelines/sql-optimize.json";
import type { Lesson, Scene } from "../types";

// SQL course, lesson 12. Every query and every number quoted in the text was run on PostgreSQL (PGlite) against data/sql/t24-bank.sql.
// The scratch table is built with fixed formulas and ANALYZE reads all 30000 rows, so EXPLAIN text is identical on every fresh run.
// Video not rendered yet: scenes stay empty until publish; scene ids below equal the section ids.

/** Builds the scratch table. Starts with DROP TABLE IF EXISTS so the script can be run again and again. */
const setup = (rows: number | string) => `DROP TABLE IF EXISTS scratch_entry;
CREATE TABLE scratch_entry AS
SELECT g AS entry_id,
       'AC' || lpad((g % 3000)::text, 8, '0') AS account_id,
       (g % 9 + 1) * 1000 AS amount,
       DATE '2024-01-01' + (g % 365) AS booking_date,
       CASE WHEN g % 100 = 0 THEN 'REVERSED' ELSE 'POSTED' END AS status,
       'Giao dich so ' || g AS narrative
FROM generate_series(1, ${rows}) AS g;
ANALYZE scratch_entry;`;

const SETUP = setup(30000);

export const sqlOptimize: Lesson = {
  slug: "sql-optimize",
  crumb: "Index và Execution Plan",
  videoDir: "/videos/sql-optimize",
  videoVersion: "60aec884",
  scenes: timeline as Scene[],
  title: "Index và Execution Plan",
  subtitle:
    "Một câu SQL đúng chưa chắc đã nhanh. Index giúp database tìm dòng như tra mục lục sách, còn EXPLAIN cho bạn xem database định tìm bằng cách nào. Bài này dạy tạo index, đọc kế hoạch thực thi, biết khi nào index không giúp được gì và vì sao không nên đặt index tràn lan.",
  openingQuiz: {
    question: "Bảng có 30.000 dòng, bạn tìm đúng một bút toán theo mã mà bảng chưa có index nào trên cột đó. Database phải làm gì?",
    options: [
      "Nhảy thẳng tới dòng cần tìm, vì mã là duy nhất",
      "Đọc lần lượt từng dòng của bảng và kiểm tra điều kiện",
      "Từ chối chạy và báo lỗi thiếu index",
      "Tự tạo một index tạm rồi mới tìm",
    ],
    answer: 1,
    explain: "Không có cấu trúc nào chỉ đường, nên database chỉ còn cách đọc từng dòng. Nó không biết mã là duy nhất nếu chưa có khoá chính hay index để bảo đảm điều đó, cũng không báo lỗi và không tự tạo index.",
  },
  roadmap: [
    "Chặng 1: index là gì, dựng bảng thử 30.000 dòng và đọc kế hoạch bằng EXPLAIN.",
    "Chặng 2: tạo index, so sánh trước và sau, nhận biết Index Scan, Bitmap, Sort và các phép nối.",
    "Chặng 3: khi index không được dùng, cái giá của index, index nhiều cột và khoá ngoại.",
  ],
  sections: [
    {
      id: "index-idea",
      title: "Phần 1: Index là gì và bảng thử 30.000 dòng",
      scene: "index-idea",
      intro: [
        "Hãy nghĩ tới một cuốn sách dày. Muốn tìm chữ \"lãi suất\", bạn có hai cách: lật từng trang từ đầu, hoặc mở **mục lục tra cứu** ở cuối sách, thấy ngay \"lãi suất: trang 214\" rồi mở đúng trang. Database cũng vậy. Khi không có gì chỉ đường, nó đọc lần lượt cả bảng, gọi là **quét tuần tự** (Sequential Scan, hiện trong kế hoạch là `Seq Scan`). Khi có **index**, nó tra index để biết dòng nằm ở đâu.",
        "Index trong PostgreSQL mặc định là **B-tree**: một cây cân bằng giữ các giá trị của cột theo thứ tự, mỗi giá trị kèm vị trí dòng. Tìm một giá trị chỉ cần đi qua vài tầng của cây, dù bảng có vài chục nghìn hay vài chục triệu dòng. Khoá chính luôn có sẵn một index, đó là lý do tìm theo `customer_id` hay `account_id` luôn nhanh.",
        "Bảng T24 chỉ có 932 bút toán, quá nhỏ để thấy khác biệt, nên PostgreSQL thường chọn quét cả bảng. Vì vậy trong bài này ta tự dựng một **bảng thử** tên `scratch_entry` với 30.000 bút toán giả bằng `generate_series(1, 30000)` (hàm sinh dãy số từ 1 đến 30000, mỗi số là một dòng) và `CREATE TABLE ... AS SELECT` (tạo bảng từ kết quả một câu `SELECT`). Các cột cần để ý:",
        "- **entry_id**: 1 đến 30000.",
        "- **account_id**: 3000 mã giả, mỗi mã có 10 bút toán.",
        "- **booking_date**: các ngày trong cả năm 2024.",
        "- **status**: 99% là `POSTED`, 1% là `REVERSED`.",
        "Ngoài ra còn `amount` và `narrative`. Các hàm chuỗi như `lpad` chỉ để sinh dữ liệu giả, bạn không cần nhớ. Lệnh `ANALYZE` cuối cùng cập nhật **thống kê** (bảng có bao nhiêu dòng, giá trị phân bố ra sao) để PostgreSQL ước lượng đúng.",
        "Đoạn dựng bảng thử được lặp ở đầu mỗi bài tập. Nó bắt đầu bằng `DROP TABLE IF EXISTS`, nên chạy lại bao nhiêu lần cũng được. Hãy giữ nguyên nó và chỉ viết phần bên dưới.",
      ],
      sql: [
        {
          prompt: "Điền số dòng cần sinh (30000) để dựng bảng thử, rồi đếm số dòng. Kết quả phải là 30000.",
          starter: `${setup("____")}\n\nSELECT count(*) AS so_dong FROM scratch_entry;`,
          solution: `${SETUP}\n\nSELECT count(*) AS so_dong FROM scratch_entry`,
          hint: "generate_series(1, 30000): số đầu là 1, số cuối là số dòng.",
        },
        {
          prompt: "Đếm số bút toán theo `status`, xếp theo `status`. Bạn sẽ thấy `POSTED` chiếm gần hết bảng và `REVERSED` rất ít. Điều này quan trọng ở Phần 5.",
          starter: `${SETUP}\n\nSELECT status, count(*) AS so_dong\nFROM scratch_entry\nGROUP BY ____\nORDER BY status;`,
          solution: `${SETUP}\n\nSELECT status, count(*) AS so_dong FROM scratch_entry GROUP BY status ORDER BY status`,
          ordered: true,
          hint: "Nhóm theo chính cột đang hiển thị.",
        },
      ],
      quiz: {
        question: "Vì sao khoá chính (ví dụ `customer_id`) tìm nhanh dù bạn chưa bao giờ gõ `CREATE INDEX`?",
        options: [
          "PostgreSQL tự tạo một index B-tree cho mỗi khoá chính khi tạo bảng",
          "PostgreSQL lưu các dòng của bảng theo thứ tự khoá chính trên đĩa",
          "Khoá chính được ghi nhớ trong bộ nhớ đệm của trình duyệt",
          "Khoá chính là kiểu dữ liệu đặc biệt không cần tìm kiếm",
        ],
        answer: 0,
        explain: "Ràng buộc khoá chính đòi hỏi giá trị duy nhất, và cách kiểm tra nhanh nhất là một index B-tree, nên PostgreSQL tạo nó tự động. Các dòng của bảng không tự xếp theo khoá chính, trình duyệt không liên quan, và khoá chính không phải kiểu dữ liệu.",
      },
    },
    {
      id: "explain-plan",
      trap: {
        title: "EXPLAIN ANALYZE chạy câu lệnh thật",
        text: "`EXPLAIN` chỉ lập kế hoạch, còn `EXPLAIN ANALYZE` thực thi câu lệnh. Với `UPDATE` hay `DELETE` nó sửa dữ liệu thật, nên hãy bọc trong `BEGIN` rồi `ROLLBACK`. `rows` cũng chỉ là ước lượng: `stmt_entry` chưa `ANALYZE` nên `EXPLAIN SELECT * FROM stmt_entry` báo `rows=220` trong khi bảng có 932 dòng.",
      },
      title: "Phần 2: EXPLAIN và cách đọc kế hoạch thực thi",
      scene: "explain-plan",
      intro: [
        "Bảng thử đã sẵn sàng. Nhưng làm sao biết database sẽ đọc cả bảng hay dùng index? Ta hỏi thẳng nó.",
        "Trước khi chạy một câu `SELECT`, PostgreSQL có một bộ phận gọi là **planner** (người lập kế hoạch). Nó cân nhắc các cách chạy có thể và chọn cách có **chi phí ước lượng** thấp nhất. Kết quả là **execution plan** (kế hoạch thực thi). Thêm `EXPLAIN` trước câu lệnh để xem kế hoạch mà **không chạy** câu lệnh: `EXPLAIN SELECT * FROM scratch_entry WHERE entry_id = 12345`.",
        "Kết quả với bảng thử chưa có index:\n\n`Seq Scan on scratch_entry  (cost=0.00..695.00 rows=1 width=48)`\n\n`Filter: (entry_id = 12345)`\n\n`Seq Scan` là cách quét: đọc cả bảng. `Filter` là điều kiện kiểm tra trên từng dòng đã đọc. Trong ngoặc có ba con số:",
        "- **cost=0.00..695.00**: chi phí ước lượng từ lúc bắt đầu tới lúc xong (đơn vị tương đối của planner, **không phải giây**).",
        "- **rows=1**: số dòng planner **ước lượng** sẽ trả ra.",
        "- **width=48**: số byte trung bình của mỗi dòng.",
        "Kế hoạch là một cây: dòng thụt vào sâu hơn (có dấu `->`) chạy trước và đưa kết quả cho dòng cha.",
        "Hãy nhớ: chi phí chỉ để so sánh các kế hoạch của cùng một câu hỏi, đừng so chi phí giữa hai câu hỏi khác nhau như so giây.",
        "**EXPLAIN ANALYZE** thì **chạy thật** câu lệnh rồi in kế hoạch kèm số đo thật (xem khung bẫy về UPDATE và DELETE). Ví dụ `EXPLAIN ANALYZE SELECT * FROM scratch_entry WHERE status = 'REVERSED'` cho:\n\n`Seq Scan on scratch_entry  (cost=0.00..695.00 rows=300 width=48) (actual time=0.040..5.434 rows=300.00 loops=1)`\n\n`Filter: (status = 'REVERSED'::text)`\n\n`Rows Removed by Filter: 29700`\n\n`Execution Time: 5.750 ms`\n\nĐọc thế này: ngoặc đầu là **ước lượng** (`rows=300`), ngoặc sau là **thực tế** (`actual ... rows=300.00`). Hai số `rows` gần nhau nghĩa là planner đoán đúng; lệch xa (ví dụ đoán 1, thật 10.000) là dấu hiệu thống kê cũ và kế hoạch có thể sai. `Rows Removed by Filter: 29700` là số dòng đã đọc rồi vứt đi: đọc 30.000 để giữ 300 là dấu hiệu nên có index. `Execution Time` là thời gian chạy thật, thay đổi mỗi lần chạy, vì vậy bài này không chấm thời gian.",
      ],
      sql: [
        {
          prompt: "Xem kế hoạch tìm bút toán có `entry_id = 12345` trên bảng thử chưa có index. Điền giá trị cần tìm. Hãy đọc dòng `Seq Scan`, `Filter` và con số `cost` (695.00).",
          starter: `${SETUP}\n\nEXPLAIN SELECT * FROM scratch_entry WHERE entry_id = ____;`,
          solution: `${SETUP}\n\nEXPLAIN SELECT * FROM scratch_entry WHERE entry_id = 12345`,
          ordered: true,
          hint: "Giá trị cần tìm là 12345, không có dấu nháy vì entry_id là số.",
        },
        {
          prompt: "Xem kế hoạch tìm các bút toán của tài khoản `'1000000002'` trong bảng thật `stmt_entry` (cột `account_id`). Bảng này có khoá ngoại ở `account_id` nhưng chưa có index riêng, nên bạn sẽ thấy `Seq Scan`.",
          starter: "EXPLAIN SELECT * FROM stmt_entry WHERE account_id = ____;",
          solution: "EXPLAIN SELECT * FROM stmt_entry WHERE account_id = '1000000002'",
          ordered: true,
          hint: "account_id là chuỗi nên giá trị đặt trong dấu nháy đơn.",
        },
        {
          prompt: "Bây giờ tìm theo khoá chính: kế hoạch tìm bút toán có `stmt_entry_id = 5`. Lần này dòng đầu tiên là `Index Scan using stmt_entry_pkey`, vì khoá chính có index sẵn.",
          starter: "EXPLAIN SELECT * FROM stmt_entry WHERE ____ = 5;",
          solution: "EXPLAIN SELECT * FROM stmt_entry WHERE stmt_entry_id = 5",
          ordered: true,
          hint: "Tên cột khoá chính của stmt_entry.",
        },
      ],
      takeaway: {
        lines: [
          "`EXPLAIN` cho kế hoạch mà không chạy, `EXPLAIN ANALYZE` chạy thật và in thêm số đo.",
          "Hai dấu hiệu cần để ý: `rows` ước lượng lệch xa `rows` thực tế (thống kê cũ), và `Rows Removed by Filter` rất lớn so với số dòng giữ lại (nên có index).",
        ],
      },
      quiz: {
        question: "Dòng `Seq Scan on scratch_entry  (cost=0.00..695.00 rows=1 width=48)` cho biết điều gì?",
        options: [
          "Câu lệnh mất đúng 695 mili giây và trả về 1 dòng",
          "Planner chọn đọc cả bảng, ước lượng chi phí 695 theo đơn vị tương đối và dự đoán trả về 1 dòng",
          "Bảng có 695 dòng và mỗi dòng rộng 48 ký tự",
          "Planner đã dùng index và tìm thấy chính xác 1 dòng",
        ],
        answer: 1,
        explain: "`EXPLAIN` không chạy câu lệnh nên không có thời gian thật. `cost` là đơn vị tương đối, `rows` là số dòng ước lượng, `width` tính bằng byte, và `Seq Scan` chính là cách đọc cả bảng chứ không phải dùng index.",
      },
    },
    {
      id: "create-index",
      title: "Phần 3: CREATE INDEX, DROP INDEX và so sánh trước, sau",
      scene: "create-index",
      widget: "sql-optimize-plan",
      widgetTitle: "Cùng một câu tìm kiếm, kế hoạch khi chưa có index và khi đã có index",
      intro: [
        "Ở Phần 2, tìm một dòng theo `entry_id` phải `Seq Scan` cả 30.000 dòng. Giờ ta thêm index cho cột đó và xem kế hoạch đổi ra sao.",
        "Tạo index: `CREATE INDEX tên_index ON tên_bảng (tên_cột);`. Tên thường đặt theo mẫu `idx_<bảng>_<cột>`, ví dụ `CREATE INDEX idx_scratch_entry_id ON scratch_entry (entry_id);`. Xoá index: `DROP INDEX tên_index;`. Đây là lệnh định nghĩa cấu trúc (DDL) giống `CREATE TABLE` ở bài thiết kế. Sau khi tạo, PostgreSQL tự cập nhật index mỗi khi bảng thay đổi, bạn không phải làm gì thêm. Index **không đổi kết quả** của câu truy vấn, chỉ đổi cách tìm.",
        "Widget bên dưới dựng một bảng thử 30.000 dòng, chạy `EXPLAIN` cho câu tìm một dòng theo `entry_id`, tạo index, chạy `EXPLAIN` lần nữa rồi xoá bảng. Bấm hai nút để xem kế hoạch thật của PostgreSQL cùng lời đọc từng dòng.",
      ],
      predict: {
        question: "Sau khi tạo index trên `entry_id`, kế hoạch của câu tìm `entry_id = 12345` đổi thế nào?",
        options: [
          "Không đổi gì, vẫn `Seq Scan` với cùng chi phí",
          "Chuyển sang `Index Scan`, chi phí ước lượng giảm mạnh",
          "Vẫn `Seq Scan` nhưng chi phí giảm một nửa",
          "Chuyển sang `Index Scan` nhưng chi phí tăng vì phải đọc thêm index",
        ],
        answer: 1,
        explain: "Có index, planner tra cây để tới thẳng dòng cần tìm thay vì đọc cả bảng. Với bảng thử của widget, chi phí ước lượng giảm từ 567.00 xuống 8.30.",
      },
      after: [
        "Với bảng thử của widget (3 cột), chi phí ước lượng giảm từ 567.00 xuống 8.30 khi có index.",
        "Hãy chú ý hai thay đổi: dòng `Seq Scan` thành `Index Scan using ...`, và `Filter` thành `Index Cond` (điều kiện được dùng ngay trong index). Đừng quên rằng planner luôn chọn theo chi phí: có index chưa chắc nó dùng, Phần 5 sẽ nói rõ khi nào.",
      ],
      sql: [
        {
          prompt: "Tạo index tên `idx_scratch_entry_id` trên cột `entry_id` của bảng thử. Sau khi tạo, kế hoạch tìm `entry_id = 12345` sẽ chuyển sang `Index Scan`. Bài được chấm bằng kế hoạch đó.",
          starter: `${SETUP}\n\nCREATE INDEX idx_scratch_entry_id ON ____ (entry_id);`,
          solution: `${SETUP}\n\nCREATE INDEX idx_scratch_entry_id ON scratch_entry (entry_id)`,
          verify: "EXPLAIN SELECT * FROM scratch_entry WHERE entry_id = 12345",
          hint: "CREATE INDEX tên ON bảng (cột): chỗ trống là tên bảng.",
        },
        {
          prompt: "Tạo index rồi xoá nó đi. Điền lệnh xoá index. Sau khi xoá, kế hoạch tìm `entry_id = 12345` phải quay về `Seq Scan`.",
          starter: `${SETUP}\n\nCREATE INDEX idx_scratch_entry_id ON scratch_entry (entry_id);\n\n____ idx_scratch_entry_id;`,
          solution: `${SETUP}\n\nCREATE INDEX idx_scratch_entry_id ON scratch_entry (entry_id);\n\nDROP INDEX idx_scratch_entry_id`,
          verify: "EXPLAIN SELECT * FROM scratch_entry WHERE entry_id = 12345",
          hint: "Lệnh xoá một đối tượng trong SQL là DROP.",
        },
        {
          prompt: "Tạo index tên `idx_scratch_account_id` trên cột `account_id`. Mỗi `account_id` có 10 bút toán, nên kế hoạch tìm `'AC00000123'` sẽ là `Bitmap Heap Scan` (Phần 4 giải thích). Viết đủ lệnh tạo index sau đoạn dựng bảng.",
          starter: `${SETUP}\n\n-- tạo index idx_scratch_account_id trên cột account_id\n`,
          solution: `${SETUP}\n\nCREATE INDEX idx_scratch_account_id ON scratch_entry (account_id)`,
          verify: "EXPLAIN SELECT * FROM scratch_entry WHERE account_id = 'AC00000123'",
          hint: "CREATE INDEX idx_scratch_account_id ON scratch_entry (...).",
        },
      ],
      quiz: {
        question: "Sau khi `CREATE INDEX` trên một cột, điều nào sau đây đúng?",
        options: [
          "Kết quả của mọi truy vấn trên bảng thay đổi vì dữ liệu được sắp xếp lại",
          "Kết quả truy vấn giữ nguyên, planner có thêm một cách tìm dòng và tự chọn nếu thấy rẻ hơn",
          "Mọi truy vấn trên bảng đều bắt buộc dùng index đó",
          "Bạn phải gọi lại `CREATE INDEX` sau mỗi lần thêm dòng mới",
        ],
        answer: 1,
        explain: "Index là cấu trúc phụ, không đổi dữ liệu hay kết quả. Planner so sánh chi phí và có thể vẫn bỏ qua index. PostgreSQL tự cập nhật index khi bảng thay đổi, bạn không phải tạo lại.",
      },
    },
    {
      id: "scan-types",
      title: "Phần 4: Các kiểu quét, Sort và cách nối hai bảng",
      scene: "scan-types",
      board: {
        title: "Planner chọn kiểu quét thế nào",
        highlight: "kiểu quét",
        chips: ["Bảng thử 30.000 dòng", "Bạn đọc kế hoạch, planner chọn"],
        cards: [
          {
            title: "Kiểu quét theo số dòng",
            diagram: {
              kind: "hub",
              inputs: [
                { label: "Index Scan: 1 dòng", mark: "ok" },
                { label: "Bitmap Scan: 10 dòng", mark: "ok" },
                { label: "Index Only Scan", mark: "ok" },
                { label: "Seq Scan: gần hết bảng", mark: "calc" },
              ],
              center: "Planner",
              rulesTitle: "Chọn theo",
              rules: ["Số dòng dự kiến lấy ra", "Index có đủ cột cần hay không"],
            },
            notes: ["`Index Only Scan` dùng khi câu hỏi chỉ cần các cột nằm trong index, nên không phải mở bảng."],
            takeaway: "Kiểu quét hợp lý phụ thuộc số dòng lấy ra",
          },
          {
            title: "ORDER BY và Sort",
            diagram: {
              kind: "flow",
              steps: ["Sắp theo 2 cột", "LIMIT 5"],
              ok: ["Index đúng 2 cột, đúng thứ tự", "Limit + Index Scan"],
              bad: ["Không có index đúng", "Sort trên Seq Scan"],
            },
            notes: ["Index chỉ trên `entry_id` không giúp câu sắp theo `booking_date` trước: kế hoạch vẫn là `Sort` trên `Seq Scan`."],
            code: `CREATE INDEX idx_scratch_date_entry
        ON scratch_entry (booking_date, entry_id);
      EXPLAIN SELECT * FROM scratch_entry
      ORDER BY booking_date, entry_id LIMIT 5;`,
            takeaway: "Index có đúng cột sắp xếp thì bỏ được Sort",
          },
          {
            title: "Nested Loop và index",
            diagram: {
              kind: "flow",
              steps: ["100 order (bên ngoài)", "Tra customer (bên trong)"],
              ok: ["Có index trên cột nối", "khoảng 300 page"],
              bad: ["Không có index", "1.000.000 lần so"],
            },
            notes: ["Không index: 100 × 10.000 = 1.000.000 lần so. Có index: mỗi order tra khoảng 3 page (root, branch, leaf)."],
            takeaway: "Nested Loop nhanh hay chậm tuỳ index bên trong",
          },
        ],
        conclusion: "**Kết luận:** bạn không chọn kiểu quét hay kiểu nối, bạn đọc ra planner đã chọn gì và vì sao.",
      },
      intro: [
        "Phần 3 đã thấy hai kiểu quét khác nhau: `Index Scan` cho một dòng, `Bitmap Heap Scan` cho 10 dòng. Bảng thử cho thấy planner chọn kiểu quét theo số dòng dự kiến lấy ra:",
        "- **Index Scan**: tra index rồi lấy từng dòng, hợp khi lấy rất ít dòng (ví dụ 1 dòng theo `entry_id`).",
        "- **Bitmap Index Scan + Bitmap Heap Scan**: tra index để đánh dấu những trang chứa dòng cần, rồi mở các trang đó một lần theo thứ tự, hợp khi lấy một nhóm dòng (ví dụ 10 bút toán của một tài khoản).",
        "- **Index Only Scan**: câu hỏi chỉ cần các cột nằm trong index nên không cần mở bảng.",
        "- **Seq Scan**: đọc cả bảng, hợp khi cần lấy phần lớn bảng.",
        "**Sort** xuất hiện khi `ORDER BY` không thể lấy thứ tự từ index nên phải sắp xếp. Ví dụ `ORDER BY booking_date, entry_id LIMIT 5` trên bảng thử không có index: PostgreSQL đọc cả 30.000 dòng rồi sắp xếp (`Sort`) để lấy 5 dòng đầu. Muốn bỏ `Sort`, index phải có **đúng các cột sắp xếp, đúng thứ tự**. Index chỉ trên `entry_id` không giúp được câu này: đã chạy thử, kế hoạch vẫn là `Sort` trên `Seq Scan`, vì index đó xếp theo `entry_id` còn câu hỏi cần xếp theo `booking_date` trước. Index trên `(booking_date, entry_id)` thì có: kế hoạch chỉ còn `Limit` và `Index Scan`, đọc index từ đầu và dừng sau 5 dòng. Bài tập 2 dùng câu đơn giản hơn: index trên `entry_id` cho `ORDER BY entry_id`.",
      ],
      sql: [
        {
          prompt: "Xem kế hoạch lấy 5 bút toán đầu theo `booking_date, entry_id` trên bảng thử **chưa có index**. Bạn sẽ thấy `Limit`, bên dưới là `Sort`, bên dưới nữa là `Seq Scan` đọc cả 30000 dòng.",
          starter: `${SETUP}\n\nEXPLAIN SELECT * FROM scratch_entry\nORDER BY booking_date, entry_id\nLIMIT ____;`,
          solution: `${SETUP}\n\nEXPLAIN SELECT * FROM scratch_entry ORDER BY booking_date, entry_id LIMIT 5`,
          ordered: true,
          hint: "LIMIT 5: lấy 5 dòng đầu.",
        },
        {
          prompt: "Tạo index `idx_scratch_entry_id` trên `entry_id`, rồi xem kế hoạch `ORDER BY entry_id LIMIT 5`. Lần này không còn `Sort`: PostgreSQL đi theo index và dừng sau 5 dòng.",
          starter: `${SETUP}\n\nCREATE INDEX idx_scratch_entry_id ON scratch_entry (entry_id);\n\nEXPLAIN SELECT * FROM scratch_entry ORDER BY ____ LIMIT 5;`,
          solution: `${SETUP}\n\nCREATE INDEX idx_scratch_entry_id ON scratch_entry (entry_id);\n\nEXPLAIN SELECT * FROM scratch_entry ORDER BY entry_id LIMIT 5`,
          ordered: true,
          hint: "Sắp xếp theo đúng cột đã đặt index.",
        },
      ],
      takeaway: {
        lines: [
          "`ORDER BY` không lấy được thứ tự từ index → `Sort` trên cả bảng. Index có đúng các cột sắp xếp, đúng thứ tự → bỏ được `Sort`.",
        ],
      },
      quiz: {
        question: "Truy vấn cần lấy khoảng 99% số dòng của một bảng 30.000 dòng. Kiểu quét nào thường hợp lý nhất, dù cột lọc có index?",
        options: [
          "Index Scan, vì có index thì luôn nhanh hơn",
          "Index Only Scan, vì nó không phải đọc bảng",
          "Seq Scan, vì đọc thẳng cả bảng một lần rẻ hơn nhảy qua index cho gần hết các dòng",
          "Hash Join, vì nó dành cho bảng lớn",
        ],
        answer: 2,
        explain: "Lấy gần hết bảng thì tra index từng dòng chỉ tốn thêm công. Index Only Scan chỉ dùng được khi mọi cột cần thiết đều nằm trong index, còn Hash Join là kiểu nối chứ không phải kiểu quét một bảng.",
      },
      parts: [
        {
          id: "order-index-match",
          title: "ORDER BY và index: Sort chặn, index chảy",
          intro: [
            "Ở trên ta đã thấy index đúng cột làm `Sort` biến mất. Nhưng thế nào là đúng? Và vì sao `Sort` đáng ngại khi có `LIMIT`?",
            "`Sort` là node **chặn** (blocking): nó phải đọc hết mọi dòng đầu vào rồi mới trả được dòng đầu tiên, vì dòng nhỏ nhất có thể là dòng đọc cuối cùng. Đọc theo index thì **chảy** (pipelined): index đã sắp sẵn, nên dòng nào đọc ra cũng là dòng kế tiếp, và `LIMIT 5` dừng ngay sau 5 dòng.",
            "Đã chạy `EXPLAIN (ANALYZE, BUFFERS)` trên PGlite 18, bảng thử 30.000 dòng, câu `ORDER BY booking_date, entry_id LIMIT 5`. `Buffers` là số page (mỗi page 8 KB) mà câu lệnh phải chạm tới, càng ít càng tốt. Chưa có index: `Sort` (top-N heapsort) đứng trên `Seq Scan` đọc đủ 30.000 dòng, Buffers 320. Có index `(booking_date, entry_id)`: chỉ một `Index Scan` đọc 5 dòng, Buffers 7. Sort chỉ giữ 5 dòng trong bộ nhớ, nhưng muốn biết 5 dòng đó nó vẫn phải nhìn qua cả bảng.",
            "Để bỏ được `Sort`, câu `ORDER BY` phải khớp index ở ba chiều:",
            "- **Thứ tự cột**: index `(booking_date, entry_id)` không phục vụ `ORDER BY entry_id, booking_date`. Đã chạy: vẫn `Sort` trên `Seq Scan`.",
            "- **Hướng ASC/DESC**: đọc index ngược được, nhưng chỉ khi **mọi** cột đảo hướng cùng lúc. Đã chạy: `ORDER BY booking_date DESC, entry_id DESC` là `Index Scan Backward`. Còn `booking_date DESC, entry_id ASC` (lẫn hai hướng) thì đọc xuôi hay ngược đều không khớp.",
            "- **Vị trí NULL**: PostgreSQL mặc định ASC thì NULL đứng cuối, DESC thì NULL đứng đầu, và index lưu theo đúng mặc định đó. Đã chạy trên bảng có 3.000 dòng NULL: `ORDER BY booking_date NULLS FIRST` với index mặc định vẫn là `Sort`; tạo index `(booking_date NULLS FIRST)` thì thành `Index Scan`.",
            "Với trường hợp lẫn hướng, PostgreSQL 13 trở lên có nước đi ở giữa là **Incremental Sort**: khóa đầu đã sắp sẵn nhờ index, nó chỉ sắp lại từng nhóm có cùng giá trị khóa đầu. Đã chạy: với index `(booking_date, entry_id)` và `ORDER BY booking_date DESC, entry_id ASC LIMIT 5`, kế hoạch là `Incremental Sort` (`Presorted Key: booking_date`) trên `Index Scan Backward`, đọc 83 dòng của ngày cuối cùng, Buffers 85. Tạo index `(booking_date DESC, entry_id ASC)` thì không còn Sort, Buffers 7. Engine hay phiên bản không có node tương tự thì phải sắp lại toàn bộ (chưa chạy thử). Theo tài liệu MySQL, trước bản 8.0 index luôn lưu ASC dù khai báo DESC (cũng chưa chạy).",
            "Chọn index và câu `ORDER BY` rồi xem Sort có còn không, và dòng nào lệch.",
          ],
          predict: {
            question: "Có index `(booking_date, entry_id)`, cả hai cột ASC. Câu `ORDER BY booking_date DESC, entry_id DESC LIMIT 5` có cần `Sort` không?",
            options: [
              "Có, vì index sắp ASC còn câu hỏi DESC",
              "Không: đọc index theo chiều ngược, vì mọi cột đều đảo hướng",
              "Không dùng được index, phải Seq Scan rồi Sort",
              "Báo lỗi vì index không khai báo DESC",
            ],
            answer: 1,
            explain: "Index là cây đã sắp, đọc từ cuối về đầu cho đúng thứ tự đảo của mọi cột. Đã chạy: `Index Scan Backward`, không có Sort.",
          },
          widget: "order-match",
          widgetTitle: "Index này có trả ORDER BY miễn phí không?",
          sql: [
            {
              prompt: "Tạo index `(booking_date, entry_id)` rồi xem kế hoạch của `ORDER BY booking_date DESC, entry_id ASC LIMIT 5`: lẫn hai hướng nên kế hoạch có `Incremental Sort` chứ chưa hết Sort.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_date_entry ON scratch_entry (booking_date, entry_id);\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry\nORDER BY booking_date DESC, entry_id ____ LIMIT 5;`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_date_entry ON scratch_entry (booking_date, entry_id);\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry ORDER BY booking_date DESC, entry_id ASC LIMIT 5`,
              ordered: true,
              hint: "Cột sau giữ hướng ASC để lẫn với DESC của cột đầu.",
            },
            {
              prompt: "Tạo thêm index khai báo đúng hướng lẫn `(booking_date DESC, entry_id ASC)`, rồi xem lại kế hoạch của cùng câu: `Sort` biến mất.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_date_entry ON scratch_entry (booking_date, entry_id);\nCREATE INDEX idx_scratch_date_desc ON scratch_entry (booking_date ____, entry_id ASC);\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry\nORDER BY booking_date DESC, entry_id ASC LIMIT 5;`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_date_entry ON scratch_entry (booking_date, entry_id);\nCREATE INDEX idx_scratch_date_desc ON scratch_entry (booking_date DESC, entry_id ASC);\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry ORDER BY booking_date DESC, entry_id ASC LIMIT 5`,
              ordered: true,
              hint: "Khai báo DESC ngay sau tên cột booking_date.",
            },
            {
              prompt: "Cho 3.000 dòng có `booking_date` là NULL, rồi sắp `NULLS FIRST`. Index mặc định xếp NULL cuối nên kế hoạch vẫn có `Sort`. Sửa index để NULL đứng đầu và xem `Sort` mất.",
              starter: `${SETUP}\n\nUPDATE scratch_entry SET booking_date = NULL WHERE entry_id % 10 = 0;\nANALYZE scratch_entry;\n\nCREATE INDEX idx_scratch_date_nulls ON scratch_entry (booking_date ____);\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry\nORDER BY booking_date NULLS FIRST LIMIT 5;`,
              solution: `${SETUP}\n\nUPDATE scratch_entry SET booking_date = NULL WHERE entry_id % 10 = 0;\nANALYZE scratch_entry;\n\nCREATE INDEX idx_scratch_date_nulls ON scratch_entry (booking_date NULLS FIRST);\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry ORDER BY booking_date NULLS FIRST LIMIT 5`,
              ordered: true,
              hint: "NULLS FIRST đặt sau tên cột trong định nghĩa index.",
            },
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "`ORDER BY ... LIMIT` mà index không khớp → `Sort` chặn → phải đọc cả bảng dù chỉ lấy vài dòng.",
              "Index khớp cả ba chiều (thứ tự cột, hướng, vị trí NULL) → đọc chảy và dừng sớm. Khớp một phần → Incremental Sort rẻ hơn Sort đầy đủ.",
            ],
          },
          quiz: {
            question: "Index `(a ASC, b ASC)`. Câu nào có thể đọc thẳng từ index mà không cần `Sort`?",
            options: [
              "`ORDER BY a DESC, b ASC`",
              "`ORDER BY a DESC, b DESC`",
              "`ORDER BY b, a`",
              "`ORDER BY a NULLS FIRST, b`",
            ],
            answer: 1,
            explain: "Đảo hướng của mọi cột cùng lúc thì đọc index ngược được. Lẫn hai hướng sai chiều hướng, đổi thứ tự cột sai chiều cột, và `NULLS FIRST` trái mặc định NULL cuối của ASC nên index phải khai báo `NULLS FIRST`.",
          },
        },
        {
          id: "esr-rule",
          title: "Equality, Sort, Range: thứ tự cột khi vừa lọc vừa sắp",
          intro: [
            "Câu thật thường vừa lọc vừa sắp: `WHERE status = 'POSTED' AND amount >= 5000 ORDER BY booking_date LIMIT 5`. Có ba loại cột, và thứ tự của chúng trong index quyết định `Sort` còn hay mất.",
            "Luật gọi là **ESR** (Equality, Sort, Range): cột so bằng `=` đặt trước, rồi tới cột trong `ORDER BY`, cột **khoảng** (`>`, `<`, `BETWEEN`) đặt cuối.",
            "Lý do: sau khi các cột `=` đã cố định, các entry nằm theo cột kế tiếp. Nếu cột kế tiếp là cột sắp thì entry ra đúng thứ tự cần. Cột khoảng đứng trước cột sắp thì khác: mỗi giá trị `amount` là một đoạn riêng, trong từng đoạn mới sắp theo `booking_date`, ghép các đoạn lại thì không còn đúng thứ tự chung.",
            "Đã chạy trên PGlite 18, bảng thử 30.000 dòng. Index `(status, booking_date, amount)`: `Index Scan`, `Index Cond: (status = 'POSTED' AND amount >= 5000)`, không có Sort, Buffers 7. Index `(status, amount, booking_date)`: planner bỏ index, `Sort` trên `Seq Scan` lọc ra 16.500 dòng, Buffers 320.",
            "ESR là gợi ý chứ không phải luật cứng. Bài Index và EXPLAIN (phần \"Cột nào thật sự thu hẹp việc đọc\") cho thấy cột khoảng đặt trước có thể thu hẹp đoạn đọc mạnh hơn. Hai mục tiêu kéo ngược nhau: muốn bỏ `Sort` thì theo ESR, muốn thu hẹp đoạn đọc thì cột chọn lọc nhất đứng trước. Hãy đo bằng `EXPLAIN` trên câu thật của bạn.",
          ],
          predict: {
            question: "`WHERE status = 'POSTED' AND amount >= 5000 ORDER BY booking_date LIMIT 5`. Index `(status, amount, booking_date)` có bỏ được `Sort` không?",
            options: [
              "Có, vì cả ba cột đều có trong index",
              "Không: cột khoảng `amount` đứng trước cột sắp nên thứ tự `booking_date` bị xáo theo từng giá trị amount",
              "Có, vì `status` đứng đầu",
              "Không, vì `LIMIT` chặn việc dùng index",
            ],
            answer: 1,
            explain: "Đã chạy: planner bỏ index này, kế hoạch là Sort trên Seq Scan. Với `(status, booking_date, amount)` thì không còn Sort.",
          },
          sql: [
            {
              prompt: "Tạo index theo thứ tự ESR `(status, booking_date, amount)` rồi xem kế hoạch: không còn `Sort`, `amount >= 5000` nằm ở `Index Cond`.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_esr ON scratch_entry (status, booking_date, ____);\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry\nWHERE status = 'POSTED' AND amount >= 5000\nORDER BY booking_date LIMIT 5;`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_esr ON scratch_entry (status, booking_date, amount);\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry WHERE status = 'POSTED' AND amount >= 5000 ORDER BY booking_date LIMIT 5`,
              ordered: true,
              hint: "Cột khoảng amount đặt cuối.",
            },
            {
              prompt: "Đổi thứ tự thành `(status, amount, booking_date)` (cột khoảng đứng trước cột sắp) và xem kế hoạch: quay về `Sort` trên `Seq Scan`.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_ers ON scratch_entry (status, ____, booking_date);\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry\nWHERE status = 'POSTED' AND amount >= 5000\nORDER BY booking_date LIMIT 5;`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_ers ON scratch_entry (status, amount, booking_date);\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry WHERE status = 'POSTED' AND amount >= 5000 ORDER BY booking_date LIMIT 5`,
              ordered: true,
              hint: "Đặt amount ngay sau status.",
            },
          ],
          takeaway: {
            lines: [
              "Muốn index vừa lọc vừa sắp thì xếp cột theo E, S, R: `=` trước, cột `ORDER BY` giữa, cột khoảng cuối.",
              "Cột khoảng đứng trước cột sắp làm vỡ thứ tự, nên `Sort` quay lại.",
            ],
          },
          quiz: {
            question: "`WHERE a = 1 AND c > 10 ORDER BY b LIMIT 20`. Index nào khoanh vùng theo `a` trước, rồi trong vùng đó đã xếp sẵn theo `b` để không cần `Sort`?",
            options: ["`(a, b, c)`", "`(a, c, b)`", "`(c, a, b)`", "`(b, a, c)`"],
            answer: 0,
            explain: "`(a, b, c)`: `a` đứng đầu nên index nhảy thẳng tới vùng `a = 1`, trong vùng đó các entry xếp theo `b` nên đọc ra đúng thứ tự cần, còn `c > 10` là điều kiện kiểm tra ở cột cuối. `(a, c, b)` cũng bắt đầu bằng `a` nhưng trong vùng đó entry xếp theo `c` trước, nên thứ tự `b` bị vỡ và vẫn `Sort`. `(c, a, b)` bắt đầu bằng cột khoảng. `(b, a, c)` đọc ra theo `b` nhưng phải đi qua mọi giá trị `b` rồi mới lọc `a`, không khoanh vùng theo `a` trước. Câu hỏi này nói về khả năng của index, không hứa planner luôn chọn nó: với bảng nhỏ hoặc ước lượng khác, planner vẫn có thể bỏ index (hãy kiểm bằng `EXPLAIN` trên câu thật).",
          },
        },
        {
          id: "join-methods",
          title: "Cách nối 1/5: Hash Join và Nested Loop",
          intro: [
            "Với phép `JOIN`, hai cách nối cơ bản là:",
            "- **Hash Join**: dựng một bảng băm từ bảng nhỏ hơn rồi đọc bảng còn lại và tra vào đó, hợp khi nối phần lớn hai bảng.",
            "- **Nested Loop** (vòng lặp lồng nhau): lấy từng dòng của một bên (gọi là bên ngoài) rồi tra bên kia (bên trong), hợp khi bên ngoài chỉ còn vài dòng và bên trong có index để tra nhanh.",
            "Bên nào là ngoài cũng do planner chọn, không phụ thuộc bảng nào viết trước trong `FROM`. Bạn không chọn cách nối, planner chọn. Việc của bạn là đọc ra nó đã chọn gì.",
            "Nested Loop nhanh hay chậm phụ thuộc gần như hoàn toàn vào việc bên trong có index trên cột nối hay không. Chọn kích thước hai bảng, bật tắt index, rồi chạy mô phỏng.",
          ],
          predict: {
            question: "Nested Loop nối 100 order với 10.000 customer, và cột nối ở bảng customer **không có index**. Database phải so khoảng bao nhiêu cặp dòng?",
            options: ["100", "10.000", "1.000.000", "300"],
            answer: 2,
            explain: "Mỗi order phải quét hết 10.000 customer, nên là 100 × 10.000 = 1.000.000 lần so. Có index thì mỗi order chỉ tra khoảng 3 page (root, branch, leaf), tổng chừng 300.",
          },
          widget: "nested-loop",
          widgetTitle: "Mô phỏng Nested Loop: có và không có index",
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Nested Loop không index: công việc = số dòng ngoài × số dòng trong. Có index: số dòng ngoài × vài page.",
              "N+1 trong ORM chính là Nested Loop chạy ở tầng ứng dụng: mỗi dòng ngoài là một câu query riêng.",
            ],
          },
          sql: [
            {
              prompt: "Xem kế hoạch nối `stmt_entry` với `account` theo `account_id`, lấy mọi cột. Đây là phép nối phần lớn hai bảng nên bạn sẽ thấy `Hash Join`.",
              starter: "EXPLAIN SELECT *\nFROM stmt_entry s\nJOIN account a ON a.account_id = ____;",
              solution: "EXPLAIN SELECT * FROM stmt_entry s JOIN account a ON a.account_id = s.account_id",
              ordered: true,
              hint: "Điều kiện nối: a.account_id = s.account_id.",
            },
            {
              prompt: "Giữ phép nối ở bài trên nhưng chỉ cần tài khoản `'1000000002'` (thêm `WHERE a.account_id = '1000000002'`). Phía `account` chỉ còn một dòng, phía `stmt_entry` cũng chỉ còn vài bút toán của tài khoản đó, và `account` được tra bằng khoá chính `account_pkey`, nên kế hoạch chuyển sang `Nested Loop`.",
              starter: "EXPLAIN SELECT *\nFROM stmt_entry s\nJOIN account a ON a.account_id = s.account_id\nWHERE ____;",
              solution: "EXPLAIN SELECT * FROM stmt_entry s JOIN account a ON a.account_id = s.account_id WHERE a.account_id = '1000000002'",
              ordered: true,
              hint: "WHERE a.account_id = '1000000002'.",
            },
          ],
        },
        {
          id: "merge-join",
          title: "Cách nối 2/5: Merge Join và khi nào mỗi cách thắng",
          intro: [
            "Ta đã có hai cách nối. Cách thứ ba là **Merge Join** (còn gọi sort-merge join): khi cả hai bảng đã **sắp theo cột nối**, đặt một con trỏ ở đầu mỗi bên rồi đi xuống một lượt. Khóa bên nào nhỏ hơn thì nhích con trỏ bên đó, khóa bằng nhau thì ghép cặp. Mỗi dòng chỉ đọc một lần, nên công việc là N + M chứ không phải N × M.",
            "Điều kiện là hai đầu vào phải đã sắp. Có thể nhờ index (đọc theo index ra dòng theo khóa), hoặc planner chèn thêm một node `Sort` ở trước, và Sort thì tốn cỡ N log N.",
            "So ba cách nối:",
            "- **Nested Loop**: hợp khi bên ngoài ít dòng và bên trong có index trên cột nối. Chạy được với mọi điều kiện, kể cả khoảng như `>=`, nên là cách duy nhất khi không có phép `=`. Trả được dòng đầu ngay.",
            "- **Hash Join**: hợp khi nối phần lớn hai bảng và không có index hữu ích. Chỉ chạy với `=`. Phải dựng xong bảng băm mới trả dòng đầu, và kết quả **không có thứ tự**.",
            "- **Merge Join**: hợp khi hai đầu vào đã sắp sẵn (nhờ index) hoặc kết quả cần sắp theo chính cột nối. Chỉ chạy với `=`. Kết quả **đã sắp** theo cột nối.",
            "Đã chạy trên PGlite 18: bảng `scratch_entry` (30.000 dòng) nối với `scratch_acct` (3.000 tài khoản, khóa chính `account_id`) qua `account_id`.",
            "- Nối thường: `Hash Join` (cost 798.36), băm 3.000 dòng của `scratch_acct`.",
            "- Thêm `ORDER BY e.account_id`, chưa có index trên `scratch_entry.account_id`: một `Sort` đứng trên `Hash Join`, tổng cost 3029.26.",
            "- Tạo index trên `scratch_entry (account_id)`: cùng câu đó thành `Merge Join` với hai `Index Scan` (cost 2492.47) và không còn `Sort`, vì hai bên đã ra theo thứ tự cột nối.",
            "- Đổi điều kiện nối thành `a.account_id > e.account_id`: chỉ còn `Nested Loop` với `Join Filter`.",
            "Chọn điều kiện nối và các bật tắt trong mô hình bên dưới để xem cách nào rẻ nhất.",
          ],
          predict: {
            question: "Nối `scratch_entry` (30.000 dòng) với `scratch_acct` (3.000 dòng) bằng `=`, có `ORDER BY` theo cột nối, và cả hai bên đều có index trên cột nối. Planner chọn cách nào?",
            options: [
              "Nested Loop, vì có index",
              "Hash Join rồi Sort, vì Hash Join luôn nhanh nhất cho `=`",
              "Merge Join: hai Index Scan đã cho dữ liệu sắp sẵn, không cần Sort",
              "Seq Scan cả hai bảng rồi Merge Join",
            ],
            answer: 2,
            explain: "Đã chạy: Merge Join cost 2492.47, rẻ hơn Hash Join cộng Sort (3029.26). Kết quả ra đã sắp theo cột nối nên không cần thêm Sort.",
          },
          widget: "join-algorithm-race",
          widgetTitle: "Cùng một phép nối, ba thuật toán",
          after: [
            "Thử lần lượt: không bật gì (Hash Join thắng), bật index bên trong (Nested Loop thắng), bật hai đầu vào đã sắp (Merge Join thắng), chuyển sang `>=` (chỉ Nested Loop còn chạy), và bật work_mem nhỏ để thấy Hash Join tốn thêm bước ghi đĩa.",
          ],
          sql: [
            {
              prompt: "Dựng bảng `scratch_acct`, rồi xem kế hoạch nối với `ORDER BY e.account_id`. Chưa có index trên `scratch_entry.account_id` nên bạn thấy `Sort` trên `Hash Join`.",
              starter: `${SETUP}\n\nCREATE TABLE scratch_acct AS\nSELECT DISTINCT account_id, 'Chu TK ' || account_id AS owner FROM scratch_entry;\nALTER TABLE scratch_acct ADD PRIMARY KEY (account_id);\nANALYZE scratch_acct;\n\nEXPLAIN SELECT * FROM scratch_entry e\nJOIN scratch_acct a ON a.account_id = e.____\nORDER BY e.account_id;`,
              solution: `${SETUP}\n\nCREATE TABLE scratch_acct AS\nSELECT DISTINCT account_id, 'Chu TK ' || account_id AS owner FROM scratch_entry;\nALTER TABLE scratch_acct ADD PRIMARY KEY (account_id);\nANALYZE scratch_acct;\n\nEXPLAIN SELECT * FROM scratch_entry e JOIN scratch_acct a ON a.account_id = e.account_id ORDER BY e.account_id`,
              ordered: true,
              hint: "Điều kiện nối: a.account_id = e.account_id.",
            },
            {
              prompt: "Thêm index trên `scratch_entry (account_id)` rồi xem lại cùng câu: planner chuyển sang `Merge Join` và bỏ `Sort`.",
              starter: `${SETUP}\n\nCREATE TABLE scratch_acct AS\nSELECT DISTINCT account_id, 'Chu TK ' || account_id AS owner FROM scratch_entry;\nALTER TABLE scratch_acct ADD PRIMARY KEY (account_id);\nANALYZE scratch_acct;\n\nCREATE INDEX idx_scratch_entry_acc ON scratch_entry (____);\n\nEXPLAIN SELECT * FROM scratch_entry e\nJOIN scratch_acct a ON a.account_id = e.account_id\nORDER BY e.account_id;`,
              solution: `${SETUP}\n\nCREATE TABLE scratch_acct AS\nSELECT DISTINCT account_id, 'Chu TK ' || account_id AS owner FROM scratch_entry;\nALTER TABLE scratch_acct ADD PRIMARY KEY (account_id);\nANALYZE scratch_acct;\n\nCREATE INDEX idx_scratch_entry_acc ON scratch_entry (account_id);\n\nEXPLAIN SELECT * FROM scratch_entry e JOIN scratch_acct a ON a.account_id = e.account_id ORDER BY e.account_id`,
              ordered: true,
              hint: "Index trên cột nối account_id của scratch_entry.",
            },
            {
              prompt: "Đổi điều kiện nối sang khoảng `a.account_id > e.account_id` (kèm `e.entry_id < 5` cho gọn). Hash Join và Merge Join không còn dùng được: chỉ còn `Nested Loop`.",
              starter: `${SETUP}\n\nCREATE TABLE scratch_acct AS\nSELECT DISTINCT account_id, 'Chu TK ' || account_id AS owner FROM scratch_entry;\nALTER TABLE scratch_acct ADD PRIMARY KEY (account_id);\nANALYZE scratch_acct;\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry e\nJOIN scratch_acct a ON a.account_id ____ e.account_id\nWHERE e.entry_id < 5;`,
              solution: `${SETUP}\n\nCREATE TABLE scratch_acct AS\nSELECT DISTINCT account_id, 'Chu TK ' || account_id AS owner FROM scratch_entry;\nALTER TABLE scratch_acct ADD PRIMARY KEY (account_id);\nANALYZE scratch_acct;\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry e JOIN scratch_acct a ON a.account_id > e.account_id WHERE e.entry_id < 5`,
              ordered: true,
              hint: "Toán tử khoảng: >.",
            },
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Điều kiện khoảng → chỉ Nested Loop. Điều kiện `=` → ba cách đều chạy, thắng thua do kích thước, index và thứ tự có sẵn.",
              "Hai đầu vào đã sắp (nhờ index) hoặc cần kết quả sắp theo cột nối → Merge Join tránh được Sort. Nối phần lớn hai bảng không có index → Hash Join.",
            ],
          },
          quiz: {
            question: "Điều kiện nối là `a.created_at >= b.created_at`. Cách nối nào planner còn dùng được?",
            options: ["Hash Join", "Merge Join", "Nested Loop", "Cả ba"],
            answer: 2,
            explain: "Hash Join băm khóa rồi tra bằng so bằng, Merge Join ghép hai dãy theo khóa bằng nhau. Điều kiện khoảng chỉ Nested Loop kiểm tra được từng cặp.",
          },
        },
        {
          id: "merge-pointers",
          title: "Cách nối 3/5: Merge Join chạy từng bước, hai con trỏ",
          intro: [
            "Ở phần trước ta chỉ so số bước. Giờ xem Merge Join thật sự đi thế nào. Vì hai danh sách đã sắp, database dùng **hai con trỏ**, mỗi bên một cái, và chỉ đi **một chiều từ đầu tới cuối**.",
            "Quy tắc mỗi bước, so khoá ở hai con trỏ:",
            "- **Bên trái nhỏ hơn**: bên phải không thể có khoá đó ở phía sau (vì đã sắp tăng dần), nên đẩy con trỏ trái đi tiếp.",
            "- **Bên phải nhỏ hơn**: ngược lại, đẩy con trỏ phải đi tiếp.",
            "- **Bằng nhau**: khớp, ghi một dòng kết quả rồi đẩy cả hai.",
            "Bấm từng bước và để ý bộ đếm so sánh.",
          ],
          predict: {
            question: "Hai bảng đã sắp, mỗi bảng 8 dòng. Merge Join cần tối đa khoảng bao nhiêu lần so sánh, so với Nested Loop không index?",
            options: ["Khoảng 64 (8 × 8), giống Nested Loop", "Tối đa khoảng 16 (8 + 8), vì mỗi bước đẩy ít nhất một con trỏ", "Đúng 8", "Không đoán được"],
            answer: 1,
            explain: "Mỗi lần so sánh đẩy ít nhất một con trỏ đi tiếp và con trỏ không bao giờ lùi, nên tổng bước nhiều nhất bằng số dòng hai bên cộng lại, khoảng 16. Nested Loop không index phải so 8 × 8 = 64 cặp.",
          },
          widget: "merge-pointers",
          widgetTitle: "Hai con trỏ chạy trên hai danh sách đã sắp",
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Đầu vào đã sắp → mỗi so sánh loại được một dòng ở một bên → chỉ cần một lượt qua cả hai bảng, khoảng N + M bước.",
              "Điều kiện để dùng được: hai bên **đã sắp theo cột nối**. Chưa sắp thì phải tính thêm chi phí sort.",
            ],
          },
          quiz: {
            question: "Vì sao Merge Join không cần quay lại các dòng đã đi qua (khi khoá duy nhất)?",
            options: [
              "Vì nó lưu mọi dòng vào bảng băm",
              "Vì hai danh sách đã sắp: khoá nhỏ hơn đã bị loại, không thể khớp với dòng phía sau",
              "Vì nó luôn dùng index",
              "Vì nó đọc ngẫu nhiên",
            ],
            answer: 1,
            explain: "Đầu vào đã sắp tăng dần nên khoá ở con trỏ nhỏ hơn không thể xuất hiện ở phần còn lại của bên kia. Con trỏ chỉ tiến, không lùi, nên tổng công việc là N + M.",
          },
        },
        {
          id: "hash-spill",
          title: "Cách nối 4/5: Hash Join, work_mem và Batches",
          intro: [
            "Hash Join dựng bảng băm trong bộ nhớ, và bộ nhớ đó bị giới hạn bởi `work_mem` (mặc định 4MB cho mỗi node; đã chạy `show work_mem` trên PGlite: 4MB). Bảng băm lớn hơn thì sao?",
            "Trước hết, bên nào được băm: planner băm bên **nhỏ hơn sau khi đã áp `WHERE`**, đọc bên kia và dò vào. Điều quyết định là số dòng còn lại sau khi lọc chứ không phải kích thước bảng gốc.",
            "Khi bảng băm vẫn không vừa, PostgreSQL dùng **hybrid hash join**: chia khóa nối thành nhiều **batch** bằng hàm băm. Batch đầu ở lại bộ nhớ. Các batch còn lại bị ghi tạm xuống đĩa, cùng với các dòng tương ứng của bên dò, rồi được xử lý lần lượt. Dòng của cả hai bên có thể bị ghi và đọc lại thêm một lần. Dòng `Buckets: ... Batches: ... Memory Usage: ...` dưới node `Hash` trong `EXPLAIN ANALYZE` cho biết, và `temp read` và `written` ở `Buffers` là dấu vết của đĩa.",
            "Đã chạy trên PGlite 18: `scratch_entry` nối với bản sao `scratch_entry2` (30.000 dòng mỗi bên) theo `entry_id`, lấy `count(*)`. Với `work_mem` 4MB: `Batches: 1  Memory Usage: 949kB`, không dùng đĩa tạm. Với `work_mem = '64kB'` (mức tối thiểu): `Batches: 8  Memory Usage: 137kB` và `Buffers: temp read=158 written=158`. Bảng thử nhỏ và nằm sẵn trong bộ nhớ nên thời gian chạy không đáng tin để so, vì thế ở đây chỉ so Batches và dấu vết đĩa.",
            "Thấy `Batches` lớn hơn 1 trên bảng lớn thì có ba hướng, suy ra từ cơ chế (chưa đo riêng từng hướng):",
            "- **Thu nhỏ bên băm**: lọc sớm bằng `WHERE`, chỉ chọn cột cần, để bảng băm vừa bộ nhớ.",
            "- **Tăng `work_mem` có chọn lọc**: `SET LOCAL work_mem` cho đúng câu hay giao dịch đó. Đừng nâng toàn server, vì mỗi node của mỗi truy vấn có thể dùng chừng ấy.",
            "- **Đổi cách nối**: thêm index hoặc viết lại để planner chọn Nested Loop hay Merge Join khi bên băm quá lớn.",
          ],
          predict: {
            question: "Hash Join hai bảng 30.000 dòng, đang `Batches: 1`. Hạ `work_mem` xuống `64kB` thì `EXPLAIN ANALYZE` đổi gì?",
            options: [
              "Planner đổi sang Nested Loop",
              "Batches tăng lên và xuất hiện đọc ghi đĩa tạm (`temp read/written`)",
              "Kết quả bị cắt bớt dòng",
              "Không đổi gì, vì work_mem không ảnh hưởng Hash Join",
            ],
            answer: 1,
            explain: "Đã chạy: Batches 8, Memory Usage 137kB, temp read=158 written=158. Kết quả vẫn đúng, chỉ tốn thêm đĩa.",
          },
          sql: [
            {
              prompt: "Tạo bản sao `scratch_entry2`, hạ `work_mem` xuống `64kB` rồi chạy `EXPLAIN ANALYZE` nối theo `entry_id`. Tìm dòng `Batches:` dưới node `Hash`: lớn hơn 1.",
              starter: `${SETUP}\n\nCREATE TABLE scratch_entry2 AS SELECT * FROM scratch_entry;\nANALYZE scratch_entry2;\n\nSET work_mem = '____';\n\nEXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF, BUFFERS OFF)\nSELECT count(*) FROM scratch_entry e JOIN scratch_entry2 f ON f.entry_id = e.entry_id;`,
              solution: `${SETUP}\n\nCREATE TABLE scratch_entry2 AS SELECT * FROM scratch_entry;\nANALYZE scratch_entry2;\n\nSET work_mem = '64kB';\n\nEXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF, BUFFERS OFF)\nSELECT count(*) FROM scratch_entry e JOIN scratch_entry2 f ON f.entry_id = e.entry_id`,
              ordered: true,
              hint: "Giá trị tối thiểu là 64kB.",
            },
            {
              prompt: "Cùng câu nhưng giữ `work_mem` mặc định `4MB`: bảng băm 949kB vừa bộ nhớ, `Batches: 1`.",
              starter: `${SETUP}\n\nCREATE TABLE scratch_entry2 AS SELECT * FROM scratch_entry;\nANALYZE scratch_entry2;\n\nSET work_mem = '____';\n\nEXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF, BUFFERS OFF)\nSELECT count(*) FROM scratch_entry e JOIN scratch_entry2 f ON f.entry_id = e.entry_id;`,
              solution: `${SETUP}\n\nCREATE TABLE scratch_entry2 AS SELECT * FROM scratch_entry;\nANALYZE scratch_entry2;\n\nSET work_mem = '4MB';\n\nEXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF, BUFFERS OFF)\nSELECT count(*) FROM scratch_entry e JOIN scratch_entry2 f ON f.entry_id = e.entry_id`,
              ordered: true,
              hint: "Giá trị mặc định là 4MB.",
            },
          ],
          takeaway: {
            lines: [
              "Bảng băm không vừa `work_mem` → chia batch, ghi tạm xuống đĩa rồi đọc lại → chậm hơn. Dấu hiệu: `Batches > 1` và `temp read/written`.",
              "Chữa bằng cách thu nhỏ bên băm trước, tăng `work_mem` cục bộ sau.",
            ],
          },
          quiz: {
            question: "`EXPLAIN ANALYZE` cho Hash Join ghi `Batches: 16`. Điều đó nói gì?",
            options: [
              "Truy vấn chạy 16 lần",
              "Bảng băm không vừa work_mem, nên bị chia 16 phần, phần ngoài bộ nhớ đi qua đĩa tạm",
              "Có 16 luồng song song",
              "Index có 16 tầng",
            ],
            answer: 1,
            explain: "Batches lớn hơn 1 là hybrid hash join: chỉ batch đầu ở trong bộ nhớ, các batch còn lại ghi xuống đĩa rồi xử lý lần lượt.",
          },
        },
        {
          id: "join-order",
          title: "Cách nối 5/5: thứ tự nối và join_collapse_limit",
          intro: [
            "Nối ba bảng trở lên thì thứ tự nối quan trọng: nối hai bảng nhỏ trước cho kết quả trung gian nhỏ. Số thứ tự có thể có tăng rất nhanh theo số bảng, nên planner không thử hết.",
            "Bạn viết `A JOIN B JOIN C`, nhưng với `JOIN` trong, planner được tự đổi thứ tự. Hai tham số giới hạn việc đó:",
            "- **`join_collapse_limit`**: planner chỉ tự đổi thứ tự trong phạm vi chừng này mục `FROM` hay `JOIN`; phần quá giới hạn giữ nguyên thứ tự bạn viết.",
            "- **`geqo_threshold`**: từ chừng này mục trở lên, planner chuyển sang tìm kiếm ngẫu nhiên kiểu di truyền (GEQO): nhanh hơn nhưng không bảo đảm kế hoạch tốt nhất.",
            "Đã chạy `show` trên PGlite 18: `join_collapse_limit` là 8 và `geqo_threshold` là 12.",
            "`SET join_collapse_limit = 1` bắt planner giữ nguyên thứ tự `JOIN` bạn viết, hữu ích khi bạn biết một thứ tự tốt hơn thứ tự planner chọn. Đã chạy với ba bảng `scratch_entry`, `scratch_entry2` và `scratch_acct`: kế hoạch **không đổi** so với mặc định. Với ví dụ nhỏ này, hai kế hoạch giống hệt nhau, nên đừng coi đây là nút tăng tốc: nó chỉ có tác dụng khi planner muốn chọn thứ tự khác thứ tự bạn viết.",
            "Theo tài liệu PostgreSQL, `LEFT`, `RIGHT` và `FULL JOIN` hạn chế việc đổi thứ tự nhiều hơn `INNER JOIN` (chưa chạy kiểm chứng ở đây). Câu nối mười mấy bảng bỗng chậm thì xem số mục `FROM` có vượt hai ngưỡng này không, rồi mới nghĩ tới ép thứ tự.",
          ],
          sql: [
            {
              prompt: "Xem giá trị mặc định của `join_collapse_limit`.",
              starter: "SHOW ____;",
              solution: "SHOW join_collapse_limit",
              ordered: true,
              hint: "Tên tham số là join_collapse_limit.",
            },
            {
              prompt: "Xem ngưỡng `geqo_threshold`, từ đó planner chuyển sang GEQO.",
              starter: "SHOW ____;",
              solution: "SHOW geqo_threshold",
              ordered: true,
              hint: "Tên tham số là geqo_threshold.",
            },
          ],
          takeaway: {
            lines: [
              "Planner tự đổi thứ tự nối trong giới hạn `join_collapse_limit` (8), và dùng GEQO từ `geqo_threshold` (12).",
              "`join_collapse_limit = 1` giữ nguyên thứ tự bạn viết; chỉ đáng dùng khi bạn có bằng chứng thứ tự của mình tốt hơn.",
            ],
          },
          quiz: {
            question: "Khi nào `SET join_collapse_limit = 1` thay đổi kế hoạch?",
            options: [
              "Luôn luôn, vì nó tăng tốc mọi phép nối",
              "Chỉ khi thứ tự planner tự chọn khác thứ tự bạn viết trong câu `JOIN`",
              "Chỉ với `LEFT JOIN`",
              "Chỉ khi bảng có hơn 1 triệu dòng",
            ],
            answer: 1,
            explain: "Nó chỉ cấm planner đổi thứ tự. Nếu planner không định đổi thứ tự thì kế hoạch giữ nguyên, như ở ví dụ ba bảng đã chạy.",
          },
        },
      ],
    },
    {
      id: "index-not-used",
      trap: {
        title: "Bọc cột trong hàm là làm index vô dụng",
        text: "Với index trên `account_id`, `WHERE account_id = 'AC00000123'` dùng Bitmap Index Scan, còn `WHERE upper(account_id) = 'AC00000123'` quay về `Seq Scan` (cost 770.00). Viết lại để cột đứng một mình, hoặc tạo index trên biểu thức `upper(account_id)`.",
      },
      title: "Phần 5: Khi index có mà không được dùng",
      scene: "index-not-used",
      board: {
        title: "Có index mà vẫn quét cả bảng",
        highlight: "quét cả bảng",
        chips: ["Hai tình huống sửa câu", "Hai tình huống tin planner"],
        cards: [
          {
            title: "Bọc cột trong hàm",
            diagram: {
              kind: "flow",
              steps: ["Index trên account_id", "Điều kiện trên account_id"],
              ok: ["account_id = 'AC00000123'", "Bitmap Index Scan"],
              bad: ["upper(account_id) = ...", "Seq Scan (770.00)"],
            },
            notes: ["Database không biết giá trị đã qua hàm nằm ở đâu trong cây.", "Sửa: để cột đứng một mình, hoặc tạo index trên biểu thức."],
            code: `CREATE INDEX idx_scratch_upper
        ON scratch_entry (upper(account_id));`,
            takeaway: "Cột đứng một mình thì index mới dùng được",
          },
          {
            title: "Chọn lọc kém",
            diagram: {
              kind: "flow",
              steps: ["Index trên status", "29.700 POSTED, 300 REVERSED"],
              ok: ["status = 'REVERSED'", "Index Scan (0.29..48.26)"],
              bad: ["status = 'POSTED'", "Seq Scan (695.00)"],
            },
            notes: ["Lấy gần hết bảng thì đọc thẳng cả bảng rẻ hơn. Đừng ép planner."],
            takeaway: "Có index chưa chắc được dùng",
          },
        ],
        conclusion: "**Kết luận:** sửa câu khi bọc hàm hay LIKE đầu chuỗi, còn lại hãy tin planner.",
      },
      intro: [
        "Phần 3 và 4 cho thấy index giúp tìm nhanh. Nhưng index không phải phép màu. Có bốn tình huống kinh điển khiến PostgreSQL bỏ qua index:",
        "- **Bọc cột trong hàm hoặc phép tính**: điều kiện `upper(account_id) = 'AC00000123'` hay `entry_id + 1 = 12346` không dùng được index (xem khung bẫy), vì database không biết giá trị đã qua hàm nằm ở đâu trong cây. Cách sửa: viết lại điều kiện để cột đứng một mình (`entry_id = 12345`), hoặc tạo **index trên biểu thức** `CREATE INDEX ... ON scratch_entry (upper(account_id))`.",
        "- **`LIKE` có ký tự đại diện đứng đầu**: `account_id LIKE 'AC0000012%'` (biết phần đầu) dùng được index, vì các giá trị bắt đầu bằng `AC0000012` nằm liền nhau trong cây. Còn `account_id LIKE '%123'` (chỉ biết phần cuối) không biết bắt đầu tìm từ đâu nên phải quét cả bảng.",
        "- **Chọn lọc kém (low selectivity)**: cột `status` của bảng thử chỉ có hai giá trị, `POSTED` chiếm 29.700 dòng và `REVERSED` 300 dòng. Có index trên `status`: tìm `'REVERSED'` dùng `Index Scan` (chi phí ước lượng 0.29..48.26), còn tìm `'POSTED'` vẫn `Seq Scan` (695.00), vì lấy gần hết bảng thì đọc thẳng cả bảng rẻ hơn.",
        "- **Bảng quá nhỏ**: bảng `account` chỉ có 85 dòng, nằm gọn trong vài trang đĩa, đọc cả bảng còn rẻ hơn tra index.",
        "Hai tình huống đầu là lỗi viết câu, nên sửa câu. Hai tình huống sau thì cái đúng là tin vào planner, đừng ép nó.",
        "Lưu ý về `LIKE`: tuỳ cấu hình ngôn ngữ (collation) của database, `LIKE 'abc%'` có thể cần index khai báo `text_pattern_ops`. Môi trường PGlite của bài này chạy được không cần khai báo.",
      ],
      sql: [
        {
          prompt: "Bảng thử đã có index `idx_scratch_account_id` trên `account_id`. Thử tìm với điều kiện bọc hàm `upper(account_id) = 'AC00000123'` và xem kế hoạch: vẫn `Seq Scan`, vì index không dùng được.",
          starter: `${SETUP}\n\nCREATE INDEX idx_scratch_account_id ON scratch_entry (account_id);\n\nEXPLAIN SELECT * FROM scratch_entry\nWHERE ____(account_id) = 'AC00000123';`,
          solution: `${SETUP}\n\nCREATE INDEX idx_scratch_account_id ON scratch_entry (account_id);\n\nEXPLAIN SELECT * FROM scratch_entry WHERE upper(account_id) = 'AC00000123'`,
          ordered: true,
          hint: "Hàm đổi chữ thường thành chữ hoa đã học ở bài biến đổi dữ liệu.",
        },
        {
          prompt: "Cùng index `idx_scratch_account_id`. Xem kế hoạch của `account_id LIKE '%123'` (chỉ biết phần cuối): vẫn `Seq Scan`. Sau đó đổi thành `LIKE 'AC0000012%'` để thấy index được dùng. Bài chấm câu `LIKE` biết phần đầu.",
          starter: `${SETUP}\n\nCREATE INDEX idx_scratch_account_id ON scratch_entry (account_id);\n\nEXPLAIN SELECT * FROM scratch_entry\nWHERE account_id LIKE '%123';`,
          solution: `${SETUP}\n\nCREATE INDEX idx_scratch_account_id ON scratch_entry (account_id);\n\nEXPLAIN SELECT * FROM scratch_entry WHERE account_id LIKE 'AC0000012%'`,
          ordered: true,
          hint: "Đặt ký tự % ở cuối chuỗi thay vì ở đầu: 'AC0000012%'.",
        },
        {
          prompt: "Tạo index `idx_scratch_status` trên `status`, rồi xem kế hoạch tìm `status = 'POSTED'` (99% bảng). Dù có index, kế hoạch vẫn là `Seq Scan`.",
          starter: `${SETUP}\n\nCREATE INDEX idx_scratch_status ON scratch_entry (status);\n\nEXPLAIN SELECT * FROM scratch_entry WHERE status = '____';`,
          solution: `${SETUP}\n\nCREATE INDEX idx_scratch_status ON scratch_entry (status);\n\nEXPLAIN SELECT * FROM scratch_entry WHERE status = 'POSTED'`,
          ordered: true,
          hint: "Giá trị chiếm 29.700 trên 30.000 dòng.",
        },
        {
          prompt: "Bảng thật `account` chỉ có 85 dòng. Tạo index `idx_account_customer_id` trên `customer_id`, rồi xem kế hoạch `EXPLAIN (COSTS OFF)` (bỏ phần chi phí cho gọn) tìm `customer_id = 100002`. Index có mà vẫn `Seq Scan`.",
          starter: "CREATE INDEX idx_account_customer_id ON account (customer_id);\n\nEXPLAIN (COSTS OFF) SELECT * FROM account WHERE customer_id = 100002;",
          solution: "CREATE INDEX idx_account_customer_id ON account (customer_id); EXPLAIN (COSTS OFF) SELECT * FROM account WHERE customer_id = 100002",
          verify: "SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'account' AND indexname = 'idx_account_customer_id'",
          hint: "Chạy nguyên câu gốc: bài chấm cả việc index đã được tạo lẫn kế hoạch EXPLAIN mà lệnh của bạn trả về.",
        },
      ],
      quiz: {
        question: "Bảng có index trên cột `account_id`. Câu nào dưới đây chắc chắn phải quét cả bảng thay vì tra index?",
        options: [
          "WHERE account_id = 'AC00000123'",
          "WHERE account_id LIKE 'AC0000012%'",
          "WHERE account_id IN ('AC00000123', 'AC00000124')",
          "WHERE lower(account_id) = 'ac00000123'",
        ],
        answer: 3,
        explain: "Bọc cột trong `lower()` làm index trên giá trị gốc vô dụng (trừ khi tạo index trên chính biểu thức đó). Ba câu còn lại để cột đứng một mình hoặc chỉ dùng `LIKE` với phần đầu cố định, nên index tìm được.",
      },
      parts: [
        {
          id: "func-index-safety",
          title: "Index trên biểu thức: hàm nào được đặt vào index",
          intro: [
            "Khung bẫy ở trên đề nghị tạo index trên `upper(account_id)`. Nhưng không phải hàm nào cũng đặt được vào index, và cách làm đó còn có lựa chọn khác khi bài toán là chữ hoa chữ thường.",
            "Index lưu sẵn **kết quả** của biểu thức. Vì vậy hàm bên trong phải cho cùng kết quả mãi mãi với cùng đầu vào. PostgreSQL phân hàm làm ba mức:",
            "- **IMMUTABLE**: luôn cùng kết quả, ví dụ `lower()`, `upper()`. Chỉ loại này đặt được vào index.",
            "- **STABLE**: cùng kết quả trong một câu lệnh nhưng có thể đổi giữa các lệnh, ví dụ `now()` và các hàm phụ thuộc time zone.",
            "- **VOLATILE**: có thể đổi mỗi lần gọi, ví dụ `random()`.",
            "Đã chạy trên PGlite (PostgreSQL 18) với bảng thử: `create index ... on scratch_entry (age(booking_date))` và `((now() - booking_date))` đều bị từ chối với lỗi `functions in index expression must be marked IMMUTABLE`. Ngược lại `lower(account_id)` tạo được: lúc đó `where lower(account_id) = 'ac00000123'` cho `Bitmap Index Scan` trên index mới, còn `where upper(account_id) = 'AC00000123'` vẫn `Seq Scan` (cost 770.00). Câu truy vấn phải dùng **đúng biểu thức** của index.",
            "Rủi ro lớn hơn là tự gắn nhãn IMMUTABLE cho một hàm không thật sự bất biến, ví dụ hàm đọc `current_date`. Index lưu kết quả của ngày hôm nay, ngày mai hàm cho kết quả khác mà index không đổi, nên truy vấn có thể trả sai (suy ra từ cách index lưu sẵn kết quả, chưa chạy thử). Đừng gắn nhãn IMMUTABLE chỉ để qua lỗi.",
            "Bài toán không phân biệt hoa thường: cách thường dùng nhất là index `lower(email)` và truy vấn viết `lower(email) = lower($1)`, đúng như `lower(account_id)` ở trên. Hai lựa chọn khác chỉ nêu theo tài liệu PostgreSQL, **chưa chạy ở đây** vì PGlite của bài không có extension: kiểu `CITEXT` (cột tự so sánh không phân biệt hoa thường) và index trigram `pg_trgm` cho `ILIKE '%...%'`.",
            "Với ORM, hãy bật log SQL để biết câu thật: Spring Data JPA với `IgnoreCase` thường sinh `upper(...)`, nên index phải khớp đúng hàm đó.",
          ],
          takeaway: {
            lines: [
              "Index trên biểu thức chỉ nhận hàm IMMUTABLE, và truy vấn phải viết đúng biểu thức đã đánh index.",
              "Không phân biệt hoa thường: index `lower(col)` và truy vấn viết đúng `lower(col)`.",
            ],
          },
          quiz: {
            question: "Hàm nào đặt được trong index trên biểu thức?",
            options: [
              "`now()`",
              "`lower(email)`",
              "`random()`",
              "`age(booking_date)`",
            ],
            answer: 1,
            explain: "`lower()` là IMMUTABLE. `now()` và `age()` phụ thuộc thời điểm chạy, `random()` đổi mỗi lần gọi, nên đều bị từ chối.",
          },
        },
        {
          id: "sargable-rewrite",
          title: "Viết lại để cột đứng một mình (SARGable)",
          intro: [
            "Index trên biểu thức cứu được nhiều ca, nhưng thêm chi phí ghi và chỉ khớp đúng một biểu thức. Nhiều khi chỉ cần viết lại điều kiện.",
            "Một điều kiện là **SARGable** (Search ARGument ABLE) khi database dùng được index để tìm: cột đứng **một mình** ở một vế, vế kia là hằng số hay tham số. Quy tắc chung: biến đổi phía hằng số, đừng biến đổi phía cột. Các cách viết lại hay gặp:",
            "- **`EXTRACT(YEAR FROM booking_date) = 2024`** viết thành `booking_date >= DATE '2024-01-01' AND booking_date < DATE '2025-01-01'`.",
            "- **`posted_at::date = DATE '2024-03-15'`** viết thành `posted_at >= TIMESTAMP '2024-03-15' AND posted_at < TIMESTAMP '2024-03-16'`.",
            "- **`COALESCE(fee, 0) > 100`** viết thành `fee > 100`. Dòng `fee` NULL so sánh `>` cho kết quả không đúng nên cũng bị loại, kết quả giống hệt. Với `= 0` thì khác (NULL được tính là 0): phải viết `(fee = 0 OR fee IS NULL)`.",
            "- **`entry_id + 1 = 12346`** viết thành `entry_id = 12345`. Chỉ chuyển được khi vế kia là hằng số; với `a + 1 = b` (cả hai là cột) thì không chuyển được.",
            "Đã chạy trên PGlite với bảng thử (index trên `booking_date` và `entry_id`): `where entry_id + 1 = 12346` là `Seq Scan` cost 770.00, còn `where entry_id = 12345` là `Index Scan` cost 0.29..8.30. Bảng thử chỉ có năm 2024, nên `EXTRACT(MONTH FROM booking_date) = 3` là `Seq Scan` (cost 770.00) còn khoảng `>= '2024-03-01' AND < '2024-04-01'` là `Bitmap Heap Scan` trên index. Với bảng nhiều năm, `EXTRACT(MONTH ...)` không viết được thành một khoảng liền; khi đó cần index trên biểu thức.",
          ],
          sql: [
            {
              prompt: "Bảng thử đã có index `idx_scratch_booking_date` trên `booking_date`. Bảng chỉ có năm 2024, nên tháng 3 là một khoảng liền. Viết lại điều kiện `EXTRACT(MONTH FROM booking_date) = 3` thành khoảng nửa mở để kế hoạch dùng index: ngày kết thúc là đầu tháng 4.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_booking_date ON scratch_entry (booking_date);\n\nEXPLAIN SELECT * FROM scratch_entry\nWHERE booking_date >= DATE '2024-03-01'\n  AND booking_date <  DATE '____';`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_booking_date ON scratch_entry (booking_date);\n\nEXPLAIN SELECT * FROM scratch_entry WHERE booking_date >= DATE '2024-03-01' AND booking_date < DATE '2024-04-01'`,
              ordered: true,
              hint: "Dùng < đầu tháng sau để không sót ngày 31/03.",
            },
            {
              prompt: "Bảng thử có index `idx_scratch_entry_id` trên `entry_id`. Viết lại `entry_id + 1 = 12346` bằng cách chuyển phép tính sang vế hằng số, để cột đứng một mình.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_entry_id ON scratch_entry (entry_id);\n\nEXPLAIN SELECT * FROM scratch_entry WHERE entry_id = ____;`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_entry_id ON scratch_entry (entry_id);\n\nEXPLAIN SELECT * FROM scratch_entry WHERE entry_id = 12345`,
              ordered: true,
              hint: "12346 - 1.",
            },
            {
              prompt: "Điều kiện `lower(account_id) = 'ac00000123'` không viết lại được. Tạo index trên biểu thức `lower(account_id)` tên `idx_scratch_lower`. Bài chấm kế hoạch của câu truy vấn đó: phải dùng index mới.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_lower ON scratch_entry (____(account_id));`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_lower ON scratch_entry (lower(account_id))`,
              verify: "EXPLAIN SELECT * FROM scratch_entry WHERE lower(account_id) = 'ac00000123'",
              hint: "Index phải dùng đúng hàm xuất hiện trong WHERE.",
            },
          ],
          predict: {
            question: "Cột `booking_date` có index. Điều kiện `EXTRACT(YEAR FROM booking_date) = 2024` làm database xét bao nhiêu key của index?",
            options: [
              "Chỉ các key của năm 2024, vì index sắp theo ngày",
              "Mọi key: index sắp theo ngày, không sắp theo kết quả EXTRACT, nên phải tính EXTRACT cho từng key mới biết khớp hay không",
              "Đúng một key",
              "Không key nào, kết quả đã nằm sẵn trong index",
            ],
            answer: 1,
            explain: "Index không biết năm 2024 nằm đoạn nào vì nó không sắp theo kết quả của hàm. Trên thực tế planner quay về Seq Scan và tính hàm cho từng dòng. Viết thành khoảng ngày thì đoạn đó xác định được.",
          },
          widget: "sargable-rewrite",
          widgetTitle: "Giữ cột đứng một mình",
          after: [
            "Chọn từng điều kiện và so ba cách xử lý. Khi cột đứng một mình, các key khớp là **một đoạn liền** và database đi xuống cây một lần tới đầu đoạn. Khi cột bị bọc hàm, mọi key đều phải tính hàm. Với `LOWER(email)`, hai email chỉ khác hoa thường nằm rời nhau trong index gốc, nhưng nằm cạnh nhau trong index trên biểu thức.",
          ],
          takeaway: {
            lines: [
              "Biến đổi phía hằng số, đừng biến đổi phía cột.",
              "Không viết lại được (như `LOWER(email)`): đánh index trên đúng biểu thức, hoặc đổi kiểu cột.",
            ],
          },
          quiz: {
            question: "Cách viết lại nào giữ đúng kết quả của `WHERE COALESCE(fee, 0) > 100` mà vẫn dùng được index trên `fee`?",
            options: [
              "`WHERE fee > 100`",
              "`WHERE fee IS NOT NULL`",
              "`WHERE fee + 0 > 100`",
              "`WHERE fee = 100`",
            ],
            answer: 0,
            explain: "Dòng NULL so với `> 100` cho kết quả không đúng nên bị loại, giống như COALESCE đưa nó về 0. Hai câu còn lại hoặc đổi nghĩa hoặc vẫn bọc cột trong phép tính.",
          },
        },
        {
          id: "plan-cache",
          title: "Prepared statement và plan cache: custom plan, generic plan",
          intro: [
            "Từ đầu bài, mỗi lần ta chạy `EXPLAIN` planner lập plan theo giá trị cụ thể. Ứng dụng Spring thì khác: nó gửi câu có tham số (`where status = ?`), và database có thể **lập plan một lần rồi dùng lại**. Với driver pgjdbc, sau `prepareThreshold` lần (mặc định 5) câu lệnh thành prepared statement phía server, nên hiệu ứng dưới đây gặp cả khi bạn dùng JPA hay JdbcTemplate.",
            "Vấn đề: cột `status` của bảng thử 99% là `POSTED`, 1% là `REVERSED`. Plan tốt cho `'REVERSED'` (đi index) lại tệ cho `'POSTED'` (đọc gần hết bảng). Một plan dùng chung cho cả hai là canh bạc.",
            "Thử thủ công bằng `PREPARE` và `EXECUTE`: `PREPARE q(text) AS SELECT sum(amount) FROM scratch_entry WHERE status = $1;` rồi `EXECUTE q('POSTED');`. PostgreSQL có hai loại plan:",
            "- **Custom plan**: lập lại ở mỗi lần `EXECUTE`, biết giá trị thật nên ước lượng đúng. Tốn thời gian lập plan.",
            "- **Generic plan**: lập một lần với `$1` chưa biết giá trị, nên ước lượng theo thống kê chung (ở bảng thử: 30.000 dòng chia cho 2 giá trị, mỗi giá trị ước 15.000 dòng), rồi dùng lại.",
            "Luật của PostgreSQL (theo tài liệu `PREPARE`): năm lần đầu luôn dùng custom plan và tính cost trung bình. Từ lần thứ 6, nó lập thêm generic plan và so cost: nếu generic không đắt hơn đáng kể so với trung bình custom thì chuyển sang generic và dùng mãi.",
            "Đã chạy trên PGlite (PostgreSQL 18) với bảng thử và index trên `status`. Custom plan: `'REVERSED'` là `Index Scan` (tổng cost 49.01), `'POSTED'` là `Seq Scan` (769.25). Generic plan: `Index Scan` với `Index Cond: (status = $1)` ước 15.000 dòng, cost 562.87. Chạy `EXECUTE q('POSTED')` năm lần rồi lần thứ sáu: `select name, generic_plans, custom_plans from pg_prepared_statements` cho `q | 1 | 5`, tức lần thứ sáu đã chuyển sang generic vì 562.87 thấp hơn trung bình custom 769.25. Sau đó `EXPLAIN EXECUTE q('POSTED')` cũng ra `Index Scan` ước 15.000 dòng: plan sai cho giá trị chiếm 29.700 dòng, và nhìn cost thì nó còn \"rẻ hơn\" Seq Scan, vì ước lượng sai. Lưu ý: `EXPLAIN EXECUTE` cũng được tính vào bộ đếm. Bài này chưa đo thời gian chạy của hai plan, chỉ so cost và số dòng ước lượng.",
            "Ngược lại, khi trộn: một `EXPLAIN EXECUTE` cho `'POSTED'`, một cho `'REVERSED'`, rồi năm lần `EXECUTE q('REVERSED')` cho `generic_plans = 0, custom_plans = 7`, và hai lần `EXPLAIN EXECUTE` nữa vẫn custom (9). Trung bình custom khi đó chỉ khoảng 152, thấp hơn 562.87 nên không chuyển.",
            "Muốn quyết định bằng tay, dùng tham số `plan_cache_mode`: `auto` (mặc định), `force_custom_plan`, `force_generic_plan`. Đã chạy: `force_custom_plan` thì `EXPLAIN EXECUTE q('POSTED')` luôn ra `Seq Scan` 769.25. Cái giá là lập plan lại ở mọi lần chạy, tốn CPU; mức tốn này chưa đo ở đây.",
            "Các engine khác có cùng vấn đề với tên và cơ chế riêng (Oracle: bind peeking, SQL Server: parameter sniffing); bài này chỉ chạy PostgreSQL. Thử các lần chạy dưới đây.",
          ],
          sql: [
            {
              prompt: "Bảng thử đã có index trên `status` và câu `PREPARE q`. Năm lần `EXECUTE q('POSTED')` đã có sẵn. Thêm lần thứ sáu, rồi đọc `generic_plans` và `custom_plans` trong `pg_prepared_statements`: lần thứ sáu đã chuyển sang generic plan.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_status ON scratch_entry (status);\n\nDEALLOCATE ALL;\nPREPARE q(text) AS SELECT sum(amount) FROM scratch_entry WHERE status = $1;\n\nEXECUTE q('POSTED');\nEXECUTE q('POSTED');\nEXECUTE q('POSTED');\nEXECUTE q('POSTED');\nEXECUTE q('POSTED');\n-- thêm lần thứ sáu ở đây\n\nSELECT name, generic_plans, custom_plans FROM ____;`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_status ON scratch_entry (status);\n\nDEALLOCATE ALL;\nPREPARE q(text) AS SELECT sum(amount) FROM scratch_entry WHERE status = $1;\n\nEXECUTE q('POSTED');\nEXECUTE q('POSTED');\nEXECUTE q('POSTED');\nEXECUTE q('POSTED');\nEXECUTE q('POSTED');\nEXECUTE q('POSTED');\n\nSELECT name, generic_plans, custom_plans FROM pg_prepared_statements`,
              ordered: true,
              hint: "View hệ thống có tên pg_prepared_statements.",
            },
          ],
          predict: {
            question: "Bảng 99% POSTED, có index trên `status`. Chạy `EXECUTE q('POSTED')` sáu lần liên tiếp. Chuyện gì xảy ra ở lần thứ sáu?",
            options: [
              "Vẫn custom plan Seq Scan, vì giá trị không đổi",
              "Chuyển sang generic plan (Index Scan ước 15.000 dòng), vì cost generic 562.87 thấp hơn trung bình custom 769.25, dù ước lượng sai cho POSTED",
              "PostgreSQL báo lỗi vì tham số không còn khớp",
              "Plan bị xoá khỏi cache và lập lại từ đầu",
            ],
            answer: 1,
            explain: "Năm lần đầu là custom (769.25 mỗi lần). Từ lần sáu, generic (562.87) không đắt hơn trung bình custom nên được chọn. Nó rẻ trên giấy chỉ vì ước lượng 15.000 dòng thay vì 29.700.",
          },
          widget: "plan-cache",
          widgetTitle: "Tám lần EXECUTE của một prepared statement",
          after: [
            "Thử hai thứ. Một: chạy `POSTED` sáu lần ở chế độ `auto`: lần thứ sáu chuyển sang generic và mọi lần sau dùng chung một plan. Hai: chạy toàn `REVERSED`: cost custom (49.01) thấp hơn nhiều so với generic (562.87), nên không bao giờ chuyển. Rồi đổi sang `force_custom_plan`: không chuyển nữa, đổi lại là số lần lập plan bằng số lần EXECUTE.",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Dữ liệu lệch + tham số → generic plan ước lượng theo thống kê chung → có thể chọn plan sai cho giá trị phổ biến.",
              "Chữa: ép `force_custom_plan`, hoặc kiểm tra bằng `pg_prepared_statements` xem câu đã chuyển sang generic chưa.",
            ],
          },
          quiz: {
            question: "Bảng 99% POSTED. Sau khi một câu `EXECUTE q('POSTED')` chuyển sang generic plan, vì sao plan đó có thể chậm?",
            options: [
              "Vì generic plan ước lượng theo thống kê chung (15.000 dòng) chứ không theo giá trị thật (29.700 dòng), nên chọn Index Scan cho một giá trị phổ biến",
              "Vì generic plan không bao giờ dùng index",
              "Vì PostgreSQL quên plan sau năm lần",
              "Vì `POSTED` bị coi là NULL",
            ],
            answer: 0,
            explain: "Generic plan lập khi chưa biết giá trị `$1`, nên chỉ dùng thống kê chung. Cost của nó trông rẻ vì ước lượng thiếu dòng, không vì thật sự nhanh hơn.",
          },
        },
        {
          id: "plan-cache-like",
          title: "LIKE với tham số: vì sao generic plan mất index",
          intro: [
            "Ở trên, generic plan sai vì ước lượng số dòng. Còn một cách nữa nó làm hỏng index: `LIKE` với tham số. (`LIKE 'AC00%'` là tìm các chuỗi bắt đầu bằng `AC00`.)",
            "Với `account_id LIKE $1`, plan custom thấy được `'AC0000012%'` nên đổi thành khoảng `account_id >= 'AC0000012' AND account_id < 'AC0000013'` và dùng index (đã chạy: `Bitmap Index Scan`, cost tổng 192.44). Generic plan chưa biết `$1`, không dựng được khoảng nên phải `Seq Scan` với `Filter: (account_id ~~ $1)` (695.38). Cách chữa: tự tính khoảng ở ứng dụng và viết `account_id >= $1 AND account_id < $2` (đã chạy ở chế độ generic: `Bitmap Index Scan`, cost tổng 270.46), hoặc dùng `force_custom_plan`.",
          ],
          sql: [
            {
              prompt: "Có index trên `account_id` và `PREPARE p(text)` với `account_id LIKE $1`. Ép generic plan bằng `plan_cache_mode` rồi xem kế hoạch của `EXECUTE p('AC0000012%')`: không dựng được khoảng nên vẫn `Seq Scan`.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_account_id ON scratch_entry (account_id);\n\nDEALLOCATE ALL;\nPREPARE p(text) AS SELECT count(*) FROM scratch_entry WHERE account_id LIKE $1;\n\nSET plan_cache_mode = ____;\nEXPLAIN EXECUTE p('AC0000012%');\nRESET plan_cache_mode;`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_account_id ON scratch_entry (account_id);\n\nDEALLOCATE ALL;\nPREPARE p(text) AS SELECT count(*) FROM scratch_entry WHERE account_id LIKE $1;\n\nSET plan_cache_mode = force_generic_plan;\nEXPLAIN EXECUTE p('AC0000012%');\nRESET plan_cache_mode;`,
              ordered: true,
              hint: "Giá trị là force_generic_plan.",
            },
            {
              prompt: "Cùng bảng và index. Viết lại truy vấn thành khoảng với hai tham số: điền điều kiện cận trên `account_id < $2` vào chỗ trống (cận dưới `account_id >= $1` đã có), rồi xem kế hoạch ở chế độ generic: lần này index dùng được dù chưa biết giá trị.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_account_id ON scratch_entry (account_id);\n\nDEALLOCATE ALL;\nPREPARE r(text, text) AS SELECT count(*) FROM scratch_entry WHERE account_id >= $1 AND ____;\n\nSET plan_cache_mode = force_generic_plan;\nEXPLAIN EXECUTE r('AC0000012', 'AC0000013');\nRESET plan_cache_mode;`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_account_id ON scratch_entry (account_id);\n\nDEALLOCATE ALL;\nPREPARE r(text, text) AS SELECT count(*) FROM scratch_entry WHERE account_id >= $1 AND account_id < $2;\n\nSET plan_cache_mode = force_generic_plan;\nEXPLAIN EXECUTE r('AC0000012', 'AC0000013');\nRESET plan_cache_mode;`,
              ordered: true,
              hint: "Chỗ trống là điều kiện cận trên: so account_id với tham số thứ hai bằng `<`.",
            },
          ],
          takeaway: {
            lines: [
              "`LIKE $1` ở generic plan không dựng được khoảng nên mất index; custom plan thấy chuỗi thật nên dựng được.",
              "Chữa: tự tính khoảng ở ứng dụng (`>= $1 AND < $2`) hoặc ép `force_custom_plan`.",
            ],
          },
          quiz: {
            question: "Vì sao `LIKE $1` có thể là `Seq Scan` trong generic plan nhưng `Index Scan` trong custom plan?",
            options: [
              "Vì generic plan không bao giờ dùng index",
              "Vì chưa biết `$1`, generic plan không dựng được khoảng `>= ... AND < ...` để tìm trong index",
              "Vì custom plan bỏ qua điều kiện LIKE",
              "Vì `$1` luôn là NULL",
            ],
            answer: 1,
            explain: "Custom plan thấy chuỗi thật nên đổi `LIKE 'AC0000012%'` thành khoảng. Generic plan lập khi chưa biết giá trị nên không đổi được. Viết sẵn khoảng với hai tham số thì generic plan dùng được index.",
          },
        },
        {
          id: "partial-index",
          title: "Partial index: chỉ đánh index phần dòng cần tìm",
          intro: [
            "Bảng thử có 30.000 bút toán, chỉ 1% là `REVERSED`. Giả sử ta chỉ hay tìm các bút toán đã đảo của một tài khoản. Index đầy đủ trên `account_id` lưu cả 29.700 dòng `POSTED` mà ta không bao giờ tìm theo cách đó.",
            "**Partial index** thêm `WHERE` vào `CREATE INDEX`: chỉ dòng thỏa điều kiện mới vào index, ví dụ `CREATE INDEX ... ON scratch_entry (account_id) WHERE status = 'REVERSED'`. Đã chạy `pg_relation_size`: index đầy đủ trên `account_id` là 320 kB, index partial chỉ 16 kB.",
            "**Luật khớp**: planner chỉ dùng partial index khi chứng minh được điều kiện của câu truy vấn kéo theo điều kiện của index. Đã chạy: `status = 'REVERSED' AND account_id = 'AC00000100'` dùng `Index Scan` trên index partial. Câu `status = 'POSTED'` hay câu không có điều kiện `status` không chứng minh được nên không dùng nó.",
            "**Hằng số khác tham số**: với `status = $1`, generic plan chưa biết `$1` nên không chứng minh được điều gì. Đã chạy khi chỉ có index partial: `force_generic_plan` ra `Seq Scan`, còn `force_custom_plan` ra `Index Scan` trên index partial. Vì vậy câu của ứng dụng nên viết hằng `status = 'REVERSED'` thẳng vào SQL, hoặc cần plan lập theo giá trị thật (phần prepared statement ở trên).",
            "**Điều kiện phải IMMUTABLE**: điều kiện được lưu cố định trong định nghĩa index nên không thể phụ thuộc thời điểm chạy. Đã chạy: `WHERE booking_date > now() - interval '30 days'` và `WHERE booking_date > current_date` đều bị từ chối với lỗi `functions in index predicate must be marked IMMUTABLE`; `WHERE booking_date > DATE '2024-12-01'` thì tạo được. Muốn cửa sổ trượt thì phải dựng lại index theo lịch, hoặc dùng một cột cờ do ứng dụng cập nhật.",
            "**NULL không vào index khi dùng `<>`**: `status <> 'POSTED'` cho UNKNOWN với dòng NULL nên dòng đó bị loại. Đã chạy sau khi đặt 600 dòng `status` thành NULL: `status <> 'POSTED'` là 300 dòng, `status IS NULL` là 600, `status IS DISTINCT FROM 'POSTED'` là 900. Index `WHERE status <> 'POSTED'` chỉ có 300 entry, nên câu `IS DISTINCT FROM 'POSTED'` (cần cả NULL) không dùng được và ra `Seq Scan`. Cần cả NULL thì khai báo `WHERE status IS NULL OR status <> 'POSTED'` ở index; đã chạy: câu `(status IS NULL OR status <> 'POSTED') AND account_id = ...` dùng được index đó.",
            "Hợp với những dữ liệu lệch mà phần được hỏi là thiểu số rõ rệt: hàng đợi chỉ tìm `status = 'PENDING'`, soft delete chỉ tìm `deleted_at IS NULL`, cờ hiếm. Theo tài liệu các engine khác, SQL Server có filtered index với cú pháp tương tự, còn Oracle và MySQL thường dùng index trên biểu thức hay cột sinh ra để đạt tác dụng tương tự (chưa chạy trên các engine này).",
          ],
          predict: {
            question: "Index partial `ON scratch_entry (account_id) WHERE status = 'REVERSED'`. Câu `WHERE account_id = 'AC00000100'` (không có điều kiện `status`) có dùng được index này không?",
            options: [
              "Có, vì `account_id` là cột của index",
              "Không: câu không kéo theo `status = 'REVERSED'`, nên index này thiếu các dòng POSTED mà câu cần",
              "Có, nhưng chỉ khi thêm `LIMIT`",
              "Chỉ khi chạy `ANALYZE` lại",
            ],
            answer: 1,
            explain: "Index partial chỉ chứa dòng REVERSED. Dùng nó cho câu không giới hạn status sẽ bỏ sót dòng POSTED, nên planner không dùng.",
          },
          sql: [
            {
              prompt: "Tạo index partial chỉ cho dòng `REVERSED`, rồi xem kế hoạch tìm một tài khoản trong số đó: `Index Scan` trên index partial.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_reversed ON scratch_entry (account_id) WHERE status = '____';\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry\nWHERE status = 'REVERSED' AND account_id = 'AC00000100';`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_reversed ON scratch_entry (account_id) WHERE status = 'REVERSED';\n\nEXPLAIN (COSTS OFF) SELECT * FROM scratch_entry WHERE status = 'REVERSED' AND account_id = 'AC00000100'`,
              ordered: true,
              hint: "Điều kiện của index là status = 'REVERSED'.",
            },
            {
              prompt: "So kích thước hai index trên cùng cột `account_id`: một đầy đủ, một partial. Bài chấm kết quả của câu `SELECT` cuối.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_full ON scratch_entry (account_id);\nCREATE INDEX idx_scratch_reversed ON scratch_entry (account_id) WHERE status = 'REVERSED';\n\nSELECT pg_size_pretty(pg_relation_size('idx_scratch_full')) AS full_index,\n       pg_size_pretty(pg_relation_size('____')) AS partial_index;`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_full ON scratch_entry (account_id);\nCREATE INDEX idx_scratch_reversed ON scratch_entry (account_id) WHERE status = 'REVERSED';\n\nSELECT pg_size_pretty(pg_relation_size('idx_scratch_full')) AS full_index, pg_size_pretty(pg_relation_size('idx_scratch_reversed')) AS partial_index`,
              ordered: true,
              hint: "Tên index partial vừa tạo là idx_scratch_reversed.",
            },
            {
              prompt: "Chỉ còn index partial, dùng tham số `$1`. Ép generic plan: không chứng minh được `$1 = 'REVERSED'` nên vẫn `Seq Scan`. Đổi thành `force_custom_plan` để thấy index được dùng; bài chấm chế độ custom.",
              starter: `${SETUP}\n\nCREATE INDEX idx_scratch_reversed ON scratch_entry (account_id) WHERE status = 'REVERSED';\n\nDEALLOCATE ALL;\nPREPARE p(text) AS SELECT * FROM scratch_entry WHERE status = $1 AND account_id = 'AC00000100';\n\nSET plan_cache_mode = force_generic_plan;\nEXPLAIN (COSTS OFF) EXECUTE p('REVERSED');`,
              solution: `${SETUP}\n\nCREATE INDEX idx_scratch_reversed ON scratch_entry (account_id) WHERE status = 'REVERSED';\n\nDEALLOCATE ALL;\nPREPARE p(text) AS SELECT * FROM scratch_entry WHERE status = $1 AND account_id = 'AC00000100';\n\nSET plan_cache_mode = force_custom_plan;\nEXPLAIN (COSTS OFF) EXECUTE p('REVERSED');`,
              ordered: true,
              hint: "Đổi giá trị plan_cache_mode sang force_custom_plan.",
            },
            {
              prompt: "Cho 600 dòng có `status` NULL, rồi tạo index partial `WHERE status <> 'POSTED'` và đếm ba cách: `<>`, `IS NULL`, `IS DISTINCT FROM`. Index chỉ phủ phần `<>`; hai cách còn lại có NULL.",
              starter: `${SETUP}\n\nUPDATE scratch_entry SET status = NULL WHERE entry_id % 50 = 1;\nCREATE INDEX idx_scratch_ne ON scratch_entry (account_id) WHERE status <> 'POSTED';\n\nSELECT count(*) FILTER (WHERE status <> 'POSTED') AS ne,\n       count(*) FILTER (WHERE status IS NULL) AS nul,\n       count(*) FILTER (WHERE status IS ____ FROM 'POSTED') AS dist\nFROM scratch_entry;`,
              solution: `${SETUP}\n\nUPDATE scratch_entry SET status = NULL WHERE entry_id % 50 = 1;\nCREATE INDEX idx_scratch_ne ON scratch_entry (account_id) WHERE status <> 'POSTED';\n\nSELECT count(*) FILTER (WHERE status <> 'POSTED') AS ne, count(*) FILTER (WHERE status IS NULL) AS nul, count(*) FILTER (WHERE status IS DISTINCT FROM 'POSTED') AS dist FROM scratch_entry`,
              ordered: true,
              hint: "Phép so sánh an toàn với NULL là IS DISTINCT FROM.",
            },
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Dữ liệu lệch + chỉ hỏi phần thiểu số → partial index nhỏ hơn nhiều so với index đầy đủ và rẻ hơn khi ghi.",
              "Câu phải kéo theo điều kiện của index, viết bằng hằng chứ không bằng tham số chưa biết giá trị. Điều kiện chỉ dùng hàm IMMUTABLE, và `<>` loại NULL khỏi index.",
            ],
          },
          quiz: {
            question: "Index partial `... WHERE status <> 'POSTED'`. Cột `status` có dòng NULL. Dòng NULL có nằm trong index không?",
            options: [
              "Có, vì NULL khác 'POSTED'",
              "Không: `NULL <> 'POSTED'` là UNKNOWN nên dòng bị loại khỏi index",
              "Có, nhưng ở cuối index",
              "Tùy collation",
            ],
            answer: 1,
            explain: "Điều kiện của partial index phải đúng (TRUE) thì dòng mới vào. UNKNOWN không tính, nên NULL bị loại. Muốn gồm NULL, viết `status IS NULL OR status <> 'POSTED'`.",
          },
        },
      ],
    },
    {
      id: "index-cost",
      trap: {
        title: "Mỗi index làm chậm mọi lần ghi",
        text: "Mỗi `INSERT`, `UPDATE` cột có index và `DELETE` đều phải cập nhật mọi index của bảng, và index chiếm thêm chỗ: trên bảng thử 30.000 dòng, index của `entry_id` chiếm 672 kB. Chỉ đặt index cho cột hay nằm trong WHERE, JOIN, ORDER BY của truy vấn chạy thường xuyên.",
      },
      title: "Phần 6: Index không miễn phí",
      scene: "index-cost",
      intro: [
        "Nếu index nhanh như vậy, sao không tạo cho mọi cột? Vì mỗi index có hai chi phí. **Dung lượng**: index là một cấu trúc thật, chiếm chỗ trên đĩa và trong bộ nhớ. Trên bảng thử 30.000 dòng, bảng chiếm 2560 kB, còn riêng index trên `entry_id` chiếm 672 kB, index trên `account_id` 320 kB và index trên `status` 224 kB.",
        "**Ghi chậm hơn**: mỗi `INSERT` phải thêm một mục vào **mọi** index của bảng, `DELETE` phải đánh dấu mục đó, và `UPDATE` một cột có index phải sửa cả index. Bảng có năm index thì một lần thêm dòng là sáu lần ghi (bảng cộng năm index). Bạn có thể tự đo bằng `EXPLAIN ANALYZE INSERT ...` với bảng có và không có index, nhưng thời gian thay đổi mỗi lần chạy nên bài này không chấm.",
        "Các hàm dùng trong bài tập: `pg_relation_size('bảng')` trả kích thước phần dữ liệu của bảng, `pg_indexes_size('bảng')` trả tổng kích thước mọi index của bảng đó, cả hai tính bằng **byte**. Chia 1024 để ra kB: `2621440` byte là 2560 kB, và tổng ba index `1245184` byte là 1216 kB (672 + 320 + 224). `pg_indexes` là một view hệ thống, mỗi dòng là một index (cột `tablename`, `indexname`, `indexdef`).",
        "Nguyên tắc thực tế:",
        "- **Nên tạo**: cho cột hay xuất hiện trong `WHERE`, `JOIN` và `ORDER BY` của các truy vấn chạy thường xuyên và trả ít dòng.",
        "- **Đừng tạo**: cho cột chọn lọc kém hay bảng nhỏ.",
        "- **Dọn định kỳ**: xoá index không còn ai dùng (PostgreSQL ghi số lần mỗi index được dùng trong `pg_stat_user_indexes`, cột `idx_scan`).",
      ],
      sql: [
        {
          prompt: "Tạo ba index trên bảng thử (đúng tên đã cho), rồi so sánh dung lượng: cột `bang` là kích thước bảng, `tong_index` là tổng kích thước mọi index của bảng, tính bằng byte. Kết quả một dòng.",
          starter: `${SETUP}\n\nCREATE INDEX idx_scratch_entry_id ON scratch_entry (entry_id);\nCREATE INDEX idx_scratch_account_id ON scratch_entry (account_id);\nCREATE INDEX idx_scratch_status ON scratch_entry (status);\n\nSELECT pg_relation_size('scratch_entry') AS bang,\n       pg_indexes_size('____') AS tong_index;`,
          solution: `${SETUP}\n\nCREATE INDEX idx_scratch_entry_id ON scratch_entry (entry_id);\nCREATE INDEX idx_scratch_account_id ON scratch_entry (account_id);\nCREATE INDEX idx_scratch_status ON scratch_entry (status);\n\nSELECT pg_relation_size('scratch_entry') AS bang, pg_indexes_size('scratch_entry') AS tong_index`,
          hint: "pg_indexes_size nhận tên bảng, giống pg_relation_size.",
        },
        {
          prompt: "Liệt kê tên các index đang có trên bảng thử sau khi tạo hai index (`idx_scratch_entry_id`, `idx_scratch_status`), xếp theo tên, bằng cách đọc `pg_indexes` (cột `indexname`, `tablename`). Bảng thử được tạo bằng `CREATE TABLE AS` nên không có khoá chính, kết quả đúng 2 dòng.",
          starter: `${SETUP}\n\nCREATE INDEX idx_scratch_entry_id ON scratch_entry (entry_id);\nCREATE INDEX idx_scratch_status ON scratch_entry (status);\n\nSELECT indexname\nFROM pg_indexes\nWHERE tablename = '____'\nORDER BY indexname;`,
          solution: `${SETUP}\n\nCREATE INDEX idx_scratch_entry_id ON scratch_entry (entry_id);\nCREATE INDEX idx_scratch_status ON scratch_entry (status);\n\nSELECT indexname FROM pg_indexes WHERE tablename = 'scratch_entry' ORDER BY indexname`,
          ordered: true,
          hint: "Tên bảng thử: scratch_entry.",
        },
      ],
      quiz: {
        question: "Vì sao bảng được ghi liên tục (như bút toán) không nên có quá nhiều index?",
        options: [
          "Vì PostgreSQL giới hạn mỗi bảng tối đa 3 index",
          "Vì index làm kết quả truy vấn sai khi bảng thay đổi",
          "Vì mỗi lần INSERT, UPDATE hay DELETE phải cập nhật mọi index liên quan, và index còn chiếm thêm dung lượng",
          "Vì index chỉ dùng được một lần rồi hết hiệu lực",
        ],
        answer: 2,
        explain: "Mỗi index là một cấu trúc cần được cập nhật khi dữ liệu đổi, nên càng nhiều index thì ghi càng chậm và tốn chỗ. PostgreSQL không có giới hạn 3 index, index luôn được giữ đúng, và index dùng lại được nhiều lần.",
      },
      parts: [
        {
          id: "index-write-cost",
          title: "Một lần ghi chạm bao nhiêu cấu trúc",
          intro: [
            "Ở trên ta biết mỗi index làm ghi chậm hơn. Cụ thể hơn: mỗi loại lệnh ghi chạm vào những cấu trúc nào?",
            "Hai từ cần biết: **heap** là nơi bảng lưu các dòng thật (chia thành page 8 KB), còn **entry** là một mục trong index trỏ tới dòng ở heap.",
            "- **INSERT**: ghi dòng vào heap và thêm một entry vào mọi index.",
            "- **UPDATE**: PostgreSQL không sửa tại chỗ mà ghi một **phiên bản dòng mới** (cơ chế MVCC: người đang đọc vẫn thấy bản cũ). Nếu đổi cột có index, hoặc page đã hết chỗ, mọi index của bảng đều phải thêm entry trỏ tới phiên bản mới, kể cả index không liên quan cột vừa đổi.",
            "- **UPDATE kiểu HOT** (heap-only tuple): chỉ xảy ra khi không cột nào có index bị đổi **và** page còn chỗ cho phiên bản mới. Khi đó chỉ ghi heap, index không phải sửa.",
            "- **DELETE**: chỉ đánh dấu dòng là đã chết. Entry trong index còn nguyên cho tới khi `VACUUM` (tác vụ nền dọn dòng chết) dọn, nên index có thể phình ra nếu `VACUUM` không theo kịp.",
            "Số đo của tác giả trên PostgreSQL 18.3 cài sẵn trên máy (không chạy được trong ô SQL của trang): bảng 10.000 dòng có 3 index, đọc `n_tup_hot_upd` trong `pg_stat_user_tables`. Cập nhật cột `pad` không có index trên 1.000 dòng: bảng tạo bằng `CREATE TABLE AS` đầy 100% nên **không dòng nào là HOT** (0 trên 1.000). Cùng thao tác trên bảng đặt `fillfactor = 70` (chừa chỗ trống trong page): 448 trên 1.000 dòng là HOT. Cập nhật một cột có index: không có dòng HOT nào thêm. Số liệu này là bộ đếm của PostgreSQL, không phải thời gian.",
            "Kéo số index và đổi thao tác để đếm số cấu trúc bị ghi theo mô hình đơn giản.",
          ],
          widget: "index-write-cost",
          widgetTitle: "Một lần ghi chạm những gì",
          after: [
            "INSERT và UPDATE cột có index luôn tốn thêm một lần ghi cho mỗi index. DELETE rẻ ngay lúc chạy nhưng để lại việc cho `VACUUM`. UPDATE cột không có index chỉ rẻ khi page còn chỗ: chừa `fillfactor` thấp hơn 100 cho bảng hay bị UPDATE là một cách tăng tỉ lệ HOT. Đây là cách giải thích mô hình; lợi ích thật phụ thuộc tải của bảng.",
          ],
          takeaway: {
            lines: [
              "Càng nhiều index, mỗi INSERT và mỗi UPDATE (không HOT) càng ghi nhiều cấu trúc.",
              "UPDATE chỉ tránh được chi phí đó khi không cột index nào đổi và page còn chỗ (HOT).",
            ],
          },
          quiz: {
            question: "Bảng có 5 index. `UPDATE` một cột có index (không HOT) ghi bao nhiêu cấu trúc ngay lúc chạy?",
            options: [
              "1: chỉ heap",
              "6: heap và cả 5 index",
              "2: heap và index của cột đổi",
              "0: để VACUUM làm sau",
            ],
            answer: 1,
            explain: "UPDATE không HOT ghi phiên bản dòng mới vào heap rồi thêm entry mới vào mọi index của bảng, không chỉ index của cột vừa đổi.",
          },
        },
      ],
    },
    {
      id: "composite-fk",
      trap: {
        title: "Khoá ngoại không tự có index",
        text: "PostgreSQL chỉ tự tạo index cho khoá chính và ràng buộc UNIQUE, không tạo cho khoá ngoại. `stmt_entry.account_id` là khoá ngoại nhưng bảng chỉ có index `stmt_entry_pkey` của khoá chính, nên tìm bút toán theo tài khoản, nối hai bảng, hay xoá một tài khoản đều phải quét cả bảng con. Hãy đặt index riêng cho khoá ngoại hay dùng trong JOIN và WHERE.",
      },
      title: "Phần 7: Index nhiều cột và khoá ngoại",
      scene: "composite-fk",
      intro: [
        "Các phần trước chỉ đặt index trên một cột. Khi câu hỏi lọc theo hai cột cùng lúc thì sao?",
        "**Index nhiều cột** (composite index) gồm hai cột trở lên: `CREATE INDEX idx_scratch_acc_date ON scratch_entry (account_id, booking_date)`. Hãy hình dung danh bạ xếp theo họ rồi mới tới tên: tìm \"họ Nguyễn, tên An\" rất nhanh, tìm riêng \"mọi người tên An\" thì không giúp được gì. **Thứ tự cột quan trọng**: index dùng tốt khi điều kiện bắt đầu từ **cột đầu tiên**. Với index `(account_id, booking_date)`, câu lọc cả hai cột dùng được (`Index Scan`, chi phí 0.29..8.31), còn lọc riêng `booking_date` thì không và vẫn `Seq Scan`.",
        "Vì sao đặt cột lọc bằng dấu `=` lên đầu? Index `(account_id, booking_date)` xếp theo `account_id` trước, và **trong cùng một `account_id`** thì các mục đã xếp sẵn theo `booking_date`. Nên sau `account_id = 'AC00000123'`, phần index còn lại là một đoạn liền đã có thứ tự ngày: lọc thêm khoảng ngày (`booking_date >= ...`) hay `ORDER BY booking_date` vẫn đi được trên đoạn đó. Đã chạy: `WHERE account_id = 'AC00000123' ORDER BY booking_date DESC LIMIT 3` cho `Index Scan Backward` và không có `Sort`. Ngược lại, nếu cột đầu là khoảng (`booking_date >= ...`) thì các `account_id` nằm rải khắp đoạn đó, index không còn giúp nhiều cho cột sau.",
        "Ghi chú: PostgreSQL 18 (bản chạy ở đây) có thêm **skip scan**: khi cột đầu có ít giá trị khác nhau, nó có thể dùng index `(a, b)` cho điều kiện chỉ có `b` bằng cách nhảy qua từng giá trị của `a`. Ở bảng thử, `account_id` có 3000 giá trị nên planner vẫn chọn `Seq Scan` cho câu chỉ lọc `booking_date`. Đừng trông vào skip scan khi thiết kế; cứ đặt cột hay lọc lên đầu.",
        "Khoá ngoại là chỗ hay bị bỏ sót index (xem khung bẫy). Vì thế khoá ngoại hay dùng trong `JOIN` và `WHERE` thường nên được đặt index riêng.",
        "Bẫy: đặt hai index đơn `(a)` và `(b)` không giống một index đôi `(a, b)`. Index đôi tìm theo cả hai điều kiện trong một lần đi qua cây, còn hai index đơn buộc planner chọn một cái rồi lọc tiếp. Và index đôi `(a, b)` thừa nếu bạn đã có index đơn `(a)` mà không bao giờ lọc theo `b`.",
      ],
      sql: [
        {
          prompt: "Liệt kê các index của bảng thật `stmt_entry` từ `pg_indexes` (cột `indexname`). Bạn sẽ thấy chỉ có một dòng, của khoá chính: khoá ngoại `account_id` chưa có index.",
          starter: "SELECT indexname\nFROM pg_indexes\nWHERE tablename = '____';",
          solution: "SELECT indexname FROM pg_indexes WHERE tablename = 'stmt_entry'",
          hint: "Tên bảng cần xem: stmt_entry.",
        },
        {
          prompt: "Đặt index cho khoá ngoại: tạo `idx_stmt_entry_account_id` trên cột `account_id` của `stmt_entry`. Bài chấm bằng danh sách index của bảng sau khi tạo, phải có 2 dòng.",
          starter: "-- tạo index idx_stmt_entry_account_id trên stmt_entry (account_id)\n",
          solution: "CREATE INDEX idx_stmt_entry_account_id ON stmt_entry (account_id)",
          verify: "SELECT indexname FROM pg_indexes WHERE tablename = 'stmt_entry' ORDER BY indexname",
          hint: "CREATE INDEX tên ON bảng (cột).",
        },
        {
          prompt: "Tạo index nhiều cột `idx_scratch_acc_date` trên `(account_id, booking_date)`. Bài chấm kế hoạch tìm `account_id = 'AC00000123' AND booking_date = DATE '2024-03-15'`: phải là `Index Scan` dùng cả hai cột trong `Index Cond`.",
          starter: `${SETUP}\n\nCREATE INDEX idx_scratch_acc_date ON scratch_entry (____, booking_date);`,
          solution: `${SETUP}\n\nCREATE INDEX idx_scratch_acc_date ON scratch_entry (account_id, booking_date)`,
          verify: "EXPLAIN SELECT * FROM scratch_entry WHERE account_id = 'AC00000123' AND booking_date = DATE '2024-03-15'",
          hint: "Cột đứng đầu index là account_id.",
        },
        {
          prompt: "Cùng index `(account_id, booking_date)`, xem kế hoạch khi chỉ lọc `booking_date = DATE '2024-03-15'` (không có `account_id`). Cột đứng đầu không có trong điều kiện nên index không giúp được và kế hoạch là `Seq Scan`.",
          starter: `${SETUP}\n\nCREATE INDEX idx_scratch_acc_date ON scratch_entry (account_id, booking_date);\n\nEXPLAIN SELECT * FROM scratch_entry WHERE ____ = DATE '2024-03-15';`,
          solution: `${SETUP}\n\nCREATE INDEX idx_scratch_acc_date ON scratch_entry (account_id, booking_date);\n\nEXPLAIN SELECT * FROM scratch_entry WHERE booking_date = DATE '2024-03-15'`,
          ordered: true,
          hint: "Chỉ lọc theo cột thứ hai của index.",
        },
      ],
      quiz: {
        question: "Bảng có index nhiều cột `(account_id, booking_date)`. Điều kiện nào dùng được index này hiệu quả nhất?",
        options: [
          "WHERE booking_date = DATE '2024-03-15'",
          "WHERE account_id = 'AC00000123' AND booking_date = DATE '2024-03-15'",
          "WHERE booking_date > DATE '2024-03-01' ORDER BY amount",
          "WHERE status = 'POSTED' AND amount > 5000",
        ],
        answer: 1,
        explain: "Index nhiều cột hoạt động tốt khi điều kiện bắt đầu từ cột đầu tiên, và câu thứ hai dùng cả hai cột theo đúng thứ tự. Ba câu còn lại không lọc theo `account_id` nên không tận dụng được cột đứng đầu của index.",
      },
    },
  ],
  cards: [
    { q: "Index giúp gì, và dựa trên cấu trúc nào?", a: "Giúp tìm dòng nhanh như tra mục lục, thay vì quét cả bảng. Mặc định PostgreSQL dùng B-tree." },
    { q: "`EXPLAIN` khác `EXPLAIN ANALYZE` thế nào?", a: "`EXPLAIN` chỉ cho kế hoạch. `EXPLAIN ANALYZE` chạy thật và đo thời gian, nên với UPDATE hoặc DELETE phải bọc trong transaction rồi rollback." },
    { q: "Cost trong kế hoạch có phải là giây không?", a: "Không. Đó là đơn vị tương đối của planner, chỉ dùng để so các kế hoạch của cùng một câu hỏi." },
    { q: "Kể tên các tình huống PostgreSQL bỏ qua index.", a: "Bọc cột trong hàm hoặc phép tính, LIKE bắt đầu bằng `%`, chọn lọc kém vì lấy gần hết bảng, và bảng quá nhỏ." },
    { q: "Vì sao không tạo index cho mọi cột?", a: "Index tốn chỗ và làm chậm mọi INSERT, UPDATE, DELETE vì phải cập nhật từng index." },
    { q: "Index nhiều cột `(a, b)` dùng tốt khi nào?", a: "Khi điều kiện bắt đầu từ cột đầu `a`. Lọc riêng `b` thì không dùng được index đó." },
  ],
  summaryTitle: "Ghi nhớ",
  modelAnswer:
    "Index (mặc định là B-tree) giống mục lục sách: giúp database nhảy tới dòng cần tìm thay vì đọc cả bảng (Seq Scan). Khoá chính có index sẵn, khoá ngoại thì không. Tạo bằng CREATE INDEX, xoá bằng DROP INDEX, xem planner chọn gì bằng EXPLAIN: Seq Scan, Index Scan, Bitmap Scan, Sort, Hash Join, Nested Loop, kèm cost và rows chỉ là con số ước lượng. Index không được dùng khi bọc cột trong hàm, LIKE bắt đầu bằng %, cột chọn lọc kém hoặc bảng quá nhỏ. Mỗi index làm ghi chậm hơn và tốn dung lượng, nên chỉ tạo cho cột hay lọc và nối. Với index nhiều cột, cột đứng đầu phải có trong điều kiện.",
};
