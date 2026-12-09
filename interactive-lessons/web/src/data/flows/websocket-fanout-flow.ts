import type { Flow } from "../../components/flow-sim";

/**
 * One chat message across WebSocket servers, following the sd-practice chat part: save to DB first, then ack
 * "đã gửi"; Redis keeps userId -> server holding the connection with a TTL renewed by heartbeat; forward through
 * pub/sub to that server; offline recipient gets a push and pulls messages after its last seq. Part 5 is described,
 * not run: ids, seq numbers and key names are illustrative.
 */
export const WEBSOCKET_FANOUT_FLOW: Flow = {
  nodes: [
    { id: "a", label: "An", sub: "người gửi", icon: "client", x: 130, y: 250 },
    { id: "s1", label: "chat-server-1", sub: "Spring Boot", icon: "spring", x: 380, y: 95 },
    { id: "s2", label: "chat-server-2", sub: "Spring Boot", icon: "spring", x: 620, y: 95 },
    { id: "b", label: "Bình", sub: "người nhận", icon: "client", x: 870, y: 250 },
    { id: "redis", label: "Redis", sub: "userId → server, pub/sub", icon: "redis", x: 380, y: 400 },
    { id: "db", label: "DB tin nhắn", sub: "message (conversation_id, seq)", icon: "db", x: 620, y: 400 },
    { id: "push", label: "Dịch vụ push", sub: "push notification", icon: "external", x: 130, y: 250 },
  ],
  scenarios: [
    {
      id: "same",
      name: "Cùng một server",
      intro: "An và Bình cùng giữ WebSocket tới `chat-server-1`. An gửi \"tối nay họp lúc 8h\" cho Bình.",
      nodes: ["a", "s1", "b", "redis", "db"],
      pos: { b: [870, 95] },
      steps: [
        { from: "a", to: "s1", label: "SEND {to: Bình, clientMsgId}", note: "Tin đi qua WebSocket đang mở. `clientMsgId` là UUID client tự sinh để gửi lại không bị nhân đôi." },
        {
          from: "s1", to: "db", label: "INSERT message seq=42",
          guess: { question: "Server nên làm gì đầu tiên?", options: ["Đẩy ngay cho Bình cho nhanh", "Ghi tin vào DB", "Báo \"đã gửi\" cho An"], answer: 1 },
          note: "Lưu trước. Server cấp `seq` tăng dần cho cuộc trò chuyện, khoá chính `(conversation_id, seq)`.",
        },
        { from: "s1", to: "a", label: "ACK đã gửi, seq=42", tone: "ok", note: "Chỉ báo \"đã gửi\" sau khi DB ghi xong. Server chết lúc này thì tin vẫn còn để đẩy lại." },
        { from: "s1", to: "redis", label: "GET conn:binh", note: "Tra server đang giữ kết nối của Bình." },
        { from: "redis", to: "s1", label: "chat-server-1", tone: "ok", note: "Chính là server này. Session của Bình nằm trong map session của tiến trình." },
        { from: "s1", to: "b", label: "PUSH tin seq=42", tone: "ok", note: "Đẩy thẳng xuống WebSocket của Bình, không cần đi qua đâu khác." },
      ],
      end: "Cùng server thì dễ: tra session trong bộ nhớ là đẩy được. Nhưng có hàng chục chat server sau load balancer, An và Bình thường nằm ở hai server khác nhau. Bấm **Khác server, không chuyển tiếp**.",
    },
    {
      id: "no-broker",
      name: "Khác server, không chuyển tiếp",
      intro: "An nối tới `chat-server-1`, Bình nối tới `chat-server-2`. Code chỉ tìm người nhận trong map session của chính server đó.",
      nodes: ["a", "s1", "s2", "b", "db"],
      steps: [
        { from: "a", to: "s1", label: "SEND {to: Bình, clientMsgId}", note: "Load balancer đưa An vào server 1." },
        { from: "s1", to: "db", label: "INSERT message seq=42", tone: "ok", note: "Tin đã lưu, `seq = 42`." },
        { from: "s1", to: "a", label: "ACK đã gửi, seq=42", tone: "ok", note: "An thấy tin đã gửi." },
        {
          from: "s1", to: "s1", label: "sessions.get(binh) = null", tone: "bad",
          guess: { question: "Server 1 không thấy Bình trong map session của nó. Code coi Bình là gì?", options: ["Đang ở server khác, chuyển tiếp", "Offline, không đẩy", "Báo lỗi cho An"], answer: 1 },
          note: "Map session chỉ chứa kết nối của tiến trình này. Server 1 không có cách nào biết Bình đang mở WebSocket tới server 2.",
        },
        { from: "s2", to: "s2", label: "không có tin nào tới", tone: "bad", note: "Server 2 không nhận được gì, nên Bình đang mở app vẫn không thấy tin." },
        { from: "b", to: "s2", label: "mở lại app: kéo bù seq > 41", tone: "warn", note: "Tin không mất vì đã nằm trong DB, nhưng Bình chỉ thấy khi app kéo bù, có thể là vài phút sau." },
      ],
      end: "Tin không mất khỏi DB, nhưng mất phần realtime: người đang online không nhận được. Lỗi chỉ lộ ra khi chạy từ hai instance trở lên. Bấm **Chuyển qua Redis pub/sub**.",
      endTone: "bad",
    },
    {
      id: "pubsub",
      name: "Chuyển qua Redis pub/sub",
      intro: "Mỗi chat server subscribe một kênh mang tên nó. Khi Bình kết nối, server 2 ghi `conn:binh = chat-server-2` với TTL và gia hạn bằng heartbeat.",
      nodes: ["a", "s1", "s2", "b", "redis", "db"],
      steps: [
        { from: "a", to: "s1", label: "SEND {to: Bình, clientMsgId}", note: "Như trước." },
        { from: "s1", to: "db", label: "INSERT message seq=42", tone: "ok", note: "Lưu trước, như mọi lần." },
        { from: "s1", to: "a", label: "ACK đã gửi, seq=42", tone: "ok", note: "An thấy tin đã gửi." },
        {
          from: "s1", to: "redis", label: "GET conn:binh → chat-server-2",
          guess: { question: "Server 1 biết Bình ở server 2 nhờ đâu?", options: ["Hỏi lần lượt mọi server", "Bản ghi `userId → server` trong Redis", "Load balancer báo"], answer: 1 },
          note: "Mỗi server khi nhận kết nối thì ghi bản ghi này. TTL giúp bản ghi tự hết khi server chết mà không kịp xoá.",
        },
        { from: "s1", to: "redis", label: "PUBLISH chat-server-2 {seq 42}", note: "Gửi đúng vào kênh của server đang giữ Bình, không phát cho mọi server." },
        {
          from: "redis", to: "s2", label: "message {seq 42}",
          guess: { question: "Server 2 đang restart, không subscribe kênh lúc này. Redis pub/sub làm gì với tin?", options: ["Giữ lại, giao khi server 2 subscribe", "Bỏ luôn: pub/sub không lưu tin", "Chuyển sang server khác"], answer: 1 },
          note: "Pub/sub của Redis giao tới ai đang subscribe ngay lúc đó rồi thôi. Vì vậy DB mới là nơi giữ tin; cần giao chắc thì dùng Redis Streams hoặc Kafka.",
        },
        { from: "s2", to: "b", label: "PUSH tin seq=42", tone: "ok", note: "Bình thấy tin gần như ngay. Client thấy `seq` nhảy cóc (41 rồi 43) thì tự kéo bù phần thiếu." },
      ],
      end: "Lưu DB, tra server đang giữ người nhận, chuyển qua pub/sub để server đó đẩy xuống. Pub/sub có thể rơi tin, nên kéo bù theo `seq` là lưới an toàn.",
      endTone: "good",
    },
    {
      id: "offline",
      name: "Người nhận offline",
      intro: "Bình tắt app 10 phút. `chat-server-1` vừa nhận tin của An và đã ghi xong `seq = 42`. Lần cuối Bình có tin `seq = 41`.",
      nodes: ["s1", "s2", "b", "redis", "db", "push"],
      steps: [
        { from: "s1", to: "db", label: "INSERT message seq=42", tone: "ok", note: "Tin đã lưu và đã báo \"đã gửi\" cho An." },
        {
          from: "s1", to: "redis", label: "GET conn:binh → (nil)", tone: "warn",
          guess: { question: "Vì sao bản ghi của Bình không còn?", options: ["Server 2 xoá khi Bình tắt app", "Hết TTL vì không còn heartbeat", "Cả hai đều có thể"], answer: 2 },
          note: "Đóng kết nối đàng hoàng thì server xoá ngay. Mất mạng hay app bị kill thì không ai xoá, bản ghi tự hết khi heartbeat ngừng gia hạn TTL.",
        },
        { from: "s1", to: "push", label: "gửi push \"An: tối nay họp...\"", note: "Không ai giữ kết nối của Bình, nên báo qua push notification. Push chỉ để gọi Bình mở app, không phải đường giao tin chính." },
        { from: "push", to: "b", label: "thông báo trên điện thoại", note: "Bình bấm vào thông báo, app mở lên." },
        { from: "b", to: "s2", label: "WebSocket connect", note: "Load balancer đưa Bình vào server 2. Server 2 ghi `conn:binh = chat-server-2` kèm TTL." },
        {
          from: "b", to: "s2", label: "SYNC afterSeq=41",
          guess: { question: "Client lấy các tin đã lỡ bằng cách nào?", options: ["Chờ server đẩy lại từng tin", "Kéo các tin có `seq` lớn hơn `seq` cuối nó đang có", "Tải lại toàn bộ lịch sử"], answer: 1 },
          note: "Client nhớ `seq` cuối cùng nó có. Không cần server nhớ ai đã nhận tới đâu.",
        },
        { from: "s2", to: "db", label: "SELECT ... seq > 41", note: "Khoá chính `(conversation_id, seq)` nên đây là một lần quét khoảng liên tiếp." },
        { from: "s2", to: "b", label: "tin seq=42", tone: "ok", note: "Bình thấy tin của An, đúng thứ tự." },
      ],
      end: "Người nhận offline thì tin vẫn nằm trong DB, push để gọi họ mở app, mở app thì kéo bù theo `seq`.",
      endTone: "good",
    },
  ],
};
