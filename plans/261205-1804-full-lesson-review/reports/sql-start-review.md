# Review: `sql-start`

Phạm vi: đã đọc toàn văn 2/2 bài, code, bài tập, quiz, cards và modelAnswer. Đã đọc toàn bộ 1.353 dòng `src/data/sql/t24-bank.sql`. Đường dẫn bài dưới đây thuộc `interactive-lessons/web/src/data/lessons/`.

## Wrong

1. `interactive-lessons/web/src/data/lessons/sql-foundation.ts`, `data-type`: `char(3)` không bắt đầu vào phải đúng 3 ký tự. PostgreSQL nhận chuỗi ngắn và đệm khoảng trắng. Sửa thành fixed-length blank-padded, muốn bắt mã đúng ba ký tự cần kiểm tra nghiệp vụ/constraint riêng.

## Misleading

1. `interactive-lessons/web/src/data/lessons/sql-foundation.ts`, `data-type`: “cột tiền luôn numeric(18,2)” biến lựa chọn fixture thành luật. Precision/scale theo tiền tệ và nghiệp vụ, integer minor units cũng hợp lệ. Ví dụ float phải cast rõ: literal `0.1 + 0.2 = 0.3` trong PostgreSQL mặc định là numeric và trả true.
2. `interactive-lessons/web/src/data/lessons/sql-foundation.ts`, `foreign-key`, cards: định nghĩa FK chỉ trỏ PK và chặn xoá cha cần giới hạn. FK còn tham chiếu UNIQUE phù hợp, cột FK có thể NULL; chặn xoá là policy mặc định, không phủ định CASCADE/SET NULL bài đã dạy. Đồng bộ thẻ với `fk-on-delete`.
3. `interactive-lessons/web/src/data/lessons/sql-erd.ts`, `cardinality`, `keys-schema`: “N-N không vẽ thẳng được” lẫn ERD conceptual với mapping bảng; “FK luôn phía nhiều” bỏ qua 1-1 bài cũng dạy. Nói N-N cần bảng nối khi triển khai relational chuẩn; 1-N đặt FK phía nhiều, 1-1 chọn phía theo optionality. Bảng liên kết còn có thể mang lịch sử/vòng đời riêng.
4. `interactive-lessons/web/src/data/lessons/sql-erd.ts`, `normal-2nf`, `normal-3nf`: định nghĩa candidate key thiếu tính tối thiểu; quy tắc chuẩn hoá phải xét mọi candidate key, không chỉ PK chọn sẵn. Thêm “superkey tối thiểu”, giải thích 3NF rút gọn đang giả định thuộc tính không khoá, không biến ví dụ thành định nghĩa hình thức đầy đủ.

## Interview gap

1. `interactive-lessons/web/src/data/lessons/sql-erd.ts`, `create-table`: “Làm sao bắt buộc tài khoản và khách hàng cùng đơn vị khi nghiệp vụ yêu cầu?” Fixture dùng FK công ty độc lập. So sánh FK ghép với kiểm tra ứng dụng, không tự áp yêu cầu này vào dataset.

## Unclear

1. `interactive-lessons/web/src/data/lessons/sql-foundation.ts`, `database-table`: mở bằng “ngân hàng có bao nhiêu chi nhánh và ở đâu?”, cho đọc vài dòng `company` rồi mới định nghĩa database/bảng/cột.

## Style

Không ghi nhận riêng.

## Phạm vi theo thứ tự khóa

- [x] `sql-foundation`: kiểu, PK/FK/ON DELETE, NULL, dataset, toàn bộ phần ôn.
- [x] `sql-erd`: ERD/cardinality, schema/DDL, normalization 1NF/2NF/3NF, toàn bộ phần ôn.

## Viết lại hay sửa nhỏ

Sửa cục bộ. Giữ bài tập schema, bổ sung điều kiện ngay cạnh quy tắc.

## Kiểm chứng

PGlite 0.5.17 / PostgreSQL 18.7: `length('A'::char(3)) = 1`; `0.1 + 0.2 = 0.3` trả `true`. Seed là dữ liệu hư cấu, không bằng chứng hành vi sản phẩm Temenos thật.

## Câu hỏi mở

Chốt PostgreSQL 18 là phạm vi chính hay thêm nhãn portability cho phần nhập môn?
