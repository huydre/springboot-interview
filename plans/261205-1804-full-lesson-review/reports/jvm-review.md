# Review: `jvm`

Phạm vi: đã đọc toàn văn 2/2 bài theo thứ tự khóa, gồm prose, snippet, quiz, thẻ, bài tập và đáp án mẫu. Không xác nhận video/widget bản deploy.

## Wrong

1. `interactive-lessons/web/src/data/lessons/java-runtime.ts:119,158`: `NoClassDefFoundError` không phải luôn không kèm nguyên nhân. Probe JDK 21: `ExceptionInInitializerError cause=NumberFormatException`, rồi `NoClassDefFoundError cause=ExceptionInInitializerError`. Vẫn khuyên tìm log lần đầu để lấy stack gốc, nhưng không nói lần sau không có cause.

## Misleading

1. `interactive-lessons/web/src/data/lessons/jvm.ts:151-153,197,205`: Soft reference có thể bị bỏ theo quyết định của GC, không chỉ đúng lúc gần hết heap; phantom không báo chính xác lúc bộ nhớ vật lý đã được thu hồi. Diễn đạt theo trạng thái reachability và nêu cache sản xuất cần giới hạn rõ.
2. `interactive-lessons/web/src/data/lessons/jvm.ts:263`: Pause ZGC dưới 1 ms là mục tiêu thiết kế, không phải bảo đảm bất kể heap và tải. Tách pause GC đo được khỏi latency ứng dụng; nêu chi phí CPU và headroom.
3. `interactive-lessons/web/src/data/lessons/java-runtime.ts:262-263`: `tryAcquire`/`tryRelease` là cặp exclusive; semaphore dùng hook shared. Đưa hai cặp vào sơ đồ để người học không áp dụng mẫu lock độc quyền cho semaphore.
4. `interactive-lessons/web/src/data/lessons/jvm.ts`, `container-offheap`: exit 137 chỉ cho biết SIGKILL, không tự chứng minh OOMKilled. Đối chiếu trạng thái container, sự kiện kernel và giới hạn cgroup. NMT không thấy mọi cấp phát native của thư viện bên thứ ba; committed cũng không bằng RSS. Bỏ “thấy được mọi vùng” và kết luận heap thấp tự chứng minh lỗi ngoài heap.
5. `interactive-lessons/web/src/data/lessons/jvm.ts`, `memory-areas`, `generational`, `container`: Young/Old và Eden/Survivor là mô hình collector cụ thể, không mọi GC; Java 21 ZGC không generational theo mặc định như chính bài đã nêu. Heap 25% và khuyến nghị 75% cần gắn HotSpot, kích thước container, flags và nhu cầu native đã đo; 75% không phải bảo đảm an toàn. Object lớn có thể không đi qua đầy đủ Eden/Survivor.
6. `interactive-lessons/web/src/data/lessons/jvm.ts`, `cpu-high`: ba stack khác nhau không đủ kết luận tải bình thường hoặc cần thêm máy; stack giống nhau không tự chứng minh vòng lặp lỗi. Kết hợp CPU delta, JFR/profiler và workload để phân biệt tính toán hợp lệ, polling và vòng lặp không thoát.
7. `interactive-lessons/web/src/data/lessons/java-runtime.ts`, `classloader` và `stamped`: danh tính class dùng defining loader, không mọi initiating loader. Hai plugin vẫn có thể chia sẻ interface do parent chung định nghĩa. Optimistic read chỉ an toàn với đoạn đọc chịu được dữ liệu tạm không nhất quán; ví dụ dereference `data[0]` phải giả định array luôn khác null và không rỗng ngay cả khi writer đang đổi dữ liệu.

## Interview gap

Không ghi nhận trong lượt rà này.

## Unclear

Không ghi nhận trong lượt rà này.

## Style

Không ghi nhận trong lượt rà này.

## Phạm vi theo thứ tự khóa

- [x] `jvm`: vùng nhớ, class loading/JIT, GC/reference, collector, OOM/leak/container, điều tra bộ nhớ/CPU và đáp án.
- [x] `java-runtime`: loader, nền tảng, lỗi nạp/khởi tạo, JIT, AQS, StampedLock, quiz, thẻ và đáp án.

## Viết lại hay sửa nhỏ

Ưu tiên sửa cục bộ các phát hiện ở trên; chưa đủ bằng chứng để yêu cầu viết lại cả bài.

## Câu hỏi mở

Chỗ nào ghi “Đã đo” cần kèm dữ liệu đầu vào và lệnh tái lập? Không suy ra số đo là sai hoặc chưa từng chạy chỉ vì chưa chạy lại trong review.
