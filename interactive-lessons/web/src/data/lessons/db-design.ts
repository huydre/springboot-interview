import timeline from "../timelines/db-design.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Outputs below were run on SQLite 3.43 (normalization, constraints with PRAGMA foreign_keys=ON, transaction rollback; the atomicity cases were re-run on PGlite 18) and a Java simulation of a connection pool in front of a database that runs 4 queries at once (400 requests, 10 ms each).
export const dbDesign: Lesson = {
  slug: "db-design",
  crumb: "Schema, Constraint, Pool",
  videoDir: "/videos/db-design",
  videoVersion: "0b2fd2c3",
  scenes: timeline as Scene[],
  title: "Thiết kế schema, ràng buộc, ACID và connection pool",
  subtitle:
    "Chuẩn hoá để tránh dữ liệu mâu thuẫn, ràng buộc để database tự chặn dữ liệu sai, transaction để làm trọn hoặc không làm gì, và vì sao connection pool to chưa chắc nhanh hơn.",
  openingQuiz: {
    question: "Vì sao nên đặt ràng buộc (UNIQUE, FOREIGN KEY, CHECK) ở database thay vì chỉ kiểm tra trong code ứng dụng?",
    options: [
      "Database là nơi cuối cùng chặn mọi đường ghi (nhiều dịch vụ, script, thao tác tay), còn code ứng dụng chỉ chặn đường đi qua nó",
      "Vì code ứng dụng không kiểm tra được",
      "Vì database nhanh hơn",
      "Vì ORM yêu cầu",
    ],
    answer: 0,
    explain: "Dữ liệu sống lâu hơn code và có nhiều nguồn ghi. Ràng buộc ở database là lớp bảo vệ không thể bị bỏ qua.",
  },
  roadmap: [
    "Chặng 1: chuẩn hoá. Vì sao lưu một thông tin ở nhiều nơi gây mâu thuẫn.",
    "Chặng 2: ràng buộc và transaction (atomicity). Database tự chặn dữ liệu sai và không để làm dở.",
    "Chặng 3: connection pool, migration schema không dừng hệ thống, và bảng nhớ replication.",
  ],
  sections: [
    {
      id: "normalize",
      scene: "normalize",
      title: "Chuẩn hoá: mỗi thông tin chỉ lưu một chỗ",
      intro: [
        "**Chuẩn hoá là cách tách dữ liệu thành các bảng và nối bằng khoá ngoại, để mỗi thông tin chỉ lưu một chỗ và không mâu thuẫn khi cập nhật.**",
        "### Ví dụ: địa chỉ khách hàng lặp ở từng đơn",
        "```sql\nUPDATE orders_flat\nSET address = '99 Tran Phu'\nWHERE id = 1;",
        "Nếu địa chỉ của cùng khách hàng nằm ở nhiều dòng đơn hàng, câu lệnh này chỉ sửa một dòng. Các dòng còn lại giữ địa chỉ cũ, gây **update anomaly** (mâu thuẫn khi cập nhật), tức {{update-anomaly}}.",
        "### Tách địa chỉ sang bảng customers",
        "```sql\nCREATE TABLE customers (\n    id integer PRIMARY KEY,\n    name text,\n    address text\n);\nCREATE TABLE orders (\n    id integer PRIMARY KEY,\n    customer_id integer REFERENCES customers(id),\n    item text\n);\nUPDATE customers SET address = '99 Tran Phu' WHERE id = 1;",
        "| Cách lưu | Khi khách đổi địa chỉ |\n|---|---|\n| Lặp trong từng đơn hàng | Phải sửa nhiều dòng, bỏ sót thì dữ liệu mâu thuẫn |\n| Tách bảng `customers` | Sửa một dòng, đơn hàng nối qua khoá ngoại |",
        "- Địa chỉ chỉ nằm trong `customers`, nên đổi địa chỉ chỉ cần sửa một dòng.",
        "- `orders.customer_id` là khoá ngoại nối đơn hàng với khách hàng.",
        "Các dạng chuẩn **1NF, 2NF, 3NF** được học kỹ ở bài SQL \"ERD và lược đồ quan hệ\"; phần này chỉ lấy ý chính (bài 2).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em chuẩn hoá để mỗi thông tin chỉ có một nơi lưu, tránh dữ liệu mâu thuẫn khi cập nhật. Ví dụ địa chỉ khách hàng nằm trong bảng customers, đơn hàng chỉ giữ khoá ngoại tới khách đó. Khi đổi địa chỉ, em sửa một dòng thay vì sửa từng đơn hàng.",
      ],
      widgetTitle: "Khách An đổi địa chỉ",
      compare: [
        way(
          "Một bảng phẳng",
          `orders_flat(id, customer, address, item)
UPDATE orders_flat SET address = '99 Tran Phu' WHERE id = 1;   -- chỉ sửa một dòng`,
          [
            ask("Sửa địa chỉ ở một dòng của An", bad("Đã chạy: bảng giờ có **hai địa chỉ** cho cùng khách An (`12 Le Loi` và `99 Tran Phu`). Dữ liệu mâu thuẫn.")),
            ask("Lưu trữ", bad("Địa chỉ lặp lại ở mọi dòng đơn hàng, tốn chỗ và dễ lệch.")),
          ],
          "Cùng một sự thật được lưu ở nhiều nơi.",
        ),
        way(
          "Chuẩn hoá thành hai bảng",
          `customers(id, name, address)
orders(id, customer_id REFERENCES customers(id), item)
UPDATE customers SET address = '99 Tran Phu' WHERE id = 1;     -- một chỗ duy nhất`,
          [
            ask("Sửa địa chỉ của An", ok("Đã chạy: sửa **một** dòng trong `customers`, cả 3 đơn hàng khi nối (`JOIN`) đều ra `99 Tran Phu`.")),
            ask("Lưu trữ", ok("Địa chỉ chỉ lưu một lần.")),
          ],
          "Mỗi thông tin có một nguồn sự thật duy nhất.",
        ),
      ],
      after: [
        "Ba dạng chuẩn hay được hỏi đều dùng từ **phụ thuộc**: cột A phụ thuộc cột B nếu biết B là suy ra được A (biết mã khách là biết địa chỉ khách). Ba dạng đó là:",
        "- **1NF**: mỗi ô một giá trị. `orders(id, items)` với ô `items = 'bút, vở'` vi phạm; tách thành mỗi món một dòng.",
        "- **2NF**: khi khoá chính gồm nhiều cột, mọi cột khác phải phụ thuộc **cả** khoá, không chỉ một phần. `order_items(order_id, product_id, product_name, qty)` với khoá `(order_id, product_id)`: `qty` cần cả hai cột, nhưng `product_name` chỉ cần `product_id`, nên tên sản phẩm lặp lại ở mọi đơn có nó. Chuyển `product_name` sang bảng `products(product_id, product_name)`.",
        "- **3NF**: cột thường không phụ thuộc vào một cột thường khác. `orders(id, customer_id, customer_address)`: `customer_address` phụ thuộc `customer_id` (không phải khoá của bảng này), chính là ví dụ địa chỉ ở trên; chuyển nó sang `customers`.",
        "Bảng đọc nhiều đôi khi **phi chuẩn hoá có chủ đích** để tránh JOIN.",
      ],
      trap: {
        title: "Phi chuẩn hoá từ đầu",
        text: "Gộp mọi thứ vào một bảng cho tiện là phi chuẩn hoá không có chủ đích, dẫn tới dữ liệu mâu thuẫn. Chuẩn hoá trước, chỉ phi chuẩn hoá khi **đo được** JOIN là điểm nghẽn.",
      },
      quiz: {
        question: "Địa chỉ khách lưu lặp lại trong từng dòng đơn hàng. Rủi ro chính là gì?",
        options: [
          "Sửa ở một dòng mà quên dòng khác làm dữ liệu mâu thuẫn",
          "Truy vấn luôn chậm",
          "Không dùng được khoá chính",
          "Không thể thêm đơn hàng",
        ],
        answer: 0,
        explain: "Đã chạy: sau khi sửa một dòng, cùng một khách có hai địa chỉ.",
      },
    },
    {
      id: "constraints",
      scene: "constraints",
      title: "Ràng buộc: để database tự chặn dữ liệu sai",
      intro: [
        "**Constraint (ràng buộc) là luật đặt trong schema (cấu trúc bảng) để database từ chối dữ liệu sai ngay khi ghi.**",
        "Chuẩn hoá giúp tránh dữ liệu mâu thuẫn do lưu lặp. Ràng buộc bổ sung việc kiểm tra dữ liệu có hợp lệ hay không.",
        "### Ví dụ: email duy nhất, số lượng phải dương",
        "```sql\nCREATE TABLE users (\n    id integer PRIMARY KEY,\n    email text UNIQUE NOT NULL\n);\nCREATE TABLE items (\n    id integer PRIMARY KEY,\n    user_id integer NOT NULL REFERENCES users(id),\n    qty integer CHECK (qty > 0)\n);",
        "### Bốn ràng buộc chặn gì?",
        "| Ràng buộc | Luật | Ví dụ trong bảng |\n|---|---|---|\n| `UNIQUE` | Không trùng giá trị | Email không trùng |\n| `FOREIGN KEY` (khoá ngoại) | Phải tham chiếu tới dòng tồn tại | `items.user_id` trỏ tới `users.id` |\n| `CHECK` | Giá trị phải thoả điều kiện | `qty > 0` |\n| `NOT NULL` | Không được thiếu giá trị | Email và `user_id` không được NULL |",
        "- Khi vi phạm ràng buộc, database từ chối câu lệnh.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em đặt ràng buộc trong schema để database chặn dữ liệu sai khi ghi. UNIQUE chặn trùng, FOREIGN KEY chặn tham chiếu tới dòng không tồn tại. CHECK kiểm tra điều kiện của giá trị, còn NOT NULL chặn thiếu giá trị. Chuẩn hoá tránh lưu lặp, còn các ràng buộc giữ dữ liệu hợp lệ.",
      ],
      widgetTitle: "Thêm dữ liệu sai vào database",
      compare: [
        way(
          "Chỉ kiểm tra trong code",
          `// service: if (exists(email)) throw ...; if (qty <= 0) throw ...;
// bảng không có UNIQUE, FOREIGN KEY, CHECK`,
          [
            ask("Hai request cùng lúc đăng ký một email", bad("Cả hai cùng kiểm tra \"chưa có\" rồi cùng thêm: trùng email. Kiểm tra trong code không chặn được race.")),
            ask("Script nhập liệu hay thao tác tay vào database", bad("Đường ghi không đi qua service nên bỏ qua mọi kiểm tra.")),
          ],
          "Lớp bảo vệ chỉ có ở một đường đi.",
        ),
        way(
          "Ràng buộc trong schema",
          `CREATE TABLE users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL);
CREATE TABLE items(id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  qty INTEGER CHECK (qty > 0));`,
          [
            ask("Email trùng", ok("Đã chạy: `UNIQUE constraint failed: users.email`.")),
            ask("Khoá ngoại trỏ tới user không tồn tại", ok("Đã chạy: `FOREIGN KEY constraint failed`.")),
            ask("Số lượng âm", ok("Đã chạy: `CHECK constraint failed: qty > 0`. Cuối cùng bảng chỉ còn **1** dòng hợp lệ.")),
          ],
          "Mọi đường ghi đều bị chặn, kể cả khi hai request chạy cùng lúc.",
        ),
      ],
      after: [
        "Trong SQLite phải bật `PRAGMA foreign_keys = ON` mới kiểm tra khoá ngoại. PostgreSQL và MySQL InnoDB kiểm tra mặc định. Vẫn nên kiểm tra ở ứng dụng để báo lỗi thân thiện, nhưng database là chốt chặn cuối.",
        "Với tình huống \"chưa có thì thêm\", đừng `SELECT` kiểm tra rồi mới `INSERT`. Cứ `INSERT` và để UNIQUE quyết định: bắt lỗi trùng rồi trả 409, hoặc dùng `INSERT ... ON CONFLICT DO NOTHING` của PostgreSQL (bài INSERT, UPDATE, DELETE và Transaction, phần UPSERT).",
      ],
      trap: {
        title: "Bắt `DataIntegrityViolationException` và nuốt lỗi",
        text: "Khi database từ chối, hãy chuyển thành lỗi nghiệp vụ rõ ràng (ví dụ 409 Conflict cho email trùng), đừng bỏ qua hay trả 500.",
      },
      quiz: {
        question: "Hai request cùng lúc đăng ký một email, code kiểm tra \"chưa tồn tại\" rồi mới thêm. Cách chặn trùng chắc chắn là gì?",
        options: [
          "Ràng buộc UNIQUE trên cột email ở database",
          "Kiểm tra hai lần trong code",
          "Thêm `synchronized`",
          "Dùng cache",
        ],
        answer: 0,
        explain: "`synchronized` chỉ có tác dụng trong một JVM. UNIQUE ở database chặn mọi tiến trình.",
      },
      parts: [
        {
          id: "surrogate-key",
          title: "Khoá chính là email hay một mã vô nghĩa",
          intro: [
            "**Surrogate key (khoá thay thế) là mã vô nghĩa do database cấp bằng `IDENTITY`, dùng để nhận diện dòng mà không cần đổi khi dữ liệu nghiệp vụ đổi.**",
            "### Ví dụ: dùng email làm khoá chính",
            "```sql\nCREATE TABLE customers (\n    email text PRIMARY KEY,\n    name text\n);\nCREATE TABLE orders (\n    id integer PRIMARY KEY,\n    customer_email text REFERENCES customers(email)\n);",
            "- Bài SQL cơ bản chọn `customer_id` thay cho họ tên vì tên dễ trùng.",
            "- Email có vẻ tiện hơn tên: duy nhất, có sẵn và ai cũng hiểu. Dùng nó làm khoá chính và khoá ngoại là có thể được.",
            "- Nhưng email hay số điện thoại là **natural key** (khoá tự nhiên): dữ liệu có nghĩa ngoài đời và có thể đổi. Mọi khoá ngoại ở bảng con đang trỏ tới chính giá trị đó.",
            "### Dùng id ổn định, email vẫn UNIQUE",
            "```sql\nCREATE TABLE customers (\n    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n    email text NOT NULL UNIQUE,\n    name text\n);\nCREATE TABLE orders (\n    id integer PRIMARY KEY,\n    customer_id integer REFERENCES customers(id)\n);",
            "| Cách chọn khoá | Khi email đổi | Luật không trùng email |\n|---|---|---|\n| Email làm khoá chính | Đụng tới giá trị được mọi bảng con tham chiếu | Khoá chính giữ luật này |\n| `id` làm khoá chính | `id` không cần đổi, bảng con vẫn trỏ cùng mã | Đặt thêm `UNIQUE` trên email |",
            "- Khoá thay thế nhận diện dòng; `UNIQUE(email)` vẫn cần để chặn hai dòng khác `id` nhưng trùng email.",
          ],
          predict: {
            question: "Bảng cha có khoá chính là `email`, bảng con có khoá ngoại trỏ vào `email` (hai dòng con). Chạy `UPDATE` đổi email của dòng cha sang địa chỉ mới. Kết quả?",
            options: [
              "Đổi thành công, hai dòng con tự đổi theo",
              "Bị từ chối vì hai dòng con đang trỏ vào email cũ",
              "Đổi thành công, hai dòng con trỏ vào email không còn tồn tại",
              "Bảng con bị xoá",
            ],
            answer: 1,
            explain: "Đã chạy trên PGlite: `update or delete on table \"u_p\" violates foreign key constraint \"u_c_email_fkey\" on table \"u_c\"`. Khoá ngoại mặc định không cho đổi giá trị mà bảng con đang tham chiếu.",
          },
          widgetTitle: "Đổi email của một khách có hai dòng con",
          compare: [
            way(
              "Khoá tự nhiên: PRIMARY KEY (email)",
              `CREATE TABLE u_p (email text PRIMARY KEY, name text);
CREATE TABLE u_c (
  id    integer PRIMARY KEY,
  email text REFERENCES u_p(email)    -- thêm ON UPDATE CASCADE nếu muốn lan theo
);
UPDATE u_p SET email = 'an@new.vn';`,
              [
                ask("Đổi email, khoá ngoại mặc định", bad("Bị từ chối: `violates foreign key constraint \"u_c_email_fkey\" on table \"u_c\"`.")),
                ask("Đổi email, thêm `ON UPDATE CASCADE`", ok("Đổi được, cả hai dòng con đổi theo thành `an@new.vn`. Nhưng mỗi lần đổi email là sửa hàng loạt ở mọi bảng con.")),
              ],
              "Chạy được, nhưng giá trị đổi thì kéo theo mọi bảng con.",
            ),
            way(
              "Khoá thay thế: id + UNIQUE (email)",
              `CREATE TABLE u_p (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name  text
);
CREATE TABLE u_c (id integer PRIMARY KEY, p_id integer REFERENCES u_p(id));
UPDATE u_p SET email = 'an@new.vn';`,
              [
                ask("Đổi email", ok("Đổi được, chỉ sửa một dòng cha. Hai dòng con vẫn trỏ `p_id = 1`, không phải đụng tới.")),
                ask("Thêm một khách khác cũng email `an@new.vn`", ok("Bị chặn bởi `duplicate key value violates unique constraint \"u_p_email_key\"`: `UNIQUE` vẫn giữ luật không trùng email.")),
              ],
              "Khoá chính không đổi bao giờ, luật \"email duy nhất\" giao cho UNIQUE.",
            ),
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["Khoá chính là giá trị mà mọi khoá ngoại trỏ vào → giá trị có nghĩa ngoài đời có thể đổi → dùng mã vô nghĩa làm khoá chính, và đặt `UNIQUE` cho cột tự nhiên."],
          },
          quiz: {
            question: "Đã dùng `id` tự tăng làm khoá chính. Vì sao vẫn nên đặt `UNIQUE` cho `email`?",
            options: [
              "Vì khoá chính phải là chuỗi",
              "Vì `id` khác nhau vẫn cho phép hai dòng cùng email; chỉ UNIQUE mới chặn trùng email",
              "Vì UNIQUE làm truy vấn chạy nhanh hơn khoá chính",
              "Không cần, id đã đủ",
            ],
            answer: 1,
            explain: "Khoá thay thế chỉ nhận diện dòng, không biết gì về luật nghiệp vụ. Đã chạy: dòng thứ hai cùng email bị chặn bởi `u_p_email_key`.",
          },
        },
      ],
    },
    {
      id: "atomicity",
      scene: "atomicity",
      title: "Atomicity: làm trọn hoặc không làm gì",
      intro: [
        "**Atomicity (tính nguyên tử) là bảo đảm mọi thay đổi trong một transaction (giao dịch) cùng có hiệu lực hoặc cùng bị huỷ, để việc nhiều bước không bị làm dở.**",
        "Đây là chữ **A** trong **ACID** (bốn bảo đảm của transaction). Ràng buộc chặn từng câu lệnh sai; transaction gom các câu lệnh của cùng một việc thành một đơn vị.",
        "### Ví dụ: chuyển tiền nhưng bước cộng bị lỗi",
        "```sql\nCREATE TABLE acct (\n    id integer PRIMARY KEY,\n    bal integer CHECK (bal <= 500)\n);\nINSERT INTO acct (id, bal) VALUES (1, 100), (2, 0);\n\nUPDATE acct SET bal = bal - 60 WHERE id = 1;\nUPDATE acct SET bal = bal + 600 WHERE id = 2;",
        "- Tài khoản 1 ban đầu có `100`, tài khoản 2 có `0`. `CHECK (bal <= 500)` không cho tài khoản nào vượt `500`.",
        "- Mục tiêu là chuyển `60` từ tài khoản 1 sang 2. Bước cộng **cố tình viết sai** thành `+ 600` thay vì `+ 60` để giả lập một bước hỏng giữa chừng.",
        "- Tài khoản 2 sẽ vượt `CHECK`, nên câu lệnh cộng bị từ chối. Nếu bước trừ đã có hiệu lực riêng, tiền bị mất khỏi tổng hai tài khoản.",
        "### Gom hai bước vào một transaction",
        "```sql\nBEGIN;\nUPDATE acct SET bal = bal - 60 WHERE id = 1;\nUPDATE acct SET bal = bal + 600 WHERE id = 2; -- cố tình gây lỗi\nROLLBACK;",
        "| Cách chạy | Khi bước hai lỗi |\n|---|---|\n| Mỗi câu lệnh có hiệu lực riêng | Bước trừ đã chạy, việc chuyển tiền bị làm dở |\n| Cùng một transaction rồi `ROLLBACK` | Huỷ cả bước trừ, trở về trạng thái ban đầu |",
        "- `ROLLBACK` huỷ các thay đổi trong transaction, đưa dữ liệu về như chưa làm gì.",
        "- Bản đúng dùng `+ 60` ở bước hai rồi `COMMIT` để xác nhận cả hai bước. Tình huống cuối bên dưới dùng bản đúng này.",
        "Cú pháp `BEGIN`, `COMMIT`, `ROLLBACK` đã học ở bài SQL \"INSERT UPDATE DELETE\"; ở đây tập trung vào lý do cần chúng (bài 11).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Atomicity là tính nguyên tử, chữ A trong ACID: mọi thay đổi trong transaction cùng có hiệu lực hoặc cùng bị huỷ. Ví dụ chuyển tiền phải gom bước trừ và bước cộng vào cùng một transaction. Khi một bước lỗi, em rollback để không mất tiền do việc bị làm dở. Khi cả hai bước thành công, em commit.",
      ],
      predict: {
        question: "Không dùng transaction: bước một trừ 60 ở tài khoản 1 thành công, bước hai lỗi vì vi phạm `CHECK`. Hai tài khoản còn bao nhiêu?",
        options: [
          "`100` và `0`, database tự huỷ bước một",
          "`40` và `0`, 60 đồng biến mất",
          "`40` và `60`, bước hai vẫn cộng được 60",
          "`100` và `600`, chỉ bước hai có hiệu lực",
        ],
        answer: 1,
        explain: "Mỗi câu lệnh tự commit, nên bước một đã có hiệu lực trước khi bước hai lỗi. Đã chạy: tài khoản 1 còn `40`, tài khoản 2 vẫn `0`.",
      },
      widgetTitle: "Chuyển 60 từ tài khoản 1 sang 2",
      compare: [
        way(
          "Không dùng transaction",
          `UPDATE acct SET bal = bal - 60 WHERE id = 1;     -- thành công
UPDATE acct SET bal = bal + 600 WHERE id = 2;    -- vi phạm CHECK (bal <= 500), lỗi`,
          [
            ask("Bước hai lỗi", bad("Đã chạy: tài khoản 1 còn `40`, tài khoản 2 vẫn `0`. **60 đồng biến mất.**")),
          ],
          "Mỗi câu lệnh tự commit, làm dở là dữ liệu hỏng.",
        ),
        way(
          "BEGIN ... COMMIT / ROLLBACK",
          `BEGIN;
UPDATE acct SET bal = bal - 60 WHERE id = 1;
UPDATE acct SET bal = bal + 600 WHERE id = 2;    -- lỗi
ROLLBACK;                                        -- hoặc COMMIT nếu mọi bước thành công`,
          [
            ask("Bước hai lỗi", ok("Đã chạy: sau `ROLLBACK`, tài khoản 1 về `100`, tài khoản 2 là `0`, như chưa có gì xảy ra.")),
            ask("Sửa bước hai thành bal + 60 rồi COMMIT", ok("Đã chạy `BEGIN; UPDATE acct SET bal = bal - 60 WHERE id = 1; UPDATE acct SET bal = bal + 60 WHERE id = 2; COMMIT;`: tài khoản 1 là `40`, tài khoản 2 là `60`, tổng vẫn 100.")),
            ask("Bước hai lỗi mà vẫn gõ COMMIT", ok("Đã chạy trên PostgreSQL: sau một câu lỗi, transaction bị đánh dấu hỏng; `COMMIT` lúc đó thực chất là rollback, hai tài khoản vẫn `100` và `0`.")),
          ],
          "Cả hai bước thành công hoặc không bước nào có hiệu lực.",
        ),
      ],
      after: [
        "Trong Spring, `@Transactional` bao quanh method bằng transaction và tự rollback khi có `RuntimeException`. Xem các bài về transaction để biết các bẫy (proxy, self-invocation, propagation).",
      ],
      trap: {
        title: "Tưởng mỗi câu lệnh là một transaction đủ rồi",
        text: "Mỗi câu lệnh riêng lẻ có thể tự commit. Chỉ khi bạn gom chúng vào một transaction thì mới được \"làm trọn hoặc không làm gì\".",
      },
      takeaway: {
        lines: [
          "Việc gồm nhiều bước (trừ rồi cộng) phải nằm trong **một** transaction.",
          "Trên PostgreSQL, sau một câu lỗi thì transaction đã hỏng: gõ `COMMIT` lúc đó cũng chỉ là rollback.",
        ],
      },
      quiz: {
        question: "Chữ A trong ACID (Atomicity) bảo đảm điều gì?",
        options: [
          "Tất cả thay đổi trong transaction cùng có hiệu lực hoặc cùng bị huỷ",
          "Các transaction chạy tuần tự",
          "Dữ liệu được lưu xuống đĩa",
          "Dữ liệu luôn hợp lệ theo ràng buộc",
        ],
        answer: 0,
        explain: "Đó là Atomicity. Đã chạy: sau `ROLLBACK`, cả hai tài khoản về nguyên trạng.",
      },
    },
    {
      id: "pool",
      scene: "pool",
      senior: true,
      title: "Connection pool: to chưa chắc nhanh hơn",
      intro: [
        "**Connection pool (nhóm kết nối dùng lại) giữ sẵn kết nối database để request mượn rồi trả, tránh chi phí mở kết nối cho mỗi lần dùng.**",
        "### Ví dụ: cấu hình pool trong Spring Boot",
        "```text\nspring.datasource.hikari.maximum-pool-size=10",
        "Spring Boot dùng HikariCP, mặc định tối đa **10** kết nối. Request mượn một kết nối, dùng xong trả lại pool.",
        "### Vì sao pool lớn chưa chắc nhanh?",
        "- Với truy vấn bận CPU, database chạy song song được khoảng bằng số lõi CPU của nó; thêm kết nối không tạo thêm lõi.",
        "- **I/O** (đọc, ghi dữ liệu) tạo khoảng chờ, chẳng hạn khi đọc đĩa. Lúc một truy vấn chờ, lõi CPU có thể chạy truy vấn khác, nên số truy vấn hữu ích có thể nhỉnh hơn số lõi.",
        "| Pool so với khả năng database | Điều xảy ra |\n|---|---|\n| Quá nhỏ | Kết nối không đủ, database còn khả năng xử lý nhưng request phải chờ |\n| Vừa đủ | Tận dụng khả năng xử lý song song |\n| Quá lớn | Không tạo thêm CPU hay đĩa, chỉ dồn thêm cạnh tranh lên database |",
        "Hình dung database là ngân hàng có vài quầy, pool là số khách được vào sảnh. Ít khách quá thì quầy bỏ trống; đông hơn không mở thêm quầy, chỉ làm khách chen nhau.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Connection pool giữ kết nối để request dùng lại, vì mở kết nối database tốn chi phí. Spring Boot dùng HikariCP với mức tối đa mặc định là 10. Pool cần đủ để tận dụng CPU và khoảng chờ I/O của database. Tăng quá khả năng xử lý không làm nhanh hơn, mà chỉ tăng cạnh tranh.",
      ],
      predict: {
        question: "Mô phỏng database chạy được 4 truy vấn cùng lúc, 400 request. Tăng pool từ 1 lên 4 kết nối thì tổng thời gian thay đổi thế nào?",
        options: [
          "Gần như không đổi",
          "Nhanh khoảng 4 lần",
          "Nhanh khoảng 2 lần",
          "Chậm đi vì tranh chấp",
        ],
        answer: 1,
        explain: "Pool 1 bắt mọi request xếp hàng sau một kết nối, trong khi database còn 3 chỗ trống. Đã chạy: pool 1 mất khoảng 4900 ms, pool 4 khoảng 1230 ms.",
      },
      widgetTitle: "400 request, mỗi request một truy vấn 10 ms",
      compare: [
        way(
          "Pool quá nhỏ (1 kết nối)",
          `spring.datasource.hikari.maximum-pool-size=1`,
          [
            ask("400 request cùng đến (mô phỏng database chạy được 4 truy vấn cùng lúc)", bad("Đã chạy: mất khoảng **4900 ms**, chỉ khoảng 81 request/giây, request giữa hàng đợi chờ khoảng 2,5 giây.")),
          ],
          "Mọi request xếp hàng chờ một kết nối.",
        ),
        way(
          "Pool vừa đủ rồi pool lớn",
          `maximum-pool-size=4         # gần bằng khả năng song song của database
maximum-pool-size=64        # gấp 16 lần`,
          [
            ask("Pool 4", ok("Đã chạy: khoảng **1230 ms**, 325 request/giây. Nhanh gấp 4 lần pool 1.")),
            ask("Pool 16 và 64", bad("Đã chạy: vẫn khoảng 1200 ms và 330 request/giây. **Không nhanh hơn**, vì database chỉ xử lý 4 truy vấn cùng lúc. Trên database thật, quá nhiều kết nối còn gây tranh chấp và chậm đi.")),
          ],
          "Có một điểm vừa đủ. Vượt qua nó chỉ tốn thêm tài nguyên.",
        ),
      ],
      after: [
        "Đây là mô phỏng nhưng quy luật là thật: HikariCP gợi ý bắt đầu với khoảng `số lõi × 2 + số ổ đĩa` rồi đo. Hệ số `× 2` và phần cộng số ổ đĩa chính là phần \"nhiều hơn số lõi một chút\" để bù thời gian truy vấn chờ I/O. Tổng pool của mọi instance còn phải nhỏ hơn `max_connections` của database.",
      ],
      trap: {
        title: "Chậm thì tăng pool",
        text: "Khi request chậm vì chờ kết nối, tăng pool thường **che** vấn đề thật: truy vấn chậm, transaction giữ kết nối quá lâu (gọi API ngoài bên trong `@Transactional`), hay rò kết nối. Hãy tìm nguyên nhân trước.",
      },
      takeaway: {
        lines: [
          "Bắt đầu pool ở khoảng `số lõi × 2 + số ổ đĩa` rồi đo, và giữ tổng pool mọi instance dưới `max_connections`.",
        ],
      },
      quiz: {
        question: "Database chỉ xử lý song song được khoảng 4 truy vấn. Tăng pool từ 4 lên 64 thì sao?",
        options: [
          "Không nhanh hơn, có thể còn chậm đi vì tranh chấp",
          "Nhanh gấp 16 lần",
          "Nhanh gấp đôi",
          "Database tự mở rộng",
        ],
        answer: 0,
        explain: "Đã chạy (mô phỏng): pool 4 ra khoảng 325 req/s, pool 64 vẫn khoảng 333 req/s.",
      },
    },
    {
      id: "migration",
      scene: "migration",
      title: "Migration schema: đổi bảng khi app đang chạy",
      intro: [
        "**Schema migration (thay đổi cấu trúc bảng có phiên bản) ghi mỗi bước đổi database thành file SQL để các môi trường chạy cùng một lịch sử thay đổi.**",
        "### Ví dụ: thêm cột bằng Flyway thay vì sửa tay",
        "```sql\n-- src/main/resources/db/migration/V2__add_phone.sql\nALTER TABLE orders ADD COLUMN phone text;",
        "**Flyway** là công cụ chạy các file migration trong `src/main/resources/db/migration`. Thay vì gõ `ALTER TABLE` tay trên production hay để Hibernate `ddl-auto=update` tự sửa, thay đổi nằm trong file có phiên bản.",
        "- Sửa tay hoặc tự sửa bảng dễ làm staging và production lệch nhau.",
        "- Không có lịch sử thì khó biết schema hiện tại đã qua những bước nào.",
        "### Quy tắc đặt file và chạy migration",
        "- Tên file là `V{số}__{mô tả}.sql`, có **hai dấu gạch dưới** giữa số và mô tả, ví dụ `V1__create_orders.sql`, `V2__add_phone.sql`.",
        "- Flyway chạy theo thứ tự số, mỗi file versioned (có phiên bản) đúng một lần.",
        "- Bảng `flyway_schema_history` ghi file nào đã chạy, lúc nào, và **checksum** (mã băm nội dung file).",
        "### Cấu hình Spring Boot",
        "```text\nspring.jpa.hibernate.ddl-auto=validate",
        "- Có `flyway-core` trên classpath thì Spring Boot tự chạy migration lúc khởi động, trước khi **JPA** (chuẩn quản lý và ánh xạ đối tượng Java với dữ liệu quan hệ) dùng bảng.",
        "- Hibernate dùng `validate` để kiểm tra entity (đối tượng ánh xạ bảng) khớp schema, không tự sửa bảng.",
        "| Cách quản lý schema | Lịch sử và trách nhiệm |\n|---|---|\n| Gõ `ALTER TABLE` tay hoặc dùng `ddl-auto=update` | Dễ lệch môi trường, không có lịch sử migration chung |\n| Flyway và `ddl-auto=validate` | File có phiên bản đổi schema, Hibernate chỉ kiểm tra |",
        "Schema còn phải thêm cột, đổi tên cột hoặc thêm `NOT NULL` khi app đang chạy, kể cả bảng vài chục triệu dòng. Phần tiếp theo xử lý cách đổi mà code cũ vẫn dùng được.",
        "### Bẫy hay gặp",
        "- **Sửa file đã chạy:** đổi một chữ trong `V2` cũng đổi checksum. Lần khởi động sau Flyway báo checksum mismatch (mã băm không khớp), app không lên; muốn đổi thì thêm `V3`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em dùng Flyway để mỗi thay đổi schema là một file SQL có phiên bản. Flyway chạy theo thứ tự và lưu lịch sử cùng checksum, giúp các môi trường đi cùng một đường. Em không sửa file đã chạy, mà thêm version mới. Trong Spring Boot, Flyway đổi schema trước khi JPA dùng bảng, còn Hibernate dùng ddl-auto=validate để kiểm tra.",
      ],
      trap: {
        title: "Sửa file migration đã chạy",
        text: "File `V2__add_phone.sql` đã chạy trên production thì coi như bất biến. Sửa nó làm checksum lệch và app không khởi động được. Muốn đổi gì thì tạo `V3`.",
      },
      quiz: {
        question: "Đồng nghiệp sửa nội dung file `V2__add_phone.sql` đã chạy trên production để thêm một index. Lần deploy sau chuyện gì xảy ra?",
        options: [
          "Flyway tự chạy lại V2 với nội dung mới",
          "Flyway thấy checksum của V2 khác với `flyway_schema_history`, báo lỗi validate và app không khởi động",
          "Không có gì, Flyway chỉ đọc tên file",
          "Flyway xoá bảng và chạy lại từ V1",
        ],
        answer: 1,
        explain: "Flyway lưu checksum của từng file đã chạy. Thêm index thì tạo `V3__add_phone_index.sql`.",
      },
      parts: [
        {
          id: "migration-expand-contract",
          senior: true,
          title: "Đổi schema không dừng hệ thống: expand và contract",
          intro: [
            "**Expand và contract (mở rộng rồi thu gọn) là cách đổi schema từng bước, giữ code cũ chạy được trong lúc triển khai code mới mà không dừng hệ thống.**",
            "### Ví dụ: đổi phone thành mobile",
            "```sql\n-- Expand: chạy trước khi code mới dùng mobile\nALTER TABLE customers ADD COLUMN mobile text;",
            "**Rolling deploy** (thay dần từng bản chạy) khiến bản cũ và mới cùng dùng một database. Mỗi bản chạy trong ví dụ là một **pod**; migration phải chạy trước khi bản mới lên và vẫn tương thích với code cũ.",
            "### Các bước và điều kiện chuyển bước",
            "| Bước | Việc làm | Điều kiện cần giữ |\n|---|---|---|\n| Expand | Thêm `mobile` cho phép NULL | Pod cũ vẫn chạy được |\n| Ghi cả hai cột | Code mới ghi `phone` và `mobile` ở mọi đường ghi | Pod cũ vẫn chỉ biết `phone` |\n| Backfill (điền dữ liệu cũ) | Chép `phone` sang `mobile` cho dòng chưa có | Chia lô khoảng 1000 dòng mỗi transaction |\n| Chuyển đọc | Cho code đọc `mobile` | Mọi đường ghi đã cập nhật `mobile`, dữ liệu cũ đã đồng bộ lại |\n| Contract | Migration sau xoá `phone` | Không còn pod nào dùng cột cũ |",
            "### Ví dụ: backfill một lô",
            "```sql\nBEGIN;\nUPDATE customers SET mobile = phone\nWHERE id BETWEEN 1 AND 1000 AND mobile IS NULL;\nCOMMIT;",
            "- Chia lô để tránh một câu `UPDATE` khổng lồ giữ khoá rất lâu.",
            "### Ví dụ: thêm NOT NULL trên bảng lớn",
            "```sql\nALTER TABLE orders ALTER COLUMN status SET NOT NULL;",
            "- Nếu chưa có ràng buộc đã kiểm tra chứng minh `status` không NULL, PostgreSQL phải quét cả bảng khi chạy lệnh trên.",
            "- Trong lúc đó, khoá `ACCESS EXCLUSIVE` (khoá độc quyền chặn cả đọc và ghi) khiến các truy vấn khác phải chờ. So hai cách bên dưới để tránh giữ khoá này suốt lần quét.",
            "### Bẫy hay gặp",
            "- **Backfill xong chưa chắc được chuyển đọc:** nếu pod cũ còn ghi `phone`, `mobile` lại lỗi thời. Đợi pod cũ dừng rồi đối chiếu lại hoặc backfill lần nữa trước khi đọc.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Khi rolling deploy, em giữ schema mới tương thích với code cũ vì hai bản cùng chạy. Em thêm cột cho phép NULL, cho code mới ghi cả hai cột rồi backfill theo lô. Em chỉ chuyển đọc sau khi mọi đường ghi cập nhật cột mới và dữ liệu đã được đối chiếu lại. Khi không còn pod nào dùng cột cũ, em mới xoá nó bằng migration sau.",
          ],
          predict: {
            question: "Bảng đã có dòng `status` NULL. Chạy `ADD CONSTRAINT status_nn CHECK (status IS NOT NULL) NOT VALID`, rồi `INSERT` một dòng mới không có `status`. Chuyện gì xảy ra?",
            options: [
              "INSERT thành công, vì `NOT VALID` nghĩa là ràng buộc chưa có hiệu lực",
              "INSERT bị từ chối: `NOT VALID` chỉ bỏ qua dòng **cũ**, dòng mới vẫn bị kiểm tra",
              "Câu `ADD CONSTRAINT` lỗi vì bảng đang có dòng NULL",
              "PostgreSQL tự điền `status` cho dòng mới",
            ],
            answer: 1,
            explain: "Đã chạy trên PGlite (PostgreSQL 18): `ADD CONSTRAINT ... NOT VALID` thành công dù bảng có dòng NULL, còn `INSERT` dòng mới báo `new row for relation \"big\" violates check constraint \"status_nn\"`.",
          },
          widgetTitle: "Thêm NOT NULL cho cột status của bảng lớn",
          compare: [
            way(
              "Một bước",
              `ALTER TABLE orders ADD COLUMN status text NOT NULL;      -- lỗi nếu bảng đã có dòng
    -- hoặc
    ALTER TABLE orders ALTER COLUMN status SET NOT NULL;    -- quét cả bảng`,
              [
                ask("Pod bản cũ vẫn INSERT không có status", bad("Bị từ chối vì vi phạm NOT NULL: rolling deploy làm lỗi mọi đơn hàng đi qua pod cũ.")),
                ask("Bảng 50 triệu dòng", bad("`SET NOT NULL` quét cả bảng dưới khoá `ACCESS EXCLUSIVE`: mọi câu đọc, ghi vào `orders` phải chờ tới khi quét xong.")),
              ],
              "Đúng cú pháp, nhưng khoá bảng lâu và làm vỡ code cũ.",
            ),
            way(
              "Từng bước, mỗi bước một migration",
              `ALTER TABLE orders ADD COLUMN status text;               -- 1. cho phép NULL, code mới ghi
    UPDATE orders SET status = 'OLD'
     WHERE id BETWEEN 1 AND 1000 AND status IS NULL;          -- 2. backfill từng lô
    ALTER TABLE orders ADD CONSTRAINT status_nn
      CHECK (status IS NOT NULL) NOT VALID;                    -- 3. chỉ kiểm tra dòng mới
    ALTER TABLE orders VALIDATE CONSTRAINT status_nn;          -- 4. quét, nhưng không chặn đọc ghi
    ALTER TABLE orders ALTER COLUMN status SET NOT NULL;       -- 5. dùng CHECK đã validate, bỏ qua quét
    ALTER TABLE orders DROP CONSTRAINT status_nn;`,
              [
                ask("Pod bản cũ vẫn INSERT không có status", ok("Bước 1 cho phép NULL nên pod cũ không lỗi. Bước 3 chỉ làm sau khi mọi pod đã ghi `status`.")),
                ask("Bảng 50 triệu dòng", ok("`VALIDATE CONSTRAINT` quét bảng với khoá nhẹ hơn, đọc ghi vẫn chạy. Từ PostgreSQL 12, `SET NOT NULL` thấy CHECK đã validate nên không quét lại.")),
                ask("Chạy thử cả chuỗi", ok("Đã chạy trên PGlite (PostgreSQL 18) với bảng 1000 dòng: cả 6 câu đều thành công theo đúng thứ tự trên.")),
              ],
              "Mỗi bước ngắn, khoá nhẹ, và code cũ lẫn code mới đều chạy được.",
            ),
          ],
          after: [
            "Ví dụ nhỏ cho bước chuyển đọc: quầy cũ vẫn sửa số điện thoại trong **sổ giấy** (`phone`) sau khi số đó đã được chép sang **sổ điện tử** (`mobile`). Ai tra sổ điện tử sẽ thấy số cũ. Đã chạy trên PostgreSQL 17 (Docker), bảng `customers(id, phone)` có hai dòng `0901` và `0902`: thêm cột `mobile`, backfill `mobile = phone`, rồi pod cũ chạy `UPDATE customers SET phone = '0999' WHERE id = 1`. Đối chiếu ra dòng 1 có `phone = 0999` nhưng `mobile = 0901` (lệch), dòng 2 khớp. Sau khi pod cũ dừng, chạy lại `UPDATE customers SET mobile = phone WHERE mobile IS DISTINCT FROM phone` thì cả hai dòng khớp (`0999` và `0902`). Nếu đọc `mobile` ngay sau lần backfill đầu, người dùng thấy `0901` sai.",
            "Một bẫy nữa: `ALTER TABLE` phải chờ có khoá `ACCESS EXCLUSIVE`. Nếu đang có một transaction dài đọc bảng đó, `ALTER` đứng chờ, và mọi câu lệnh mới vào bảng lại xếp hàng **sau** `ALTER`. Một câu DDL tưởng mất 1 ms thành sự cố cả hệ thống.",
            "Cách phòng: chạy `SET lock_timeout = '3s'` trước câu DDL. Không lấy được khoá trong 3 giây thì `ALTER` tự bỏ cuộc, hệ thống chạy tiếp, ta thử lại sau.",
            "Thêm cột có `DEFAULT` là hằng số thì từ PostgreSQL 11 rất nhanh, vì giá trị mặc định chỉ ghi vào metadata, không viết lại từng dòng.",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Rolling deploy → code cũ và mới chạy cùng lúc trên một schema → mỗi migration phải tương thích với code cũ → expand, ghi cả hai cột, backfill theo lô, chỉ đọc cột mới khi mọi đường ghi đã cập nhật nó, rồi mới contract.",
              "Câu DDL trên bảng lớn: đặt `lock_timeout` để không làm cả bảng xếp hàng sau nó.",
            ],
          },
          quiz: {
            question: "Cần thêm `NOT NULL` cho cột của bảng 50 triệu dòng đang chạy. Vì sao nên thêm `CHECK (...) NOT VALID` rồi `VALIDATE CONSTRAINT` thay vì `SET NOT NULL` ngay?",
            options: [
              "Vì `SET NOT NULL` không tồn tại trong PostgreSQL",
              "Vì `SET NOT NULL` quét cả bảng dưới khoá chặn đọc ghi, còn `VALIDATE CONSTRAINT` quét với khoá nhẹ hơn",
              "Vì `NOT VALID` xoá các dòng NULL",
              "Vì CHECK nhanh hơn NOT NULL khi ghi",
            ],
            answer: 1,
            explain: "`NOT VALID` chỉ kiểm tra dòng mới, `VALIDATE` quét dòng cũ mà vẫn cho đọc ghi. Sau đó `SET NOT NULL` (PostgreSQL 12 trở lên) dùng CHECK đã validate nên không quét lại.",
          },
        },
        {
          id: "flyway-in-depth",
          title: "Flyway kỹ hơn: versioned, repeatable, checksum, baseline",
          intro: [
            "**Flyway quản lý lịch sử schema bằng file SQL và checksum (mã băm nội dung), để thay đổi được kiểm soát thay vì để Hibernate tự sửa bảng lúc khởi động.**",
            "### Ví dụ: đổi tên field không tự chuyển dữ liệu",
            "```text\n# Không dùng để tự sửa schema trên production\nspring.jpa.hibernate.ddl-auto=update\n\n# Flyway đổi schema, Hibernate kiểm tra\nspring.jpa.hibernate.ddl-auto=validate",
            "Với `update`, đổi field `phone` thành `mobile` có thể tạo cột `mobile` rỗng, còn dữ liệu vẫn nằm ở `phone`. Hibernate không tự hiểu đây là yêu cầu đổi tên và chuyển dữ liệu.",
            "### Vì sao không dùng update trên production?",
            "- **Không thay migration:** Hibernate thêm bảng, cột còn thiếu nhưng không đảm nhiệm xoá, đổi tên hay chuyển dữ liệu.",
            "- **Không có lịch sử:** không review được DDL (lệnh định nghĩa cấu trúc bảng) trước khi chạy và không biết schema đã qua những bước nào.",
            "- **Phụ thuộc instance khởi động trước:** schema theo code của instance đó, kể cả bản đang thử nghiệm.",
            "### Flyway đổi, Hibernate validate",
            "- Spring Boot chạy Flyway trước khi tạo `EntityManagerFactory` (bộ tạo trình quản lý entity của JPA). Hibernate sau đó chỉ kiểm tra entity khớp bảng.",
            "- Lệch schema được phát hiện lúc deploy, không đợi người dùng gọi API.",
            "Đã chạy thử: các lỗi bên dưới được ghi nhận trên Spring Boot **3.5.16**, Flyway **11.7.2**, H2 **2.3.232**.",
            "Đã chạy thử: log phụ thuộc ghi `Failed to initialize dependency 'flywayInitializer' of LoadTimeWeaverAware bean 'entityManagerFactory'`.",
            "Đã chạy thử: entity có field `customer` nhưng migration thiếu cột thì app không lên, với lỗi `Schema-validation: missing column [customer] in table [orders]`.",
            "| Cấu hình Hibernate | Vai trò | Khi đổi schema |\n|---|---|---|\n| `ddl-auto=update` | Tự thêm bảng, cột còn thiếu | Không tự đổi tên hay chuyển dữ liệu, không có lịch sử migration |\n| `ddl-auto=validate` cùng Flyway | Chỉ kiểm tra entity khớp bảng | Flyway chạy migration trước, lệch thì app không lên |",
            "### Versioned: chạy một lần, không sửa file đã chạy",
            "```sql\n-- V1_5__add_note.sql: version 1.5\nALTER TABLE orders ADD COLUMN note text;",
            "### Repeatable (chạy lặp lại): chạy lại khi checksum đổi",
            "```sql\n-- R__order_view.sql\nCREATE OR REPLACE VIEW order_view AS\nSELECT id FROM orders;",
            "| Loại file | Version | Khi nào chạy | Phù hợp |\n|---|---|---|---|\n| Versioned, ví dụ `V1__init.sql` | Có; `V1_5__add_note.sql` là 1.5 | Đúng một lần, theo thứ tự version | Thay đổi schema có phiên bản |\n| Repeatable, ví dụ `R__order_view.sql` | Không có | Mỗi khi checksum đổi, luôn sau versioned | View, function, procedure viết bằng `CREATE OR REPLACE` |",
            "### Lịch sử chạy nằm ở đâu?",
            "- `flyway_schema_history` ghi `installed_rank`, `version`, `description`, `type`, `script`, `checksum`, `success` cho mỗi lần chạy.",
            "Đã chạy thử: lần đầu ghi `V1__init.sql` với checksum `1918092529`, `V2__add_phone.sql` với `-1786254073`, `R__order_view.sql` với `1063878267`.",
            "### Bẫy hay gặp",
            "- **Tên thiếu một dấu gạch dưới:** tên chuẩn là `V{số}__mô_tả.sql`, có hai dấu gạch dưới giữa version và mô tả.",
            "Đã chạy thử: `V2_add_phone.sql` bị bỏ qua im lặng, không chạy, không ghi history và không có cảnh báo.",
            "```text\nspring.flyway.validate-migration-naming=true",
            "Đã chạy thử: bật kiểm tra tên thì app dừng với `Invalid versioned migration name format: V2_add_phone.sql (could not recognise version number 2_add_phone)`.",
            "Phần dưới so cách gỡ khi sửa nhầm file đã chạy, rồi cách bắt đầu với database cũ chưa có Flyway.",
          ],
          predict: {
            question: "`R__order_view.sql` đã chạy. Bạn sửa nó để view có thêm cột `phone`, rồi khởi động lại app. Flyway làm gì?",
            options: [
              "Báo checksum mismatch giống file V, app không lên",
              "Chạy lại file R và thêm một dòng mới vào `flyway_schema_history`",
              "Bỏ qua, vì file R chỉ chạy một lần",
              "Xoá view cũ rồi chạy lại toàn bộ migration",
            ],
            answer: 1,
            explain: "Đã chạy: history có thêm dòng `installed_rank=4`, `script=R__order_view.sql`, checksum mới `107729219` (dòng cũ `1063878267` vẫn giữ). Checksum đổi là tín hiệu chạy lại với file R, nhưng là lỗi với file V.",
          },
          widgetTitle: "Lỡ thêm index vào V2 đã chạy",
          compare: [
            way(
              "Sửa thẳng V2 đã chạy",
              `-- V2__add_phone.sql (đã chạy trên production)
alter table orders add column phone varchar(20);
create index idx_phone on orders(phone);   -- thêm vào sau`,
              [
                ask("Khởi động lại app", bad("Đã chạy: `FlywayValidateException: Validate failed: Migrations have failed validation` / `Migration checksum mismatch for migration version 2` / `-> Applied to database : -1786254073` / `-> Resolved locally    : -411657772` / `Either revert the changes to the migration, or run repair to update the schema history.` App không lên.")),
                ask("Chạy `repair` cho app lên", bad("`repair` chỉ ghi checksum mới vào history cho khớp file, không chạy lại V2. Database cũ không có index, database dựng mới thì có: các môi trường lệch nhau mà không ai biết.")),
              ],
              "File đã chạy là lịch sử, sửa nó là viết lại lịch sử.",
            ),
            way(
              "Trả V2 về như cũ, thêm V3",
              `-- V2__add_phone.sql: giữ nguyên như lúc đã chạy
-- V3__add_phone_index.sql
create index idx_phone on orders(phone);`,
              [
                ask("Khởi động lại app", ok("Checksum V2 khớp, Flyway chạy V3 và ghi thêm một dòng history.")),
                ask("Dựng database mới cho môi trường test", ok("Chạy V1, V2, V3 theo thứ tự, ra đúng schema như production.")),
              ],
              "Mọi thay đổi là một file mới, mọi môi trường đi cùng một con đường.",
            ),
          ],
          after: [
            "**`repair` dùng khi nào**: dọn dòng `success = false` sau khi một migration lỗi giữa chừng trên database không chạy DDL trong transaction (MySQL), sau khi đã sửa tay phần dở dang; hoặc khi thay đổi chỉ là comment, khoảng trắng mà chắc chắn không đổi kết quả. Không dùng `repair` để hợp thức hoá một thay đổi schema thật.",
            "**Baseline cho database đã có sẵn**: Đã chạy: database có bảng mà chưa có history thì Flyway từ chối: `Found non-empty schema(s) \"PUBLIC\" but no schema history table. Use baseline() or set baselineOnMigrate to true to initialize the schema history table.` Đặt `spring.flyway.baseline-on-migrate=true` và `spring.flyway.baseline-version=1` thì history ghi dòng `<< Flyway Baseline >>` (type `BASELINE`, version 1) và chỉ chạy từ V2. Nên làm `V1__init.sql` từ bản dump schema hiện tại để database mới vẫn dựng được từ đầu.",
            "**Out-of-order**: V2 đã chạy, rồi một nhánh khác merge vào `V1_5__add_note.sql`. Đã chạy: `Validate failed: Migrations have failed validation` / `Detected resolved migration not applied to database: 1.5.` / `To allow executing this migration, set -outOfOrder=true.` Với `spring.flyway.out-of-order=true` thì V1.5 chạy (`installed_rank=5`) kèm cảnh báo `outOfOrder mode is active. Migration of schema \"PUBLIC\" may not be reproducible.` Cách sạch hơn là đổi số file thành V3 trước khi merge; nhiều team đặt version theo thời gian (`V20261124_1015__...`) để hai nhánh ít khi trùng số.",
          ],
          takeaway: {
            lines: [
              "Production: Flyway đổi schema, `ddl-auto=validate` chỉ kiểm tra. Không `update`, không `create-drop`.",
              "File V chạy một lần và bất biến; file R chạy lại khi checksum đổi. Tên phải có `__`.",
              "Database cũ: baseline. Sửa nhầm file đã chạy: trả lại và thêm file mới, `repair` chỉ cho trường hợp đặc biệt.",
            ],
          },
          trap: {
            title: "Một dấu gạch dưới",
            text: "`V3_add_email.sql` không lỗi, không cảnh báo, chỉ đơn giản là không bao giờ chạy. Cột thiếu chỉ lộ ra khi `ddl-auto=validate` hay một câu SQL hỏng. Bật `spring.flyway.validate-migration-naming=true` để tên sai làm app dừng ngay.",
          },
          quiz: {
            question: "Production đã có 40 bảng tạo tay, chưa từng dùng Flyway. Lần đầu thêm Flyway với `V1__init.sql` (schema hiện tại) và `V2__add_phone.sql`. Cần làm gì để app khởi động được?",
            options: [
              "Không cần gì, Flyway tự nhận ra V1 đã có",
              "Baseline ở version 1 (`baseline-on-migrate=true`, `baseline-version=1`) để Flyway coi V1 là đã có và chỉ chạy V2",
              "Xoá database rồi chạy lại từ V1",
              "Đặt `ddl-auto=update` một lần",
            ],
            answer: 1,
            explain: "Đã chạy: không baseline thì Flyway báo `Found non-empty schema(s) \"PUBLIC\" but no schema history table`. Có baseline thì history ghi `<< Flyway Baseline >>` version 1 rồi chạy V2.",
          },
        },
        {
          id: "two-datasources",
          title: "Hai datasource trong một app Spring Boot",
          intro: [
            "**Hai datasource là hai bộ kết nối và quản lý JPA riêng trong cùng app, để giao dịch orders và báo cáo reports đi đúng database của mình.**",
            "**Auto-configuration** (tự cấu hình) của Flyway và JPA thuận tiện khi có một database. Khi có hai database, cấu hình tự động chọn một `DataSource` là ứng viên duy nhất hoặc bean `@Primary`; bộ còn lại phải tự khai.",
            "### Ví dụ: khai DataSource chính",
            "```java\n@Bean\n@Primary\n@ConfigurationProperties(\"app.datasource.orders\")\nDataSource ordersDs() {\n    return DataSourceBuilder.create().build();\n}",
            "- `DataSource` cung cấp kết nối database. Với HikariCP trong app Spring Boot này, `DataSourceBuilder.create().build()` tạo `HikariDataSource`, rồi Spring bind (gán) property vào nó.",
            "- `@Primary` đánh dấu bộ chính: inject `DataSource`, `EntityManagerFactory` hoặc dùng `@Transactional` không ghi tên thì chọn bộ này.",
            "### Mỗi database cần đủ bộ",
            "| Thành phần | orders: giao dịch | reports: báo cáo |\n|---|---|---|\n| `DataSource` | `ordersDs`, property `app.datasource.orders` | `reportsDs`, property `app.datasource.reports` |\n| `EntityManagerFactory` | `ordersEmf`, package `com.shop.orders` | `reportsEmf`, package `com.shop.reports` |\n| `TransactionManager` | `ordersTx`, bộ chính | `reportsTx`, chỉ rõ khi dùng |\n| Flyway | Thư mục `db/orders`, history ở database orders | Thư mục `db/reports`, history ở database reports |",
            "- `EntityManagerFactory` (EMF) phải trỏ đúng datasource và quét đúng package entity, chẳng hạn `builder.dataSource(ds).packages(\"com.shop.orders\")`.",
            "- `TransactionManager` (bộ quản lý transaction) riêng dùng `new JpaTransactionManager(ordersEmf)` cho database orders.",
            "### Nối repository với đúng bộ JPA",
            "```java\n@Configuration\n@EnableJpaRepositories(\n    basePackages = \"com.shop.orders\",\n    entityManagerFactoryRef = \"ordersEmf\",\n    transactionManagerRef = \"ordersTx\"\n)\nclass OrdersRepositoryConfig {\n}",
            "- `basePackages` chọn package repository; hai thuộc tính còn lại nối chúng với đúng EMF và transaction manager.",
            "### Flyway chạy trước Hibernate validate",
            "```java\n@Bean(initMethod = \"migrate\")\nFlyway ordersFlyway(@Qualifier(\"ordersDs\") DataSource ds) {\n    return Flyway.configure()\n        .dataSource(ds)\n        .locations(\"classpath:db/orders\")\n        .load();\n}",
            "- Tự khai bean `Flyway` làm auto-configuration của Flyway lùi lại. `@Bean(initMethod = \"migrate\")` chủ động chạy migration cho từng database.",
            "- Đặt `@DependsOn(\"ordersFlyway\")` trên bean `ordersEmf`, và tương tự cho reports, để bảng có trước khi Hibernate validate.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Với hai database, em khai riêng DataSource, Flyway, EntityManagerFactory và TransactionManager cho mỗi bên. Em nối từng package repository với đúng EMF và transaction manager bằng EnableJpaRepositories. Bộ chính được đánh dấu Primary để chỗ không ghi tên chọn đúng mặc định. Mỗi Flyway chạy thư mục migration riêng, và EMF phụ thuộc Flyway để Hibernate chỉ validate sau khi bảng đã có.",
          ],
          predict: {
            question: "Bạn khai `app.datasource.reports.url=jdbc:h2:mem:reportsdb` (giống cách viết `spring.datasource.url`) cho DataSource tạo bằng `DataSourceBuilder.create()` và `@ConfigurationProperties(\"app.datasource.reports\")`. App khởi động thế nào?",
            options: [
              "Bình thường, `url` là tên chuẩn",
              "Lỗi: HikariDataSource không có thuộc tính `url`, cần `jdbc-url`",
              "Spring dùng luôn `spring.datasource.url`",
              "Spring tự tạo H2 in-memory mặc định",
            ],
            answer: 1,
            explain: "Đã chạy: `java.lang.IllegalArgumentException: dataSource or dataSourceClassName or jdbcUrl is required.` Property được bind thẳng vào `HikariDataSource`, mà Hikari gọi là `jdbcUrl`.",
          },
          widgetTitle: "Cấu hình database thứ hai",
          compare: [
            way(
              "Viết `url` như spring.datasource",
              `app:
  datasource:
    orders:
      url: jdbc:h2:mem:ordersdb
    reports:
      url: jdbc:h2:mem:reportsdb`,
              [
                ask("Khởi động app", bad("Đã chạy: `Error creating bean with name 'reportsFlyway' ...: dataSource or dataSourceClassName or jdbcUrl is required.`")),
              ],
              "`spring.datasource.url` đi qua `DataSourceProperties` của Spring Boot; tự bind vào Hikari thì phải dùng tên của Hikari.",
            ),
            way(
              "Đủ bộ cho mỗi database",
              `app.datasource.orders.jdbc-url: jdbc:h2:mem:ordersdb
app.datasource.reports.jdbc-url: jdbc:h2:mem:reportsdb

@Configuration
@EnableJpaRepositories(basePackages = "com.shop.orders",
    entityManagerFactoryRef = "ordersEmf", transactionManagerRef = "ordersTx")
class OrdersDbConfig {
  @Bean @Primary
  @ConfigurationProperties("app.datasource.orders")
  DataSource ordersDs() { return DataSourceBuilder.create().build(); }

  @Bean(initMethod = "migrate")
  Flyway ordersFlyway(@Qualifier("ordersDs") DataSource ds) {
    return Flyway.configure().dataSource(ds).locations("classpath:db/orders").load();
  }

  @Bean @Primary @DependsOn("ordersFlyway")
  LocalContainerEntityManagerFactoryBean ordersEmf(EntityManagerFactoryBuilder b,
                                                   @Qualifier("ordersDs") DataSource ds) {
    return b.dataSource(ds).packages("com.shop.orders").persistenceUnit("orders")
        .properties(Map.of("hibernate.hbm2ddl.auto", "validate")).build();
  }

  @Bean @Primary
  PlatformTransactionManager ordersTx(@Qualifier("ordersEmf") EntityManagerFactory emf) {
    return new JpaTransactionManager(emf);
  }
}
// ReportsDbConfig: giống hệt với tên reports*, package com.shop.reports, không có @Primary`,
              [
                ask("Khởi động app", ok("Đã chạy: mỗi Flyway chạy migration của mình, Hibernate validate cả hai bên rồi app lên.")),
                ask("Lưu một `Order` và một `DailyReport`", ok("Đã chạy: `ordersDs` có bảng `[ORDERS, flyway_schema_history]`, `reportsDs` có `[DAILY_REPORT, flyway_schema_history]`, mỗi bên đếm được 1 dòng. Mỗi repository ghi đúng database của mình.")),
              ],
              "Mỗi database có đủ DataSource, Flyway, EMF và transaction manager của riêng nó.",
            ),
          ],
          after: [
            "Muốn giữ tên `url` quen thuộc thì khai thêm bean `DataSourceProperties` với `@ConfigurationProperties` rồi tạo DataSource bằng `properties.initializeDataSourceBuilder().build()`; lớp này hiểu `url` và đổi sang `jdbcUrl` cho Hikari.",
            "Hai database là hai transaction riêng. Không có `@Transactional` nào bao trọn cả hai; cần đồng bộ thì dùng outbox hoặc saga, hiếm khi dùng XA.",
          ],
          takeaway: {
            lines: [
              "Mỗi database một bộ: DataSource, Flyway, EntityManagerFactory, TransactionManager, nối bằng `@EnableJpaRepositories`.",
              "`@Primary` cho bộ chính; service của bộ phụ ghi rõ `@Transactional(\"reportsTx\")`.",
            ],
          },
          trap: {
            title: "`@Transactional` không ghi tên ở service của database phụ",
            text: "Nó mở transaction trên transaction manager `@Primary`, tức database `orders`. Các lệnh ghi vào `reports` trong method đó không nằm chung transaction ấy, nên lỗi giữa chừng không rollback được phần đã ghi vào `reports`.",
          },
          quiz: {
            question: "Service báo cáo có `@Transactional` không tham số và gọi `reportRepo.save(...)` hai lần. Transaction của method đó chạy trên database nào?",
            options: [
              "`reports`, vì repository thuộc database đó",
              "`orders`: `@Transactional` không ghi tên dùng transaction manager `@Primary`, nên hai lần save vào `reports` không được bọc chung",
              "Cả hai database qua XA tự động",
              "Spring báo lỗi vì có hai transaction manager",
            ],
            answer: 1,
            explain: "Transaction manager được chọn theo tên trong `@Transactional`, không theo repository được gọi. Ghi `@Transactional(\"reportsTx\")` cho service của database phụ.",
          },
        },
        {
          id: "migration-switch-read",
          senior: true,
          title: "Chuyển đọc sang cột mới khi nào là an toàn",
          intro: [
            "**Chuyển đọc sang cột mới là đổi nguồn dữ liệu mà code đọc, chỉ an toàn khi cột mới đã đồng bộ và không còn đường ghi nào làm nó lỗi thời.**",
            "### Ví dụ: backfill xong nhưng pod cũ vẫn ghi",
            "```sql\n-- Backfill: chép dữ liệu cũ sang cột mới\nUPDATE customers SET mobile = phone;\n\n-- Pod cũ chỉ sửa phone sau lần chép\nUPDATE customers SET phone = '0999' WHERE id = 1;",
            "**Writer** là bất kỳ đường ghi dữ liệu nào, gồm cả pod cũ. **Backfill** là điền dữ liệu cũ vào cột mới; chạy xong không ngăn writer cũ sửa riêng `phone`.",
            "| Thời điểm | Việc xảy ra | Hệ quả |\n|---|---|---|\n| 10:00 | Backfill `phone` sang `mobile` xong | Hai cột khớp ở thời điểm chép |\n| 10:00 đến 10:20 | Pod cũ vẫn `UPDATE ... SET phone = ...` | Số bị sửa trong khoảng 20 phút có `mobile` cũ |\n| 10:05 | Bật code đọc `mobile` khi pod cũ còn chạy | Người dùng đọc giá trị cũ của số đã bị sửa |",
            "### Cách 1: mọi writer ghi cả hai cột",
            "```sql\nUPDATE customers\nSET phone = '0999', mobile = '0999'\nWHERE id = 1;",
            "- Sửa cả code cũ để không còn writer chỉ biết `phone`, hoặc dùng **trigger** (đoạn xử lý database tự chạy khi dữ liệu đổi) copy `phone` sang `mobile` cho pod cũ.",
            "### Cách 2: đợi writer cũ dừng rồi đồng bộ lại",
            "```sql\n-- Chỉ chạy bước đối chiếu cuối sau khi pod cũ đã dừng\nUPDATE customers SET mobile = phone\nWHERE mobile IS DISTINCT FROM phone;",
            "| Cách | Điều kiện an toàn |\n|---|---|\n| Mọi writer ghi cả hai cột | Code cũ cũng được sửa hoặc có trigger đồng bộ |\n| Đợi writer cũ dừng | Không còn pod cũ, rồi đối chiếu và cập nhật lại |",
            "### Kiểm tra trước khi chuyển đọc",
            "```sql\nSELECT count(*)\nFROM customers\nWHERE mobile IS DISTINCT FROM phone;",
            "- Số dòng lệch phải bằng **0** trước khi chuyển, đồng thời mọi writer còn chạy phải cập nhật cột mới.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Em không chuyển đọc chỉ vì backfill đã xong, vì pod cũ có thể tiếp tục sửa riêng cột cũ. Một cách là cho mọi writer ghi cả hai cột, bằng sửa code cũ hoặc dùng trigger đồng bộ. Cách khác là đợi writer cũ dừng rồi đối chiếu và cập nhật lại. Trước khi chuyển đọc, số dòng hai cột lệch nhau phải về 0 và không còn writer làm cột mới lỗi thời.",
          ],
          quiz: {
            question: "Backfill `mobile = phone` đã xong, nhưng pod cũ vẫn chỉ ghi `phone`. Khi nào được cho code đọc từ `mobile`?",
            options: [
              "Ngay sau backfill, vì dữ liệu đã được chép",
              "Khi mọi đường ghi cập nhật `mobile` (hoặc pod cũ đã dừng) và số dòng `mobile IS DISTINCT FROM phone` đã về 0",
              "Khi xoá cột `phone`",
              "Không bao giờ, phải dừng cả hệ thống",
            ],
            answer: 1,
            explain: "Đã chạy: sau backfill, một UPDATE phone từ pod cũ làm dòng 1 lệch (0999 so với 0901); chỉ sau khi đồng bộ lại mới khớp. Giả định: có cách xác định hết pod cũ hoặc có trigger đồng bộ.",
          },
        },
      ],
    },
    {
      id: "bang-nho",
      scene: "bang-nho",
      title: "Bảng nhớ: ACID, replication, migration",
      intro: [
        "**Bảng nhớ gom các khái niệm database hay gặp trong phỏng vấn để bạn ôn nhanh cách trả lời.**",
        "- Bấm từng dòng để xem câu nên nói.",
      ],
      widgetTitle: "Database trong thực tế",
      cheat: [
        { name: "ACID", one: "Bốn bảo đảm của transaction.", say: "Atomicity làm trọn hoặc không làm gì. Consistency giữ dữ liệu hợp lệ theo ràng buộc. Isolation các transaction đồng thời không thấy dở dang của nhau theo mức cô lập. Durability commit rồi thì không mất dù sập nguồn." },
        { name: "Replication và độ trễ", one: "Bản sao đọc, có thể chậm.", say: "Read replica chia tải đọc nhưng sao chép có độ trễ. Vừa ghi xong rồi đọc từ replica có thể thấy dữ liệu cũ, nên việc đọc ngay sau ghi cần đọc từ master (read-your-writes)." },
        { name: "Partition và shard", one: "Chia nhỏ dữ liệu.", say: "Partition chia một bảng lớn thành nhiều phần trong cùng database, ví dụ theo ngày. Sharding chia dữ liệu ra nhiều database theo khoá. Em chỉ shard khi một node không còn chịu nổi vì nó làm phức tạp truy vấn chéo và transaction." },
        { name: "Migration schema", one: "Đổi schema có phiên bản.", say: "Em dùng Flyway hay Liquibase: mỗi thay đổi là một script có phiên bản, chạy theo thứ tự trong CI. Không sửa script đã chạy, tạo script mới. Đổi nguy hiểm thì làm nhiều bước: thêm cột, ghi hai nơi, chuyển dữ liệu, rồi mới xoá cột cũ." },
        { name: "Index", one: "Tăng tốc đọc, tốn ghi.", say: "Index tăng tốc truy vấn nhưng làm chậm ghi và tốn chỗ. Em dùng EXPLAIN để kiểm tra, và đặt index theo các truy vấn thật chứ không đặt mọi cột." },
      ],
      quiz: {
        question: "Bạn ghi một đơn hàng rồi ngay lập tức đọc lại từ read replica nhưng không thấy. Nguyên nhân thường gặp?",
        options: [
          "Độ trễ sao chép: replica chưa nhận được bản ghi mới",
          "Đơn hàng bị mất",
          "Transaction bị rollback",
          "Index bị hỏng",
        ],
        answer: 0,
        explain: "Replication thường bất đồng bộ. Đọc ngay sau khi ghi nên đọc từ master hoặc chờ replica bắt kịp.",
      },
    },
  ],
  cards: [
    { q: "Chuẩn hoá giải quyết vấn đề gì?", a: "Tránh lưu cùng một thông tin ở nhiều nơi gây mâu thuẫn (update anomaly). Tách bảng, nối bằng khoá ngoại. Chỉ phi chuẩn hoá có chủ đích khi đo được JOIN là điểm nghẽn." },
    { q: "1NF, 2NF, 3NF nhớ thế nào?", a: "A phụ thuộc B nghĩa là biết B suy ra A. 1NF mỗi ô một giá trị. 2NF mỗi cột phụ thuộc cả khoá chính, không chỉ một phần của khoá nhiều cột. 3NF cột thường không phụ thuộc vào cột thường khác." },
    { q: "Vì sao đặt ràng buộc ở database?", a: "Là chốt chặn cuối cho mọi đường ghi (nhiều dịch vụ, script, race giữa hai request). UNIQUE, FOREIGN KEY, CHECK, NOT NULL. synchronized chỉ chặn trong một JVM." },
    { q: "Atomicity trong ACID là gì?", a: "Mọi bước trong transaction cùng có hiệu lực (COMMIT) hoặc cùng bị huỷ (ROLLBACK). Không có transaction thì chuyển tiền làm dở sẽ làm biến mất tiền." },
    { q: "Pool kết nối to hơn có nhanh hơn không?", a: "Không nếu database chỉ chạy song song được ít truy vấn. Khoảng số lõi x 2 + số ổ đĩa rồi đo. Chậm thì tìm truy vấn chậm hay transaction giữ kết nối lâu, đừng chỉ tăng pool." },
    { q: "Đổi schema khi rolling deploy thế nào?", a: "Migration (Flyway V{n}__mô_tả.sql, không sửa file đã chạy) chạy trước bản mới và phải tương thích với code cũ: expand (thêm cột cho phép NULL), ghi cả hai cột từ mọi writer, backfill theo lô, chỉ chuyển đọc khi không còn writer cũ và dữ liệu đã đối chiếu lại, rồi contract. NOT NULL trên bảng lớn: CHECK NOT VALID, VALIDATE, rồi SET NOT NULL. Đặt lock_timeout cho DDL." },
    { q: "Vì sao đọc từ replica có thể thấy dữ liệu cũ?", a: "Sao chép bất đồng bộ có độ trễ. Đọc ngay sau ghi thì đọc từ master (read-your-writes)." },
  ],
  modelAnswer:
    "Em chuẩn hoá schema để mỗi thông tin chỉ có một nơi, tránh mâu thuẫn khi cập nhật, và chỉ phi chuẩn hoá khi đo được JOIN là điểm nghẽn. Em đặt UNIQUE, FOREIGN KEY, CHECK ở database vì đó là chốt chặn cuối cho mọi đường ghi, kể cả khi hai request chạy cùng lúc. Em gom các bước liên quan vào một transaction để làm trọn hoặc không làm gì. Với connection pool em chọn cỡ gần khả năng song song của database rồi đo, vì pool quá lớn không nhanh hơn mà chỉ gây tranh chấp. Đọc ngay sau ghi thì em đọc từ master vì replica có độ trễ.",
};
