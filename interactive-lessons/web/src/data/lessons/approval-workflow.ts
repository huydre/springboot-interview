import type { Lesson } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// The state machine, sequential / parallel / mixed steps, the optimistic-lock race and the same-transaction outbox row were run
// on JDK 21 with plain JDBC on H2 2.3 (one UPDATE ... WHERE version = ? per action, the same statement JPA @Version issues).
// The race used a CyclicBarrier so both threads read version 0 before either wrote. The AFTER_COMMIT listener, the outbox worker
// and Spring wiring are described, not run; the Kafka outbox itself is run in distributed-tx.ts.
export const approvalWorkflow: Lesson = {
  slug: "approval-workflow",
  crumb: "Workflow phê duyệt",
  videoDir: "/videos/approval-workflow",
  videoVersion: "0",
  scenes: [],
  title: "Workflow phê duyệt: trình ký tuần tự, song song và gửi mail",
  subtitle:
    "Mô hình dữ liệu của hồ sơ, workflow, bước và người duyệt; state machine ở backend; bước tuần tự, song song, N trong M; backend validate lại và chống ký đồng thời; gửi mail bất đồng bộ không mất.",
  openingQuiz: {
    question: "Nút Ký trên giao diện chỉ hiện khi tới lượt người dùng. Backend có cần kiểm tra lại không?",
    options: [
      "Không, giao diện đã kiểm tra rồi",
      "Có, vì mọi request đều có thể được gửi trực tiếp bằng curl hoặc từ trang đã cũ, và hai người có thể bấm cùng lúc",
      "Chỉ cần kiểm tra token đăng nhập",
      "Chỉ kiểm tra khi hồ sơ lớn",
    ],
    answer: 1,
    explain:
      "Giao diện chỉ để tiện cho người dùng. Ai có token đều gọi thẳng API được, trang mở từ sáng có thể đã cũ, và hai người bấm cùng một giây là chuyện thường. Quyền và trạng thái phải được kiểm tra lại ở backend, trong transaction.",
  },
  roadmap: [
    "Chặng 1: mô hình dữ liệu của hồ sơ, workflow, bước và người duyệt; bảng transition của state machine và vì sao đặt ở backend.",
    "Chặng 2: bước tuần tự, song song, N trong M, đi nhanh, trả lại, uỷ quyền; backend validate lại, chống ký đồng thời bằng optimistic locking.",
    "Chặng 3: gửi mail sau mỗi lần ký không chậm và không mất (outbox, AFTER_COMMIT); cách trả lời phỏng vấn và drill.",
  ],
  sections: [
    {
      id: "data-model",
      title: "Phần 1: Mô hình dữ liệu của hồ sơ trình ký",
      intro: [
        "**Mô hình dữ liệu của workflow phê duyệt tách hồ sơ, mẫu quy trình, bước, người duyệt và lịch sử để hỗ trợ cả ký tuần tự lẫn ký song song.**",
        "### Ví dụ: đọc trạng thái hồ sơ và người ký ở bước hiện tại",
        "```sql\nSELECT d.status, d.cur_seq, d.version, a.ord, a.user_id, a.signed\nFROM document d\nJOIN approver a ON a.doc_id = d.id AND a.seq = d.cur_seq\nWHERE d.id = 1\nORDER BY a.ord;",
        "Ký tuần tự nghĩa là ký từ cấp dưới lên cấp cao. Ký song song nghĩa là các người duyệt trong bước có thể ký theo thứ tự bất kỳ.",
        "Trước khi viết xử lý ký, cần chọn các bảng thể hiện được cả hai cách này:",
        "| Khái niệm | Ý nghĩa | Dữ liệu cần giữ |\n|---|---|---|\n| **Document** (hồ sơ) | Hồ sơ cần ký | `status` là trạng thái chung, `cur_seq` là bước hiện tại, `version` chống ghi đè |\n| **Workflow definition** (mẫu quy trình) | Quy định hồ sơ phải qua những bước nào | Ví dụ: hợp đồng dưới 100 triệu đi 3 bước |\n| **Step** (bước duyệt) | Một bước của hồ sơ | `seq` là thứ tự bước, `mode` là `SEQUENTIAL` hoặc `PARALLEL`, `needed` là số chữ ký cần để hoàn thành |\n| **Approver** (người duyệt) | Ai ở bước nào và đã ký chưa | `doc_id`, `seq`, `ord`, `user_id`, `signed` |\n| **History**, hay audit (lịch sử truy vết) | Mỗi lần chuyển trạng thái là một dòng | Ai, hành động, trạng thái cũ, trạng thái mới, thời điểm |",
        "### Quy tắc lưu dữ liệu",
        "- Khi trình ký, sao chép mẫu thành các bước riêng của hồ sơ. Bản **snapshot** (bản chụp tại thời điểm trình ký) giúp việc sửa mẫu về sau không đổi hồ sơ đang chạy.",
        "- `status` chỉ cần vài giá trị: `DRAFT` (soạn), `REVIEWING` (soát xét), `WAITING_APPROVAL` (chờ duyệt), `APPROVED` (đã duyệt), `REJECTED` (bị từ chối).",
        "- Chi tiết ai đã ký, ai chưa ký nằm ở bảng `approver`, không nằm trong `status`.",
        "- `history` chỉ được thêm dòng, không sửa và không xoá.",
        "### Bẫy hay gặp",
        "- **Cố định `approver1`, `approver2`, `approver3` trên `document`.** Cách này không đáp ứng khi hồ sơ có 5 cấp hoặc một cấp có 3 người cùng ký.",
        "- **Đưa từng tổ hợp chữ ký vào `status`.** Số trạng thái sẽ tăng mạnh theo số người; trạng thái chung và chi tiết chữ ký phải tách riêng.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em tách document, workflow definition, step, approver và history để hỗ trợ cả trình ký tuần tự lẫn song song. Document giữ trạng thái chung, bước hiện tại và version; step giữ mode và số chữ ký cần có. Khi trình ký, em chụp mẫu quy trình thành các bước của hồ sơ để sửa mẫu không ảnh hưởng hồ sơ đang chạy. Chi tiết chữ ký nằm ở approver, còn history chỉ thêm để truy vết từng lần chuyển trạng thái.",
      ],
      board: {
        title: "Các bảng của workflow phê duyệt",
        highlight: "workflow",
        chips: ["document", "step", "approver", "history"],
        cards: [
          {
            title: "Một hồ sơ, nhiều bước, mỗi bước nhiều người",
            diagram: {
              kind: "hub",
              inputs: [{ label: "step 1: SEQUENTIAL" }, { label: "step 2: PARALLEL (2/3)" }, { label: "step 3: SEQUENTIAL" }],
              center: "document (status, cur_seq, version)",
              rulesTitle: "Mỗi bước giữ",
              rules: ["`mode`: tuần tự hay song song", "`needed`: cần bao nhiêu chữ ký", "danh sách approver có thứ tự `ord`"],
            },
            code: `doc(id, status, cur_seq, version)
step(doc_id, seq, mode, needed)
approver(doc_id, seq, ord, user_id, signed)
doc_role(doc_id, user_id, role)      -- AUTHOR, REVIEWER
history(id, doc_id, actor, action, from_status, to_status, at)`,
            notes: ["Các bảng này là bản chạy trong bài (H2). Thực tế thêm `created_at`, `comment`, `delegated_from` và khoá ngoại."],
            takeaway: "Trạng thái chung ở document, chi tiết từng người ở approver",
          },
        ],
        conclusion: "**Kết luận:** quy trình là dữ liệu (step, approver), không phải code cứng. Thêm một cấp duyệt là thêm một dòng, không phải sửa chương trình.",
      },
      takeaway: {
        lines: [
          "Tách document, step, approver, history. Mẫu workflow được sao chép thành step của hồ sơ khi trình ký.",
          "Status chung chỉ vài giá trị; 'ai ký rồi' nằm ở bảng approver.",
        ],
      },
      trap: {
        title: "Đọc trạng thái từ đâu",
        text: "Đừng suy ra 'đã duyệt xong chưa' bằng cách đếm lại approver mỗi lần hiển thị. Hồ sơ giữ `status` và `cur_seq` như một nguồn sự thật, được cập nhật cùng transaction với lần ký.",
      },
      quiz: {
        question: "Vì sao sao chép mẫu workflow thành step của từng hồ sơ khi trình ký?",
        options: [
          "Để tốn thêm dung lượng",
          "Để sửa mẫu về sau không làm đổi quy trình của hồ sơ đang chạy",
          "Vì database không cho tham chiếu",
          "Để bỏ được bảng history",
        ],
        answer: 1,
        explain: "Hồ sơ đang chờ ký phải đi theo quy trình lúc nó được trình. Nếu hồ sơ tham chiếu thẳng mẫu thì đổi mẫu là đổi người đang duyệt giữa chừng.",
      },
    },
    {
      id: "state-machine",
      title: "Phần 2: State machine và bảng transition",
      intro: [
        "**State machine (máy trạng thái) dùng một bảng transition (chuyển trạng thái) để quy định ai được làm gì với hồ sơ ở mỗi trạng thái.**",
        "### Ví dụ: tìm luật cho hành động ký",
        "```sql\nSELECT to_status, required_role\nFROM workflow_transition\nWHERE from_status = 'WAITING_APPROVAL'\n  AND action = 'APPROVE';",
        "Trong ví dụ này, `workflow_transition` là bảng luật, `to_status` là trạng thái đích và `required_role` là vai trò cần có. Backend tra cặp `(trạng thái hiện tại, hành động)`, rồi kiểm tra vai trò người gọi; cặp không có trong bảng bị từ chối.",
        "### Các luật chuyển trạng thái",
        "Đã chạy thử: bảng transition trong bài có 6 dòng.",
        "| Trạng thái hiện tại | Hành động | Vai trò | Trạng thái sau hành động |\n|---|---|---|---|\n| `DRAFT` | `SUBMIT` | `AUTHOR` (người soạn) | `REVIEWING` |\n| `REVIEWING` | `REVIEW_PASS` | `REVIEWER` (người soát xét) | `WAITING_APPROVAL` |\n| `REVIEWING` | `REVIEW_RETURN` | `REVIEWER` | `DRAFT` |\n| `WAITING_APPROVAL` | `APPROVE` | `APPROVER` (người duyệt) | Vẫn `WAITING_APPROVAL`; thành `APPROVED` khi bước cuối đủ chữ ký |\n| `WAITING_APPROVAL` | `REJECT` | `APPROVER` | `REJECTED` |\n| `WAITING_APPROVAL` | `RECALL` | `AUTHOR` | `DRAFT` |",
        "### Backend và frontend làm phần nào?",
        "| Nơi xử lý | Trách nhiệm | Giới hạn |\n|---|---|---|\n| Backend | Giữ bảng luật duy nhất, kiểm tra request và trả `allowedActions` cho người đang xem | Phải kiểm tra cả request không đi qua giao diện |\n| Frontend | Hiển thị nút theo `allowedActions` (các hành động được phép) | Ẩn nút không chặn được người gọi thẳng API |",
        "- Một bảng ở backend tạo một chỗ để test và audit (truy vết).",
        "- Web, mobile và hệ thống khác dùng chung luật; frontend biết hành động được phép mà không phải giữ bản sao của luật.",
        "### Bẫy hay gặp",
        "- **Rải `if (status == ...)` khắp nhiều service.** Dễ có chỗ quên kiểm tra hoặc xử lý khác luật chung.",
        "- **Chỉ ẩn nút ở frontend.** Request gửi trực tiếp vẫn phải được backend kiểm tra và từ chối nếu không hợp lệ.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em dùng bảng transition ở backend, ánh xạ trạng thái hiện tại và hành động sang trạng thái mới cùng vai trò cần có. Cặp không có trong bảng bị từ chối; APPROVE chỉ kết thúc hồ sơ khi bước cuối đủ chữ ký. Backend trả allowedActions để frontend hiển thị nút, nhưng vẫn kiểm tra mọi request. Nhờ vậy web, mobile và hệ thống khác dùng chung một bộ luật, dễ test và audit.",
      ],
      board: {
        title: "Bảng transition",
        highlight: "transition",
        chips: ["from", "action", "to", "role"],
        cards: [
          {
            title: "Một request đi qua bảng",
            diagram: {
              kind: "flow",
              steps: ["Request: ai, hồ sơ nào, làm gì", "Đọc status hiện tại", "Tìm (status, action) trong bảng", "Kiểm tra role của người gọi"],
              ok: ["Hợp lệ", "Ghi trạng thái mới và history"],
              bad: ["Không có trong bảng hoặc sai role", "Từ chối, không đổi gì"],
            },
            code: `enum Status { DRAFT, REVIEWING, WAITING_APPROVAL, APPROVED, REJECTED }
enum Action { SUBMIT, REVIEW_PASS, REVIEW_RETURN, APPROVE, REJECT, RECALL }
record Transition(Status from, Action action, Status to, String role) {}

Transition t = TABLE.stream()
    .filter(x -> x.from() == status && x.action() == action).findFirst()
    .orElseThrow(() -> new Denied("ILLEGAL_TRANSITION: " + action + " not allowed from " + status));`,
            takeaway: "Một bảng duy nhất, mọi đường ra khỏi trạng thái đều qua nó",
          },
        ],
        conclusion: "**Kết luận:** thêm trạng thái hay hành động là thêm một dòng vào bảng, và những gì không có trong bảng mặc định là bị cấm.",
      },
      after: [
        "Kết quả chạy thật trên hồ sơ 1 đang ở `DRAFT`: `hoa APPROVE DENIED ILLEGAL_TRANSITION: APPROVE not allowed from DRAFT`, rồi `rev SUBMIT DENIED FORBIDDEN: rev is not AUTHOR of doc 1`, rồi `hoa SUBMIT OK DRAFT --SUBMIT--> REVIEWING`. Sau đó `rev REVIEW_PASS` đưa hồ sơ sang `WAITING_APPROVAL`.",
      ],
      takeaway: {
        lines: ["State machine là bảng (from, action, to, role). Không có trong bảng là bị từ chối.", "Đặt ở backend, frontend chỉ vẽ nút theo `allowedActions` do backend trả."],
      },
      quiz: {
        question: "Vì sao bảng transition nên nằm ở backend dù frontend đã ẩn nút?",
        options: [
          "Vì frontend không biết đọc enum",
          "Vì chỉ backend chặn được request không đi qua giao diện, và nhiều client dùng chung một luật",
          "Vì backend nhanh hơn",
          "Vì frontend không được phép gọi API",
        ],
        answer: 1,
        explain: "Ẩn nút chỉ là tiện lợi. Bảo vệ thật là kiểm tra ở nơi nhận request. Đặt bảng một chỗ ở backend còn giúp test và audit dễ.",
      },
    },
    {
      id: "sequential-parallel",
      title: "Phần 3: Tuần tự, song song và hỗn hợp",
      intro: [
        "**`mode` (cách ký) và `needed` (số chữ ký cần có) của từng bước quyết định ai được ký và khi nào hồ sơ chuyển sang bước tiếp theo.**",
        "### Ví dụ: chọn người được ký trong bước tuần tự",
        "```sql\nSELECT user_id\nFROM approver\nWHERE doc_id = 1 AND seq = 1 AND signed = FALSE\nORDER BY ord\nLIMIT 1;",
        "Chỉ người đầu tiên chưa ký theo `ord` (thứ tự người duyệt trong bước) được ký ở bước tuần tự. Không thể chỉ dựa vào trạng thái `WAITING_APPROVAL` để cho mọi người trong bước ký.",
        "### Cách 1: SEQUENTIAL (tuần tự)",
        "```text\nmode = SEQUENTIAL\nngười duyệt theo ord = nhân viên, trưởng nhóm, trưởng phòng\nneeded = 3",
        "- Các người duyệt ký theo `ord`; chỉ người đầu tiên chưa ký được thực hiện hành động.",
        "- Bước xong khi tất cả đã ký, nên `needed` bằng số người của bước.",
        "### Cách 2: PARALLEL (song song)",
        "```text\nmode = PARALLEL\nngười duyệt = giám đốc 1, giám đốc 2, giám đốc 3\nneeded = 2",
        "- Ai thuộc bước cũng ký được, không cần chờ thứ tự; bước xong khi đủ `needed` chữ ký.",
        "- `needed = 1` nghĩa là ai ký trước cũng được, một người là đủ.",
        "- `needed = 2` trên 3 người là kiểu **N trong M**: cần N chữ ký trong M người được chỉ định.",
        "### Cách 3: hỗn hợp nhiều bước",
        "```text\nBước 1: SEQUENTIAL, nhân viên rồi trưởng nhóm rồi trưởng phòng\nBước 2: PARALLEL, cần 2 trong 3 giám đốc\nBước 3: SEQUENTIAL, tổng giám đốc bắt buộc ký cuối",
        "| Cách ký | Ai được ký? | Khi nào bước xong? |\n|---|---|---|\n| Tuần tự | Người đầu tiên chưa ký theo `ord` | Tất cả người trong bước đã ký |\n| Song song | Bất kỳ người nào thuộc bước hiện tại và chưa ký | Đủ `needed` chữ ký |\n| Hỗn hợp | Theo `mode` của bước hiện tại | Theo `needed` của từng bước |",
        "### Quy tắc chuyển bước",
        "- Khi bước đủ chữ ký, cập nhật `cur_seq` (bước hiện tại) sang bước kế tiếp.",
        "- Hành động `APPROVE` vẫn giữ hồ sơ ở `WAITING_APPROVAL` nếu chưa hoàn thành bước cuối; bước cuối đủ chữ ký mới đổi `status` thành `APPROVED`.",
        "### Các tình huống thường được hỏi thêm",
        "- **Luồng nhanh (bỏ bước):** khi trình ký, chọn mẫu workflow ngắn hơn, chẳng hạn hồ sơ khẩn bỏ bước giám đốc. Các bước là snapshot (bản chụp của mẫu), nên chỉ cần sao chép mẫu khác.",
        "- **Quyền chọn luồng nhanh:** cần quyền riêng và phải ghi lựa chọn này vào history (lịch sử xử lý).",
        "- **Trả về người soạn:** có thể đưa về `DRAFT`, xoá chữ ký và ký lại từ đầu.",
        "- **Trả về bước trước:** có thể đưa về bước k và xoá chữ ký từ bước k trở đi. Cả hai cách trả lại đều chấp nhận được nếu backend áp dụng nhất quán, ghi rõ lý do và luật đã chọn.",
        "- **Uỷ quyền:** nếu A đi vắng và B ký thay, thêm dòng uỷ quyền gồm `from`, `to` và khoảng ngày hiệu lực. Khi kiểm tra quyền, xét cả người được uỷ quyền.",
        "- **Lịch sử khi uỷ quyền:** giữ nguyên lịch sử cũ; lần ký thay ghi cả hai tên, chẳng hạn 'B ký thay A'.",
        "### Bẫy hay gặp",
        "- **Cho ký tiếp sau khi bước đã xong.** Với bước cần 2 trong 3 người, người thứ ba ký sau khi đủ 2 chữ ký phải bị từ chối vì không còn ghế ở bước hiện tại.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em dùng mode và needed trên từng step thay vì tách thành hai hệ thống. Bước tuần tự chỉ cho người đầu tiên chưa ký theo ord thực hiện, còn bước song song cho người thuộc bước ký theo thứ tự bất kỳ đến khi đủ needed. Hỗn hợp là nhiều bước nối nhau; đủ chữ ký thì chuyển bước và chỉ duyệt xong hồ sơ khi bước cuối hoàn tất. Luồng nhanh cần quyền riêng và history, còn trả lại hay uỷ quyền phải có luật nhất quán và giữ dấu vết.",
      ],
      predict: {
        question: "Bước 2 song song 2 trong 3 (d1, d2, d3). d3 ký, rồi d1 ký. Sau đó d2 bấm ký. Chuyện gì xảy ra?",
        options: [
          "d2 ký được, thành 3 chữ ký",
          "Backend từ chối vì bước 2 đã đủ 2 chữ ký và hồ sơ đã sang bước 3, d2 không còn ghế ở bước hiện tại",
          "Hồ sơ quay lại bước 2",
          "Backend lỗi 500",
        ],
        answer: 1,
        explain: "Đã chạy: `d2 APPROVE DENIED NOT_APPROVER: d2 has no seat at step 3`. Bước 2 xong ngay khi d1 ký (2 trên 3), `cur_seq` sang 3, và d2 không có tên ở bước 3.",
      },
      compare: [
        way(
          "Tuần tự (SEQUENTIAL)",
          `// step 1: an, binh, chi  (mode SEQUENTIAL, needed 3)
String turn = firstUnsigned(approvers);       // người đầu tiên chưa ký
if (!turn.equals(actor))
    throw new Denied("NOT_YOUR_TURN: waiting for " + turn);
sign(actor);
if (signedCount >= needed) nextStepOrApproved();`,
          [
            ask("binh bấm ký trước an", bad("Đã chạy: `binh APPROVE DENIED NOT_YOUR_TURN: waiting for an, not binh`.")),
            ask("an ký, rồi binh, rồi chi", ok("Đã chạy: `1/3 signed`, `2/3 signed`, rồi `step done, moving to step 2`.")),
            ask("an bấm ký lần hai", ok("Đã chạy: `ALREADY_SIGNED (no-op): an`, không thêm dòng history.")),
          ],
          "Hợp chuỗi chức vụ: cấp dưới đã xem thì cấp trên mới xem. Backend phải ép thứ tự, không dựa vào việc giao diện chỉ hiện nút đúng người.",
        ),
        way(
          "Song song (PARALLEL, N trong M)",
          `// step 2: d1, d2, d3  (mode PARALLEL, needed 2)
if (!hasSeat(actor)) throw new Denied("NOT_APPROVER");
if (alreadySigned(actor)) return "ALREADY_SIGNED";
sign(actor);                                   // không kiểm tra thứ tự
if (signedCount >= needed) nextStepOrApproved();`,
          [
            ask("d3 ký trước, rồi d1", ok("Đã chạy: `d3 ... 1/2 signed`, `d1 ... step done, moving to step 3`. Không cần đúng thứ tự.")),
            ask("d2 ký sau khi đủ 2 trên 3", bad("Đã chạy: `NOT_APPROVER: d2 has no seat at step 3`. Chữ ký thừa bị chặn tự nhiên.")),
            ask("Hai giám đốc bấm cùng một giây", bad("Không có khoá thì cả hai cùng thấy 'chưa đủ' rồi cùng ghi. Xem Phần 4.")),
          ],
          "Hợp khi nhiều người đồng cấp, ai rảnh ký trước. Chỗ khó nằm ở đồng thời: hai chữ ký đến cùng lúc phải cho đúng một kết quả cuối.",
        ),
      ],
      after: [
        "Đã chạy cả chuỗi hỗn hợp trên hồ sơ 1, kết quả cuối: `final: APPROVED step=3 version=8, history rows=8, outbox rows=6`. Có 8 dòng history cho 8 hành động thực sự (submit, review, 3 chữ ký bước 1, 2 chữ ký bước 2, 1 chữ ký bước cuối). Hai lần bấm thừa (an ký lại, ceo ký lại sau khi xong) không để lại dòng nào.",
      ],
      takeaway: {
        lines: ["Mỗi bước có `mode` và `needed`. Tuần tự ép thứ tự `ord`, song song chỉ đếm chữ ký.", "Bỏ bước, trả lại, uỷ quyền đều là dữ liệu và luật bổ sung, không sửa mô hình."],
      },
      quiz: {
        question: "Muốn 'ai ký trước cũng được, chỉ cần một người' ở một bước có 2 người. Cấu hình nào đúng?",
        options: ["SEQUENTIAL, needed 2", "PARALLEL, needed 1", "PARALLEL, needed 2", "SEQUENTIAL, needed 1"],
        answer: 1,
        explain: "Song song nghĩa là bất kỳ ai trong bước ký được, và `needed = 1` nghĩa là một chữ ký là bước xong.",
      },
    },
    {
      id: "backend-validate",
      title: "Phần 4: Backend validate lại và chống ký đồng thời",
      senior: true,
      intro: [
        "**Backend phải kiểm tra lại quyền và trạng thái trong cùng transaction (giao dịch), đồng thời chặn ghi đè khi nhiều request ký cùng lúc.**",
        "### Ví dụ: chỉ kiểm tra trạng thái và bước vẫn lọt hai chữ ký đồng thời",
        "```sql\nUPDATE document\nSET status = 'WAITING_APPROVAL'\nWHERE id = $1\n  AND status = 'WAITING_APPROVAL'\n  AND cur_seq = $2;",
        "Ví dụ bước cần 3 chữ ký, hiện có 0 chữ ký và hồ sơ có `version = 7`. Hai người a và b cùng đọc dữ liệu trước khi ghi:",
        "| Thời điểm | Request a | Request b | Vấn đề |\n|---|---|---|---|\n| Đọc hồ sơ | Thấy 0 chữ ký, version 7 | Thấy 0 chữ ký, version 7 | Cùng dữ liệu cũ |\n| Kiểm tra | Thêm mình là 1, bước chưa xong | Thêm mình là 1, bước chưa xong | Cả hai đều qua |\n| Ghi với điều kiện status và cur_seq | Điều kiện vẫn đúng | Điều kiện vẫn đúng | Trạng thái và bước không đổi |",
        "Mỗi request có thể chỉ đếm thấy chữ ký của mình. Khi các chữ ký đến sát nhau, hồ sơ có thể đủ 3 chữ ký mà không ai thấy đủ để chuyển bước, hoặc hai bên cùng thấy đủ rồi cùng chuyển bước.",
        "### Bốn lớp kiểm tra trong cùng transaction",
        "| Thứ tự | Kiểm tra | Khi không đạt |\n|---|---|---|\n| 1 | Hồ sơ đang ở `WAITING_APPROVAL` | Từ chối theo bảng transition |\n| 2 | Actor (người gọi) có ghế ở bước hiện tại | `NOT_APPROVER` nếu thuộc bước khác hoặc không thuộc quy trình |\n| 3 | Với bước tuần tự, actor là người đầu tiên chưa ký | `NOT_YOUR_TURN` |\n| 4 | Actor chưa ký | `ALREADY_SIGNED`, không tạo thêm chữ ký |",
        "- Khi tới kiểm tra đã ký, lần ký lại trả `ALREADY_SIGNED` và là **no-op** (không thay đổi dữ liệu). Đây là **idempotent** (gọi lại không tạo thêm tác dụng), giúp bấm đúp hoặc client retry (thử lại) không tạo thêm chữ ký.",
        "- Bốn kiểm tra phải chạy theo thứ tự trên nhưng chưa đủ để chống đồng thời: hai request vẫn có thể cùng đọc, cùng qua kiểm tra rồi cùng ghi.",
        "- Theo thứ tự này, request ký lại có thể bị chặn sớm bởi trạng thái, ghế hoặc lượt đã đổi, thay vì luôn nhận `ALREADY_SIGNED`. Dù trả kết quả nào, không được ghi thêm chữ ký.",
        "### Cách 1: optimistic locking (khoá lạc quan) theo version",
        "```sql\nUPDATE document\nSET version = version + 1\nWHERE id = $1 AND version = $2;",
        "- Đây là **CAS**, compare-and-set (so sánh rồi ghi): chỉ cập nhật khi version còn bằng giá trị đã đọc.",
        "- **Mỗi chữ ký đều phải tăng `version`, kể cả khi bước chưa xong.** Ghi chữ ký, đếm chữ ký và chuyển bước phải cùng transaction với cập nhật này.",
        "- Nếu UPDATE đổi 0 dòng, request khác đã đổi hồ sơ trước: rollback (hoàn tác) toàn bộ transaction và báo conflict (xung đột).",
        "```java\nimport jakarta.persistence.Entity;\nimport jakarta.persistence.Id;\nimport jakarta.persistence.Version;\n\n@Entity\nclass Document {\n    @Id\n    Long id;\n\n    @Version\n    long version;\n}",
        "**JPA** (đặc tả ánh xạ dữ liệu Java vào DB) và **Hibernate** (thư viện triển khai JPA) hỗ trợ cách này qua `@Version` trên entity (đối tượng ánh xạ vào bảng). Hibernate sinh UPDATE có điều kiện version khi cập nhật entity và báo xung đột bằng `OptimisticLockException`.",
        "- Vẫn phải bảo đảm entity hồ sơ được cập nhật cho mỗi chữ ký, không chỉ khi đổi bước.",
        "### Cách 2: khoá bi quan trước khi đếm chữ ký",
        "```sql\nSELECT id, status, cur_seq, version\nFROM document\nWHERE id = $1\nFOR UPDATE;",
        "Khoá dòng hồ sơ trước khi đếm chữ ký và giữ khoá trong transaction xử lý ký. Request khác phải chờ nên không thể cùng xử lý dựa trên số chữ ký cũ.",
        "### Cách 3: UPDATE có điều kiện trên cột đếm",
        "```sql\nUPDATE document\nSET signed_count = signed_count + 1, version = version + 1\nWHERE id = $1\n  AND status = 'WAITING_APPROVAL'\n  AND cur_seq = $2\n  AND signed_count = $3\n  AND version = $4;",
        "Nếu lưu `signed_count` (số chữ ký), có thể so sánh chính giá trị đếm đã đọc trước khi tăng. Ví dụ vẫn giữ điều kiện bước, trạng thái và version để không ghi theo dữ liệu cũ khi bước đã đổi hoặc chữ ký bị xoá để ký lại.",
        "| Cách | Chặn xung đột bằng gì? | Đánh đổi |\n|---|---|---|\n| Optimistic locking | Version đã đọc phải còn đúng | Phù hợp khi xung đột hiếm, như quy trình này; bên thua phải rollback |\n| `SELECT ... FOR UPDATE` | Khoá dòng trước khi đếm | Chắc chắn nhưng giữ khoá lâu hơn |\n| UPDATE có điều kiện trên cột đếm | Kiểm tra số chữ ký cùng bước, trạng thái và version | Phải kiểm tra kết quả UPDATE, không chỉ trạng thái và bước |",
        "### Chống ký trùng và xử lý conflict",
        "```sql\nALTER TABLE signature\nADD CONSTRAINT signature_once\nUNIQUE (doc_id, step_seq, approver_id);",
        "- `signature` là bảng chữ ký trong ví dụ; ràng buộc UNIQUE chỉ cho một chữ ký của mỗi người ở mỗi bước của hồ sơ.",
        "- Nếu hai request của cùng người đều qua kiểm tra chưa ký, chỉ một dòng được ghi; lỗi trùng của request còn lại được xử lý thành `ALREADY_SIGNED`.",
        "- Khi conflict, backend trả `409 Conflict`, hoặc tự retry vài lần. Mỗi lần retry phải đọc lại trạng thái mới; kết quả thường là hồ sơ đã xong hoặc người đó đã ký.",
        "- Giao diện gửi `If-Match` kèm version đã thấy để backend từ chối ngay request từ trang đã cũ.",
        "### Bẫy hay gặp",
        "- **Chỉ tin kiểm tra ở frontend.** Backend vẫn phải kiểm tra lại cả trạng thái, ghế, lượt và việc đã ký trong transaction.",
        "- **Chỉ tăng version khi chuyển bước.** Hai chữ ký trong cùng bước vẫn xung đột dù `status` và `cur_seq` giữ nguyên.",
        "- **Chỉ kiểm tra chưa ký rồi mới insert.** Hai request vẫn có thể cùng qua kiểm tra; cần UNIQUE để chặn bản ghi trùng.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em kiểm tra trạng thái, ghế ở bước hiện tại, lượt và việc đã ký trong cùng transaction ở backend. Em dùng optimistic locking, tăng version cho mỗi chữ ký kể cả khi bước chưa xong; bên thua rollback và nhận 409 hoặc đọc lại để retry. Điều kiện chỉ có status và cur_seq không bảo vệ được số chữ ký khi bước chưa đổi. UNIQUE theo hồ sơ, bước và người duyệt chặn ký trùng; khi tới kiểm tra đã ký thì trả ALREADY_SIGNED, còn request có trạng thái, ghế hoặc lượt đã đổi có thể bị từ chối sớm hơn.",
      ],
      predict: {
        question: "Hai giám đốc x và y cùng ở một bước song song `needed = 1`, bấm ký cùng một giây, và không có khoá nào. Kết quả?",
        options: [
          "Đúng một người ký thành công, người kia bị chặn",
          "Cả hai cùng thành công: hồ sơ được duyệt hai lần, hai dòng history, hai mail",
          "Database tự từ chối",
          "Hồ sơ rơi vào trạng thái lỗi",
        ],
        answer: 1,
        explain: "Đã chạy bản đối chứng bỏ điều kiện version: `final: APPROVED step=1 version=2, history rows=2, outbox rows=2`. Cả hai thread cùng đọc `version 0`, cùng thấy bước chưa xong, cùng ghi. Hai lần duyệt, hai mail.",
      },
      compare: [
        way(
          "Không có khoá",
          `UPDATE doc SET status = ?, cur_seq = ?, version = version + 1
WHERE id = ?;
-- hai thread cùng đọc version 0 rồi cùng ghi`,
          [
            ask("x và y ký cùng lúc (bước song song, needed 1)", bad("Đã chạy: cả hai `OK ... APPROVED`, `history rows=2, outbox rows=2`. Duyệt hai lần, gửi hai mail.")),
            ask("Một người bấm đúp", bad("Hai request cùng qua kiểm tra 'chưa ký' vì kiểm tra xảy ra trước khi bên kia ghi.")),
          ],
          "Mọi kiểm tra ở Phần 4 đều đúng cả, nhưng chạy trên dữ liệu đã cũ. Kiểm tra mà không có khoá chỉ chặn được người bấm tuần tự.",
        ),
        way(
          "Optimistic locking (version)",
          `UPDATE doc SET status = ?, cur_seq = ?, version = version + 1
WHERE id = ? AND version = ?;
-- 0 dòng bị đổi: ném Conflict, rollback cả chữ ký và dòng outbox`,
          [
            ask("x và y ký cùng lúc (bước song song, needed 1)", ok("Đã chạy: thread x `OK ... APPROVED`; thread y `CONFLICT: version 0 already changed by someone else | retry: ILLEGAL_TRANSITION: APPROVE not allowed from APPROVED`. `history rows=1, outbox rows=1`.")),
            ask("Một người bấm đúp (cùng user x, hai request)", ok("Đã chạy: một request `OK`, request kia `CONFLICT` rồi retry thấy `APPROVED`. `history rows=1, outbox rows=1`.")),
            ask("Trang đã cũ (version 0 trong khi hồ sơ đã version 1)", ok("Đã chạy: `STALE: client saw version 0, now 1`, từ chối ngay không cần chạm vào dữ liệu.")),
          ],
          "Đúng một bên thắng. Bên thua bị rollback hoàn toàn, nên không có chữ ký lẻ, không có dòng history hay outbox thừa. Chi phí chỉ là một cột và một điều kiện trong UPDATE.",
        ),
      ],
      after: [
        "**Ba ca nên tự tính tay** (bước cần 3 chữ ký, a, b, c là ba giám đốc, hồ sơ `version = 7`, 0 chữ ký). Đây là ví dụ tính tay, không phải kết quả đã chạy:",
        "- **Hai người cùng lúc.** a và b cùng đọc `version = 7`. a chạy `UPDATE ... WHERE version = 7`: 1 dòng bị đổi, lên `version = 8`, có 1 chữ ký. b chạy cùng câu: 0 dòng, rollback cả chữ ký của b. b đọc lại `version = 8`, thấy 1 chữ ký và b chưa ký, ký tiếp: `version = 9`, 2 chữ ký. c ký sau: `version = 10`, 3 chữ ký, chuyển bước.",
        "- **Lặp lại.** a bấm đúp. Request thứ hai vừa bị `UNIQUE (doc_id, step_seq, approver_id)` chặn, vừa bị kiểm tra `ALREADY_SIGNED` khi đọc lại: trả OK như cũ, không thêm chữ ký.",
        "- **Đến muộn.** b mở trang lúc `version = 7` và để đó. Trong lúc ấy hồ sơ bị trả lại cho người nộp (`version = 9`). b bấm ký với `If-Match: 7` sau đó: bị từ chối `STALE` hoặc `409`, vì chữ ký này dựa trên trạng thái không còn đúng.",
        "Điểm tinh tế: dòng `approver.signed` và dòng `outbox` được ghi trong cùng transaction với `UPDATE doc`. Khi UPDATE có điều kiện thất bại và ta rollback, chữ ký và mail thừa biến mất cùng lúc. Nếu bước ký nằm ngoài transaction thì thua cuộc rồi mà chữ ký vẫn còn.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Kiểm tra (trạng thái, ghế, lượt, đã ký) rồi ghi: giữa hai bước đó có khoảng hở.",
          "Hai request chui qua khoảng hở: version trong UPDATE đóng khoảng hở, một bên thua và rollback. Mỗi chữ ký đều phải tăng version, kể cả khi bước chưa xong.",
          "Ký lần hai là no-op: idempotent, nên retry và bấm đúp an toàn.",
        ],
      },
      trap: {
        title: "Kiểm tra trước rồi ghi sau, không có khoá",
        text: "`if (!approver.signed) { approver.sign(); }` đọc và ghi hai bước không nguyên tử. Đúng khi test một luồng, sai khi hai người bấm cùng lúc. Cần `@Version` hoặc UPDATE có điều kiện, và nhớ bắt `OptimisticLockException` để trả 409 thay vì 500.",
      },
      quiz: {
        question: "Bước cần 3 chữ ký, hiện có 0, `version = 7`. Hai giám đốc cùng đọc `version = 7` rồi cùng ký. Cách nào phát hiện được lần ghi chen ngang, dù hồ sơ vẫn ở cùng bước?",
        options: [
          "UPDATE ... WHERE status = 'WAITING_APPROVAL' AND cur_seq = 2, vì hồ sơ vẫn ở đúng bước",
          "Mỗi chữ ký chạy UPDATE ... WHERE id = ? AND version = 7 và tăng version; bên thứ hai ảnh hưởng 0 dòng, rollback rồi đọc lại",
          "Chỉ cần `UNIQUE (doc_id, step_seq, approver_id)` trên bảng chữ ký",
          "Chỉ cần kiểm tra 'chưa ký' ở frontend trước khi gửi",
        ],
        answer: 1,
        explain: "Trạng thái và bước không đổi khi mới có 1 trên 3 chữ ký, nên điều kiện theo status và cur_seq cho cả hai qua. Version tăng ở mỗi chữ ký thì chỉ một bên thắng (với JPA là `@Version`, bên thua nhận `OptimisticLockException`). UNIQUE chỉ chặn cùng một người ký hai lần, không chặn hai người khác nhau ghi chen nhau lên bộ đếm.",
      },
    },
    {
      id: "async-mail",
      title: "Phần 5: Gửi mail và thông báo bất đồng bộ",
      senior: true,
      intro: [
        "**Gửi mail bất đồng bộ là đưa việc báo cho người duyệt kế tiếp và người soạn ra khỏi request ký; muốn không mất việc gửi khi có lỗi, cần lưu việc đó bền vững.**",
        "### Ví dụ: try/catch vẫn khiến request chờ SMTP",
        "```java\ntry {\n    mailSender.send(message);\n} catch (org.springframework.mail.MailException e) {\n    log.warn(\"mail failed\", e);\n}",
        "Đoạn này nằm ngay trong service ký, với `mailSender`, `message` và `log` đã có sẵn. **SMTP** (giao thức gửi mail) có thể mất vài giây hoặc treo; request vẫn phải chờ lệnh gửi kết thúc.",
        "- `try/catch` chỉ bắt lỗi, không tạo công việc chạy nền.",
        "- Nếu bắt rồi bỏ qua lỗi, không còn nơi nào nhớ phải gửi lại mail.",
        "### Vì sao đổi vị trí gửi mail vẫn chưa đủ?",
        "| Thời điểm gửi | Nếu có lỗi | Hệ quả |\n|---|---|---|\n| Trước commit (chốt giao dịch) | Transaction rollback (hoàn tác) | Người nhận thấy mail về chữ ký không tồn tại |\n| Sau commit | Tiến trình chết trước khi gửi | Chữ ký đã có nhưng mail không bao giờ đi |",
        "Đây là **dual write** (ghi hai nơi tách rời): lưu chữ ký ở DB và gửi mail không có chung một lần commit. Vấn đề này đã được mô tả trong bài Giao dịch phân tán.",
        "### Cách 1: AFTER_COMMIT kết hợp @Async",
        "```java\nimport org.springframework.context.annotation.Configuration;\nimport org.springframework.mail.SimpleMailMessage;\nimport org.springframework.mail.javamail.JavaMailSender;\nimport org.springframework.scheduling.annotation.Async;\nimport org.springframework.scheduling.annotation.EnableAsync;\nimport org.springframework.stereotype.Component;\nimport org.springframework.transaction.event.TransactionPhase;\nimport org.springframework.transaction.event.TransactionalEventListener;\n\n@Configuration\n@EnableAsync\nclass MailAsyncConfig {}\n\nrecord DocumentSigned(long docId, String recipient) {}\n\n@Component\nclass SignedMailListener {\n    private final JavaMailSender mailSender;\n\n    SignedMailListener(JavaMailSender mailSender) {\n        this.mailSender = mailSender;\n    }\n\n    @Async\n    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)\n    public void onSigned(DocumentSigned event) {\n        var message = new SimpleMailMessage();\n        message.setTo(event.recipient());\n        message.setSubject(\"Thông báo hồ sơ\");\n        message.setText(\"Hồ sơ \" + event.docId() + \" vừa có chữ ký.\");\n        mailSender.send(message);\n    }\n}",
        "- Service ký publish (phát) event (sự kiện) `DocumentSigned` trong transaction, bằng `ApplicationEventPublisher.publishEvent(...)`.",
        "- Listener (hàm nhận sự kiện) chỉ chạy sau khi commit thành công; `@Async` chuyển xử lý sang chạy nền để không chặn request.",
        "- Cách này ít code và tránh gửi trước commit, nhưng event chỉ nằm trong bộ nhớ. Nếu tiến trình chết giữa commit và lúc listener xử lý, mail vẫn mất.",
        "### Cách 2: outbox cùng transaction với chữ ký",
        "```sql\nBEGIN;\nINSERT INTO signature (doc_id, step_seq, approver_id)\nVALUES (1, 1, 'an');\nINSERT INTO outbox (event_type, doc_id, recipient)\nVALUES ('DocumentSigned', 1, 'next@example.com');\nCOMMIT;",
        "Ví dụ dùng `signature` cho bảng chữ ký và `outbox` cho bảng lưu việc phải gửi. **Outbox** là dòng sự kiện lưu bền vững trong cùng transaction với dữ liệu nghiệp vụ; mỗi dòng giữ loại sự kiện, hồ sơ và người nhận.",
        "- Worker (tiến trình xử lý nền) định kỳ đọc dòng chưa gửi, gửi mail rồi đánh dấu đã gửi.",
        "- Nếu SMTP lỗi, worker retry (thử lại), thay vì quên việc gửi.",
        "- Chữ ký commit thì dòng outbox cũng commit; chữ ký rollback thì dòng outbox cũng mất. Vì vậy việc gửi không mất khi tiến trình chết.",
        "| Cách | Request phải chờ SMTP? | Có thể gửi trước commit? | Tiến trình chết sau commit |\n|---|---|---|---|\n| `try/catch` trong service ký | Có | Có | Không lưu bền việc phải gửi |\n| `AFTER_COMMIT` và `@Async` | Không | Không | Có thể mất event trong bộ nhớ |\n| Outbox cùng transaction, worker gửi sau | Không | Không | Dòng chưa gửi còn trong DB để xử lý lại |",
        "### Giới hạn và bằng chứng đã chạy",
        "- Outbox có cách giao **at-least-once** (ít nhất một lần): worker gửi xong rồi chết trước khi đánh dấu thì có thể gửi lại cùng mail.",
        "- Thông báo trùng có thể chấp nhận được. Nếu cần khử trùng, gắn ID sự kiện để người nhận hoặc hệ thống kế tiếp nhận biết.",
        "Đã chạy thử: bài Giao dịch phân tán (`distributed-tx`) dùng outbox thật với Kafka và `kill -9` ở từng điểm.",
        "Bài này không lặp lại thử nghiệm Kafka; phần mới là chứng minh dòng outbox cùng số phận với chữ ký. Ví dụ listener và worker ở đây mô tả cách làm, không phải kết quả chạy thử Spring.",
        "### Bẫy hay gặp",
        "- **Coi try/catch là bất đồng bộ.** Request vẫn chờ SMTP, còn lỗi bị nuốt thì mail có thể mất.",
        "- **Coi AFTER_COMMIT là bảo đảm không mất mail.** Nó chặn gửi trước commit, nhưng không lưu bền event khi tiến trình chết.",
        "- **Coi outbox là chỉ gửi đúng một lần.** Cần chấp nhận mail trùng hoặc khử trùng bằng ID sự kiện.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em không gửi mail ngay trong service ký vì request sẽ chờ SMTP, còn try/catch không biến việc gửi thành bất đồng bộ. AFTER_COMMIT kết hợp Async chỉ gửi sau commit và không chặn request, nhưng event trong bộ nhớ vẫn có thể mất khi tiến trình chết. Nếu cần không mất việc gửi, em ghi outbox cùng transaction với chữ ký rồi để worker gửi, đánh dấu và retry. Outbox là at-least-once nên có thể trùng mail; khi cần em dùng ID sự kiện để khử trùng.",
      ],
      compare: [
        way(
          "try/catch trong service ký",
          `@Transactional
public void approve(long docId, String actor) {
    // ... kiểm tra, ghi chữ ký, UPDATE doc ...
    try {
        mailSender.send(nextApprover, "Hồ sơ chờ bạn ký");   // chờ SMTP ngay trong request
    } catch (Exception e) {
        log.warn("mail failed", e);                           // nuốt lỗi
    }
}`,
          [
            ask("SMTP chậm 5 giây", bad("Request ký chờ đủ 5 giây, và transaction (cùng khoá hồ sơ) bị giữ mở suốt thời gian đó.")),
            ask("SMTP lỗi", bad("Lỗi bị nuốt, không có chỗ nào nhớ 'còn mail chưa gửi', người duyệt kế tiếp không biết.")),
            ask("Commit sau đó thất bại (conflict)", bad("Mail đã đi nhưng chữ ký bị rollback: thông báo về một chữ ký không tồn tại.")),
          ],
          "Đây không phải bất đồng bộ. try/catch chỉ quyết định lỗi có nổ ra ngoài hay không.",
        ),
        way(
          "Outbox + worker",
          `@Transactional
public void approve(long docId, String actor) {
    // ... kiểm tra, ghi chữ ký, UPDATE doc WHERE version = ? ...
    jdbc.update("INSERT INTO outbox(doc_id, type) VALUES (?, ?)", docId, "SIGNED");  // cùng transaction
}

@Scheduled(fixedDelay = 2000)
public void relay() {
    for (OutboxRow r : repo.findUnsent(50)) {       // đọc dòng chưa gửi
        mailSender.send(r.to(), r.body());          // lỗi thì lần sau thử lại
        repo.markSent(r.id());
    }
}`,
          [
            ask("SMTP chậm hoặc lỗi", ok("Request ký không bị ảnh hưởng. Dòng chưa gửi còn đó, worker thử lại lần sau.")),
            ask("Tiến trình chết ngay sau commit", ok("Dòng outbox đã commit cùng chữ ký, khởi động lại worker sẽ gửi tiếp. Không mất mail.")),
            ask("Hai request ký đồng thời, một bên thua", ok("Đã chạy: bản thua rollback cả dòng outbox, kết quả `outbox rows=1` cho đúng một chữ ký thắng.")),
            ask("Worker gửi xong rồi chết trước markSent", bad("Mail gửi lại lần hai (at-least-once). Chấp nhận được với thông báo, hoặc khử trùng bằng id.")),
          ],
          "Chậm một chút (độ trễ bằng chu kỳ worker) đổi lấy việc không mất và không chặn request. Muốn nhanh hơn thì thêm AFTER_COMMIT để đẩy sớm, outbox vẫn là chỗ bảo đảm.",
        ),
      ],
      after: [
        "Đã chạy trên H2: hồ sơ 1 đi hết quy trình tạo ra `outbox rows=6`, đúng 6 lần ký thành công: ba dòng `SIGNED` (an, binh, d3), hai dòng `STEP_DONE` (chi, d1) và một dòng `DOC_APPROVED` (ceo). Hai lần bấm thừa không tạo dòng nào. Worker gửi mail và `@TransactionalEventListener` không được chạy trong bài này, chỉ mô tả.",
        "Gợi ý chọn: hệ thống nhỏ, mất mail thỉnh thoảng chấp nhận được thì AFTER_COMMIT + `@Async` là đủ. Hồ sơ pháp lý, mail không được mất thì outbox. Hai cách có thể đi cùng nhau.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "try/catch không phải bất đồng bộ: request vẫn chờ SMTP, lỗi bị nuốt.",
          "Ghi 'việc phải gửi' vào outbox trong cùng transaction: chữ ký còn thì việc gửi còn, chữ ký mất thì việc gửi mất.",
          "Worker gửi sau, retry khi lỗi, chấp nhận gửi trùng và khử trùng bằng id.",
        ],
      },
      quiz: {
        question: "Vì sao ghi dòng outbox trong cùng transaction với chữ ký lại tránh được mail về một chữ ký không tồn tại?",
        options: [
          "Vì outbox gửi mail nhanh hơn",
          "Vì chữ ký rollback thì dòng outbox rollback cùng, worker không thấy dòng nào để gửi",
          "Vì SMTP hỗ trợ transaction",
          "Vì outbox khoá bảng hồ sơ",
        ],
        answer: 1,
        explain: "Cả hai ghi cùng một transaction nên cùng commit hoặc cùng rollback. Worker chỉ đọc dòng đã commit, nên không bao giờ thấy mail của chữ ký đã bị huỷ.",
      },
    },
    {
      id: "interview-drill",
      title: "Phần 6: Cách trả lời phỏng vấn và drill",
      intro: [
        "**Khung trả lời phỏng vấn gồm 5 bước giúp giải thích thiết kế workflow phê duyệt đủ ý mà không lan man.**",
        "### Đi từng bước, rồi dừng để người phỏng vấn hỏi sâu",
        "| Bước | Nội dung cần nói |\n|---|---|\n| 1. Mô hình | `document` (hồ sơ), `step` (bước) có `mode` và `needed`, `approver` (người duyệt), `history` (lịch sử); trạng thái chung chỉ vài giá trị |\n| 2. State machine (máy trạng thái) | Backend giữ bảng `(from, action, to, role)`: trạng thái cũ, hành động, trạng thái mới, vai trò cần có |\n| 3. Tuần tự và song song | Là hai giá trị `mode` của step; hỗn hợp là nhiều step nối nhau |\n| 4. Backend validate (kiểm tra) lại | Trạng thái, ghế, lượt, idempotent (gọi lại không tạo thêm tác dụng), chống đồng thời bằng `version` |\n| 5. Mail | Outbox cùng transaction (giao dịch) hoặc AFTER_COMMIT; try/catch không phải bất đồng bộ |",
        "### Cách luyện với bảng và drill bên dưới",
        "- Khi được hỏi một tình huống, chọn câu trả lời tương ứng trong bảng bên dưới.",
        "- Sau đó làm **drill** (bài luyện tình huống): mỗi dòng đưa ra một tình huống, bạn chọn cơ chế đúng để xử lý.",
        "### Bẫy hay gặp",
        "- **Nói liền mọi chi tiết của câu hỏi dài.** Đi theo khung 5 bước và dừng sau mỗi bước để người phỏng vấn chọn chỗ đào sâu.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em tách document, step có mode và needed, approver và history; trạng thái chung chỉ giữ vài giá trị. Backend dùng bảng transition gồm from, action, to và role. Tuần tự và song song là mode của từng step, còn hỗn hợp là nhiều step nối nhau. Khi ký, backend kiểm tra lại trạng thái, ghế, lượt, tính idempotent và dùng version chống xử lý đồng thời. Mail dùng outbox cùng transaction hoặc AFTER_COMMIT theo yêu cầu độ bền, không coi try/catch là chạy nền.",
      ],
      cheat: [
        { name: "Hai loại trình ký", one: "Không phải hai hệ thống, mà là hai giá trị `mode` của step", say: "Em mô hình hoá mỗi bước có mode tuần tự hoặc song song và needed là số chữ ký cần có. Hỗn hợp chỉ là nhiều bước nối nhau." },
        { name: "Frontend kiểm tra", one: "Chỉ để tiện cho người dùng", say: "Frontend ẩn nút theo allowedActions, nhưng backend luôn kiểm tra lại trạng thái, quyền và lượt trong transaction vì có thể gọi API trực tiếp." },
        { name: "Ký đồng thời", one: "Version trong UPDATE, một bên thắng", say: "Em dùng optimistic locking: UPDATE kèm điều kiện version, bên thua rollback và nhận 409. Ký lần hai là no-op nên retry an toàn." },
        { name: "Gửi mail", one: "Outbox cùng transaction, worker gửi sau", say: "Em ghi dòng outbox cùng transaction với chữ ký, worker gửi và retry. Không dùng try/catch vì đó không phải bất đồng bộ." },
        { name: "Audit", one: "History chỉ thêm, không sửa", say: "Mỗi chuyển trạng thái ghi một dòng history gồm ai, làm gì, từ đâu tới đâu, nên truy vết được đầy đủ." },
      ],
      drill: {
        choices: ["Bảng transition", "Kiểm tra ghế và lượt", "Optimistic locking", "Idempotent no-op", "Outbox"],
        items: [
          { q: "Ai đó gọi APPROVE trên hồ sơ đang ở DRAFT", a: "Bảng transition", why: "Cặp (DRAFT, APPROVE) không có trong bảng nên bị từ chối ILLEGAL_TRANSITION." },
          { q: "binh bấm ký khi an chưa ký ở bước tuần tự", a: "Kiểm tra ghế và lượt", why: "Backend so người đầu tiên chưa ký với actor và trả NOT_YOUR_TURN." },
          { q: "Hai giám đốc ký cùng một giây ở bước song song", a: "Optimistic locking", why: "UPDATE kèm version cho đúng một bên thắng, bên thua rollback." },
          { q: "Người dùng bấm đúp nút Ký", a: "Idempotent no-op", why: "Đã ký rồi thì lần hai là no-op ALREADY_SIGNED, không thêm chữ ký." },
          { q: "Phải báo mail cho người kế tiếp mà không được mất, và không làm chậm", a: "Outbox", why: "Ghi dòng outbox cùng transaction với chữ ký, worker gửi sau và retry." },
        ],
        summary: "Luật ở bảng transition, lượt ở kiểm tra ghế, đồng thời ở version, bấm đúp ở idempotent, mail ở outbox.",
      },
      takeaway: {
        lines: [
          "Trả lời theo 5 bước: mô hình, state machine, mode, validate ở backend, mail.",
          "Nói rõ phần đã kiểm chứng và phần chỉ là thiết kế.",
        ],
      },
      quiz: {
        question: "Người phỏng vấn hỏi 'frontend đã kiểm tra rồi, backend có cần không?'. Câu trả lời tốt nhất?",
        options: [
          "Không cần, trùng việc",
          "Cần, vì backend là nơi duy nhất ép được luật: kiểm tra trạng thái, quyền, lượt và chống đồng thời bằng version trong transaction",
          "Cần nếu hồ sơ lớn",
          "Chỉ cần kiểm tra token",
        ],
        answer: 1,
        explain: "Frontend không phải ranh giới tin cậy. Mọi luật phải kiểm tra lại ở backend, và với đồng thời thì cần cả khoá (version) chứ không chỉ kiểm tra.",
      },
    },
  ],
  modelAnswer:
    "Em tách thành document, step, approver và history. Mỗi step có mode tuần tự hoặc song song và needed là số chữ ký cần có, nên hai loại trình ký và cả hỗn hợp chỉ là dữ liệu. Trạng thái chung của hồ sơ chỉ vài giá trị như DRAFT, WAITING_APPROVAL, APPROVED, và chuyển trạng thái đi qua một bảng transition ở backend. Frontend chỉ ẩn hiện nút theo allowedActions, còn backend luôn validate lại trong transaction: trạng thái, người ký có ghế ở bước hiện tại không, có đúng lượt không, đã ký chưa. Để hai người ký cùng lúc không tạo kết quả sai, em dùng optimistic locking với cột version, bên thua rollback và trả 409, còn ký lần hai là no-op nên bấm đúp an toàn. Về mail, em không gửi trong try/catch vì đó không phải bất đồng bộ. Em ghi dòng outbox trong cùng transaction với chữ ký, rồi một worker gửi và retry, nên không mất mail và cũng không có mail của chữ ký đã bị rollback.",
  cards: [
    { q: "Mô hình dữ liệu của trình ký gồm gì?", a: "Document (status, cur_seq, version), step (seq, mode, needed), approver (ai ở bước nào, đã ký chưa), history (audit chỉ thêm)." },
    { q: "Vì sao sao chép mẫu workflow thành step của hồ sơ?", a: "Để đổi mẫu về sau không làm đổi quy trình của hồ sơ đang chạy." },
    { q: "Bảng transition là gì?", a: "Bảng (from, action, to, role). Cặp không có trong bảng thì bị từ chối." },
    { q: "Vì sao state machine đặt ở backend?", a: "Chỉ backend chặn được request không đi qua giao diện, và nhiều client dùng chung một luật." },
    { q: "SEQUENTIAL và PARALLEL khác gì?", a: "Tuần tự ép thứ tự (người đầu tiên chưa ký mới được ký). Song song ai ký cũng được, bước xong khi đủ needed chữ ký." },
    { q: "N trong M cấu hình thế nào?", a: "Bước PARALLEL có M approver và needed = N." },
    { q: "Backend phải kiểm tra những gì khi ký?", a: "Trạng thái hồ sơ, actor có ghế ở bước hiện tại, đúng lượt (tuần tự), chưa ký, rồi ghi với điều kiện version." },
    { q: "Optimistic locking chống ký đồng thời thế nào?", a: "UPDATE ... WHERE version = ?, và mỗi chữ ký đều tăng version kể cả khi bước chưa xong. 0 dòng bị đổi nghĩa là bên kia thắng; bên thua rollback, đọc lại, trả 409 hoặc retry." },
    { q: "Vì sao ký lần hai nên là no-op?", a: "Idempotent: bấm đúp hay client retry không tạo thêm chữ ký hay thêm mail." },
    { q: "try/catch quanh gửi mail có phải bất đồng bộ không?", a: "Không. Request vẫn chờ SMTP, lỗi bị nuốt, và mail có thể đi trước một commit rồi bị rollback." },
    { q: "Outbox giải quyết gì cho mail?", a: "Ghi việc phải gửi cùng transaction với chữ ký, worker gửi sau và retry. Không mất mail, không có mail của chữ ký đã rollback. Gửi at-least-once." },
    { q: "AFTER_COMMIT khác outbox thế nào?", a: "AFTER_COMMIT chạy listener sau commit, ít code nhưng event nằm trong bộ nhớ nên chết giữa chừng là mất. Outbox lưu bền trong DB." },
  ],
};
