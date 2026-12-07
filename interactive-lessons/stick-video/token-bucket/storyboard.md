# Storyboard: token-bucket

Clip thay scene `token-bucket` trong `interactive-lessons/web/src/data/lessons/lld-1.ts`. An mũ xanh là khách; Bình mũ cam giữ cổng trước backend. Policy: burst 5, refill 1/giây, không phải quota 5/phút.

| # | Từ kích hoạt trong say | Trên màn hình |
|---|---|---|
| 1 | "nghẽn" | An bấm retry, gói yêu cầu chất quanh máy chủ Bình, đồng hồ tải đỏ. Chưa hiện limiter. |
| 2 | "đặt cổng" | Bình kéo cổng ra trước máy chủ; biển "Burst 5, refill 1/giây", xô đầy 5 vé. |
| 3 | "sáu lần" | An gửi 6 gói; 5 qua lấy hết vé, gói thứ 6 gặp biển 429. |
| 4 | "Hai giây sau" | Đồng hồ từ 0 sang 2s, xô nạp 2 vé; 3 gói tới, 2 qua, 1 bị chặn. |
| 5 | "tấu ken bắc cét" | Hiện tên Token bucket trên xô 5 ô, vòi nạp "1 token/giây". |
| 6 | "tốc độ duy trì" | Xô rỗng, mỗi giây thêm 1 vé và cho 1 gói qua. Chú thích "Không phải 5/phút". |
| 7 | "gia va" | Object TokenBucket của An, hai ô `tokens` và `last`. |
| 8 | "dùng chung" | Hai server nối chung xô An qua Redis; Bình khóa hai xô riêng bị gạch bỏ. |
| 9 | "chung một khóa" | Ba bước refill, check, consume nằm trong cùng vòng khóa. |
| 10 | "hàm ờ lao" | Hiện `synchronized boolean allow()` của `TokenBucket`; tô lần lượt refill, check, consume. Chốt nhãn `TokenBucket.allow()`, nối đúng đoạn code trong lesson. |

10 câu, gap tổng 6,3 giây. Mục tiêu 40-55 giây, chưa đo TTS và chưa tạo audio hoặc render.
