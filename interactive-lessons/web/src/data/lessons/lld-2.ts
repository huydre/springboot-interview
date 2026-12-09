import timeline from "../timelines/lld-2.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Every Java snippet and output below was run on JDK 21 (Lld2.java: 16-thread seat race, single-state seat hold and confirm by hold id with a fake clock, FIFO vs LOOK elevator from floor 4, Connect Four moves and errors).
export const lld2: Lesson = {
  slug: "lld-2",
  crumb: "LLD 2: Movie Ticket, Elevator, Connect Four",
  // movie-ticket.mp4 is the stick-figure clip rendered in stick-video/booking-seat-hold, not part of the HyperFrames render: re-copy it after a publish.
  videoDir: "/videos/lld-2",
  videoVersion: "0099716d",
  scenes: timeline as Scene[],
  title: "LLD 2: Movie Ticket, Elevator, Connect Four",
  subtitle:
    "Ba bài LLD tiếp theo: đặt ghế khi nhiều người tranh nhau (đa luồng), thang máy (State và lập lịch), và Connect Four (luật trò chơi). Cuối bài ghép các pattern vào từng bài toán.",
  openingQuiz: {
    question: "Hai người cùng bấm đặt ghế A1 vào cùng một mili giây. Điều quan trọng nhất của thiết kế là gì?",
    options: [
      "Chỉ một người được ghế, và việc kiểm tra rồi đặt phải là MỘT thao tác không bị chen ngang",
      "Cho cả hai đặt được rồi tính sau",
      "Dùng nhiều thread hơn",
      "Hiện thông báo lỗi chung",
    ],
    answer: 0,
    explain: "Đây là race condition. Kiểm tra \"ghế còn trống\" rồi mới đặt là hai bước, giữa chúng có thể có người chen vào.",
  },
  roadmap: [
    "Chặng 1: Movie Ticket. Check-then-act, thao tác nguyên tử, và giữ chỗ có thời hạn.",
    "Chặng 2: Elevator. State và hai chiến lược lập lịch, FIFO và LOOK.",
    "Chặng 3: Connect Four và bài tập ghép pattern vào bài toán.",
  ],
  sections: [
    {
      id: "movie-ticket",
      scene: "movie-ticket",
      title: "Movie Ticket: nhiều người tranh một ghế",
      intro: [
        "**Movie Ticket là bài thiết kế đặt vé sao cho một ghế chỉ bán cho một người, kể cả khi nhiều request cùng tranh ghế và lượt giữ chỗ có thời hạn.**",
        "### Ví dụ: hai request cùng thấy ghế trống",
        "Rạp mở bán suất 20h, hàng trăm người cùng đặt ghế A1 qua app và web. Backend kiểm tra ghế còn trống rồi ghi vào database; hai request có thể cùng thấy trống và cùng ghi, khiến hai người đều có vé cho một ghế.",
        "```java\nimport java.util.concurrent.ConcurrentHashMap;\n\nclass UnsafeBooking {\n    private final ConcurrentHashMap<String, String> booked = new ConcurrentHashMap<>();\n\n    boolean book(String seat, String user) {\n        if (!booked.containsKey(seat)) {\n            booked.put(seat, user);\n            return true;\n        }\n        return false;\n    }\n}",
        "### Sửa bước đặt ghế: putIfAbsent",
        "```java\nimport java.util.concurrent.ConcurrentHashMap;\n\nclass Booking {\n    private final ConcurrentHashMap<String, String> booked = new ConcurrentHashMap<>();\n\n    boolean book(String seat, String user) {\n        return booked.putIfAbsent(seat, user) == null;\n    }\n}",
        "- **{{check-then-act}}** (kiểm tra rồi hành động): hai bước tách rời cho phép request khác chen vào giữa.",
        "- **{{race-condition}}** (lỗi phụ thuộc thứ tự chạy): nhiều request cùng thấy ghế trống nên kết quả đặt ghế sai.",
        "- **Thao tác nguyên tử** là thao tác không bị request khác chen vào giữa. `putIfAbsent(seat, user)` gộp kiểm tra và đặt, trả `null` khi chính lời gọi đó đặt được ghế.",
        "| Cách đặt | Kiểm tra và ghi | Kết quả khi tranh ghế |\n|---|---|---|\n| `containsKey` rồi `put` | Hai thao tác riêng | Có thể cùng báo đặt thành công |\n| `putIfAbsent` | Một thao tác nguyên tử | Chỉ một request đặt được ghế chưa có người |",
        "### Giữ chỗ để thanh toán",
        "Khách cần giữ ghế 5 phút để thanh toán. Hết hạn thì người khác được giữ lại, nên chỉ đặt ghế bằng `putIfAbsent` chưa giải quyết đủ bài toán.",
        "### Trình bày thiết kế theo 5 bước",
        "- **Yêu cầu:** một ghế chỉ bán cho một người, giữ chỗ có hạn.",
        "- **Thực thể:** `Seat` có trạng thái `FREE` (trống), `HELD` (đang giữ), `SOLD` (đã bán), cùng `holdId` (mã lượt giữ) và `expiresAt` (thời điểm hết hạn).",
        "- **Lớp chính:** `SeatBookingService` có `hold()` và `confirm()`, dùng `ConcurrentHashMap<String, State>` để lưu trạng thái ghế.",
        "- **Trường hợp khó:** A giữ ghế, hết hạn, B giữ lại; A xác nhận muộn phải bị từ chối.",
        "- **Đánh đổi:** khoá trong bộ nhớ chỉ đúng trong một JVM (máy ảo Java). Nhiều server phải dùng database hoặc Redis.",
        "### Bẫy hay gặp",
        "- **Từng method an toàn không có nghĩa cả chuỗi an toàn.** `ConcurrentHashMap` không gộp hộ `containsKey` và `put` thành một thao tác.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em bắt đầu từ yêu cầu một ghế chỉ bán cho một người và giữ chỗ có thời hạn. Em gộp kiểm tra và cập nhật thành một thao tác nguyên tử; `putIfAbsent` giải quyết bước đặt ghế chưa có người. Với giữ chỗ 5 phút, em dùng SeatBookingService có hold() và confirm(), lưu trạng thái FREE, HELD hoặc SOLD cùng holdId và expiresAt trong ConcurrentHashMap. A xác nhận lượt giữ cũ sau khi B giữ lại phải bị từ chối. Cách trong bộ nhớ chỉ dùng cho một JVM; nhiều server cần database hoặc Redis.",
      ],
      predict: {
        question: "16 thread cùng gọi `if (!booked.containsKey(seat)) booked.put(seat, user)` trên một `ConcurrentHashMap`. Bao nhiêu người mua được ghế A1?",
        options: [
          "Đúng 1, vì `ConcurrentHashMap` an toàn khi nhiều thread",
          "Có thể nhiều hơn 1",
          "Không ai, vì các thread khoá lẫn nhau",
          "Luôn đúng 16",
        ],
        answer: 1,
        explain: "Từng lời gọi `containsKey` và `put` an toàn, nhưng giữa hai lời gọi vẫn có khe hở. Nhiều thread cùng thấy ghế trống trước khi ai kịp đặt.",
      },
      widgetTitle: "16 người cùng đặt ghế A1",
      compare: [
        way(
          "Kiểm tra rồi mới đặt",
          `boolean book(String seat, String user) {
  if (!booked.containsKey(seat)) {      // hai thread cùng thấy ghế trống
    booked.put(seat, user);
    return true;
  }
  return false;
}`,
          [
            ask("16 người cùng đặt ghế A1", bad("Đã chạy nhiều lần trên JDK 21: có lần **2-3 người** mua được cùng một ghế. Dù dùng `ConcurrentHashMap`: từng thao tác an toàn, nhưng chuỗi hai bước thì không.")),
            ask("Người giữ chỗ bỏ đi không thanh toán", bad("Không có hạn giữ chỗ, ghế bị khoá mãi.")),
          ],
          "Mỗi thao tác an toàn riêng lẻ, nhưng ghép lại thì không nguyên tử.",
        ),
        way(
          "Một trạng thái ghế, xác nhận theo mã giữ chỗ",
          `enum Status { FREE, HELD, SOLD }
record State(Status status, String holdId, String user, long expiresAt) {}
static final long TTL = 300;
static ConcurrentHashMap<String, State> seats = new ConcurrentHashMap<>();
static long now; // đồng hồ giả, cố định trong mỗi lượt thử

static String hold(String seat, String user) {
    AtomicReference<String> accepted = new AtomicReference<>();
    seats.compute(seat, (k, cur) -> {
        boolean free = cur == null || cur.status() == Status.FREE
            || (cur.status() == Status.HELD && cur.expiresAt() <= now);
        if (!free) return cur;
        String newHoldId = UUID.randomUUID().toString();
        accepted.set(newHoldId);
        return new State(Status.HELD, newHoldId, user, now + TTL);
    });
    return accepted.get();
}

static String confirm(String seat, String holdId) {
    AtomicReference<String> result = new AtomicReference<>("REJECTED");
    seats.compute(seat, (k, cur) -> {                   // xác nhận: cùng holdId và còn hạn
        if (cur != null && holdId.equals(cur.holdId())) {
            if (cur.status() == Status.SOLD) { result.set("ALREADY_SOLD"); return cur; }
            if (cur.status() == Status.HELD && cur.expiresAt() > now) {
                result.set("SOLD");
                return new State(Status.SOLD, holdId, cur.user(), 0);
            }
        }
        return cur;
    });
    return result.get();
}`,
          [
            ask("16 người cùng giữ ghế A1", ok("Đã chạy trên JDK 21: đúng **1** người giữ được (`winners = 1`).")),
            ask("A giữ, hết hạn, B giữ, A xác nhận muộn", ok("Đã chạy với đồng hồ giả: t=0 A giữ nhận `H1`; t=100 B giữ bị từ chối (`null`); t=301 hold H1 đã hết hạn nên B giữ nhận `H2`; t=302 A xác nhận `H1` bị `REJECTED`; t=303 B xác nhận `H2` thành `SOLD`.")),
            ask("B bấm xác nhận hai lần", ok("Đã chạy: lần hai ra `ALREADY_SOLD`, trạng thái vẫn `SOLD` với `holdId=H2`, không bán lại. 16 thread cùng xác nhận một hold: `{SOLD=1, ALREADY_SOLD=15}`.")),
          ],
          "Giữ và bán là hai bước của cùng một ghế, nên chỉ có một chỗ chứa trạng thái và mọi chuyển trạng thái đều atomic.",
        ),
      ],
      after: [
        "Hai method của `Map` làm việc này. `putIfAbsent(seat, user)`: đặt nếu chưa có, và trả `null` khi chính lời gọi này vừa đặt được (nên `== null` nghĩa là \"tôi giành được ghế\"); nếu đã có người thì trả về tên người đó. `compute(seat, f)` chạy hàm `f` trên giá trị hiện tại rồi lưu kết quả, và với `ConcurrentHashMap` cả việc đọc, tính, ghi diễn ra như một bước: không thread nào chen vào giữa.",
        "Đừng tách giữ chỗ và bán thành hai map riêng (`holds` và `booked`). Mỗi lời gọi atomic **riêng của nó**, nhưng \"giữ rồi bán\" là hai thao tác, không có gì bảo đảm bạn xác nhận đúng lượt giữ của mình: lượt giữ cũ có thể đã hết hạn và người khác đã giữ lại. Cách đúng là **một trạng thái cho mỗi ghế**, và chuyển trạng thái chỉ khi mã giữ chỗ khớp.",
        "Kết quả giữ chỗ được ghi ngay trong callback vào `accepted`, không đọc map sau `compute` để suy đoán thắng. Hai request cùng người, cùng thời điểm vẫn chỉ một request nhận mã mới. Mã dùng UUID đầy đủ. Đọc lambda giữ chỗ bằng lời: nếu ghế trống (`FREE`, chưa có dòng, hoặc `HELD` nhưng đã hết hạn) thì tạo lượt giữ mới với mã mới, ngược lại giữ nguyên. Lambda xác nhận: chỉ chuyển sang `SOLD` nếu `holdId` khớp và lượt giữ còn hạn, trong cùng một thao tác nguyên tử; nếu ghế đã `SOLD` bởi chính `holdId` đó thì không đổi gì (xác nhận lặp vô hại).",
        "Thiết kế này dùng enum và chuyển trạng thái nguyên tử, chưa cần GoF State: ba trạng thái chưa có hành vi riêng đủ lớn để tách thành class. Khi có database và nhiều server, cùng ý tưởng đó có ba dạng, học ở các bài sau:",
        "- **{{optimistic-lock|Optimistic locking}} với `@Version`** (bài locking): mỗi dòng có số phiên bản, ghi đè phiên bản cũ thì bị từ chối.",
        "- **`UPDATE seat SET status = 'HELD' WHERE id = ? AND status = 'FREE'`**: chỉ người đầu tiên cập nhật được dòng đó, những người sau cập nhật 0 dòng.",
        "- **Redis `SET key value NX EX 300`** (bài redis-patterns): chỉ đặt khi key chưa có, tự hết hạn sau 300 giây.",
        "Khoá trong bộ nhớ một JVM không dùng được khi nhiều server.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Kiểm tra và đặt là hai bước → người khác chen vào giữa → gộp thành **một thao tác nguyên tử** (`putIfAbsent`, `compute`, `UPDATE ... WHERE`, `SET NX`).",
        ],
      },
      trap: {
        title: "An toàn từng bước không có nghĩa là an toàn khi ghép",
        text: "`containsKey` an toàn, `put` an toàn, nhưng `if (!containsKey) put` thì không. Hãy dùng thao tác nguyên tử có sẵn như `putIfAbsent` hoặc `compute`, hoặc khoá cả đoạn.",
      },
      quiz: {
        question: "Cách nào đúng để bảo đảm một ghế chỉ bán cho một người trong một JVM?",
        options: [
          "`if (!map.containsKey(seat)) map.put(seat, user)`",
          "`map.putIfAbsent(seat, user) == null`",
          "Kiểm tra hai lần cho chắc",
          "Thêm `Thread.sleep()` giữa hai bước",
        ],
        answer: 1,
        explain: "`putIfAbsent` kiểm tra và đặt trong một thao tác nguyên tử (đã chạy: đúng 1 người mua được ghế). Đây là mức tối thiểu cho ghế không có hạn giữ; khi có giữ chỗ rồi xác nhận, cần thêm mã giữ chỗ ở phần tiếp theo.",
      },
      parts: [
        {
          id: "movie-ticket-timeline",
          title: "Timeline: giữ chỗ, hết hạn, xác nhận muộn",
          intro: [
            "**Giữ chỗ có thời hạn là cách dành ghế cho một lượt thanh toán, dùng mã lượt giữ để chặn xác nhận cũ sau khi ghế đã được người khác giữ lại.**",
            "### Ví dụ: A xác nhận sau khi B đã giữ lại",
            "A giữ ghế A1 để thanh toán rồi bỏ đi. Hết 5 phút, B giữ A1; khi A quay lại xác nhận, ghế phải thuộc về B.",
            "### Một trạng thái cho mỗi ghế",
            "```java\nenum Status { FREE, HELD, SOLD }\nrecord State(Status status, String holdId, long expiresAt) {}",
            "- `FREE` là ghế trống, `HELD(holdId, hết hạn)` là ghế đang được giữ, `SOLD(holdId)` là ghế đã bán theo lượt giữ đó.",
            "- Mỗi lần giữ chỗ cấp một `holdId` mới. Khi xác nhận, request phải mang theo `holdId`.",
            "- `H1` và `H2` là nhãn dễ đọc cho hai UUID đầy đủ do code sinh, không phải mã rút gọn. UUID là mã định danh duy nhất dùng để phân biệt các lượt giữ.",
            "### Diễn biến đã chạy với đồng hồ giả",
            "Đã chạy thử: trên JDK 21, hạn giữ chỗ là 300 giây.",
            "Đã chạy thử: t=0, A giữ A1 và nhận `H1`.",
            "Đã chạy thử: t=100, B giữ A1 bị từ chối vì `H1` còn hạn.",
            "Đã chạy thử: t=301, `H1` hết hạn, B giữ A1 và nhận `H2`.",
            "Đã chạy thử: t=302, A xác nhận `H1` nhận `REJECTED`, vì ghế đang là `HELD(H2)`.",
            "Đã chạy thử: t=303, B xác nhận `H2` nhận `SOLD`.",
            "Đã chạy thử: t=304, B xác nhận lần nữa nhận `ALREADY_SOLD`, trạng thái không đổi.",
            "- **Xác nhận lặp vô hại:** mạng gửi lại request hoặc người dùng bấm đúp không làm ghế bị bán lần nữa.",
            "### Khi nhiều thread cùng thao tác",
            "Đã chạy thử: 16 thread cùng giữ một ghế trống, đúng 1 thread thắng.",
            "Đã chạy thử: 16 thread cùng xác nhận một `holdId`, kết quả là `{SOLD=1, ALREADY_SOLD=15}`.",
            "- Cả hai trường hợp đều cần kiểm tra và đổi trạng thái trong **một thao tác nguyên tử trên cùng một ghế**.",
            "### Khi dùng database: giữ chỗ",
            "Các câu SQL dưới đây mô tả cách làm với PostgreSQL, không phải kết quả đã chạy. `$1`, `$2`, `$3` là tham số do ứng dụng truyền vào.",
            "```sql\nUPDATE seat\nSET status = 'HELD', hold_id = $1, expires_at = $2\nWHERE id = $3\n  AND (status = 'FREE'\n       OR (status = 'HELD' AND expires_at <= now()));",
            "### Khi dùng database: xác nhận",
            "```sql\nUPDATE seat\nSET status = 'SOLD'\nWHERE id = $1\n  AND hold_id = $2\n  AND status = 'HELD'\n  AND expires_at > now();",
            "- Số dòng được cập nhật cho biết kết quả: 1 là thành công, 0 là không thoả điều kiện.",
            "### Bẫy hay gặp",
            "- **Xác nhận lượt giữ cũ:** không được bán ghế chỉ vì A từng giữ ghế đó. Phải kiểm tra cả `holdId` và hạn ngay trong thao tác đổi trạng thái.",
          ],
          takeaway: {
            lines: [
              "Xác nhận phải theo mã giữ chỗ và hạn, trong cùng thao tác nguyên tử với việc đổi trạng thái. Hold cũ đến muộn không được bán ghế.",
            ],
          },
          quiz: {
            question: "A giữ ghế với mã `H1`, hết hạn, B giữ lại với `H2`. A bấm xác nhận `H1`. Thiết kế nào xử lý đúng?",
            options: [
              "Hai map riêng: `holds` kiểm tra đúng người rồi `booked.putIfAbsent`, mỗi bước atomic riêng",
              "Một trạng thái ghế, xác nhận chỉ thành `SOLD` nếu `holdId` khớp và chưa hết hạn, trong một thao tác nguyên tử",
              "Cho A xác nhận thành công vì A đã giữ trước",
              "Xoá hết hold hết hạn bằng một job định kỳ rồi tin vào job đó",
            ],
            answer: 1,
            explain: "Giữ và bán là hai bước của cùng một ghế nên cần một chỗ chứa trạng thái. Với hai map riêng, hai thao tác atomic ghép lại không bảo đảm xác nhận đúng lượt giữ. Job dọn định kỳ chỉ làm gọn dữ liệu, không thay cho việc kiểm tra `holdId` và hạn lúc xác nhận.",
          },
        },
      ],
    },
    {
      id: "elevator",
      scene: "elevator",
      title: "Elevator: State và lập lịch",
      intro: [
        "**Elevator là bài thiết kế thang máy vừa theo dõi trạng thái di chuyển, vừa chọn thứ tự phục vụ các tầng để giảm quãng đường và tránh bỏ đói yêu cầu.**",
        "### Ví dụ: chọn tầng tiếp theo khi đang đi lên",
        "Toà nhà văn phòng có một thang máy, nhân viên ở các tầng cùng bấm nút gọi. Thang cần quyết định đi đâu trước thay vì đổi chiều theo từng request đến.",
        "```java\nimport java.util.TreeSet;\n\nclass Elevator {\n    enum Direction { UP, DOWN, IDLE }\n\n    private int currentFloor;\n    private Direction direction = Direction.IDLE;\n    private final TreeSet<Integer> stops = new TreeSet<>();\n\n    void request(int floor) {\n        stops.add(floor);\n    }\n\n    Integer nextUp() {\n        return stops.ceiling(currentFloor);\n    }\n}",
        "- **Trạng thái** cho biết thang đang đi lên (`UP`), đi xuống (`DOWN`) hay rảnh (`IDLE`).",
        "- **Chiến lược lập lịch** quyết định thứ tự phục vụ các yêu cầu tầng.",
        "- `TreeSet` giữ các tầng theo thứ tự; `ceiling(currentFloor)` tìm tầng đang chờ gần nhất không thấp hơn tầng hiện tại. Request mới được chèn vào đúng vị trí bằng `stops.add(floor)`.",
        "### So sánh cách lập lịch",
        "| Chiến lược | Chọn thứ tự thế nào? | Đánh đổi |\n|---|---|---|\n| FIFO (đến trước, phục vụ trước) | Theo thứ tự request đến | Dễ viết nhưng có thể lên xuống liên tục, tốn điện và làm khách chờ lâu |\n| LOOK | Phục vụ các tầng theo chiều đang đi, hết yêu cầu phía đó mới quay đầu | Quãng đường ngắn hơn FIFO trong ví dụ của bài, nhưng phức tạp hơn |\n| Luôn chọn tầng gần nhất | Đi tới yêu cầu gần nhất hiện tại | Khách ở tầng xa có thể chờ mãi |\n| SCAN gốc | Đi tới tận đầu mút rồi mới quay đầu | Tốn thêm quãng đường so với quay ở yêu cầu cuối như LOOK |",
        "### Trình bày thiết kế theo 5 bước",
        "- **Yêu cầu:** phục vụ nhiều yêu cầu tầng, tối ưu quãng đường và tránh **starvation** (yêu cầu bị bỏ đói, chờ mãi không được phục vụ).",
        "- **Thực thể:** `Request(floor)` và `Elevator` có `currentFloor`, `direction`, `stops`.",
        "- **Lớp chính:** `ElevatorController` nhận request; interface `SchedulingStrategy` có `FifoStrategy` và `LookStrategy` để đổi cách lập lịch.",
        "- **Trường hợp khó:** request đến giữa chừng phải được chèn đúng vị trí. Thang đang đi lên thì phục vụ các tầng phía trên trước.",
        "- **Đánh đổi:** LOOK giảm đường đi so với FIFO trong ví dụ này nhưng khó viết hơn; SCAN gốc đi tới đầu mút nên tốn thêm đường.",
        "### Bẫy hay gặp",
        "- **Luôn đi tới tầng gần nhất:** các tầng gần liên tục có request có thể khiến người ở tầng xa chờ mãi.",
        "- **Gọi LOOK là SCAN:** LOOK quay ở yêu cầu cuối theo chiều đang đi, còn SCAN gốc đi tới biên.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em tách bài toán thành trạng thái di chuyển và chiến lược lập lịch. Elevator lưu currentFloor, direction và stops; ElevatorController nhận Request theo tầng. Em đặt FifoStrategy và LookStrategy sau interface SchedulingStrategy để đổi thuật toán. LOOK phục vụ các tầng cùng chiều trước rồi quay đầu, còn request mới phải được chèn đúng vị trí. Em nêu rõ đánh đổi: FIFO dễ viết nhưng dễ đi vòng, LOOK phức tạp hơn, còn SCAN gốc tốn thêm đường tới đầu mút.",
      ],
      predict: {
        question: "Thang ở tầng 4, **đang đi lên**, có yêu cầu 7, 3, 9, 1, 5. Với LOOK, thang dừng theo thứ tự nào?",
        options: ["7, 3, 9, 1, 5", "5, 7, 9, 3, 1", "3, 1, 5, 7, 9", "5, 3, 7, 1, 9"],
        answer: 1,
        explain: "LOOK phục vụ hết các tầng phía trên theo chiều đang đi (5, 7, 9), hết tầng cao nhất đang chờ thì quay đầu xuống 3, 1. Thứ tự `7, 3, 9, 1, 5` là FIFO.",
      },
      widgetTitle: "Thang máy ở tầng 4, yêu cầu 7, 3, 9, 1, 5",
      compare: [
        way(
          "FIFO",
          `static List<Integer> fifo(int start, List<Integer> requests) {
  List<Integer> order = new ArrayList<>();
  for (int r : requests) { order.add(r); }
  return order;
}`,
          [
            ask("Từ tầng 4, yêu cầu 7, 3, 9, 1, 5", bad("Đã chạy: đi **25 tầng**, lên xuống liên tục.")),
            ask("Đổi sang chiến lược khác", bad("Cách lập lịch dính chặt vào vòng lặp, phải viết lại.")),
          ],
          "Dễ viết, công bằng theo thứ tự đến, nhưng tốn đường đi.",
        ),
        way(
          "LOOK với TreeSet",
          `static List<Integer> look(int floor, List<Integer> requests) {
  TreeSet<Integer> stops = new TreeSet<>(requests);
  List<Integer> route = new ArrayList<>();
  boolean up = true;
  while (!stops.isEmpty()) {
    Integer next = up ? stops.ceiling(floor) : stops.floor(floor);
    if (next == null) { up = !up; continue; }
    route.add(next);
    stops.remove(next);
    floor = next;
  }
  return route;
}`,
          [
            ask("Từ tầng 4 đang đi lên, yêu cầu 7, 3, 9, 1, 5", ok("Đã chạy: thứ tự `[5, 7, 9, 3, 1]`, đi **13 tầng** thay vì 25. Lên 5, 7, 9; không còn tầng nào phía trên nên quay đầu xuống 3, 1.")),
            ask("Có yêu cầu mới giữa chừng", ok("`TreeSet` tự đặt đúng chỗ, chỉ cần `stops.add(f)`.")),
          ],
          "Đi hết một chiều rồi quay đầu cho quãng đường ngắn hơn nhiều.",
        ),
      ],
      after: [
        "Code trên là LOOK. Với cùng yêu cầu và chiều ban đầu đi lên, LOOK quay ở tầng 9. SCAN đi tới biên tầng 20 rồi quay xuống: đoạn 9 lên 20 và quay về 9 cộng thêm 22 tầng, không phải 11. Chọn thuật toán theo yêu cầu, không gọi LOOK là SCAN.",
        "Pattern trong bài thang máy:",
        "- **Enum trạng thái**: ở đây chỉ là `dir` (`UP`, `DOWN`, `IDLE`), đủ khi mọi trạng thái xử lý yêu cầu giống nhau.",
        "- **State pattern** (mỗi trạng thái là một class): cần khi từng trạng thái phản ứng khác nhau, ví dụ `DOOR_OPEN` bỏ qua lệnh di chuyển cho tới khi cửa đóng.",
        "- **Strategy**: thuật toán lập lịch đặt sau interface để đổi FIFO, LOOK, SCAN.",
        "- **Dispatcher**: nhiều thang máy thì thêm một bộ phận chọn thang gần nhất cùng chiều (giống Mediator).",
      ],
      takeaway: {
        lines: [
          "Trạng thái xử lý giống nhau thì enum là đủ. Trạng thái phản ứng khác nhau mới cần **State pattern**.",
        ],
      },
      trap: {
        title: "Đói yêu cầu (starvation)",
        text: "Có một chiến lược thứ ba nghe rất hợp lý: luôn đi tới tầng **gần nhất** đang chờ (shortest seek first). Nhưng nếu người ở tầng 3, 4, 5 cứ liên tục gọi, thang cứ quanh quẩn ở đó và người ở tầng 20 chờ mãi. LOOK không bị vậy: nó đi hết một chiều mới quay đầu, nên mọi yêu cầu được phục vụ sau tối đa một lượt đi và về.",
      },
      quiz: {
        question: "Vì sao LOOK thường tốt hơn FIFO về quãng đường?",
        options: [
          "Vì nó gom các tầng cùng chiều thành một lượt đi, ít đổi chiều",
          "Vì nó chạy nhanh hơn",
          "Vì nó dùng ít bộ nhớ hơn",
          "Vì nó bỏ qua một số yêu cầu",
        ],
        answer: 0,
        explain: "Đã chạy: FIFO đi 25 tầng, LOOK đi 13 tầng cho cùng bộ yêu cầu.",
      },
    },
    {
      id: "connect-four",
      scene: "connect-four",
      title: "Connect Four: luật trò chơi",
      intro: [
        "**Connect Four là trò chơi hai người thay phiên thả quân vào bàn 6 hàng × 7 cột, thắng khi có 4 quân liên tiếp theo hàng ngang, dọc hoặc chéo.**",
        "### Ví dụ: thả quân và kiểm tra quanh nước vừa đi",
        "Quân rơi xuống đáy cột hoặc nằm trên quân đã có. Backend cần kiểm tra thắng sau mỗi nước đi và từ chối đầu vào sai.",
        "```java\nclass Board {\n    private final int[][] grid = new int[6][7];\n\n    int drop(int col, int player) {\n        if (col < 0 || col >= grid[0].length) {\n            throw new IllegalArgumentException(\"column out of range\");\n        }\n        if (player != 1 && player != 2) {\n            throw new IllegalArgumentException(\"invalid player\");\n        }\n        for (int row = grid.length - 1; row >= 0; row--) {\n            if (grid[row][col] == 0) {\n                grid[row][col] = player;\n                return row;\n            }\n        }\n        throw new IllegalStateException(\"column \" + col + \" is full\");\n    }\n\n    // Gọi ngay sau drop(), với hàng trả về và cùng col, player.\n    boolean wins(int row, int col, int player, int winLength) {\n        int[][] dirs = {{0, 1}, {1, 0}, {1, 1}, {1, -1}};\n        for (int[] d : dirs) {\n            int count = 1;\n            for (int sign = -1; sign <= 1; sign += 2) {\n                for (int k = 1; k < winLength && count < winLength; k++) {\n                    int r = row + sign * k * d[0];\n                    int c = col + sign * k * d[1];\n                    if (r < 0 || r >= grid.length\n                            || c < 0 || c >= grid[r].length\n                            || grid[r][c] != player) break;\n                    count++;\n                }\n            }\n            if (count >= winLength) return true;\n        }\n        return false;\n    }\n}",
        "- `Board.drop(col, player)` đặt quân ở ô trống thấp nhất của cột và trả về hàng vừa đặt.",
        "- `Board.wins(row, col, player, winLength)` kiểm tra 4 hướng quanh quân vừa thả. `winLength` là số quân liên tiếp cần để thắng, bằng 4 với Connect Four.",
        "- Trước nước đi chưa có người thắng, nên chuỗi thắng mới phải đi qua quân vừa thả. Đếm về hai phía của mỗi hướng, dừng khi ra biên hoặc gặp ô khác màu.",
        "### So sánh cách kiểm tra thắng",
        "| Cách kiểm tra | Phạm vi xét sau mỗi nước | Đánh đổi |\n|---|---|---|\n| Quét cả bàn | 42 ô × 4 hướng trên bàn 6×7 | Đơn giản hơn nhưng lặp lại việc xét các ô không đổi |\n| Chỉ xét quanh quân vừa thả | 4 hướng quanh nước mới, chi phí `O(winLength)` | Nhanh hơn, không phụ thuộc kích thước bàn, nhưng phải xử lý đúng biên |",
        "### Trình bày thiết kế theo 5 bước",
        "- **Yêu cầu:** bàn 6×7, hai người thay phiên, thắng khi có 4 quân liên tiếp.",
        "- **Thực thể:** `Board` lưu lưới 6×7, `Player` có màu quân, `Move` lưu cột và hàng.",
        "- **Lớp chính:** `Board.drop(col, player)` trả về hàng đặt quân; `Board.wins(row, col, player, winLength)` kiểm tra 4 hướng.",
        "- **Trường hợp khó:** cột đầy, cột ngoài phạm vi, hoà khi đủ 42 nước mà chưa có người thắng.",
        "- **Đánh đổi:** xét quanh quân mới có chi phí `O(winLength)` nhưng phải kiểm tra biên; quét cả bàn dễ viết hơn nhưng chậm hơn.",
        "### Bẫy hay gặp",
        "- **Nhận cột không hợp lệ hoặc đã đầy:** phải từ chối nước đi thay vì ghi ra ngoài bàn hay đè quân cũ.",
        "- **Kết luận hoà ngay khi đủ 42 nước:** phải kiểm tra thắng trước, vì quân cuối vẫn có thể tạo chuỗi thắng.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em mô hình Board cho lưới 6×7, Player cho màu quân và Move cho vị trí vừa đặt. Board.drop() cho quân rơi xuống ô trống thấp nhất rồi trả về hàng, sau đó Board.wins() xét ngang, dọc và hai đường chéo quanh quân mới. Cách này có chi phí O(winLength), thay vì quét 42 ô theo 4 hướng mỗi lượt, nhưng cần xử lý biên cẩn thận. Em từ chối cột ngoài phạm vi hoặc đã đầy, kiểm tra thắng trước rồi mới kết luận hoà khi đủ 42 nước.",
      ],
      widgetTitle: "Kiểm tra thắng sau mỗi nước",
      compare: [
        way(
          "Quét cả bàn mỗi nước",
          `boolean winsAny(int player, int winLength) {
  for (int r = 0; r < grid.length; r++)
    for (int c = 0; c < grid[r].length; c++)
      if (grid[r][c] == player && wins(r, c, player, winLength)) return true;
  return false;
}`,
          [
            ask("Mỗi nước đi", bad("Quét cả bàn dù chỉ một quân vừa thay đổi.")),
            ask("Đổi luật thành 5 quân liên tiếp", bad("Tham số đổi dễ, nhưng vẫn quét mọi ô trong bàn.")),
          ],
          "Đúng nhưng lãng phí vì quét cả bàn sau mỗi nước.",
        ),
        way(
          "Chỉ xét quanh quân vừa thả",
          `boolean wins(int row, int col, int player, int winLength) {
  int[][] dirs = {{0,1},{1,0},{1,1},{1,-1}};
  for (int[] d : dirs) {
    int n = 1;
    for (int s = -1; s <= 1; s += 2) {
      for (int k = 1; k < winLength && n < winLength; k++) {
        int r = row + s * k * d[0], c = col + s * k * d[1];
        if (r < 0 || r >= grid.length || c < 0 || c >= grid[r].length
            || grid[r][c] != player) break;
        n++;
      }
    }
    if (n >= winLength) return true;
  }
  return false;
}`,
          [
            ask("Mỗi nước đi", ok("Chỉ xét 4 hướng quanh quân vừa thả, mỗi hướng tối đa `winLength` ô, không phụ thuộc kích thước bàn. Đã chạy: thắng dọc, ngang, chéo `/` và chéo `\\` đều được phát hiện đúng.")),
            ask("Luật khác (5 quân)", ok("Chỉ cần tham số hoá độ dài chiến thắng `winLength`.")),
            ask("Đầu vào sai", ok("Đã chạy: cột 9 ném `column out of range`, cột đã đầy ném `column 0 is full`.")),
          ],
          "Quân vừa thả là điểm duy nhất có thể tạo ra chuỗi thắng mới, nên chỉ cần xét quanh nó.",
        ),
      ],
      after: [
        "Phân lớp:",
        "- **`Board`**: trạng thái và luật.",
        "- **`Player`**: người chơi.",
        "- **`Game`**: lượt đi.",
        "Tách luật khỏi giao diện để test không cần vẽ bàn. Game dùng enum cho trạng thái đang chơi, thắng, hoà; chưa cần GoF State vì luật vẫn tập trung trong Board, không có nhiều hành vi riêng theo trạng thái. Strategy chỉ cần khi thật sự hỗ trợ nhiều bộ luật. Kiểm tra thắng trước; chỉ hoà khi đủ 42 nước (`moves == ROWS * COLS`) và chưa có người thắng.",
      ],
      trap: {
        title: "Quên các trường hợp biên",
        text: "Cột ngoài phạm vi, cột đã đầy, và hoà cờ. Liệt kê các trường hợp biên và nói ra là điểm cộng, vì chúng cho thấy bạn nghĩ tới người dùng thật.",
      },
      quiz: {
        question: "Sau mỗi nước đi, vì sao chỉ cần kiểm tra thắng quanh quân vừa thả?",
        options: [
          "Vì mọi chuỗi thắng mới đều phải đi qua quân vừa thả",
          "Vì các quân cũ không còn tính",
          "Vì bàn quá lớn",
          "Vì luật quy định",
        ],
        answer: 0,
        explain: "Trước nước này chưa ai thắng, nên chỉ chuỗi chứa quân mới mới có thể là chuỗi thắng.",
      },
    },
    {
      id: "ghep-pattern",
      scene: "ghep-pattern",
      title: "Bài tập: ghép pattern vào bài toán",
      intro: [
        "**Ghép pattern là chọn mẫu thiết kế phù hợp với tình huống và giải thích vì sao dùng nó, thay vì chỉ nhớ tên.**",
        "- Ba bài vừa rồi dùng lại cùng một nhóm **pattern** (mẫu thiết kế).",
        "- **LLD** (thiết kế chi tiết) hay hỏi: \"Em dùng pattern nào ở đây và vì sao?\"",
        "- Với mỗi tình huống bên dưới, chọn pattern phù hợp rồi đối chiếu lý do.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em chọn pattern dựa trên tình huống cụ thể. Em nêu tên pattern rồi giải thích vì sao nó phù hợp với yêu cầu. Ba bài vừa rồi dùng lại cùng một nhóm pattern, nên điều cần hiểu là lý do chọn chứ không chỉ tên gọi.",
      ],
      widgetTitle: "Pattern nào hợp?",
      drill: {
        choices: ["Strategy", "State", "Composite", "Observer", "Mediator", "Factory Method"],
        summary: "Pattern xuất hiện khi bạn nhận ra dấu hiệu của nó trong yêu cầu, không phải khi cố nhét cho đủ.",
        items: [
          { q: "Bãi đỗ xe có nhiều chính sách tính phí (theo giờ, cuối tuần, thành viên) cần đổi dễ dàng.", a: "Strategy", why: "Mỗi chính sách là một strategy sau interface `FeePolicy`." },
          { q: "Thang máy có các trạng thái rảnh, đang lên, đang xuống, mở cửa, mỗi trạng thái xử lý yêu cầu khác nhau.", a: "State", why: "Hành vi đổi theo trạng thái hiện tại." },
          { q: "Bãi đỗ nhiều tầng, mỗi tầng nhiều khu, mỗi khu nhiều chỗ, cần đếm chỗ trống ở mọi cấp.", a: "Composite", why: "Cây tầng, khu, chỗ cùng một giao diện." },
          { q: "Khi một ghế được giải phóng, cần báo cho những người đang chờ ghế đó.", a: "Observer", why: "Phát sự kiện cho nhiều người nghe." },
          { q: "Hệ thống nhiều thang máy cần một bộ phận quyết định thang nào đón khách.", a: "Mediator", why: "Một điểm điều phối thay vì các thang nói chuyện chéo." },
          { q: "VehicleCreator có method createVehicle() mặc định tạo Car; TruckCreator override method đó để tạo Truck, còn luồng nhận xe giữ nguyên.", a: "Factory Method", why: "Class con override factory method của creator. Chỉ switch theo cảm biến chưa đủ là GoF Factory Method." },
        ],
      },
    },
  ],
  cards: [
    { q: "Check-then-act là gì, vì sao nguy hiểm?", a: "Kiểm tra điều kiện rồi mới hành động, hai bước tách rời nên có thể bị người khác chen vào giữa (race condition). Dùng thao tác nguyên tử như putIfAbsent hoặc compute." },
    { q: "ConcurrentHashMap có chống được double-booking không?", a: "Từng thao tác thì an toàn, nhưng if (!containsKey) put là hai bước nên vẫn lỗi. Phải dùng putIfAbsent hoặc compute để gộp thành một bước." },
    { q: "Giữ chỗ có hạn làm thế nào?", a: "Mỗi ghế một trạng thái: FREE, HELD(holdId, hết hạn), SOLD(holdId). Khi giữ, nếu hold cũ đã hết hạn thì thay bằng hold mới có mã mới. Xác nhận chỉ chuyển sang SOLD khi holdId khớp và còn hạn, trong cùng một thao tác nguyên tử; hold cũ đến muộn bị từ chối." },
    { q: "Nhiều server thì khoá ghế ở đâu?", a: "Ở database (UPDATE ... WHERE status = 'FREE', hoặc @Version) hay Redis (SET NX EX), không thể ở bộ nhớ của một JVM." },
    { q: "FIFO và LOOK khác nhau thế nào?", a: "FIFO phục vụ theo thứ tự gọi, tốn đường (25 tầng trong ví dụ). LOOK đi hết một chiều rồi quay đầu (13 tầng), và tránh bỏ đói tầng xa." },
    { q: "Vì sao chỉ kiểm tra thắng quanh quân vừa thả?", a: "Mọi chuỗi thắng mới đều đi qua quân đó. Xét 4 hướng hai phía, mỗi hướng tối đa winLength ô, chi phí O(winLength) không phụ thuộc kích thước bàn." },
  ],
  modelAnswer:
    "Với đặt vé, em tránh check-then-act bằng thao tác nguyên tử như putIfAbsent, và giữ chỗ có thời hạn bằng hold có expiresAt. Nhiều server thì khoá ở database hoặc Redis. Với thang máy, em dùng enum cho trạng thái đơn giản, State khi hành vi khác nhau theo trạng thái, Strategy cho lập lịch: LOOK đi hết một chiều rồi quay đầu nên ngắn hơn FIFO (13 so với 25 tầng trong ví dụ) và không bỏ đói yêu cầu xa. Với Connect Four, em chỉ kiểm tra thắng quanh quân vừa thả theo 4 hướng, mỗi hướng tối đa winLength ô, và xử lý các trường hợp biên như cột đầy hay ngoài phạm vi.",
};
