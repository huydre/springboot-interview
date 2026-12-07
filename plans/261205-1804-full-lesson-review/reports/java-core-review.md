# Review: `java-core`

Phạm vi: đã đọc toàn văn 7/7 bài theo thứ tự khóa, gồm prose, snippet, quiz, thẻ và đáp án mẫu trong source. Đáp án Anh đã đọc trong lượt phụ trợ. Không xác nhận video/widget bản deploy.

## Wrong

1. `interactive-lessons/web/src/data/lessons/oop.ts:331,357`: Widget dùng lớp `Base`, nhưng chép lỗi trình biên dịch với tên `P` từ ví dụ trước. Đổi đúng tên lớp hoặc dùng cùng snippet ở hai nơi.
2. `interactive-lessons/web/src/data/lessons/exception.ts:86-104,491`: Đáp án mẫu nói checked exception không dùng được trong lambda, trái với phần dạy đúng về `Callable`. Nêu rõ phụ thuộc `throws` của method trừu tượng đích.
3. `interactive-lessons/web/src/data/lessons/equals-hashcode.ts`, `immutable`: bất biến không có nghĩa mọi thao tác trả về instance mới. Probe JDK 21 `StringIdentity.java` in `uppercase same=true`, `concat empty same=true`, `replace absent same=true`. Đổi thành “không sửa chuỗi gốc; có thể trả lại chính nó khi không đổi”.
4. `interactive-lessons/web/src/data/lessons/equals-hashcode.ts`, `forgot-hashcode`: hash mặc định không duy nhất và hai hash khác nhau có thể chọn cùng bucket. Nêu đây là lỗi hợp đồng có thể gây `size=2` và `contains=false`, không phải kết quả bảo đảm. Trong sơ đồ, so hash đã trộn trước khi so `equals`.
5. `interactive-lessons/web/src/data/lessons/java21.ts`, `record`: “Không thêm được field ngoài các component” thiếu chữ instance. Probe JDK 21 `CoreBoundaries.java` khai báo `record R(int x) { static int extra = 1; }`, in `recordStatic=1`. Sửa thành không được khai báo thêm field instance; vẫn có field static.
6. `interactive-lessons/web/src/data/lessons/java-io.ts`, `charset`: `String.length()` đếm UTF-16 code unit, không phải số ký tự hiển thị hay code point. Probe JDK 21 với emoji in `length=2 codePoints=1`. Sửa prose, thẻ và thêm phân biệt code point với grapheme khi giới hạn nhập liệu.

## Misleading

