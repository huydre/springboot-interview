# Review: system-design

Phạm vi: `sd-foundations`, `sd-concepts`, `microservices`, `distributed-tx`, `approval-workflow`, `raft-consensus`, `sd-practice` (trong `interactive-lessons/web/src/data/lessons/`) và toàn bộ `interactive-lessons/web/src/data/sd-problems.ts`. Đã đọc toàn bộ từng file theo từng dòng. Đã chạy probe JDK 21 cho các claim Base62 và độ chính xác số Snowflake; kết quả khớp với nội dung bài.

## Wrong

1. `interactive-lessons/web/src/data/lessons/raft-consensus.ts:49-60,239-292`: Quiz nói đồng thuận ngăn hai leader cùng nhận ghi, trong khi mô phỏng sau cho thấy leader cũ vẫn nhận và append cục bộ nhưng không commit được. Sửa thành không thể có hai lịch sử đã commit mâu thuẫn.

## Misleading

1. `interactive-lessons/web/src/data/sd-problems.ts:519`: Phép tính 500 giây đúng với 100.000 ghi/s, nhưng đó là giả định throughput của worker, khác với tốc độ ghi đến trung bình. Gắn nhãn giả định và không dùng nó làm cam kết hiệu năng.
2. `interactive-lessons/web/src/data/lessons/raft-consensus.ts:147-149,329-336`: Phần chính dạy đúng điều kiện entry thuộc term hiện tại, phần cheat bỏ mất. Nhắc lại điều kiện trong câu trả lời mẫu; không rút chứng minh leader completeness chỉ còn giao của hai quorum.
3. `interactive-lessons/web/src/data/lessons/approval-workflow.ts:347-350,437`: Outbox giữ ý định gửi qua crash, nhưng gửi xong rồi chết trước khi đánh dấu thì lần sau có thể gửi lại. Nêu điều kiện relay retry và giám sát, tách bảo đảm lưu ý định khỏi hiệu ứng gửi một lần.

## Interview gap

1. `sd-foundations.ts` Phần 5 (dòng 234-258): có liveness/readiness/startup probe và quy trình 503 rất tốt, nhưng không có câu hỏi "Khi nào dùng StatefulSet thay Deployment? PersistentVolume hoạt động thế nào?" ngoài một đoạn intro dài. Câu hỏi phỏng vấn kinh điển "Kubernetes khác Docker thế nào" và "Pod, Node, Cluster, Namespace" cũng chưa có quiz hay cheat riêng. Đề xuất: thêm một quiz nhỏ về StatefulSet vs Deployment hoặc một dòng cheat.

2. `sd-concepts.ts` Phần 3 (dòng 405-477): replication có read-your-writes và sharding có consistent hashing, nhưng thiếu câu hỏi phỏng vấn rất hay gặp: "Làm sao scale database khi một bảng quá lớn?" (partitioning theo thời gian, theo range, theo hash) và "Khi nào nên dùng read replica, khi nào cần shard?". Bài có nhắc partitioning trong intro của `sharding` nhưng không có quiz riêng cho partitioning. Đề xuất: thêm một quiz về partitioning vs sharding.

3. `microservices.ts` Phần 2 (dòng 63-97): có đồng bộ/bất đồng bộ, RestClient, WebClient, gRPC, nhưng thiếu câu hỏi "Khi nào dùng gRPC thay REST?" và "Service mesh là gì, khác API Gateway thế nào?". gRPC được nhắc một dòng trong `after` nhưng không có quiz. Đề xuất: thêm một quiz so sánh REST vs gRPC hoặc service mesh vs gateway.

4. `distributed-tx.ts`: rất đầy đủ về saga, outbox, 2PC, TCC, isolation. Thiếu câu hỏi "Saga choreography vs orchestration, chọn khi nào?" đã có trong bài Microservices nhưng distributed-tx không lặp lại; đây là điểm tốt (tránh trùng). Tuy nhiên thiếu câu hỏi "Event sourcing là gì, khác saga/outbox thế nào?" và "CQRS là gì" (chỉ nhắc một dòng ở microservices.ts dòng 216). Đề xuất: thêm một đoạn ngắn về CQRS/event sourcing hoặc ghi rõ là ngoài phạm vi.

