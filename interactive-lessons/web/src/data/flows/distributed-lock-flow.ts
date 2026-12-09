import type { Flow } from "../../components/flow-sim";

/**
 * Distributed lock walked message by message. Facts match the redis-patterns lesson:
 * key lock:order1, tokenA / tokenB, PX 30000, Lua compare-and-delete returns 1 or 0,
 * fencing with INCR fence:order1 and `UPDATE ... WHERE fence < n` (numbers 12 and 13 are illustrative).
 */
export const DISTRIBUTED_LOCK_FLOW: Flow = {
  nodes: [
    { id: "a", label: "Tiến trình A", sub: "order-service #1", icon: "spring", x: 160, y: 95 },
    { id: "b", label: "Tiến trình B", sub: "order-service #2", icon: "spring", x: 160, y: 400 },
    { id: "c", label: "Tiến trình C", sub: "order-service #3", icon: "spring", x: 500, y: 400 },
    { id: "redis", label: "Redis", sub: "lock:order1", icon: "redis", x: 840, y: 95 },
    { id: "pg", label: "PostgreSQL", sub: "bảng orders", icon: "postgres", x: 840, y: 400 },
  ],
  scenarios: [
    {
      id: "normal",
      name: "Lấy và mở khoá",
      intro: "A và B cùng muốn xử lý đơn 1. Mỗi tiến trình sinh một token ngẫu nhiên của riêng mình (`tokenA`, `tokenB`) trước khi lấy khoá.",
      nodes: ["a", "b", "redis", "pg"],
      steps: [
        { from: "a", to: "redis", label: "SET lock:order1 tokenA NX PX 30000", note: "Một lệnh làm cả hai việc: chỉ đặt khi key chưa có (`NX`) và tự hết hạn sau 30 giây (`PX`). Tách thành `SETNX` rồi `EXPIRE` thì chết giữa hai lệnh là khoá treo mãi." },
        { from: "redis", to: "a", label: "OK", tone: "ok", note: "A giữ khoá. Giá trị của key là `tokenA`, nhờ đó Redis biết ai là chủ." },
        {
          from: "b", to: "redis", label: "SET lock:order1 tokenB NX PX 30000",
          guess: { question: "A đang giữ khoá. Lệnh `SET ... NX` của B nhận gì?", options: ["`OK`, ghi đè khoá của A", "`nil`: không lấy được", "B bị chặn tới khi A mở khoá"], answer: 1 },
          note: "Key đã tồn tại nên `NX` không đặt, Redis trả `nil` ngay, không chờ. B tự quyết định thử lại sau hay báo bận.",
        },
        { from: "redis", to: "b", label: "(nil)", tone: "warn", note: "B không vào đoạn găng. Muốn chờ thì B phải tự lặp lại, Redis không xếp hàng giùm." },
        { from: "a", to: "pg", label: "UPDATE orders ... WHERE id = 1", note: "A làm việc trong đoạn găng, xong trước khi 30 giây hết." },
        {
          from: "a", to: "redis", label: "EVAL unlock.lua lock:order1 tokenA",
          guess: { question: "A mở khoá thế nào cho an toàn?", options: ["`DEL lock:order1`", "`GET` rồi `DEL` bằng hai lệnh", "Script Lua: so token rồi `DEL` trong một bước"], answer: 2 },
          note: "Script so `GET lock:order1 == tokenA` rồi mới `DEL`. Redis chạy script như một lệnh nguyên tử, không lệnh nào chen vào giữa lúc so và lúc xoá.",
        },
        { from: "redis", to: "a", label: "1", tone: "ok", note: "Token khớp, khoá được xoá. Lần thử kế tiếp của B sẽ nhận `OK`." },
      ],
      end: "Khoá cần **thời hạn** để không treo khi tiến trình chết, và cần **token** để chỉ chủ khoá mới mở được. Bấm **GC treo quá TTL** để xem thời hạn gây chuyện gì.",
    },
    {
      id: "gc",
      name: "GC treo quá TTL",
      intro: "A lấy khoá với thời hạn 30 giây, rồi bị một cú treo dài (GC hoặc mạng) 35 giây. A không hề biết mình đã mất khoá.",
      nodes: ["a", "b", "redis", "pg"],
      steps: [
        { from: "a", to: "redis", label: "SET lock:order1 tokenA NX PX 30000", note: "Lấy khoá đúng cách." },
        { from: "redis", to: "a", label: "OK", tone: "ok", note: "A giữ khoá trong 30 giây." },
        { from: "a", to: "a", label: "treo 35 giây (GC)", tone: "warn", note: "Cả JVM dừng lại. Không dòng code nào của A chạy, kể cả code kiểm tra khoá còn hay không." },
        { from: "redis", to: "redis", label: "lock:order1 hết hạn", tone: "warn", note: "Hết 30 giây, Redis tự xoá key. Đây chính là thời hạn bảo vệ ta khỏi khoá treo, giờ nó quay lại cắn ta." },
        { from: "b", to: "redis", label: "SET lock:order1 tokenB NX PX 30000", note: "Key không còn, B lấy khoá hợp lệ." },
        { from: "b", to: "pg", label: "UPDATE orders SET status='B-wrote'", note: "B ghi đơn 1 như người giữ khoá duy nhất." },
        {
          from: "a", to: "pg", label: "UPDATE orders SET status='A-wrote'", tone: "bad",
          guess: { question: "A tỉnh dậy và ghi tiếp. Mở khoá bằng Lua so token có chặn được lệnh ghi này không?", options: ["Có, Lua so token chặn mọi lệnh ghi của A", "Không: Lua chỉ chặn A xoá khoá của B, không chặn A ghi DB", "Có, Redis tự huỷ lệnh của A"], answer: 1 },
          note: "A tiếp tục từ dòng code đang dở, không hỏi lại Redis. DB không biết gì về khoá nên nhận lệnh ghi.",
        },
        { from: "pg", to: "a", label: "UPDATE 1", tone: "bad", note: "Ghi đè kết quả của B. Hai người cùng nghĩ mình giữ khoá và cùng ghi." },
      ],
      end: "Giữ lease không đồng nghĩa còn quyền ghi. Token chỉ bảo vệ lúc mở khoá; muốn chặn lệnh ghi cũ thì kho dữ liệu phải tự kiểm tra. Bấm **Fencing token** để xem cách chữa.",
      endTone: "bad",
    },
    {
      id: "del",
      name: "Mở khoá bằng DEL thẳng",
      intro: "Cùng cú treo của A, nhưng code mở khoá viết `DEL lock:order1` thay vì Lua so token. Có thêm tiến trình C đang chờ khoá.",
      nodes: ["a", "b", "c", "redis"],
      steps: [
        { from: "a", to: "redis", label: "SET lock:order1 tokenA NX PX 30000", note: "A lấy khoá." },
        { from: "a", to: "a", label: "treo 35 giây (GC)", tone: "warn", note: "Khoá hết hạn trong lúc A đứng im." },
        { from: "b", to: "redis", label: "SET lock:order1 tokenB NX PX 30000", note: "B lấy khoá. Giá trị của key giờ là `tokenB`." },
        {
          from: "a", to: "redis", label: "DEL lock:order1", tone: "bad",
          guess: { question: "A làm xong, gọi `DEL lock:order1`. Redis trả gì?", options: ["`0`, vì khoá của A đã hết hạn", "`1`: xoá luôn khoá của B", "Lỗi, vì A không phải chủ khoá"], answer: 1 },
          note: "`DEL` không biết ai là chủ, nó xoá bất kỳ giá trị nào nằm ở key. Khoá của B mất trong khi B còn đang làm việc.",
        },
        {
          from: "c", to: "redis", label: "SET lock:order1 tokenC NX PX 30000",
          guess: { question: "C thử lấy khoá ngay sau đó. Kết quả?", options: ["`nil`, vì B còn đang làm", "`OK`: key trống nên C lấy được"], answer: 1 },
          note: "Redis chỉ nhìn key. Key trống thì `NX` thành công.",
        },
        { from: "redis", to: "c", label: "OK", tone: "bad", note: "B và C cùng ở trong đoạn găng." },
      ],
      end: "Sửa: mở khoá bằng Lua so token. Cùng tình huống này, `EVAL` với `tokenA` ra `0` và không xoá gì; chỉ B mở bằng `tokenB` mới ra `1`.",
      endTone: "bad",
    },
    {
      id: "fence",
      name: "Fencing token",
      intro: "Mỗi lần lấy khoá, tiến trình xin thêm một số tăng dần bằng `INCR fence:order1` và gửi số đó kèm lệnh ghi. Hàng `orders` có cột `fence`. Số 12 và 13 là số đặt cho dễ đọc.",
      nodes: ["a", "b", "redis", "pg"],
      steps: [
        { from: "a", to: "redis", label: "SET lock:order1 tokenA NX PX 30000", note: "A lấy khoá." },
        { from: "a", to: "redis", label: "INCR fence:order1 → 12", note: "A nhận số 12. Số này đi kèm mọi lệnh ghi của A." },
        { from: "a", to: "a", label: "treo 35 giây (GC)", tone: "warn", note: "Khoá hết hạn trong lúc A đứng im, như tình huống trước." },
        { from: "b", to: "redis", label: "SET NX PX, INCR → 13", note: "B lấy khoá, rồi nhận số 13." },
        { from: "b", to: "pg", label: "UPDATE ... fence=13 WHERE fence<13", tone: "ok", note: "Câu ghi có điều kiện: chỉ ghi khi số trong hàng nhỏ hơn số mình mang. Hàng giờ có `fence = 13`." },
        { from: "a", to: "pg", label: "UPDATE ... fence=12 WHERE fence<12", note: "A tỉnh dậy, ghi với số cũ của mình." },
        {
          from: "pg", to: "a", label: "UPDATE 0", tone: "ok",
          guess: { question: "Hàng đang có `fence = 13`. Câu ghi của A với số 12 ra sao?", options: ["`UPDATE 1`, ghi đè B", "`UPDATE 0`: điều kiện `fence < 12` sai, không ghi", "Bị khoá chờ B"], answer: 1 },
          note: "Kho dữ liệu từ chối số nhỏ hơn số đã thấy. Dữ liệu của B được giữ nguyên.",
        },
        { from: "a", to: "redis", label: "EVAL unlock.lua lock:order1 tokenA", note: "A vẫn mở khoá bằng Lua cho đúng quy trình." },
        { from: "redis", to: "a", label: "0", tone: "ok", note: "Token không khớp (key đang là `tokenB`), không xoá gì. Khoá của B an toàn." },
      ],
      end: "Hai lớp: Lua so token để không xoá nhầm khoá, fencing token để kho dữ liệu chặn lệnh ghi của người giữ khoá cũ. Lưu ý `SET NX` và `INCR` ở đây là hai lệnh riêng, ví dụ chỉ minh hoạ nguyên lý chặn ở phía kho dữ liệu.",
    },
  ],
};
