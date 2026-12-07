# Storyboard: booking-seat-hold

Video stick-figure cho bài `lld-2`, section `movie-ticket`. Thay thế clip hiện tại của scene `movie-ticket` trong `interactive-lessons/web/public/videos/lld-2/movie-ticket.mp4`.

## Nhân vật
- **An**: mũ xanh, khách đặt vé.
- **Bình**: mũ cam, khách đặt vé.
- **Nhân viên**: nhân viên bán vé giữ sổ (xuất hiện ở phần sửa).

## Props
- Bảng "GHẾ A1" treo tường (có thể ghi "TRỐNG" / "ĐÃ BÁN").
- Sổ tay hoặc bảng nhỏ của nhân viên (phần giữ chỗ có hạn).
- Thẻ vé có mã `H1`, `H2`.

## Từng dòng

| # | Lời thoại (say) | Caption (cap) | Hình ảnh | Trigger word |
|---|---|---|---|---|
| 1 | Rạp chiếu phim mở bán vé suất tối. Ghế a một chỉ có một, nhưng hai khách bấm đặt cùng lúc. | Rạp chiếu phim mở bán vé suất tối. Ghế A1 chỉ có một, nhưng hai khách bấm đặt cùng lúc. | Cảnh rạp chiếu phim, biển "SUẤT 20H". An và Bình đứng trước bảng "GHẾ A1: TRỐNG". | "suất tối" |
| 2 | An nhìn bảng: ghế còn trống. Bình cũng nhìn bảng: ghế còn trống. | An nhìn bảng: ghế còn trống. Bình cũng nhìn bảng: ghế còn trống. | An và Bình cùng nhìn bảng, cùng gật đầu. | "còn trống" |
| 3 | An ghi tên mình. Bình cũng ghi tên mình, đè lên. | An ghi tên mình. Bình cũng ghi tên mình, đè lên. | An viết "An" lên bảng. Bình viết "Bình" đè lên. | "đè lên" |
| 4 | Hai người cùng có vé, nhưng chỉ có một ghế. | Hai người cùng có vé, nhưng chỉ có một ghế. | An và Bình cùng cầm vé, nhìn nhau ngơ ngác. | "một ghế" |
| 5 | Lỗi này tên là chéc then áct: kiểm tra rồi mới làm, hai bước tách rời. | Lỗi này tên là check-then-act: kiểm tra rồi mới làm, hai bước tách rời. | Chữ "check-then-act" hiện trên màn hình. | "chéc then áct" |
| 6 | Cách sửa: một nhân viên giữ sổ, ai đến trước được ghi, người sau xếp hàng. | Cách sửa: một nhân viên giữ sổ, ai đến trước được ghi, người sau xếp hàng. | Nhân viên đứng giữa, giữ sổ. An đến trước, được ghi. Bình xếp hàng. | "giữ sổ" |
| 7 | Nhưng khách giữ ghế năm phút để thanh toán. Hết hạn thì người khác được giữ lại. | Nhưng khách giữ ghế 5 phút để thanh toán. Hết hạn thì người khác được giữ lại. | Đồng hồ đếm 5 phút. An bỏ đi. | "năm phút" |
| 8 | Mỗi ghế có một mã giữ chỗ. Xác nhận phải mang đúng mã đó và còn hạn. | Mỗi ghế có một mã giữ chỗ. Xác nhận phải mang đúng mã đó và còn hạn. | Thẻ vé có mã `H1`, `H2`. | "mã giữ chỗ" |
| 9 | An giữ mã hát một, hết hạn, Bình giữ mã hát hai. An quay lại bấm xác nhận hát một: bị từ chối. | An giữ mã H1, hết hạn, Bình giữ mã H2. An quay lại bấm xác nhận H1: bị từ chối. | An cầm thẻ `H1` quay lại, nhân viên lắc đầu. | "bị từ chối" |
| 10 | Trong Gia va, cái sổ đó là một con cơ rần hát máp, và mỗi lần đổi trạng thái là một com piu. | Trong Java, cái sổ đó là một ConcurrentHashMap, và mỗi lần đổi trạng thái là một compute. | Chữ "ConcurrentHashMap" và "compute" hiện trên màn hình. | "con cơ rần hát máp" |
| 11 | Com piu đọc, tính, ghi trong một bước, không ai chen vào giữa. | Compute đọc, tính, ghi trong một bước, không ai chen vào giữa. | Hình minh họa: một mũi tên duy nhất từ đọc đến ghi. | "một bước" |
| 12 | Đó là com piu: một ghế chỉ bán cho một người, giữ chỗ có hạn, xác nhận đúng mã. | Đó là compute: một ghế chỉ bán cho một người, giữ chỗ có hạn, xác nhận đúng mã. | Bảng GHẾ A1: ĐÃ BÁN với mã `H2`; code `seats.compute(...)` hiện cạnh sổ. | "com piu" |

## Ghi chú
- Video này thay thế scene `movie-ticket` trong lesson `lld-2`.
- Không tạo `web/`, `audio/`, hay render; controller sẽ build sau.
- `cues.py` chưa tạo; có thể thêm sau khi có `web/` shots.
