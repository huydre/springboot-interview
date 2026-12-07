# Builder cho yêu cầu xuất báo cáo

Bản nháp 40-55 giây, chưa tạo audio hoặc render. Nhịp đọc dự kiến, chưa đo thời lượng TTS.
Thay clip tại `interactive-lessons/web/src/data/lessons/patterns-creational.ts`, section `builder`, scene `builder`.
An đội mũ xanh, Bình đội mũ cam. API mẫu yêu cầu POST có Content-Type; không mô tả đây là luật HTTP.

| Dòng | Hình, hành động và từ kích hoạt |
| --- | --- |
| 1 | An nối nút “Xuất báo cáo” trên màn hình với máy chủ. “nối nút” bật dây nối. |
| 2 | Bình bấm gửi, máy chủ giơ biển đỏ. “từ chối” bật dấu X. |
| 3 | An chỉ URL đã điền, gãi đầu. “sao” hiện dấu hỏi. |
| 4 | Bình mở phiếu POST. “thiếu” khoanh ô Content-Type rỗng. |
| 5 | Máy chủ treo nội quy “API xuất báo cáo”. “riêng” làm sáng biển nội quy. |
| 6 | Bình đặt phiếu gọi món bên phiếu request. “mỗi lựa chọn” chia phiếu thành ô. |
| 7 | An lần lượt điền method, header, timeout. “năm giây” hiện timeout(5). |
| 8 | Bản phiếu thiếu header chạm cổng build(), bị trả lại. “chặn” đóng cổng. Không gửi mạng. |
| 9 | An thêm Content-Type: application/json. “được tạo” hiện object request riêng. |
| 10 | Bình gắn nhãn Builder lên bàn gom phiếu. “kiểm tra” bật dấu kiểm tại build(). |
| 11 | Cả hai chỉ `new HttpRequest.Builder(...).method(...).header(...).timeout(5).build()`. “trong bài” chuyển sang code và tô tên lớp. |
