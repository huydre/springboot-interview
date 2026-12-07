# Review: `database`

Phạm vi: đã đọc toàn văn 3/3 bài, gồm mọi section, snippet, quiz, thẻ và đáp án. Số đo DB của tác giả được giữ theo điều kiện nguồn, không suy ra hiệu năng phổ quát.

## Wrong

Không ghi nhận trong lượt rà này.

## Misleading

1. `interactive-lessons/web/src/data/lessons/db-design.ts:395-433`: Quy trình giảm thời gian khóa không có nghĩa mỗi bước đều nhẹ: `ADD CHECK … NOT VALID` và `SET NOT NULL` vẫn cần lock mạnh; cờ NOT VALID không miễn kiểm tra ghi mới. Ghi lock ở từng bước và chốt backfill tương thích trước khi siết.
2. `interactive-lessons/web/src/data/lessons/index.ts:586-604`: VACUUM thường tái sử dụng chỗ trống, đôi khi cắt page trống ở đuôi và cần lock mạnh trong lúc cắt. Sửa quiz thành diễn giải lần chạy cụ thể, không dạy rằng VACUUM không bao giờ thu hồi file; `pg_repack` cũng cần điều kiện và có pha khóa.
3. `interactive-lessons/web/src/data/lessons/db-design.ts`, `normalize`: địa chỉ giao hàng trên đơn có thể là snapshot lịch sử, không phải bản sao sai của địa chỉ hiện tại. Nêu rõ đang quản lý địa chỉ hiện tại hay địa chỉ lúc đặt hàng trước khi gọi đó là update anomaly; snapshot lịch sử không được JOIN tự đổi theo khách.
4. `interactive-lessons/web/src/data/lessons/index.ts`, `composite`, `composite-depth`: PostgreSQL 18 có B-tree skip scan nên không thể hứa thiếu cột đầu luôn phải quét cả index; gắn quy tắc mô hình/PG16 và thêm điều kiện distinct-leading values, cost. Ngay PG16, index vẫn có thể dùng cho điều kiện cột sau dù phải quét rộng. Index (a,b) không luôn thay thế tốt index (a) nhỏ hơn, cần so workload trước khi xóa.
5. `interactive-lessons/web/src/data/lessons/index.ts`, `cost`: idx_scan=0 không đủ lý do xóa index, nhất là unique/constraint, truy vấn báo cáo hiếm hoặc thống kê mới reset. Kiểm dependency, thời gian quan sát và workload. CREATE INDEX CONCURRENTLY không chạy trong transaction block, thất bại có thể để invalid index; nêu cách kiểm tra/dọn và Flyway non-transactional migration.
6. `interactive-lessons/web/src/data/lessons/sql.ts`, `group-by`, `join`: PostgreSQL cho select cột phụ thuộc PK đã GROUP BY, không bắt mọi cột vào group list. Điều kiện bên phải ở WHERE chỉ loại dòng unmatched khi null-rejecting; IS NULL không biến outer join thành inner. Giới hạn lời nhớ vào điều kiện salary mẫu.
7. `interactive-lessons/web/src/data/lessons/sql.ts`, `pagination`, `hikari`: keyset không luôn đọc đúng 20 entry nếu còn filter, visibility hoặc thiếu index phù hợp. OSIV giữ persistence context, không mặc định giữ physical connection suốt request với mọi acquisition/release mode. Tách vòng đời session và connection; tránh dạy hai thứ là một.
8. `interactive-lessons/web/src/data/lessons/index.ts`, `pg-index-types`, `btree-search`: unique, INCLUDE không áp được lên mọi access method; PostgreSQL chỉ B-tree hỗ trợ unique, GIN không hỗ trợ INCLUDE. “Cây gồm 3 tầng” là hình mẫu, chiều cao phụ thuộc dữ liệu. Sửa thành ví dụ 3 tầng và chỉ rõ hỗ trợ theo access method.

## Interview gap

Không ghi nhận trong lượt rà này.

## Unclear

Không ghi nhận trong lượt rà này.

## Style

Không ghi nhận trong lượt rà này.

## Phạm vi theo thứ tự khóa

- [x] `db-design`: normalization, constraints/key, atomicity, pool, migration/Flyway, hai datasource, replication và ôn tập.
- [x] `index`: B-tree/fanout/types, toàn bộ EXPLAIN/composite/filter, covering, cost/ACID/VACUUM và đáp án.
- [x] `sql`: JOIN/NULL/fan-out, group/window/classic, pagination/keyset, Hikari, NoSQL và toàn bộ quiz.

## Viết lại hay sửa nhỏ

Ưu tiên sửa cục bộ các phát hiện ở trên; chưa đủ bằng chứng để yêu cầu viết lại cả bài.

## Câu hỏi mở

Chỗ nào ghi “Đã đo” cần kèm dữ liệu đầu vào và lệnh tái lập? Không suy ra số đo là sai hoặc chưa từng chạy chỉ vì chưa chạy lại trong review.
