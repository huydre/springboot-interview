import timeline from "../timelines/lab-jpa-perf.json";
import type { Lesson, Scene } from "../types";

// Lab from study note 11.06 on order-service with PostgreSQL Testcontainers; statement counts from Hibernate statistics,
// plans from EXPLAIN (ANALYZE, BUFFERS). Solution: labs/order-service/. Video not rendered yet: scenes stay empty until publish.
export const labJpaPerf: Lesson = {
  slug: "lab-jpa-perf",
  crumb: "Lab 6: N+1, Locking & Index",
  videoDir: "/videos/lab-jpa-perf",
  videoVersion: "58fc4057",
  scenes: timeline as Scene[],
  title: "Lab 6: N+1, Locking & Index",
  subtitle:
    "Đếm N+1 ở GET /orders và ba cách sửa, hai thread cùng trừ kho với @Version và UPDATE nguyên tử, 100 000 đơn hàng với EXPLAIN ANALYZE trước và sau composite index.",
  openingQuiz: {
    question: "Đếm số câu SQL trong test bằng gì để assert được?",
    options: ["Đọc log bằng mắt", "Hibernate statistics: getPrepareStatementCount()", "Đếm dòng log", "APM"],
    answer: 1,
    explain: "Bật hibernate.generate_statistics, stats.clear() trước request rồi đọc số statement.",
  },
  roadmap: [
    "Chặng 1: N+1 và ba cách sửa.",
    "Chặng 2: hai thread cùng trừ kho.",
    "Chặng 3: EXPLAIN ANALYZE và composite index.",
  ],
  sections: [
    {
      id: "n-plus-one",
      title: "Phần 1: N+1 ở GET /orders",
      scene: "nplusone",
      intro: [
        "Seed 10 đơn × 3 dòng trên 5 sản phẩm, thêm `?fetch=NAIVE|JOIN_FETCH|ENTITY_GRAPH`, một test riêng bật `default_batch_fetch_size=50`. Log SQL bằng `logging.level.org.hibernate.SQL=debug`, đếm bằng `Statistics.getPrepareStatementCount()`. Chạy `./mvnw test -Dtest='com.shop.orderservice.lab6.*Test'`.",
        "Đoán số statement của cách NAIVE trước, rồi chọn từng cách fetch để đếm.",
      ],
      widget: "orders-fetch",
      widgetTitle: "Đếm statement của GET /orders",
      after: [
        "Đã đo:",
        "- **NAIVE**: **16** = 1 + 10 + 5 (1 câu lấy order, 10 câu lấy items của từng order, 5 câu lấy 5 product).",
        "- **JOIN_FETCH và ENTITY_GRAPH**: **1** (cùng một câu SQL).",
        "- **Batch 50**: **3** với `= any (?)`.",
        "N+1 thực chất là 1 + N + P khi có thêm cấp product.",
        "Vì sao batch 50 ra 3 chứ không phải 2 như bài N+1: ở bài đó chỉ có hai cấp (order, items). Ở đây có ba cấp, và batch fetching gom được mỗi cấp thành một câu: 1 câu orders, 1 câu items của cả 10 order, 1 câu product của cả 5 sản phẩm.",
      ],
      quiz: {
        question: "JOIN FETCH và @EntityGraph khác nhau ở đâu trong lab này?",
        options: ["Số query", "Chỉ khác cách viết; sinh cùng một câu SQL", "EntityGraph dùng inner join", "JOIN FETCH chậm hơn"],
        answer: 1,
        explain: "Đã đo cùng 1 statement, cùng câu SQL.",
      },
    },
    {
      id: "locking",
      title: "Phần 2: Hai thread cùng trừ kho",
      scene: "locking",
      intro: [
        "Phần 1 là chuyện đọc nhiều câu. Phần này là chuyện ghi đồng thời: hai người cùng mua một sản phẩm.",
        "Ba test nằm trong `labs/order-service/src/test/java/com/shop/orderservice/lab6/OptimisticLockTest.java`, cùng chạy trên PostgreSQL Testcontainers, không `@Transactional`, mỗi thread một `TransactionTemplate`. Seed trước mỗi test: xoá orders và products, tạo Keyboard 100.00 với stock 10. Các test dùng `CyclicBarrier` (điểm hẹn: thread nào tới trước phải đứng chờ đủ số thread mới cùng đi tiếp), nhưng **vị trí barrier khác nhau tuỳ ca**.",
        "**Ca 1, `@Version`** (`secondWriterWithStaleVersionIsRejected`, 2 thread): barrier nằm **trong** transaction, **sau** khi đọc. Cả hai thread phải cùng cầm version 0 rồi mới ghi, nếu không thì không có xung đột nào để thấy. Với 2 thread thì chỉ chiếm 2 connection nên không sợ cạn pool. Bên thua: `ObjectOptimisticLockingFailureException`, cause `StaleObjectStateException`, stock **9**, version 1.",
        "**Stock 9 ở đây là kết quả đúng**, khác với bài Isolation nơi 9 là bug lost update. Ở bài Isolation cả hai bên đều tưởng mình mua được và một lượt bị mất im lặng. Ở đây bên thắng trừ thật, còn bên thua **bị từ chối rõ ràng** bằng exception, không có lượt nào mất trong im lặng; ứng dụng phải retry hoặc báo người dùng.",
        "**Ca 2 và 3, UPDATE nguyên tử** (`atomicUpdateLetsBothBuyersSucceed` 2 thread, `atomicUpdateNeverOversells` 20 thread): barrier nằm **trước** khi mở transaction, tức khi chưa mượn connection nào. `decreaseStockAtomically` chạy `UPDATE ... SET stock = stock - ? WHERE id = ? AND stock >= ?`. DB khoá dòng khi UPDATE, thread thứ hai phải chờ, rồi kiểm tra lại điều kiện trên giá trị mới nhất trước khi trừ. Đã chạy lại: 2 thread ra **8**, cả hai thành công; 20 thread mua khi còn 10 thì đúng 10 thành công, stock **0**, không âm.",
        "Giới hạn: 2 thread chỉ chứng minh cả hai cùng thành công một lần chạy, không chứng minh mọi lịch chạy; test 20 thread dựa vào pool 10 connection, đổi kích thước pool thì phải xét lại vị trí barrier. Test `@Version` cũng cố ý ép xung đột bằng barrier, ngoài đời xung đột chỉ xảy ra khi hai request trùng nhau.",
      ],
      trap: {
        title: "Test 20 thread mà barrier nằm trong transaction thì treo",
        text: "Chỉ áp dụng cho ca 20 thread (pool 10 connection). Nếu mỗi thread mở transaction (lấy connection) rồi mới chờ ở barrier, 10 thread đầu giữ hết 10 connection và đứng chờ đủ 20 bên, còn 10 thread kia chờ connection không bao giờ được trả: barrier không bao giờ mở, test treo. Ca `@Version` thì ngược lại: barrier phải ở trong transaction sau khi đọc, và 2 thread là đủ nhỏ để không treo.",
      },
      widget: "stock-race-lab",
      widgetTitle: "Nhiều thread cùng mua",
      takeaway: {
        lines: ["`@Version`: bên thua bị từ chối bằng exception, phải retry. UPDATE có điều kiện: DB khoá dòng và kiểm tra lại trên giá trị mới nhất, nên mọi bên đều thành công cho tới khi hết hàng, không bao giờ âm."],
      },
      quiz: {
        question: "Test UPDATE nguyên tử với 20 thread và pool 10 connection đặt barrier ở đâu, và vì sao khác test `@Version` 2 thread?",
        options: ["Cùng chỗ với test `@Version`, trong transaction sau khi đọc", "Trước khi mở transaction để không giữ connection khi chờ; test `@Version` cần chờ sau khi đọc để cả hai cầm cùng version", "Sau khi commit cho an toàn", "Không cần barrier ở cả hai test"],
        answer: 1,
        explain: "Test 20 thread chờ trong transaction thì 10 thread giữ hết connection và đợi nhau mãi nên treo. Test `@Version` cần hai bên cùng đã đọc version 0 trước khi ghi, và 2 thread không làm cạn pool.",
      },
    },
    {
      id: "explain",
      title: "Phần 3: 100 000 đơn và composite index",
      scene: "explain",
      intro: [
        "Seed 1 000 khách và 100 000 đơn bằng `generate_series` (60% PAID, 30% CREATED, 10% CANCELLED, rải 365 ngày), nhớ `ANALYZE orders`. Query \"đơn PAID của tôi, mới nhất trước, 20 dòng\", viết thành SQL là `select * from orders where customer_id = ? and status = 'PAID' order by created_at desc limit 20`. `EXPLAIN (ANALYZE, BUFFERS)` 5 lần cho mỗi trạng thái.",
        "**Page** là khối 8 KB mà PostgreSQL đọc mỗi lần (cả bảng và index đều chia thành page); số page càng ít thì DB đọc càng ít, nên ta so sánh bằng số page chứ không chỉ mili giây.",
        "Đã đo:",
        "- **Không index**: `Seq Scan`, 846 page, 5,2–6,0 ms.",
        "- **`(customer_id)`**: Bitmap scan (dùng index gom vị trí các dòng khớp rồi đọc bảng theo thứ tự page), `status` vẫn là Filter, 98 page.",
        "- **`(customer_id, status, created_at)`**: `Index Scan Backward` (đi ngược trong index vì index đã xếp theo `created_at`), không Sort, **23 page**, 0,027–0,082 ms.",
        "Khai báo index ngay trên entity để `ddl-auto` tạo.",
        "Đọc plan: **Index Cond** là điều kiện được dùng để tìm trong index, còn **Filter** là điều kiện chỉ được kiểm tra sau khi đã lấy dòng ra, dòng không khớp bị bỏ (`Rows Removed by Filter`). Index chỉ có `customer_id` thì `status` rơi vào Filter; composite index đưa cả `status` vào Index Cond.",
        "Quy tắc xếp cột cho composite index: **cột so sánh bằng đặt trước** (`customer_id = ?`, `status = ?`), **cột sắp xếp đặt sau** (`created_at`). Khi đó các dòng khớp nằm liền nhau trong index và đã đúng thứ tự, nên DB chỉ cần đọc ngược 20 dòng, không phải Sort.",
      ],
      widget: "explain-states",
      widgetTitle: "Ba trạng thái index",
      takeaway: {
        lines: ["Composite index: cột so sánh bằng đặt trước, cột sắp xếp đặt sau. Khi đó điều kiện nằm trong Index Cond và DB đọc thẳng theo thứ tự, không cần Sort."],
      },
      quiz: {
        question: "Có index rồi mà vẫn thấy Rows Removed by Filter. Vì sao?",
        options: ["Index hỏng", "Điều kiện đó không nằm trong index nên được kiểm tra sau khi lấy dòng (Filter), không phải Index Cond", "Do ANALYZE", "Do LIMIT"],
        answer: 1,
        explain: "Composite index đưa cả status vào Index Cond.",
      },
    },
    {
      id: "checklist",
      title: "Phần 4: Checklist hoàn thành",
      scene: "checklist",
      intro: ["Ghi vào nhật ký ba bảng số liệu (16, 1, 1, 3; stock 9, 8, 0; page 846, 98, 23) và chạy EXPLAIN ANALYZE cho query chậm nhất trong slow log của dự án thật."],
      widget: "lab-checklist",
      widgetTitle: "Checklist lab 6",
      parts: [
        {
          id: "lab-card",
          title: "Phiếu chuẩn bị lab",
          intro: [
            "Phân loại: widget `orders-fetch`, `stock-race-lab`, `explain-states` là mô phỏng số liệu đã đo. Cả ba bài thật là integration test `@SpringBootTest` trên PostgreSQL qua Testcontainers, không có web slice.",
            "Mã nguồn: `labs/order-service/`: `order/OrderRepository` (JOIN FETCH, `@EntityGraph`), `OrderService.findAll(FetchStrategy)`, `product/Product` (`@Version`), `ProductRepository.decreaseStockAtomically`, `order/Order` (`@Table(indexes = ...)`). Test: `lab6/NPlusOneTest`, `BatchFetchSizeTest`, `OptimisticLockTest`, `OrderIndexExplainTest`.",
            "Môi trường: JDK 21, `./mvnw`, Docker đang chạy (image `postgres:16-alpine`). Không cần `docker compose` cho test.",
            "Seed: test tự seed. N+1: 10 đơn, mỗi đơn 3 dòng, 5 sản phẩm. Khoá: Keyboard stock 10. Index: 1 000 khách, 100 000 đơn bằng `generate_series`, rồi `ANALYZE`.",
            "Mục tiêu: đếm được 16, 1, 1, 3 câu SQL; thấy stock 9 với `@Version`, 8 và 0 với UPDATE nguyên tử; thấy Seq Scan đổi thành Index Scan Backward không còn Sort.",
            "Điểm tự kiểm trước khi mở lời giải: bạn đoán được NAIVE là 1 + 10 + 5; biết vì sao hai ca khoá đặt barrier khác nhau; chỉ ra được Index Cond và Filter trong plan.",
            "Chạy: `./mvnw test -Dtest='com.shop.orderservice.lab6.*Test'`. Đã chạy `NPlusOneTest`, `BatchFetchSizeTest`, `OptimisticLockTest`: 16, 1, 1, 3 câu; `@Version` stock 9 version 1; UPDATE nguyên tử stock 8 và 20 thread thành công đúng 10, stock 0. `OrderIndexExplainTest` cần vài phút vì seed 100 000 dòng.",
            "Khi lỗi: `Could not find a valid Docker environment` thì bật Docker; `OptimisticLockTest` treo thì kiểm tra barrier của ca 20 thread có nằm trước `tx.execute` không; thời gian ms đổi theo máy, so số page và dạng plan chứ không so ms.",
          ],
        },
      ],
    },
  ],
  modelAnswer:
    "Ở order-service em đo N+1 bằng Hibernate statistics trong test: GET /orders với 10 đơn ra 16 câu, tức 1 + 10 + 5 vì còn cấp product; JOIN FETCH và EntityGraph còn 1 câu, batch fetch size 50 còn 3 câu mà không sửa code gọi. Với trừ kho, em cho 2 thread cùng đọc rồi ghi: có @Version thì một bên nhận ObjectOptimisticLockingFailureException và stock còn 9, còn câu UPDATE có điều kiện thì 20 thread tranh 10 sản phẩm đúng 10 thành công, stock về 0. Với query lịch sử đơn trên 100 nghìn dòng, composite index customer_id, status, created_at biến Seq Scan 846 page thành Index Scan Backward 23 page, không còn Sort.",
};
