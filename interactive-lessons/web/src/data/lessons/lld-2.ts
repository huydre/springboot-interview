import timeline from "../timelines/lld-2.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Every Java snippet and output below was run on JDK 21 (Lld2.java: 16-thread seat race, single-state seat hold and confirm by hold id with a fake clock, FIFO vs LOOK elevator from floor 4, Connect Four moves and errors).
export const lld2: Lesson = {
  slug: "lld-2",
  crumb: "LLD 2: Movie Ticket, Elevator, Connect Four",
  // movie-ticket.mp4 is the stick-figure clip rendered in stick-video/booking-seat-hold, not part of the HyperFrames render: re-copy it after a publish.
  videoDir: "/videos/lld-2",
  videoVersion: "010d41e3",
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
        "Rạp chiếu phim mở bán vé cho suất 20h. Ghế A1 chỉ có một, nhưng hàng trăm người bấm đặt cùng lúc qua app và web.",
        "Backend nhận request, kiểm tra ghế còn trống không, rồi ghi vào database. Nếu hai request đến cùng lúc, cả hai đều thấy \"còn trống\" và cùng ghi, kết quả là hai người cùng có vé cho một ghế.",
        "Đây là {{check-then-act}}: kiểm tra điều kiện rồi mới hành động, hai bước tách rời nên có thể bị người khác chen vào giữa ({{race-condition}}).",
        "Cách chữa là gom hai bước thành một thao tác nguyên tử: `putIfAbsent(seat, user)` là \"đặt nếu chưa có\", trả `null` khi đặt được. Nhưng bài toán còn khó hơn: khách giữ ghế 5 phút để thanh toán, hết hạn thì người khác được giữ lại.",
        "**Trả lời phỏng vấn theo 5 bước**: (1) Yêu cầu: một ghế chỉ bán cho một người, giữ chỗ có hạn. (2) Thực thể: `Seat` với trạng thái `FREE`/`HELD`/`SOLD`, `holdId`, `expiresAt`. (3) Lớp chính: `SeatBookingService` với `hold()` và `confirm()`, dùng `ConcurrentHashMap<String, State>`. (4) Trường hợp khó: A giữ, hết hạn, B giữ lại, A xác nhận muộn phải bị từ chối. (5) Đánh đổi: khoá trong bộ nhớ chỉ đúng cho một JVM; nhiều server phải dùng database hoặc Redis.",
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
            "Bài toán: A giữ ghế A1 để thanh toán, bỏ đi, hết 5 phút thì B giữ A1, rồi A quay lại bấm xác nhận. Ghế phải thuộc về B, không phải A.",
            "`H1` và `H2` bên dưới là nhãn dễ đọc cho hai UUID đầy đủ do code sinh, không phải mã rút gọn. Mỗi ghế có **một trạng thái**: `FREE`, `HELD(holdId, hết hạn)` hoặc `SOLD(holdId)`. Giữ chỗ cấp một `holdId` mới. Xác nhận phải mang theo `holdId`. Đã chạy trên JDK 21 với đồng hồ giả (hạn 300 giây):",
            "- **t=0**: A giữ A1, nhận `H1`.",
            "- **t=100**: B giữ A1 bị từ chối vì `H1` còn hạn.",
            "- **t=301**: `H1` đã hết hạn, B giữ A1 và nhận `H2`.",
            "- **t=302**: A xác nhận `H1`: `REJECTED`, vì ghế đang là `HELD(H2)`.",
            "- **t=303**: B xác nhận `H2`: `SOLD`.",
            "- **t=304**: B bấm xác nhận lần nữa: `ALREADY_SOLD`, trạng thái không đổi (an toàn khi mạng retry hoặc bấm đúp).",
            "Hai người bấm cùng lúc: 16 thread cùng giữ một ghế trống thì đúng 1 thread thắng; 16 thread cùng xác nhận một `holdId` thì ra `{SOLD=1, ALREADY_SOLD=15}`. Cả hai đều dựa vào việc kiểm tra và đổi trạng thái nằm trong **một** thao tác nguyên tử trên cùng một ghế.",
            "Khi có database: giữ chỗ là `UPDATE seat SET status='HELD', hold_id=?, expires_at=? WHERE id=? AND (status='FREE' OR (status='HELD' AND expires_at <= now()))`, xác nhận là `UPDATE seat SET status='SOLD' WHERE id=? AND hold_id=? AND status='HELD' AND expires_at > now()`. Số dòng bị cập nhật (1 hoặc 0) cho biết thắng hay thua. Đây là mô tả cách làm, không phải kết quả đã chạy.",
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
        "Tòa nhà văn phòng có một thang máy. Nhân viên ở các tầng bấm nút gọi, thang máy phải quyết định đi đâu trước.",
        "Nếu phục vụ theo thứ tự ai gọi trước (FIFO), thang máy có thể phải lên xuống liên tục, tốn điện và làm khách chờ lâu. Nếu luôn đi tới tầng gần nhất, khách ở tầng xa có thể chờ mãi.",
        "Bài toán này có hai phần: **trạng thái** (thang đang đi lên, đi xuống, hay rảnh) và **chiến lược lập lịch** (chọn thứ tự phục vụ). Hai chiến lược kinh điển là FIFO và LOOK.",
        "**Trả lời phỏng vấn theo 5 bước**: (1) Yêu cầu: phục vụ nhiều yêu cầu tầng, tối ưu quãng đường, tránh bỏ đói. (2) Thực thể: `Request(floor)`, `Elevator` với `currentFloor`, `direction`, `stops`. (3) Lớp chính: `ElevatorController` nhận request, `SchedulingStrategy` interface với `FifoStrategy` và `LookStrategy`. (4) Trường hợp khó: yêu cầu mới đến giữa chừng phải được chèn đúng vị trí; thang đang đi lên thì phục vụ tầng trên trước. (5) Đánh đổi: LOOK ngắn hơn FIFO nhưng phức tạp hơn; SCAN gốc đi tới tận đầu mút tốn thêm quãng đường.",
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
        "Hai người chơi cờ Connect Four trên bàn 6 hàng × 7 cột. Mỗi lượt thả một quân vào cột, quân rơi xuống đáy hoặc xếp lên quân trước. Ai có 4 quân liên tiếp (ngang, dọc, chéo) trước thì thắng.",
        "Backend của game này cần kiểm tra thắng sau mỗi nước đi. Nếu quét cả bàn mỗi lần, 42 ô × 4 hướng thì chậm. Nếu chỉ xét quanh quân vừa thả, nhanh hơn nhiều.",
        "Phần hay bị hỏi: **kiểm tra thắng** hiệu quả, và xử lý đầu vào sai.",
        "**Trả lời phỏng vấn theo 5 bước**: (1) Yêu cầu: bàn 6×7, hai người lượt, thắng khi 4 quân liên tiếp. (2) Thực thể: `Board` (lưới 6×7), `Player` (màu quân), `Move` (cột, hàng). (3) Lớp chính: `Board.drop(col, player)` trả về hàng đặt quân, `Board.wins(row, col, player, winLength)` kiểm tra 4 hướng. (4) Trường hợp khó: cột đầy, cột ngoài phạm vi, hoà khi đủ 42 nước. (5) Đánh đổi: chỉ xét quanh quân vừa thả cho O(winLength) nhưng phải xử lý đúng biên; quét cả bàn đơn giản hơn nhưng chậm.",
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
      intro: ["Ba bài vừa rồi dùng lại cùng một nhóm pattern. Bài LLD hay hỏi \"em dùng pattern nào ở đây và vì sao\". Chọn pattern phù hợp cho mỗi tình huống."],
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
