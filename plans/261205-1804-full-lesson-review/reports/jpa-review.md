# Review khóa JPA (8 bài)

Phạm vi: tx-proxy, tx-pitfalls, propagation, isolation, tx-template, entity-lifecycle, n-plus-one, locking. Đọc toàn bộ prose, quiz, model answer, cards và timeline JSON của từng file trong `interactive-lessons/web/src/data/lessons/`. Các claim "Đã đo" được ghi nhận như claim của tác giả (không chạy lại được trong review này); các claim không gắn điều kiện được đánh dấu.

## Wrong

1. `interactive-lessons/web/src/data/lessons/tx-pitfalls.ts:107` và `:109`: "`public`, `protected`, package-private gọi qua proxy đều `active=true` (Spring 6)" và "`private` chỉ gọi được nội bộ nên luôn là self-invocation". Đúng với CGLIB proxy, nhưng bài không nói rõ đây là hành vi của **CGLIB** (Spring Boot mặc định). Nếu `spring.aop.proxy-target-class=false` và bean có interface, JDK proxy chỉ chặn method của interface: `protected` và package-private không nằm trong interface sẽ không qua proxy, `active=false`. Hệ quả: câu predict ở `:83-91` ("Spring 6, method protected, gọi từ bean khác qua proxy. Có transaction không?" → "Có") chỉ đúng khi proxy là CGLIB. Sửa: ghi rõ "với CGLIB proxy (mặc định Boot)" trong intro và trong explain của predict.

## Misleading

1. `interactive-lessons/web/src/data/lessons/isolation.ts:168`: Quiz `FOR UPDATE` trên hàng chưa tồn tại phải nêu PostgreSQL. MySQL InnoDB có thể khóa khoảng dưới REPEATABLE READ tùy truy vấn và index. Dẫn sang phần next-key và dùng constraint cho invariant nghiệp vụ thay vì dựa vào một ví dụ khóa.
2. `interactive-lessons/web/src/data/lessons/locking.ts:194`: Gắn `FOR NO KEY UPDATE` với SQL quan sát trong cấu hình thử, không dùng làm hợp đồng JPA; khuyên xem SQL thực tế theo dialect, lock mode và phiên bản.
3. `interactive-lessons/web/src/data/lessons/entity-lifecycle.ts:212`: Nêu `SEQUENCE` là hành vi của provider/dialect trong cấu hình minh họa, không phải JPA bảo đảm cho `@GeneratedValue` không tham số.
4. `interactive-lessons/web/src/data/glossary.ts:54-58`: Phân biệt persistence context theo transaction với OSIV/extended; dirty tracking được enhancement có thể ghi nhận thuộc tính thay đổi thay vì chỉ so snapshot; mặc định OSIV chỉ áp dụng trong servlet JPA auto-config phù hợp.
5. `interactive-lessons/web/src/data/glossary.ts:59`: Lock nhả khi transaction kết thúc, kể cả rollback. Trong PostgreSQL, `SELECT` thông thường vẫn có thể đọc qua MVCC, trong khi thao tác tranh chấp lock có thể chờ hoặc dùng `NOWAIT`/`SKIP LOCKED`.

## Interview gap

Không ghi nhận câu hỏi substantively chưa được dạy trong nhóm đã rà. Các câu về so sánh `REQUIRES_NEW` với `NESTED`, debug transaction và phát hiện N+1 có thể dùng cho mock interview, nhưng thiếu quiz riêng không phải thiếu nội dung.

## Unclear

1. `interactive-lessons/web/src/data/lessons/tx-template.ts:134`: Nêu “tên” là tên transaction thấy trong log và tách resource còn gắn với thread khỏi khả năng commit thay đổi mới trong listener sau commit.

## Style

Không ghi nhận lỗi style cần sửa riêng.

## Coverage checklist

- [x] tx-proxy.ts: đọc toàn bộ, 6 sections, model answer, cards, timeline.
- [x] tx-pitfalls.ts: đọc toàn bộ, 5 sections + 2 parts, model answer, cards, timeline.
- [x] propagation.ts: đọc toàn bộ, 6 sections, model answer, cards, timeline.
- [x] isolation.ts: đọc toàn bộ, 6 sections + 3 parts, model answer, cards, timeline.
- [x] tx-template.ts: đọc toàn bộ, 5 sections + 2 parts, model answer, cards, timeline.
- [x] entity-lifecycle.ts: đọc toàn bộ, 7 sections + 5 parts, model answer, cards, timeline.
- [x] n-plus-one.ts: đọc toàn bộ, 4 sections + 3 parts, model answer, cards, timeline.
- [x] locking.ts: đọc toàn bộ, 5 sections + 5 parts, model answer, cards, timeline.
- [x] glossary.ts: đọc các entry liên quan JPA (persistence-context, dirty-checking, flush, n-plus-one, osiv, pessimistic-lock).

## Rewrite vs small edits

- **Small edits**: Tất cả 8 bài đều có nền tảng tốt, cấu trúc rõ, đo lường cụ thể. Các vấn đề chủ yếu là thiếu điều kiện (version, DB, config) và một số câu hỏi phỏng vấn chưa có. Không cần rewrite toàn bộ.
- **Cân nhắc rewrite nhẹ**: `isolation.ts` phần MySQL next-key lock (dài, kỹ thuật, chưa chạy) có thể tách thành bài riêng hoặc rút gọn nếu muốn giữ nhịp; `entity-lifecycle.ts` phần repository (rất dài, 300+ dòng) có thể tách thành bài "Spring Data JPA" riêng nếu muốn mỗi bài tập trung hơn.

## Open questions

1. Các claim "Đã đo" trong các bài đều ghi "Spring Boot 3.5.x, Hibernate 6.6, PostgreSQL 16/17, H2 2.3". Cần xác nhận các số liệu này có được đo thật không hay chỉ là minh họa; nếu là minh họa thì nên đổi thành "Ví dụ" hoặc "Kịch bản".
2. `tx-pitfalls.ts:187` nói "Đã chạy (Spring Boot 3.5.16, PostgreSQL 17)" cho `@Async` + `findById` ra `found=false`. Cần xác nhận test này có thực sự chạy trên PostgreSQL 17 hay chỉ trên H2; nếu chỉ trên H2 thì kết quả có thể khác trên PostgreSQL (READ COMMITTED vs REPEATABLE READ).
3. `locking.ts:194` nói "Hibernate 6 sinh `for no key update`". Cần xác nhận đây là hành vi mặc định của Hibernate 6.6 hay chỉ khi có cấu hình cụ thể; nếu chỉ khi có `@Version` thì cần ghi rõ.
4. `entity-lifecycle.ts:329` nói "`join fetch` collection kèm `Pageable` thì `countQuery` riêng cũng không cứu được". Cần xác nhận hành vi này trên Hibernate 6.6 là cố định hay có thể thay đổi ở phiên bản sau.
