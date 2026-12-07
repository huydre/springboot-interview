# Review: `cache-messaging`

Phạm vi: đã đọc toàn văn 6/6 bài, gồm code, quiz, thẻ và đáp án. Không chạy lại broker/benchmark của tác giả; phân biệt rõ số đo đơn lẻ, mô phỏng và thiết kế chưa chạy.

## Wrong

1. `interactive-lessons/web/src/data/lessons/redis-patterns.ts:118-129,728`: Idempotence không thay thế fencing: lệnh ghi đã lỗi thời có thể chỉ chạy một lần mà vẫn đè giá trị mới. Tách chống retry trùng khỏi chặn writer cũ; giữ ví dụ storage so token.
2. `interactive-lessons/web/src/data/lessons/kafka.ts`, `modelAnswer`, `delivery`: đáp án nhận đã chạy consumer idempotent bỏ qua cả 20 message sau crash, trong khi chú thích và phần SQL nói chưa nối consumer Kafka với PostgreSQL. Tách hai thí nghiệm, không dùng kết quả SQL để nhận đã chạy end-to-end.

## Misleading

1. `interactive-lessons/web/src/data/lessons/rabbitmq.ts:172,186,198`: Một lần giao nhắm một consumer trong queue, nhưng một job có thể được giao lại cho consumer khác. Nêu điều kiện “mỗi lần giao” ngay trong sơ đồ và thẻ, nhất quán với phần manual ack.
2. `interactive-lessons/web/src/data/lessons/elasticsearch.ts:437`: Custom routing dồn tenant vào một shard với cấu hình routing mặc định, không đúng nếu dùng partitioned routing hoặc truy vấn không truyền routing. Nêu điều kiện và giữ cảnh báo hot shard.
3. `interactive-lessons/web/src/data/lessons/kafka.ts:176-191`: Cùng key giữ thứ tự trong cùng partition khi mapping ổn định; tăng số partition có thể đổi partition của event mới cho cùng key. Đặt điều kiện ngay cạnh sơ đồ và hỏi cách chọn lúc mở rộng.
4. `interactive-lessons/web/src/data/lessons/redis.ts`, `private-method`: hành vi Spring 6 cho non-public @Transactional không tự áp sang Spring Cache. Mặc định AnnotationCacheOperationSource chỉ nhận public method. Bỏ lời hứa protected/package-private được cache từ Spring 6; nếu muốn minh họa tùy biến source thì ghi cấu hình và kiểm chứng riêng.
5. `interactive-lessons/web/src/data/lessons/redis.ts`, `incidents`, `stampede-sim`: sync=true phụ thuộc cache provider/writer, không phải luôn chỉ khóa một instance. Với locking Redis writer, khóa ở cấp cache chứ không chỉ từng key nên có thể serialize các key độc lập. Gắn đáp án mô phỏng với provider và nêu phạm vi khóa trước khuyên bật writer.
6. `interactive-lessons/web/src/data/lessons/redis.ts`, `local-vs-redis`, `hot-key`: Redis Pub/Sub mất thông báo khi subscriber ngắt, nên invalidation L1 cần TTL hoặc cơ chế phục hồi. Metric label theo mọi key tạo cardinality lớn, nên top-K/sampling hoặc nhóm key. Không biến chữa hot key thành sự cố metrics.
7. `interactive-lessons/web/src/data/lessons/redis-structures.ts`, `stream`, `redis-patterns.ts`, `redis-persistence`: Stream/XACK chỉ quản giao nhận, không bảo đảm không mất nếu chưa cấu hình persistence/replication/retention. AOF everysec có cửa sổ mất thông thường khoảng một giây, không hard bound cho mọi disk stall/cấu hình; kill process không mô phỏng mất page cache khi mất điện. Nêu điều kiện trước lời hứa durability.
8. `interactive-lessons/web/src/data/lessons/redis-patterns.ts`, `lock`, `distributed-lock-annotation`: SET NX lease trên primary có thể mất khi failover async, watchdog không bảo đảm mutual exclusion qua pause/network partition. @Order(1) chỉ bọc transaction do chính lời gọi này mở, không bọc transaction ngoài đã có; lúc method trả về unlock vẫn trước outer commit. Dùng conditional DB update và transaction boundary rõ, không hứa annotation tự giải.
9. `interactive-lessons/web/src/data/lessons/redis-patterns.ts`, `atomic`: Lua cũng không rollback các ghi đã xong nếu script lỗi giữa chừng. Phân biệt không interleaving và all-or-nothing, validate trước khi ghi; tránh để người học suy Lua là SQL transaction có rollback.
10. `interactive-lessons/web/src/data/lessons/kafka.ts`, `idempotent-consumer`, `lag-monitor`: dedup retention không chỉ dựa tuổi message vì ứng dụng/outbox có thể publish lại event cũ với offset mới. Chốt replay horizon theo nguồn và nghiệp vụ. Offset difference là lag theo offset, không luôn bằng số record xử lý vì compaction/transaction gaps; metric client dựa position khác committed lag CLI.
11. `interactive-lessons/web/src/data/lessons/kafka.ts`, `kafka-replication`, `producer`: ISR bảo đảm phần committed theo policy, không “đủ mọi dữ liệu” vừa append. RF3/minISR2 là cấu hình mẫu chịu một replica mất, không điều kiện duy nhất an toàn hay bảo đảm disk fsync. Nêu failure model, unclean election và giới hạn acks.
12. `interactive-lessons/web/src/data/lessons/rabbitmq.ts`, `retry-idempotent`: DLX mặc định có thể mất message lúc đích không sẵn, và publish DLQ rồi ack phải chờ confirm/kiểm return trước ack. Nêu quorum at-least-once dead-lettering với điều kiện cấu hình hoặc outbox; durable queue không tự biến mọi hop retry thành lossless.
13. `interactive-lessons/web/src/data/lessons/rabbitmq.ts`, `retry-idempotent`: dùng worker ID cố định làm owner không ngăn lần xử lý cũ khi cùng worker ID lấy lease mới. Dùng attempt token duy nhất hoặc generation cho mỗi claim, ghi DONE so attempt; kiểm số dòng trước ack. Lease timeout chỉ cho phép chạy lại, không bảo đảm chấm thật đúng một lần.
14. `interactive-lessons/web/src/data/lessons/elasticsearch.ts`, `reindex-alias`: giữ v1 để rollback chỉ hữu ích nếu v1 còn nhận update/delete sau cutover hoặc có replay catch-up. Ví dụ _reindex mặc định không giữ external version, dễ trộn version nội bộ với DB version khi replay. Khi dùng version ngoài, khai dest.version_type phù hợp và chứng minh snapshot/catch-up trước alias switch.

