# Review: `production`

Phạm vi: đã đọc toàn văn 2/2 bài, gồm snippet, YAML, quiz, thẻ và đáp án. Không apply YAML lên cluster và không nhận các số đo Docker của tác giả là số đo review.

## Wrong

1. `interactive-lessons/web/src/data/lessons/observability.ts:342-344`: Histogram cho percentile ước lượng từ bucket, không cho “p99 đúng” chính xác của cả cụm. Nêu sai số theo bucket và chọn bucket quanh ngưỡng SLO.

## Misleading

1. `interactive-lessons/web/src/data/lessons/docker-k8s.ts:264-268,323-331,649`: 25% và 75% không phải quy tắc cho mọi JVM/container. `OOMKilled` là bằng chứng trong trạng thái runtime, mã 137 riêng lẻ chỉ là dấu hiệu SIGKILL; bài tự có ca 137 do shutdown. Gắn OS/JDK/cgroup, không kê một tỷ lệ cố định và dạy đọc `lastState`.
2. `interactive-lessons/web/src/data/lessons/observability.ts`, `sampling`: tail sampling không khôi phục span bị head sampler bỏ trước khi tới collector, cũng không bảo đảm mọi trace lỗi khi thiếu span, quá decision_wait hoặc collector quá tải. Muốn chọn theo kết quả phải gửi đủ span từ SDK, định tuyến cùng trace tới cùng sampler và nêu giới hạn bộ đệm.
3. `interactive-lessons/web/src/data/lessons/observability.ts`, `debug-p99`: starter Actuator + tracing bridge + OTLP không tự tạo JDBC SQL span hoặc log câu SQL. Thêm instrumentation JDBC/agent và cấu hình SQL log có kiểm soát nếu cần minh họa cây span này; đánh dấu khoảng trống chỉ là giả thuyết chờ connection, đối chiếu acquire metric trước kết luận.
4. `interactive-lessons/web/src/data/lessons/observability.ts`, `alerting-debug`: không phải mọi metric nguyên nhân chỉ nên nằm dashboard. Disk gần đầy, certificate sắp hết hạn, replica/quorum suy giảm và backup/job không chạy cần cảnh báo trước khi user lỗi. Phân biệt ticket cảnh báo dự báo với page cần hành động ngay, giữ SLO làm ưu tiên chứ không cấm cảnh báo hạ tầng.
5. `interactive-lessons/web/src/data/lessons/observability.ts`, `percentiles`, `openingQuiz`: p99 là ranh giới phân vị, không mô tả mức chậm của toàn bộ 1% đuôi; xác suất 18% cho 20 lời gọi giả định độc lập. Nêu xấp xỉ và giả định, không suy percentile thành worst case.
6. `interactive-lessons/web/src/data/lessons/docker-k8s.ts`, `k8s-basics`: maxUnavailable=0 ràng buộc rollout có kế hoạch, không bảo đảm luôn có ba Pod ready khi crash, readiness fail hoặc thiếu capacity. requests dùng để scheduler đặt chỗ và chia CPU khi tranh chấp, không bảo đảm app có tài nguyên khả dụng mọi lúc. Secret base64 là biểu diễn API, encryption at rest còn tùy cluster/provider.
7. `interactive-lessons/web/src/data/lessons/docker-k8s.ts`, `graceful-shutdown`, `prestop-sleep`: timeout-per-shutdown-phase áp cho mỗi phase, nên một khoảng 30s cộng preStop chưa luôn bao toàn shutdown nếu nhiều phase có việc. Đo toàn shutdown và cộng margin. Shell form có nguy cơ không forward signal nhưng shell có thể tối ưu exec, không phải luôn không graceful; giữ khuyến nghị exec form mà bỏ tuyệt đối.
8. `interactive-lessons/web/src/data/lessons/docker-k8s.ts`, `jvm-in-container`: supplyAsync không truyền executor chỉ dùng common pool khi parallelism đủ lớn; JDK 21 fallback thread-per-task khi common parallelism dưới 2. ActiveProcessorCount thay nhận thức CPU chứ không thêm quota, có thể làm oversubscription. Liên kết probe JDK 21 đã ghi ở nhóm concurrency/JVM thay vì khuyên ép CPU để chữa tải.

## Interview gap

1. `interactive-lessons/web/src/data/lessons/observability.ts:173-179,567-589`: “Job 02:00 không chạy, log không báo lỗi: báo động bằng gì và chạy bù thế nào mà không chồng job?” Bài chỉ nhắc log khi đã xong. Thêm câu hỏi về mốc thành công gần nhất, cửa sổ trễ, lựa chọn bỏ/chạy bù và việc job cũ còn chạy quá lease.

## Unclear

Không ghi nhận trong lượt rà này.

## Style

Không ghi nhận trong lượt rà này.

## Phạm vi theo thứ tự khóa

- [x] `docker-k8s`: toàn bộ container/layer/Dockerfile, JVM resource/OOM, YAML, probe, shutdown/preStop và ôn tập.
- [x] `observability`: toàn bộ log/metric/histogram/SLO, tracing/sampling/async, alerting, tình huống p99 và ôn tập.

## Viết lại hay sửa nhỏ

Ưu tiên sửa cục bộ các phát hiện ở trên; chưa đủ bằng chứng để yêu cầu viết lại cả bài.

## Câu hỏi mở

Chỗ nào ghi “Đã đo” cần kèm dữ liệu đầu vào và lệnh tái lập? Không suy ra số đo là sai hoặc chưa từng chạy chỉ vì chưa chạy lại trong review.
