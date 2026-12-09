import type { Lesson } from "../types";

// Git for juniors plus branching workflow and Agile basics. Every git command and output quoted in the boards was run in a
// throwaway repo with git 2.39.5 (graphs, conflict markers, reset modes, reflog, cherry-pick release). The feature-flag
// snippet is a sketch and was not run.
export const gitAgile: Lesson = {
  slug: "git-agile",
  crumb: "Git và quy trình làm việc",
  videoDir: "/videos/git-agile",
  videoVersion: "0",
  scenes: [],
  title: "Git và quy trình làm việc: từ commit đến release",
  subtitle:
    "Mô hình trong đầu của Git, làm việc nhóm với branch và pull request, merge hay rebase hay squash, xử lý conflict, undo an toàn với restore, revert, reset và reflog, Git flow, GitHub flow, trunk-based, bài toán chỉ đẩy đúng một tính năng lên production, và Agile so với waterfall.",
  openingQuiz: {
    question: "Em lỡ chạy `git reset --hard HEAD~2` và mất hai commit chưa push. Có lấy lại được không?",
    options: [
      "Không, reset --hard xoá vĩnh viễn",
      "Được, nhìn `git reflog` để tìm hash cũ rồi `git reset --hard` về đó",
      "Chỉ được nếu đã push lên remote",
      "Phải clone lại repo",
    ],
    answer: 1,
    explain:
      "Hai commit chỉ không còn được nhánh trỏ tới, dữ liệu vẫn nằm trong repo. Reflog ghi lại mọi lần HEAD di chuyển nên tìm được hash cũ. Thứ không cứu được là thay đổi chưa commit bị reset --hard xoá khỏi working tree.",
  },
  roadmap: [
    "Chặng 1: mô hình trong đầu (working tree, staging, commit, branch, HEAD), làm việc nhóm với branch và pull request, merge hay rebase hay squash.",
    "Chặng 2: đọc và giải quyết conflict, undo an toàn (restore, revert, reset, reflog), và quy tắc không rebase nhánh đã chia sẻ.",
    "Chặng 3: Git flow, GitHub flow, trunk-based, bài toán chỉ lên một tính năng, feature flag, CI/CD, rollback, Agile so với waterfall.",
  ],
  sections: [
    {
      id: "git-mental-model",
      title: "Phần 1: Mô hình trong đầu của Git",
      intro: [
        "**Git là công cụ quản lý phiên bản, giúp em lưu lịch sử thay đổi và hiểu mỗi lệnh đang tác động vào đâu.**",
        "Nhớ lệnh mà không hình dung được dữ liệu đang ở đâu dễ khiến em sợ Git. Hãy bắt đầu từ ba nơi chứa thay đổi, rồi phân biệt bản chụp phiên bản, nhánh và vị trí hiện tại.",
        "### Ví dụ: đưa một thay đổi vào lịch sử",
        "```text\ngit status --short\ngit add cfg.txt\ngit commit -m \"Update config\"\ngit switch -c feature/login",
        "Ví dụ bắt đầu khi em đã sửa `cfg.txt` trong một repository có commit. **Repository** (kho lịch sử) lưu các commit của dự án.",
        "### Ba nơi một thay đổi đi qua",
        "| Nơi | Chứa gì? | Lệnh liên quan |\n|---|---|---|\n| **Working tree** (thư mục làm việc) | Các file thật trên đĩa, nơi em đang sửa | Sửa file ở đây |\n| **Staging area**, còn gọi là **index** (vùng chọn thay đổi) | Những thay đổi đã chọn cho commit kế tiếp | `git add` đưa thay đổi vào đây |\n| Repository | Lịch sử các commit | `git commit` chụp staging area thành commit mới |",
        "Đã chạy thử: trong repo tạm với Git 2.39.5, sửa file cho trạng thái ` M` (đã sửa, chưa stage), `git add` cho `M ` (đã stage), còn `git commit` xong thì sạch. Tạo `feature/login` chỉ thêm một tên trỏ vào cùng commit.",
        "### Commit, branch và HEAD",
        "- **Commit** (bản chụp phiên bản) ghi toàn bộ dự án, kèm tác giả, thời gian, lời nhắn và con trỏ tới commit cha. Các commit nối nhau thành lịch sử dạng đồ thị, không chỉ một chuỗi thẳng.",
        "- **Branch** (nhánh) là con trỏ có tên tới một commit, không phải bản sao code. Vì chỉ thêm con trỏ nên tạo branch gần như tức thì và rẻ.",
        "- Commit mới làm con trỏ của branch hiện tại dịch lên commit đó.",
        "- **HEAD** (vị trí hiện tại) thường trỏ vào branch em đang làm việc. `git switch` đổi HEAD sang branch khác và cập nhật working tree cho khớp.",
        "### Bẫy hay gặp",
        "- **Nhầm branch với bản sao dự án:** tạo branch chỉ thêm tên trỏ tới commit, không sao chép cả bộ code.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em phân biệt working tree là nơi sửa file, staging area là nơi chọn thay đổi, còn repository lưu lịch sử commit. `git add` chọn thay đổi cho staging và `git commit` tạo bản chụp từ staging. Branch chỉ là con trỏ có tên tới commit, tự dịch lên khi em commit trên branch đó. HEAD cho biết em đang đứng ở đâu, thường là branch hiện tại; `git switch` đổi branch và cập nhật working tree.",
      ],
      board: {
        title: "Ba nơi và hai con trỏ",
        highlight: "con trỏ",
        chips: ["working tree", "staging", "commit", "branch", "HEAD"],
        cards: [
          {
            title: "Đường đi của một thay đổi",
            diagram: {
              kind: "flow",
              steps: ["Sửa file (working tree)", "git add (staging area)", "git commit (repository)", "git push (remote)"],
              ok: ["Commit xong", "Branch tự dịch lên commit mới"],
              bad: ["Chưa add", "File sửa nhưng sẽ không vào commit"],
            },
            notes: ["Mỗi lệnh chuyển thay đổi sang nơi kế tiếp. Chưa `git add` thì commit sẽ không chứa thay đổi đó."],
            code: `$ git status -s          # sau khi sửa a.txt
 M a.txt
$ git add a.txt; git status -s
M  a.txt
$ git commit -qm "Sua a.txt"; git branch feature/login
$ git log --oneline --decorate --graph
* 6449d03 (HEAD -> main, feature/login) Sua a.txt
* 6dbae55 Them a.txt
$ git switch -q feature/login; git symbolic-ref HEAD
refs/heads/feature/login`,
            takeaway: "Branch là con trỏ, HEAD là con trỏ tới branch",
          },
        ],
        conclusion: "**Kết luận:** hiểu ba nơi và hai con trỏ thì `add`, `commit`, `switch`, `reset` đều là chuyện di chuyển thứ gì đó giữa các nơi hoặc dịch con trỏ.",
      },
      cheat: [
        { name: "git status", one: "Xem file đang ở nơi nào", say: "Em chạy git status trước tiên để biết file nào đã sửa, đã stage hay chưa theo dõi." },
        { name: "git add / commit", one: "Chọn thay đổi rồi chụp thành commit", say: "Add đưa thay đổi vào staging, commit chụp staging thành một bản ghi lịch sử, nên em có thể chia một đống sửa thành nhiều commit nhỏ có ý nghĩa." },
        { name: "git switch -c", one: "Tạo và chuyển sang branch mới", say: "Branch chỉ là con trỏ vào một commit nên tạo rất rẻ, em tạo một branch cho mỗi việc." },
        { name: "git log --oneline --graph", one: "Xem lịch sử dạng đồ thị", say: "Em dùng log graph để nhìn các branch tách và nhập ở đâu." },
      ],
      takeaway: {
        lines: [
          "Ba nơi: working tree, staging, repository. Commit là bản chụp của staging.",
          "Branch là con trỏ có tên vào một commit, HEAD chỉ em đang đứng ở đâu.",
        ],
      },
      quiz: {
        question: "Em sửa file rồi chạy `git commit -m \"fix\"` mà chưa `git add`. Điều gì xảy ra với thay đổi đó?",
        options: [
          "Vào commit vì Git tự add",
          "Không vào commit vì nó vẫn ở working tree chứ chưa ở staging (trừ khi dùng `commit -a` cho file đã được theo dõi)",
          "Bị xoá",
          "Được đẩy lên remote",
        ],
        answer: 1,
        explain: "Commit chỉ chụp staging area. Thay đổi chưa add vẫn nằm ở working tree, nguyên vẹn. `git commit -a` mới tự stage các file đã được theo dõi.",
      },
    },
    {
      id: "git-teamwork",
      title: "Phần 2: Làm việc nhóm: branch, pull request, merge, rebase, squash",
      intro: [
        "**Làm việc nhóm với Git là tách thay đổi lên branch riêng, kiểm tra rồi nhập vào nhánh chính để việc dở dang không làm hỏng code của người khác.**",
        "### Ví dụ: bắt đầu một thay đổi riêng",
        "```text\ngit switch main\ngit switch -c feature/x\n# Sua code, roi chon file da sua\ngit add cfg.txt\ngit commit -m \"Update config\"\ngit push -u origin feature/x",
        "Sau khi push, em mở **pull request (PR)** (đề nghị nhập thay đổi). Đồng nghiệp **review** (đọc và góp ý code), hệ thống **CI** (tích hợp liên tục) chạy test, rồi nhóm mới nhập vào nhánh chính.",
        "- PR nên nhỏ và chỉ có một mục đích để người khác review kỹ được.",
        "- Mô tả PR cần nói vì sao đổi, không chỉ đổi gì, và ghi cách kiểm tra.",
        "### Ba cách nhập branch",
        "Cùng một tình huống: `feature/x` có hai commit `x1`, `x2`, còn `main` đã có thêm `main-moi`. Các lệnh dưới đây là ba lựa chọn thay thế nhau, không phải chạy nối tiếp.",
        "### Merge: giữ lịch sử nhánh",
        "```text\ngit switch main\ngit merge --no-ff feature/x",
        "**Merge** (hợp nhất nhánh) ở cách này tạo thêm **merge commit** (commit có hai cha). Nó giữ nguyên lịch sử thật và các commit của em, nên an toàn nhất về việc giữ lịch sử.",
        "### Rebase: đặt commit sau main mới",
        "```text\ngit switch feature/x\ngit rebase main\ngit switch main\ngit merge --ff-only feature/x",
        "**Rebase** (đặt lại nền cho nhánh) viết lại `x1`, `x2` để chúng nằm sau `main-moi`. Đây là commit mới nên **hash** (mã định danh commit) đổi, còn lịch sử thành một đường thẳng.",
        "### Squash merge: gộp thành một commit",
        "```text\ngit switch main\ngit merge --squash feature/x\ngit commit -m \"Add feature x\"",
        "**Squash merge** (gộp thay đổi thành một commit) đưa mọi thay đổi của branch vào một commit trên `main`. Lịch sử gọn nhưng không giữ từng bước nhỏ trên `main`.",
        "| Cách | Lịch sử nhận được | Khi thường dùng |\n|---|---|---|\n| Merge commit | Giữ commit cũ, thêm commit hai cha, có nhánh rẽ | Nhánh dài có nhiều người cùng làm |\n| Rebase | Viết lại commit, đổi hash, lịch sử thẳng | Cập nhật branch cá nhân theo `main` trước khi mở PR |\n| Squash merge | Một commit trên `main`, mất các bước lẻ trên đó | Nhập PR có commit lẻ như `wip`, sửa lỗi chính tả |",
        "- Cả nhóm nên thống nhất một quy ước nhập branch.",
        "### Bẫy hay gặp",
        "- **PR quá lớn:** khó review kỹ dù quy trình vẫn đủ các bước.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em tạo branch riêng từ nhánh chính, commit, push rồi mở PR để đồng nghiệp review và CI chạy test. PR nên nhỏ, có một mục đích, giải thích lý do đổi và cách kiểm tra. Merge commit giữ nguyên lịch sử, rebase viết lại commit để lịch sử thẳng, còn squash gộp thay đổi thành một commit trên main. Em thường rebase branch cá nhân trước PR, squash các commit lẻ khi nhập PR và dùng merge commit khi cần giữ lịch sử nhánh nhiều người cùng làm. Cách chọn cuối cùng phải theo quy ước của nhóm.",
      ],
      predict: {
        question: "Sau khi squash merge `feature/x` (2 commit) vào `main`, `git log` của main hiện gì?",
        options: [
          "Hai commit x1, x2 như cũ",
          "Một commit mới gộp cả hai, không có commit x1 và x2 riêng",
          "Một merge commit có hai cha",
          "Không đổi gì",
        ],
        answer: 1,
        explain: "Squash biến toàn bộ thay đổi của branch thành một commit duy nhất có một cha. Branch cũ vẫn còn x1, x2 nhưng main không chứa chúng.",
      },
      board: {
        title: "Merge, rebase, squash trên cùng một tình huống",
        highlight: "cùng một tình huống",
        chips: ["merge commit", "rebase", "squash"],
        cards: [
          {
            title: "Merge: giữ nhánh rẽ",
            diagram: { kind: "pipe", from: "feature/x (x1, x2)", via: "git merge --no-ff", to: "main + merge commit", skipped: ["Viết lại lịch sử"], skippedLabel: "Không làm" },
            code: `$ git merge --no-ff feature/x -m "Merge feature/x"
$ git log --oneline --graph
*   bafd535 Merge feature/x
|\\
| * e407baf x2
| * 2145bab x1
* | ba6e364 main-moi
|/
* 77c361b base`,
            takeaway: "Lịch sử thật, có nhánh rẽ",
          },
          {
            title: "Rebase: thẳng hàng, hash đổi",
            diagram: { kind: "pipe", from: "feature/x (x1, x2)", via: "git rebase main", to: "x1, x2 đặt sau main-moi", skipped: ["Merge commit"], skippedLabel: "Không có" },
            code: `$ git switch feature/x; git rebase main
Successfully rebased and updated refs/heads/feature/x.
$ git switch main; git merge --ff-only feature/x
$ git log --oneline --graph
* 53a60ec x2
* 374ea62 x1
* ba6e364 main-moi
* 77c361b base`,
            notes: ["x1, x2 trước đó có hash khác (2145bab, e407baf). Rebase tạo commit mới giống nội dung."],
            takeaway: "Đường thẳng, nhưng viết lại commit",
          },
          {
            title: "Squash: gộp thành một",
            diagram: { kind: "pipe", from: "feature/x (x1, x2)", via: "git merge --squash", to: "một commit trên main", skipped: ["Từng commit lẻ"], skippedLabel: "Không giữ" },
            code: `$ git merge --squash feature/x
Squash commit -- not updating HEAD
$ git commit -qm "Them feature x (squash)"
$ git log --oneline --graph
* 88722bd Them feature x (squash)
* 3995b83 main-moi
* 77c361b base`,
            takeaway: "Gọn, nhưng mất các bước nhỏ",
          },
        ],
        conclusion: "**Kết luận:** merge giữ sự thật, rebase làm thẳng, squash làm gọn. Không cái nào 'đúng nhất', chọn theo quy ước của nhóm và việc em cần đọc lịch sử sau này.",
      },
      drill: {
        choices: ["Merge commit", "Rebase", "Squash"],
        items: [
          { q: "Branch cá nhân của em chậm hơn main vài commit, em muốn cập nhật trước khi mở PR cho lịch sử thẳng", a: "Rebase", why: "Branch chỉ mình em dùng, chưa ai dựa vào nó, nên viết lại commit là an toàn." },
          { q: "PR có 12 commit 'wip', 'fix typo', 'sửa lại', nhóm muốn lịch sử main mỗi PR một commit", a: "Squash", why: "Các commit lẻ không có giá trị, gộp thành một commit mô tả rõ tính năng." },
          { q: "Nhánh release dài, nhiều người cùng commit, cần giữ nguyên ai đã làm gì", a: "Merge commit", why: "Không viết lại lịch sử của nhánh nhiều người dùng, merge commit giữ nguyên các commit gốc." },
        ],
        summary: "Cá nhân và chưa chia sẻ thì rebase, PR nhiều commit rác thì squash, nhánh chung thì merge.",
      },
      takeaway: {
        lines: [
          "Merge giữ lịch sử thật, rebase viết lại cho thẳng, squash gộp thành một commit.",
          "PR nhỏ, một mục đích, mô tả rõ vì sao đổi. Quy ước nhập PR là của cả nhóm.",
        ],
      },
      quiz: {
        question: "Vì sao sau `git rebase main` các commit của branch có hash khác?",
        options: [
          "Do Git lỗi",
          "Vì rebase tạo commit mới (cha khác) có cùng nội dung, nên hash đổi",
          "Vì rebase xoá commit cũ trên remote ngay",
          "Vì hash phụ thuộc tên branch",
        ],
        answer: 1,
        explain: "Hash của commit tính từ nội dung, tác giả, thời gian và cả commit cha. Đổi cha thì ra commit khác. Vì vậy rebase là 'viết lại lịch sử', không chỉ là di chuyển.",
      },
    },
    {
      id: "git-conflict",
      title: "Phần 3: Conflict: vì sao xảy ra và cách giải quyết",
      intro: [
        "**Conflict (xung đột) là lúc Git không thể tự chọn giữa hai thay đổi cùng một chỗ, nên dừng lại để em quyết định kết quả đúng.**",
        "### Ví dụ: hai nhánh cùng đổi mức phí",
        "Ban đầu `cfg.txt` có `fee=1%`. Trên `main`, một người đổi thành `fee=1.5%`; trên `feature/fee`, em đổi thành `fee=2%`.",
        "```text\ngit switch main\ngit merge feature/fee\ngit status --short",
        "Đã chạy thử: merge dừng lại, trạng thái là `UU cfg.txt`, nghĩa là cả hai bên đều sửa. Nội dung file lúc đó:",
        "```text\n<<<<<<< HEAD\nfee=1.5%\n=======\nfee=2%\n>>>>>>> feature/fee",
        "- Giữa `<<<<<<< HEAD` và `=======` là bản của nhánh hiện tại, ở đây là `main`.",
        "- Giữa `=======` và `>>>>>>> feature/fee` là bản của nhánh đang nhập vào.",
        "### Vì sao Git cần em quyết định?",
        "- Hai bên sửa cùng một chỗ theo hai cách, Git không dám đoán ai đúng. Đây không phải Git bị lỗi.",
        "- Nếu hai người sửa các chỗ riêng biệt trong cùng file và Git gộp được, nó tự gộp mà không báo conflict.",
        "- Chọn một bản hay phối hợp cả hai là quyết định **nghiệp vụ**, không chỉ sửa cú pháp. Em cần hiểu vì sao mỗi bên đổi.",
        "### Giải quyết conflict khi merge",
        "Mở file, hiểu cả hai ý định và hỏi người sửa bên kia nếu cần. Sửa thành kết quả đúng, xoá hết dấu conflict rồi chạy test trước khi ghi nhận đã giải quyết.",
        "```text\n# Sau khi sua file, xoa dau conflict va chay test\ngit add cfg.txt\ngit commit",
        "### Tiếp tục hoặc huỷ thao tác",
        "| Thao tác đang làm | Sau khi sửa file, chạy test và `git add` | Nếu muốn huỷ |\n|---|---|---|\n| Merge | `git commit` | `git merge --abort` |\n| Rebase | `git rebase --continue` | `git rebase --abort` |",
        "- Lệnh `--abort` huỷ thao tác đang dở để quay về trạng thái trước đó; nên bắt đầu merge hoặc rebase khi working tree sạch.",
        "- Giảm conflict bằng branch ngắn hạn, cập nhật từ `main` thường xuyên và PR nhỏ.",
        "- Tránh để nhiều người cùng sửa một file lớn.",
        "### Bẫy hay gặp",
        "- **Chọn bản của mình mà không hiểu bản còn lại:** có thể làm mất ý định nghiệp vụ của đồng nghiệp.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Conflict xảy ra khi Git không tự gộp được hai thay đổi cùng một chỗ, chứ không phải Git bị lỗi. Em đọc cả hai bản và hiểu ý định nghiệp vụ trước khi chọn hoặc phối hợp chúng. Sau đó em sửa file, xoá dấu conflict, chạy test, `git add`, rồi commit nếu merge hoặc `git rebase --continue` nếu rebase. Nếu cần huỷ thao tác, em dùng lệnh `--abort` tương ứng. Em giảm conflict bằng branch ngắn, PR nhỏ và cập nhật từ main thường xuyên.",
      ],
      board: {
        title: "Từ lúc Git dừng đến lúc commit xong",
        highlight: "lúc Git dừng",
        chips: ["<<<<<<<", "=======", ">>>>>>>"],
        cards: [
          {
            title: "Đọc dấu conflict rồi giải quyết",
            diagram: {
              kind: "flow",
              steps: ["git merge feature/fee", "Git dừng: CONFLICT", "Mở file, đọc hai bản", "Sửa, xoá dấu hiệu, chạy test", "git add rồi git commit"],
              ok: ["Merge xong", "Có merge commit chứa quyết định của em"],
              bad: ["Muốn bỏ", "git merge --abort về trạng thái cũ"],
            },
            code: `$ git merge feature/fee
Auto-merging cfg.txt
CONFLICT (content): Merge conflict in cfg.txt
Automatic merge failed; fix conflicts and then commit the result.
$ git status -s
UU cfg.txt
$ cat cfg.txt
<<<<<<< HEAD
fee=1.5%
=======
fee=2%
>>>>>>> feature/fee
limit=1000

# em sửa file thành (chọn fee=1.5%), rồi:
$ git add cfg.txt; git commit -qm "Merge feature/fee, chon fee=1.5%"
$ git log --oneline --graph
*   33f24c4 Merge feature/fee, chon fee=1.5%
|\\
| * dc8d62d fee len 2%
* | 05e9dbb fee len 1.5%
|/
* 35b1037 cau hinh ban dau`,
            takeaway: "Hiểu ý định hai bên rồi mới chọn",
          },
        ],
        conclusion: "**Kết luận:** conflict là Git hỏi em một câu về nghiệp vụ. Trả lời xong thì add và commit, hoặc abort để làm lại.",
      },
      trap: {
        title: "Commit nhầm cả dấu conflict",
        text: "Nếu `git add` khi trong file còn `<<<<<<<` thì dấu hiệu đó đi vào commit, build hỏng hoặc config sai. Trước khi add, tìm lại các dấu `<<<<<<<`, `=======`, `>>>>>>>` và chạy test. Không chọn bừa 'giữ bản của em' cho cả file: em có thể xoá mất việc của người khác.",
      },
      takeaway: {
        lines: [
          "Conflict xảy ra khi hai bên sửa cùng một chỗ. Phần HEAD là bản của em, phần dưới là bản đang nhập.",
          "Sửa file, xoá dấu hiệu, test, add, rồi commit hoặc rebase --continue. Bí thì --abort.",
        ],
      },
      quiz: {
        question: "Trong lúc merge, đoạn giữa `<<<<<<< HEAD` và `=======` là gì?",
        options: [
          "Bản của nhánh đang được nhập vào",
          "Bản ở nhánh em đang đứng (HEAD), còn bản của nhánh được nhập nằm dưới `=======`",
          "Bản gốc trước khi ai sửa",
          "Bản đã xoá",
        ],
        answer: 1,
        explain: "Phần trên là HEAD, tức nhánh hiện tại. Phần dưới là nhánh đang merge vào. Lưu ý khi rebase thì vai trò đảo lại: HEAD là nhánh đích đã được đặt sẵn, phần dưới là commit của em đang được áp lại.",
      },
    },
    {
      id: "git-undo",
      title: "Phần 4: Undo an toàn: restore, revert, reset, reflog",
      intro: [
        "**Undo trong Git là hoàn tác thay đổi bằng lệnh phù hợp với trạng thái hiện tại, để sửa sai mà không làm mất việc của mình hoặc đồng nghiệp.**",
        "Trước khi chọn lệnh, hãy xác định thay đổi chưa commit, đã commit nhưng chưa push, hay đã push và chia sẻ. Mỗi lệnh tác động vào một nơi khác nhau.",
        "### Ví dụ: bỏ file khỏi staging nhưng giữ nội dung",
        "```text\ngit restore --staged cfg.txt",
        "**Restore** (khôi phục file) với `--staged` chỉ bỏ thay đổi khỏi staging, không bỏ nội dung em đang sửa trong working tree.",
        "### Restore: bỏ thay đổi chưa commit",
        "```text\ngit restore cfg.txt",
        "- Không có `--staged`, lệnh đưa file trong working tree về nội dung đang có trong staging.",
        "- **Cảnh báo mất dữ liệu:** thay đổi chưa commit bị lệnh này bỏ đi là mất thật. Chỉ chạy khi đã chắc chắn không cần phần đó.",
        "### Revert: hoàn tác bằng commit mới",
        "```text\ngit revert <commit>\n# Neu can hoan tac merge commit, chon cha dong chinh\ngit revert -m 1 <merge>",
        "**Revert** (tạo thay đổi ngược) tạo commit mới làm ngược commit được chọn, không viết lại lịch sử. Đây là lựa chọn an toàn cho nhánh đã push và chia sẻ.",
        "- Revert merge commit cần chỉ rõ cha nào là dòng chính; ví dụ trên chọn cha thứ nhất bằng `-m 1`.",
        "### Reset: di chuyển branch về commit khác",
        "**Reset** (đặt lại con trỏ branch) sửa lịch sử mà branch đang trỏ tới. Ba chế độ khác nhau ở cách xử lý staging và working tree.",
        "```text\n# Ba lua chon thay the nhau, khong chay lien tiep\ngit reset --soft HEAD~1\ngit reset --mixed HEAD~1\ngit reset --hard HEAD~1",
        "Đã chạy thử: bắt đầu từ ba commit `c1`, `c2`, `c3`, mỗi lần reset về `HEAD~1` để branch trở về `c2` và không còn trỏ tới `c3`.",
        "| Chế độ | Con trỏ branch | Staging sau reset | Working tree sau reset |\n|---|---|---|---|\n| `--soft` | Về `c2` | Thay đổi của `c3` vẫn đã stage | Giữ nguyên nội dung |\n| `--mixed` (mặc định) | Về `c2` | Bỏ staging thay đổi của `c3` | Vẫn giữ thay đổi, chưa stage |\n| `--hard` | Về `c2` | Đưa về `c2` | Ghi đè về nội dung `c2` |",
        "- `--soft` hợp để gộp lại commit hoặc sửa lại lời nhắn.",
        "- **Cảnh báo mất dữ liệu:** `--hard` ghi đè working tree; thay đổi chưa commit bị xoá có thể mất vĩnh viễn. Reflog không cứu được phần chưa commit đó.",
        "### Chọn lệnh theo tình huống",
        "| Sai ở đâu? | Lệnh phù hợp |\n|---|---|\n| Chưa commit | `restore`, chọn đúng vùng cần khôi phục |\n| Commit đã push hoặc người khác đã pull | `revert`, giữ nguyên lịch sử chia sẻ |\n| Commit chỉ local, chưa ai thấy | `reset`, chọn mức phù hợp |",
        "### Reflog: tìm lại commit bị reset",
        "**Reflog** (nhật ký di chuyển con trỏ) ghi lại những chỗ HEAD từng đứng, chỉ trên máy em. Thời hạn giữ mặc định thường được nhắc tới là khoảng 90 ngày; đừng coi đây là bản sao lưu lâu dài.",
        "```text\ngit reflog\n# Tim hash truoc khi reset, roi tao nhanh cuu\ngit branch cuu <hash>",
        "- Ngoài tạo branch `cuu`, em có thể dùng `git reset --hard <hash>` để quay lại commit tìm được, nhưng phải lưu phần chưa commit trước vì lệnh ghi đè working tree.",
        "### Bẫy hay gặp",
        "- **Viết lại lịch sử nhánh người khác đã lấy về:** rebase hoặc reset rồi `push --force` làm lịch sử hai bên phân kỳ. Công việc có thể bị mất hoặc trùng vì đồng nghiệp vẫn giữ commit cũ.",
        "- **Dùng `--force` sau rebase branch cá nhân:** nếu buộc phải đẩy lịch sử đã viết lại, dùng `git push --force-with-lease`. Nó từ chối khi remote có commit mới em chưa thấy, thay vì ghi đè mù quáng.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em chọn lệnh undo theo nơi thay đổi đang nằm và việc lịch sử đã được chia sẻ hay chưa. Restore xử lý file chưa commit, revert tạo commit ngược cho lịch sử đã chia sẻ, còn reset di chuyển branch khi commit vẫn chỉ local. Reset soft giữ staging, mixed bỏ staging nhưng giữ nội dung, hard ghi đè cả working tree nên phải kiểm tra kỹ trước khi chạy. Nếu lỡ reset mất commit, em tìm hash trong reflog rồi tạo branch cứu, nhưng reflog không cứu phần chưa commit đã bị xoá. Em không viết lại lịch sử nhánh chung; với branch cá nhân cần đẩy lại sau rebase, em dùng force-with-lease thay vì force.",
      ],
      board: {
        title: "Reset ba mức và cứu bằng reflog",
        highlight: "reflog",
        chips: ["soft", "mixed", "hard", "reflog"],
        cards: [
          {
            title: "Reset: cùng một lệnh, ba mức",
            diagram: {
              kind: "hub",
              inputs: [
                { label: "reset --soft", mark: "ok" },
                { label: "reset --mixed", mark: "calc" },
                { label: "reset --hard", mark: "minus" },
              ],
              center: "git reset HEAD~1",
              rulesTitle: "Sau reset, thay đổi của c3 ở đâu",
              rules: [
                "soft: đã stage (M )",
                "mixed: còn trong working tree, chưa stage ( M)",
                "hard: biến mất, file về như c2",
              ],
            },
            code: `$ git reset --soft HEAD~1      # log: c2
status: M  f      file: a b c
$ git reset --mixed HEAD~1     # log: c2
status:  M f      file: a b c
$ git reset --hard HEAD~1      # log: c2
status: (sạch)    file: a b`,
            notes: ["Mỗi dòng chạy trong một repo tạm riêng với c1, c2, c3."],
            takeaway: "Càng về hard càng mất nhiều",
          },
          {
            title: "Cứu commit bị reset --hard bằng reflog",
            diagram: {
              kind: "flow",
              steps: ["git reset --hard HEAD~2", "Mất 2 commit khỏi branch", "git reflog tìm hash cũ", "git reset --hard HEAD@{1}"],
              ok: ["Cứu được", "Commit trở lại, file về như cũ"],
              bad: ["Không cứu được", "Thay đổi chưa commit bị hard xoá"],
            },
            code: `$ git reset --hard HEAD~2
$ git log --oneline
048b2c8 c1
$ git reflog
048b2c8 HEAD@{0}: reset: moving to HEAD~2
a70b202 HEAD@{1}: commit: c3 tinh nang quan trong
18d994c HEAD@{2}: commit: c2
048b2c8 HEAD@{3}: commit (initial): c1
$ git reset --hard 'HEAD@{1}'
$ git log --oneline
a70b202 c3 tinh nang quan trong
18d994c c2
048b2c8 c1`,
            takeaway: "Commit hiếm khi mất thật, thay đổi chưa commit thì có",
          },
          {
            title: "Revert: undo mà không sửa lịch sử",
            diagram: { kind: "pipe", from: "commit c3 đã push", via: "git revert", to: "commit mới làm ngược c3", skipped: ["Sửa lịch sử", "push --force"], skippedLabel: "Không cần" },
            code: `$ git revert --no-edit HEAD
$ git log --oneline
32d31ca Revert "c3"
be31628 c3
2e55f1e c2
7b36edc c1`,
            takeaway: "Lịch sử chỉ dài thêm, an toàn cho nhánh chung",
          },
        ],
        conclusion: "**Kết luận:** chưa commit thì restore, đã chia sẻ thì revert, chỉ local thì reset, và reflog là lưới an toàn cho commit.",
      },
      cheat: [
        { name: "git restore f", one: "Bỏ thay đổi chưa commit của file", say: "Restore bỏ thay đổi ở working tree, chưa commit thì không lấy lại được, nên em kiểm tra git diff trước." },
        { name: "git revert", one: "Tạo commit làm ngược, không sửa lịch sử", say: "Commit đã push thì em revert chứ không reset, vì revert chỉ thêm một commit mới và không phá lịch sử của người khác." },
        { name: "git reset --soft / --mixed / --hard", one: "Dịch branch, mức độ động tới staging và working tree tăng dần", say: "Soft giữ thay đổi ở staging, mixed giữ ở working tree, hard xoá luôn. Em chỉ dùng hard khi chắc chắn." },
        { name: "git reflog", one: "Nhật ký mọi chỗ HEAD từng đứng, cứu commit", say: "Lỡ reset mất commit thì em xem reflog tìm hash cũ rồi reset hoặc tạo branch tại đó." },
      ],
      trap: {
        title: "reset rồi push --force trên nhánh chung",
        text: "Reset hoặc rebase nhánh đã push rồi `git push --force` làm lịch sử remote khác với máy của đồng nghiệp. Họ pull thì conflict kỳ lạ hoặc đẩy lại commit cũ. Trên nhánh chung (main, develop) em revert. Trên branch cá nhân chưa ai dựa vào thì dùng `--force-with-lease`.",
      },
      takeaway: {
        title: "Chọn lệnh theo tình huống",
        lines: [
          "Chưa commit: restore. Đã push hoặc chia sẻ: revert. Chỉ local: reset.",
          "reflog cứu commit bị mất, nhưng không cứu thay đổi chưa commit bị reset --hard.",
        ],
      },
      quiz: {
        question: "Commit lỗi đã merge vào `main` và cả nhóm đã pull. Cách undo đúng là gì?",
        options: [
          "`git reset --hard HEAD~1` rồi `push --force`",
          "`git revert <commit>` để thêm một commit làm ngược, rồi push thường",
          "Xoá repo rồi clone lại",
          "`git restore .`",
        ],
        answer: 1,
        explain: "Main là nhánh chung, đã có người lấy về. Revert thêm commit mới nên không phá lịch sử của ai. Reset kèm push --force sẽ làm lịch sử của mọi người lệch nhau.",
      },
    },
    {
      id: "git-branching-strategy",
      title: "Phần 5: Chiến lược nhánh và bài toán chỉ lên một tính năng",
      intro: [
        "**Chiến lược nhánh là quy ước tổ chức các branch và cách đưa code lên môi trường thật, giúp nhóm phối hợp theo nhịp phát hành của sản phẩm.**",
        "Không có một mô hình đúng cho mọi đội. Các mô hình khác nhau ở số nhánh dài hạn và nhịp phát hành.",
        "### Ví dụ: develop có A và B nhưng chỉ A được duyệt",
        "Nhiều người đã merge vào `develop`: A là tính năng của em, B chưa được duyệt. Nếu merge cả `develop` lên **production** (môi trường phục vụ người dùng thật), B cũng lên theo.",
        "```text\ngit switch main\ngit switch -c release/1.1\ngit cherry-pick -x <commit-A>",
        "**Cherry-pick** (chọn áp dụng một commit) trong ví dụ chỉ đưa commit của A lên release branch tạo từ `main`, nơi đang chứa code production. Đây là một trong ba cách xử lý; trước hết hãy phân biệt các mô hình nhánh.",
        "### Git flow: tách nhánh tích hợp và production",
        "```text\ngit switch develop\ngit switch -c feature/a",
        "- Hai nhánh dài hạn là `main` chứa code production và `develop` chứa code tích hợp. Mỗi **release** (đợt phát hành) trên `main` được gắn **tag** (nhãn phiên bản).",
        "- `feature/*` tạo từ `develop` để làm tính năng.",
        "- `release/*` cắt từ `develop` để ổn định code trước khi phát hành.",
        "- `hotfix/*` tạo từ `main` để sửa gấp lỗi production.",
        "### GitHub flow: main luôn sẵn sàng deploy",
        "```text\ngit switch main\ngit switch -c feature/a",
        "Chỉ có `main` là nhánh dài hạn. Mọi thay đổi đi qua branch ngắn rồi PR vào `main`; merge xong thì **deploy** (đưa code lên môi trường chạy).",
        "### Trunk-based: tích hợp vào nhánh chính thường xuyên",
        "```text\ngit switch main\ngit switch -c small-change",
        "**Trunk** (nhánh chính dùng chung) nhận commit thật thường xuyên. Branch chỉ sống vài giờ đến một hai ngày, cần CI tốt và **feature flag** (cờ bật hoặc tắt tính năng) để che phần dở dang (Phần 6).",
        "| Mô hình | Tổ chức và nhịp làm việc | Phù hợp hoặc đánh đổi |\n|---|---|---|\n| Git flow | `main`, `develop` và các nhánh feature, release, hotfix | Hợp sản phẩm phát hành theo phiên bản; nhiều nhánh, nhiều lần merge, dễ trôi lệch |\n| GitHub flow | Branch ngắn, PR vào `main`, merge xong deploy | Đơn giản, hợp web service deploy liên tục |\n| Trunk-based | Tích hợp vào trunk thường xuyên, branch rất ngắn | Cần CI tốt và feature flag cho phần chưa xong |",
        "### Cách 1: release từ main rồi cherry-pick A",
        "- Ví dụ đầu phần chọn chính xác commit của A. Nếu A có nhiều commit, em cần chọn đủ chúng và các commit mà chúng phụ thuộc.",
        "- Cherry-pick tạo **commit mới** có cùng thay đổi nhưng hash khác. `-x` ghi nguồn gốc commit vào lời nhắn.",
        "### Cách 2: release từ develop rồi revert B",
        "```text\ngit switch develop\ngit switch -c release/1.1\ngit revert -m 1 <merge-commit-B>",
        "- Hợp khi B nằm gọn trong một merge commit. Lệnh tạo thay đổi ngược để bỏ B khỏi release.",
        "- Khi muốn đưa B lên về sau, cần revert commit đã revert B.",
        "### Cách 3: đưa cả code lên nhưng tắt B",
        "```text\nb.enabled=false",
        "Feature flag giữ cả A và B trong code production nhưng tắt B bằng cấu hình, không cần chọn lại lịch sử nhánh. Dòng trên minh hoạ cấu hình, ứng dụng phải đọc cờ để quyết định bật tính năng (Phần 6).",
        "| Cách chỉ mở A | Lợi ích | Đánh đổi |\n|---|---|---|\n| Cherry-pick lên release từ `main` | Chọn chính xác commit | Chọn tay dễ sót commit phụ thuộc |\n| Release từ `develop`, revert B | Hợp khi B là merge commit gọn | Muốn B trở lại phải revert cái revert |\n| Feature flag tắt B | Không phải xào nấu nhánh | Code B vẫn lên production, cần cờ điều khiển |",
        "- Sau release, merge `main` về `develop` để lịch sử hai bên khớp lại và không cherry-pick lần nữa.",
        "### Bẫy hay gặp",
        "- **Cắt release từ develop rồi nghĩ chỉ có A:** branch mới mang cả A lẫn B, vì chúng đã có trong `develop`.",
        "- **Chỉ lấy commit mang tên tính năng:** A có thể cần commit phụ thuộc khác; chọn thiếu thì release không đủ code để chạy đúng.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Nếu develop có cả A và B mà chỉ A được duyệt, em không merge nguyên develop lên production. Em có thể cắt release từ main rồi cherry-pick đủ commit của A, hoặc cắt từ develop và revert merge commit của B nếu B nằm gọn trong đó. Cách khác là đưa cả code lên nhưng tắt B bằng feature flag. Cherry-pick tạo commit mới có hash khác, nên em dùng `-x` ghi nguồn và merge main về develop sau release. Em chọn cách theo độ độc lập của tính năng và quy ước nhánh của nhóm.",
      ],
      board: {
        title: "Hai tính năng trên develop, chỉ lên A",
        highlight: "chỉ lên A",
        chips: ["develop", "release", "cherry-pick", "revert"],
        cards: [
          {
            title: "Cherry-pick A lên release cắt từ main",
            diagram: {
              kind: "flow",
              steps: ["develop có A và B", "release/1.1 cắt từ main", "cherry-pick -x commit của A", "Test rồi merge vào main, gắn tag"],
              ok: ["Production chỉ có A", "B vẫn nằm yên trên develop"],
              bad: ["Cắt release từ develop", "B bị kéo lên theo"],
            },
            code: `$ git log --oneline --graph      # trên develop
*   02e7fb7 Merge feature/b
|\\
| * 93a3361 feat(B): tinh nang B
|/
*   a695a92 Merge feature/a
|\\
| * dc5f914 feat(A): tinh nang A
|/
* 48edb79 Release 1.0
$ git switch main; git switch -c release/1.1
$ git cherry-pick -x dc5f914
[release/1.1 1756335] feat(A): tinh nang A
$ ls
a.txt  app.txt                    # chỉ có A, không có b.txt
$ git log --oneline release/1.1..develop
02e7fb7 Merge feature/b
a695a92 Merge feature/a
93a3361 feat(B): tinh nang B
dc5f914 feat(A): tinh nang A`,
            notes: ["Dòng cuối cho thấy develop vẫn có các commit chưa nằm trong release, kể cả commit A gốc, vì cherry-pick tạo commit khác hash (1756335)."],
            takeaway: "Release cắt từ main, chỉ chọn đúng commit",
          },
          {
            title: "Cắt từ develop rồi revert phần chưa muốn",
            diagram: { kind: "pipe", from: "release/1.2 cắt từ develop", via: "git revert -m 1 (merge của B)", to: "release chỉ còn A", skipped: ["Cherry-pick tay"], skippedLabel: "Không cần" },
            code: `$ git switch develop; git switch -c release/1.2
$ git revert --no-edit -m 1 02e7fb7
[release/1.2 9bd3885] Revert "Merge feature/b"
$ ls
a.txt  app.txt                    # b.txt đã bị gỡ`,
            notes: ["`-m 1` chọn cha thứ nhất (nhánh develop) làm dòng chính. Về sau muốn B lên thì phải revert chính commit revert này."],
            takeaway: "Hợp khi B là một merge commit gọn",
          },
          {
            title: "Feature flag: cả hai lên, B bị tắt (minh hoạ, chưa chạy)",
            diagram: { kind: "pipe", from: "A và B đều có trong code", via: "flag b.enabled=false", to: "production chỉ chạy A", skipped: ["Cherry-pick", "Revert"], skippedLabel: "Không cần" },
            code: `// Mã minh hoạ, chưa chạy
@Service
class CheckoutService {
    private final boolean installmentEnabled; // đọc từ cấu hình

    CheckoutService(@Value("\${features.installment.enabled:false}") boolean installmentEnabled) {
        this.installmentEnabled = installmentEnabled;
    }

    Receipt checkout(Order order) {
        if (installmentEnabled) {
            return payInInstallments(order);   // tính năng B, chưa duyệt
        }
        return payInFull(order);               // tính năng A, đang chạy
    }
}`,
            takeaway: "Tách deploy khỏi release bằng cấu hình",
          },
        ],
        conclusion: "**Kết luận:** muốn chỉ lên một tính năng thì hoặc chọn commit (cherry-pick), hoặc gỡ phần thừa (revert), hoặc tắt phần thừa (feature flag). 'Chờ gom hết rồi lên' không phải là câu trả lời.",
      },
      cheat: [
        { name: "Git flow", one: "main, develop, feature, release, hotfix", say: "Git flow có main và develop dài hạn, feature từ develop, release để ổn định, hotfix từ main. Hợp sản phẩm phát hành theo phiên bản, nhưng nặng." },
        { name: "GitHub flow", one: "Chỉ main, branch ngắn, PR rồi deploy", say: "GitHub flow chỉ có main luôn sẵn sàng deploy, mọi thay đổi đi qua branch ngắn và PR. Đơn giản, hợp deploy liên tục." },
        { name: "Trunk-based", one: "Commit thường xuyên vào trunk, dùng feature flag", say: "Trunk-based thì ai cũng tích hợp vào trunk mỗi ngày, phần dở dang giấu sau feature flag, cần CI mạnh." },
        { name: "cherry-pick", one: "Sao chép một commit sang nhánh khác", say: "Cherry-pick áp lại thay đổi của một commit lên nhánh khác dưới dạng commit mới. Em dùng nó để đưa đúng một tính năng vào release." },
      ],
      drill: {
        choices: ["Git flow", "GitHub flow", "Trunk-based"],
        items: [
          { q: "Web app nội bộ, deploy nhiều lần mỗi ngày, mỗi PR nhỏ, chỉ cần một nhánh luôn deploy được", a: "GitHub flow", why: "Một nhánh main sạch, branch ngắn, PR, merge xong deploy là đủ." },
          { q: "Phần mềm phát hành theo phiên bản 1.x, 2.x, phải vá nhiều phiên bản song song", a: "Git flow", why: "Release và hotfix branch cho phép ổn định và vá từng phiên bản." },
          { q: "Đội lớn, CI mạnh, muốn tích hợp liên tục và tránh branch sống lâu, giấu phần chưa xong sau flag", a: "Trunk-based", why: "Tích hợp mỗi ngày giảm conflict, flag cho phép code dở dang lên trunk mà không lộ." },
        ],
        summary: "Phát hành theo phiên bản thì Git flow, deploy liên tục thì GitHub flow hoặc trunk-based.",
      },
      trap: {
        title: "Cắt release từ develop rồi mong B không lên",
        text: "Release branch cắt từ `develop` mang theo mọi thứ develop đang có, kể cả tính năng chưa duyệt. Muốn chỉ lên A thì cắt từ `main` rồi chọn đúng commit, hoặc gỡ B bằng revert, hoặc tắt B bằng flag. Cherry-pick còn có thể sót commit phụ thuộc (A cần một hàm tiện ích nằm trong commit khác), nên phải test release.",
      },
      takeaway: {
        title: "Chỉ lên một tính năng",
        lines: [
          "Ba cách: cherry-pick lên release cắt từ main, revert phần chưa muốn, hoặc feature flag.",
          "Cherry-pick tạo commit mới, nhớ merge main về develop sau release.",
        ],
      },
      quiz: {
        question: "Develop có A (đã duyệt) và B (chưa duyệt). Cách nào đưa A lên production mà không đem B theo?",
        options: [
          "Merge cả develop vào main rồi hy vọng",
          "Cắt `release` từ main rồi `cherry-pick` các commit của A (hoặc gỡ B bằng revert, hoặc tắt B bằng feature flag)",
          "Đợi B xong rồi lên cùng",
          "Xoá develop",
        ],
        answer: 1,
        explain: "Merge cả develop mang B theo. Cherry-pick chọn đúng commit, revert gỡ phần thừa, flag tắt phần thừa. Đợi B xong rồi lên cùng thì A bị trễ vì B, trong khi cherry-pick, revert hoặc flag cho phép đưa A lên đúng hạn.",
      },
    },
    {
      id: "git-trunk-agile",
      senior: true,
      title: "Phần 6: Trunk-based, feature flag, CI/CD, rollback và Agile",
      intro: [
        "**Trunk-based kết hợp feature flag và CI/CD giúp nhóm tích hợp code thường xuyên nhưng chỉ mở tính năng cho người dùng khi đã sẵn sàng.**",
        "### Ví dụ: code B đã lên nhưng người dùng chưa dùng được",
        "```text\nb.enabled=false",
        "Đây là cấu hình minh hoạ cho feature flag của B, ứng dụng phải đọc cờ để bật hoặc tắt tính năng. Code B có thể đã deploy từ lâu nhưng vẫn bị tắt; đến ngày **go-live** (mở cho người dùng thật), nhóm bật cờ mà không cần đổi nhánh.",
        "### Tách deploy khỏi release",
        "Bài toán chọn riêng tính năng bắt nguồn từ việc gắn chặt deploy với release. Tách hai việc giúp nhóm không phải chọn lại code bằng nhánh mỗi lần muốn mở tính năng (Phần 5).",
        "| Việc | Nghĩa là gì? | Ai quyết định theo mục đích nào? |\n|---|---|---|\n| **Deploy** (triển khai code) | Đưa code lên production | Việc kỹ thuật |\n| **Release** (mở tính năng) | Cho người dùng thật dùng được tính năng | Quyết định kinh doanh |",
        "- Feature flag có thể giúp **rollback** (quay lại trạng thái an toàn) bằng cách tắt tính năng trong vài giây, không cần build lại.",
        "- Flag cũ phải được dọn, nếu không sẽ thành **nợ kỹ thuật** (chi phí bảo trì để lại cho sau này).",
        "- Code có hai đường bật và tắt, cần test cả hai.",
        "### CI/CD giữ nhánh chính sẵn sàng",
        "- **CI** (tích hợp liên tục) build và chạy test mọi PR để `main` luôn xanh, tức là qua các kiểm tra. Đây là điều kiện giúp trunk-based khả thi.",
        "- **CD** (tự động chuyển giao hoặc triển khai bản build) tự động đưa bản build lên môi trường.",
        "- Release nhỏ và thường xuyên giúp mỗi lần ít rủi ro, dễ tìm thay đổi gây lỗi và rollback đơn giản hơn.",
        "### Ba hướng rollback",
        "| Cách | Khi dùng hoặc điều kiện |\n|---|---|\n| Tắt feature flag | Nhanh nhất khi có thể cô lập lỗi bằng cờ |\n| Deploy lại bản build trước | An toàn nếu không có thay đổi database không tương thích |\n| `git revert` rồi deploy | Khi lỗi nằm trong code |",
        "- **Schema** (cấu trúc database) cần được thiết kế tương thích hai chiều khi thay đổi. Code cũ phải chạy được với schema mới nếu rollback.",
        "### Agile: giao phần dùng được rồi nhận phản hồi",
        "**Agile** (cách làm thích ứng theo phản hồi) là giao từng phần nhỏ chạy được theo vòng ngắn rồi điều chỉnh, thay vì đợi làm hết yêu cầu mới giao một lần.",
        "| Điểm so sánh | Agile | **Waterfall** (cách làm tuần tự) |\n|---|---|---|\n| Cách làm | Giao phần nhỏ dùng được, nhận phản hồi, điều chỉnh | Phân tích, thiết kế, code, test rồi giao theo thứ tự |\n| Lúc phát hiện sai | Qua các vòng phản hồi ngắn | Dễ tới cuối mới phát hiện |\n| Dấu hiệu nhận biết | Có phần dùng được và đổi việc theo phản hồi | Chưa có phần dùng được tới cuối, các tính năng chờ nhau, phản hồi sau go-live |",
        "- **Backlog** (danh sách việc cần làm) có thể đổi theo phản hồi. **Increment** (phần sản phẩm hoàn thành và dùng được) cho thấy nhóm đã giao được gì trong mỗi vòng.",
        "- Lịch release không quyết định đội có Agile hay không. Hãy đánh giá vòng phản hồi, khả năng đổi backlog và increment dùng được, không chỉ đếm lần lên production.",
        "- Ví dụ: đội demo phần chạy được mỗi hai tuần và đổi backlog theo phản hồi, nhưng chỉ phát hành production mỗi tháng sau phê duyệt vì quy định hoặc kiểm toán. Đội đó vẫn Agile.",
        "### Scrum: tổ chức vòng làm việc ngắn",
        "**Scrum** (khung làm việc Agile) tổ chức công việc theo **sprint** (vòng làm việc cố định) và tiêu chí hoàn thành chung.",
        "- **Product backlog** (danh sách việc của sản phẩm) được xếp theo độ ưu tiên, do **Product Owner** (người chịu trách nhiệm về ưu tiên sản phẩm) giữ.",
        "- Sprint thường dài 1 đến 4 tuần, kết thúc bằng một bản chạy được.",
        "| Buổi | Mục đích |\n|---|---|\n| **Sprint planning** (lập kế hoạch sprint) | Chọn việc cho sprint |\n| **Daily standup** (trao đổi ngắn hằng ngày) | Cập nhật ngắn mỗi ngày |\n| **Sprint review** (xem kết quả sprint) | Cho các bên xem kết quả |\n| **Retrospective** (nhìn lại cách làm) | Tìm cách cải thiện cách làm việc |",
        "- **Definition of Done (DoD)** (tiêu chí hoàn thành) là điều cả đội thống nhất, ví dụ code đã review, test qua, merge vào `main` và deploy được. Chưa đạt DoD thì chưa được tính là xong.",
        "- Mỗi sprint giao phần chạy được. Tính năng chưa sẵn sàng thì để sau feature flag hoặc chưa merge.",
        "### Bẫy hay gặp",
        "- **Có sprint là đủ Agile:** nếu mọi tính năng vẫn chờ nhau tới cuối và chỉ nhận phản hồi sau go-live, cách làm vẫn mang dấu hiệu waterfall.",
        "- **Rollback code mà quên database:** bản build cũ không an toàn nếu schema mới không tương thích với nó.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Với bài toán chỉ mở tính năng của em, gốc vấn đề là develop đã trộn nhiều tính năng và nhóm đang gắn deploy với release. Em cân nhắc ba cách: cherry-pick lên release từ main thì phải chọn đủ commit phụ thuộc; revert phần chưa muốn lên thì sau này cần revert cái revert; feature flag thì cần test hai đường và dọn cờ cũ. Em ưu tiên feature flag nếu đội có hạ tầng đó, còn không thì cắt release từ main rồi cherry-pick. Về lâu dài, em dùng PR nhỏ, release thường xuyên và CI/CD để giảm rủi ro, đồng thời chuẩn bị rollback bằng tắt cờ, deploy bản trước hoặc revert rồi deploy. Thay đổi schema phải tương thích để code cũ vẫn chạy khi rollback.",
        "> Agile là giao phần nhỏ dùng được theo vòng ngắn và điều chỉnh theo phản hồi, còn waterfall đi tuần tự và thường phát hiện sai ở cuối. Em đánh giá qua vòng phản hồi, việc đổi backlog và increment dùng được, không chỉ lịch lên production. Đội demo mỗi hai tuần nhưng chỉ phát hành mỗi tháng vì quy định vẫn có thể Agile. Với Scrum, mỗi sprint cần có bản chạy được và đạt Definition of Done đã thống nhất.",
      ],
      cheat: [
        { name: "Deploy khác release", one: "Deploy là đưa code lên, release là cho người dùng dùng", say: "Em tách deploy với release bằng feature flag: code lên production trước, bật cho người dùng khi sẵn sàng, và rollback bằng cách tắt flag." },
        { name: "Feature flag", one: "Bật hoặc tắt tính năng bằng cấu hình", say: "Feature flag cho em đưa code dở dang lên trunk mà không lộ, và rollback trong vài giây. Đổi lại phải dọn flag cũ và test cả hai đường." },
        { name: "Definition of Done", one: "Tiêu chí chung để coi việc là xong", say: "DoD là cam kết của đội, ví dụ đã review, test qua, merge, deploy được. Chưa đạt thì chưa xong." },
        { name: "Agile so với waterfall", one: "Giao từng phần dùng được và điều chỉnh theo phản hồi; lịch lên production chỉ là một tín hiệu", say: "Waterfall phát hiện sai ở cuối. Agile giao phần dùng được theo sprint, nhận phản hồi và đổi backlog. Lịch phát hành production theo tháng vì quy định vẫn có thể là Agile nếu đội demo và điều chỉnh mỗi hai tuần." },
      ],
      predict: {
        question: "Đội gom tất cả tính năng của quý rồi lên production một lần, và lần nào cũng có sự cố lớn. Nguyên nhân gốc thường là gì?",
        options: [
          "Dev viết code kém",
          "Một lần đổi quá nhiều thứ cùng lúc nên rủi ro dồn lại, khó biết thay đổi nào gây lỗi và khó rollback",
          "Production quá chậm",
          "Git bị lỗi",
        ],
        answer: 1,
        explain: "Batch càng lớn thì rủi ro mỗi lần càng cao và chẩn đoán càng khó. Release nhỏ, thường xuyên với CI/CD và feature flag làm mỗi lần ít thay đổi nên dễ kiểm soát.",
      },
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Tách deploy khỏi release bằng feature flag, release nhỏ thường xuyên, thì không cần xào nấu nhánh để chọn tính năng.",
          "Gom thay đổi lớn rồi lên một lần dồn rủi ro vào một ngày. Agile đánh giá qua vòng phản hồi, đổi backlog và phần dùng được mỗi sprint, không chỉ qua lịch lên production.",
        ],
      },
      quiz: {
        question: "Lợi ích chính của feature flag trong tình huống 'chỉ lên tính năng A' là gì?",
        options: [
          "Không cần test nữa",
          "Code của B đã deploy nhưng tắt, go-live chỉ cần bật flag và rollback bằng cách tắt flag, không cần xào nấu nhánh",
          "Làm code chạy nhanh hơn",
          "Thay thế hoàn toàn Git",
        ],
        answer: 1,
        explain: "Flag tách deploy khỏi release. Bật hoặc tắt trong vài giây, không build lại. Cái giá là phải dọn flag cũ và test cả hai đường code.",
      },
    },
  ],
  modelAnswer:
    "Em hình dung Git theo ba nơi là working tree, staging và repository, và branch chỉ là con trỏ vào một commit. Khi làm nhóm em tạo branch ngắn, mở PR nhỏ để review, cập nhật branch bằng rebase khi nó chỉ mình em dùng, và nhập PR bằng squash hoặc merge theo quy ước của nhóm. Gặp conflict em đọc hai phía, hiểu ý định rồi mới sửa, chạy test rồi commit. Về undo, chưa commit thì restore, đã push thì revert để không phá lịch sử, còn reset chỉ dùng ở local, và nếu lỡ mất commit thì reflog cứu được. Em không rebase hay force push nhánh chung. Nếu develop có nhiều tính năng mà go-live chỉ muốn tính năng của em thì em cắt release từ main rồi cherry-pick đúng commit, hoặc revert phần chưa muốn, hoặc tốt nhất là dùng feature flag để deploy khác release và rollback bằng cách tắt flag. Về lâu dài em ủng hộ release nhỏ, thường xuyên theo Agile, vì gom nhiều thay đổi rồi lên một lần dồn rủi ro vào một ngày. Em đánh giá Agile qua phần dùng được mỗi sprint và việc đổi backlog theo phản hồi, không chỉ qua lịch lên production.",
  cards: [
    { q: "Working tree, staging, repository khác nhau thế nào?", a: "Working tree là file thật đang sửa. Staging là danh sách thay đổi chọn cho commit kế. Repository là lịch sử commit." },
    { q: "Branch và HEAD là gì?", a: "Branch là con trỏ có tên vào một commit. HEAD là con trỏ cho biết em đang đứng ở đâu, thường trỏ vào một branch." },
    { q: "Merge, rebase, squash khác nhau thế nào?", a: "Merge tạo merge commit và giữ lịch sử thật. Rebase viết lại commit cho thẳng hàng (hash đổi). Squash gộp cả branch thành một commit." },
    { q: "Vì sao không rebase nhánh đã chia sẻ?", a: "Rebase đổi hash commit. Người khác còn commit cũ nên lịch sử phân kỳ, gây conflict và có thể mất việc." },
    { q: "Cách đọc dấu conflict?", a: "Giữa <<<<<<< HEAD và ======= là bản nhánh hiện tại, giữa ======= và >>>>>>> là bản nhánh nhập vào. Sửa, xoá dấu, test, add rồi commit." },
    { q: "restore, revert, reset khác nhau thế nào?", a: "Restore bỏ thay đổi chưa commit. Revert thêm commit làm ngược, an toàn cho nhánh chung. Reset dịch con trỏ branch, sửa lịch sử." },
    { q: "reset --soft, --mixed, --hard?", a: "Soft giữ thay đổi ở staging, mixed giữ ở working tree nhưng chưa stage, hard xoá cả working tree." },
    { q: "reflog dùng để làm gì?", a: "Ghi mọi chỗ HEAD từng đứng trên máy em, dùng tìm hash cũ để cứu commit lỡ reset hay xoá branch." },
    { q: "Git flow, GitHub flow, trunk-based?", a: "Git flow: main, develop, feature, release, hotfix. GitHub flow: main và branch ngắn kèm PR. Trunk-based: commit vào trunk thường xuyên, dùng feature flag." },
    { q: "Develop có nhiều tính năng, chỉ muốn lên một tính năng?", a: "Cắt release từ main rồi cherry-pick commit của tính năng đó, hoặc revert phần chưa muốn, hoặc tắt phần chưa muốn bằng feature flag." },
    { q: "Deploy khác release thế nào?", a: "Deploy là đưa code lên production. Release là cho người dùng dùng. Feature flag tách hai việc, rollback bằng cách tắt flag." },
    { q: "Agile khác waterfall ra sao?", a: "Waterfall làm hết rồi giao một lần ở cuối. Agile giao phần dùng được theo sprint, nhận phản hồi và đổi backlog. Lịch lên production theo tháng vẫn có thể là Agile nếu đội demo và điều chỉnh đều." },
  ],
};
