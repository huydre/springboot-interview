# Review: `sql-review`

Phạm vi: đã đọc toàn văn 1/1 bài, bài tập/code/quiz/cards/modelAnswer và toàn bộ seed T24.

## Wrong

Không ghi nhận riêng.

## Misleading

1. `interactive-lessons/web/src/data/lessons/sql-capstone.ts`, `reconcile-fix`: ghi đè balance theo tổng entries chỉ đúng giả định lab có opening entries, đầy đủ history và snapshot nhất quán. Production phải điều tra nguồn sai, kiểm soát concurrent writes và audit/approval trước sửa; không dạy UPDATE là quy trình đối soát chung. Seed hiện balance bằng SUM đúng, không có lỗi dữ liệu gốc.
2. `interactive-lessons/web/src/data/lessons/sql-capstone.ts:174-176`, `combine-tables`: prompt gọi metric “dư nợ quá hạn” nhưng query cộng principal ban đầu, cả REPAID vào mẫu số. Seed khoản REPAID LD2400010 còn principal 30 triệu, balance 0; hai OVERDUE tổng principal 100 triệu nhưng số dư nợ 95.834 triệu. Đổi nhãn thành tỷ lệ gốc giải ngân ban đầu theo trạng thái, hoặc định nghĩa outstanding và sửa query/expected values theo live debt tại mốc chốt. Không dùng hai metric thay nhau.

## Interview gap

Không ghi nhận riêng.

## Unclear

Không ghi nhận riêng.

## Style

Không ghi nhận riêng.

## Phạm vi theo thứ tự khóa

- [x] `sql-capstone`: approach/warm-up/combine-tables/analysis/reconcile-fix và toàn bộ phần ôn.

## Viết lại hay sửa nhỏ

Sửa cục bộ metric bài 4 và guardrail bài đối soát. Giữ bài tập kiểm sai có chủ đích.

## Kiểm chứng

PGlite 0.5.17 / PostgreSQL 18.7: kiểm toàn bộ 85 account không có mismatch balance với SUM(entries). Với loan.status='OVERDUE', SUM(principal)=100000000.00, SUM(-account.working_balance)=95834000.00.

## Câu hỏi mở

Metric rủi ro cần dư nợ hiện tại hay gốc giải ngân ban đầu? Prompt phải chốt trước đặt expected result.
