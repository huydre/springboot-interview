# Review: `labs`

Phạm vi: đã đọc toàn văn 7/7 bài gồm hướng dẫn chạy, widget lead-in, quiz, checklist và model answer. Không nhận kết quả Testcontainers của tác giả là lần chạy review.

## Wrong

Không ghi nhận trong lượt rà này.

## Misleading

1. `interactive-lessons/web/src/data/lessons/lab-order-setup.ts:32`: “start.spring.io hiện chỉ tạo Boot 4” là trạng thái dịch vụ theo thời điểm, không phải điều kiện của bài. Giữ Maven Wrapper và phiên bản dự án làm hướng dẫn tái lập; dẫn cách dùng bản mẫu đã ghim.
2. `interactive-lessons/web/src/data/lessons/lab-jpa-perf.ts:61-66`: Barrier để đồng bộ 20 thread cần ở trước lúc mượn connection; con số 10 là lý do của fixture, không phải phụ thuộc đúng 10 mới chạy được. Nêu điều kiện gây kẹt: mọi bên giữ connection tại barrier trong khi số slot ít hơn số bên.
3. `interactive-lessons/web/src/data/lessons/lab-collections.ts`, `setup`, `equals`, `mutable-key`: HashMap/LinkedHashMap O(1) là trung bình kỳ vọng khi hash phân bố tốt; cùng bucket vẫn có thể khác hash nên chưa gọi equals. Object.hashCode không bảo đảm hai instance khác hash, record chỉ bất biến nông. Gắn điều kiện vào kết luận và dùng record với component bất biến cho ví dụ key.
4. `interactive-lessons/web/src/data/lessons/lab-streams.ts`, `hard`: maxBy trả Optional do hợp đồng collector cho input rỗng, không phải vì nhóm thông thường do groupingBy tạo có thể rỗng. Nêu collector dùng độc lập hoặc downstream filtering mới có thể rỗng; giữ cách collectingAndThen hiện tại.
5. `interactive-lessons/web/src/data/lessons/lab-concurrency.ts`, `race`, `lab-card`: race không bảo đảm kết quả sai hoặc khác nhau mỗi lần; một lịch chạy hợp lệ vẫn có thể cho một triệu. PASS khi đã quan sát lost update không được làm tiêu chí bắt buộc của mọi run. Benchmark đơn lẻ minh họa contention, không chứng minh thứ hạng hiệu năng, cần warm-up/fork/JMH nếu muốn kết luận.
6. `interactive-lessons/web/src/data/lessons/lab-order-setup.ts`, `project`, `lab-tx-bugs.ts`, `self-checked`: LAZY không bảo đảm mọi lần serialize entity đều ném LazyInitializationException nếu association đã load; IDENTITY hạn chế batching entity insert trong Hibernate không phải mọi SQL đều phải chạy ngay. Checked exception mặc định không đánh dấu rollback, nhưng transaction có thể đã rollback-only vì nguyên nhân khác. Nêu điều kiện thay kết luận tuyệt đối.
7. `interactive-lessons/web/src/data/lessons/lab-jpa-perf.ts`, `explain`: Index Cond không đồng nghĩa mọi điều kiện giảm phạm vi scan; Filter có thể dùng cột có trong index nhưng biểu thức/operator không được hỗ trợ. Buffer hits không phải số page vật lý duy nhất hay disk reads; thêm id phá hòa created_at nếu cần top 20 ổn định. Đánh dấu ddl-auto chỉ phục vụ lab, production dùng migration.
8. `interactive-lessons/web/src/data/lessons/lab-jwt-cache-tests.ts`, `cache`: chuỗi GET/PUT tuần tự chỉ chứng minh evict ca đơn giản, không bảo đảm cache nhất quán khi read miss đua với update hoặc evict chạy trước DB commit. Liên kết cấu hình transaction-aware/after-commit và race stale refill đã học ở Redis; mọi quyết định trừ kho vẫn dùng DB.
9. `interactive-lessons/web/src/data/lessons/lab-tx-bugs.ts`, `email`: AFTER_COMMIT tránh email cho rollback nhưng không bảo đảm gửi khi crash sau commit; exception listener sau commit không rollback đơn đã lưu. Gắn giới hạn, dẫn outbox cho thông báo phải giao bền vững, không biến bài local callback thành lời hứa delivery.

## Interview gap

Không ghi nhận trong lượt rà này.

## Unclear

1. `interactive-lessons/web/src/data/lessons/lab-jwt-cache-tests.ts:140-146`: Phiếu có lệnh test cần Docker và lệnh không cần Docker; đưa lệnh nhẹ lên phần chuẩn bị trước khi yêu cầu người học khởi động hạ tầng, ghi rõ lớp test nào dùng container và không coi kết quả cũ là lần chạy của người học.

## Style

Không ghi nhận trong lượt rà này.

## Phạm vi theo thứ tự khóa

- [x] `lab-collections`: LRU, equals/hashCode, CME, mutable key, checklist và đáp án.
- [x] `lab-streams`: đọc đủ Q01-Q20, bộ chấm chuỗi, tie-break, checklist và đáp án.
- [x] `lab-concurrency`: race, deadlock, CompletableFuture, giới hạn đo và checklist.
- [x] `lab-order-setup`: setup, DTO/transaction, lỗi/profile/Actuator, aspect/report, lệnh chạy.
- [x] `lab-tx-bugs`: đủ năm lỗi, boundary commit, lời giải và hướng dẫn Testcontainers.
- [x] `lab-jpa-perf`: N+1, barrier/locking, EXPLAIN, checklist và đáp án.
- [x] `lab-jwt-cache-tests`: JWT/security, cache, test slices, checklist và đáp án.

## Viết lại hay sửa nhỏ

Ưu tiên sửa cục bộ các phát hiện ở trên; chưa đủ bằng chứng để yêu cầu viết lại cả bài.

## Câu hỏi mở

Chỗ nào ghi “Đã đo” cần kèm dữ liệu đầu vào và lệnh tái lập? Không suy ra số đo là sai hoặc chưa từng chạy chỉ vì chưa chạy lại trong review.
