# Review nội dung InterviewLab

**Hoàn tất review toàn văn 94/94 bài, 20/20 course ID theo thứ tự `course.ts`.** Có 95 file lessons vì `pattern-kit.ts` là helper. Đã lưu một report cho mỗi course, gồm riêng 5 nhóm SQL.

Đã đọc toàn bộ `glossary.ts`, `model-answers-en.ts`, `weekly-quiz-cards.ts`, `sd-problems.ts` và từng dòng trong 1.353 dòng fixture `t24-bank.sql`. Reports gồm prose, code, bài tập, quiz, cards và modelAnswer; kiểm thử grader không thay cho review nội dung.

Review tiếp trực tiếp bằng `local/dev` sau khi Devin hết quota; không dùng Devin cho phần hoàn tất. Chỉ sửa báo cáo trong thư mục plan, không sửa ứng dụng, không commit/push/deploy.

Nguồn chuẩn: [quy chuẩn trình bày](../../interactive-lessons/web/docs/lesson-presentation-guide.md), [SteelReed](https://steelreed.com/) và tình huống Cronbell/QueryFence mô tả trong brief. Trang SteelReed hiện mở bằng lộ trình ôn phỏng vấn, không dùng hai thông điệp đó làm bằng chứng trang hiện hành. URL InterviewLab trả trang khởi động; review nội dung dựa trên source, không xác nhận từng widget hay video trên bản deploy.

## Số phát hiện theo khóa

Mỗi mục đánh số trong 5 nhóm severity tính một lần. Một mục có thể chứa nhiều câu cần sửa. Các lỗi cùng nguyên nhân lặp ở nhiều bài trong một course được gộp; số mục không phải số dòng sai hay số bài lỗi.

| Khóa | Bài | Wrong | Misleading | Interview gap | Unclear | Style | Phạm vi |
|---|---:|---:|---:|---:|---:|---:|---|
| [java-core](reports/java-core-review.md) | 7 | 6 | 11 | 0 | 1 | 0 | Toàn văn theo checklist |
| [java-collections](reports/java-collections-review.md) | 5 | 1 | 8 | 0 | 0 | 0 | Toàn văn theo checklist |
| [jvm](reports/jvm-review.md) | 2 | 1 | 7 | 0 | 0 | 0 | Toàn văn theo checklist |
| [concurrency](reports/concurrency-review.md) | 5 | 1 | 8 | 0 | 1 | 0 | Toàn văn theo checklist |
| [design-patterns](reports/design-patterns-review.md) | 6 | 1 | 8 | 1 | 1 | 0 | Toàn văn theo checklist |
| [spring](reports/spring-review.md) | 9 | 2 | 10 | 0 | 1 | 0 | Toàn văn theo checklist |
| [database](reports/database-review.md) | 3 | 0 | 8 | 0 | 0 | 0 | Toàn văn theo checklist |
| [jpa](reports/jpa-review.md) | 8 | 1 | 5 | 0 | 1 | 0 | Toàn văn theo checklist |
| [api-security](reports/api-security-review.md) | 7 | 2 | 12 | 1 | 0 | 0 | Toàn văn theo checklist |
| [cache-messaging](reports/cache-messaging-review.md) | 6 | 2 | 14 | 0 | 1 | 0 | Toàn văn theo checklist |
| [production](reports/production-review.md) | 2 | 1 | 8 | 1 | 0 | 0 | Toàn văn theo checklist |
| [system-design](reports/system-design-review.md) | 7 | 1 | 3 | 8 | 8 | 0 | Toàn văn theo checklist |
| [behavioral](reports/behavioral-review.md) | 5 | 0 | 1 | 3 | 2 | 0 | Toàn văn theo checklist |
| [review](reports/review-review.md) | 2 | 3 | 9 | 0 | 0 | 0 | Toàn văn theo checklist |
| [labs](reports/labs-review.md) | 7 | 0 | 9 | 0 | 1 | 0 | Toàn văn theo checklist |
| [sql-start](reports/sql-start-review.md) | 2 | 1 | 4 | 1 | 1 | 0 | Toàn văn theo checklist |
| [sql-query](reports/sql-query-review.md) | 3 | 4 | 7 | 0 | 0 | 0 | Toàn văn theo checklist |
| [sql-combine](reports/sql-combine-review.md) | 4 | 2 | 6 | 0 | 1 | 0 | Toàn văn theo checklist |
| [sql-pro](reports/sql-pro-review.md) | 3 | 5 | 12 | 0 | 1 | 0 | Toàn văn theo checklist |
| [sql-review](reports/sql-review-review.md) | 1 | 0 | 2 | 0 | 0 | 0 | Toàn văn theo checklist |
| **Tổng** | **94** | **34** | **152** | **15** | **20** | **0** | **221 mục đã ghi nhận** |

## 15 việc ưu tiên

1. [API & Security](reports/api-security-review.md#wrong), `web-vulns.ts:316-323`: viết lại phần phòng SSRF. Phải kiểm soát đích kết nối thực tế và egress, không dạy kiểm tra một kết quả DNS là đủ.
2. [Cache & Messaging](reports/cache-messaging-review.md#wrong), `redis-patterns.ts:118-129,728`: tách fencing để từ chối writer cũ khỏi idempotence để chống xử lý trùng.
3. [System Design](reports/system-design-review.md#wrong), `raft-consensus.ts:49-60,147-149,239-292`, `model-answers-en.ts:134`: phân biệt nhận/append với commit; nhắc điều kiện term hiện tại ở sơ đồ, quiz và đáp án Anh.
4. [Database](reports/database-review.md#misleading), `db-design.ts:395-433`: ghi lock của từng bước migration và điều kiện để bản app cũ tiếp tục ghi mà không lỗi.
5. [SQL](reports/sql-query-review.md#wrong), `sql-aggregate.ts`, `having`, cùng [combine](reports/sql-combine-review.md#misleading) và [window](reports/sql-pro-review.md#misleading): không cộng/xếp hạng tiền VND/USD/EUR như cùng đơn vị. Filter/group theo ccy hoặc định nghĩa FX. Riêng 25/11 có 45 triệu VND và 667 USD, không phải một tổng tiền 45.000.667.
6. [Collections](reports/java-collections-review.md#wrong), `hashmap.ts:131,140,330`: bỏ bảo đảm O(log n) cho mọi lookup sau treeify. Đưa phản ví dụ key cùng hash, không Comparable vào lời giải.
7. [JPA](reports/jpa-review.md#wrong), `tx-pitfalls.ts:83-109`: gắn visibility @Transactional với class proxy/JDK proxy; [Spring Cache](reports/cache-messaging-review.md#misleading), `redis.ts`, `private-method` không nhận cùng quy tắc non-public của Spring 6.
8. [Production](reports/production-review.md#wrong), `observability.ts:342-344`: nói p99 từ histogram là ước lượng, chọn bucket quanh ngưỡng SLO.
9. [Spring](reports/spring-review.md#wrong), `ioc.ts:205-206`: sửa hành vi method `@Bean` private/final trong full configuration, tách lỗi cấu hình khỏi hành vi lite mode.
10. [Concurrency](reports/concurrency-review.md#wrong), `completablefuture.ts:55-56`: bổ sung fallback khi parallelism của common pool quá thấp và đồng bộ đáp án EN.
11. [Ôn tập](reports/review-review.md#wrong), `core-diagrams.ts:175,207`: sửa điều kiện để MVC gọi `afterCompletion`, lưu ý luồng async.
12. [SQL Nâng cao](reports/sql-pro-review.md#wrong), `sql-optimize.ts`, `merge-join`, `merge-pointers`: mô hình tăng cả hai con trỏ bỏ duplicate keys. Hai dòng nối ba dòng cùng key phải cho sáu dòng; thêm điều kiện unique hoặc xử lý nhóm trùng.
13. [SQL Nâng cao](reports/sql-pro-review.md#wrong), `sql-optimize.ts`, `composite-fk`, `sargable-rewrite`: sửa nhận định hai index đơn không kết hợp được và hai vế cột không thể rewrite. Probe có BitmapAnd và parameterized Index Scan.
14. [SQL Capstone](reports/sql-review-review.md#misleading), `sql-capstone.ts:174-176`: tách gốc giải ngân khỏi dư nợ hiện tại; mẫu số hiện còn khoản REPAID. Hai khoản OVERDUE có gốc 100 triệu nhưng balance nợ 95.834 triệu.
15. [Java Core](reports/java-core-review.md#wrong), `exception.ts:86-104,491`: sửa đáp án mẫu checked exception trong lambda theo throws của interface đích. Các lỗi GROUP BY functional dependency, scalar COUNT và hash_mem_multiplier vẫn phải sửa, chi tiết ở 5 SQL reports.

## Viết lại hay sửa nhỏ

- **Viết lại cục bộ**: `web-vulns` phần phòng SSRF, `hashmap` cụm treeify, `raft-consensus` cụm append/commit, `core-diagrams` cụm interceptor MVC, `sql-optimize` mô hình merge join và hai index đơn. Sửa prose, quiz và đáp án cùng lượt để không giữ hai quy tắc trái nhau.
- **Tổ chức lại bài**: `sql-optimize` nên tách reading units đọc plan/index cơ bản, join/bộ nhớ, prepared plan/thiết kế index. Giữ đủ nội dung. Chưa có cơ sở yêu cầu viết lại toàn bộ bài khác.
- **Sửa nhỏ**: Còn lại chủ yếu là gắn phiên bản/cấu hình cho default, sửa đáp án mẫu, mở bằng tình huống có số liệu hoặc bổ sung giới hạn của kỹ thuật. Không thay section ID khi sửa nội dung.

## Câu hỏi còn thiếu hoặc thiếu thực hành

- **Vận hành job**: “Job 02:00 không chạy, làm sao báo động, bỏ hay chạy bù, và tránh job cũ chạy chồng?” Bài Spring đã có duplicate trên nhiều pod; Java Time có DST. Thiếu cách phát hiện dựa trên lần thành công gần nhất và quy tắc phục hồi.
- **Cách ly tenant**: “Làm sao chứng minh trong CI rằng một query mới không đọc/ghi chéo đơn vị?” Authorization đã có scope, membership, khóa cache và nhắc RLS. Thiếu bài kiểm tra âm trên hai tenant với role ứng dụng; không phải thiếu cả chủ đề.
- **System design**: “Khi nào tách shard thay vì thêm read replica?”, “gRPC hay REST cho lời gọi này?”, “Raft phục hồi follower tụt xa sau snapshot thế nào?”, “CQRS, event sourcing và outbox khác nhau ở đâu?”. Một số chủ đề đã được nhắc, nhưng thiếu điều kiện chọn hoặc bài luyện áp dụng.
- **Model dữ liệu**: “Nếu tài khoản phải cùng đơn vị với khách, DB bảo đảm bằng gì?” So sánh khóa ngoại ghép với kiểm tra tầng ứng dụng, tách yêu cầu này khỏi ngữ nghĩa fixture T24 hiện tại.
- **Behavioral**: “Tell me about yourself”, “Why should we hire you?”, “Where do you see yourself in five years?”, và cách trình bày quyết định khi live coding hoặc nhận take-home.
- **Design patterns**: “Chuyển Observer từ đồng bộ sang async làm thay đổi thứ tự, lỗi và ranh giới transaction thế nào?”

## Kiểm chứng đã chạy

- OpenJDK 21.0.12.1: `keyMiss=null equalsCalls=65` với 64 khóa cùng hash không Comparable; `supplyAsync=Thread-0` khi đặt `-XX:ActiveProcessorCount=1`; `NoClassDefFoundError cause=ExceptionInInitializerError` ở lần truy cập class lỗi thứ hai.
- OpenJDK 21.0.12.1: `Australia/Lord_Howe DST transition minutes: -30`; `SAM with equals, hashCode and default: A`; `No target instance: run`. Probe nằm ngoài repo, trong scratchpad brief chỉ định.
- `node scripts/verify-sql-exercises.mjs` tại `interactive-lessons/web`: `all good (14 lessons)`, gồm 13 bài SQL và `sql` trong nhóm Database. Kết quả chứng minh grader và các ca script chọn, không chứng minh mọi kết luận trong prose.
- Probe PGlite 0.5.17, PostgreSQL 18.7: scalar subquery rỗng trả `NULL`; truy vấn `SELECT company_id, name FROM company GROUP BY company_id` hợp lệ và cho 5 dòng trên T24.
- Probe bổ sung PGlite 0.5.17 / PostgreSQL 18.7: `hash_mem_multiplier=2`; hai index đơn được kết hợp bằng BitmapAnd; join `a=b-1` có parameterized Index Scan; hai và ba duplicate key nối ra 6 dòng. `array_agg` giữ NULL; SUM(CASE...) trên tập rỗng trả NULL.
- Probe seed: 0 mismatch giữa 85 account balance và SUM(entries); hai khoản OVERDUE có tổng principal 100000000.00, tổng nợ theo balance 95834000.00. Ngày 25/11/2024 có 2 lệnh USD tổng 667.00 và 2 lệnh VND tổng 45000000.00.
- Đối chiếu tài liệu gốc: [Spring Cache visibility](https://docs.spring.io/spring-framework/reference/integration/cache/annotations.html), [Oracle alias tuỳ chọn](https://docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/img_text/table_reference.html), [SQLite RETURNING](https://www.sqlite.org/lang_returning.html), [PostgreSQL index-only visibility](https://www.postgresql.org/docs/18/indexes-index-only-scans.html). Không chạy Oracle/Spring/broker thật trong lượt này.

## Câu hỏi mở

1. Chốt phiên bản tham chiếu cho SQL nhập môn: PGlite/PostgreSQL 18 như sandbox, hay yêu cầu phần chính dùng cú pháp tương thích PostgreSQL 16 rồi ghi riêng phần mới?
2. Các số đo Spring, JVM và broker có lệnh/fixture độc lập để học viên chạy lại không? Nếu không, đánh dấu rõ số minh họa và giới hạn phần có thể xác nhận.
3. Chọn phạm vi Mid/Senior cho snapshot Raft, CQRS và cách ly tenant ở DB; đừng kéo dài đường học chính chỉ để thêm quiz.
4. Metric capstone cần dư nợ hiện tại hay gốc giải ngân ban đầu? Chốt tên metric, mốc thời gian và expected values cùng lúc.

Status: DONE_WITH_CONCERNS
Đã review toàn văn 94/94 bài và lưu 20 reports, ghi nhận 221 mục cần xử lý; chưa sửa nội dung bài, chưa xác nhận mọi widget/video hay tái lập mọi benchmark.
