# Review khóa Behavioral: star-story, behavioral, git-agile, ai-assisted-dev, real-interviews

Phạm vi: `interactive-lessons/web/src/data/lessons/{star-story,behavioral,git-agile,ai-assisted-dev,real-interviews}.ts`, đọc toàn bộ theo thứ tự trong `course.ts` (course id `behavioral`). Đối chiếu `docs/lesson-presentation-guide.md`.

## Wrong

Không ghi nhận. Các khẳng định kỹ thuật đã kiểm đều đúng: thời gian báo trước theo Bộ luật Lao động 2019 (điều 35: 45 ngày không xác định thời hạn, 30 ngày hợp đồng 12–36 tháng, `behavioral.ts:554`); disagree and commit thuộc Leadership Principles của Amazon (`behavioral.ts:292`); các lệnh git và output minh họa (`git-agile.ts` phần 1–5, tác giả ghi đã chạy trên git 2.39.5 và đánh dấu riêng snippet feature flag "chưa chạy" ở `git-agile.ts:449`); mô tả MCP (JSON-RPC 2.0, stdio, Streamable HTTP, tools/resources/prompts, Anthropic công bố cuối 2024, `ai-assisted-dev.ts:221-232`); giải thích context window (`ai-assisted-dev.ts:280-284`); các dàn ý kỹ thuật trong `real-interviews.ts` (index prefix `real-interviews.ts:234`, VACUUM `:235`, SET/HSET `:236`, ack RabbitMQ + idempotent `:233`, refresh token `:239`) đều chính xác.

## Misleading

1. `interactive-lessons/web/src/data/lessons/star-story.ts:128`: "Ba bài lab trong khoá này là **Lab 5: Transaction Bugs**, **Lab 6: N+1, Locking & Index** và **Lab 7: JWT, Cache & Tests**." Sai cấu trúc khóa: mỗi nhóm trong `course.ts` là một trang khóa riêng (comment tại `course.ts:98`), và Lab 5–7 nằm ở course `labs` (`course.ts:288` trở đi), không phải course `behavioral`. Hệ quả: học viên đang học Behavioral sẽ tìm Lab 5–7 trong chính khóa này và không thấy. Sửa: đổi thành "Ba bài lab trong khóa Labs là ..." kèm link `[Lab 5](?bai=lab-tx-bugs)`, `[Lab 6](?bai=lab-jpa-perf)`, `[Lab 7](?bai=lab-jwt-cache-tests)` (cả ba slug đã tồn tại trong `lessons`).

## Interview gap

1. `star-story.ts` (toàn bài): thiếu câu mở kinh điển "Tell me about yourself" / "Giới thiệu về bản thân". Bài dạy giới thiệu **dự án** 1–2 phút (`star-story.ts:29-50`) và checklist có nhắc "giới thiệu bản thân 1 phút" (`star-story.ts:167`) nhưng không dạy cấu trúc trả lời 60–90 giây (present-past-future: hiện tại → kinh nghiệm liên quan → vì sao phù hợp vị trí). Đây là câu gần như luôn mở đầu mọi buổi phỏng vấn. Sửa: thêm một phần ngắn hoặc mở rộng Phần 1 với khung "hiện tại, một hai kinh nghiệm chứng minh, điều muốn ở công việc mới".
2. `star-story.ts`, `behavioral.ts` (toàn bài): không có câu "Why should we hire you?" và "Where do you see yourself in 5 years?". Hai câu này xuất hiện thường xuyên ở vòng HR và final round; bài chỉ dạy "vì sao nghỉ việc" và câu hỏi ngược. Sửa: thêm một dòng trong cheat của Phần 5 (`behavioral.ts:517-523`) hoặc Phần 5 của star-story: trả lời "why hire" bằng 2–3 bằng chứng cụ thể từ ngân hàng câu chuyện, "5 years" hướng về chiều sâu kỹ thuật chứ không phải chức danh.
3. `real-interviews.ts` / toàn khóa Behavioral: không đề cập take-home assignment và live coding, hai hình thức rất phổ biến trong phỏng vấn backend (đặc biệt công ty product và outsourcing). Không bài nào hướng dẫn cách trình bày/quyết định làm take-home (phạm vi, thời gian, khi nào hỏi lại) hay cách giữ bình tĩnh trong live coding. Sửa: thêm một mục ngắn (có thể trong `real-interviews.ts` như "kiểu buổi thứ tư") nêu cách xử lý: làm đúng phạm vi được giao, ghi chú quyết định, và với live coding thì nói to suy luận.