1. `interactive-lessons/web/src/data/lessons/java-time.ts:145-146,371-378`: Đáp án nói lệch luôn một giờ qua DST và `plusDays` giữ đúng giờ. Lord Howe đổi 30 phút; giờ địa phương rơi vào gap vẫn phải được điều chỉnh. Giới hạn ví dụ ở New York và nói rõ chọn lịch địa phương hay khoảng thời gian.
2. `interactive-lessons/web/src/data/lessons/solid.ts:197,424`: OCP bảo vệ điểm biến động đã chọn, không phải cấm sửa code cũ. Nêu lúc cần sửa hợp đồng thay vì tách Strategy, và cách đăng ký strategy mới vẫn có thể cần đổi cấu hình.
3. `interactive-lessons/web/src/data/lessons/java-io.ts:449-452,494-500`: Filter theo class không tự giới hạn kích thước đồ thị hoặc tài nguyên. Ưu tiên không nhận serialized Java từ nguồn không tin; nếu buộc giữ tương thích, nêu thêm giới hạn tài nguyên và không mô tả allowlist như đủ.
4. `interactive-lessons/web/src/data/lessons/oop.ts`, `overload-resolution`: “Varargs luôn là lựa chọn cuối cùng” chỉ đúng khi gọi theo chế độ số đối số biến đổi. Probe JDK 21 `OopOverload.java` in `p(5)=Object` và `p(new int[]{5})=int[]` với hai overload `p(Object)` và `p(int...)`. Giải thích rằng khai báo varargs vẫn được xét như tham số mảng ở vòng fixed arity.
5. `interactive-lessons/web/src/data/lessons/oop.ts`, `inner-classes`: lời tóm tắt luôn giữ field `this$0` mâu thuẫn ngay với ví dụ `Unused` bên dưới. Phân biệt enclosing instance theo ngôn ngữ với field do compiler sinh; giữ điều kiện dùng member của outer trong ví dụ retention.
6. `interactive-lessons/web/src/data/lessons/solid.ts`, `srp-limits` và `dip-history`: ranh giới transaction không buộc gom các bước vào cùng class; `transfer()` trong ví dụ đã gọi collaborator `accounts`. Đổi tiêu chí thành cùng transaction manager và propagation phù hợp. Bỏ “cần mock” như lý do tự nó đủ để tạo interface; lấy ranh giới module hoặc nhu cầu thay thế làm tiêu chí.
7. `interactive-lessons/web/src/data/lessons/equals-hashcode.ts`, `string-pool`, `immutable-class` và `bigdecimal-money`: biến `final` khởi tạo từ hằng có thể tham gia nối lúc compile (`constant concat pooled=true` trên JDK 21); `List.copyOf` chỉ sao chép nông; `BigDecimal.valueOf(double)` không lấy lại độ chính xác đã mất ở phép tính `double` trước đó. Đặt điều kiện cạnh từng quy tắc.
8. `interactive-lessons/web/src/data/lessons/exception.ts`, `finally-traps`, `checked-rollback` và `exception-cost`: finally không tới nếu thân try không kết thúc; trên JDK 21 `Thread.stop()` ném `UnsupportedOperationException`, probe in `finally=true`. Nuốt exception không xóa rollback-only đã có, và có thể chủ động đánh dấu rollback-only. Chi phí unwind khi throw không bằng không; phân biệt với chi phí tạo stack trace thay vì nói chỉ tốn lúc tạo.
9. `interactive-lessons/web/src/data/lessons/java-time.ts`, `types` và `store`: SQL `TIMESTAMP WITH TIME ZONE` tùy DB; PostgreSQL không giữ offset gốc. `Instant` không đồng bộ đồng hồ giữa server. Bỏ cam kết hai server ghi cùng giá trị nếu chưa giả định đồng hồ đồng bộ; với lịch tương lai theo giờ địa phương cần giữ zone và quy tắc nghiệp vụ, không chỉ Instant.
10. `interactive-lessons/web/src/data/lessons/java-io.ts`, `big-file`, `bytebuffer` và `serialization`: `Files.lines` vẫn cần bộ nhớ theo dòng dài nhất và thao tác downstream; `transferTo` có thể chuyển ít byte hơn yêu cầu và không bảo đảm zero-copy mọi nền tảng. `serialVersionUID` giống nhau không đủ bảo đảm mọi thay đổi tương thích; `transient` không cấm custom serialization ghi lại dữ liệu. Nêu các điều kiện này cạnh lời khuyên.
11. `interactive-lessons/web/src/data/lessons/java-io.ts`, `serialization`: bộ lọc pattern không gọi cho mọi object, đặc biệt String được mã hóa trực tiếp. Probe JDK 21 với filter `!*` vẫn in `string with reject-all=secret`. Không mô tả `com.myapp.*;!*` như chặn mọi giá trị khác package; kiểm tra kiểu root sau khi đọc và giữ giới hạn tài nguyên, ưu tiên tránh Java deserialization ngoài biên tin cậy.

## Interview gap

Không ghi nhận trong lượt rà này.

## Unclear

1. `interactive-lessons/web/src/data/lessons/oop.ts:41-46`: Đảo thứ tự mở mục đóng gói: cho số dư ban đầu và một lần setter tạo số dư âm trước, sau đó mới gọi tên invariant và encapsulation.

## Style

Không ghi nhận trong lượt rà này.

## Phạm vi theo thứ tự khóa

- [x] `oop`: đã đọc toàn văn, gồm ví dụ, quiz, thẻ và đáp án mẫu.
- [x] `solid`: đã đọc toàn văn, gồm các tình huống SRP/LSP/DIP, quiz, thẻ và đáp án mẫu.
- [x] `equals-hashcode`: đã đọc toàn văn, gồm snippet, bài String/BigDecimal, quiz và đáp án mẫu.
- [x] `exception`: cây lỗi, lambda/rollback, finally, tài nguyên, thiết kế Spring/logging và chi phí.
- [x] `java21`: phiên bản, var/text block, record, sealed, switch, Sequenced Collections và virtual threads.
- [x] `java-time`: kiểu thời gian, DST/gap/overlap, formatter, lưu/truyền, Clock và bài tập.
- [x] `java-io`: tài nguyên, charset, file lớn, ByteBuffer và serialization.

## Viết lại hay sửa nhỏ

Ưu tiên sửa cục bộ các phát hiện ở trên; chưa đủ bằng chứng để yêu cầu viết lại cả bài.

## Câu hỏi mở

Chỗ nào ghi “Đã đo” cần kèm dữ liệu đầu vào và lệnh tái lập? Không suy ra số đo là sai hoặc chưa từng chạy chỉ vì chưa chạy lại trong review.
