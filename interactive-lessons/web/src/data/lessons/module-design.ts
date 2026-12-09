import type { Lesson } from "../types";

// The product module below was built and run as a scratch Spring Boot 3.5.16 app on Java 21 with H2 (MODE=PostgreSQL) and
// Flyway: one V1 migration (categories, products, unique SKU, CHECK, two composite indexes, soft delete, audit columns),
// entity + repository + mapper + service (@Transactional) + controller + @RestControllerAdvice with ProblemDetail.
// Five MockMvc tests passed (201 + Location, 400 field errors, 409 duplicate SKU, 404 category, soft delete hides row),
// and curl was run against the running app; the outputs quoted here are trimmed from those runs.
// The Mermaid sequence text is shown as a sketch to draw, it was not rendered here.
export const moduleDesign: Lesson = {
  slug: "module-design",
  crumb: "Thiết kế một module",
  videoDir: "/videos/module-design",
  videoVersion: "0",
  scenes: [],
  title: "Thiết kế một module từ DB tới framework: Quản lý sản phẩm",
  subtitle:
    "Làm rõ yêu cầu, thiết kế bảng và index, API và DTO, các lớp Spring, vẽ sequence diagram cho luồng tạo sản phẩm, rồi test và trả lời trong 2 phút.",
  openingQuiz: {
    question: "Được giao làm module Quản lý sản phẩm. Việc đầu tiên nên làm là gì?",
    options: [
      "Tạo ngay entity `Product` và bật `ddl-auto: update`",
      "Hỏi lại yêu cầu: ai dùng, những trường nào, lọc và sắp xếp theo gì, xoá là xoá hẳn hay ẩn, số lượng bản ghi khoảng bao nhiêu",
      "Viết controller trước để frontend có API gọi",
      "Chọn microservice hay monolith",
    ],
    answer: 1,
    explain:
      "Thiết kế DB và API phụ thuộc vào câu trả lời: cột nào cần index, xoá mềm hay cứng, SKU có duy nhất không. Hỏi trước 5 phút tiết kiệm cả tuần sửa schema.",
  },
  roadmap: [
    "Chặng 1: làm rõ yêu cầu, rồi thiết kế bảng products và categories (khoá, ràng buộc, index, soft delete, audit, Flyway).",
    "Chặng 2: API REST với DTO, validation, mã lỗi, phân trang; các lớp Spring và transaction đặt ở service.",
    "Chặng 3: vẽ sequence diagram cho luồng tạo sản phẩm, viết test, và cách kể lại cả module trong 2 phút.",
  ],
  sections: [
    {
      id: "requirements",
      title: "Phần 1: Làm rõ yêu cầu trước khi vẽ bảng",
      intro: [
        "**Làm rõ yêu cầu là hỏi những điểm quyết định thiết kế, để chọn đúng dữ liệu, API (giao diện trao đổi giữa các phần mềm) và cách xử lý trước khi viết code.**",
        "Câu hỏi phỏng vấn: 'Làm module Quản lý sản phẩm từ thiết kế DB (cơ sở dữ liệu) đến framework (khung phát triển ứng dụng) thế nào? Có vẽ sequence diagram (sơ đồ tuần tự) không, thể hiện gì?'. Người hỏi muốn nghe **thứ tự suy nghĩ**, không chỉ một đoạn code.",
        "Thứ tự trình bày: yêu cầu, dữ liệu, API, các lớp, luồng xử lý, test.",
        "### Hỏi gì, và câu trả lời đổi thiết kế ra sao?",
        "| Cần hỏi | Quyết định thiết kế |\n|---|---|\n| Chỉ admin nội bộ dùng, hay cả khách xem danh mục? | Khách xem thì đọc nhiều hơn ghi rất nhiều, cần nghĩ tới cache (bộ nhớ đệm) và index (chỉ mục). |\n| Trường nào bắt buộc: SKU, tên, giá, tồn kho, danh mục? SKU có duy nhất không? | SKU (mã sản phẩm) duy nhất thì phải có ràng buộc `UNIQUE` ở DB. |\n| Lọc theo danh mục, trạng thái, khoảng giá? Sắp xếp mới nhất trước? | Chọn index theo điều kiện lọc và thứ tự sắp xếp. |\n| Xoá hẳn hay chỉ ẩn? | Sản phẩm đã nằm trong đơn hàng cũ thì không xoá hẳn; thường dùng soft delete (xoá mềm). |\n| Vài nghìn hay vài triệu sản phẩm? | Chọn offset pagination (phân trang theo số dòng bỏ qua) hay cursor pagination (phân trang theo mốc), cân nhắc full text search (tìm kiếm toàn văn). |\n| Ai sửa gì, có cần lịch sử không? | Cần audit (ghi dấu thay đổi) thì thêm `created_by`, `updated_at`, có khi cần cả bảng lịch sử. |",
        "### Phạm vi chốt cho bài này",
        "- **CRUD** (tạo, đọc, sửa, xoá) sản phẩm, mỗi sản phẩm thuộc một danh mục.",
        "- SKU duy nhất.",
        "- Lọc theo danh mục, sắp xếp theo giá hoặc ngày tạo.",
        "- Xoá mềm thay vì xoá hẳn.",
        "### Bẫy hay gặp",
        "- **Nhảy ngay vào `@Entity`**: chưa biết yêu cầu thì chưa có cơ sở chọn cột, ràng buộc và index.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Trước tiên em hỏi ai dùng, trường nào bắt buộc, SKU có duy nhất không, người dùng lọc và sắp xếp theo gì. Em hỏi thêm cách xoá, quy mô và nhu cầu lưu lịch sử vì chúng quyết định schema, index và kiểu phân trang. Với bài này, em chốt CRUD sản phẩm thuộc một danh mục, SKU duy nhất, lọc theo danh mục, sắp xếp theo giá hoặc ngày tạo và xoá mềm. Sau đó em trình bày lần lượt dữ liệu, API, các lớp, luồng xử lý bằng sequence diagram và test.",
      ],
      cheat: [
        { name: "SKU duy nhất?", one: "Có thì thêm UNIQUE ở DB, không chỉ kiểm tra ở code", say: "Em hỏi SKU có duy nhất không, vì nếu có em đặt ràng buộc UNIQUE ở database, kiểm tra ở code chỉ để trả lỗi đẹp." },
        { name: "Lọc, sắp xếp theo gì?", one: "Quyết định index", say: "Em hỏi người dùng lọc và sắp xếp theo cột nào, vì index được chọn theo đúng các truy vấn đó." },
        { name: "Xoá hẳn hay ẩn?", one: "Đơn cũ còn tham chiếu thì soft delete", say: "Sản phẩm đã có trong đơn hàng thì không xoá hẳn, em dùng cờ deleted và lọc nó ra ở truy vấn." },
        { name: "Bao nhiêu bản ghi?", one: "Quyết định offset hay cursor, có cần search engine", say: "Vài nghìn bản ghi thì offset là đủ, vài triệu và cuộn vô tận thì em nghĩ tới cursor và có thể là Elasticsearch." },
      ],
      takeaway: {
        lines: ["Mỗi câu hỏi lại gắn với một quyết định thiết kế cụ thể: UNIQUE, index, soft delete, kiểu phân trang.", "Nói ra phạm vi đã chốt trước khi thiết kế, để người phỏng vấn biết em đang giải bài nào."],
      },
      trap: {
        title: "Hỏi cho có",
        text: "Đừng hỏi những câu không đổi được gì ('dùng màu gì cho nút'). Mỗi câu hỏi nên dẫn tới một lựa chọn trong schema hoặc API, và nói luôn câu trả lời đó sẽ đổi gì.",
      },
      quiz: {
        question: "Vì sao câu 'người dùng lọc và sắp xếp sản phẩm theo gì?' quan trọng khi thiết kế DB?",
        options: ["Vì nó quyết định tên bảng", "Vì index được chọn theo các truy vấn lọc và sắp xếp thực tế", "Vì nó quyết định dùng Java hay Kotlin", "Không quan trọng, index thêm sau là được"],
        answer: 1,
        explain: "Index phục vụ truy vấn. Biết trước WHERE và ORDER BY nào hay chạy thì chọn được index ghép đúng thứ tự cột ngay từ migration đầu tiên.",
      },
    },
    {
      id: "db-schema",
      title: "Phần 2: Thiết kế DB cho products và categories",
      intro: [
        "**Schema (cấu trúc bảng và ràng buộc) biến yêu cầu thành dữ liệu có tổ chức, để DB giữ đúng quan hệ và chặn dữ liệu sai.**",
        "Phần này áp dụng vào module sản phẩm; lý thuyết chuẩn hoá, khoá thay thế và expand/contract (mở rộng rồi thu gọn schema) đã có ở bài **Schema, Constraint, Pool** (`db-design`).",
        "### Ví dụ: mỗi sản phẩm thuộc đúng một danh mục",
        "```sql\nCREATE TABLE categories (\n    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY\n);\nCREATE TABLE products (\n    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,\n    sku VARCHAR(40) NOT NULL UNIQUE,\n    price NUMERIC(15,2) NOT NULL CHECK (price >= 0),\n    stock INT NOT NULL CHECK (stock >= 0),\n    category_id BIGINT NOT NULL REFERENCES categories(id)\n);",
        "Ví dụ chỉ giữ các cột cần để thấy ràng buộc. Một danh mục có nhiều sản phẩm; `products.category_id` là khoá ngoại `NOT NULL` trỏ tới `categories.id`.",
        "### Chọn khoá và kiểu dữ liệu",
        "| Thành phần | Chọn gì | Vì sao |\n|---|---|---|\n| Khoá chính | `id BIGINT` tự tăng, là khoá thay thế | Không phụ thuộc vào mã nghiệp vụ. |\n| SKU | Khoá tự nhiên, đặt `UNIQUE` | SKU có thể đổi nên không dùng làm khoá chính. |\n| Tiền | `NUMERIC(15,2)` ở DB, `BigDecimal` ở Java | Không dùng `double` cho giá tiền. |",
        "- **Ràng buộc ở DB**: `NOT NULL`, `UNIQUE (sku)`, `CHECK (price >= 0)`, `CHECK (stock >= 0)` và khoá ngoại vẫn chặn dữ liệu sai khi code có bug.",
        "### Index ghép theo truy vấn",
        "```sql\nCREATE INDEX idx_products_category_created\n    ON products (category_id, created_at);\nCREATE INDEX idx_products_status_price\n    ON products (status, price);",
        "Hai index này áp dụng khi bảng có đủ các cột `created_at` và `status` như migration bên dưới.",
        "| Truy vấn | Index ghép |\n|---|---|\n| Sản phẩm của danh mục X, mới nhất trước | `(category_id, created_at)` |\n| Lọc theo trạng thái, sắp xếp theo giá | `(status, price)` |",
        "- **Thứ tự cột**: cột so bằng (`=`) đứng trước, cột sắp xếp đứng sau.",
        "### Xoá mềm và ghi dấu thay đổi",
        "```sql\nUPDATE products SET deleted = true WHERE id = 1;\nSELECT * FROM products WHERE deleted = false;",
        "Ví dụ dùng cột `deleted BOOLEAN` của schema đầy đủ. **Soft delete** (xoá mềm) là cập nhật cờ này thay vì xoá dòng.",
        "- Mọi truy vấn đọc phải lọc `deleted = false`.",
        "- **Audit columns** (cột ghi dấu thay đổi): `created_at`, `updated_at`; thêm `created_by`, `updated_by` nếu có đăng nhập.",
        "- Thêm `version` cho **optimistic locking** (khoá lạc quan, phát hiện cập nhật xung đột qua phiên bản).",
        "### Flyway quản lý schema",
        "```text\n# application.yml\nspring:\n  jpa:\n    hibernate:\n      ddl-auto: validate",
        "- **Flyway** (công cụ chạy migration có phiên bản) đọc schema trong `V1__create_product_tables.sql` và tự chạy khi app khởi động.",
        "- JPA dùng `ddl-auto: validate` để kiểm tra entity khớp bảng, không tự sửa bảng.",
        "### Bẫy hay gặp",
        "- **Chỉ kiểm tra ở code**: bug trong ứng dụng vẫn có thể ghi dữ liệu sai nếu DB thiếu ràng buộc.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em dùng hai bảng categories và products, với khoá ngoại bắt buộc để mỗi sản phẩm thuộc đúng một danh mục. Em chọn id BIGINT tự tăng làm khoá chính, SKU là UNIQUE, giá dùng NUMERIC và BigDecimal, đồng thời đặt CHECK cho giá và tồn kho không âm. Index ghép bám theo truy vấn: category_id với created_at, status với price. Em thêm deleted để xoá mềm, các cột audit và version cho optimistic locking. Schema đi qua Flyway, còn JPA chỉ validate.",
      ],
      board: {
        title: "ERD và migration của module sản phẩm",
        highlight: "products",
        chips: ["categories 1-n products", "UNIQUE sku", "index ghép", "deleted", "Flyway V1"],
        cards: [
          {
            title: "Một danh mục, nhiều sản phẩm",
            diagram: {
              kind: "hub",
              inputs: [{ label: "categories (id, name UNIQUE)" }, { label: "FK category_id NOT NULL" }, { label: "V1__create_product_tables.sql" }],
              center: "products",
              rulesTitle: "Mỗi bảng sản phẩm giữ",
              rules: ["`sku` UNIQUE, `price` và `stock` có CHECK", "`deleted` cho soft delete", "`version`, `created_at`, `updated_at`"],
            },
            code: `-- src/main/resources/db/migration/V1__create_product_tables.sql
CREATE TABLE categories (
  id    BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  name  VARCHAR(100) NOT NULL UNIQUE
);
CREATE TABLE products (
  id          BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  sku         VARCHAR(40)   NOT NULL,
  name        VARCHAR(200)  NOT NULL,
  price       NUMERIC(15,2) NOT NULL CHECK (price >= 0),
  stock       INT           NOT NULL DEFAULT 0 CHECK (stock >= 0),
  status      VARCHAR(20)   NOT NULL DEFAULT 'ACTIVE',
  category_id BIGINT        NOT NULL REFERENCES categories(id),
  deleted     BOOLEAN       NOT NULL DEFAULT FALSE,
  version     BIGINT        NOT NULL DEFAULT 0,
  created_at  TIMESTAMP     NOT NULL,
  updated_at  TIMESTAMP     NOT NULL,
  CONSTRAINT uk_products_sku UNIQUE (sku)
);
CREATE INDEX idx_products_category_created ON products (category_id, created_at);
CREATE INDEX idx_products_status_price     ON products (status, price);`,
            notes: [
              "Log khi app khởi động (H2, chạy thật): `Migrating schema \"PUBLIC\" to version \"1 - create product tables\"` rồi `Successfully applied 1 migration to schema \"PUBLIC\", now at version v1`.",
            ],
            takeaway: "Ràng buộc và index nằm trong migration, không phó mặc cho code",
          },
        ],
        conclusion: "**Kết luận:** mỗi quyết định ở Phần 1 thành một dòng SQL: SKU duy nhất thành UNIQUE, lọc theo danh mục thành index ghép, xoá mềm thành cột deleted.",
      },
      after: [
        "Ở entity, soft delete được ẩn bằng `@SQLRestriction(\"deleted = false\")` (Hibernate 6.3 trở lên) để mọi truy vấn qua entity đều tự thêm điều kiện. Audit dùng `@EnableJpaAuditing` cùng `@CreatedDate` và `@LastModifiedDate`.",
        "Một hệ quả của soft delete: `UNIQUE (sku)` vẫn tính cả dòng đã xoá, nên SKU của sản phẩm đã xoá không dùng lại được. Nếu nghiệp vụ cần dùng lại, PostgreSQL có partial unique index `CREATE UNIQUE INDEX ... ON products (sku) WHERE deleted = false`. Đây là câu nên hỏi lại nghiệp vụ.",
      ],
      takeaway: {
        lines: ["Khoá thay thế làm PK, khoá tự nhiên (SKU) làm UNIQUE.", "Index ghép theo truy vấn thật: cột so bằng trước, cột sắp xếp sau.", "Schema do Flyway quản lý, JPA chỉ `validate`."],
      },
      trap: {
        title: "ddl-auto: update trên production",
        text: "Để Hibernate tự sửa bảng thì không có lịch sử thay đổi, không review được, và nó không bao giờ xoá hay đổi kiểu cột cho đúng. Schema đi qua migration có version, entity chỉ được kiểm tra khớp.",
      },
      quiz: {
        question: "Truy vấn hay chạy nhất là `WHERE category_id = ? ORDER BY created_at DESC`. Index nào hợp nhất?",
        options: ["Index riêng trên `created_at`", "Index ghép `(category_id, created_at)`", "Index ghép `(created_at, category_id)`", "Không cần index vì đã có khoá ngoại"],
        answer: 1,
        explain:
          "Cột so bằng đứng trước để thu hẹp về một danh mục, trong đó các dòng đã xếp sẵn theo `created_at` nên không phải sort lại. Khoá ngoại không tự tạo index trong PostgreSQL.",
      },
    },
    {
      id: "api-design",
      title: "Phần 3: API, DTO, validation và mã lỗi",
      intro: [
        "**API là hợp đồng giữa client và server, chốt đường dẫn, dữ liệu trao đổi và lỗi để hai bên làm việc nhất quán.**",
        "Phần này chốt hợp đồng cho module sản phẩm. Nguyên tắc REST (thiết kế API theo tài nguyên), status code (mã trạng thái HTTP), `ProblemDetail` (cấu trúc mô tả lỗi HTTP) và DTO (object chuyên chở dữ liệu qua API) đã có ở bài **REST API Design** (`rest`).",
        "### Ví dụ: tạo và tìm sản phẩm",
        "```text\nPOST /api/v1/products\nContent-Type: application/json\n\n{\n  \"sku\": \"IP15-128\",\n  \"name\": \"iPhone 15 128GB\",\n  \"price\": 21990000,\n  \"stock\": 5,\n  \"categoryId\": 1\n}",
        "Đây là mẫu request, không phải kết quả chạy. Client gửi dữ liệu tạo mới; server kiểm tra dữ liệu trước khi lưu.",
        "| API | Chức năng và hợp đồng |\n|---|---|\n| `POST /api/v1/products` | Tạo sản phẩm, trả `201 Created` kèm header `Location`. |\n| `GET /api/v1/products?categoryId=1&page=0&size=20&sort=price,asc` | Danh sách có lọc, phân trang và sắp xếp. |\n| `GET /api/v1/products/{id}` | Xem một sản phẩm. |\n| `PUT /api/v1/products/{id}` | Sửa một sản phẩm. |\n| `DELETE /api/v1/products/{id}` | Xoá mềm, trả `204 No Content`. |",
        "### DTO tách khỏi entity",
        "**DTO** (object chuyên chở dữ liệu qua API) tách hợp đồng với client khỏi entity (object ánh xạ bảng DB). **Validation** (kiểm tra dữ liệu đầu vào) dùng annotation trên request DTO.",
        "| | Request DTO | Response DTO |\n|---|---|---|\n| Kiểu | `CreateProductRequest` | `ProductResponse` |\n| Dữ liệu | `sku`, `name`, `price`, `stock`, `categoryId` | Chỉ các trường client cần. |\n| Quy tắc | Có annotation validation. | Trả tên danh mục thay vì cả object; không có `deleted` hay `version`. |",
        "### Mã lỗi thống nhất",
        "**`ProblemDetail`** (cấu trúc mô tả lỗi HTTP) được thêm trường `code` để client xử lý bằng mã, không phải đọc câu chữ.",
        "| HTTP | `code` | Khi nào dùng |\n|---|---|---|\n| `400` | `VALIDATION_FAILED` | Body sai, có `errors` theo từng trường. |\n| `404` | `NOT_FOUND` | Sản phẩm hoặc danh mục không tồn tại. |\n| `409` | `DUPLICATE_SKU` | SKU bị trùng. |",
        "### Phân trang có giới hạn",
        "```text\n# application.yml\nspring:\n  data:\n    web:\n      pageable:\n        max-page-size: 100",
        "- Nhận `Pageable` (tham số phân trang và sắp xếp của Spring Data), mặc định `size=20`, `sort=createdAt DESC`.",
        "- Giới hạn `max-page-size: 100` để client không xin một lần một triệu dòng.",
        "### Bẫy hay gặp",
        "- **Trả thẳng entity**: response không còn chỉ gồm trường client cần, có thể lộ `deleted` và `version`.",
        "- **Đọc câu chữ để phân loại lỗi**: client phải dùng `code`; lỗi validation còn có `errors` theo trường.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em chốt các API tạo, liệt kê, xem, sửa và xoá mềm sản phẩm, với 201 kèm Location khi tạo và 204 khi xoá. Request dùng CreateProductRequest có validation; response dùng ProductResponse, trả tên danh mục và không lộ deleted hay version. Mọi lỗi dùng ProblemDetail kèm code: 400 cho validation, 404 khi không tìm thấy, 409 khi trùng SKU. Danh sách nhận Pageable, mặc định 20 dòng và sắp xếp ngày tạo giảm dần, tối đa 100 dòng mỗi trang.",
      ],
      board: {
        title: "Kết quả gọi API thật (curl, đã rút gọn)",
        highlight: "API",
        chips: ["201", "400", "409", "page"],
        cards: [
          {
            title: "Tạo thành công và lỗi validation",
            diagram: {
              kind: "flow",
              steps: ["POST /api/v1/products", "@Valid kiểm tra body", "Service kiểm tra SKU và danh mục"],
              ok: ["Hợp lệ", "201 + Location"],
              bad: ["Sai dữ liệu", "400 / 404 / 409 với code"],
            },
            code: `POST /api/v1/products  {"sku":"IP15-128","name":"iPhone 15 128GB","price":21990000,"stock":5,"categoryId":1}
HTTP/1.1 201
Location: /api/v1/products/1
{"id":1,"sku":"IP15-128","name":"iPhone 15 128GB","price":21990000,"stock":5,
 "status":"ACTIVE","category":"Điện thoại","createdAt":"2026-11-26T10:30:40.505014Z"}

POST /api/v1/products  {"sku":"","name":"x","price":-1,"categoryId":1}
HTTP/1.1 400
{"type":"about:blank","title":"Bad Request","status":400,"detail":"Validation failed",
 "instance":"/api/v1/products","code":"VALIDATION_FAILED",
 "errors":{"price":"must be greater than or equal to 0","sku":"must not be blank"}}

POST lại SKU IP15-128
HTTP/1.1 409
{"title":"Conflict","status":409,"detail":"SKU IP15-128 already exists","code":"DUPLICATE_SKU", ...}`,
            takeaway: "Client đọc `code` và `errors`, không phải đoán từ câu chữ",
          },
          {
            title: "Danh sách có lọc, phân trang, sắp xếp",
            diagram: { kind: "pipe", from: "?categoryId=1&page=0&size=1&sort=price,asc", via: "Pageable + Page<ProductResponse>", to: "content + page", skipped: ["entity", "deleted", "version"], skippedLabel: "Không lộ ra ngoài" },
            code: `GET /api/v1/products?categoryId=1&page=0&size=1&sort=price,asc
{"content":[{"id":3,"sku":"S24","name":"Galaxy S24","price":18990000.00,"stock":0,
  "status":"ACTIVE","category":"Điện thoại", ...}],
 "page":{"size":1,"number":0,"totalElements":2,"totalPages":2}}`,
            notes: [
              "Khối `page` có dạng này vì app bật `@EnableSpringDataWebSupport(pageSerializationMode = VIA_DTO)`. Trả thẳng `PageImpl` thì Spring Data 3.3 trở lên ghi cảnh báo vì cấu trúc JSON đó không ổn định.",
              "Để ý: `price` lúc tạo là `21990000`, đọc từ DB là `18990000.00`. Response lúc tạo lấy từ object vừa save, chưa đọc lại từ DB. Muốn thống nhất thì `setScale(2)` trong mapper.",
            ],
            takeaway: "Trả DTO phân trang có cấu trúc cố định, giới hạn size tối đa",
          },
        ],
        conclusion: "**Kết luận:** API là hợp đồng: đường dẫn, DTO, mã lỗi và cách phân trang được chốt trước khi viết service.",
      },
      takeaway: {
        lines: ["Request DTO có validation, response DTO chỉ có trường client cần.", "Mọi lỗi cùng một dạng ProblemDetail với `code` riêng; 400 kèm lỗi theo trường."],
      },
      quiz: {
        question: "Vì sao không trả thẳng entity `Product` ra API?",
        options: [
          "Vì Jackson không serialize được entity",
          "Vì sẽ lộ trường nội bộ (deleted, version), dễ dính lazy loading, và đổi bảng là đổi luôn hợp đồng API",
          "Vì entity chậm hơn DTO",
          "Vì REST cấm dùng entity",
        ],
        answer: 1,
        explain: "DTO cắt hai thứ khỏi nhau: schema DB thay đổi theo nhu cầu lưu trữ, API thay đổi theo nhu cầu client. Trả entity thì hai thứ dính chặt và quan hệ lazy có thể ném lỗi khi serialize.",
      },
    },
    {
      id: "spring-layers",
      title: "Phần 4: Các lớp Spring và transaction ở service",
      intro: [
        "**Chia lớp trong Spring là tách mỗi trách nhiệm vào đúng chỗ, để HTTP, luật nghiệp vụ và truy cập dữ liệu không trộn lẫn.**",
        "### Ví dụ: tạo sản phẩm trong service (lớp nghiệp vụ)",
        "Đây là method trong `ProductService`, dùng repository (lớp truy cập dữ liệu) và mapper (lớp chuyển đổi dữ liệu) đã được truyền vào service:",
        "```java\n@Transactional\npublic ProductResponse create(CreateProductRequest req) {\n    if (products.existsBySku(req.sku())) {\n        throw new DuplicateSku(\"SKU \" + req.sku() + \" already exists\");\n    }\n    Category category = categories.findById(req.categoryId())\n        .orElseThrow(() -> new NotFound(\n            \"Category \" + req.categoryId() + \" not found\"));\n    Product saved = products.save(mapper.toEntity(req, category));\n    return mapper.toResponse(saved);\n}",
        "**Transaction** (giao dịch gồm các bước cùng thành công hoặc cùng huỷ) phải bao trọn việc kiểm tra SKU, tìm danh mục và lưu sản phẩm.",
        "- Repository chỉ thấy từng thao tác dữ liệu, không bao quát toàn bộ nghiệp vụ.",
        "- **Controller** (lớp nhận HTTP) xử lý HTTP, không nên biết DB. Vì vậy, transaction đặt ở service.",
        "### Mỗi lớp giữ việc gì?",
        "| Lớp | Trách nhiệm | Giới hạn |\n|---|---|---|\n| Controller (lớp nhận HTTP), `ProductController` | Nhận request, `@Valid` body, gọi service, trả status và header. | Không chứa logic nghiệp vụ, không gọi repository. |\n| Service (lớp nghiệp vụ), `ProductService` | Kiểm tra SKU không trùng, danh mục tồn tại; mở transaction bằng `@Transactional`. | Không biết HTTP. |\n| Repository (lớp truy cập dữ liệu), `ProductRepository extends JpaRepository` | Cung cấp `existsBySku`, `findByCategoryId(id, Pageable)`. | Không quyết định transaction cho cả nghiệp vụ nhiều bước. |\n| Mapper (lớp chuyển đổi dữ liệu), `ProductMapper` | Đổi request DTO thành entity, entity thành response DTO. | Viết tay hoặc dùng MapStruct (công cụ sinh mapper). |\n| Exception handler (bộ xử lý ngoại lệ), `@RestControllerAdvice` | Đổi exception thành `ProblemDetail` với đúng status và `code`. | Service chỉ ném `NotFound`, `DuplicateSku`, không tự trả HTTP. |",
        "### Ghi và đọc trong service",
        "| Loại method | Annotation |\n|---|---|\n| Nghiệp vụ ghi | `@Transactional` |\n| Nghiệp vụ đọc | `@Transactional(readOnly = true)` |",
        "- Repository dùng `@EntityGraph` (chỉ định quan hệ cần nạp cùng) cho `findByCategoryId(id, Pageable)` để nạp luôn danh mục.",
        "- Cách nạp này tránh **N+1** (một truy vấn lấy danh sách rồi thêm một truy vấn cho danh mục của từng sản phẩm).",
        "### Bẫy hay gặp",
        "- **Đặt transaction ở repository cho từng bước**: không bao trọn nghiệp vụ kiểm tra SKU, tìm danh mục và lưu.",
        "- **Đưa HTTP vào service**: service chỉ ném lỗi nghiệp vụ; `@RestControllerAdvice` mới đổi chúng thành HTTP.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em để controller nhận HTTP, validate body và gọi service, không gọi repository trực tiếp. Service giữ luật SKU không trùng, danh mục phải tồn tại và đặt Transactional để các bước cùng thành công hoặc cùng huỷ; method đọc dùng readOnly. Repository truy cập dữ liệu và dùng EntityGraph để nạp danh mục, tránh N+1. Mapper chuyển DTO với entity, viết tay hoặc dùng MapStruct. Service ném lỗi nghiệp vụ, còn RestControllerAdvice đổi lỗi thành ProblemDetail với status và code phù hợp.",
      ],
      board: {
        title: "Code của service tạo sản phẩm (chạy thật)",
        highlight: "service",
        chips: ["controller", "service", "repository", "mapper", "advice"],
        cards: [
          {
            title: "Mỗi lớp một việc",
            diagram: { kind: "pipe", from: "ProductController", via: "ProductService @Transactional", to: "ProductRepository", skipped: ["HTTP trong service", "SQL trong controller"], skippedLabel: "Không trộn" },
            code: `@Service
public class ProductService {
  @Transactional
  public ProductResponse create(CreateProductRequest req) {
    if (products.existsBySku(req.sku()))
      throw new DuplicateSku("SKU " + req.sku() + " already exists");
    Category c = categories.findById(req.categoryId())
        .orElseThrow(() -> new NotFound("Category " + req.categoryId() + " not found"));
    Product saved = products.save(mapper.toEntity(req, c));
    return mapper.toResponse(saved);
  }

  @Transactional
  public void delete(Long id) {
    Product p = products.findById(id).orElseThrow(() -> new NotFound("Product " + id + " not found"));
    p.softDelete();            // deleted = true, dirty checking ghi UPDATE lúc commit
  }
}`,
            notes: ["`@RestControllerAdvice` bắt `DuplicateSku` thành `409 DUPLICATE_SKU`, `NotFound` thành `404 NOT_FOUND`, `MethodArgumentNotValidException` thành `400 VALIDATION_FAILED`."],
            takeaway: "Service giữ luật và transaction, advice giữ mapping lỗi sang HTTP",
          },
        ],
        conclusion: "**Kết luận:** controller mỏng, service có transaction, repository chỉ truy cập dữ liệu, lỗi được dịch ở một chỗ.",
      },
      drill: {
        choices: ["Controller", "Service", "Repository", "Mapper", "Exception handler"],
        items: [
          { q: "Kiểm tra SKU chưa tồn tại trước khi lưu", a: "Service", why: "Đây là luật nghiệp vụ, chạy trong transaction của nghiệp vụ tạo." },
          { q: "Đổi `DuplicateSku` thành HTTP 409 với `code: DUPLICATE_SKU`", a: "Exception handler", why: "Dịch lỗi sang HTTP ở một chỗ, service không phụ thuộc HTTP." },
          { q: "Trả `201 Created` và header `Location`", a: "Controller", why: "Status và header là chuyện của tầng web." },
          { q: "Truy vấn sản phẩm theo danh mục có phân trang, nạp luôn category", a: "Repository", why: "Truy cập dữ liệu, `findByCategoryId(id, Pageable)` với `@EntityGraph`." },
          { q: "Đổi `Product` thành `ProductResponse` với tên danh mục", a: "Mapper", why: "Chuyển đổi DTO và entity tách riêng để controller và service gọn." },
        ],
        summary: "Luật ở service, HTTP ở controller và advice, dữ liệu ở repository, chuyển đổi ở mapper.",
      },
      trap: {
        title: "Kiểm tra trùng SKU chỉ bằng code",
        text: "Ví dụ: hai nhân viên cùng tạo SKU `SKU-1`. `existsBySku` rồi `save` không an toàn: cả hai đều thấy 'chưa có'. Ràng buộc `UNIQUE (sku)` (tên `uk_products_sku`) ở DB mới là chốt chặn cuối. Đã chạy (Spring Boot 3.5.16, PostgreSQL 17, hai thread cùng qua `existsBySku` trước khi lưu): một request nhận 201, request kia nhận `DataIntegrityViolationException` có `getCause()` là `org.hibernate.exception.ConstraintViolationException` với `getConstraintName()` là `uk_products_sku`, và bảng chỉ có 1 dòng. Chỉ trả `409 DUPLICATE_SKU` khi đúng ràng buộc đó bị vi phạm; `DataIntegrityViolationException` còn có thể là NOT NULL hay khoá ngoại, những lỗi đó không phải 409 trùng SKU.",
      },
      quiz: {
        question: "Vì sao `@Transactional` đặt ở service?",
        options: [
          "Vì Spring chỉ cho phép đặt ở service",
          "Vì một nghiệp vụ gồm nhiều bước truy cập dữ liệu cần cùng thành công hoặc cùng huỷ, và service là nơi biết ranh giới nghiệp vụ đó",
          "Vì đặt ở controller sẽ không compile",
          "Vì repository không có transaction",
        ],
        answer: 1,
        explain: "Repository của Spring Data có transaction riêng cho từng hàm, nhưng nghiệp vụ tạo sản phẩm gồm kiểm tra, tìm danh mục và lưu. Service gom chúng vào một transaction; controller thì không nên giữ kết nối DB.",
      },
    },
    {
      id: "sequence-diagram",
      title: "Phần 5: Sequence diagram cho luồng tạo sản phẩm",
      intro: [
        "**Sequence diagram (sơ đồ tuần tự) mô tả ai gọi ai, theo thứ tự nào và nhánh lỗi đi đâu, để thấy một request chạy qua hệ thống.**",
        "### Ví dụ: nhánh kiểm tra SKU khi tạo sản phẩm",
        "Đây là đoạn phác bằng Mermaid để vẽ sơ đồ, không phải log hay kết quả chạy:",
        "```text\nsequenceDiagram\n    participant C as Client\n    participant Ctl as ProductController\n    participant S as ProductService\n    participant R as ProductRepository\n    participant DB as Database\n    C->>Ctl: POST /api/v1/products\n    Ctl->>S: create(request)\n    Note over S: Bắt đầu transaction\n    S->>R: existsBySku(sku)\n    R->>DB: Kiểm tra SKU\n    DB-->>R: Kết quả\n    R-->>S: SKU tồn tại hay chưa\n    alt SKU đã tồn tại\n        S-->>Ctl: Lỗi trùng SKU\n        Note over S: Rollback, kết thúc transaction\n        Ctl-->>C: 409\n    else SKU chưa tồn tại\n        Note over S: Tiếp tục các bước tạo sản phẩm\n    end",
        "### Đọc sơ đồ từ trên xuống",
        "- **Participant** (bên tham gia): mỗi cột dọc là một bên, gồm Client, ProductController, ProductService, ProductRepository và Database.",
        "- **Message** (thông điệp): mũi tên ngang từ bên gọi sang bên nhận; thứ tự gọi đọc từ trên xuống.",
        "- Mũi tên nét đứt biểu diễn kết quả trả về.",
        "- **`alt`** (khung chia nhánh theo điều kiện): SKU đã tồn tại thì trả `409`, `else` thì đi tiếp. Mỗi nhánh lỗi quan trọng nên có một khung.",
        "- **Note** (ghi chú): đánh dấu nơi bắt đầu và kết thúc transaction, hoặc nơi gọi hệ thống ngoài.",
        "### ERD khác sequence diagram thế nào?",
        "| Sơ đồ | Trả lời câu hỏi |\n|---|---|\n| ERD (sơ đồ quan hệ dữ liệu) | Dữ liệu được tổ chức và liên hệ với nhau thế nào khi đứng yên? |\n| Sequence diagram | Một request đi qua những bên nào, gọi theo thứ tự nào và lỗi đi đâu? |",
        "### Khi nào cần vẽ?",
        "- Luồng tạo sản phẩm có nhiều nhánh lỗi.",
        "- Cập nhật tồn kho đồng thời.",
        "- Luồng gọi service khác.",
        "### Bẫy hay gặp",
        "- **Vẽ mọi endpoint**: không cần vẽ CRUD đọc đơn giản; chọn luồng phức tạp hoặc có rủi ro.",
        "- **Chỉ vẽ đường thành công**: thiếu khung `alt` thì chưa thể hiện nhánh lỗi đi đâu.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Có, em vẽ sequence diagram cho luồng phức tạp hoặc có rủi ro, như tạo sản phẩm nhiều nhánh lỗi, cập nhật tồn kho đồng thời hay gọi service khác. Em thể hiện các participant từ client đến database, các message theo thứ tự từ trên xuống và kết quả trả về bằng mũi tên nét đứt. Mỗi nhánh lỗi quan trọng có khung alt, ví dụ SKU trùng trả 409, còn else thì đi tiếp. Em dùng note để đánh dấu ranh giới transaction và chỗ gọi hệ thống ngoài; CRUD đọc đơn giản thì không cần vẽ.",
      ],
      board: {
        title: "Luồng POST /api/v1/products từng bước",
        highlight: "sequence",
        chips: ["participant", "message", "alt", "transaction"],
        cards: [
          {
            title: "Nhánh chính và các nhánh lỗi",
            diagram: {
              kind: "flow",
              steps: [
                "1. Client gửi POST /api/v1/products",
                "2. Controller chạy @Valid trên body",
                "3. Service mở transaction, existsBySku(sku)",
                "4. Service tìm category theo id",
                "5. Repository INSERT, commit",
              ],
              ok: ["Mọi bước qua", "201 Created + Location + ProductResponse"],
              bad: ["alt: body sai / SKU trùng / không có danh mục", "400 / 409 / 404, rollback, không ghi gì"],
            },
            code: `sequenceDiagram
  participant C as Client
  participant Ctl as ProductController
  participant S as ProductService
  participant R as ProductRepository
  participant DB as Database
  C->>Ctl: POST /api/v1/products (JSON)
  alt body không hợp lệ
    Ctl-->>C: 400 VALIDATION_FAILED + errors
  else hợp lệ
    Ctl->>S: create(request)
    Note over S: bắt đầu @Transactional
    S->>R: existsBySku(sku)
    R->>DB: SELECT ... WHERE sku = ?
    alt SKU đã tồn tại
      S-->>Ctl: throw DuplicateSku
      Ctl-->>C: 409 DUPLICATE_SKU
    else chưa có
      S->>R: findById(categoryId)
      alt không có danh mục
        S-->>Ctl: throw NotFound
        Ctl-->>C: 404 NOT_FOUND
      else có
        S->>R: save(product)
        R->>DB: INSERT INTO products
        Note over S: commit
        S-->>Ctl: ProductResponse
        Ctl-->>C: 201 Created + Location
      end
    end
  end`,
            notes: ["Viết bằng cú pháp Mermaid `sequenceDiagram`, dán vào README hoặc wiki là ra hình. PlantUML cũng có `alt` / `else` / `end` tương tự."],
            takeaway: "Mỗi khung alt là một nhánh lỗi kèm mã lỗi trả về",
          },
        ],
        conclusion: "**Kết luận:** sequence diagram trả lời 'ai gọi ai, theo thứ tự nào, lỗi thì trả gì và transaction bao quanh đoạn nào'.",
      },
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["Client → Controller (@Valid) → Service (transaction: kiểm tra SKU, tìm danh mục) → Repository → DB → commit → 201.", "Mỗi nhánh lỗi thoát sớm, transaction rollback, trả 400 / 409 / 404."],
      },
      trap: {
        title: "Vẽ mà không có nhánh lỗi",
        text: "Một sequence diagram chỉ có đường thành công là sơ đồ vô dụng nhất: ai cũng đoán được nó. Giá trị nằm ở các khung `alt`: trùng SKU, sai dữ liệu, hệ thống ngoài chậm, và chỗ transaction bắt đầu, kết thúc.",
      },
      quiz: {
        question: "Trong sequence diagram, khung `alt` dùng để thể hiện gì?",
        options: ["Một vòng lặp", "Các nhánh theo điều kiện, ví dụ SKU trùng thì trả 409, ngược lại đi tiếp", "Một participant mới", "Thời gian chờ của database"],
        answer: 1,
        explain: "`alt` / `else` chia luồng theo điều kiện, giống if/else. Vòng lặp là `loop`, chạy song song là `par`.",
      },
    },
    {
      id: "test-and-answer",
      title: "Phần 6: Test module và cách trả lời trong 2 phút",
      intro: [
        "**Test module là kiểm tra hợp đồng API và luật nghiệp vụ đã thiết kế, để biết module làm đúng việc chứ không chỉ chạy được code.**",
        "### Ví dụ: kiểm tra xoá mềm qua API",
        "Method dưới đây nằm trong lớp test có `MockMvc mvc` và helper `body(sku)` tạo JSON hợp lệ; các hàm request, status và JSONPath được static import từ Spring Test:",
        "```java\n@Test\nvoid softDeletedProductDisappearsFromList() throws Exception {\n    String loc = mvc.perform(post(\"/api/v1/products\")\n            .contentType(APPLICATION_JSON).content(body(\"DEL-1\")))\n        .andExpect(status().isCreated())\n        .andReturn().getResponse().getHeader(\"Location\");\n    mvc.perform(get(\"/api/v1/products\"))\n        .andExpect(jsonPath(\"$.page.totalElements\").value(1));\n    mvc.perform(delete(loc)).andExpect(status().isNoContent());\n    mvc.perform(get(\"/api/v1/products\"))\n        .andExpect(jsonPath(\"$.page.totalElements\").value(0));\n}",
        "Test này cần dữ liệu danh sách ban đầu rỗng và danh mục hợp lệ. Sau khi tạo, `totalElements` là `1`; `DELETE` trả `204`; liệt kê lại thì `totalElements` là `0`.",
        "### Những hành vi cần kiểm tra",
        "| Tình huống | Hợp đồng phải giữ |\n|---|---|\n| Tạo thành công | `201`, header `Location` bắt đầu bằng `/api/v1/products/`, response trả tên danh mục. |\n| Validation | Body sai trả `400`, `code` là `VALIDATION_FAILED`, `errors` có `sku` và `price`. |\n| Trùng SKU | Lần tạo thứ hai trả `409 DUPLICATE_SKU`. |\n| Danh mục không tồn tại | `404 NOT_FOUND`. |\n| Soft delete | Tạo xong có một sản phẩm, xoá trả `204`, danh sách sau đó không còn sản phẩm. |",
        "### Chạy test trong môi trường nào?",
        "- `@SpringBootTest` nạp ứng dụng Spring; `@AutoConfigureMockMvc` cấu hình `MockMvc` để gọi thử API trong test.",
        "- Năm test dùng H2 (DB dùng cho lần chạy thử) với Flyway thật.",
        "Đã chạy thử: năm test bằng `@SpringBootTest` + `@AutoConfigureMockMvc` trên H2 với Flyway thật, kết quả `Tests run: 5, Failures: 0, Errors: 0, Skipped: 0`, `BUILD SUCCESS`.",
        "Các cách tách lớp test với `WebMvcTest`, `DataJpaTest` và `Testcontainers` đã có ở bài lab test.",
        "### Kể lại module trong 2 phút",
        "| Thứ tự | Cách trình bày |\n|---|---|\n| Yêu cầu | Nêu câu hỏi đã làm rõ và phạm vi chốt. |\n| DB | Nêu quyết định về bảng, khoá, ràng buộc và index. |\n| API | Nêu hợp đồng request, response và mã lỗi. |\n| Các lớp | Nêu trách nhiệm và nơi đặt transaction. |\n| Sequence diagram | Nêu luồng gọi và nhánh lỗi. |\n| Test | Nêu cách kiểm tra hợp đồng API và luật nghiệp vụ. |",
        "- Mỗi bước nói một hoặc hai câu, chọn một quyết định cụ thể và giải thích lý do.",
        "### Bẫy hay gặp",
        "- **Chỉ test getter**: không chứng minh hợp đồng API hay luật nghiệp vụ đúng; không cần test mọi getter.",
        "- **Coi module xong khi chưa có test**: những hành vi đã thiết kế vẫn chưa được kiểm chứng.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em kể module theo thứ tự yêu cầu, DB, API, các lớp, sequence diagram rồi test, mỗi bước một hoặc hai câu kèm quyết định và lý do. Test tập trung vào hợp đồng API và luật nghiệp vụ, không phải mọi getter. Em kiểm tra tạo trả 201 cùng Location và tên danh mục, validation trả 400 cùng code và errors, trùng SKU trả 409, danh mục không tồn tại trả 404. Với xoá mềm, em tạo sản phẩm, kiểm tra danh sách có một dòng, xoá nhận 204 rồi kiểm tra danh sách còn không dòng. Bộ năm test dùng SpringBootTest và AutoConfigureMockMvc trên H2 với Flyway thật.",
      ],
      board: {
        title: "Test hợp đồng API",
        highlight: "test",
        chips: ["201", "400", "409", "404", "soft delete"],
        cards: [
          {
            title: "Một test cho soft delete",
            diagram: {
              kind: "flow",
              steps: ["POST tạo DEL-1", "GET: totalElements = 1", "DELETE theo Location: 204", "GET lại"],
              ok: ["totalElements = 0", "sản phẩm bị ẩn nhưng dòng vẫn còn"],
              bad: ["totalElements = 1", "quên lọc deleted"],
            },
            code: `@SpringBootTest @AutoConfigureMockMvc @Transactional
class ProductApiTest {
  @Test void softDeletedProductDisappearsFromList() throws Exception {
    String loc = mvc.perform(post("/api/v1/products").contentType(APPLICATION_JSON).content(body("DEL-1")))
        .andExpect(status().isCreated()).andReturn().getResponse().getHeader("Location");
    mvc.perform(get("/api/v1/products")).andExpect(jsonPath("$.page.totalElements").value(1));
    mvc.perform(delete(loc)).andExpect(status().isNoContent());
    mvc.perform(get("/api/v1/products")).andExpect(jsonPath("$.page.totalElements").value(0));
  }
}
// [INFO] Tests run: 5, Failures: 0, Errors: 0, Skipped: 0`,
            notes: [
              "Lần chạy đầu một test hỏng vì kỳ vọng `Location: /api/v1/products/1` nhưng nhận `/api/v1/products/3`: rollback của test không trả lại số identity đã cấp. Không nên hard-code id trong test; lấy id từ `Location`.",
            ],
            takeaway: "Test đúng những luật đã thiết kế, không phụ thuộc id cụ thể",
          },
        ],
        conclusion: "**Kết luận:** mỗi mã lỗi trong bảng API có ít nhất một test, và soft delete được test bằng hành vi chứ không bằng cột.",
      },
      takeaway: {
        lines: ["Test theo hợp đồng: status, `code`, `errors`, `Location`, phân trang.", "Trả lời theo thứ tự yêu cầu, DB, API, lớp, sequence, test; mỗi bước một quyết định kèm lý do."],
      },
      quiz: {
        question: "Test soft delete nên kiểm tra điều gì?",
        options: [
          "Bảng products không còn dòng đó",
          "Sau DELETE, API danh sách không còn trả sản phẩm đó, dù dòng vẫn còn trong DB",
          "Cột version tăng lên",
          "Không cần test soft delete",
        ],
        answer: 1,
        explain: "Soft delete nghĩa là dòng còn trong DB nhưng mọi truy vấn đọc đều ẩn nó. Test qua API danh sách bắt được lỗi quên lọc `deleted`.",
      },
    },
  ],
  modelAnswer:
    "Em làm theo thứ tự. Đầu tiên em hỏi lại yêu cầu: SKU có duy nhất không, người dùng lọc và sắp xếp theo gì, xoá là xoá hẳn hay ẩn, khoảng bao nhiêu sản phẩm. Sau đó em thiết kế bảng categories và products, quan hệ một nhiều, khoá chính tự tăng, SKU là UNIQUE, giá NUMERIC có CHECK không âm, index ghép category_id với created_at cho truy vấn hay chạy nhất, cột deleted cho soft delete và các cột created_at, updated_at, version. Schema em viết bằng Flyway, JPA chỉ để validate. Tiếp theo em chốt API: POST trả 201 kèm Location, GET có phân trang lọc sắp xếp và giới hạn size, DELETE xoá mềm trả 204, request và response là DTO riêng, lỗi trả ProblemDetail có code như VALIDATION_FAILED, DUPLICATE_SKU. Về code em chia controller, service, repository, mapper và một RestControllerAdvice, transaction đặt ở service vì một nghiệp vụ gồm nhiều bước. Với luồng tạo sản phẩm em vẽ sequence diagram từ client qua controller, service, repository tới database, có các khung alt cho nhánh dữ liệu sai, trùng SKU, không có danh mục, và đánh dấu chỗ transaction bắt đầu và commit. Cuối cùng em viết test MockMvc cho từng mã lỗi và cho soft delete.",
  cards: [
    { q: "Câu hỏi lại nào ảnh hưởng trực tiếp tới schema?", a: "SKU có duy nhất không (UNIQUE), lọc và sắp xếp theo gì (index), xoá hẳn hay ẩn (soft delete), quy mô (kiểu phân trang)." },
    { q: "Vì sao SKU là UNIQUE chứ không làm khoá chính?", a: "SKU là khoá tự nhiên, có thể đổi. Khoá chính dùng id tự tăng ổn định, SKU giữ ràng buộc UNIQUE." },
    { q: "Index cho `WHERE category_id = ? ORDER BY created_at DESC`?", a: "Index ghép `(category_id, created_at)`: cột so bằng trước, cột sắp xếp sau, khỏi sort lại." },
    { q: "Soft delete làm thế nào trong JPA?", a: "Cột `deleted`, xoá là đặt `deleted = true`, entity có `@SQLRestriction(\"deleted = false\")` để mọi truy vấn qua entity tự lọc." },
    { q: "Vì sao dùng Flyway thay `ddl-auto: update`?", a: "Migration có version, review được, chạy giống nhau ở mọi môi trường. JPA chỉ `validate` khớp bảng." },
    { q: "Các mã lỗi của API tạo sản phẩm?", a: "400 VALIDATION_FAILED kèm errors theo trường, 404 NOT_FOUND cho danh mục, 409 DUPLICATE_SKU." },
    { q: "Transaction đặt ở đâu, vì sao?", a: "Ở service, vì một nghiệp vụ gồm nhiều bước truy cập dữ liệu phải cùng thành công hoặc cùng huỷ." },
    { q: "Kiểm tra trùng SKU bằng `existsBySku` có đủ không?", a: "Không, hai request đồng thời đều qua được. UNIQUE ở DB là chốt cuối: bắt `DataIntegrityViolationException`, chỉ trả 409 khi tên ràng buộc là `uk_products_sku`." },
    { q: "Sequence diagram gồm những gì?", a: "Participant (cột), message (mũi tên theo thứ tự), alt/else cho nhánh điều kiện, note cho transaction hoặc gọi ngoài." },
    { q: "Vẽ sequence diagram cho luồng nào?", a: "Luồng phức tạp hoặc rủi ro: tạo có nhiều nhánh lỗi, cập nhật đồng thời, gọi service khác. CRUD đọc đơn giản thì không cần." },
  ],
};
