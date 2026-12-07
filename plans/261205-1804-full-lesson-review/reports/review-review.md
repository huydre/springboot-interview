# Review: `review`

Phạm vi: đã đọc toàn văn 2 bài theo thứ tự khóa, gồm prose, sơ đồ trong source, quiz, đáp án mẫu và thẻ ôn. Không xác nhận video hoặc widget trên bản deploy.

## Wrong

1. `interactive-lessons/web/src/data/lessons/core-diagrams.ts:175,207`: `afterCompletion` chỉ gọi trên interceptor phù hợp khi `preHandle` đã trả true; luồng async còn có callback riêng trước redispatch. Sửa cả sơ đồ lẫn quiz, gắn điều kiện vào câu nhớ.
2. `interactive-lessons/web/src/data/model-answers-en.ts:133-134`: HTTP nói text/TCP chỉ đúng ví dụ HTTP/1.x, trái phần HTTP/2 và 3. Raft thiếu điều kiện chỉ đếm đa số trực tiếp cho entry ở term hiện tại, entry cũ có thể commit gián tiếp. Đồng bộ với bài gốc.
3. `interactive-lessons/web/src/data/weekly-quiz-cards.ts:41-42`: Xóa trực tiếp khỏi `ArrayList` trong `for-each` không bảo đảm ném `ConcurrentModificationException`. Kiểm trên JDK 21 với `[1,2,3,4]`, xóa `3`: vòng lặp in `1`, `2`, `3`, kết thúc không lỗi; list còn `[1, 2, 4]`. Đổi đáp án thành fail-fast theo khả năng phát hiện, giữ hai cách an toàn.

## Misleading

1. `interactive-lessons/web/src/data/model-answers-en.ts:46,126,132`: Phân biệt DB commit và offset commit ở Kafka, local transaction manager với JTA/XA, một lần giao RabbitMQ với cả vòng đời job. Sửa đáp án EN để không biến trường hợp cụ thể thành quy tắc tổng quát.
2. `interactive-lessons/web/src/data/glossary.ts:23,28,48-49`: Probe JDK 21 cho `No target instance: run`, `Australia/Lord_Howe DST transition minutes: -30`, `SAM with equals, hashCode and default: A`. Proxy triển khai interface không bắt buộc có target; DST không luôn dịch một giờ; điều kiện SAM bỏ qua chữ ký public của Object, cho phép default/static.
3. `interactive-lessons/web/src/data/glossary.ts:41-45,69`: Rollback chỉ áp thay đổi transactional, không hứa hoàn tác tác dụng ngoài DB hoặc PostgreSQL sequence; consumer group không hứa exactly-once. Đổi ví dụ và tách phân công partition khỏi redelivery.
4. `interactive-lessons/web/src/data/weekly-quiz-cards.ts:224-225`: Một thread là mặc định của scheduler cụ thể, không phải mọi Spring Boot; ShedLock loại lần đồng thời nhưng không chạy bù hay bảo đảm exactly once. Gắn điều kiện và dẫn lại phần scheduler.
5. `interactive-lessons/web/src/data/weekly-quiz-cards.ts:302-311`: 101 query đòi mỗi order có collection lazy chưa load và không batch; `MultipleBagFetchException` áp khi fetch đồng thời nhiều bag, không phải mọi `List`. Thêm điều kiện vào hai câu hỏi, phân biệt list có thứ tự lưu bằng `@OrderColumn` với bag.
6. `interactive-lessons/web/src/data/weekly-quiz-cards.ts:367-368`: Câu trả lời chỉ đúng token JWS ký trong bài; JWT dạng JWE có payload mã hóa. Đổi câu hỏi thành “Payload JWT dạng JWS có được mã hóa không?”.
7. `interactive-lessons/web/src/data/lessons/weekly-quiz.ts:39-42`: quiz `Integer 128` thiếu giả định cấu hình cache mặc định. JDK 21.0.12.1 với `jshell -R-XX:AutoBoxCacheMax=256` in `128 same reference: true`. Ghi rõ HotSpot mặc định trong đề; giữ lời khuyên dùng `equals()`.
8. `interactive-lessons/web/src/data/lessons/core-diagrams.ts`, `transaction` và `jpa`: checked exception chỉ commit theo quy tắc rollback mặc định và nếu transaction chưa bị đánh dấu rollback-only. `REQUIRED` cùng transaction phải xét lỗi thỏa quy tắc rollback. Entity chỉ detached lúc kết thúc transaction nếu persistence context tương ứng đóng; quan hệ đã nạp vẫn đọc được, và `merge` có thể trả instance managed đã có. Bổ sung các giả định vào sơ đồ và quiz.
9. `interactive-lessons/web/src/data/lessons/core-diagrams.ts`, `jpa` và `security-cache`: `1 + N/50` bỏ sót batch cuối ở mô hình đơn giản; `@EntityGraph` không bảo đảm đúng một câu SQL. Cấu hình fetch-join pagination có thể báo lỗi thay vì phân trang trong bộ nhớ. Phân biệt `@CacheEvict` sau method trả về với eviction sau commit; nêu cấu hình cache transaction-aware hoặc callback sau commit.

## Interview gap

Không ghi nhận trong lượt rà này.

## Unclear

Không ghi nhận trong lượt rà này.

## Style

Không ghi nhận trong lượt rà này.

## Phạm vi theo thứ tự khóa

- [x] `core-diagrams`: cơ chế transaction, JPA, Java/Spring, Security/cache, quiz và đáp án mẫu.
- [x] `weekly-quiz`: phương pháp ôn, thẻ tuần 1–7, mock tuần 8, quiz và đáp án mẫu.
- `weekly-quiz-cards.ts`: đã đọc toàn bộ, gồm 7 nhóm và bộ câu hỏi mock cuối.

## Viết lại hay sửa nhỏ

Viết lại cụm sơ đồ/quiz vòng đời MVC và đồng bộ đáp án Anh; không cần viết lại bài tuần.

## Câu hỏi mở

Chỗ nào ghi “Đã đo” cần kèm dữ liệu đầu vào và lệnh tái lập? Không suy ra số đo là sai hoặc chưa từng chạy chỉ vì chưa chạy lại trong review.