## Interview gap

Không ghi nhận trong lượt rà này.

## Unclear

1. `interactive-lessons/web/src/data/lessons/redis-structures.ts:39-45`: Đưa hai request tăng cùng counter với giá trị đầu và kết quả sai lên trước định nghĩa String/INCR; phần tiếp theo mới giải nghĩa “nguyên tử”.

## Style

Không ghi nhận trong lượt rà này.

## Phạm vi theo thứ tự khóa

- [x] `redis`: cache API/config/serializer/proxy/invalidation, after-commit, toàn bộ incidents/L1 và ôn tập.
- [x] `redis-structures`: counter/hash/big key/zset/HLL/Stream và chọn cấu trúc.
- [x] `redis-patterns`: lease/fencing/Redisson/aspect, rate limit, transaction/pipeline, eviction, AOF/Cluster.
- [x] `kafka`: log/replication/retention, ordering/groups/replay, ack/transactions, producer/dedup/DLT/outbox.
- [x] `rabbitmq`: toàn văn online judge, routing/confirms/ack, retry/lease, contest và ôn tập.
- [x] `elasticsearch`: analyzer/mapping/query/paging/shard, đồng bộ/version/tombstone/reindex, Spring Data.

## Viết lại hay sửa nhỏ

Ưu tiên sửa cục bộ các phát hiện ở trên; chưa đủ bằng chứng để yêu cầu viết lại cả bài.

## Câu hỏi mở

Chỗ nào ghi “Đã đo” cần kèm dữ liệu đầu vào và lệnh tái lập? Không suy ra số đo là sai hoặc chưa từng chạy chỉ vì chưa chạy lại trong review.

## Kiểm chứng bổ sung

[Spring Framework reference, Method visibility and cache annotations](https://docs.spring.io/spring-framework/reference/integration/cache/annotations.html): proxy mode chỉ áp dụng cache annotations cho public methods; protected/private/package-visible không nhận caching settings. Không suy quy tắc Spring 6 @Transactional sang @Cacheable.
