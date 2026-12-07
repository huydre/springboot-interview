# Review: `sql-combine`

Phạm vi: đã đọc toàn văn 4/4 bài, code, bài tập, quiz, cards và modelAnswer. Đối chiếu seed T24 đầy đủ.

## Wrong

1. `interactive-lessons/web/src/data/lessons/sql-subquery.ts`, `four-ways`, final quiz: distractor nói scalar COUNT(*) = 0 chỉ cho một account, không lọc cả danh sách, là sai. Correlated scalar subquery trong WHERE đánh giá cho mỗi account. Thay distractor bằng query thực sự không tương quan; intro scalar viết “tối đa một dòng”, zero rows trả NULL như trap đã dạy.
2. `interactive-lessons/web/src/data/lessons/sql-subquery.ts`, `derived-table`: Oracle không bắt buộc alias cho inline view. Bỏ Oracle khỏi danh sách bắt buộc; giữ alias như convention tốt, phân biệt PostgreSQL trước/sau 16. [Oracle 19 cú pháp table_reference](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/img_text/table_reference.html) ghi `[ t_alias ]` là tuỳ chọn.

## Misleading

1. `interactive-lessons/web/src/data/lessons/sql-join.ts`, `multi-join`; `sql-subquery.ts`, `scalar-subquery`, `correlated`, `derived-table`, `cte`; `sql-set.ts`, `set-label-parens`: SUM/AVG balance hoặc amount và top tiền trộn VND/USD/EUR, trái nguyên tắc đã dạy ở aggregate. Filter/group theo ccy hoặc quy đổi với tỷ giá/mốc rõ; top nominal khác tiền không phải top giá trị kinh tế.
2. `interactive-lessons/web/src/data/lessons/sql-join.ts`, cards/modelAnswer: WHERE trên bảng phải chỉ biến LEFT JOIN thành INNER khi predicate null-rejecting. Bài đã có anti-join IS NULL nên sửa thẻ tuyệt đối, không báo thiếu kiến thức. JOIN cũng không luôn bắt ON: USING và CROSS JOIN có cú pháp khác; giới hạn quy tắc cho ví dụ INNER/LEFT JOIN ... ON đang học.
3. `interactive-lessons/web/src/data/lessons/sql-transform.ts`, `case-when`: CASE không đòi các nhánh có cùng kiểu ngay từ đầu, mà phải chuyển về common type hợp lệ. Dùng wording nhất quán phần COALESCE bài đã dạy.
4. `interactive-lessons/web/src/data/lessons/sql-transform.ts`, `case-report`: SUM(CASE ... ELSE 0 END) cho 0 khi có input rows nhưng không khớp, vẫn NULL khi input rỗng. Thêm COALESCE ngoài SUM nếu yêu cầu luôn số 0; tránh mâu thuẫn aggregate lesson.
5. `interactive-lessons/web/src/data/lessons/sql-transform.ts`, `date-functions`: “30 ngày cuối” với >= DATE '2024-12-31' - INTERVAL '30 days' nhận cả 01/12 và 31/12, là 31 ngày lịch, không có upper bound. Nếu tính 30 ngày gồm ngày chốt, dùng >= 02/12 và < 01/01; nếu rolling 30x24 giờ thì nêu timestamp và instant chốt.
6. `interactive-lessons/web/src/data/lessons/sql-set.ts`, `union-practice`, cards: “đếm/cộng tiền bắt buộc UNION ALL” thiếu grain nghiệp vụ. Giữ duplicates khi mỗi dòng là sự kiện riêng; dedup chỉ khi nhận diện cùng sự kiện. EXCEPT so NULL theo set semantics, anti-join cần NULL-safe comparison như prose đã dạy; đồng bộ thẻ.

## Interview gap

Không ghi nhận riêng.

## Unclear

1. `interactive-lessons/web/src/data/lessons/sql-join.ts:328-334`: cho ba khách cùng thành phố và yêu cầu ghép từng cặp trước tên SELF JOIN/CROSS JOIN; chỉ rõ truy vấn cần chạy để thấy cặp lặp.

## Style

Không ghi nhận riêng.

## Phạm vi theo thứ tự khóa

- [x] `sql-join`: inner/left/anti/multi/self/cross và toàn bộ phần ôn.
- [x] `sql-transform`: CASE/COALESCE/NULLIF/cast/string/date/report và toàn bộ phần ôn.
- [x] `sql-subquery`: scalar/correlated/EXISTS/derived/CTE/four ways và toàn bộ phần ôn.
- [x] `sql-set`: UNION/ALL/INTERSECT/EXCEPT, precedence/labels và toàn bộ phần ôn.

## Viết lại hay sửa nhỏ

Sửa cục bộ. Dùng cùng tiền tệ xuyên chuỗi bài tập, không sửa đáp án mà bỏ prompt.

## Kiểm chứng

PGlite 0.5.17 / PostgreSQL 18.7: scalar rỗng trả NULL; correlated COUNT(*)=0 và NOT EXISTS cùng trả 0 account trên seed. Không suy từ con số 0 rằng hai cách khác semantics; seed hiện account nào cũng có opening entry.

## Câu hỏi mở

Những báo cáo tiền muốn so nominal trong từng ccy hay quy đổi? Chọn một quy ước xuyên khoá.
