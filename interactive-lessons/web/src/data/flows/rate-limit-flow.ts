import type { Flow } from "../../components/flow-sim";

/**
 * Rate limiting walked message by message. Facts match the redis-patterns lesson:
 * fixed window `INCR rl:u1` + `EXPIRE rl:u1 60`, limit 5 per 60 s; sliding window on ZSET `sw:u1`,
 * limit 3 per 10 s, member = time plus request id, requests at 1000 and 1002 already counted.
 */
export const RATE_LIMIT_FLOW: Flow = {
  nodes: [
    { id: "client", label: "Người dùng u1", sub: "app di động", icon: "client", x: 130, y: 250 },
    { id: "api1", label: "order-api #1", sub: "Spring Boot", icon: "spring", x: 480, y: 95 },
    { id: "api2", label: "order-api #2", sub: "Spring Boot", icon: "spring", x: 480, y: 400 },
    { id: "redis", label: "Redis", sub: "bộ đếm chung", icon: "redis", x: 840, y: 250 },
  ],
  scenarios: [
    {
      id: "allow",
      name: "Yêu cầu được qua",
      intro: "Fixed window: tối đa 5 yêu cầu mỗi 60 giây cho mỗi người dùng. Đây là yêu cầu đầu tiên của u1 trong cửa sổ, key `rl:u1` chưa có.",
      nodes: ["client", "api1", "redis"],
      steps: [
        { from: "client", to: "api1", label: "GET /orders", note: "Filter rate limit chạy trước controller, lấy id người dùng từ token đăng nhập." },
        { from: "api1", to: "redis", label: "INCR rl:u1", note: "Mọi instance đếm chung một key trong Redis. Đếm trong RAM của từng instance thì 2 instance cho qua gấp đôi giới hạn." },
        {
          from: "redis", to: "api1", label: "1",
          guess: { question: "Key `rl:u1` chưa tồn tại. `INCR` trả gì?", options: ["Lỗi vì key không có", "`1`: Redis coi key thiếu là 0 rồi cộng 1", "`nil`"], answer: 1 },
          note: "`INCR` tự tạo key với giá trị 0 rồi cộng. Bản thân `INCR` đã nguyên tử: hai instance gọi cùng lúc sẽ nhận 1 và 2, không bao giờ cùng nhận 1.",
        },
        { from: "api1", to: "redis", label: "EXPIRE rl:u1 60", note: "Chỉ đặt thời hạn khi kết quả là 1, tức lần đầu của cửa sổ. Chết giữa `INCR` và `EXPIRE` thì key không bao giờ hết hạn, nên bản chắc chắn gộp hai lệnh vào một script Lua." },
        { from: "api1", to: "client", label: "200 OK", tone: "ok", note: "1 nhỏ hơn hoặc bằng 5, cho qua. Mỗi người dùng chỉ tốn một key." },
      ],
      end: "Fixed window rất rẻ: một key, một lệnh `INCR` mỗi yêu cầu. Đổi lại có burst ở ranh giới hai cửa sổ.",
      endTone: "good",
    },
    {
      id: "reject",
      name: "Vượt giới hạn: 429",
      intro: "Trong cùng cửa sổ 60 giây, u1 đã gửi 5 yêu cầu. Yêu cầu thứ 6 tới.",
      nodes: ["client", "api1", "redis"],
      steps: [
        { from: "client", to: "api1", label: "GET /orders", note: "Yêu cầu thứ 6 trong cửa sổ." },
        { from: "api1", to: "redis", label: "INCR rl:u1", note: "Vẫn `INCR` trước, rồi mới so với giới hạn." },
        { from: "redis", to: "api1", label: "6", tone: "warn", note: "6 lớn hơn 5: vượt giới hạn. Bộ đếm vẫn tăng, không sao, vì key sẽ hết hạn cùng cửa sổ." },
        { from: "api1", to: "redis", label: "TTL rl:u1", note: "Hỏi cửa sổ còn bao lâu để báo cho client biết khi nào thử lại." },
        { from: "redis", to: "api1", label: "42", note: "Còn 42 giây nữa key hết hạn và bộ đếm về 0." },
        {
          from: "api1", to: "client", label: "429 Retry-After: 42", tone: "bad",
          guess: { question: "Trả mã HTTP nào khi người dùng gửi quá nhiều?", options: ["`403 Forbidden`", "`429 Too Many Requests`", "`503 Service Unavailable`", "`400 Bad Request`"], answer: 1 },
          note: "`429` nói rõ lỗi do client gửi quá nhanh. Header `Retry-After` cho client biết chờ bao nhiêu giây, client tử tế sẽ không thử lại dồn dập.",
        },
      ],
      end: "Yêu cầu bị chặn trước khi chạm controller hay DB. Đó là mục đích của rate limit: bảo vệ phần đắt tiền phía sau.",
      endTone: "good",
    },
    {
      id: "race",
      name: "Đếm rồi thêm, hai instance",
      intro: "Sliding window: tối đa 3 yêu cầu mỗi 10 giây, lưu trong ZSET `sw:u1`. Đã có 2 mốc (1000, 1002). Lúc 1004, u1 bấm hai lần, hai yêu cầu rơi vào hai instance. Code dùng các lệnh rời: `ZREMRANGEBYSCORE`, `ZCARD`, rồi `ZADD`.",
      nodes: ["client", "api1", "api2", "redis"],
      steps: [
        { from: "client", to: "api1", label: "POST /orders (r3)", note: "Load balancer gửi yêu cầu thứ nhất sang instance 1." },
        { from: "client", to: "api2", label: "POST /orders (r4)", note: "Yêu cầu thứ hai sang instance 2, gần như cùng lúc." },
        { from: "api1", to: "redis", label: "ZCARD sw:u1 → 2", note: "Sau khi xoá mốc quá cửa sổ, instance 1 đếm được 2. Còn 1 chỗ." },
        {
          from: "api2", to: "redis", label: "ZCARD sw:u1 → 2", tone: "warn",
          guess: { question: "Instance 1 chưa kịp `ZADD`. Instance 2 đếm được bao nhiêu?", options: ["3", "2", "Bị chặn tới khi instance 1 xong"], answer: 1 },
          note: "Mỗi lệnh Redis nguyên tử, nhưng chuỗi nhiều lệnh thì không. Lệnh của instance 2 chen vào giữa `ZCARD` và `ZADD` của instance 1.",
        },
        { from: "api1", to: "redis", label: "ZADD sw:u1 1004 1004-r3", note: "2 nhỏ hơn 3 nên instance 1 thêm mốc. Member là thời điểm cộng id yêu cầu để không trùng." },
        { from: "api2", to: "redis", label: "ZADD sw:u1 1004 1004-r4", tone: "bad", note: "Instance 2 cũng thấy 2 nên cũng thêm. ZSET giờ có 4 mốc trong 10 giây." },
        { from: "api1", to: "client", label: "200 OK", note: "Yêu cầu thứ 3 hợp lệ." },
        { from: "api2", to: "client", label: "200 OK", tone: "bad", note: "Yêu cầu thứ 4 lẽ ra phải nhận 429." },
      ],
      end: "Check-then-act: hai instance cùng thấy còn chỗ rồi cùng thêm. Tải càng cao thì vượt càng nhiều. Bấm **Gộp vào Lua** để xem cách chữa.",
      endTone: "bad",
    },
    {
      id: "lua",
      name: "Gộp vào Lua",
      intro: "Cùng hai yêu cầu lúc 1004. Lần này cả ba bước xoá, đếm, thêm nằm trong một script Lua gọi bằng `EVAL`.",
      nodes: ["client", "api1", "api2", "redis"],
      steps: [
        { from: "client", to: "api1", label: "POST /orders (r3)", note: "Như trước." },
        { from: "client", to: "api2", label: "POST /orders (r4)", note: "Như trước, gần như cùng lúc." },
        { from: "api1", to: "redis", label: "EVAL sliding.lua sw:u1 1004 r3", note: "Script xoá mốc cũ, đếm, nếu dưới 3 thì `ZADD`. Redis chạy trọn script như một lệnh." },
        { from: "redis", to: "api1", label: "1 (cho qua)", tone: "ok", note: "Đếm được 2, đã thêm `1004-r3`. ZSET có 3 mốc." },
        {
          from: "api2", to: "redis", label: "EVAL sliding.lua sw:u1 1004 r4",
          guess: { question: "Script của instance 2 chạy lúc nào?", options: ["Song song với script của instance 1", "Sau khi script của instance 1 chạy xong", "Không bao giờ, vì key đang bị khoá"], answer: 1 },
          note: "Redis chạy lệnh và script lần lượt từng cái. Không lệnh nào chen được vào giữa lúc đếm và lúc thêm.",
        },
        { from: "redis", to: "api2", label: "0 (đầy)", tone: "warn", note: "Đếm được 3, không thêm. Mốc cũ nhất là 1000; lệnh xoá chỉ bỏ mốc nhỏ hơn `now - 10`, nên chỗ trống tiếp theo mở ra lúc 1011." },
        { from: "api1", to: "client", label: "200 OK", tone: "ok", note: "Yêu cầu thứ 3 qua." },
        { from: "api2", to: "client", label: "429 Retry-After: 7", tone: "ok", note: "Từ 1004 tới 1011 là 7 giây. Đúng giới hạn 3 yêu cầu trong 10 giây dù có nhiều instance." },
      ],
      end: "Nhiều bước đọc rồi ghi trên Redis thì gộp vào một script Lua, hoặc chỉ dùng một lệnh nguyên tử như `INCR`. Token bucket cũng viết bằng Lua theo cùng cách.",
      endTone: "good",
    },
  ],
};
