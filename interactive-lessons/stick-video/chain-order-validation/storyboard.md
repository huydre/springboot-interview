# Chain: đơn qua ba cửa

Bản nháp khoảng 40-55 giây, chưa tổng hợp tiếng nên chưa đo thời lượng thực. Hai nhân vật: An mũ xanh, Bình mũ cam. Không render.

Thay clip trong `interactive-lessons/web/src/data/lessons/patterns-behavioral-2.ts`, section `chain`, scene `chain`. Giữ nguyên timeline và widget hiện có.

| Dòng | Từ kích hoạt | Hình và hành động |
| --- | --- | --- |
| 1 | “mở giỏ” | An đẩy đơn lên bàn, Bình cầm kính soi giỏ. |
| 2 | “chưa có khách” | Ô khách trống phóng lớn. Bình trả đơn, dấu kiểm món bị gạch. |
| 3 | “ba cửa” | An đặt 3 biển: khách, hạn mức, món. Đánh số từ trái qua phải. |
| 4 | “cổng soát vé” | Ba cửa thành cổng nhỏ nối tiếp; chỉ cổng đầu mở trước. |
| 5 | “bốn trăm lẻ một” | An đưa đơn trống khách. Bình đóng cửa đầu, đóng dấu 401. Hai cửa còn lại tối. |
| 6 | “năm trăm lượt” | Đơn mới có khách, bảng server ghi 500 lượt. Bình chặn ở cửa thứ hai, đóng dấu 429. |
| 7 | “cất kính” | Bình cất kính, cửa kiểm món vẫn tối. Không có hoạt động kiểm món sau khi chặn. |
| 8 | “qua đủ” | Đơn khách hợp lệ, 1 lượt, có món, qua cả 3 cửa. Bình đóng dấu 200. Biển thứ tự giữ nguyên. |
| 9 | “chên” | Nhãn Chain of Responsibility xuất hiện lần đầu. Mỗi cửa hiện lựa chọn “dừng / cho qua”. |
| 10 | “hàm ngắn” | An đặt tờ giấy có 3 if cạnh dãy cửa, Bình cân nhắc. Không vẽ pattern luôn tốt hơn. |
| 11 | “răn chên” | Hiện code `runChain`, vòng `for (Handler h : chain)` và `if (out.isPresent()) return out.get();`. Sáng từng cửa theo con trỏ. |

Số lượt và khách là dữ liệu server đã xác thực/cấp. Không vẽ client tự khai danh tính là đủ quyền. Chỉ là chuỗi kiểm tra, không mô phỏng bộ đếm rate limiter thật.
