# Review: `java-collections`

Phạm vi: đã đọc toàn văn 5/5 bài theo thứ tự khóa, gồm prose, snippet, quiz, bài luyện, thẻ và đáp án mẫu. Không xác nhận video/widget bản deploy.

## Wrong

1. `interactive-lessons/web/src/data/lessons/hashmap.ts:131,140,330`: Treeify không bảo đảm tìm kiếm xấu nhất O(log n) nếu cùng hash và key không có thứ tự so sánh hữu dụng. Probe JDK 21 với 64 key không Comparable cùng hash: `keyMiss=null equalsCalls=65`. Sửa cả sơ đồ, bài và đáp án mẫu; tách độ cao cây khỏi số nhánh tìm kiếm.

## Misleading

1. `interactive-lessons/web/src/data/lessons/collections.ts:242`: `List.of` không cho sửa cấu trúc nhưng phần tử vẫn có thể mutable. Đổi “bất biến thật” thành “danh sách không sửa được”, thêm ví dụ phần tử mutable.
2. `interactive-lessons/web/src/data/lessons/collectors.ts:122`: Nếu mô tả loại `Map` mặc định, tách quan sát OpenJDK khỏi hợp đồng API `groupingBy`, không dùng kiểu cụ thể như bảo đảm; muốn ép kiểu map dùng overload nhận map factory.
3. `interactive-lessons/web/src/data/lessons/optional.ts:35-52`: Tên kiểu làm khả năng thiếu dữ liệu rõ hơn, nhưng không ép caller xử lý; có thể bỏ qua giá trị hoặc gọi `get()` và gặp lỗi. Tránh hứa tự ngăn NPE ở mọi chỗ.
4. `interactive-lessons/web/src/data/lessons/stream.ts:212-214`: `count` được phép bỏ qua pipeline khi suy được số phần tử; không phải lúc nào cũng bỏ. Dùng ví dụ `peek` cho quan sát, không dùng để tạo hiệu ứng bắt buộc.
5. `interactive-lessons/web/src/data/lessons/hashmap.ts`, `resize`, `map-basics` và `mutable-key`: câu resize thứ 13 đòi thêm key mới và không resize sớm do collision; `newHashMap(n)` tránh resize do load factor, không chặn resize do bin đông. Thay “key phải immutable” bằng không đổi trạng thái tham gia equals/hashCode khi đang làm key. `putIfAbsent` và `merge` còn coi mapping null như vắng; bổ sung điều kiện vào mô tả thao tác.
6. `interactive-lessons/web/src/data/lessons/collectors.ts`, `tomap` và `maxby`: hợp đồng `toMap` cũng không bảo đảm HashMap. `get()` của downstream maxBy an toàn ở ví dụ không lọc, không phải mọi cách ghép `groupingBy`: downstream `filtering` có thể tạo kết quả rỗng cho nhóm đã có key. Giới hạn phát biểu tại ví dụ hiện tại; nói rõ merge function kết hợp được khi chạy parallel.
7. `interactive-lessons/web/src/data/lessons/stream.ts`, `functional-interface`, `find-first-any` và `stateful`: đếm SAM bỏ qua method tương ứng public method của Object; `findFirst` trên stream không encounter order được trả bất kỳ phần tử. Lời hứa xử lý từng phần tử chỉ áp pipeline tuần tự phù hợp, không mọi stateful/parallel pipeline. Thêm điều kiện cạnh quy tắc và đáp án mẫu.
8. `interactive-lessons/web/src/data/lessons/optional.ts`, `parallel`, `when-parallel`: commonPool parallelism không đồng nghĩa số thread cứng; cấu hình/JDK khác có thể khác. `CompletableFuture` không executor có fallback tạo thread khi commonPool parallelism dưới 2, như probe `supplyAsync=Thread-0` đã ghi. Ngưỡng hàng trăm nghìn phần tử không phải điều kiện cần hay đủ, nên thay bằng đo workload và chi phí chia/gộp.

## Interview gap

Không ghi nhận trong lượt rà này.

## Unclear

Không ghi nhận trong lượt rà này.

## Style

Không ghi nhận trong lượt rà này.

## Phạm vi theo thứ tự khóa

- [x] `hashmap`: thao tác cơ bản, hash, put/get, treeify, resize, mutable key, luyện tập, thẻ và đáp án.
- [x] `collections`: cấu trúc, thứ tự, LRU, queue/heap, fail-fast, comparator, list view, luyện tập và đáp án.
- [x] `stream`: functional interface, lambda, lazy, short-circuit, stateful, parallel, flatMap, thẻ và đáp án.
- [x] `collectors`: downstream, toMap, groupingBy, maxBy, partition, joining/teeing, reduce, thẻ và đáp án.
- [x] `optional`: chuỗi map/flatMap, eager/lazy fallback, anti-pattern, parallel/reduce, quiz và đáp án.

## Viết lại hay sửa nhỏ

Viết lại cụm độ phức tạp của `hashmap` (sơ đồ, giải thích và đáp án), không cần thay toàn bài.

## Câu hỏi mở

Chỗ nào ghi “Đã đo” cần kèm dữ liệu đầu vào và lệnh tái lập? Không suy ra số đo là sai hoặc chưa từng chạy chỉ vì chưa chạy lại trong review.