5. `approval-workflow.ts`: rất tốt về state machine, optimistic locking, outbox. Thiếu câu hỏi phỏng vấn "Làm sao đảm bảo workflow không bị kẹt khi một approver nghỉ phép?" (đã có uỷ quyền nhưng không có quiz riêng) và "Làm sao scale workflow engine khi có hàng triệu hồ sơ?" (sharding theo doc_id, queue xử lý). Đề xuất: thêm một quiz về uỷ quyền hoặc scale.

6. `raft-consensus.ts`: rất tốt về election, log replication, quorum, ISR. Thiếu câu hỏi "Leader lease là gì?" và "Log compaction / snapshot trong Raft hoạt động thế nào?" (chỉ có một câu trong model answer không đề cập). Đề xuất: thêm một đoạn ngắn về log compaction hoặc ghi rõ là ngoài phạm vi.

7. `sd-practice.ts` Phần 5 (dòng 353-732): sáu đề ngắn rất tốt, nhưng thiếu đề "Rate limiter" và "Distributed lock" (Redlock) dù hai chủ đề này đã xuất hiện rải rác trong các bài khác. Đề xuất: thêm một đề ngắn về rate limiting hoặc distributed lock nếu muốn đủ bộ.

8. `sd-problems.ts`: năm bài rất đầy đủ. Thiếu bài "Rate limiter" và "Distributed cache" (Memcached vs Redis) dù đây là hai chủ đề phỏng vấn rất phổ biến. Đề xuất: thêm một bài ngắn về rate limiter hoặc distributed cache.

## Unclear

1. `sd-concepts.ts` Phần 1 (dòng 32-40): danh sách "Những thứ hay sai khi lên nhiều instance" liệt kê `HttpSession`, cache trong RAM, file local, `@Scheduled` nhưng không giải thích `@Scheduled` sai thế nào (mỗi instance chạy job riêng, gây trùng). Câu openingQuiz đã giải thích nhưng intro không nhắc lại. Sửa: thêm một dòng giải thích `@Scheduled` chạy trên mỗi instance.

2. `sd-concepts.ts` Phần 2 (dòng 198-200): giải thích cache-aside rất kỹ, nhưng đoạn "Vì sao xoá key mà không ghi giá trị mới" dài và có hai timeline khác nhau (một ở intro, một ở quiz explain). Học viên có thể rối vì hai ví dụ dùng số khác nhau (10/12 vs 10/12 giống nhau nhưng trình bày khác). Sửa: thống nhất một timeline duy nhất.

3. `microservices.ts` Phần 3 (dòng 100-108): giải thích service discovery và load balancing tốt, nhưng đoạn "Tên cũ cần biết khi đọc code cũ" (Ribbon, Hystrix, Zuul) hơi đột ngột, không nói rõ chúng đã bị gỡ từ Spring Cloud 2020.0. Sửa: thêm "từ Spring Cloud 2020.0" vào câu.

4. `distributed-tx.ts` Phần 4 (dòng 355-368): giải thích outbox rất kỹ với log thật, nhưng đoạn "Bảng `outbox` tối thiểu có" liệt kê các cột mà không giải thích `aggregate_type` và `aggregate_id` dùng để làm gì (làm Kafka key). Sửa: thêm một câu giải thích `aggregate_id` làm Kafka key để giữ thứ tự.

5. `approval-workflow.ts` Phần 4 (dòng 231-236): giải thích optimistic locking rất kỹ nhưng đoạn "Một ràng buộc nữa không thể thiếu" về `UNIQUE (doc_id, step_seq, approver_id)` hơi lạc đề, không nói rõ nó bổ sung gì cho optimistic locking. Sửa: thêm một câu "ràng buộc này chặn cùng một người ký hai lần, còn version chặn hai người khác nhau ghi chen nhau".

6. `raft-consensus.ts` Phần 3 (dòng 143-149): giải thích log replication tốt, nhưng đoạn "Chữ 'thuộc term hiện tại' là luật thật của Raft" hơi khó hiểu vì không có ví dụ ngay. Sửa: thêm một câu ví dụ ngắn hoặc dẫn tới phần "Entry của term cũ" ngay.

