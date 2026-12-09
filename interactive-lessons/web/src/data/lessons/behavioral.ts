import timeline from "../timelines/behavioral.json";
import type { Lesson, Scene } from "../types";

// Soft-skills lesson that continues "Project Story & STAR" (star-story.ts): that lesson teaches the STAR shape and the eight
// common topics; this one covers how the round is scored, conflict, failure, ownership, sensitive questions and English
// phrases. No company names, figures or outcomes are claimed as real; the sample answers are templates to fill with your own
// facts. Labour-law notes refer to Vietnam's Labour Code 2019 (notice periods in article 35).
export const behavioral: Lesson = {
  slug: "behavioral",
  crumb: "Behavioral nâng cao",
  videoDir: "/videos/behavioral",
  videoVersion: "dd2fdf15",
  scenes: timeline as Scene[],
  title: "Behavioral nâng cao: xung đột, thất bại, ownership và câu hỏi khó",
  subtitle:
    "Interviewer thật sự chấm gì, câu trả lời 2 phút, ngân hàng 6 đến 8 câu chuyện, xử lý xung đột và disagree and commit, kể thất bại thật, ownership đo bằng số, câu hỏi nhạy cảm (nghỉ việc, gap, điểm yếu, lương, offer khác), câu hỏi ngược theo vòng và mẫu câu tiếng Anh.",
  openingQuiz: {
    question: "Interviewer hỏi \"Kể về một lần em bất đồng với leader\". Họ đang chấm điều gì là chính?",
    options: [
      "Ai đúng ai sai trong chuyện đó",
      "Cách em đưa ra quan điểm bằng dữ liệu, lắng nghe, và hành xử sau khi quyết định đã chốt",
      "Em có dám cãi sếp không",
      "Em có nhớ chi tiết kỹ thuật không",
    ],
    answer: 1,
    explain:
      "Câu hỏi về xung đột đo cách em hợp tác khi không đồng ý: nói bằng dữ liệu, tôn trọng người kia, và khi team đã chốt thì làm hết sức (disagree and commit). Ai thắng không quan trọng (Phần 2).",
  },
  roadmap: [
    "Chặng 1: interviewer chấm gì, câu trả lời 2 phút, ngân hàng câu chuyện tái dùng.",
    "Chặng 2: ba loại câu khó nhất: xung đột, thất bại, ownership và impact đo bằng số.",
    "Chặng 3: câu hỏi nhạy cảm (nghỉ việc, gap, điểm yếu, lương, offer), câu hỏi ngược theo vòng và mẫu câu tiếng Anh.",
  ],
  sections: [
    {
      id: "what-graded",
      scene: "what-graded",
      title: "Phần 1: Interviewer thật sự chấm gì",
      intro: [
        "**Phỏng vấn behavioral (phỏng vấn về cách em xử lý tình huống thật) dùng câu chuyện đã trải qua để đánh giá cách em làm việc, không chỉ cách em kể chuyện.**",
        "Bài Project Story & STAR đã có khung kể chuyện. Kể đúng khung vẫn có thể trượt nếu thiếu tín hiệu mà interviewer (người phỏng vấn) cần chấm.",
        "### Ví dụ: tách phần của em khỏi phần của team",
        "- **Chưa rõ đóng góp:** \"Team em đã xử lý vấn đề.\"",
        "- **Rõ đóng góp:** \"Em nhận phần tìm nguyên nhân và đề xuất cách sửa; team cùng triển khai.\" Chỉ dùng khi đúng việc em đã làm.",
        "### Năm tiêu chí hay gặp",
        "| Tiêu chí | Điều interviewer muốn biết |\n|---|---|\n| Ownership (tinh thần làm chủ vấn đề) | Em có nhận trách nhiệm hay dừng ở \"không phải task của em\"? |\n| Collaboration (khả năng phối hợp) | Em làm việc với người khác thế nào, nhất là khi bất đồng? |\n| Learning (khả năng học và thay đổi) | Sau sai lầm hoặc việc mới, em học gì và đổi cách làm ra sao? |\n| Impact (tác động tạo ra) | Việc em làm tạo khác biệt gì, có đo được không? |\n| Communication (khả năng truyền đạt) | Em có nói ý chính trước, kể mạch lạc và dừng đúng lúc không? |",
        "- Công ty nước ngoài và công ty product (làm sản phẩm) lớn thường có phiếu chấm với tiêu chí cố định. Mỗi câu hỏi nhắm vào một hoặc hai tiêu chí.",
        "- Công ty outsource (làm dự án cho khách hàng) hoặc công ty Việt nhỏ ít khi có phiếu chính thức, nhưng người phỏng vấn vẫn để ý những tín hiệu đó.",
        "- Phân biệt \"em\" và \"team em\" là tín hiệu xuyên suốt cả năm tiêu chí. Interviewer cần biết chính em làm gì.",
        "Bấm từng dòng bên dưới để xem câu có thể nói cho từng tiêu chí.",
        "### Bẫy hay gặp",
        "- **Chỉ nói \"team em\":** interviewer không tách được đóng góp của em để chấm. Nói \"em\" cho phần của em, \"team\" cho phần của team.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em sẽ kể một tình huống thật và nói rõ phần em làm. Em giải thích cách phối hợp, lý do chọn cách xử lý và kết quả có thể kiểm chứng. Nếu có sai lầm hoặc điều mới, em nói rõ mình đã học gì và thay đổi ra sao. Em mở bằng ý chính, rồi kể đủ chi tiết để anh chị hỏi sâu thêm.",
      ],
      widgetTitle: "Năm tiêu chí và tín hiệu họ tìm",
      cheat: [
        { name: "Ownership", one: "Tín hiệu tốt: tự nhận việc, theo tới cùng. Tín hiệu xấu: \"chuyện đó không phải phần em\".", say: "Không ai được giao việc này, nhưng nó chặn release, nên em nhận, báo leader là em đang xử lý, và theo tới khi đóng ticket." },
        { name: "Collaboration", one: "Tín hiệu tốt: hiểu lý do của người kia, dùng dữ liệu. Tín hiệu xấu: kể đồng nghiệp như phản diện.", say: "Em hỏi anh ấy lo ngại điều gì trước, rồi hai bên thống nhất một tiêu chí đo để chọn." },
        { name: "Learning", one: "Tín hiệu tốt: bài học thành hành động cụ thể. Tín hiệu xấu: \"em rút kinh nghiệm\" mà không nói rút gì.", say: "Sau lần đó em thêm bước kiểm tra vào checklist release, và từ đó lỗi kiểu này không lặp lại." },
        { name: "Impact", one: "Tín hiệu tốt: số trước và sau, có nguồn đo. Tín hiệu xấu: \"nhanh hơn nhiều\", \"khách rất hài lòng\".", say: "Theo dashboard, thời gian xử lý batch giảm từ khoảng X xuống Y, nên team ops không còn phải chạy tay buổi sáng." },
        { name: "Communication", one: "Tín hiệu tốt: câu kết luận đầu tiên, chi tiết sau. Tín hiệu xấu: kể từ đầu dự án, năm phút chưa vào ý.", say: "Tóm lại là em đã giảm lỗi thanh toán trùng. Em kể ngắn bối cảnh rồi đi vào cách em làm nhé." },
      ],
      takeaway: {
        lines: [
          "Mỗi câu behavioral nhắm vào một hai tiêu chí. Trước khi trả lời, tự hỏi: câu này đang đo **ownership, collaboration, learning, impact hay communication**?",
          "Nói \"em\" cho phần của em, \"team\" cho phần của team. Interviewer chỉ chấm được phần của em.",
        ],
      },
      quiz: {
        question: "Câu trả lời \"Team em đã tối ưu API, giảm thời gian phản hồi rất nhiều\" yếu nhất ở hai tiêu chí nào?",
        options: [
          "Collaboration và Learning",
          "Ownership (không rõ phần của em) và Impact (không có số)",
          "Communication và Collaboration",
          "Không yếu, vì kết quả tốt",
        ],
        answer: 1,
        explain:
          "\"Team em\" che mất phần em làm, nên interviewer không chấm được ownership. \"Rất nhiều\" không phải số đo, nên impact không kiểm chứng được. Sửa: \"Em tìm ra truy vấn chậm và thêm index, p95 giảm từ khoảng X xuống Y theo Grafana\".",
      },
      parts: [
        {
          id: "two-minute",
          title: "Câu trả lời 2 phút",
          intro: [
            "**Câu trả lời behavioral khoảng 1,5 đến 2 phút giúp em nói đủ việc đã làm mà vẫn để interviewer có thời gian hỏi sâu.**",
            "### Ví dụ: mở bằng kết luận, không kể từ đầu dự án",
            "- **Mở lan man:** kể lịch sử dự án rồi mới đến vấn đề.",
            "- **Mở có hướng:** \"Em đã phát hiện và sửa lỗi trừ tiền hai lần; sau đó lỗi này không lặp lại.\" Chỉ dùng khi đúng chuyện thật và kết quả em đã kiểm chứng.",
            "### Năm nhịp để người nghe theo kịp",
            "Khác với STAR thuần, mở bằng **headline** (câu tóm tắt chuyện và kết quả) trước khi kể chi tiết.",
            "| Nhịp | Thời gian gợi ý | Nội dung |\n|---|---|---|\n| Headline | Khoảng 10 giây | Một câu tóm chuyện và kết quả |\n| Bối cảnh và nhiệm vụ | Khoảng 20 giây | Đủ để hiểu vấn đề, không kể lịch sử dự án |\n| Action (hành động) | Khoảng 60 giây | Hai hoặc ba bước em làm, lý do từng bước và phương án đã cân nhắc |\n| Result (kết quả) | Khoảng 15 giây | Số đo được, hoặc kết quả thật nếu không có số |\n| Learning (bài học và thay đổi) | Khoảng 15 giây | Từ sau đó em làm khác điều gì |",
            "- Quá ngắn dễ thiếu Action. Quá dài khiến interviewer mất mạch và hết giờ cho câu sau.",
            "- Nếu muốn hỏi xoáy, interviewer sẽ hỏi tiếp. Không cần đưa hết chi tiết vào lượt kể đầu.",
            "### Bẫy hay gặp",
            "- **Nói thêm để lấp khoảng trống:** kết bằng câu ngắn như \"Đó là cách em xử lý\" rồi dừng. Im lặng sau câu kết là bình thường.",
          ],
          board: {
            title: "Câu trả lời 2 phút theo năm nhịp",
            highlight: "2 phút",
            chips: ["Headline", "Bối cảnh", "Action", "Result", "Learning"],
            cards: [
              {
                title: "Thứ tự nói",
                diagram: {
                  kind: "flow",
                  steps: [
                    "Headline: một câu kết luận",
                    "Bối cảnh và nhiệm vụ: 20 giây",
                    "Action: 2 đến 3 bước, mỗi bước một lý do",
                    "Result: số đo được",
                    "Learning: em làm khác gì từ đó",
                  ],
                  ok: ["Dừng đúng lúc", "Interviewer hỏi xoáy vào chỗ họ quan tâm"],
                  bad: ["Kể lan man", "Hết 5 phút vẫn chưa tới Action"],
                },
                notes: [
                  "Headline mẫu: \"Đây là lần em phát hiện và sửa lỗi trừ tiền hai lần trên production, sau đó lỗi đó không lặp lại.\"",
                  "Luyện bằng cách nói to và bấm giờ. Ghi âm một lần, nghe lại, cắt mọi câu không phục vụ Action.",
                ],
                takeaway: "Kết luận trước, chi tiết sau, dừng ở 2 phút",
              },
            ],
            conclusion: "**Kết luận:** headline giúp người nghe theo kịp, Action chiếm phần lớn thời gian, và câu kết ngắn trả quyền hỏi lại cho interviewer.",
          },
          quiz: {
            question: "Vì sao nên mở câu trả lời bằng một câu headline thay vì kể bối cảnh ngay?",
            options: [
              "Để câu trả lời dài hơn",
              "Người nghe biết ngay câu chuyện đi về đâu và kết quả là gì, nên theo được phần chi tiết",
              "Vì STAR bắt buộc như vậy",
              "Để tránh nói về Action",
            ],
            answer: 1,
            explain:
              "Interviewer vừa nghe vừa ghi chép. Biết trước kết luận thì họ hiểu từng bước Action phục vụ điều gì. Nếu bị cắt ngang giữa chừng, ý chính cũng đã được nói.",
          },
        },
        {
          id: "story-bank",
          title: "Ngân hàng câu chuyện: 6 đến 8 chuyện cho mọi câu hỏi",
          intro: [
            "**Ngân hàng câu chuyện là bộ 6 đến 8 chuyện thật, mỗi chuyện có nhiều khía cạnh để em chọn đúng điểm nhấn cho từng câu hỏi.**",
            "Có hàng trăm câu behavioral nhưng chỉ khoảng mười chủ đề. Chuẩn bị theo chuyện thay vì viết một câu trả lời riêng cho từng câu hỏi.",
            "### Ví dụ: ghi một dòng cho mỗi chuyện",
            "Ghi tên ngắn, số liệu chính và tiêu chí mà chuyện chứng minh. Ví dụ dưới là cách ghi chú, không phải số liệu để nhận làm của mình.",
            "\"Lỗi trừ tiền hai lần: thêm idempotency key (khóa nhận diện để tránh xử lý trùng); ownership, impact, learning.\"",
            "Ví dụ minh họa, không phải kết quả chạy thử: \"0 lần trùng sau release (triển khai bản mới)\". Chỉ giữ con số này trong chuyện của em nếu đó là kết quả thật đã kiểm chứng.",
            "### Những loại chuyện cần có",
            "- **Kỹ thuật khó:** ít nhất một chuyện về bug khó hoặc tối ưu hiệu năng.",
            "- **Xung đột:** ít nhất một chuyện bất đồng với người khác.",
            "- **Sai lầm:** ít nhất một chuyện lỗi do chính em gây ra.",
            "- **Ownership:** ít nhất một chuyện sự cố hoặc việc không ai nhận.",
            "- **Học nhanh:** ít nhất một chuyện học công nghệ hoặc domain (lĩnh vực nghiệp vụ) mới.",
            "- **Giúp người khác:** ít nhất một chuyện hỗ trợ hoặc dẫn dắt.",
            "- **Deadline gấp:** ít nhất một chuyện hạn chót gấp hoặc phải cắt phạm vi.",
            "### Bẫy hay gặp",
            "- **Học thuộc kịch bản đầy đủ:** dễ nghe như đọc bài. Chỉ ghi ý chính để kể tự nhiên.",
            "- **Kể một chuyện hai lần trong cùng buổi:** nếu đã dùng chuyện sự cố cho câu ownership, hãy chọn chuyện khác cho câu \"vấn đề khó nhất\".",
          ],
          board: {
            title: "Một câu chuyện trả lời nhiều câu hỏi",
            highlight: "nhiều câu hỏi",
            cards: [
              {
                title: "Chuyện: sửa lỗi trừ tiền hai lần",
                diagram: {
                  kind: "hub",
                  inputs: [
                    { label: "Kể về một lần em chủ động", mark: "plus" },
                    { label: "Vấn đề kỹ thuật khó nhất", mark: "plus" },
                    { label: "Một lần em mắc lỗi", mark: "plus" },
                    { label: "Kể về impact của em", mark: "plus" },
                  ],
                  center: "Một câu chuyện thật",
                  rulesTitle: "Đổi khía cạnh theo câu hỏi",
                  rules: [
                    "Chủ động: em tự điều tra dù không được giao",
                    "Kỹ thuật: cách tìm ra race condition",
                    "Mắc lỗi: thiếu test retry ở code của em",
                    "Impact: số giao dịch trùng trước và sau",
                  ],
                },
                takeaway: "Cùng sự thật, đổi điểm nhấn",
              },
            ],
            conclusion: "**Kết luận:** chuyện thật nhiều khía cạnh có giá trị hơn mười chuyện mỏng. Mọi chi tiết đều thật nên câu hỏi xoáy nào cũng trả lời được.",
          },
          drill: {
            choices: ["Ownership", "Collaboration", "Learning", "Impact"],
            items: [
              { q: "\"Tell me about a time you disagreed with a teammate.\"", a: "Collaboration", why: "Câu xung đột đo cách em làm việc với người khác khi không đồng ý." },
              { q: "\"Kể về một lần em làm việc ngoài phạm vi được giao.\"", a: "Ownership", why: "Đo việc em có coi vấn đề là của mình và theo tới cùng không." },
              { q: "\"Kể về một sai lầm của em và em đã làm gì sau đó.\"", a: "Learning", why: "Họ muốn thấy em nhận trách nhiệm và đổi cách làm, không phải bản thân lỗi." },
              { q: "\"What is the project you are most proud of, and why?\"", a: "Impact", why: "\"Tự hào nhất\" thường đo kết quả em tạo ra. Nhớ nói số và phần của em." },
              { q: "\"Kể về lần em phải học một công nghệ mới trong thời gian ngắn.\"", a: "Learning", why: "Đo cách em học: tài liệu, PoC, hỏi người biết, và áp dụng ra sao." },
            ],
            summary: "Nhận ra tiêu chí đang được đo thì chọn được câu chuyện và khía cạnh phù hợp trong ngân hàng.",
          },
          widgetTitle: "Câu hỏi này đang đo tiêu chí nào?",
          quiz: {
            question: "Em đã kể chuyện sửa lỗi trừ tiền cho câu \"chủ động\". Mười phút sau họ hỏi \"vấn đề kỹ thuật khó nhất\". Nên làm gì?",
            options: [
              "Kể lại đúng chuyện đó cho chắc",
              "Lấy một chuyện khác trong ngân hàng; nếu thật sự chỉ có chuyện đó thì nói rõ là cùng sự việc và đi sâu phần kỹ thuật chưa kể",
              "Bịa một chuyện mới",
              "Nói em chưa gặp vấn đề khó",
            ],
            answer: 1,
            explain:
              "Kể lặp làm ngân hàng chuyện của em trông mỏng. Ngân hàng 6 đến 8 chuyện sinh ra để tránh việc này. Nếu buộc phải dùng lại, nói thẳng và đào sâu khía cạnh mới thì vẫn trung thực và có thêm thông tin.",
          },
        },
      ],
    },
    {
      id: "conflict",
      scene: "conflict",
      title: "Phần 2: Xử lý xung đột",
      intro: [
        "**Xử lý xung đột là làm rõ bất đồng và tìm cách đạt mục tiêu chung, để chứng minh em phối hợp được với người khác ngay cả khi không cùng ý kiến.**",
        "Collaboration khó chứng minh chỉ bằng lời nói. Câu hỏi về xung đột thường làm rõ tiêu chí này nhất trong năm tiêu chí đã học (Phần 1).",
        "### Ví dụ: kể bất đồng mà không biến đồng nghiệp thành người sai",
        "- **Cách yếu:** \"Em đúng, bạn ấy sai, cuối cùng mọi người nghe em.\"",
        "- **Cách rõ hơn:** \"Hai bên đề xuất hai cách thiết kế. Em hỏi điều bạn ấy lo ngại, rồi cùng chọn tiêu chí để so sánh.\" Dùng chi tiết từ chuyện thật của em.",
        "### Ba dạng xung đột thường được hỏi",
        "| Dạng | Ví dụ |\n|---|---|\n| Với đồng nghiệp | \"Kể về lần em bất đồng với một teammate (đồng đội)\" |\n| Với PM (người quản lý sản phẩm hoặc dự án) hoặc lead (người dẫn dắt team) | Deadline (hạn chót) vô lý, yêu cầu đổi phút chót, quyết định em không đồng ý |\n| Bất đồng kỹ thuật | Chọn thư viện, kiến trúc hoặc cách thiết kế |",
        "### Năm bước dùng cho cả ba dạng",
        "- **Nêu bất đồng trung lập:** trình bày hai phương án, không dựng ai thành phản diện.",
        "- **Hiểu lý do bên kia:** kể em đã hỏi gì để hiểu lo ngại của họ.",
        "- **Dùng dữ liệu hoặc tiêu chí chung:** PoC (bản thử để kiểm chứng phương án), benchmark (đo so sánh), rủi ro, chi phí hoặc ảnh hưởng tới người dùng.",
        "- **Nêu kết quả:** ai quyết và quyết thế nào. Kết quả có thể là phương án của em, của họ hoặc phương án lai.",
        "- **Kể quan hệ sau đó và bài học:** hai bên còn làm việc tốt thế nào, em học được gì.",
        "### Bẫy hay gặp",
        "- **Chỉ chọn chuyện mình thắng:** chuyện em không được chọn phương án nhưng vẫn làm hết sức thường thuyết phục hơn, vì cho thấy mục tiêu chung quan trọng hơn cái tôi.",
        "Chọn cách trả lời bên dưới để xem interviewer hỏi xoáy gì và câu chuyện có trụ được không.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Khi bất đồng, em trình bày hai phương án một cách trung lập và hỏi để hiểu lo ngại của người kia. Em đưa cuộc trao đổi về dữ liệu hoặc tiêu chí chung, thay vì cố chứng minh mình đúng. Khi người có trách nhiệm đã chốt, em làm hết sức theo phương án được chọn dù không phải đề xuất của em. Sau đó em nhìn lại kết quả, quan hệ làm việc và điều mình học được.",
      ],
      predict: {
        question: "Câu chuyện xung đột nào gây ấn tượng tốt hơn với interviewer?",
        options: [
          "Em đúng, đồng nghiệp sai, cuối cùng mọi người nghe em",
          "Em đưa dữ liệu, team vẫn chọn phương án khác, em làm hết sức theo phương án đó và theo dõi rủi ro em đã nêu",
          "Em tránh tranh luận để giữ hoà khí",
          "Em báo lên sếp để sếp phân xử ngay",
        ],
        answer: 1,
        explain:
          "Đây là disagree and commit: nói rõ quan điểm bằng dữ liệu, rồi khi đã chốt thì cam kết hết mình. Kể chuyện mình luôn đúng nghe như khó làm việc cùng; né tranh luận thì không có tiếng nói; leo thang ngay lên sếp cho thấy không tự xử lý được.",
      },
      widgetTitle: "Cùng một chuyện bất đồng, hai cách kể",
      compare: [
        {
          label: "Cách kể tệ",
          code: `Dự án cũ, anh lead muốn dùng MongoDB cho dữ liệu đơn hàng.
Em biết ngay là sai vì đơn hàng cần transaction.
Em nói mấy lần nhưng anh ấy không nghe, vẫn làm theo ý anh ấy.
Sau này đúng là có lỗi dữ liệu, em đã nói từ trước rồi.
Nói chung anh ấy hơi bảo thủ.`,
          scenarios: [
            { ask: "\"Em đã làm gì để hiểu vì sao lead muốn MongoDB?\"", outcome: [{ kind: "err", text: "Không có câu trả lời: chuyện không có bước hiểu bên kia." }] },
            { ask: "\"Em thuyết phục bằng gì?\"", outcome: [{ kind: "err", text: "Chỉ có \"em nói mấy lần\": không dữ liệu, không PoC." }] },
            { ask: "\"Sau khi chốt, em làm việc thế nào?\"", outcome: [{ kind: "err", text: "Giọng \"em đã nói rồi\" cho thấy em không cam kết, chờ người kia sai." }] },
          ],
          verdict: "Đổ lỗi, gắn nhãn người khác, không dữ liệu. Interviewer nghe thấy một người khó làm việc cùng.",
        },
        {
          label: "Cách kể tốt",
          code: `Headline: em và lead bất đồng về database cho module đơn hàng;
em đưa dữ liệu, team chọn phương án lai, và em làm phần rủi ro nhất.
- Lead muốn MongoDB vì schema sản phẩm thay đổi liên tục.
- Em lo phần trừ tiền và tồn kho cần transaction nhiều bảng.
- Em hỏi rõ lo ngại của anh ấy, rồi đề xuất cùng làm PoC 2 ngày
  với đúng 3 luồng nghiệp vụ, đo theo tiêu chí hai bên thống nhất.
- Kết quả: đơn hàng và thanh toán ở PostgreSQL, catalog ở MongoDB.
- Em nhận viết phần đồng bộ giữa hai bên và test cho nó.
Bài học: thống nhất tiêu chí đo trước khi tranh luận phương án.`,
          scenarios: [
            { ask: "\"Em đã làm gì để hiểu vì sao lead muốn MongoDB?\"", outcome: [{ kind: "ok", text: "Có: em hỏi lo ngại của anh ấy (schema đổi liên tục) và coi đó là lý do hợp lý." }] },
            { ask: "\"Em thuyết phục bằng gì?\"", outcome: [{ kind: "ok", text: "PoC ngắn với tiêu chí hai bên đã thống nhất, không phải tranh luận cảm tính." }] },
            { ask: "\"Nếu team chọn hẳn MongoDB thì sao?\"", outcome: [{ kind: "ok", text: "Câu trả lời sẵn: em vẫn làm theo, ghi rõ rủi ro transaction và đề xuất cách giảm rủi ro trong phạm vi đã chốt." }] },
          ],
          verdict: "Trung lập, hiểu bên kia, dùng dữ liệu, có hành động sau quyết định. Chi tiết trong ví dụ là mẫu: thay bằng chuyện thật của em.",
        },
      ],
      after: [
        "Cách kể tệ không sai về kỹ thuật, có khi em đúng thật. Nó trượt vì cho thấy cách em hành xử: gắn nhãn \"bảo thủ\", không tìm hiểu, và vui khi người kia sai.",
        "Đừng bao giờ dùng từ đánh giá tính cách người khác (bảo thủ, kém, lười). Mô tả hành vi và lý do của họ một cách trung lập.",
      ],
      trap: {
        title: "\"Em chưa bao giờ xung đột với ai\"",
        text: "Câu này nghe như né, hoặc như em chưa từng có ý kiến riêng. Ai làm việc nhóm cũng có lúc bất đồng. Chọn một bất đồng thật, quy mô vừa phải (chọn thư viện, cách đặt API, ước lượng thời gian) là đủ, không cần chuyện căng thẳng.",
      },
      quiz: {
        question: "Bước nào trong khung trả lời xung đột hay bị bỏ qua nhất, và làm câu chuyện yếu đi rõ nhất?",
        options: [
          "Nêu tên công nghệ",
          "Hiểu lý do của bên kia trước khi đưa phương án của mình",
          "Nói kết quả",
          "Nói thời gian dự án",
        ],
        answer: 1,
        explain:
          "Thiếu bước này, chuyện thành \"em đúng, họ sai\". Có bước này, interviewer thấy em biết lắng nghe và coi lý do của người khác là hợp lý, đó chính là collaboration.",
      },
      parts: [
        {
          id: "disagree-commit",
          title: "Disagree and commit, và bất đồng với PM hoặc lead",
          intro: [
            "**Disagree and commit (bất đồng nhưng cam kết) là nói rõ quan điểm trước khi chốt và làm hết sức sau khi chốt, để team có thể tiến lên dù chưa đồng ý hoàn toàn.**",
            "Nguyên tắc này nổi tiếng trong Leadership Principles (bộ nguyên tắc lãnh đạo) của Amazon và được nhiều công ty dùng.",
            "### Ví dụ: PM muốn giữ cả phạm vi lẫn thời hạn",
            "- **Chỉ từ chối:** \"Không kịp đâu.\"",
            "- **Đưa lựa chọn:** \"Nếu giữ deadline thì cắt tính năng A và B sang sprint (chu kỳ làm việc) sau; nếu cần đủ tính năng thì cần thêm một tuần. Anh chị muốn ưu tiên cái nào?\"",
            "Với PM hoặc lead, bất đồng thường nằm ở phạm vi và thời hạn. Họ là người quyết; em giúp họ có đủ thông tin về đánh đổi.",
            "### Trước và sau quyết định",
            "| Thời điểm | Việc em cần làm |\n|---|---|\n| Trước khi chốt | Nói rõ khi không đồng ý, kể cả với cấp trên |\n| Sau khi chốt | Làm hết sức như thể đó là phương án của mình |",
            "- **Không âm thầm làm chậm:** không làm qua loa phần mình không thích.",
            "- **Cùng sửa khi có vấn đề:** không nói \"em đã bảo rồi\".",
            "- **Ghi rủi ro và cách theo dõi:** giúp cả team phát hiện sớm nếu rủi ro đã nêu xảy ra.",
            "### Bẫy hay gặp",
            "- **Cam kết cả khi có rủi ro nghiêm trọng:** với bảo mật, dữ liệu khách hàng, tiền hoặc pháp lý, không chỉ làm theo. Cần báo lên đúng kênh như cấp trên của lead, security (bộ phận bảo mật) hoặc compliance (bộ phận tuân thủ), và giải thích rõ lý do.",
          ],
          drill: {
            choices: ["Tốt", "Tệ"],
            items: [
              { q: "PM muốn thêm tính năng 2 ngày trước release. Em trả lời: \"Không kịp đâu chị, team em đang quá tải.\"", a: "Tệ", why: "Chỉ từ chối, không đưa lựa chọn. Nên nói rõ đánh đổi: thêm tính năng thì lùi release hay cắt phần nào, để PM quyết." },
              { q: "Team chọn thư viện em không thích. Em làm theo, viết wrapper để sau này dễ thay, và ghi rủi ro em lo vào tài liệu thiết kế.", a: "Tốt", why: "Commit thật, đồng thời giảm rủi ro một cách xây dựng thay vì chờ người khác sai." },
              { q: "Lead quyết bỏ qua code review cho bản hotfix. Em vẫn làm, nhưng sau đó nói với mọi người \"quyết định đó sai từ đầu\".", a: "Tệ", why: "Đó là commit cho có. Nếu không đồng ý, nói với lead trước hoặc trong buổi retro, theo hướng đề xuất quy trình hotfix an toàn hơn." },
              { q: "Lead muốn log toàn bộ request body, gồm cả số thẻ của khách, để dễ debug. Em giải thích rủi ro, lead vẫn muốn, em báo cho bộ phận security.", a: "Tốt", why: "Dữ liệu thẻ là ngoại lệ của disagree and commit: rủi ro pháp lý và bảo mật cần leo thang đúng kênh." },
              { q: "Bất đồng với teammate về cách đặt tên API, em đề xuất theo convention của team đã ghi trong tài liệu.", a: "Tốt", why: "Đưa về một tiêu chí chung có sẵn thay vì tranh luận sở thích cá nhân." },
            ],
            summary: "Nói rõ khi bất đồng, đưa lựa chọn thay vì chỉ từ chối, commit thật sau khi chốt. Chỉ leo thang khi đụng tới bảo mật, dữ liệu, tiền hay pháp lý.",
          },
          widgetTitle: "Tốt hay tệ?",
          takeaway: {
            lines: [
              "Trước khi quyết: nói rõ, bằng dữ liệu. Sau khi quyết: làm hết sức, ghi rủi ro, không \"em đã bảo rồi\".",
              "Với PM và lead: đưa lựa chọn có đánh đổi, để họ quyết.",
            ],
          },
          quiz: {
            question: "Interviewer hỏi tiếp: \"Nếu sau đó đúng là phương án của team gây lỗi thì em làm gì?\" Câu nào tốt nhất?",
            options: [
              "Nhắc mọi người là em đã cảnh báo",
              "Cùng team sửa lỗi trước, rồi đưa vào retro: rủi ro đã ghi lại, lần sau ta theo dõi nó thế nào",
              "Tự sửa lại theo phương án của em mà không hỏi ai",
              "Không làm gì vì đó là quyết định của lead",
            ],
            answer: 1,
            explain:
              "Ưu tiên là sửa sự cố. Bài học đưa vào retro theo hướng cải thiện quy trình, không phải để chứng minh mình đúng. Tự ý đổi phương án là phá vỡ cam kết chung.",
          },
        },
      ],
    },
    {
      id: "failure",
      scene: "failure",
      title: "Phần 3: Kể về thất bại và sai lầm",
      intro: [
        "**Kể về thất bại là trình bày lỗi thật của chính em và thay đổi sau đó, để interviewer đánh giá learning cùng sự trung thực.**",
        "Câu hỏi có thể là \"Kể về một thất bại\", \"Một sai lầm em từng mắc\" hoặc \"Một dự án không như kỳ vọng\". Khó hơn kể lúc người khác không đồng ý, vì lần này chính em sai (Phần 2).",
        "### Ví dụ: thay lời hứa bằng thay đổi cụ thể",
        "- **Chưa đủ:** \"Em sai và em sẽ cẩn thận hơn.\"",
        "- **Cụ thể hơn:** \"Lỗi là do em. Sau khi xử lý, em thêm bước kiểm tra vào checklist (danh sách kiểm tra) và theo dõi xem lỗi tương tự còn lặp lại không.\" Chỉ kể thay đổi em thực sự đã làm.",
        "### Ba tiêu chí chọn chuyện",
        "- **Thật và là lỗi của em:** không lấy lỗi của team, khách hàng hoặc đồng nghiệp làm chuyện nhận lỗi của mình.",
        "- **Hậu quả vừa phải:** có ảnh hưởng thật như bug lên production (môi trường chạy thật), trễ deadline hoặc ước lượng sai. Không chọn thảm họa do cẩu thả nghiêm trọng hay vi phạm đạo đức.",
        "- **Có thay đổi cụ thể:** một thói quen, bước quy trình, test (kiểm thử) hoặc checklist sau sai lầm.",
        "### Thứ tự kể",
        "| Bước | Nội dung |\n|---|---|\n| Nhận lỗi | Một câu nói lỗi là gì, dùng chữ \"em\" |\n| Hậu quả | Ảnh hưởng thật của lỗi |\n| Xử lý ngay | Em đã làm gì để xử lý tình huống |\n| Nguyên nhân gốc | Vì sao lỗi xảy ra |\n| Thay đổi | Từ đó em làm khác điều gì |\n| Bằng chứng | Điều gì cho thấy thay đổi có tác dụng |",
        "Phần thay đổi và bằng chứng nên dài nhất. Đây là chỗ cho thấy em học được gì, không chỉ nhận lỗi ra sao.",
        "### Bẫy hay gặp",
        "- **Thất bại giả:** chuyện mang tiếng là thất bại nhưng thực ra để khoe. Interviewer gặp hằng ngày và dễ nhận ra; thử phân loại các ví dụ bên dưới.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em chọn một sai lầm thật do chính em gây ra và nói rõ hậu quả. Em kể cách xử lý ngay, rồi giải thích nguyên nhân gốc thay vì đổ lỗi cho người khác. Phần chính là thay đổi cụ thể em đã làm trong thói quen hoặc quy trình. Em kết bằng bằng chứng cho thấy thay đổi đó có tác dụng.",
      ],
      widgetTitle: "Chuyện thật hay thất bại giả?",
      drill: {
        choices: ["Chuyện tốt", "Thất bại giả", "Đổ lỗi", "Quá nặng"],
        items: [
          { q: "\"Thất bại của em là quá cầu toàn, em hay làm thêm giờ để code thật hoàn hảo.\"", a: "Thất bại giả", why: "Đây là khoe được ngụy trang. Không có hậu quả thật, không có bài học. Interviewer nghe câu này rất nhiều lần." },
          { q: "\"Em viết migration đổi kiểu một cột mà không thử trên bản sao dữ liệu production. Lên production nó khoá bảng khoảng 10 phút. Em rollback, rồi từ đó mọi migration đều chạy thử trên bản sao và đo thời gian trước.\"", a: "Chuyện tốt", why: "Lỗi thật của em, hậu quả vừa phải, xử lý nhanh, và có thay đổi quy trình cụ thể." },
          { q: "\"Dự án trễ vì bên QA test chậm và PM thay đổi yêu cầu liên tục.\"", a: "Đổ lỗi", why: "Không có phần nào là của em. Kể cả khi đúng, chuyện này không cho thấy em học được gì." },
          { q: "\"Em cố ý bỏ qua review để kịp deadline, làm lộ dữ liệu khách hàng ra log công khai trong vài tuần.\"", a: "Quá nặng", why: "Hậu quả nghiêm trọng kèm quyết định cố ý vượt quy trình làm interviewer lo ngại về phán đoán của em. Chọn chuyện nhẹ hơn." },
          { q: "\"Em ước lượng task tích hợp cổng thanh toán là 3 ngày, mất gần 2 tuần vì không đọc kỹ tài liệu sandbox. Từ đó em dành nửa ngày spike đầu tiên cho mọi tích hợp bên thứ ba rồi mới báo ước lượng.\"", a: "Chuyện tốt", why: "Sai lầm phổ biến, có hậu quả thật, nguyên nhân gốc rõ và thay đổi cụ thể." },
          { q: "\"Em chưa có thất bại nào đáng kể.\"", a: "Thất bại giả", why: "Nghe như né tránh hoặc thiếu tự nhận thức. Ai làm đủ lâu cũng có ít nhất một chuyện." },
        ],
        summary: "Chuyện tốt: lỗi thật của em, hậu quả vừa phải, có thay đổi cụ thể. Tránh khoe ngụy trang, đổ lỗi, và chuyện cho thấy phán đoán kém nghiêm trọng.",
      },
      after: [
        "Chi tiết trong các chuyện tốt ở trên chỉ là ví dụ minh hoạ. Dùng chuyện của chính em, với con số em nhớ được thật.",
        "Câu nhận lỗi nên ngắn và thẳng: \"Lỗi là do em\". Không cần xin lỗi nhiều lần hay tự trách. Mục tiêu là cho thấy em bình tĩnh nhìn lại, rồi chuyển sang phần học được.",
      ],
      trap: {
        title: "Nhận lỗi rồi lại rút lại",
        text: "\"Lỗi là do em, nhưng thật ra do tài liệu không rõ và không ai review kỹ.\" Nửa sau xoá nửa đầu. Nếu có yếu tố ngoài thật, nói ở phần nguyên nhân gốc theo hướng \"em đã thêm bước kiểm tra để không phụ thuộc vào điều đó nữa\".",
      },
      takeaway: {
        lines: [
          "Thất bại tốt = lỗi thật của em + hậu quả vừa phải + thay đổi cụ thể có bằng chứng.",
          "Phần thay đổi sau lỗi mới là điều interviewer chấm, nên nó phải dài nhất.",
        ],
      },
      quiz: {
        question: "Phần nào trong câu chuyện thất bại nên chiếm nhiều thời gian nhất?",
        options: [
          "Mô tả chi tiết hậu quả để thấy mức nghiêm trọng",
          "Giải thích vì sao lỗi không hoàn toàn do em",
          "Nguyên nhân gốc và thay đổi cụ thể em làm sau đó, kèm bằng chứng thay đổi có tác dụng",
          "Lời xin lỗi",
        ],
        answer: 2,
        explain:
          "Câu này đo learning. Hậu quả chỉ cần đủ để thấy chuyện có thật; phần đáng chấm là em hiểu vì sao sai và đổi cách làm thế nào.",
      },
      parts: [
        {
          id: "failure-followups",
          title: "Câu hỏi xoáy sau chuyện thất bại",
          intro: [
            "**Câu hỏi xoáy sau chuyện thất bại giúp interviewer kiểm tra chuyện có thật và em có hiểu sâu nguyên nhân cùng thay đổi hay không.**",
            "### Ví dụ: trả lời điều sẽ làm khác",
            "- **Chung chung:** \"Em sẽ cẩn thận hơn.\"",
            "- **Cụ thể:** nêu đúng một quyết định em sẽ đổi và cách kiểm tra nó, dựa trên sai lầm vừa kể.",
            "### Bốn câu nên chuẩn bị",
            "| Câu hỏi | Điều cần nói rõ |\n|---|---|\n| \"Nếu làm lại, em làm khác ở điểm nào?\" | Một quyết định cụ thể, không chỉ hứa cẩn thận hơn |\n| \"Ai phát hiện lỗi đầu tiên?\" | Nói thật nếu người khác phát hiện; kể alert (cảnh báo) hoặc test đã thêm để lần sau tự phát hiện sớm hơn |\n| \"Team và quản lý phản ứng thế nào?\" | Kể trung lập, tập trung vào việc em đã báo cáo minh bạch |\n| \"Từ đó tới giờ lỗi tương tự có lặp lại không?\" | Đưa bằng chứng cho thấy thay đổi có tác dụng |",
          ],
          quiz: {
            question: "\"Nếu làm lại, em làm khác ở điểm nào?\" Câu trả lời nào tốt nhất?",
            options: [
              "\"Em sẽ cẩn thận hơn.\"",
              "\"Em sẽ chạy migration trên bản sao dữ liệu production và đo thời gian khoá trước khi lên lịch release.\"",
              "\"Em sẽ không làm task đó nữa.\"",
              "\"Em sẽ nhờ người khác làm.\"",
            ],
            answer: 1,
            explain:
              "Câu trả lời cụ thể cho thấy em hiểu đúng nguyên nhân gốc. \"Cẩn thận hơn\" không phải một hành động có thể kiểm chứng.",
          },
        },
      ],
    },
    {
      id: "ownership",
      scene: "ownership",
      title: "Phần 4: Ownership và vượt phạm vi",
      senior: true,
      intro: [
        "**Ownership là chủ động nhận trách nhiệm và theo vấn đề tới cùng dù chưa ai giao, để công việc không dừng ở ranh giới task của em.**",
        "Thất bại cho thấy em học thế nào; ownership cho thấy em làm gì khi không ai bắt làm. Đây là tiêu chí phân biệt rõ nhất giữa mid và senior (các mức kinh nghiệm nghề nghiệp).",
        "### Ví dụ: bản thanh toán mới gây sự cố",
        "Bản mới đã ghi trạng thái mà bản cũ không đọc được. Quay về bản cũ ngay có thể làm hỏng thêm, dù rollback (quay về bản trước) thường là lựa chọn được nghĩ tới.",
        "- Báo kênh sự cố, rồi tắt luồng mới bằng feature flag (cờ bật tắt tính năng) nếu đã kiểm tra cách này an toàn.",
        "- Chỉ rollback khi bản cũ còn tương thích với dữ liệu đã ghi. Không quay lui mù chỉ để xử lý nhanh.",
        "### Hai dạng chuyện ownership mạnh",
        "| Dạng chuyện | Điều nên kể |\n|---|---|\n| Sự cố production | Em xử lý lúc nửa đêm hoặc cuối tuần thế nào, rồi làm gì để ngăn lặp lại |\n| Việc không ai nhận | Test flaky (lúc đúng lúc sai), tài liệu onboarding (hướng dẫn người mới) lỗi thời, alert kêu mãi không ai xem, module (khối chức năng) không ai dám đụng |",
        "### Thứ tự xử lý sự cố để kể lại",
        "- **Giảm ảnh hưởng trước:** mitigate (hạn chế tác động) bằng phương án an toàn nhất, như rollback tương thích, tắt feature flag hoặc chuyển traffic (luồng truy cập). Để việc tìm nguyên nhân gốc sau.",
        "- **Báo sớm và cập nhật đều:** nói rõ đang ảnh hưởng gì trong kênh sự cố, rồi cập nhật theo mốc thời gian.",
        "- **Tìm nguyên nhân gốc:** làm khi hệ thống đã ổn.",
        "- **Postmortem không đổ lỗi:** buổi nhìn lại sự cố theo tinh thần blameless (không quy lỗi cá nhân), ghi diễn biến và nguyên nhân. Mỗi việc cần làm sau đó phải có người nhận cùng hạn chót.",
        "### Bẫy hay gặp",
        "- **Nhầm chủ động với tự ý làm một mình:** nói rõ đã báo ai, xin phép ai trước khi làm ngoài phạm vi. Chuyện \"tự sửa production lúc 2 giờ sáng mà không báo ai\" khiến interviewer nghi ngờ, không chứng minh ownership tốt.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Với em, ownership là nhận trách nhiệm và theo vấn đề tới cùng, không phải tự làm mọi thứ. Khi có sự cố, em ưu tiên giảm ảnh hưởng bằng cách an toàn, đồng thời báo sớm và cập nhật cho team. Em chỉ rollback khi bản cũ còn tương thích với dữ liệu đã ghi. Sau khi ổn định, em cùng team tìm nguyên nhân gốc, làm postmortem không đổ lỗi và chốt việc ngăn lặp lại có người nhận cùng hạn chót.",
      ],
      widgetTitle: "Sự cố lúc nửa đêm: bước nào làm trước?",
      drill: {
        choices: ["Làm ngay", "Làm sau khi ổn định", "Không nên làm"],
        items: [
          { q: "Alert báo tỉ lệ lỗi thanh toán tăng ngay sau bản deploy chiều nay. Báo kênh sự cố, rồi giảm ảnh hưởng bằng phương án an toàn (rollback nếu bản cũ còn tương thích với dữ liệu mới, tắt cờ nếu không).", a: "Làm ngay", why: "Giảm ảnh hưởng trước, nhưng chọn phương án an toàn. Rollback nhanh khi bản cũ đọc được dữ liệu bản mới đã ghi; nếu không thì quay lui mù có thể làm hỏng thêm." },
          { q: "Bản thanh toán mới đã ghi một trạng thái đơn mà bản cũ không đọc được. Rollback ngay cho nhanh, không kiểm tra gì.", a: "Không nên làm", why: "Bản cũ không tương thích dữ liệu mới thì rollback làm lỗi lan rộng. Báo kênh sự cố, tắt luồng mới qua cờ nếu đã kiểm tra an toàn, hoặc sửa tiến lên (roll forward) có người duyệt." },
          { q: "Nhắn vào kênh sự cố: đang ảnh hưởng gì, em đang làm gì, 15 phút nữa cập nhật.", a: "Làm ngay", why: "Báo sớm giúp người khác không xử lý trùng, và quản lý biết để báo khách nếu cần." },
          { q: "Đọc kỹ toàn bộ code thay đổi để hiểu chính xác vì sao lỗi.", a: "Làm sau khi ổn định", why: "Tìm nguyên nhân gốc quan trọng nhưng không được làm chậm việc giảm ảnh hưởng." },
          { q: "Sửa trực tiếp dữ liệu trong database production bằng tay, không báo ai, để khách khỏi phàn nàn.", a: "Không nên làm", why: "Sửa dữ liệu tay không ghi nhận và không có người duyệt dễ làm hỏng thêm và không truy vết được. Cần quy trình và người duyệt." },
          { q: "Viết postmortem: diễn biến, nguyên nhân, việc cần làm có người nhận.", a: "Làm sau khi ổn định", why: "Postmortem viết khi hệ thống đã ổn, trong vài ngày, theo tinh thần không đổ lỗi." },
          { q: "Trong postmortem ghi tên bạn đã deploy bản lỗi làm nguyên nhân gốc.", a: "Không nên làm", why: "Postmortem không đổ lỗi tìm lỗ hổng của quy trình (vì sao test và review không bắt được), không tìm người để trách." },
        ],
        summary: "Giảm ảnh hưởng bằng phương án an toàn và báo cáo trước, nguyên nhân gốc và postmortem sau. Không làm âm thầm, không quay lui mù, không đổ lỗi cá nhân.",
      },
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["Báo sớm → giảm ảnh hưởng bằng phương án an toàn (rollback chỉ khi bản cũ còn tương thích) → tìm nguyên nhân gốc → postmortem không đổ lỗi → việc cần làm để không lặp lại."],
      },
      quiz: {
        question: "Kể chuyện ownership, chi tiết nào làm interviewer lo ngại thay vì ấn tượng?",
        options: [
          "Em báo kênh sự cố, giảm ảnh hưởng bằng cách tắt cờ vì bản cũ không đọc được dữ liệu mới, rồi mới tìm nguyên nhân",
          "Em tự sửa thẳng trên production lúc 2 giờ sáng mà không báo ai, sáng hôm sau mới kể",
          "Em viết postmortem và nhận một việc cần làm",
          "Em báo vào kênh sự cố mỗi 15 phút",
        ],
        answer: 1,
        explain:
          "Ownership tốt đi kèm minh bạch và quy trình. Làm âm thầm trên production cho thấy rủi ro: không ai kiểm tra, không ai biết để phối hợp, khó truy vết nếu hỏng thêm.",
      },
      parts: [
        {
          id: "impact-numbers",
          title: "Đo impact bằng số",
          senior: true,
          intro: [
            "**Đo impact là dùng kết quả có thể kiểm chứng để cho thấy việc em làm tạo ra khác biệt gì, thay vì chỉ nói cảm nhận.**",
            "### Ví dụ: phân biệt cảm nhận với kết quả",
            "- **Cảm nhận:** \"Hệ thống ổn định hơn.\"",
            "Ví dụ minh họa, không phải kết quả chạy thử: \"số sự cố mỗi tháng giảm từ 4 xuống 1\". Đây là cách trình bày, không phải số đo để em nhận làm kết quả của mình.",
            "Chuyện ownership chỉ trọn vẹn khi có kết quả. Chọn số thật mà em giải thích được nguồn đo.",
            "### Bốn nhóm số cho dev backend",
            "Không cần làm trực tiếp với doanh thu mới đo được impact.",
            "| Nhóm | Số có thể dùng |\n|---|---|\n| Hiệu năng | Latency (độ trễ) p95 hoặc p99 (các phân vị 95% hoặc 99%), thời gian chạy batch (tác vụ theo lô), thời gian build (tạo bản chạy) hoặc CI (tích hợp liên tục) |\n| Độ tin cậy | Số sự cố, tỉ lệ lỗi, thời gian phát hiện và khôi phục |\n| Năng suất team | Giờ làm tay được tự động hóa, thời gian onboarding người mới, số lần deploy (triển khai) |\n| Chi phí và người dùng | Chi phí hạ tầng, số ticket (yêu cầu) hỗ trợ, tỉ lệ khách bỏ giữa chừng |",
            "- **Nêu nguồn:** chẳng hạn \"theo Grafana\" hoặc \"theo báo cáo sprint\".",
            "- **Không nhớ chính xác:** nói khoảng và nêu rõ đó là ước lượng.",
            "- **Không có số:** nói kết quả định tính thật, như \"team ops (vận hành) không còn phải chạy tay mỗi sáng\", thay vì bịa số.",
            "Phân loại các câu bên dưới để nhận ra kết quả đo được và câu còn mơ hồ.",
          ],
          widgetTitle: "Câu nào có impact đo được?",
          drill: {
            choices: ["Đo được", "Mơ hồ"],
            items: [
              { q: "\"Sau khi em thêm index và sửa N+1, API danh sách đơn hàng nhanh hơn rất nhiều.\"", a: "Mơ hồ", why: "\"Rất nhiều\" không kiểm chứng được. Thêm p95 trước và sau, đo ở đâu." },
              { q: "\"Em tự động hoá bước đối soát, team không còn mất khoảng 2 giờ mỗi sáng làm tay, theo bảng theo dõi công việc của team.\"", a: "Đo được", why: "Có số, có nguồn, và có ý nghĩa với người nghe (giờ công tiết kiệm)." },
              { q: "\"Em giúp hệ thống ổn định và scalable hơn.\"", a: "Mơ hồ", why: "Từ chung chung. Nên là số sự cố, tỉ lệ lỗi, hoặc mức tải chịu được trước và sau." },
              { q: "\"Em sửa test flaky, tỉ lệ pipeline phải chạy lại giảm từ khoảng một phần ba xuống dưới 5% trong hai sprint sau.\"", a: "Đo được", why: "Có số trước và sau, có khoảng thời gian, nói rõ là ước lượng." },
              { q: "\"Khách hàng rất hài lòng với tính năng em làm.\"", a: "Mơ hồ", why: "Nếu có số ticket hỗ trợ giảm, tỉ lệ dùng tính năng, hay lời khen cụ thể từ khách thì nói cái đó." },
            ],
            summary: "Impact tốt: số trước và sau, khoảng thời gian, nguồn đo. Không có số thì nói kết quả định tính thật, không bịa.",
          },
          trap: {
            title: "Bịa hoặc thổi phồng số",
            text: "Interviewer hay hỏi \"đo bằng cách nào?\", \"p95 hay trung bình?\", \"trước đó là bao nhiêu?\". Một con số bịa vỡ sau hai câu hỏi và kéo theo mất niềm tin vào cả buổi phỏng vấn. Trước buổi phỏng vấn, xem lại dashboard, ticket, báo cáo cũ để lấy số thật.",
          },
          quiz: {
            question: "Em không nhớ chính xác thời gian batch trước khi tối ưu. Nên nói thế nào?",
            options: [
              "Đưa ra một con số đẹp cho thuyết phục",
              "\"Khoảng 40 phút xuống còn khoảng 5 phút, em nhớ theo log job lúc đó, không chắc từng phút\"",
              "Bỏ qua phần kết quả",
              "\"Nhanh hơn khoảng 10 lần\" mà không nói từ đâu ra",
            ],
            answer: 1,
            explain:
              "Nói khoảng, nói nguồn và nói rõ mức chắc chắn là trung thực và vẫn có số. Con số đẹp nhưng bịa sẽ vỡ khi bị hỏi xoáy.",
          },
        },
      ],
    },
    {
      id: "sensitive",
      scene: "sensitive",
      title: "Phần 5: Câu hỏi nhạy cảm",
      intro: [
        "**Câu hỏi nhạy cảm là những câu về hoàn cảnh và kỳ vọng cá nhân mà em cần trả lời trung thực, ngắn gọn để tránh cảm xúc làm lệch ý.**",
        "Khác với chuyện em chủ động chọn ở các phần trước, đây là nhóm câu ai cũng bị hỏi: vì sao nghỉ việc, khoảng trống trong CV (hồ sơ nghề nghiệp), điểm yếu, kỳ vọng lương và có offer (đề nghị tuyển dụng) khác không.",
        "### Ví dụ: trả lời quá khứ rồi hướng về việc mới",
        "- **Dễ lệch ý:** chỉ kể điều không hài lòng hoặc nói xấu công ty cũ.",
        "- **Giữ đúng hướng:** nói ngắn lý do thật, rồi nêu điều em muốn ở công việc mới.",
        "### Nguyên tắc cho cả năm câu",
        "- **Trung thực nhưng chọn lọc:** không nói dối, nhưng không phải chi tiết nào cũng cần kể.",
        "- **Ngắn rồi hướng về phía trước:** hai hoặc ba câu về quá khứ, một câu về điều em muốn ở công việc mới.",
        "- **Không nói xấu ai:** công ty cũ, sếp cũ hoặc đồng nghiệp cũ.",
        "Bấm từng câu bên dưới để xem mẫu. Mẫu chỉ là khung; thay bằng hoàn cảnh thật của em.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Ở công việc hiện tại, em đã học được nhiều từ những việc được giao. Em muốn tìm môi trường có bài toán phù hợp hơn với hướng phát triển tiếp theo. Em muốn hiểu thêm phạm vi công việc ở vị trí này để xem hai bên có phù hợp không.",
      ],
      widgetTitle: "Năm câu nhạy cảm: nói gì, tránh gì",
      cheat: [
        { name: "Vì sao nghỉ việc?", one: "Nói: điều em muốn có (quy mô, domain, chiều sâu). Tránh: kể khổ, nói xấu sếp, lương là lý do chính.", say: "Ở công ty hiện tại em học được nhiều về hệ thống thanh toán, nhưng dự án đã ổn định và chủ yếu là bảo trì. Em muốn làm ở môi trường có bài toán tải lớn hơn, và vị trí này đúng hướng đó." },
        { name: "Vì sao có gap trong CV?", one: "Nói: lý do thật, ngắn, và em đã giữ kỹ năng thế nào. Tránh: xin lỗi dài dòng, bịa.", say: "Em nghỉ khoảng sáu tháng vì việc gia đình. Thời gian đó em vẫn làm một project cá nhân với Spring Boot và Kafka để giữ tay nghề, giờ em sẵn sàng đi làm toàn thời gian." },
        { name: "Điểm yếu của em?", one: "Nói: điểm yếu thật, không chí mạng cho vị trí, kèm việc đang làm để cải thiện. Tránh: \"em quá cầu toàn\", hoặc điểm yếu đúng cốt lõi của job.", say: "Trước đây em hay ngại nói khi thấy task có rủi ro trễ, cứ cố tự xử lý. Giờ em đặt quy tắc: thấy trễ quá nửa ngày so với ước lượng là báo lead ngay kèm phương án." },
        { name: "Kỳ vọng lương?", one: "Nói: một khoảng dựa trên tìm hiểu thị trường, nói rõ gross hay net. Tránh: nói số đầu tiên khi chưa hiểu phạm vi công việc, hoặc một số duy nhất quá thấp.", say: "Dựa trên phạm vi công việc và mức thị trường cho vị trí này, em mong muốn trong khoảng X đến Y gross mỗi tháng. Em cũng muốn hiểu thêm về thưởng và phúc lợi để nhìn tổng thể." },
        { name: "Có offer khác không?", one: "Nói: sự thật ở mức chung, cho thấy em quan tâm nơi này. Tránh: bịa offer để ép giá, hay kể chi tiết công ty và con số của offer khác.", say: "Em đang ở vòng cuối với một công ty khác và có thể có kết quả trong khoảng hai tuần. Nhưng vị trí này là lựa chọn em ưu tiên, nên em muốn biết lịch các vòng tiếp theo bên mình." },
      ],
      after: [
        "Với câu nghỉ việc vì môi trường thật sự tệ (bị nợ lương, sếp chèn ép), vẫn có thể nói thật nhưng trung lập và ngắn: \"Công ty gặp khó khăn tài chính và chậm lương mấy tháng, nên em quyết định chuyển\". Đó là sự kiện, không phải lời chê.",
        "Với gap vì bị layoff: nói thẳng là layoff, đó không phải lỗi của em và rất phổ biến. \"Công ty cắt giảm cả team em vì tái cơ cấu\" là đủ.",
      ],
      trap: {
        title: "Điểm yếu đúng vào cốt lõi của vị trí",
        text: "Ứng tuyển backend mà nói \"em yếu SQL\", hay ứng tuyển tech lead mà nói \"em không thích giao tiếp\", là tự loại mình. Chọn điểm yếu thật nhưng liên quan kỹ năng phụ (nói trước đám đông, ước lượng thời gian, ngại hỏi), và luôn kèm việc em đang làm để cải thiện.",
      },
      quiz: {
        question: "\"Vì sao em muốn nghỉ công ty hiện tại?\" Câu nào an toàn và thuyết phục nhất?",
        options: [
          "\"Sếp em rất bảo thủ, không chịu nghe ý kiến.\"",
          "\"Em muốn lương cao hơn.\"",
          "\"Em đã học được nhiều ở đó, giờ em muốn làm với bài toán tải lớn hơn, và vị trí này đúng hướng đó.\"",
          "\"Công ty em làm việc chán lắm.\"",
        ],
        answer: 2,
        explain:
          "Câu trả lời hướng tới điều muốn có và nối với vị trí đang ứng tuyển. Nói xấu sếp cũ khiến người nghe lo em sẽ nói xấu họ; lương là lý do chính khiến họ lo em sẽ đi tiếp khi có chỗ trả cao hơn.",
      },
      parts: [
        {
          id: "salary-offer",
          title: "Kỳ vọng lương và offer khác",
          intro: [
            "**Trao đổi lương và offer là làm rõ mức thu nhập, điều kiện và thời điểm nhận việc để hai bên biết có phù hợp không.**",
            "Dev Việt Nam dễ chịu thiệt ở phần lương vì ngại nói. Chuẩn bị thông tin trước giúp em đưa kỳ vọng rõ ràng.",
            "### Ví dụ: nêu khoảng lương cùng điều kiện",
            "\"Em mong muốn khoảng X đến Y gross mỗi tháng, tùy phạm vi công việc và chế độ thưởng. Em muốn hiểu thêm phạm vi công việc và tổng thu nhập trước khi chốt.\" X và Y phải dựa trên tìm hiểu thị trường của em.",
            "### Gross và net khác nhau ở đâu?",
            "| Cách nói | Nghĩa | Lưu ý |\n|---|---|---|\n| Gross (lương trước khấu trừ) | Lương trước thuế thu nhập cá nhân và bảo hiểm bắt buộc | Công ty nước ngoài và nhiều công ty lớn thường dùng |\n| Net (lương thực nhận) | Số em thực nhận | Luôn nói rõ con số đưa ra là gross hay net |",
            "### Nhìn cả tổng thu nhập và chế độ",
            "- Xem thưởng tháng 13, thưởng theo hiệu suất, bảo hiểm sức khỏe, cổ phần, ngày phép và chế độ làm từ xa.",
            "- Hai offer cùng lương cơ bản có thể chênh nhau đáng kể khi tính các khoản này.",
            "### Chuẩn bị khoảng lương và thời điểm trả lời",
            "- Đọc báo cáo lương IT hằng năm, hỏi bạn bè cùng cấp và xem khoảng lương trong tin tuyển dụng.",
            "- Đưa một khoảng mà mức thấp nhất vẫn là mức em chấp nhận được.",
            "- Nếu HR (bộ phận nhân sự) hỏi ngay vòng đầu, có thể nêu khoảng và nói \"em muốn hiểu thêm phạm vi công việc\".",
            "- Hoặc hỏi \"Ngân sách cho vị trí này khoảng bao nhiêu ạ?\" Không từ chối trả lời hoàn toàn, vì HR cần biết em có nằm trong ngân sách không.",
            "### Khi nào em đi làm được?",
            "Nhớ thời gian báo trước theo hợp đồng hiện tại. Bộ luật Lao động 2019 quy định ít nhất 45 ngày với hợp đồng không xác định thời hạn, 30 ngày với hợp đồng từ 12 đến 36 tháng.",
            "- Hứa nhận việc sớm hơn thời gian báo trước sẽ tự đặt em vào thế khó.",
            "### Có offer khác không?",
            "- **Có offer thật:** nói có ở mức chung và nêu mốc thời gian, giúp công ty sắp xếp các vòng nhanh hơn.",
            "- **Chưa có offer:** nói đúng thực tế là đang trao đổi với vài nơi hoặc chỉ tập trung vào vị trí này.",
            "### Bẫy hay gặp",
            "- **Bịa offer để ép giá:** HR có thể hỏi chi tiết, và ngành IT Việt Nam đủ nhỏ để chuyện đó lộ ra. Chỉ nói thông tin thật.",
          ],
          widgetTitle: "Nói thế nào về lương và offer?",
          drill: {
            choices: ["Nên nói", "Không nên"],
            items: [
              { q: "\"Em mong muốn khoảng X đến Y gross, tuỳ vào phạm vi công việc và chế độ thưởng.\"", a: "Nên nói", why: "Có khoảng, nói rõ gross, và để ngỏ cho tổng thu nhập." },
              { q: "\"Lương bao nhiêu cũng được ạ, em chủ yếu muốn học hỏi.\"", a: "Không nên", why: "Nghe khiêm tốn nhưng cho HR quyền đưa mức thấp nhất. Em có quyền có kỳ vọng rõ ràng." },
              { q: "\"Bên kia đã offer em gấp rưỡi, bên mình trả bằng thì em nhận.\"", a: "Không nên", why: "Nghe như ép giá và đặt tiền làm động lực duy nhất. Nếu có offer thật, nói mốc thời gian và mức độ quan tâm, đàm phán khi đã có offer chính thức." },
              { q: "\"Em đang có một offer, hạn trả lời là thứ Sáu tuần sau. Em thật sự quan tâm vị trí này, bên mình có thể cho em biết kết quả trước đó không ạ?\"", a: "Nên nói", why: "Sự thật, có mốc, cho thấy ưu tiên, và giúp công ty sắp xếp lịch." },
              { q: "\"Khoảng ngân sách cho vị trí này khoảng bao nhiêu ạ, để em xem có phù hợp không?\"", a: "Nên nói", why: "Hỏi ngược lịch sự ở vòng HR là bình thường, giúp hai bên không mất thời gian nếu lệch quá xa." },
            ],
            summary: "Nói khoảng, nói gross hay net, nhìn tổng thu nhập. Nói thật về offer khác, không bịa để ép giá.",
          },
          takeaway: {
            lines: [
              "Tìm hiểu thị trường trước, đưa ra khoảng có mức thấp nhất em chấp nhận được, nói rõ gross hay net.",
              "Offer khác: nói thật, có mốc thời gian, không bịa.",
            ],
          },
          quiz: {
            question: "HR hỏi kỳ vọng lương ngay vòng đầu khi em chưa rõ phạm vi công việc. Cách nào hợp lý nhất?",
            options: [
              "Từ chối trả lời tới vòng cuối",
              "Đưa một khoảng dựa trên thị trường, nói rõ gross hay net, và nói em muốn hiểu thêm phạm vi công việc để chốt",
              "Nói mức lương hiện tại cộng thêm một chút",
              "Nói \"bao nhiêu cũng được\"",
            ],
            answer: 1,
            explain:
              "HR cần biết em có trong ngân sách không, nên từ chối hoàn toàn gây khó. Một khoảng có căn cứ vừa trả lời được, vừa để chỗ điều chỉnh khi hiểu rõ việc hơn.",
          },
        },
      ],
    },
    {
      id: "reverse-english",
      scene: "reverse-english",
      title: "Phần 6: Câu hỏi ngược và phỏng vấn bằng tiếng Anh",
      intro: [
        "**Câu hỏi ngược là câu em hỏi interviewer để đánh giá công ty và công việc, không chỉ chờ công ty chọn mình.**",
        "Cuối mỗi vòng gần như luôn có câu \"Em có câu hỏi gì cho anh chị không?\" Bài Project Story & STAR đã có nhóm câu hỏi chung; ở đây em chọn theo người đang ngồi đối diện.",
        "### Ví dụ: chọn đúng người để hỏi",
        "Hỏi HR về lịch các vòng; hỏi tech lead về kỹ thuật và cách team làm việc. Mỗi người trả lời tốt một loại câu khác nhau.",
        "### Câu hỏi theo vai trò",
        "| Người đối diện | Chủ đề nên hỏi |\n|---|---|\n| HR / recruiter (người tuyển dụng) | Quy trình, lịch các vòng, chế độ, chính sách làm từ xa, thời gian thử việc |\n| Tech lead / senior engineer (kỹ sư nhiều kinh nghiệm) | Kỹ thuật, cách team làm việc hằng ngày |\n| Engineering manager (quản lý kỹ thuật) | Kỳ vọng với vị trí, cách đánh giá, lộ trình phát triển, tình hình team |",
        "- Chuẩn bị 2 đến 3 câu cho mỗi vòng.",
        "- Gạch bớt câu nếu đã có câu trả lời trong buổi nói chuyện.",
        "Bấm từng vòng bên dưới để xem câu mẫu bằng tiếng Việt và tiếng Anh.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em có chuẩn bị vài câu để hiểu thêm về vị trí này. Những phần đã được anh chị giải đáp trong buổi nói chuyện thì em không hỏi lại. Với vai trò quản lý kỹ thuật của anh chị, em muốn hỏi kỳ vọng dành cho người nhận vị trí và cách team đánh giá mức độ làm tốt.",
      ],
      widgetTitle: "Câu hỏi ngược theo vòng",
      cheat: [
        { name: "HR / recruiter", one: "Quy trình, lịch, chế độ, thử việc, làm từ xa.", say: "Các vòng tiếp theo gồm những gì và khi nào em có kết quả? / What are the next steps, and when can I expect to hear back?" },
        { name: "Tech lead", one: "Thách thức kỹ thuật, review, test, deploy, xử lý sự cố, nợ kỹ thuật.", say: "Thách thức kỹ thuật lớn nhất của team trong sáu tháng tới là gì? / What is the biggest technical challenge the team will face in the next six months?" },
        { name: "Tech lead (cách làm việc)", one: "Code đi từ máy tới production thế nào, on-call ra sao.", say: "Một thay đổi đi từ pull request tới production qua những bước nào, và team xử lý sự cố ra sao? / How does a change go from pull request to production, and how does the team handle incidents?" },
        { name: "Engineering manager", one: "Kỳ vọng, cách đánh giá, lộ trình phát triển.", say: "Sau ba tháng, thế nào là em đang làm tốt ở vị trí này? / What would success look like for this role after the first three months?" },
        { name: "Engineering manager (team)", one: "Vì sao tuyển, team đang ở giai đoạn nào.", say: "Vị trí này mở ra vì team mở rộng hay thay người? / Is this a new position, or a backfill?" },
        { name: "Nên tránh", one: "Hỏi điều có trên website, hỏi lương với tech lead, \"em không có câu hỏi\".", say: "Nếu đã được trả lời hết: \"Anh chị đã giải đáp hầu hết câu em định hỏi. Em chỉ muốn hỏi thêm: điều anh chị thích nhất khi làm ở đây là gì?\"" },
      ],
      takeaway: {
        lines: [
          "Hỏi đúng người: HR về quy trình và chế độ, tech lead về kỹ thuật và cách làm, manager về kỳ vọng và phát triển.",
        ],
      },
      quiz: {
        question: "Ở vòng với tech lead, câu hỏi ngược nào phù hợp nhất?",
        options: [
          "\"Công ty có bao nhiêu ngày phép?\"",
          "\"Lương tháng 13 tính thế nào?\"",
          "\"Một thay đổi đi từ pull request tới production qua những bước nào?\"",
          "\"Công ty thành lập năm nào?\"",
        ],
        answer: 2,
        explain:
          "Tech lead trả lời tốt nhất về kỹ thuật và quy trình làm việc. Phép và lương để cho HR; năm thành lập thì có trên website.",
      },
      parts: [
        {
          id: "english-phrases",
          title: "Mẫu câu tiếng Anh cho các tình huống trên",
          intro: [
            "**Phỏng vấn bằng tiếng Anh là diễn đạt rõ cách em làm việc và hỏi lại khi chưa hiểu, không phải cố nói tiếng Anh hoàn hảo.**",
            "Khi phỏng vấn với công ty nước ngoài, interviewer chấm em có nói rõ ý và xử lý được lúc không hiểu hay không. Câu ngắn, đúng ngữ pháp cơ bản tốt hơn câu dài và rối.",
            "### Ví dụ: hỏi lại thay vì đoán",
            "\"Sorry, could you repeat the question?\" là cách xin nhắc lại khi chưa nghe rõ. Cần thời gian chọn chuyện thì nói \"Let me pick the best example for this.\"",
            "### Cách nói để người nghe theo kịp",
            "- **Không hiểu thì hỏi lại:** đừng đoán rồi trả lời lạc đề.",
            "- **Cần thời gian nghĩ thì nói ra:** đừng im lặng quá lâu.",
            "- **Dùng \"I\" cho phần của em, \"we\" cho phần của team:** cùng nguyên tắc phân biệt \"em\" và \"team\" đã học (Phần 1).",
            "- **Luyện nói to câu mở đầu:** làm với từng chuyện trong ngân hàng. Câu mở đầu trôi chảy giúp em bình tĩnh cho phần sau.",
            "Bấm từng tình huống bên dưới để xem mẫu câu.",
          ],
          widgetTitle: "Mẫu câu tiếng Anh theo tình huống",
          cheat: [
            { name: "Không nghe rõ câu hỏi", one: "Xin nhắc lại hoặc diễn đạt lại để kiểm tra.", say: "Sorry, could you repeat the question? / Just to make sure I understand, are you asking about how I handled the conflict, or how it was resolved?" },
            { name: "Cần thời gian nghĩ", one: "Nói ra để không im lặng.", say: "That's a good question. Let me think for a moment. / Let me pick the best example for this." },
            { name: "Mở đầu câu chuyện", one: "Headline trước, như Phần 1.", say: "Sure. In short, I found and fixed a duplicate payment bug in production. Let me give you some context first." },
            { name: "Bất đồng và commit", one: "Mô tả trung lập, nói rõ đã commit.", say: "My lead and I disagreed on the database choice. I proposed a two-day proof of concept so we could compare with data. The team chose a hybrid approach, and I committed to it fully." },
            { name: "Nhận lỗi", one: "Ngắn, thẳng, rồi chuyển sang thay đổi.", say: "It was my mistake. I didn't test the migration on a copy of production data. Since then, I always run migrations on a staging copy and measure the lock time first." },
            { name: "Vì sao nghỉ việc", one: "Hướng về điều muốn có.", say: "I've learned a lot in my current role, but the system is now mostly in maintenance mode. I'm looking for bigger technical challenges, and this role matches that." },
            { name: "Kỳ vọng lương", one: "Khoảng, gross, để ngỏ tổng thu nhập.", say: "Based on my research and the scope of this role, I'm looking for a range of X to Y gross per month. I'm also open to discussing the full package." },
            { name: "Không biết câu trả lời", one: "Thừa nhận, rồi nói cách em suy luận.", say: "I haven't worked with that directly, but here is how I would approach it. / I'm not sure, but my guess would be..." },
          ],
          quiz: {
            question: "Interviewer hỏi một câu dài bằng tiếng Anh và em không chắc họ hỏi về điều gì. Nên làm gì?",
            options: [
              "Trả lời một chuyện bất kỳ trong ngân hàng cho đỡ im lặng",
              "Diễn đạt lại câu hỏi để kiểm tra: \"Just to make sure I understand, are you asking about...?\"",
              "Xin chuyển sang tiếng Việt",
              "Im lặng chờ họ hỏi lại",
            ],
            answer: 1,
            explain:
              "Hỏi lại để kiểm tra là hành vi giao tiếp tốt, interviewer đánh giá cao. Trả lời lạc đề tốn thời gian và cho thấy em không lắng nghe.",
          },
        },
      ],
    },
  ],
  modelAnswer:
    "Em chuẩn bị vòng behavioral bằng một ngân hàng khoảng bảy câu chuyện thật: một chuyện kỹ thuật khó, một chuyện bất đồng, một sai lầm của em, một sự cố production, một lần học nhanh, một lần giúp đồng đội và một lần deadline gấp. Với mỗi chuyện em ghi số liệu thật và các tiêu chí nó chứng minh, như ownership, collaboration hay learning. Khi trả lời, em mở bằng một câu kết luận, kể ngắn bối cảnh, dành phần lớn thời gian cho việc em đã làm và vì sao, rồi nói kết quả bằng số và điều em thay đổi sau đó, gói trong khoảng hai phút. Với chuyện bất đồng, em kể cách em hiểu lý do của bên kia, đưa dữ liệu, và khi team đã chốt thì em làm hết sức. Với chuyện sai lầm, em chọn lỗi thật của em, nhận trách nhiệm và kể thay đổi cụ thể. Cuối buổi em luôn có hai, ba câu hỏi ngược hợp với người đang phỏng vấn.",
  cards: [
    { q: "Năm tiêu chí interviewer hay chấm ở vòng behavioral?", a: "Ownership, collaboration, learning, impact, communication. Mỗi câu hỏi thường nhắm vào một hai tiêu chí." },
    { q: "Năm nhịp của câu trả lời 2 phút?", a: "Headline (một câu kết luận), bối cảnh và nhiệm vụ, Action (phần dài nhất), Result bằng số, Learning. Rồi dừng." },
    { q: "Ngân hàng câu chuyện nên có những loại chuyện nào?", a: "Kỹ thuật khó, xung đột, sai lầm của em, ownership hoặc sự cố, học nhanh, giúp người khác, deadline gấp. Khoảng 6 đến 8 chuyện thật, mỗi chuyện nhiều khía cạnh." },
    { q: "Khung trả lời câu xung đột?", a: "Nêu bất đồng trung lập, hiểu lý do bên kia, đưa về dữ liệu hoặc tiêu chí chung, kết quả, quan hệ sau đó và bài học." },
    { q: "Disagree and commit là gì?", a: "Trước khi quyết thì nói rõ khi không đồng ý, bằng dữ liệu; sau khi quyết thì làm hết sức như phương án của mình. Ngoại lệ: bảo mật, dữ liệu khách, tiền, pháp lý thì leo thang đúng kênh." },
    { q: "Chuyện thất bại tốt gồm những gì?", a: "Lỗi thật của em, hậu quả vừa phải, xử lý ngay, nguyên nhân gốc, thay đổi cụ thể và bằng chứng thay đổi có tác dụng." },
    { q: "Thứ tự xử lý sự cố production khi kể chuyện ownership?", a: "Báo sớm và cập nhật đều, giảm ảnh hưởng bằng phương án an toàn (rollback chỉ khi bản cũ còn tương thích dữ liệu, không thì tắt flag), tìm nguyên nhân gốc, postmortem không đổ lỗi với việc cần làm có người nhận." },
    { q: "Impact tốt trông thế nào?", a: "Số trước và sau, khoảng thời gian, nguồn đo. Không nhớ chính xác thì nói khoảng; không có số thì nói kết quả định tính thật, không bịa." },
    { q: "Trả lời \"Vì sao nghỉ việc?\" thế nào?", a: "Hướng về điều muốn có (quy mô, domain, chiều sâu) và nối với vị trí đang ứng tuyển. Không nói xấu công ty cũ, không lấy lương làm lý do chính." },
    { q: "Trả lời \"Điểm yếu?\" thế nào?", a: "Điểm yếu thật, không thuộc cốt lõi của vị trí, kèm việc đang làm để cải thiện. Tránh \"em quá cầu toàn\"." },
    { q: "Trả lời kỳ vọng lương thế nào?", a: "Đưa một khoảng dựa trên thị trường, mức thấp nhất vẫn chấp nhận được, nói rõ gross hay net, để ngỏ tổng thu nhập (thưởng, bảo hiểm, phép)." },
    { q: "Câu hỏi ngược nên hỏi ai về gì?", a: "HR: quy trình, chế độ. Tech lead: thách thức kỹ thuật, review, deploy, sự cố. Manager: kỳ vọng sau ba tháng, cách đánh giá, lộ trình phát triển." },
  ],
};