## Unclear

1. `star-story.ts:80`: intro viết "Bấm để xem **khung câu mở đầu**" nhưng widget `cheat` bên dưới (`star-story.ts:83-92`, widgetTitle "Tám chủ đề: họ tìm gì, tránh gì") hiển thị "họ tìm gì, tránh gì" cộng một câu trả lời mẫu đầy đủ (`say`), không phải "khung câu mở đầu". Học viên bấm vào sẽ thấy nội dung khác lời hứa. Sửa: đổi câu dẫn thành "Bấm từng chủ đề để xem họ tìm gì, cần tránh gì, và một câu trả lời mẫu".
2. `real-interviews.ts:161`: `say` kết thúc bằng "Học: `?bai=git-agile`." đặt trong backtick nên `RichText` render thành inline code, không phải link (regex link chỉ nhận dạng `[text](?...)`, `components/rich-text.tsx:15`). Cùng bài ở dòng 160 đã dùng đúng dạng `[bài Git và Agile](?bai=git-agile)`. Sửa: đổi thành "Học: [bài Git và Agile](?bai=git-agile)." hoặc bỏ phần lặp vì dòng trên đã link.

## Style

Không ghi nhận ngoài hai điểm định dạng đã liệt kê ở Unclear. Không có em dash; các dấu "–" chỉ nằm trong khoảng số ("1–2 phút", "2–3 câu") là cách dùng chuẩn. Các chỗ dễ gây hiểu nhầm đã được hedge đúng ("khoảng", "theo dashboard", "minh hoạ, chưa chạy" ở `git-agile.ts:449`, `ai-assisted-dev.ts:105`).

## Coverage checklist

Đã đọc toàn bộ, theo thứ tự `course.ts` (course `behavioral`):

1. `star-story`: đọc hết 5 phần + modelAnswer + openingQuiz. Phát hiện: Misleading 1, Interview gap 1–2, Unclear 1.
2. `behavioral`: đọc hết 6 phần + parts + modelAnswer + cards. Không phát hiện finding; nội dung chặt, quiz chỉ hỏi điều đã dạy, cheat/drill/board đều có lead-in.
3. `git-agile`: đọc hết 6 phần + modelAnswer + cards. Không phát hiện finding; các ví dụ git có output thật và ghi phiên bản.
4. `ai-assisted-dev`: đọc hết 6 phần + modelAnswer + cards. Không phát hiện finding; mô tả MCP và context window chính xác, có hedge phù hợp.
5. `real-interviews`: đọc hết 5 phần + modelAnswer + cards. Phát hiện: Unclear 2 (link chết dòng 161); phần còn lại tốt, có hedge "không phải thống kê".

## Rewrite vs small edits

Không bài nào cần rewrite. Cả 5 bài đều đủ cấu trúc theo presentation guide (bridge/problem-first ở mức chấp nhận được với dạng cheat/drill/board, predict đặt đúng chỗ, takeaway/trap/quiz đầy đủ). Mọi finding đều sửa được bằng chỉnh sửa nhỏ: đổi một câu dẫn, sửa một link, thêm 1–2 đoạn ngắn cho interview gap.

## Open questions

1. `star-story.ts:128` viết "trong khoá này": nếu ý đồ là cả nền tảng tính là một khóa thì chỉ cần đổi chữ "khóa Labs"; nếu mỗi course là một khóa riêng (theo `course.ts`) thì bắt buộc sửa kèm link.
2. `real-interviews.ts` tự nhận "ba buổi phỏng vấn backend có thật, đã ẩn danh": không kiểm chứng được từ repo; nếu là câu chuyện dựng lại để minh họa thì nên ghi rõ để tránh kỳ vọng sai.
3. Interview gap về take-home/live coding: cần xác nhận có nằm trong phạm vi mong muốn của khóa Behavioral hay thuộc khóa khác (ví dụ system-design hoặc labs).
