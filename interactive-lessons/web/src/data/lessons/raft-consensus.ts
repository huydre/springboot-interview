import type { Lesson } from "../types";

// Conceptual lesson on Raft. The quoted output comes from a small seeded Java 21 teaching simulation
// (synchronous calls, tick clock), not from a real Raft library; the page says so where it quotes it.
export const raftConsensus: Lesson = {
  slug: "raft-consensus",
  crumb: "Raft & đồng thuận",
  videoDir: "/videos/raft-consensus",
  videoVersion: "0",
  scenes: [],
  title: "Raft và đồng thuận: bầu leader, nhân bản log, quorum",
  subtitle:
    "Vì sao nhiều node cần đồng thuận, Raft bầu leader bằng term và timeout ngẫu nhiên, log được commit khi đa số đã ghi, quorum chịu được bao nhiêu node lỗi, và Raft khác ISR của Kafka ở đâu.",
  openingQuiz: {
    question: "Cluster 3 node chạy Raft. Mạng bị chia thành nhóm 1 node và nhóm 2 node. Nhóm nào còn ghi được dữ liệu mới?",
    options: ["Cả hai nhóm", "Chỉ nhóm 2 node, vì còn đa số (2/3)", "Chỉ nhóm có leader cũ", "Không nhóm nào"],
    answer: 1,
    explain:
      "Raft chỉ commit khi đa số node đã ghi. Nhóm 2 node có đa số nên bầu được leader và commit được. Node lẻ loi dù từng là leader cũng không gom đủ đa số, nên không commit được gì. Nhờ vậy không bao giờ có hai bên cùng ghi.",
  },
  roadmap: [
    "Chặng 1: vì sao cần đồng thuận (leader chết, split brain); Raft bầu leader bằng term, timeout ngẫu nhiên và đa số phiếu.",
    "Chặng 2: nhân bản log bằng AppendEntries, commit khi đa số đã ghi, vì sao leader mới luôn có đủ log đã commit.",
    "Chặng 3: quorum 3 node chịu 1 lỗi, 5 node chịu 2; phân vùng thiểu số; (senior) so với ISR của Kafka, KRaft, etcd và Consul.",
  ],
  sections: [
    {
      id: "why-consensus",
      title: "Phần 1: Vì sao cần đồng thuận",
      intro: [
        "**Đồng thuận (consensus) giúp nhiều node (máy trong cụm) thống nhất ai là leader và thứ tự các lần ghi, kể cả khi có node chết hoặc mạng chập chờn.**",
        "### Ví dụ: hai bên cùng bán một sản phẩm",
        "```text\nMạng bị chia thành hai nhóm không liên lạc được.\nMỗi nhóm tự chọn một leader và nhận ghi.\nCả hai leader cùng trừ tồn kho của một sản phẩm.\nKết quả: bán quá số lượng, dữ liệu hai bên lệch nhau.",
        "**Split brain** (hai bên tự nhận quyền điều khiển) là tình huống mỗi phía của mạng bị chia đều có leader nhận ghi. Khi mạng nối lại, hệ thống không biết nên giữ bản dữ liệu nào.",
        "### Vì sao nhiều bản sao vẫn chưa đủ?",
        "**Replica** (bản sao) giúp hệ thống còn sống khi một máy chết. Nhưng có nhiều bản sao thì vẫn phải thống nhất ai được nhận ghi và khi nào một lần ghi được coi là chắc chắn.",
        "Cách đơn giản là để **leader** (node chính) nhận ghi, các node còn lại chép theo. Khi leader chết hoặc mất liên lạc, có ba câu hỏi:",
        "- **Ai lên thay?** Nếu mỗi node tự quyết, hai node có thể cùng tự nhận là leader.",
        "- **Leader chết thật hay chỉ mất mạng?** Với follower (node theo leader), cả hai đều có biểu hiện là không nhận được tin.",
        "- **Dữ liệu nào là đúng?** Leader cũ có thể đã nhận lần ghi mà follower chưa kịp chép.",
        "### Đa số ngăn hai quyết định trái nhau",
        "- Mọi quyết định cần **đa số đồng ý**, thay vì để từng node tự quyết.",
        "- Hai nhóm rời nhau không thể cùng là đa số, nên không thể cùng đưa ra hai quyết định trái nhau.",
        "### Raft chia bài toán thành ba phần",
        "**Raft** là thuật toán đồng thuận ra đời năm 2014, được thiết kế để dễ hiểu hơn Paxos.",
        "- **Bầu leader**: chọn node nhận ghi.",
        "- **Nhân bản log** (danh sách lệnh theo thứ tự): chép các lần ghi sang node khác.",
        "- **An toàn**: không mất dữ liệu đã commit (được xác nhận chắc chắn).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Đồng thuận giúp nhiều node thống nhất leader và thứ tự các lần ghi dù có máy chết hoặc mạng chia. Chỉ có bản sao chưa đủ, vì mỗi phía có thể tự chọn leader rồi ghi dữ liệu khác nhau, gây split brain. Raft dùng đa số để tránh các quyết định trái nhau. Thuật toán chia bài toán thành bầu leader, nhân bản log và bảo vệ dữ liệu đã commit.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Leader chết hoặc mất mạng → node khác tự nhận leader → nếu không cần đa số thì có hai leader (split brain) → dữ liệu lệch.",
          "Bắt mọi quyết định cần đa số → hai nhóm rời nhau không thể cùng đa số → tối đa một leader ghi được.",
        ],
      },
      trap: {
        title: "Timeout không phân biệt được chết hay chậm",
        text: "Follower không bao giờ biết chắc leader đã chết, nó chỉ biết đã lâu không nghe tin. Vì vậy thiết kế phải an toàn cả khi leader cũ vẫn sống và tiếp tục nhận ghi. Raft xử lý bằng term và đa số, không dựa vào việc đoán đúng leader đã chết.",
      },
      quiz: {
        question: "Split brain là gì?",
        options: [
          "Một node bị hết bộ nhớ",
          "Mạng bị chia và mỗi bên đều có một leader nhận ghi, dữ liệu hai bên lệch nhau",
          "Leader ghi chậm hơn follower",
          "Hai client cùng đọc một bản ghi",
        ],
        answer: 1,
        explain: "Split brain là có hai leader cùng nhận ghi ở hai phía của một phân vùng mạng. Đồng thuận theo đa số ngăn chuyện này vì chỉ một phía có đa số.",
      },
    },
    {
      id: "raft-election",
      title: "Phần 2: Raft bầu leader",
      intro: [
        "**Bầu leader trong Raft là chọn node nhận ghi bằng phiếu đa số, để cụm tiếp tục hoạt động khi không còn nghe tin từ leader.**",
        "### Ví dụ: follower không còn nghe leader",
        "```text\nFollower hết thời gian chờ heartbeat.\nNó tăng term, chuyển thành candidate và tự bầu cho mình.\nNó gửi RequestVote tới các node khác.\nĐủ phiếu đa số: trở thành leader và gửi heartbeat ngay.\nChưa ai đủ đa số: chờ hết timeout rồi bầu lại ở term mới.",
        "### Ba vai của node",
        "| Vai | Nghĩa và nhiệm vụ | Khi nào xuất hiện? |\n|---|---|---|\n| Follower | Node theo leader, bị động nghe leader và trả lời yêu cầu bầu cử | Mọi node đều khởi động ở vai này |\n| Candidate | Node ứng cử để trở thành leader | Follower lâu không nghe leader |\n| Leader | Node chính nhận mọi lần ghi từ client, gửi heartbeat (tin báo còn sống) đều đặn | Candidate nhận đủ phiếu đa số |",
        "### Term phân biệt các nhiệm kỳ",
        "- **Term** (số nhiệm kỳ) chỉ tăng, không giảm.",
        "- Mỗi term có tối đa một leader.",
        "- Mọi tin nhắn mang term của người gửi.",
        "- Node thấy term cao hơn thì cập nhật term và trở về follower. Leader cũ quay lại cũng phải theo quy tắc này.",
        "### Quy tắc bầu cử",
        "- **Election timeout** (thời gian chờ bầu cử) hết mà không nhận heartbeat: follower tăng term, tự bầu cho mình và gửi `RequestVote` để xin phiếu.",
        "- Mỗi node chỉ bỏ **một phiếu trong mỗi term** cho bên xin trước đủ điều kiện.",
        "- Chỉ bầu cho candidate có log **ít nhất mới bằng** log của mình. Quy tắc này bảo vệ dữ liệu đã commit (Phần 3).",
        "- Candidate cần phiếu của **đa số**, tính cả phiếu tự bầu, rồi gửi heartbeat ngay khi thành leader.",
        "- Nếu chia phiếu khiến không ai đủ đa số, các node chờ hết timeout rồi bầu lại với term mới.",
        "### Vì sao timeout phải ngẫu nhiên?",
        "Mỗi node chọn timeout ngẫu nhiên trong một khoảng. Bài báo Raft gợi ý từ **150 đến 300 ms**.",
        "Thường một node hết giờ trước và xin đủ phiếu trước khi các node khác kịp ứng cử. Nhờ vậy, chia phiếu ít xảy ra hơn.",
        "### Giới hạn của mô phỏng trong bài",
        "- Mô phỏng dạy học viết bằng **Java 21**, không phải triển khai Raft thật.",
        "- Gọi hàm đồng bộ thay cho mạng; đồng hồ đếm bằng tick (nhịp mô phỏng).",
        "- Random dùng **seed 42** (giá trị khởi tạo) để mỗi lần chạy cho cùng diễn biến.",
        "- Timeout của mô phỏng từ **10 đến 19 tick**, không phải khoảng mili giây trong bài báo.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Raft có ba vai: follower, candidate và leader. Follower hết thời gian chờ heartbeat thì tăng term, tự bầu cho mình và xin phiếu các node khác. Mỗi node chỉ bỏ một phiếu mỗi term, cho candidate có log ít nhất mới bằng mình; đủ đa số thì candidate thành leader. Timeout ngẫu nhiên giúp giảm chia phiếu. Node thấy term cao hơn phải trở về follower, kể cả khi nó đang là leader.",
      ],
      board: {
        title: "Bầu leader trong mô phỏng",
        highlight: "leader",
        chips: ["Follower", "Candidate", "Leader", "Term", "Đa số"],
        cards: [
          {
            title: "Bầu lần đầu",
            diagram: {
              kind: "flow",
              steps: ["Mọi node là follower", "n0 hết timeout trước (t=10)", "Term 1, xin phiếu", "Đủ đa số"],
              ok: ["Thành leader", "Gửi heartbeat, các node reset timeout"],
              bad: ["Chia phiếu", "Hết timeout, bầu lại với term mới"],
            },
            code: `== 1. Normal election (5 nodes, seed 42)
n0 timeout=10  n1 timeout=13  n2 timeout=18  n3 timeout=14  n4 timeout=10
t=10  n0 timeout -> CANDIDATE term 1, votes 5/5 from [n0, n1, n2, n3, n4]
t=10  n0 becomes LEADER of term 1`,
            notes: ["n0 và n4 cùng có timeout 10, nhưng n0 xin phiếu trước nên n4 đã bầu cho n0 và được reset timeout. Trong mạng thật hai node có thể cùng ứng cử, khi đó chia phiếu và bầu lại."],
            takeaway: "Timeout ngẫu nhiên làm một node thường thắng ngay",
          },
          {
            title: "Leader chết, term tăng",
            diagram: {
              kind: "flow",
              steps: ["n0 (leader term 1) chết", "Hết heartbeat", "n1 hết timeout", "Term 2, 4/5 phiếu"],
              ok: ["n1 leader term 2", "Đủ 3/5, không cần n0"],
              bad: ["n0 quay lại", "Thấy term 2, lùi về follower"],
            },
            code: `== 3. Leader n0 crashes
t=31  n1 timeout -> CANDIDATE term 2, votes 4/5 from [n1, n2, n3, n4]
t=31  n1 becomes LEADER of term 2`,
            takeaway: "Term mới làm leader cũ tự lùi về follower",
          },
        ],
        conclusion: "**Kết luận:** term là đồng hồ logic của cluster. Một term tối đa một leader, vì mỗi node chỉ bầu một phiếu mỗi term và cần đa số.",
      },
      after: [
        "Ở phần 4 của mô phỏng có một ca chia phiếu thật: n0 vừa khởi động lại ứng cử term 2 nhưng chỉ được 1/5 phiếu, vì các node khác đã bầu trong term 2 rồi. Cùng tick đó n4 ứng cử term 3 và thắng 3/5.",
      ],
      takeaway: {
        lines: [
          "Ba vai: follower, candidate, leader. Term chỉ tăng, mỗi term tối đa một leader.",
          "Hết timeout thì ứng cử, cần đa số phiếu. Timeout ngẫu nhiên để ít khi chia phiếu.",
        ],
      },
      quiz: {
        question: "Vì sao Raft cho mỗi node election timeout ngẫu nhiên?",
        options: [
          "Để tiết kiệm CPU",
          "Để thường chỉ một node hết giờ trước và thắng, tránh nhiều node cùng ứng cử rồi chia phiếu mãi",
          "Để leader gửi heartbeat nhanh hơn",
          "Để chọn node có cấu hình mạnh nhất",
        ],
        answer: 1,
        explain: "Nếu mọi node cùng timeout, chúng cùng ứng cử và chia phiếu, rồi lại cùng bầu lại. Ngẫu nhiên hoá làm một node đi trước, xin đủ phiếu trước khi node khác ứng cử.",
      },
    },
    {
      id: "log-replication",
      title: "Phần 3: Nhân bản log và commit",
      intro: [
        "**Nhân bản log trong Raft là chép danh sách lệnh theo thứ tự sang các node, để dữ liệu đã commit không mất khi leader chết.**",
        "### Ví dụ: leader nhận một lệnh ghi",
        "```text\nClient gửi lệnh ghi.\nLeader thêm entry vào log của mình: chưa commit.\nLeader gửi AppendEntries để follower chép entry.\nĐa số đã ghi entry thuộc term hiện tại: leader commit.\nLeader áp dụng lệnh vào state machine rồi báo client thành công.\nAppendEntries tiếp theo báo commit index cho follower.",
        "### Log lưu gì?",
        "- **Log** (danh sách lệnh theo thứ tự) gồm các **entry** (mục ghi), mỗi entry mang term lúc được tạo.",
        "- **State machine replication** (nhân bản máy trạng thái) nghĩa là các node áp dụng cùng log theo cùng thứ tự để có cùng trạng thái.",
        "### Follower bắt kịp leader thế nào?",
        "- **AppendEntries** (yêu cầu nối mục ghi) gửi entry mới từ leader tới follower. Heartbeat là AppendEntries rỗng.",
        "- Mỗi yêu cầu kèm **index** (vị trí) và term của entry ngay trước để kiểm tra log có khớp không.",
        "- Follower không khớp thì từ chối. Leader lùi lại một entry và gửi lại, lặp tới khi tìm được chỗ khớp.",
        "- Phần đuôi lệch của follower được ghi đè bằng log của leader.",
        "### Khi nào được commit?",
        "**Commit** là xác nhận entry chắc chắn được giữ; **commit index** là vị trí đã commit tới trong log.",
        "| Entry cần xác nhận | Điều kiện | Kết quả |\n|---|---|---|\n| Thuộc term hiện tại của leader | Đa số node đã ghi | Commit entry và mọi entry đứng trước; áp dụng vào state machine, báo client thành công |\n| Thuộc term cũ | Có entry term hiện tại đứng sau đã commit | Commit gián tiếp theo entry đó |",
        "- Follower nhận commit index qua AppendEntries tiếp theo.",
        "- Leader **không được commit entry term cũ chỉ bằng cách đếm bản sao**. Ví dụ 5 node giải thích lý do ở phần Entry của term cũ bên dưới.",
        "### Vì sao leader mới giữ được dữ liệu đã commit?",
        "- Node chỉ bầu cho candidate có log **ít nhất mới bằng** mình: so term của entry cuối trước, bằng nhau mới so độ dài log.",
        "- Entry đã commit nằm trên đa số; candidate cũng cần phiếu đa số. Hai đa số luôn có ít nhất một node chung giữ entry đó.",
        "- Kết hợp quy tắc bầu cử với quy tắc commit của term hiện tại, candidate thiếu entry đã commit không thể thắng: node chung sẽ từ chối log không đủ mới.",
        "- Vì vậy, leader mới luôn có đủ mọi entry đã commit, kể cả khi leader cũ chết ngay sau commit.",
        "### Bẫy hay gặp",
        "- **Ghi vào leader chưa phải commit.** Client chỉ được báo thành công sau khi entry đã commit và lệnh được áp dụng.",
        "- **Đủ đa số chưa đủ cho entry term cũ.** Phải commit một entry term hiện tại đứng sau nó.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Raft lưu lệnh vào log có thứ tự, mỗi entry mang term lúc tạo. Leader gửi AppendEntries để follower chép log và sửa phần đuôi bị lệch. Leader chỉ đếm bản sao để commit trực tiếp entry thuộc term hiện tại khi đa số đã ghi; các entry đứng trước được commit theo. Sau đó leader áp dụng lệnh vào state machine và báo client thành công. Quy tắc bầu cử kết hợp quy tắc commit bảo đảm leader mới vẫn có mọi entry đã commit.",
      ],
      predict: {
        question: "Cluster 5 node. Leader ghi `x=1` vào log của mình. Cần bao nhiêu node (tính cả leader) đã ghi thì entry được commit?",
        options: ["1, chỉ cần leader", "3, đa số của 5", "4", "Cả 5"],
        answer: 1,
        explain: "Đa số của 5 là 3. Không cần chờ cả 5, nên 2 node chậm hoặc chết không chặn được việc ghi.",
      },
      board: {
        title: "Commit khi đa số đã ghi",
        highlight: "đa số",
        chips: ["Log", "AppendEntries", "Commit index"],
        cards: [
          {
            title: "Một lần ghi bình thường",
            diagram: {
              kind: "flow",
              steps: ["Client gửi x=1", "Leader thêm vào log", "AppendEntries tới follower", "Đếm số node đã ghi"],
              ok: ["Đủ đa số", "Commit, trả lời client"],
              bad: ["Chưa đủ", "Giữ chưa commit, tiếp tục gửi lại"],
            },
            code: `== 2. Commit after majority ack
t=20  client -> n0 (term 1): append 'x=1' at index 1, not committed yet
t=21  n0 commits index 1 (x=1), stored on 5/5
      n0 LEADER    term=1 commit=1 log=[1:x=1]
      n1 FOLLOWER  term=1 commit=1 log=[1:x=1]
      ...`,
            notes: ["`1:x=1` nghĩa là entry tạo ở term 1. Mô phỏng gửi đồng bộ nên cả 5 node ghi cùng lúc; ở mạng thật leader commit ngay khi đủ 3 xác nhận, không chờ 2 node còn lại."],
            takeaway: "Ghi vào log chưa phải commit, đủ đa số mới là commit",
          },
        ],
        conclusion: "**Kết luận:** client chỉ nhận thành công sau khi đa số đã ghi. Luật bầu cử bảo đảm leader sau luôn có entry đó.",
      },
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Leader chỉ đếm bản sao để commit entry của term hiện tại; entry term cũ được commit theo khi entry term hiện tại sau nó commit.",
          "Entry đã commit nằm trên đa số → mọi leader mới cần phiếu đa số → hai đa số giao nhau → node chung từ chối candidate thiếu entry → leader mới luôn có entry đã commit.",
        ],
      },
      trap: {
        title: "Entry chưa commit có thể bị xoá",
        text: "Leader đã ghi một entry vào log nhưng chưa đủ đa số rồi chết: entry đó có thể bị leader mới ghi đè. Điều này đúng thiết kế, vì client chưa từng được báo thành công. Chỉ entry đã commit mới được hứa là không mất.",
      },
      quiz: {
        question: "Vì sao leader mới trong Raft không làm mất entry đã commit?",
        options: [
          "Vì leader mới tải log từ đĩa của leader cũ",
          "Vì node chỉ bầu cho candidate có log ít nhất mới bằng mình, và đa số bầu luôn giao với đa số đã ghi entry",
          "Vì client gửi lại mọi lệnh",
          "Vì Raft không cho leader chết",
        ],
        answer: 1,
        explain: "Đây là luật bầu cử (election restriction). Candidate thiếu entry đã commit sẽ bị ít nhất một node trong đa số từ chối, nên không thể thắng.",
      },
      parts: [
        {
          id: "old-term-entry",
          senior: true,
          title: "Entry của term cũ: vì sao đủ đa số vẫn chưa commit",
          intro: [
            "**Entry thuộc term cũ chỉ được commit gián tiếp khi một entry term hiện tại đứng sau nó đã commit, để tránh bị leader tương lai ghi đè dù đã có đủ bản sao.**",
            "### Ví dụ: entry term 3 đã có trên 3/5 node",
            "Cụm có 5 node `n1` đến `n5`. Ký hiệu `index:term` cho biết vị trí và nhiệm kỳ của entry; ban đầu mọi node đều có `1:1`.",
            "| Term | Diễn biến | Entry ở index 2 |\n|---|---|---|\n| 3 | Leader n1 ghi `2:3` vào n1, n2 rồi chết | n1, n2 giữ `2:3` |\n| 4 | n5 thắng nhờ phiếu n3, n4, ghi `2:4` chỉ vào mình rồi chết | n5 giữ `2:4` |\n| 5 | n1 sống lại, thắng nhờ phiếu n2, n3, n4, chép `2:3` sang n3 | n1, n2, n3 giữ `2:3`: đủ 3/5 |",
            "Leader n1 đang ở term 5 nhưng `2:3` thuộc term 3. **Không được commit `2:3` chỉ vì đếm đủ 3 bản sao.**",
            "### Vì sao đếm đủ bản sao vẫn chưa an toàn?",
            "Giả sử n1 làm sai quy tắc, commit `2:3` rồi chết:",
            "- n5 sống lại với entry cuối `2:4`. Term 4 của entry này cao hơn term của entry cuối trên n2, n3 và n4, nên cả ba có thể bỏ phiếu cho n5.",
            "- n5 thắng bầu cử ở term 6 rồi ghi đè `2:3` bằng `2:4`.",
            "- Entry từng được báo commit đã mất. Đếm bản sao của entry term cũ không chứng minh được mọi leader về sau đều giữ nó.",
            "Đây là kịch bản trong bài báo Raft, mục **5.4.2, hình 8**.",
            "### Cách đúng: commit entry của term hiện tại",
            "Leader n1 ở term 5 ghi thêm `3:5` ngay sau `2:3`, rồi sao chép entry mới sang đa số.",
            "| Mốc | Log trên n1, n2, n3 | Trạng thái commit |\n|---|---|---|\n| 1 | Đều có `2:3`, chưa có `3:5` | Term hiện tại là 5: `2:3` chưa commit |\n| 2 | n1 ghi `3:5`, n2 và n3 chép lại | `3:5` đủ 3/5, commit index lên 3 |\n| 3 | Log của các node giữ `3:5` khớp nhau tới index 3 | `2:3` đứng trước nên được commit gián tiếp |",
            "- Từ lúc `3:5` commit, luật bầu cử bảo đảm mọi leader sau đều giữ `3:5`, và vì vậy cũng giữ `2:3`.",
            "### Bẫy hay gặp",
            "- **Đa số giữ entry term cũ không đồng nghĩa đã commit.** Đa số chỉ đủ để commit trực tiếp entry thuộc term hiện tại của leader.",
          ],
          takeaway: { lines: ["Đếm bản sao chỉ đủ cho entry thuộc term hiện tại của leader.", "Entry term cũ được commit theo khi entry term hiện tại phía sau nó commit."] },
          quiz: {
            question: "Cluster 5 node, leader mới ở term 5. Entry `2:3` (index 2, term 3) có trên 3/5 node, chưa có entry term 5 nào. Leader có được commit `2:3` ngay chỉ vì đủ 3/5 bản sao không?",
            options: [
              "Có, đa số đã ghi thì commit",
              "Không; đủ đa số chưa đủ để chắc không bị ghi đè bởi leader sau. Phải ghi và commit một entry term 5 đứng sau, khi đó `2:3` được commit theo",
              "Không, phải đủ cả 5 node mới commit entry term cũ",
              "Có, nếu entry đó đã được gửi lại ít nhất hai lần",
            ],
            answer: 1,
            explain: "Raft chỉ commit trực tiếp entry của term hiện tại bằng cách đếm bản sao (bài báo Raft mục 5.4.2). Entry term cũ được commit gián tiếp khi entry term hiện tại sau nó commit, vì lúc đó mọi leader về sau đều chứa cả hai. Không cần đủ cả 5 node: đa số của entry term hiện tại là đủ.",
          },
        },
      ],
    },
    {
      id: "quorum",
      title: "Phần 4: Quorum và phân vùng mạng",
      intro: [
        "**Quorum trong Raft là số node tối thiểu phải đồng ý, tức đa số của cụm, để hai nhóm rời nhau không thể cùng xác nhận các quyết định trái nhau.**",
        "### Ví dụ: cụm 5 node bị chia mạng",
        "Mô phỏng ở bước 4 chia cụm thành `{n1, n2}` và `{n0, n3, n4}`. Trước khi chia, n1 là leader term 2.",
        "```text\nNhóm {n1, n2}: client gửi y=2 cho leader cũ n1.\nNhóm {n0, n3, n4}: client gửi z=3 cho leader mới.\nChỉ nhóm 3 node có đa số để commit lần ghi.",
        "### Tính quorum và số lỗi chịu được",
        "Với **N node**, quorum là `N/2 + 1`, trong đó phép chia lấy phần nguyên.",
        "| Số node | Quorum | Số node lỗi vẫn chịu được | Đánh đổi |\n|---|---|---|---|\n| 3 | 2 | 1 | Cấu hình thường dùng |\n| 4 | 3 | 1 | Tốn thêm máy nhưng không chịu thêm lỗi so với 3 node |\n| 5 | 3 | 2 | Cấu hình thường dùng, chịu lỗi nhiều hơn |",
        "- Cluster (cụm node) đồng thuận thường có số node **lẻ** để tránh tốn thêm máy mà không tăng số lỗi chịu được.",
        "- Thêm node không làm ghi nhanh hơn: mỗi lần ghi phải chờ nhiều xác nhận hơn.",
        "- Thường dùng **3 hoặc 5 node**, hiếm khi 7.",
        "### Hai phía làm được gì khi mạng chia?",
        "| Phía | Bầu leader mới | Commit lần ghi |\n|---|---|---|\n| Có đa số | Được | Được, tiếp tục ghi bình thường |\n| Thiểu số | Không được | Không được, dù vẫn giữ leader cũ |",
        "- **Network partition** (phân vùng mạng) là khi các nhóm node không liên lạc được với nhau.",
        "- Raft chọn **consistency** (nhất quán) hơn **availability** (sẵn sàng): phía thiểu số từ chối ghi thay vì xác nhận dữ liệu có thể sai.",
        "- Đây là lựa chọn **CP** trong định lý **CAP**: giữ nhất quán khi có phân vùng mạng, chấp nhận phía thiểu số không sẵn sàng nhận ghi.",
        "### Bẫy hay gặp",
        "- **Còn leader cũ không có nghĩa còn ghi được.** Leader ở phía thiểu số không gom đủ quorum để commit.",
        "- **Thêm máy không luôn tăng khả năng chịu lỗi.** Cụm 4 node vẫn chỉ chịu 1 node lỗi như cụm 3 node.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Quorum của Raft là đa số, tính bằng N chia 2 lấy phần nguyên rồi cộng 1. Cụm 3 node chịu 1 lỗi, cụm 5 node chịu 2 lỗi; cụm 4 node không chịu lỗi tốt hơn 3 node nên thường chọn số lẻ. Khi mạng chia, chỉ phía có đa số bầu được leader và commit lần ghi. Phía thiểu số không commit được dù có leader cũ, vì Raft ưu tiên nhất quán hơn sẵn sàng khi có phân vùng mạng.",
      ],
      predict: {
        question: "n1 vẫn tưởng mình là leader và nhận `y=2`, nhưng chỉ nói chuyện được với n2. Chuyện gì xảy ra với `y=2` khi mạng nối lại?",
        options: [
          "Được commit vì n1 là leader hợp lệ",
          "Không bao giờ commit, và bị ghi đè bằng log của leader term mới",
          "Cả hai nhánh được trộn lại",
          "n1 giữ quyền leader vì có dữ liệu mới hơn",
        ],
        answer: 1,
        explain: "n1 chỉ có 2/5 node, không đủ quorum 3, nên `y=2` không commit. Khi nối lại, n1 thấy term 3 lớn hơn, lùi về follower, và đuôi log lệch bị ghi đè.",
      },
      board: {
        title: "Phân vùng thiểu số không commit được",
        highlight: "thiểu số",
        chips: ["Quorum", "Phân vùng", "Term cao hơn"],
        cards: [
          {
            title: "Lúc đang chia mạng",
            diagram: {
              kind: "flow",
              steps: ["Chia {n1,n2} | {n0,n3,n4}", "n1 nhận y=2", "n4 thắng bầu term 3 (3/5)", "n4 nhận z=3"],
              ok: ["Phía đa số", "z=3 commit, 3/5"],
              bad: ["Phía thiểu số", "y=2 chỉ trên 2/5, không commit"],
            },
            code: `t=48  partition: n1,n2 | rest
t=48  client -> n1 (term 2): append 'y=2' at index 2, not committed yet
t=58  n0 timeout -> CANDIDATE term 2, votes 1/5 from [n0]
t=58  n4 timeout -> CANDIDATE term 3, votes 3/5 from [n4, n0, n3]
t=58  n4 becomes LEADER of term 3
t=78  n1 still thinks it is leader of term 2: 'y=2' on 2/5, needs 3, commit stays 1
t=78  client -> n4 (term 3): append 'z=3' at index 2, not committed yet
t=81  n4 commits index 2 (z=3), stored on 3/5`,
            takeaway: "Hai leader cùng tồn tại nhưng chỉ một bên commit được",
          },
          {
            title: "Sau khi nối mạng",
            diagram: {
              kind: "flow",
              steps: ["Mạng nối lại", "n1 nhận tin term 3", "n1 lùi về follower", "Log được đồng bộ"],
              ok: ["Giữ lại", "z=3 đã commit"],
              bad: ["Bị ghi đè", "y=2 chưa từng commit"],
            },
            code: `t=81  partition healed
t=84  n1 sees term 3 from n0, steps down
      n1 FOLLOWER  term=3 commit=2 log=[1:x=1, 3:z=3]
      n2 FOLLOWER  term=3 commit=2 log=[1:x=1, 3:z=3]
      n4 LEADER    term=3 commit=2 log=[1:x=1, 3:z=3]`,
            takeaway: "Term cao hơn thắng, entry chưa commit bị thay",
          },
        ],
        conclusion: "**Kết luận:** có lúc hai node cùng tự gọi mình là leader, nhưng chỉ leader có đa số mới commit được. Đó là cách Raft tránh split brain về dữ liệu.",
      },
      drill: {
        choices: ["Ghi được", "Không ghi được"],
        items: [
          { q: "Cluster 3 node, 1 node chết", a: "Ghi được", why: "Còn 2/3, đủ quorum 2." },
          { q: "Cluster 3 node, 2 node chết", a: "Không ghi được", why: "Còn 1/3, không đủ quorum 2. Đọc an toàn cũng không được vì không xác nhận được mình còn là leader." },
          { q: "Cluster 5 node, 2 node chết", a: "Ghi được", why: "Còn 3/5, đủ quorum 3." },
          { q: "Cluster 5 node, mạng chia 2 và 3, xét phía 2 node", a: "Không ghi được", why: "2/5 là thiểu số, không bầu được và không commit được." },
          { q: "Cluster 4 node, mạng chia đôi 2 và 2", a: "Không ghi được", why: "Quorum của 4 là 3, không phía nào đủ. Đây là lý do tránh số node chẵn." },
        ],
        summary: "Đếm số node còn nói chuyện được với nhau, so với `N/2 + 1`. Đủ thì ghi được, thiếu thì đứng chờ.",
      },
      takeaway: {
        lines: [
          "Quorum = N/2 + 1. 3 node chịu 1 lỗi, 5 node chịu 2. Số node chẵn không thêm khả năng chịu lỗi.",
          "Phía thiểu số không bầu, không commit: chọn nhất quán thay vì sẵn sàng.",
        ],
      },
      quiz: {
        question: "Vì sao cluster Raft 4 node không tốt hơn 3 node về khả năng chịu lỗi?",
        options: [
          "Vì Raft không chạy được với số chẵn",
          "Vì quorum của 4 là 3, nên cũng chỉ chịu 1 node lỗi như 3 node, mà mỗi lần ghi phải chờ thêm",
          "Vì 4 node luôn chia phiếu",
          "Thật ra 4 node chịu được 2 lỗi",
        ],
        answer: 1,
        explain: "Chịu lỗi = N - quorum. 3 node: 3 - 2 = 1. 4 node: 4 - 3 = 1. Thêm máy thứ tư chỉ tốn tiền và còn sinh khả năng chia đôi 2-2 không ai ghi được.",
      },
    },
    {
      id: "raft-vs-isr",
      title: "Phần 5: So với ISR của Kafka, KRaft, etcd và cách trả lời",
      senior: true,
      intro: [
        "**Raft chờ đa số cố định để commit, còn Kafka với `acks=all` chờ mọi bản sao trong ISR (tập bản sao theo kịp leader), nên cần phân biệt hai cơ chế khi nói về độ bền dữ liệu.**",
        "### Ví dụ: hai loại log trong cùng Kafka",
        "```text\nMetadata: leader của partition là ai, ISR gồm những replica nào.\nKRaft nhân bản log metadata giữa các controller bằng giao thức dựa trên Raft.\nMessage: dữ liệu của từng partition.\nKafka vẫn nhân bản message theo ISR, không dùng Raft cho log này.",
        "**Partition** (phân vùng dữ liệu Kafka) có leader và các replica riêng. **ISR** (in-sync replicas, tập bản sao theo kịp leader) là danh sách replica mà leader của partition duy trì.",
        "Phần này so hai cách xác nhận ghi thường được hỏi cùng nhau trong phỏng vấn. Chi tiết ISR, `acks=all` và `min.insync.replicas` nằm trong bài Kafka (Phần 1 và phần về `acks`).",
        "### Raft và ISR chờ ai?",
        "Trong bảng, **f** là số node hoặc replica bị lỗi mà cấu hình cần chịu được.",
        "| Điểm so sánh | Raft | ISR của Kafka |\n|---|---|---|\n| Điều kiện xác nhận | Đa số cố định đã ghi entry term hiện tại | Với `acks=all`, mọi replica trong ISR đã ghi |\n| Cách xử lý node chậm | Không cần biết node nào chậm, đủ đa số là đi tiếp | Replica chậm bị loại khỏi ISR để không kéo cả hệ thống |\n| Số bản sao để chịu f lỗi | `2f+1` node | `f+1` replica, ít hơn quorum |\n| Chọn leader mới | Bầu bằng đa số và kiểm tra độ mới của log | Chọn trong ISR |\n| Chốt chặn khi thiếu bản sao | Không đủ đa số thì không commit | `min.insync.replicas` từ chối ghi khi ISR quá nhỏ |",
        "- **`acks=all`** là cấu hình yêu cầu xác nhận từ mọi replica trong ISR, không phải đa số cố định.",
        "- ISR có thể co lại chỉ còn leader. Vì vậy cần đặt **`min.insync.replicas`** (số replica in-sync tối thiểu) để chặn ghi khi không còn đủ bản sao.",
        "### Controller, ZooKeeper và KRaft",
        "- **Controller** (thành phần điều phối Kafka) quyết định ISR và leader của partition.",
        "- Trước đây controller dựa vào **ZooKeeper**. ZooKeeper dùng giao thức **ZAB**, không phải Raft.",
        "- **KRaft**, theo **KIP-500**, đưa **metadata** (thông tin quản lý cụm, như leader và thành viên ISR) vào log nhân bản giữa các controller bằng giao thức dựa trên Raft.",
        "- **Kafka 4.0** đã bỏ hẳn ZooKeeper. Thay đổi này dành cho metadata, không thay cơ chế ISR của dữ liệu partition.",
        "### Raft còn dùng ở đâu?",
        "- **etcd** dùng Raft và là nơi Kubernetes lưu toàn bộ trạng thái cluster. etcd thường chạy **3 hoặc 5 node**.",
        "- etcd mất đa số thì Kubernetes không đổi được trạng thái.",
        "- **Consul** dùng Raft giữa các server node.",
        "### Bẫy hay gặp",
        "- **Kafka dùng KRaft không có nghĩa message được nhân bản bằng Raft.** Metadata đi qua KRaft; dữ liệu partition vẫn theo ISR.",
        "- **`acks=all` không có nghĩa mọi replica cấu hình đều đã ghi.** Nó chờ mọi replica còn trong ISR, nên cần `min.insync.replicas` làm chốt chặn.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Raft commit trực tiếp entry term hiện tại khi đa số cố định đã ghi, còn Kafka với acks=all chờ mọi replica trong ISR. ISR loại replica chậm để tiếp tục ghi, nhưng có thể co nhỏ nên cần min.insync.replicas để chặn ghi thiếu bản sao. KRaft dùng giao thức dựa trên Raft cho metadata giữa các controller, không thay ISR cho dữ liệu partition. etcd của Kubernetes và các server Consul cũng dùng Raft.",
      ],
      cheat: [
        { name: "Raft", one: "Đồng thuận theo đa số: bầu leader, nhân bản log, commit khi đa số ghi", say: "Raft là thuật toán đồng thuận: node lâu không nghe leader thì tăng term và xin phiếu, đủ đa số thì thành leader; mỗi lần ghi được commit khi đa số node đã ghi, và luật bầu cử bảo đảm leader mới có đủ log đã commit." },
        { name: "Term", one: "Số nhiệm kỳ chỉ tăng, mỗi term tối đa một leader", say: "Term là đồng hồ logic. Node thấy term lớn hơn thì lùi về follower, nên leader cũ quay lại không gây hại." },
        { name: "Quorum", one: "N/2 + 1 node; 3 chịu 1 lỗi, 5 chịu 2", say: "Quorum là đa số. Hai đa số luôn giao nhau, nên không có hai quyết định trái nhau. Dùng số node lẻ." },
        { name: "ISR", one: "Replica đang theo kịp leader của partition Kafka", say: "ISR là tập replica theo kịp leader; acks=all chờ cả ISR, leader mới chọn trong ISR, min.insync.replicas chặn ghi khi ISR co quá nhỏ." },
        { name: "KRaft", one: "Kafka quản lý metadata bằng giao thức dựa trên Raft, bỏ ZooKeeper", say: "KRaft đưa metadata vào một log nhân bản giữa các controller theo kiểu Raft; dữ liệu partition vẫn theo ISR." },
      ],
      drill: {
        choices: ["Raft (quorum đa số)", "Kafka ISR", "Cả hai đều không"],
        items: [
          { q: "Lưu trạng thái cluster Kubernetes trong etcd", a: "Raft (quorum đa số)", why: "etcd nhân bản dữ liệu bằng Raft." },
          { q: "Nhân bản message của một partition, producer dùng acks=all", a: "Kafka ISR", why: "Dữ liệu partition chờ mọi replica trong ISR, không theo đa số cố định." },
          { q: "Controller của Kafka 4.0 lưu ai là leader của partition nào", a: "Raft (quorum đa số)", why: "KRaft lưu metadata trong log nhân bản giữa các controller bằng giao thức dựa trên Raft." },
          { q: "Hai instance service ghi vào hai database riêng rồi đồng bộ mỗi giờ", a: "Cả hai đều không", why: "Không có leader chung hay đa số, đây là đồng bộ bất đồng bộ, có thể xung đột." },
        ],
        summary: "Metadata và kho cấu hình nhỏ (etcd, Consul, KRaft) dùng Raft. Dữ liệu partition Kafka dùng ISR.",
      },
      takeaway: {
        lines: [
          "Raft: 2f+1 node chịu f lỗi, commit theo đa số. ISR: f+1 replica chịu f lỗi, commit khi cả ISR ghi, cần min.insync.replicas làm chốt chặn.",
          "Kafka KRaft dùng Raft cho metadata, còn dữ liệu partition vẫn theo ISR.",
        ],
      },
      trap: {
        title: "Đừng nói \"Kafka dùng Raft để nhân bản message\"",
        text: "KRaft chỉ thay ZooKeeper cho phần metadata. Message trong partition vẫn nhân bản theo ISR. Nói nhầm hai thứ là dấu hiệu chỉ đọc lướt tiêu đề.",
      },
      quiz: {
        question: "Kafka với KRaft dùng cơ chế nào cho dữ liệu message của một partition?",
        options: [
          "Raft, commit khi đa số broker ghi",
          "ISR: leader partition chờ các replica in-sync, leader mới chọn trong ISR",
          "ZooKeeper",
          "Không nhân bản",
        ],
        answer: 1,
        explain: "KRaft dùng giao thức dựa trên Raft cho metadata giữa các controller. Dữ liệu partition vẫn theo ISR như trước.",
      },
      parts: [
        {
          id: "raft-interview-answer",
          title: "Trả lời phỏng vấn và lỗi hay gặp",
          intro: [
            "**Câu trả lời phỏng vấn về Raft cần nối bài toán đồng thuận với bầu leader và commit theo đa số, để giải thích vì sao dữ liệu đã xác nhận không mất khi đổi leader.**",
            "### Dàn ý cho câu trả lời khoảng 30 giây",
            "- **Bài toán**: nhiều node thống nhất ai là leader và thứ tự các lần ghi, kể cả khi node chết hoặc mạng chia.",
            "- **Ba vai**: follower theo leader, candidate ứng cử, leader nhận ghi và gửi heartbeat.",
            "- **Bầu cử**: follower hết timeout ngẫu nhiên thì tăng term và xin phiếu; đủ đa số thì thành leader, gửi heartbeat.",
            "- **Ghi**: leader thêm lệnh vào log, gửi `AppendEntries`; khi đa số đã ghi entry term hiện tại thì commit entry đó và các entry đứng trước.",
            "- **An toàn**: node chỉ bầu cho candidate có log ít nhất mới bằng mình. Kết hợp với quy tắc commit, leader mới không thiếu entry đã commit.",
            "- **Ví dụ thực tế**: etcd của Kubernetes, Consul và KRaft của Kafka.",
            "### Câu hỏi senior: entry term cũ đủ đa số thì sao?",
            "**Không được commit entry term cũ chỉ bằng cách đếm đủ đa số.** Quy tắc đếm đa số chỉ dùng cho entry thuộc term hiện tại của leader.",
            "| Trường hợp | Được commit thế nào? |\n|---|---|\n| Entry term hiện tại | Trực tiếp khi đa số đã ghi |\n| Entry term cũ | Gián tiếp khi một entry term hiện tại đứng sau đã commit |",
            "- **Hình 8 trong bài báo Raft** cho thấy commit entry cũ chỉ bằng đếm đa số có thể làm mất dữ liệu đã xác nhận.",
            "- Mô phỏng phía trên cũng chỉ commit trực tiếp entry của term hiện tại.",
            "### Bẫy hay gặp",
            "- **Leader ghi xong chưa phải client thành công.** Phải chờ entry commit, không chỉ có bản sao trên leader.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Raft giúp nhiều node thống nhất leader và thứ tự ghi dù có máy chết hoặc mạng chia. Node có ba vai: follower, candidate và leader; follower hết timeout ngẫu nhiên thì tăng term, xin phiếu và thành leader khi đủ đa số. Leader thêm lệnh vào log, gửi AppendEntries và commit trực tiếp entry term hiện tại khi đa số đã ghi, còn entry cũ đứng trước được commit theo. Quy tắc bầu cử kiểm tra độ mới của log kết hợp quy tắc commit giúp leader mới giữ đủ dữ liệu đã commit. Ví dụ dùng Raft là etcd của Kubernetes, Consul và phần metadata của Kafka qua KRaft.",
          ],
          trap: {
            title: "Nhầm \"đã ghi vào leader\" với \"đã commit\"",
            text: "Client chỉ được báo thành công khi entry đã commit (đa số đã ghi). Trả lời rằng leader ghi xong là xong sẽ bị hỏi vặn ngay: leader chết lúc đó thì sao?",
          },
          quiz: {
            question: "Trong Raft, leader term 5 thấy một entry của term 3 đã nằm trên đa số node. Leader có được đánh dấu commit nó ngay chỉ vì đếm đủ đa số không?",
            options: [
              "Có, đủ đa số là commit",
              "Không, chỉ entry của term hiện tại mới commit bằng đếm đa số; entry cũ được commit theo khi một entry term 5 sau nó commit",
              "Có, nếu client gửi lại",
              "Không, entry term cũ luôn bị xoá",
            ],
            answer: 1,
            explain: "Đây là quy tắc trong bài báo Raft (mục 5.4.2, Hình 8). Entry cũ vẫn có thể bị ghi đè nếu commit chỉ bằng đếm; commit một entry term hiện tại thì mọi entry trước nó được commit theo.",
          },
        },
      ],
    },
  ],
  modelAnswer:
    "Raft là thuật toán đồng thuận để nhiều node thống nhất ai là leader và thứ tự các lần ghi, kể cả khi node chết hay mạng bị chia. Mỗi node là follower, candidate hoặc leader. Follower lâu không nhận heartbeat thì hết một timeout ngẫu nhiên, tăng term, tự ứng cử và xin phiếu; ai được đa số thì thành leader của term đó, mỗi node chỉ bầu một phiếu mỗi term nên một term có tối đa một leader. Khi ghi, leader thêm lệnh vào log, gửi AppendEntries cho follower, và chỉ commit, trả lời client, khi đa số node đã ghi. Node chỉ bầu cho candidate có log ít nhất mới bằng mình, nên leader mới luôn có đủ log đã commit. Vì cần đa số, cụm 3 node chịu được 1 lỗi, 5 node chịu được 2, và phía thiểu số khi mạng chia không ghi được, nên không có split brain. Em hay gặp Raft trong etcd của Kubernetes và KRaft của Kafka. Còn ISR là tập replica đang theo kịp leader của một partition Kafka: acks=all chờ cả ISR, leader mới chọn trong ISR, và min.insync.replicas chặn ghi khi ISR co quá nhỏ. Dữ liệu partition dùng ISR, còn metadata trong KRaft mới dùng Raft.",
  cards: [
    { q: "Split brain là gì?", a: "Mạng chia và mỗi phía đều có leader nhận ghi, dữ liệu hai phía lệch nhau." },
    { q: "Ba vai của node trong Raft?", a: "Follower, candidate, leader." },
    { q: "Term là gì?", a: "Số nhiệm kỳ chỉ tăng; mỗi term tối đa một leader; thấy term lớn hơn thì lùi về follower." },
    { q: "Vì sao election timeout ngẫu nhiên?", a: "Để thường chỉ một node ứng cử trước và thắng, ít chia phiếu." },
    { q: "Khi nào một entry được commit?", a: "Khi đa số node đã ghi entry đó (và entry thuộc term hiện tại của leader)." },
    { q: "Vì sao leader mới không thiếu entry đã commit?", a: "Node chỉ bầu cho candidate có log ít nhất mới bằng mình; đa số bầu giao với đa số đã ghi." },
    { q: "Quorum của 3 và 5 node? Chịu bao nhiêu lỗi?", a: "3 node: quorum 2, chịu 1. 5 node: quorum 3, chịu 2." },
    { q: "Vì sao tránh số node chẵn?", a: "4 node vẫn chỉ chịu 1 lỗi như 3 node, và có thể chia đôi 2-2 không ai ghi được." },
    { q: "Phía thiểu số khi mạng chia làm gì?", a: "Không bầu được leader mới, không commit được. Leader cũ ở đó tự lùi khi thấy term cao hơn." },
    { q: "Raft khác Kafka ISR thế nào?", a: "Raft: 2f+1 node, commit theo đa số. ISR: f+1 replica, acks=all chờ cả ISR, cần min.insync.replicas." },
    { q: "KRaft dùng Raft cho gì?", a: "Cho metadata của cluster giữa các controller, thay ZooKeeper. Dữ liệu partition vẫn theo ISR." },
  ],
};
