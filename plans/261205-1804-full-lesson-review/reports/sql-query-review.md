# Review: `sql-query`

Phạm vi: đã đọc toàn văn 3/3 bài, gồm code, bài tập, quiz, cards và modelAnswer. Đối chiếu seed T24 đầy đủ.

## Wrong

1. `interactive-lessons/web/src/data/lessons/sql-aggregate.ts`, `group-rules`, cards, modelAnswer: PostgreSQL cho phép chọn cột không aggregate nếu GROUP BY chứa PK của bảng đó. Sửa quy tắc tuyệt đối, minh hoạ `SELECT company_id, name FROM company GROUP BY company_id`. Không suy PostgreSQL nhận mọi functional dependency qua mọi subquery.
2. `interactive-lessons/web/src/data/lessons/sql-aggregate.ts`, `sum-avg`, cards, modelAnswer: “mọi aggregate bỏ NULL trừ COUNT(*)” sai với `array_agg`, `json_agg`. Giới hạn phát biểu cho COUNT(col), SUM, AVG, MIN, MAX đang học. SUM/AVG cũng không cùng hỗ trợ date như MIN/MAX; tách kiểu đầu vào thay viết chung “số hoặc ngày”.
3. `interactive-lessons/web/src/data/lessons/sql-aggregate.ts`, `having`: prose cộng 4 lệnh ngày 2024-11-25 thành 45.000.667, trộn 45.000.000 VND với 667 USD. Bài tập đã tránh cộng khác tiền tệ. Sửa prose theo số lệnh/số loại tiền hoặc tách tổng theo ccy.
4. `interactive-lessons/web/src/data/lessons/sql-filter.ts`, `like-ilike`: “ILIKE chỉ có PostgreSQL” sai tính độc quyền, ví dụ DuckDB cũng có. Sửa thành extension không thuộc SQL chuẩn, kiểm dialect đích.

## Misleading

1. `interactive-lessons/web/src/data/lessons/sql-filter.ts`, `where-basic`, `like-ilike`: kết quả fixture đúng nhưng `=`/LIKE phụ thuộc collation. PostgreSQL 18 có LIKE với nondeterministic collation. Gắn phân biệt hoa thường với collation sandbox, không hứa mọi PostgreSQL luôn vậy.
2. `interactive-lessons/web/src/data/lessons/sql-select.ts`, `execution-order`; `sql-filter.ts`, `where-basic`: tiêu đề “chạy thật” lẫn thứ tự logic với kế hoạch vật lý. Đổi thành thứ tự xử lý logic để giải thích alias; optimizer có thể đẩy filter, dùng index, dừng sớm.
3. `interactive-lessons/web/src/data/lessons/sql-select.ts`, `alias`: Unicode hợp lệ không tự đòi nháy kép. Nêu nháy kép cần cho khoảng trắng/ký tự đặc biệt và giữ nguyên case, không chỉ vì tên tiếng Việt có dấu.
4. `interactive-lessons/web/src/data/lessons/sql-select.ts`, `execution-order`: LIMIT không chỉ nhận literal. Expression/subquery độc lập dòng hiện tại có thể hợp lệ; alias/cột từ từng dòng của chính query không dùng làm LIMIT. Thay giải thích “chỉ nhận một số” bằng ràng buộc đó.
5. `interactive-lessons/web/src/data/lessons/sql-select.ts`, phần top số dư: đáp án chỉ ORDER BY working_balance thiếu tie-break. Thêm account_id; nêu top số dư cùng ccy hoặc quy đổi, vì account có VND/USD/EUR, không xếp giàu nghèo bằng nominal balance khác đơn vị.
6. `interactive-lessons/web/src/data/lessons/sql-filter.ts`, `limit-offset`, quiz/modelAnswer: ORDER BY duy nhất giải quyết hoà, không ngăn duplicate/missing giữa các request khi dữ liệu đổi. Nêu điều kiện cùng snapshot; keyset giảm dịch trang nhưng không tự tạo snapshot bất biến.
7. `interactive-lessons/web/src/data/lessons/sql-filter.ts`, `order-by`, cards: “NULL lớn nhất” chỉ là default sort policy. Viết NULLS LAST với ASC, NULLS FIRST với DESC; không khiến `NULL > x` thành TRUE.

## Interview gap

Không ghi nhận riêng. Không coi thiếu quiz riêng là thiếu kiến thức.

## Unclear

Không ghi nhận riêng.

## Style

Không ghi nhận riêng.

## Phạm vi theo thứ tự khóa

- [x] `sql-select`: SELECT/alias/expression/DISTINCT/order/LIMIT và toàn bộ phần ôn.
- [x] `sql-filter`: logic/LIKE/NULL/order/paging và toàn bộ phần ôn.
- [x] `sql-aggregate`: COUNT/SUM/AVG/group/HAVING/report và toàn bộ phần ôn.

## Viết lại hay sửa nhỏ

Sửa cục bộ, đồng bộ quiz/cards/modelAnswer với điều kiện trong prose.

## Kiểm chứng

PGlite 0.5.17 / PostgreSQL 18.7: GROUP BY company PK rồi chọn name cho 5 dòng; `array_agg` trên 1 và NULL trả `[1,null]`; ngày 2024-11-25 có USD 2 lệnh/667.00 và VND 2 lệnh/45000000.00. [DuckDB ILIKE](https://duckdb.org/docs/stable/sql/functions/pattern_matching.html), [PostgreSQL pattern matching](https://www.postgresql.org/docs/18/functions-matching.html).

## Câu hỏi mở

Chọn collation và dialect tham chiếu rõ cho quiz nhập môn.
