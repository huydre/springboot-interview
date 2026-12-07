# Review: `design-patterns`

Phạm vi: đã đọc toàn văn 6/6 bài, gồm prose, code, quiz, bảng chọn pattern, thẻ và đáp án mẫu. Chỉ báo cáo, không sửa bài học.

## Wrong

1. `interactive-lessons/web/src/data/lessons/lld-2.ts:168-174`: Ví dụ đảo chiều ở yêu cầu cuối, không đi hết biên thang; đó là LOOK như phần sau tự lưu ý. Đổi tên nhất quán trong câu hỏi, đáp án mẫu và số tầng; nếu giữ SCAN, thêm biên tầng và tính lại.

## Misleading

1. `interactive-lessons/web/src/data/lessons/patterns-creational.ts:106,148`: Factory Method của GoF có thể cung cấp implementation mặc định và được override; không bắt buộc `abstract`. Tách GoF Factory Method khỏi static factory và registry map bằng hai ví dụ khác nhau.
2. `interactive-lessons/web/src/data/lessons/lld-1.ts:119,157`: Quy tắc tối thiểu một giờ không nằm trong công thức `ceil` mẫu: 0 phút ra 0. Nêu 0 phút không hợp lệ nếu đó là hợp đồng, hoặc áp dụng mức sàn và cho một ca sát biên.
3. `interactive-lessons/web/src/data/lessons/patterns-structural.ts`, `flyweight`: `Integer.valueOf(128)` không luôn khác tham chiếu. JDK 21 với `-XX:AutoBoxCacheMax=256` in `128 cached=true`. Sửa thành ngoài -128..127 không được dựa vào identity. Số Glyph là 8 nhưng vẫn tạo 17 Placed, nên “số object không phụ thuộc độ dài” chỉ đúng với object Glyph dùng chung, không tổng object/bộ nhớ.
4. `interactive-lessons/web/src/data/lessons/patterns-creational.ts`, `abstract-factory`, `builder`: interface Theme không tự bảo đảm mọi implementation trả bộ cùng theme; đó là invariant của concrete factory. POST không bắt buộc Content-Type trong mọi request HTTP, đặc biệt không body. Gắn quy tắc vào API mẫu thay vì mô tả chuẩn HTTP hoặc bảo đảm compiler.
5. `interactive-lessons/web/src/data/lessons/patterns-structural.ts`, `proxy-dynamic`: handler `m.invoke(real,args)` chưa tháo InvocationTargetException. JDK 21 probe target ném IllegalStateException cho output `proxy=UndeclaredThrowableException cause=InvocationTargetException`. Thêm catch InvocationTargetException rồi throw getCause để giữ lỗi nghiệp vụ; nêu giới hạn final class/method khi giới thiệu CGLIB.
6. `interactive-lessons/web/src/data/lessons/lld-1.ts`, `rate-limiter`, `token-bucket`: AtomicLong đơn lẻ không làm reset cửa sổ, kiểm tra hạn và increment thành nguyên tử. Nêu lock toàn transition hoặc CAS trên toàn state. Truyền đồng hồ giả giúp test, nhưng production phải chọn đồng hồ đơn điệu cho elapsed time. “Bộ đếm phải Redis” quá hẹp, thay bằng shared authority, Redis là ví dụ; nêu TTL dọn state mỗi user.
7. `interactive-lessons/web/src/data/lessons/lld-2.ts`, `connect-four`: vòng k chạy tới khi gặp ô khác màu, không có chặn winLength, nên trên bàn tổng quát chi phí vẫn phụ thuộc chiều dài hàng/cột. Muốn O(winLength), dừng mỗi hướng khi đủ số quân cần tìm. Bàn 6x7 cố định thì chi phí hữu hạn, không biến thành bảo đảm cho mọi kích thước.
8. `interactive-lessons/web/src/data/lessons/patterns-behavioral-1.ts`, `strategy`, `state`, và `patterns-behavioral-2.ts`, `iterator`: Strategy không bắt buộc interface chỉ có một method, chỉ dạng SAM mới dùng lambda. Thêm trạng thái RETURNED vẫn phải sửa transition đi vào nó, không chỉ thêm enum value. Iterator.remove là optional operation, không dùng được với mọi List như List.of hoặc CopyOnWriteArrayList. Nêu điều kiện ở thẻ/quiz để tránh học thuộc tuyệt đối.

## Interview gap

1. `interactive-lessons/web/src/data/lessons/patterns-behavioral-1.ts:183-200`: “Nếu callback chậm làm publish bị giữ, đổi sang async thì mất bảo đảm gì?” Nối trade-off thứ tự, cô lập lỗi và ranh giới transaction vào câu hỏi phỏng vấn, thay vì chỉ phân biệt Observer và Pub/Sub.

## Unclear

1. `interactive-lessons/web/src/data/lessons/patterns-creational.ts`, `singleton`, và các section pattern đầu trong `patterns-structural.ts`, `patterns-behavioral-1.ts`, `patterns-behavioral-2.ts`: nhiều section mở bằng định nghĩa, tình huống chỉ nằm ở compare sau đó. Đưa một lỗi cụ thể lên đầu rồi giải thích pattern, theo guide; không cần viết lại code hoặc tăng số pattern.

## Style

Không ghi nhận trong lượt rà này.

## Phạm vi theo thứ tự khóa

- [x] `patterns-creational`: 5 pattern, ranh giới GoF/static factory, shallow/deep, toàn bộ quiz/thẻ.
- [x] `patterns-structural`: 7 pattern, proxy tĩnh/động, Bridge, Flyweight và ôn tập.
- [x] `patterns-behavioral-1`: Strategy, Observer/PubSub, Command, Template Method, State và ôn tập.
- [x] `patterns-behavioral-2`: Chain, Iterator, Mediator, Memento, Visitor/sealed, Interpreter và ôn tập.
- [x] `lld-1`: khung trả lời, parking, fixed/sliding/token bucket, quiz và thẻ.
- [x] `lld-2`: hold/confirm, timeline, thang máy, Connect Four và bảng ghép pattern.

## Viết lại hay sửa nhỏ

Ưu tiên sửa cục bộ các phát hiện ở trên; chưa đủ bằng chứng để yêu cầu viết lại cả bài.

## Câu hỏi mở

Chỗ nào ghi “Đã đo” cần kèm dữ liệu đầu vào và lệnh tái lập? Không suy ra số đo là sai hoặc chưa từng chạy chỉ vì chưa chạy lại trong review.
