# Review: `sql-pro`

Phạm vi: đã đọc toàn văn 3/3 bài, gồm 1.200 dòng sql-optimize, toàn bộ code/quiz/cards/modelAnswer. Không coi plan cost là thời gian đã đo.

## Wrong

1. `interactive-lessons/web/src/data/lessons/sql-optimize.ts`, `composite-fk`: hai index đơn không buộc chọn một rồi filter. PostgreSQL có BitmapAnd kết hợp hai index. Thêm plan phản ví dụ, giải thích index ghép vẫn có lợi theo selectivity, thứ tự và workload, không bán bằng giới hạn không tồn tại.
2. `interactive-lessons/web/src/data/lessons/sql-optimize.ts`, `merge-join`, `merge-pointers`: “mỗi dòng một lần, N+M” và match rồi tăng cả hai con trỏ bỏ mất duplicate keys. Hai dòng key=1 nối ba dòng key=1 phải ra sáu dòng. Gắn mô hình hai con trỏ hiện tại với unique keys; trường hợp tổng quát xử lý nhóm trùng/mark-restore, chi phí còn có kích thước output.
3. `interactive-lessons/web/src/data/lessons/sql-optimize.ts`, `sargable-rewrite`: không thể kết luận `a+1=b` không viết lại được vì hai vế đều cột. Trong miền số an toàn, `a=b-1` cho parameterized index scan khi b từ outer row. Nêu nguy cơ overflow làm khác hành vi lỗi, không coi biến đổi đại số luôn an toàn.
4. `interactive-lessons/web/src/data/lessons/sql-optimize.ts`, `hash-spill`: ngưỡng hash là work_mem × hash_mem_multiplier, PG18 mặc định hệ số 2, không chỉ work_mem. Sửa cả giải thích Batches và lời khuyên tăng bộ nhớ. [PostgreSQL](https://www.postgresql.org/docs/18/runtime-config-resource.html#GUC-HASH-MEM-MULTIPLIER).
5. `interactive-lessons/web/src/data/lessons/sql-dml.ts`, cards/modelAnswer: RETURNING không chỉ PostgreSQL có. SQLite hỗ trợ INSERT/UPDATE/DELETE RETURNING từ 3.35.0. Sửa thành cú pháp không thuộc SQL chuẩn, khả năng/cú pháp tuỳ engine; không suy mọi dialect tương đương. [SQLite](https://www.sqlite.org/lang_returning.html).

## Misleading

1. `interactive-lessons/web/src/data/lessons/sql-window.ts`, `over-basics`, `partition-order`, `ranking`, `top-n-where`: tổng/trung bình/tỷ lệ và top balance trộn VND/USD/EUR. Filter hoặc PARTITION BY ccy, hoặc định nghĩa FX trước; không so nominal tiền khác loại.
2. `interactive-lessons/web/src/data/lessons/sql-window.ts`, `lag-lead`: tham số default thứ ba chỉ dùng khi offset row không tồn tại, không thay NULL của row có thật. Sửa câu “thay NULL”, phân biệt COALESCE.
3. `interactive-lessons/web/src/data/lessons/sql-window.ts`, `running-total`: tổng entries thành balance đúng vì seed có opening entry và đủ history. Ghi giả định ngay cạnh ví dụ; nếu chỉ lấy một kỳ phải cộng opening balance. Không báo seed sai.
4. `interactive-lessons/web/src/data/lessons/sql-dml.ts`, `insert-upsert`: INSERT IGNORE còn chuyển một số lỗi khác thành warning, không chỉ bỏ duplicate. Nêu phạm vi trước so với ON CONFLICT DO NOTHING; catch DataIntegrityViolationException trong transaction cũng cần boundary rõ vì transaction có thể rollback-only.
5. `interactive-lessons/web/src/data/lessons/sql-dml.ts`, `transaction`: “việc duy nhất là ROLLBACK” quá tuyệt đối nếu đã tạo SAVEPOINT. Sửa thành rollback transaction hoặc ROLLBACK TO SAVEPOINT hợp lệ; không coi savepoint là thiếu cả khoá.
6. `interactive-lessons/web/src/data/lessons/sql-dml.ts`, `acid-transfer`: durability qua mất điện phụ thuộc fsync/synchronous_commit và storage giữ lời hứa. Giữ caveat PGlite in-memory có sẵn; thêm điều kiện PostgreSQL persistent, không hứa mọi cấu hình COMMIT đều chịu power loss.
7. `interactive-lessons/web/src/data/lessons/sql-optimize.ts`, `scan-types`: Index Only Scan vẫn có thể đọc heap kiểm MVCC visibility. Thêm visibility map/all-visible và Heap Fetches; covering columns chỉ đủ điều kiện dữ liệu. [PostgreSQL](https://www.postgresql.org/docs/18/indexes-index-only-scans.html).
8. `interactive-lessons/web/src/data/lessons/sql-optimize.ts`, `order-index-match`: Buffers đếm accesses, không phải unique pages hay số physical I/O chính xác. Gắn đơn vị vào so sánh trước/sau, phân biệt hit/read và số trang riêng biệt.
9. `interactive-lessons/web/src/data/lessons/sql-optimize.ts`, `plan-cache`: không bảo đảm EXPLAIN giống từng chữ. Năm custom plan đầu thuộc auto và statement có tham số phù hợp; generic plan có thể invalidated bởi DDL/stats/search_path. Chỉ phần structural dùng làm kỳ vọng, không pin timing.
10. `interactive-lessons/web/src/data/lessons/sql-optimize.ts`, `plan-cache-like`: tự tính lexical upper bound ở app cần alphabet/collation và escaping rõ. Giới hạn ví dụ prefix ASCII xác định, giữ residual LIKE hoặc dùng custom plan; không khuyên áp công thức cho mọi pattern có %/_ và collation.
11. `interactive-lessons/web/src/data/lessons/sql-optimize.ts`, `index-cost`, `index-write-cost`: lời mở DELETE cập nhật mọi index ngay mâu thuẫn phần sau đã dạy MVCC/VACUUM; UPDATE có HOT cũng không luôn ghi mọi index. Đồng bộ trap/cards với giải thích chi tiết, không phủ nhận chi phí ghi nói chung.
12. `interactive-lessons/web/src/data/lessons/sql-optimize.ts`, `composite-fk`, cards/modelAnswer: “lọc b không dùng (a,b)” mâu thuẫn skip scan PG18 ngay trong prose. Phân biệt dùng được với hiệu quả; không có FK index cũng không khiến mọi JOIN/delete bắt buộc full child scan, còn tuỳ plan và early stop.

## Interview gap

Không ghi nhận riêng.

## Unclear

1. `interactive-lessons/web/src/data/lessons/sql-optimize.ts`, `scan-types`, `join-methods` đến `join-order`: một phần lồng năm mục join rồi còn sargability/plan cache/index writes, cả bài 1.200 dòng. Chia reading units: đọc plan/index cơ bản; join/memory; prepared plan và thiết kế index. Mỗi unit có một query chậm, một quyết định, một giới hạn; không cắt nội dung.

## Style

Không ghi nhận riêng.

## Phạm vi theo thứ tự khóa

- [x] `sql-window`: OVER/partition/rank/LAG/frame/ROWS-RANGE/top-N và toàn bộ ôn tập.
- [x] `sql-dml`: INSERT/upsert/UPDATE/DELETE/constraints/transaction/ACID và toàn bộ ôn tập.
- [x] `sql-optimize`: toàn văn index/plans/scans/sort/ESR/5 join parts/sargability/custom-generic/partial/write/composite-FK và ôn tập.

## Viết lại hay sửa nhỏ

Viết lại cục bộ mô hình merge join và giải thích hai index đơn. Tổ chức lại reading units sql-optimize; phần khác sửa điều kiện và đáp án.

## Kiểm chứng

PGlite 0.5.17 / PostgreSQL 18.7: hash_mem_multiplier=2; join hai và ba duplicate key cho 6 dòng. Bảng 100.000 dòng, b=i%100, c=i%101, index riêng b/c: EXPLAIN WHERE b=1 AND c=2 có BitmapAnd, hai Bitmap Index Scan. Join outer VALUES(100),(200) với a=b-1 có Nested Loop, Index Scan, `Index Cond: (a = ("*VALUES*".column1 - 1))`. Probes không thay dữ liệu repo.

## Câu hỏi mở

Chốt mức nội dung nâng cao bắt buộc và vị trí reading units; không rút scope bằng xoá bài.
