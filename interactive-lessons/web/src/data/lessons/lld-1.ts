import timeline from "../timelines/lld-1.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Java excerpts match Lld1.java and BadParking.java, run on JDK 21.
export const lld1: Lesson = {
  slug: "lld-1",
  crumb: "LLD 1: Parking Lot, Rate Limiter",
  // token-bucket.mp4 is the stick-figure clip rendered in stick-video/token-bucket, not part of the HyperFrames render: re-copy it after a publish.
  // rate-limiter.mp4 is the stick-figure clip rendered in stick-video/rate-limiter-window, not part of the HyperFrames render: re-copy it after a publish.
  videoDir: "/videos/lld-1",
  videoVersion: "c3e5889d",
  scenes: timeline as Scene[],
  title: "LLD 1: Khung trả lời, Parking Lot, Rate Limiter",
  subtitle:
    "Bài thiết kế mức class (Low-Level Design) hay hỏi trong phỏng vấn. Học khung 5 bước, rồi giải hai bài kinh điển bằng code chạy thật: bãi đỗ xe và giới hạn tốc độ.",
  openingQuiz: {
    question: "Đề LLD: \"Thiết kế bãi đỗ xe\". Việc đầu tiên nên làm là gì?",
    options: [
      "Viết code ngay cho nhanh",
      "Hỏi lại để làm rõ yêu cầu: các loại xe, loại chỗ, cách tính phí, một hay nhiều cổng",
      "Vẽ ngay sơ đồ cơ sở dữ liệu",
      "Chọn framework",
    ],
    answer: 1,
    explain: "Đề LLD cố ý mơ hồ. Hỏi để chốt phạm vi trước cho thấy bạn biết thiết kế dựa trên yêu cầu, và tránh làm sai bài.",
  },
  roadmap: [
    "Chặng 1: khung 5 bước trả lời bài LLD.",
    "Chặng 2: Parking Lot. Chọn chỗ, tính phí bằng Strategy, và vì sao tránh chuỗi if theo loại xe.",
    "Chặng 3: Rate Limiter. Fixed window, sliding log, token bucket và bẫy burst.",
  ],
  sections: [
    {
      id: "khung",
      scene: "khung",
      title: "Khung 5 bước trả lời bài LLD",
      intro: [
        "**Khung trả lời LLD (Low-Level Design, thiết kế mức class) là trình tự cố định giúp bạn trình bày cách tư duy mạch lạc và không bỏ sót ý.**",
        "Người phỏng vấn chấm **cách bạn tư duy**, không chỉ code cuối cùng.",
        "### Đi theo 5 bước",
        "- Làm rõ yêu cầu và phạm vi.",
        "- Tìm entity (đối tượng nghiệp vụ) và hành động.",
        "- Xác định quan hệ và interface (hợp đồng hành vi) ở chỗ cần thay đổi.",
        "- Viết code phần cốt lõi.",
        "- Nói về mở rộng và đánh đổi.",
        "Bấm từng bước bên dưới để xem câu nên nói.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em sẽ làm rõ yêu cầu trước khi viết code. Sau đó em tìm các đối tượng nghiệp vụ, hành động và quan hệ giữa chúng. Em viết phần cốt lõi rồi trình bày cách mở rộng cùng những đánh đổi. Cách đi này giúp anh chị theo dõi được lập luận, không chỉ nhìn code cuối cùng.",
      ],
      widgetTitle: "5 bước",
      cheat: [
        { name: "1. Làm rõ yêu cầu", one: "Hỏi phạm vi, ràng buộc, và điều không làm.", say: "Em xin phép chốt trước: có những loại xe nào, tính phí ra sao, một hay nhiều cổng, và có cần chạy đa luồng không. Phần nào ngoài phạm vi em sẽ nói rõ để khỏi làm thừa." },
        { name: "2. Tìm entity và hành động", one: "Danh từ thành class, động từ thành method.", say: "Từ yêu cầu em rút ra các danh từ: Vehicle, Spot, Ticket, ParkingLot. Còn động từ là park, leave, calculateFee." },
        { name: "3. Quan hệ và interface", one: "Chỗ nào thay đổi thì đặt sau interface.", say: "Phần dễ đổi như cách tính phí và cách chọn chỗ em đặt sau interface (Strategy). Phần ổn định em để class cụ thể cho đơn giản." },
        { name: "4. Code phần cốt lõi", one: "Làm luồng chính chạy đúng trước, rồi mới nói biên.", say: "Em viết luồng park rồi leave chạy được, kèm xử lý lỗi: hết chỗ, vé không tồn tại. Em kiểm tra bằng vài tình huống nhỏ." },
        { name: "5. Mở rộng và đánh đổi", one: "Nói trước các câu hỏi tiếp theo.", say: "Nếu cần nhiều tầng em dùng Composite. Nhiều cổng cùng lúc thì hai cổng có thể cùng chọn chỗ M1, nên chọn chỗ và đánh dấu đã dùng phải là một thao tác nguyên tử (không ai chen vào giữa được, xem bài LLD 2). Nhiều server thì trạng thái phải lưu ở database hoặc Redis (kho dữ liệu trong RAM dùng chung cho nhiều server)." },
      ],
      after: [
        "Với mỗi bài sau, ta đi đúng khung này: yêu cầu, thiết kế chỗ đổi được, code chạy thật, rồi mở rộng.",
      ],
      trap: {
        title: "Nhảy vào code, hoặc thiết kế quá đà",
        text: "Hai lỗi ngược nhau: code ngay khi chưa hiểu đề, và vẽ 20 class cho yêu cầu đơn giản (over-engineering). Chốt yêu cầu trước, rồi chỉ trừu tượng hoá chỗ **thật sự** thay đổi.",
      },
      quiz: {
        question: "Trong bài LLD, phần nào nên đặt sau interface (Strategy)?",
        options: [
          "Mọi class cho đồng nhất",
          "Phần dễ thay đổi, như cách tính phí hay cách chọn chỗ",
          "Chỉ các class dữ liệu",
          "Không phần nào",
        ],
        answer: 1,
        explain: "Trừu tượng hoá có chi phí. Chỉ làm ở chỗ thay đổi thật, đúng tinh thần OCP và YAGNI.",
      },
    },
    {
      id: "parking-lot",
      scene: "parking-lot",
      title: "Parking Lot: chọn chỗ và tính phí",
      intro: [
        "**Parking Lot là bài thiết kế bãi đỗ xe, cần chọn chỗ nhỏ nhất đủ rộng và tách chính sách tính phí để đổi được mà không sửa luồng giữ chỗ.**",
        "### Ví dụ: bãi đỗ của trung tâm thương mại ở Hà Nội",
        "Khách gửi xe ở cổng, nhận thẻ ghi số chỗ và trả tiền theo giờ khi lấy xe.",
        "Entity (đối tượng dữ liệu nghiệp vụ) ở đây gồm `VehicleType`, mang cỡ chỗ tối thiểu, và `Spot`, mang mã cùng cỡ chỗ:",
        "```java\nenum Size { SMALL, MEDIUM, LARGE }\n\nenum VehicleType {\n    MOTORCYCLE(Size.SMALL), CAR(Size.MEDIUM), TRUCK(Size.LARGE);\n\n    final Size need;\n\n    VehicleType(Size need) {\n        this.need = need;\n    }\n}\n\nrecord Spot(String id, Size size) {}",
        "| Loại xe | Cỡ chỗ tối thiểu |\n|---|---|\n| Xe máy | Nhỏ, `SMALL` |\n| Ô tô | Vừa, `MEDIUM` |\n| Xe tải | Lớn, `LARGE` |",
        "### Luồng giữ và nhả chỗ",
        "`ParkingLot` sở hữu danh sách chỗ và map (ánh xạ) các chỗ đang dùng. Bản tối giản dùng luôn mã chỗ làm vé.",
        "| Thao tác | Các bước theo thứ tự |\n|---|---|\n| `park()` | Chọn chỗ nhỏ nhất còn trống và đủ rộng, đánh dấu đang dùng, trả mã chỗ |\n| `leave(mã, phút)` | Kiểm tra mã, gọi `FeePolicy` tính phí, rồi nhả chỗ |",
        "- **Chọn chỗ nhỏ nhất vẫn vừa** để dành chỗ lớn cho xe cần nó.",
        "- Caller (bên gọi method) truyền số phút đỗ trong bản tối giản này.",
        "### Tách cách tính phí bằng Strategy",
        "**Strategy** là chính sách thay thế được, đặt sau một interface. `HourlyFee` thực hiện `FeePolicy`, nên đổi cách tính phí không phải sửa vòng đời giữ chỗ.",
        "```java\ninterface FeePolicy {\n    long fee(VehicleType vehicle, int minutes);\n}\n\nclass HourlyFee implements FeePolicy {\n    public long fee(VehicleType vehicle, int minutes) {\n        if (minutes < 0) {\n            throw new IllegalArgumentException(\"negative minutes\");\n        }\n        long hours = Math.max(1, (minutes + 59L) / 60);\n        return hours * 20000;\n    }\n}",
        "### Yêu cầu và giới hạn đã chốt",
        "- Chỉ một bãi, chạy trong một JVM (máy ảo Java).",
        "- Phí làm tròn lên theo giờ, có mức sàn một giờ.",
        "- Chưa xử lý thanh toán và đặt trước.",
        "- Chính sách phí là chỗ thật sự cần đổi, chưa cần interface riêng cho mọi class.",
        "### Bẫy hay gặp",
        "- **Dùng mã chỗ làm vé trong production** có thể cho phép dùng lại vé cũ. Hệ thống thực tế cần vé có ID riêng.",
        "- **Tin thời gian caller truyền** có thể cho phép sửa phí. Giờ vào phải do server ghi trong hệ thống thực tế.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em chốt phạm vi một bãi trong một JVM, chọn chỗ nhỏ nhất đủ rộng để dành chỗ lớn. VehicleType giữ cỡ tối thiểu, Spot giữ mã và cỡ, còn ParkingLot quản lý các chỗ đang dùng. Em tách FeePolicy để đổi cách tính phí mà không sửa luồng giữ chỗ; phí làm tròn lên và tối thiểu một giờ. Bản tối giản trả mã chỗ làm vé, nhưng production cần ID vé riêng và giờ vào do server ghi để tránh dùng lại vé cũ hoặc sửa phí.",
      ],
      board: {
        title: "Parking Lot: từ xe vào tới vé",
        highlight: "từ xe vào tới vé",
        chips: ["Chọn chỗ nhỏ nhất vẫn vừa", "Tính phí bằng Strategy"],
        cards: [
          {
            title: "Chọn chỗ",
            diagram: {
              kind: "pipe",
              from: "Xe vào bãi",
              via: "Chọn chỗ vừa",
              to: "Vé",
              skipped: ["if / else theo loại xe"],
              skippedLabel: "Thay bằng enum",
            },
            notes: ["Chọn chỗ nhỏ nhất vẫn vừa để dành chỗ lớn. `findFirst()` chỉ lấy chỗ hợp lệ đầu tiên theo thứ tự danh sách: với `[L1, M1]` và xe cần `MEDIUM` nó trả `L1` (đã chạy), nên phải `min` theo cỡ hoặc sắp danh sách trước. Với `min`, xe cần `MEDIUM` nhận `M1` dù `L1` đứng trước."],
            code: `Spot best = spots.stream()
    .filter(s -> !taken.containsKey(s.id()) && s.size().compareTo(v.need) >= 0)
    .min(Comparator.comparing(Spot::size))
    .orElseThrow(() -> new IllegalStateException("lot full for " + v));`,
            takeaway: "Xe chọn chỗ theo kích cỡ, không theo chuỗi",
          },
          {
            title: "Enum loại xe",
            diagram: {
              kind: "hub",
              inputs: [{ label: "MOTORCYCLE (SMALL)" }, { label: "CAR (MEDIUM)" }, { label: "TRUCK (LARGE)" }],
              center: "VehicleType",
              rulesTitle: "Lợi ích",
              rules: ["Gõ sai không biên dịch được", "Mỗi loại biết cỡ chỗ cần"],
            },
            takeaway: "Compiler bắt lỗi thay vì lộ lúc chạy",
          },
        ],
        conclusion: "**Kết luận:** enum cho loại xe, Strategy cho cách tính phí, và chọn chỗ nhỏ nhất vẫn vừa.",
      },
      widgetTitle: "Thêm yêu cầu mới vào bãi đỗ",
      compare: [
        way(
          "if / else theo loại xe",
          `        Ticket park(String type) {
            String need = type.equals("MOTORCYCLE") ? "S" : type.equals("CAR") ? "M" : "L";
            for (String s : spots) {
                if (taken.contains(s)) continue;
                char size = s.charAt(0);
                if ((need.equals("S") && size == 'S') ||
                    (need.equals("M") && (size == 'M' || size == 'L')) ||
                    (need.equals("L") && size == 'L')) {
                    taken.add(s);
                    return new Ticket(s);
                }
            }
            throw new IllegalStateException("lot full for " + type);
        }

        long fee(String type, int min) {
            if (type.equals("CAR")) return 20000L * (long) Math.ceil(min / 60.0);
            if (type.equals("MOTORCYCLE")) return 5000L * (long) Math.ceil(min / 60.0);
            if (type.equals("TRUCK")) return 50000L * (long) Math.ceil(min / 60.0);
            return 0; // EV falls through silently -> wrong fee, no compile error
        }`,
          [
            ask("Thêm xe điện", bad("Sửa cả `park()` lẫn `fee()`, thêm nhánh `if` ở nhiều nơi.")),
            ask("Đổi cách tính phí", bad("Mở `fee()` ra sửa, lẫn với logic chọn chỗ.")),
            ask("Gõ sai chuỗi loại xe", bad("Chuỗi `\"Car\"` thay vì `\"CAR\"` vẫn biên dịch, lỗi chỉ lộ lúc chạy.")),
          ],
          "Loại xe là chuỗi nên mọi thay đổi chạm vào nhiều chỗ, và compiler không giúp được gì.",
        ),
        way(
          "Enum và Strategy",
          `    enum Size { SMALL, MEDIUM, LARGE }

    enum VehicleType {
        MOTORCYCLE(Size.SMALL), CAR(Size.MEDIUM), TRUCK(Size.LARGE), EV(Size.MEDIUM);
        final Size need;
        VehicleType(Size need) { this.need = need; }
    }

    record Spot(String id, Size size) {}

    interface FeePolicy {
        long fee(VehicleType v, int minutes);
    }

    static class HourlyFee implements FeePolicy {
        public long fee(VehicleType v, int minutes) {
            if (minutes < 0) throw new IllegalArgumentException("negative minutes");
            long hours = Math.max(1, (minutes + 59L) / 60);
            return hours * 20000;
        }
    }

    static class ParkingLot {
        private final List<Spot> spots;
        private final Map<String, VehicleType> taken = new HashMap<>();
        private final FeePolicy feePolicy;

        ParkingLot(List<Spot> spots, FeePolicy feePolicy) {
            this.spots = spots;
            this.feePolicy = feePolicy;
        }

        synchronized String park(VehicleType v) {
            Spot best = spots.stream()
                .filter(s -> !taken.containsKey(s.id()) && s.size().compareTo(v.need) >= 0)
                .min(Comparator.comparing(Spot::size))
                .orElseThrow(() -> new IllegalStateException("lot full for " + v));
            taken.put(best.id(), v);
            return best.id();
        }

        synchronized long leave(String spotId, int minutes) {
            VehicleType v = taken.get(spotId);
            if (v == null) throw new IllegalStateException("unknown ticket " + spotId);
            long fee = feePolicy.fee(v, minutes);
            taken.remove(spotId);
            return fee;
        }
    }`,
          [
            ask("Thêm xe điện", ok("Thêm `EV(Size.MEDIUM)` vào enum; rà lại giá trong `FeePolicy`. Bản đơn giản này thu mọi loại 20000 mỗi giờ. `park()` không đổi. Đã chạy: xe điện vào `M1`, đỗ 90 phút trả `40000` (làm tròn lên 2 giờ × 20000).")),
            ask("Bãi có S1, M1, M2, L1: xe máy rồi ba ô tô lần lượt vào", ok("Đã chạy: xe máy vào `S1`, hai ô tô đầu vào `M1` và `M2`. Chỗ vừa đã đầy nên ô tô thứ ba dùng `L1`, chỗ nhỏ nhất còn vừa.")),
            ask("Đổi cách tính phí", ok("Viết `FeePolicy` mới, `ParkingLot` không đổi. Đã chạy: ô tô đỗ 150 phút trả `60000` (3 giờ × 20000).")),
            ask("Bãi đầy hoặc vé lạ", ok("Đã chạy: `lot full for CAR` và `unknown ticket T999`, lỗi rõ ràng. Sau khi một xe ra, xe sau lại vào được `M1`.")),
          ],
          "Loại xe là kiểu dữ liệu, chính sách phí đứng sau interface. Thêm loại xe có thể sửa enum và chính sách giá; `park()` giữ nguyên.",
        ),
      ],
      after: [
        "Mở rộng hay hỏi:",
        "- **Nhiều tầng**: chỉ dùng **Composite** khi bãi, tầng và khu đều cần cùng thao tác như đếm chỗ trống. Tầng chứa khu, khu chứa chỗ là cây phân cấp; với một tầng, danh sách phẳng đủ dùng.",
        "- **Nhiều cổng vào ra cùng lúc**: hai cổng có thể cùng chọn một chỗ trống, nên chọn chỗ và đánh dấu đã dùng phải là một thao tác nguyên tử.",
        "- **Đặt chỗ trước**: thêm trạng thái giữ chỗ.",
        "- **Nhiều server**: lưu vé trong database.",
      ],
      takeaway: {
        lines: [
          "Loại xe là enum, chính sách phí đứng sau interface. Thêm loại xe có thể sửa enum và giá, không phải sửa `park()`.",
        ],
      },
      trap: {
        title: "Làm tròn giờ khi tính phí",
        text: "Hỏi lại đề: đỗ 150 phút tính 2,5 hay 3 giờ? Ở đây làm tròn **lên** (`ceil(phút / 60)`), và có **mức sàn 1 giờ**: đỗ 0 phút hay 1 phút đều tính 1 giờ, không bao giờ miễn phí. Đã chạy: 0, 1 và 60 phút đều `20000`; 61 phút là `40000`. Dùng `59L` để phép cộng không tràn `int`; phút âm bị từ chối trước khi nhả chỗ. Quy tắc làm tròn và mức sàn là yêu cầu cần chốt, không phải chi tiết nhỏ.",
      },
      quiz: {
        question: "Ô tô cần chỗ vừa, mọi chỗ vừa đã đầy nhưng còn chỗ lớn trống. Cách chọn chỗ nào hợp lý?",
        options: [
          "Từ chối vì hết chỗ vừa",
          "Cho vào chỗ nhỏ nhất vẫn đủ rộng, tức chỗ lớn",
          "Chọn chỗ lớn nhất cho thoải mái",
          "Bắt khách chờ",
        ],
        answer: 1,
        explain: "Quy tắc là chọn chỗ nhỏ nhất vẫn vừa. Đã chạy: khi chỗ vừa đầy, ô tô thứ ba dùng `L1`.",
      },
    },
    {
      id: "rate-limiter",
      scene: "rate-limiter",
      title: "Rate Limiter: giới hạn tốc độ",
      intro: [
        "**Rate limiter (bộ giới hạn tốc độ) quyết định có nhận thêm request hay không, để một client không đẩy quá nhiều tải vào hệ thống.**",
        "### Ví dụ: request qua API gateway",
        "API gateway (cổng tiếp nhận request trước các service) của một sàn thương mại điện tử nhận request từ app mobile, rồi gọi các service nội bộ.",
        "Một client bị lỗi retry (thử lại) vô hạn hoặc bot cào dữ liệu có thể gửi hàng nghìn request mỗi giây. Không giới hạn thì cả cụm có thể sập.",
        "Luồng cần có là lấy user ID từ danh tính đã xác thực, kiểm tra hạn của user đó, rồi mới gọi service. Nếu vượt hạn thì trả HTTP 429 (quá nhiều request).",
        "### Fixed window: đếm trong cửa sổ cố định",
        "**Fixed window** (cửa sổ cố định) chia thời gian thành từng khoảng: 0 tới 60 giây, 60 tới 120 giây. Mỗi khoảng có một bộ đếm; sang khoảng mới thì đếm lại từ 0.",
        "```java\nimport java.util.function.LongSupplier;\n\nclass FixedWindow {\n    private final LongSupplier clock;\n    private long start;\n    private int count;\n\n    FixedWindow(LongSupplier clock) {\n        this.clock = clock;\n    }\n\n    synchronized boolean allow() {\n        long now = clock.getAsLong();\n        if (now - start >= 60_000) {\n            start = now - (now % 60_000);\n            count = 0;\n        }\n        if (count >= 5) return false;\n        count++;\n        return true;\n    }\n}",
        "### Sliding log: nhớ mốc giờ từng request",
        "**Sliding log** (nhật ký trong cửa sổ trượt) giữ các mốc giờ của request đã nhận. Khi có request mới, bỏ mốc đã cách hiện tại ít nhất 60 giây rồi đếm phần còn lại.",
        "```java\nimport java.util.ArrayDeque;\nimport java.util.function.LongSupplier;\n\nclass SlidingLog {\n    private final LongSupplier clock;\n    private final ArrayDeque<Long> log = new ArrayDeque<>();\n\n    SlidingLog(LongSupplier clock) {\n        this.clock = clock;\n    }\n\n    synchronized boolean allow() {\n        long now = clock.getAsLong();\n        while (!log.isEmpty() && now - log.peekFirst() >= 60_000) {\n            log.pollFirst();\n        }\n        if (log.size() >= 5) return false;\n        log.addLast(now);\n        return true;\n    }\n}",
        "### So sánh cách nhớ quá khứ",
        "**State** (trạng thái cần lưu) gồm khóa user và dữ liệu giới hạn của user đó. Ba thuật toán giữ dữ liệu khác nhau:",
        "| Thuật toán | State trong mỗi limiter | Policy (quy tắc giới hạn) ở bài này |\n|---|---|---|\n| Fixed window | `start/count`, mốc đầu cửa sổ và số request đã nhận | 5 request mỗi cửa sổ cố định 60 giây |\n| Sliding log | Hàng đợi mốc giờ của request đã nhận | 5 request trong 60 giây gần nhất |\n| Token bucket | `tokens/last`, số token còn lại và mốc nạp gần nhất | Burst tối đa 5, nạp 1 token mỗi giây |",
        "**Burst** là nhiều request dồn vào cùng một khoảnh khắc. Để so fixed window với sliding log, xét 5 request lúc giây 59 rồi 5 request nữa lúc giây 60, ngay ranh giới hai cửa sổ.",
        "Token bucket được giải thích ở phần tiếp theo. Policy của nó cho phép một đợt ngắn, không phải cùng quota (hạn mức) 5 request mỗi 60 giây.",
        "### Quy tắc quản lý state",
        "- Mỗi user có state riêng.",
        "- Mỗi class nhận `LongSupplier` (hàm cung cấp giá trị `long`) làm đồng hồ, đơn vị mili giây.",
        "- `RateLimiterService` sở hữu map từ user sang bucket (bộ state giới hạn của user) và quản lý vòng đời của chúng.",
        "- Nhiều thread cùng gọi vẫn phải giữ đúng quota. `synchronized` trong hai ví dụ bảo vệ toàn bộ bước cập nhật và kiểm tra trên cùng một limiter.",
        "- Bản này chọn class cụ thể, không dựng Strategy khi chưa cần đổi thuật toán lúc chạy.",
        "### Bẫy hay gặp",
        "- **Tin user ID do client tự khai** cho phép client đổi ID để né hạn. Gateway phải lấy ID từ danh tính đã xác thực.",
        "- **Coi ba policy là cùng quota** làm sai yêu cầu: burst 5 và nạp 1 mỗi giây khác với 5 mỗi 60 giây.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em dùng rate limiter ở gateway để một client lỗi hoặc bot không làm quá tải các service. Gateway lấy user ID đã xác thực, giữ state riêng cho từng user và trả HTTP 429 khi vượt hạn. Fixed window đếm theo cửa sổ cố định, sliding log nhớ mốc giờ trong 60 giây gần nhất, còn token bucket cho burst và nạp lại theo tốc độ đã chốt. Em bảo vệ toàn bộ bước cập nhật và kiểm tra để nhiều thread vẫn giữ đúng quota.",
      ],
      predict: {
        question: "Giới hạn 5 yêu cầu mỗi 60 giây, dùng **fixed window**. Gửi 5 yêu cầu lúc 59s rồi 5 yêu cầu lúc 60s. Được nhận bao nhiêu?",
        options: ["5", "6", "10", "0"],
        answer: 2,
        explain: "Lúc 60s là cửa sổ mới nên bộ đếm về 0, cả 10 yêu cầu đều lọt qua dù chỉ cách nhau 1 giây. Bấm vào hai cách bên dưới để so với sliding log.",
      },
      widgetTitle: "Giới hạn 5 yêu cầu mỗi 60 giây",
      compare: [
        way(
          "Fixed window",
          `        synchronized boolean allow() {
            long now = clock.getAsLong();
            if (now - start >= windowMs) {
                start = now - (now % windowMs);
                count = 0;
            }
            if (count >= limit) return false;
            count++;
            return true;
        }`,
          [
            ask("5 yêu cầu lúc 59s, rồi 5 yêu cầu lúc 60s", bad("Đã chạy: **10 yêu cầu trong 1 giây** đều được chấp nhận, dù giới hạn là 5 mỗi phút. Lúc 60s là cửa sổ mới nên bộ đếm về 0: burst ở ranh giới hai cửa sổ.")),
            ask("Bộ nhớ cho mỗi người dùng", ok("Chỉ hai số (`start` và `count`). Rất nhẹ.")),
          ],
          "Đơn giản và nhẹ, nhưng cho burst gấp đôi ở ranh giới cửa sổ.",
        ),
        way(
          "Sliding log",
          `        synchronized boolean allow() {
            long now = clock.getAsLong();
            while (!log.isEmpty() && now - log.peekFirst() >= windowMs)
                log.pollFirst();
            if (log.size() < limit) { log.addLast(now); return true; }
            return false;
        }`,
          [
            ask("5 yêu cầu lúc 59s, rồi 5 yêu cầu lúc 60s", ok("Đã chạy: 5 được nhận lúc 59s, **0** lúc 60s. Lúc 60s, 5 mốc của giây 59 vẫn còn trong 60 giây gần nhất, nên log đã đủ 5.")),
            ask("Bộ nhớ cho mỗi người dùng", bad("Phải nhớ tới N mốc thời gian cho mỗi người dùng, tức O(N). Giới hạn 1000 yêu cầu mỗi phút là 1000 số cho mỗi người.")),
          ],
          "Chính xác tuyệt đối, nhưng tốn bộ nhớ theo N.",
        ),
      ],
      after: [
        "Nhiều thread: code trên đặt `synchronized` (chỉ một thread được chạy method tại một thời điểm) trên `allow()` của từng limiter. Lock phải che cả reset, kiểm tra và tăng. Nếu dùng CAS, phải thay toàn bộ state bất biến trong một lần; `AtomicLong` riêng cho count không đủ.",
        "Truyền đồng hồ vào (`LongSupplier`) thay vì gọi `System.currentTimeMillis()`: test không cần `sleep` và kết quả luôn xác định. Mọi kết quả ở đây chạy với một đồng hồ giả như vậy. Trong production, dùng adapter lấy chênh lệch `System.nanoTime()` từ một mốc origin rồi đổi nano giây sang mili giây, giữ đúng đơn vị `refillPerMs`. Elapsed time phải đo bằng **đồng hồ đơn điệu**, vì đồng hồ tường (`currentTimeMillis`) có thể nhảy lùi khi NTP chỉnh giờ, làm token bị nạp sai.",
      ],
      takeaway: {
        lines: [
          "**Fixed window**: nhẹ (hai số) nhưng lọt burst gấp đôi ở ranh giới cửa sổ.",
          "**Sliding log**: chính xác nhưng nhớ tới N mốc thời gian cho mỗi người dùng.",
        ],
      },
      trap: {
        title: "Bộ đếm không an toàn khi nhiều thread",
        text: "`count++` không nguyên tử: nó gồm đọc, cộng một, ghi lại. Hai thread có thể cùng đọc 4, cùng ghi 5, và cả hai yêu cầu đều lọt qua. Cần lock toàn transition, CAS toàn state, hoặc để một **shared authority** (bộ đếm dùng chung) đếm thay. Lưu ý: `AtomicLong` chỉ an toàn cho một phép tăng đơn lẻ; reset cửa sổ, kiểm tra hạn và increment phải nằm trong **một** thao tác nguyên tử (lock hoặc CAS trên toàn state), không tách rời.",
      },
      quiz: {
        question: "Vì sao fixed window có thể cho tới 2N yêu cầu trong thời gian rất ngắn?",
        options: [
          "Vì burst ở ranh giới giữa hai cửa sổ liên tiếp",
          "Vì thuật toán lỗi",
          "Vì thiếu bộ nhớ",
          "Vì chạy đa luồng",
        ],
        answer: 0,
        explain: "N yêu cầu ở cuối cửa sổ này và N yêu cầu ngay đầu cửa sổ sau đều hợp lệ, vì bộ đếm về 0 khi sang cửa sổ mới (đã chạy: 10 yêu cầu trong 1 giây).",
      },
      parts: [
        {
          id: "token-bucket",
          scene: "token-bucket",
          title: "Token bucket: nhẹ mà vẫn giữ tốc độ",
          intro: [
            "**Token bucket (xô token) là thuật toán cho phép một đợt request ngắn, đồng thời giữ tốc độ duy trì bằng cách nạp lại token theo thời gian.**",
            "### Ví dụ: xô đầy 5 token, nạp 1 token mỗi giây",
            "Token (đơn vị quyền gửi request) được trừ khi nhận một request. Code dưới đây dùng đồng hồ có đơn vị mili giây:",
            "```java\nimport java.util.function.LongSupplier;\n\nclass TokenBucket {\n    private final LongSupplier clock;\n    private double tokens = 5;\n    private long last;\n\n    TokenBucket(LongSupplier clock) {\n        this.clock = clock;\n        this.last = clock.getAsLong();\n    }\n\n    synchronized boolean allow() {\n        long now = clock.getAsLong();\n        tokens = Math.min(5, tokens + (now - last) / 1000.0);\n        last = now;\n        if (tokens < 1) return false;\n        tokens -= 1;\n        return true;\n    }\n}",
            "Hình dung mỗi user có một cái xô, ban đầu đầy 5 token. Nước được châm đều như token nạp lại, nhưng xô chỉ chứa tối đa 5.",
            "- Mỗi request lấy một token.",
            "- Xô rỗng thì từ chối request.",
            "- Mỗi giây nạp lại một token, không vượt quá dung tích xô.",
            "### Khi nào đổi sang token bucket?",
            "| Thuật toán | Đánh đổi cần nhớ |\n|---|---|\n| Fixed window | Có burst ở ranh giới hai cửa sổ |\n| Sliding log | Phải nhớ nhiều mốc giờ, giữ hạn 5 request mỗi 60 giây trong ví dụ này |\n| Token bucket | Hợp khi backend chịu được một đợt ngắn nhưng cần tốc độ duy trì ổn định |",
            "### Kịch bản để so hai policy",
            "| Thời điểm | Request gửi thêm |\n|---|---|\n| Giây 0 | Gửi dồn 6 request |\n| Giây 2 | Gửi thêm 3 request |",
            "Sliding log bên dưới vẫn giữ hạn 5 request mỗi 60 giây. Token bucket dùng dung tích 5 và nạp 1 token mỗi giây.",
            "### Bẫy hay gặp",
            "- **Coi token bucket là quota 5 mỗi phút** làm sai yêu cầu. Đây là đổi policy sang burst 5 và tốc độ nạp 1 token mỗi giây, không phải cách khác để thực hiện cùng quota.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Em chọn token bucket khi backend chịu được một đợt request ngắn nhưng cần tốc độ duy trì ổn định. Mỗi user có xô đầy tối đa 5 token, nạp lại 1 token mỗi giây. Mỗi request lấy một token và bị từ chối nếu xô rỗng. Policy này khác sliding log giới hạn 5 request mỗi 60 giây, nên em chốt rõ yêu cầu trước khi đổi thuật toán.",
          ],
          board: {
            title: "Token bucket: xô token",
            highlight: "xô token",
            chips: ["Xô tối đa 5 token", "Nạp 1 token mỗi giây"],
            cards: [
              {
                title: "Mỗi yêu cầu lấy một token",
                diagram: {
                  kind: "flow",
                  steps: ["Nạp token theo thời gian", "Yêu cầu lấy 1 token"],
                  ok: ["Còn token", "Cho qua"],
                  bad: ["Xô rỗng", "Từ chối (429)"],
                },
                notes: ["Cho phép một đợt dồn ngắn, nhưng tốc độ duy trì tối đa 1 yêu cầu mỗi giây. Mỗi người dùng chỉ cần hai số: `tokens` và `last`. Toàn bộ transition (nạp + kiểm tra + trừ) phải nằm trong một `synchronized` hoặc CAS, không tách rời."],
                code: `        synchronized boolean allow() {
            long now = clock.getAsLong();
            long elapsedMs = now - last;
            tokens = Math.min(capacity, tokens + elapsedMs * refillPerMs);
            last = now;
            if (tokens >= 1) { tokens -= 1; return true; }
            return false;
        }`,
                takeaway: "Nhẹ như fixed window, không burst ở ranh giới",
              },
            ],
            conclusion: "**Kết luận:** token bucket nhẹ, giữ đúng tốc độ trung bình với burst tối đa bằng dung tích xô.",
          },
          widgetTitle: "6 yêu cầu lúc 0s, 3 yêu cầu lúc 2s",
          compare: [
            way(
              "Sliding log (5 mỗi 60 giây)",
              `        synchronized boolean allow() {
            long now = clock.getAsLong();
            while (!log.isEmpty() && now - log.peekFirst() >= windowMs)
                log.pollFirst();
            if (log.size() < limit) { log.addLast(now); return true; }
            return false;
        }`,
              [
                ask("6 yêu cầu lúc 0s, 3 yêu cầu lúc 2s", ok("Đã chạy: 5 trong 6 lúc 0s, **0** trong 3 lúc 2s. Phải chờ tới giây 60 mới gửi tiếp được.")),
                ask("Bộ nhớ cho mỗi người dùng", bad("Tới N mốc thời gian.")),
              ],
              "Chặt, nhưng nặng.",
            ),
            way(
              "Token bucket (xô 5, nạp 1 mỗi giây)",
              `        synchronized boolean allow() {
            long now = clock.getAsLong();
            long elapsedMs = now - last;
            tokens = Math.min(capacity, tokens + elapsedMs * refillPerMs);
            last = now;
            if (tokens >= 1) { tokens -= 1; return true; }
            return false;
        }`,
              [
                ask("6 yêu cầu lúc 0s, 3 yêu cầu lúc 2s", ok("Đã chạy: 5 trong 6 lúc 0s (xô đầy 5 token). Sau 2 giây xô có lại 2 token, nên lúc 2s được 2 trong 3. Cho một đợt dồn ngắn, nhưng tốc độ duy trì tối đa 1 yêu cầu mỗi giây.")),
                ask("Bộ nhớ cho mỗi người dùng", ok("Chỉ hai số: `tokens` và `last` (lần nạp cuối).")),
              ],
              "Nhẹ như fixed window, nhưng policy khác sliding log: burst 5, tốc độ duy trì 1 mỗi giây.",
            ),
          ],
          after: [
            "Nhiều server thì mỗi server tự đếm là sai (người dùng được N lần ở mỗi server), nên bộ đếm phải nằm ở một **shared authority**: một nơi duy nhất mà mọi server cùng đọc ghi. Redis là ví dụ phổ biến nhất, nhưng không bắt buộc: có thể là một service đếm riêng, một database row, hay một message queue. Fixed window trên Redis là `INCR` (tăng đếm) rồi `EXPIRE` (đặt thời hạn), gộp trong một Lua script để hai lệnh không bị tách đôi (giải thích đầy đủ ở bài System Design Concepts, phần Rate limiting). Token bucket cũng làm bằng Lua. Chi tiết ở bài redis-patterns.",
            "**TTL cleanup** là xoá state sau thời gian không có request. Với xô 5, nạp 1 mỗi giây, TTL idle phải ít nhất 5 giây để xô rỗng tự đầy trước khi tạo lại. Lookup, xét hết hạn, lấy token và cập nhật `lastSeen` đều nằm trong `users.compute()` cùng khóa user; cleanup dùng `computeIfPresent()` cùng khóa. Không trả bucket ra ngoài rồi mới consume, vì request tạm dừng có thể giữ bucket đã bị xoá. Cả request bị từ chối cũng refresh idle. TTL 60 giây: chạy tuần tự hai user, sau 61 giây một user quay lại và cleanup thì map còn 1. Smoke đồng thời cleanup và 1600 request cùng user, clock cố định: chỉ 5 được nhận. Thêm probe tạm dừng lookup qua mốc hết hạn, chạy cleanup đồng thời rồi tiếp tục: chỉ 5 được nhận từ xô mới. Đây là kiểm tra hữu hạn, không phải chứng minh mọi lịch chạy.",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Nhiều server → bộ đếm phải nằm ở shared authority → Redis là ví dụ, không bắt buộc → `INCR` và `EXPIRE` gộp trong một Lua script để không bị tách đôi.",
              "TTL chỉ xoá khi idle đủ để xô tự đầy; cleanup và consume dùng cùng khóa vòng đời user.",
            ],
          },
          quiz: {
            question: "Xô token bucket chứa tối đa 5, nạp 1 token mỗi giây, đang đầy. Gửi 6 yêu cầu lúc 0s rồi 3 yêu cầu lúc 2s. Được nhận tổng cộng bao nhiêu?",
            options: ["5", "7", "9", "10"],
            answer: 1,
            explain: "Lúc 0s dùng hết 5 token, yêu cầu thứ 6 bị từ chối. Hai giây sau xô có lại 2 token, nên được thêm 2 trong 3. Tổng 7 (đã chạy với đồng hồ giả).",
          },
        },
      ],
    },
  ],
  cards: [
    { q: "Khung 5 bước trả lời bài LLD?", a: "Làm rõ yêu cầu, tìm entity và hành động, quan hệ và interface (chỗ thay đổi), code phần cốt lõi, mở rộng và đánh đổi." },
    { q: "Phần nào nên đặt sau interface?", a: "Chỉ phần dễ thay đổi như cách tính phí hay cách chọn chỗ (Strategy). Trừu tượng hoá có chi phí nên đừng làm cho mọi class." },
    { q: "Chọn chỗ đỗ xe theo quy tắc nào?", a: "Chỗ nhỏ nhất vẫn vừa, để dành chỗ lớn. Khi chỗ vừa đầy, ô tô dùng chỗ lớn." },
    { q: "Vì sao dùng enum cho loại xe thay vì chuỗi?", a: "Compiler bắt lỗi gõ sai; mỗi loại mang cỡ chỗ. Thêm loại có thể sửa enum và giá, nhưng không sửa park()." },
    { q: "Fixed window có nhược điểm gì?", a: "Burst gấp đôi ở ranh giới cửa sổ: 5 yêu cầu lúc 59s và 5 lúc 60s đều được chấp nhận. Nhẹ (hai số) nhưng không chính xác." },
    { q: "Token bucket khác sliding log thế nào?", a: "Sliding log chính xác nhưng nhớ mọi mốc thời gian (O(N)). Token bucket chỉ nhớ hai số, cho burst nhỏ và giữ tốc độ trung bình." },
    { q: "Rate limiter cho nhiều server làm thế nào?", a: "Bộ đếm phải nằm ở một shared authority mà mọi server cùng dùng (Redis là ví dụ phổ biến, không bắt buộc). Trong một JVM, lock toàn transition hoặc CAS toàn state. TTL chỉ xoá khi idle đủ nạp đầy; cleanup cùng khóa với consume." },
  ],
  modelAnswer:
    "Em trả lời bài LLD theo 5 bước: làm rõ yêu cầu, rút entity và hành động, đặt phần dễ đổi sau interface, code luồng chính, rồi nói về mở rộng. Với bãi đỗ xe, em dùng enum cho loại xe, chọn chỗ nhỏ nhất vẫn vừa, và tách cách tính phí thành Strategy để đổi mà không sửa ParkingLot. Với rate limiter, em so sánh fixed window nhẹ nhưng cho burst gấp đôi ở ranh giới, sliding log chính xác nhưng tốn bộ nhớ, và token bucket cân bằng cả hai. Một JVM thì lock toàn transition hoặc CAS toàn state, nhiều server thì bộ đếm phải nằm ở shared authority (Redis là ví dụ), và TTL phải đủ nạp đầy xô, cùng khóa với consume.",
};