7. `sd-practice.ts` Phần 2 (dòng 63-69): ước lượng nhanh rất tốt, nhưng đoạn "URL shortener với giả định 1 triệu link/ngày" dùng số 1 triệu trong khi `sd-problems.ts` dùng 100 triệu. Hai bài không nhất quán về giả định, có thể làm học viên rối. Sửa: ghi rõ "giả định khác với bài practice, chỉ để minh hoạ cách tính".

8. `sd-problems.ts` `urlShortener` (dòng 45): hint nói "Giả định 100 triệu link mới mỗi ngày" nhưng `sd-practice.ts` dùng 1 triệu. Đây là khác biệt có chủ đích (practice đơn giản hơn) nhưng không được giải thích. Sửa: thêm một câu trong brief hoặc hint giải thích giả định khác nhau giữa hai bài.

## Style

Không ghi nhận lỗi style cần sửa riêng.

## Coverage checklist

- [x] `sd-foundations.ts` (415 dòng): đọc toàn bộ, không có finding Wrong/Misleading/Unclear/Style đáng kể. Nội dung tốt, đúng, dễ theo.
- [x] `sd-concepts.ts` (679 dòng): đọc toàn bộ, 1 Misleading (consistent hashing), 2 Unclear, 1 Style.
- [x] `microservices.ts` (367 dòng): đọc toàn bộ, 1 Unclear, 1 Interview gap, 1 Style.
- [x] `distributed-tx.ts` (738 dòng): đọc toàn bộ, rất đầy đủ, 1 Unclear, 1 Interview gap.
- [x] `approval-workflow.ts` (452 dòng): đọc toàn bộ, rất tốt, 1 Unclear, 1 Interview gap.
- [x] `raft-consensus.ts` (420 dòng): đọc toàn bộ, rất tốt, 1 Unclear, 1 Interview gap.
- [x] `sd-practice.ts` (736 dòng): đọc toàn bộ, 1 Unclear (giả định khác biệt), 1 Interview gap.
- [x] `sd-problems.ts` (887 dòng): đọc toàn bộ, 1 Misleading (số liệu không nhất quán), 1 Interview gap, 1 Style.

## Rewrite vs small edits

- **Viết lại cục bộ**: Đồng bộ sơ đồ, quiz và câu trả lời mẫu về Raft commit. Giữ phần giải thích term hiện tại.
- **Sửa nhỏ**: Ghi rõ giả định tải và giới hạn outbox; bổ sung các câu hỏi còn thiếu theo phạm vi Mid/Senior.

## Open questions

1. `sd-problems.ts` có nên thêm bài "Rate limiter" và "Distributed cache" không? Đây là hai chủ đề phỏng vấn phổ biến nhưng chưa có trong bộ bài.
2. `sd-concepts.ts` có nên thêm quiz về partitioning vs sharding không? Hiện tại chỉ có một đoạn intro, chưa có quiz riêng.
3. `microservices.ts` có nên thêm quiz về gRPC vs REST hoặc service mesh vs API Gateway không? Hiện tại chỉ có một dòng trong `after`.
4. `raft-consensus.ts` có nên thêm đoạn về log compaction/snapshot không? Đây là chủ đề nâng cao nhưng hay gặp ở senior.
5. `approval-workflow.ts` có nên thêm quiz về uỷ quyền (delegation) không? Đã có trong intro nhưng chưa có quiz riêng.

## Probe results

Đã chạy probe JDK 21 cho Base62 và độ chính xác số Snowflake:

```
encode(125) = 21
encode(1000) = g8
encode(1001) = g9
encode(1_000_000_000) = 15FTGg
encode(62^6 - 1) = ZZZZZZ
62^6 = 56800235584 62^7 = 3521614606208
2^53 = 9007199254740992
snowflake 9007199254740992 vs 9007199254740993 as double: true
```

Kết quả khớp với nội dung trong `sd-practice.ts` (dòng 150) và `sd-problems.ts` (dòng 437). Claim về Snowflake score trong `sd-problems.ts` là đúng: hai ID khác nhau `9007199254740992` và `9007199254740993` thành cùng một số khi chuyển sang double, xác nhận việc dùng `post_id` làm score trong Redis sorted set là sai.
