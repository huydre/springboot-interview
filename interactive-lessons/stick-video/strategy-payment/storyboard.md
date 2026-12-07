# Storyboard: Strategy tính phí giao hàng

Thư mục `strategy-payment` giữ ổn định; nội dung thực tế là Strategy giao hàng.
Thay clip của `interactive-lessons/web/src/data/lessons/patterns-behavioral-1.ts`, section `strategy`, scene `strategy`.
Nhân vật: An mũ xanh, Bình mũ cam. Bối cảnh backend xử lý đơn tại quầy giao hàng. Bản nháp khoảng 40 đến 55 giây, chưa tổng hợp giọng hay đo thời lượng.

| Dòng | Trên màn hình | Từ kích hoạt |
|---|---|---|
| 1 | An cầm hộp 2 kg; Bình chỉ nhãn EXPRESS | hai ký |
| 2 | An kéo bảng fee() dài; Bình đợi cạnh quầy | từng nhánh |
| 3 | Bình dán SAME_DAY; An cầm bút chạm nhánh STANDARD | sửa hàm cũ |
| 4 | Bình chọn cốc; An lấy thẻ công thức riêng | đúng công thức |
| 5 | An xếp thẻ STANDARD, EXPRESS, PICKUP cạnh hộp hàng | mỗi cách tính |
| 6 | Bình chọn EXPRESS; An đưa hoá đơn 50000 | năm mươi nghìn |
| 7 | Bình gắn SAME_DAY vào bảng, hàm gọi giữ nguyên | thêm thẻ |
| 8 | An khoanh bảng thẻ, chữ Strategy xuất hiện lần đầu | xờ tra tơ gi |
| 9 | Bình đưa nhãn UNKNOWN; An chỉ bảng lỗi, không phát hoá đơn | báo lỗi |
| 10 | An chỉ Map<String, Shipping> table rồi tô Shipping.fee(weightG) | phi |
