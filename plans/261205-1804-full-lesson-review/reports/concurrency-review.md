# Review: `concurrency`

Phạm vi: đã đọc toàn văn 5/5 bài theo thứ tự khóa, gồm prose, snippet, quiz, thẻ và đáp án mẫu. Không xác nhận video/widget bản deploy.

## Wrong

1. `interactive-lessons/web/src/data/lessons/completablefuture.ts:55-56`: JDK 21 dùng executor tạo thread riêng nếu common pool không hỗ trợ parallelism ít nhất 2. Probe `-XX:ActiveProcessorCount=1`: `supplyAsync=Thread-0`. Đổi phát biểu tuyệt đối thành mặc định có điều kiện, tách target parallelism khỏi số thread thực tế; đồng bộ bài Optional và đáp án EN.

## Misleading

1. `interactive-lessons/web/src/data/lessons/threadpool.ts:205-208,509`: CallerRunsPolicy chạy trên caller khi pool quá tải nhưng bỏ task nếu executor đã shutdown. Thêm nhánh shutdown vào thẻ để không dạy policy này bảo đảm không mất việc.
2. `interactive-lessons/web/src/data/lessons/thread.ts:15,54`: `submit()` không nuốt exception mà đưa lỗi vào kết quả `Future`. Sửa subtitle để không trái với phần đọc lỗi qua `Future.get()`.
3. `interactive-lessons/web/src/data/lessons/threadpool.ts`, `shutdown`: quiz thoát main bỏ sót executor mặc định dùng non-daemon platform thread nên JVM vẫn chờ worker kết thúc. Phân biệt “shutdown trả ngay” với “process thoát ngay”; nêu giả định thread factory. Discard policy cùng `submit` có thể để Future không hoàn thành nếu không cancel, cần cảnh báo khi dạy policy.
4. `interactive-lessons/web/src/data/lessons/completablefuture.ts`, `errors`: thành công có thể trả null, nên cả `v` và `ex` của `handle` có thể null. `whenComplete` có thể làm stage trả về thất bại nếu callback ném lỗi trên upstream thành công. Sửa “chỉ quan sát, kết quả cũ đi tiếp” thành điều kiện callback hoàn tất bình thường.
5. `interactive-lessons/web/src/data/lessons/sync.ts`, `chm-internals`, `chm-traps`: 16 Segment là mặc định Java 7, có thể chỉnh concurrencyLevel. `computeIfAbsent` không bảo đảm loader chỉ chạy một lần suốt đời key nếu loader trả null, ném lỗi hoặc mapping bị xóa. Nêu bảo đảm nguyên tử theo lần gọi, không hứa cache vĩnh viễn hoặc lock trên mọi đường fast path.
6. `interactive-lessons/web/src/data/lessons/deadlock.ts`, `threadlocal`, `detect`, `pinning`: request MVC đồng bộ thường ở một thread, không mọi async dispatch/WebFlux. ThreadMXBean không phát hiện mọi deadlock, đặc biệt virtual thread. Ca pinning 100 thread x 100 ms cần chỉ rõ lock riêng hay lock chung; cùng một lock vẫn tuần tự ngay cả ReentrantLock. Thêm các giả định và giới hạn vào sơ đồ/đáp án.
7. `interactive-lessons/web/src/data/lessons/deadlock.ts`, `deadlock`: timeout rồi tự nhả lock là giải pháp tránh chờ vô hạn, không phải cưỡng đoạt tài nguyên, nên không gọi đó là phá no preemption. Diễn đạt theo phá hold-and-wait hoặc loại chờ vòng kéo dài bằng rollback/retry có giới hạn.
8. `interactive-lessons/web/src/data/lessons/thread.ts`, `interrupt`: `FutureTask.cancel(true)` cố interrupt, không bảo đảm task dừng; CompletableFuture không interrupt task như bài CF đã dạy. `Thread.stop()` vẫn có method trên JDK 21 nhưng ném UnsupportedOperationException, không phải đã xóa API. Đồng bộ lời nhớ với hai trường hợp.

## Interview gap

Không ghi nhận trong lượt rà này.

## Unclear

1. `interactive-lessons/web/src/data/lessons/sync.ts:30-35,107`: Mở ca đo bằng số thread, read/write ratio và mục tiêu. Giữ `LongAdder` cho bộ đếm thống kê, không biến kết quả benchmark thành quy tắc chọn loại counter.

## Style

Không ghi nhận trong lượt rà này.

## Phạm vi theo thứ tự khóa

- [x] `thread`: task/executor, trạng thái, wait/sleep, start/join, daemon, interrupt, quiz và thẻ.
- [x] `threadpool`: flow, rejection, factory, fork/join, sizing, starvation, shutdown, Spring và đáp án.
- [x] `completablefuture`: executor, composition, all/any, lỗi, timeout, join/get, dashboard và thẻ.
- [x] `sync`: monitor, volatile/JMM, atomic, locks, CHM, iterator, quiz và đáp án.
- [x] `deadlock`: phát hiện/phòng ngừa, ThreadLocal/async, virtual thread/pinning, phối hợp và nhiều instance.

## Viết lại hay sửa nhỏ

Ưu tiên sửa cục bộ các phát hiện ở trên; chưa đủ bằng chứng để yêu cầu viết lại cả bài.

## Câu hỏi mở

Chỗ nào ghi “Đã đo” cần kèm dữ liệu đầu vào và lệnh tái lập? Không suy ra số đo là sai hoặc chưa từng chạy chỉ vì chưa chạy lại trong review.
