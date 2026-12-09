import timeline from "../timelines/oauth2-oidc.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Outputs below were run on JDK 21 (SecDemo.java): PKCE S256 against the RFC 7636 appendix B vector, a hand-written HS256 JWT verifier, and a refresh-token store with reuse detection.
export const oauth2Oidc: Lesson = {
  slug: "oauth2-oidc",
  crumb: "OAuth2, OIDC, JWT",
  videoDir: "/videos/oauth2-oidc",
  videoVersion: "fbdbe6dc",
  scenes: timeline as Scene[],
  title: "OAuth2, OIDC, PKCE và kiểm tra JWT",
  subtitle:
    "OAuth2 ủy quyền, OIDC xác thực, vì sao cần PKCE, kiểm tra JWT cho đúng, và refresh token rotation. Có code Java chạy thật để thấy từng token bị chặn thế nào.",
  openingQuiz: {
    question: "OAuth2 và OIDC khác nhau cốt lõi ở đâu?",
    options: [
      "OAuth2 ủy quyền truy cập tài nguyên (access token), OIDC thêm lớp xác thực để biết người dùng là ai (ID token)",
      "Hai thứ giống hệt nhau",
      "OIDC cũ hơn OAuth2",
      "OAuth2 chỉ dùng cho mobile",
    ],
    answer: 0,
    explain: "OAuth2 trả lời \"ứng dụng này được phép làm gì\". OIDC xây trên OAuth2 để trả lời \"người dùng này là ai\".",
  },
  roadmap: [
    "Chặng 1: OAuth2 và OIDC. Vì sao không đưa mật khẩu cho ứng dụng khác, và Authorization Code flow.",
    "Chặng 2: PKCE, và các loại token (access, ID, refresh).",
    "Chặng 3: kiểm tra JWT đúng cách, và refresh token rotation.",
  ],
  sections: [
    {
      id: "flow",
      scene: "flow",
      title: "OAuth2 làm gì, và Authorization Code flow",
      intro: [
        "**OAuth2 là cơ chế ủy quyền: người dùng cho ứng dụng truy cập một phần dữ liệu mà không đưa mật khẩu cho ứng dụng đó.**",
        "### Ví dụ: ứng dụng xin đọc danh bạ",
        "Nếu đưa mật khẩu cho ứng dụng đọc danh bạ, bạn trao cho nó toàn quyền tài khoản. Với OAuth2, ứng dụng chỉ xin `scope` (phạm vi quyền) cần dùng.",
        "```text\nỨng dụng xin scope đọc danh bạ\nNgười dùng đăng nhập và đồng ý ở authorization server\nỨng dụng nhận code ngắn hạn\nỨng dụng đổi code cùng bằng chứng client lấy token",
        "OAuth2 giống chìa khoá phụ đưa cho người giữ xe: mở được cửa và nổ máy, nhưng không mở được cốp. Bạn có thể thu hồi quyền của ứng dụng bất cứ lúc nào.",
        "### Bốn vai trong OAuth2",
        "| Vai | Nghĩa | Việc làm |\n|---|---|---|\n| Resource owner | Chủ dữ liệu | Người dùng cấp quyền |\n| Client | Ứng dụng muốn truy cập | Xin quyền và dùng token |\n| Authorization server | Máy chủ cấp quyền | Đăng nhập người dùng và cấp token |\n| Resource server | Máy chủ giữ tài nguyên | API giữ dữ liệu |",
        "### Authorization Code: nhận code trước, đổi token sau",
        "**Authorization Code** (luồng mã cấp quyền) trả về một `code` ngắn hạn để client đổi lấy token. Mật khẩu không bao giờ đến tay client.",
        "| Bước | Ai làm gì |\n|---|---|\n| 1 | Client chuyển người dùng sang authorization server, kèm `scope` và `state` |\n| 2 | Người dùng đăng nhập và đồng ý |\n| 3 | Authorization server chuyển người dùng về client kèm `code` |\n| 4 | Client gọi thẳng authorization server, gửi code cùng bằng chứng client để đổi token |",
        "- **`state`** là chuỗi ngẫu nhiên do client tự sinh và kiểm tra khi nhận lại. Nó chặn request giả mạo trong **CSRF** (trang khác lừa trình duyệt gọi thay người dùng).",
        "- **Client authentication** (xác thực client) là bước client chứng minh mình là ai, thường bằng `client_secret` được cấp lúc đăng ký.",
        "- Mobile và **SPA** (ứng dụng web chạy trong trình duyệt) không giữ được secret, nên dùng **PKCE** (bằng chứng giữ bí mật cho lần đổi code), được giải thích ở phần sau.",
        "### Vì sao không trả token luôn?",
        "- Code đi qua **URL chuyển hướng trên trình duyệt**, nên có thể lọt vào lịch sử, log hoặc header `Referer`.",
        "- Token không đi qua URL chuyển hướng. Client gọi riêng **endpoint token** (địa chỉ nhận request đổi code) của authorization server để lấy token.",
        "- Code bị lộ cũng không đổi được token nếu thiếu bằng chứng client ở bước đổi code.",
        "Hình dung code là **vé nhận hàng**, không phải hàng. Bạn tự cầm vé ra kho, hoặc nhờ lễ tân đổi và giữ hàng hộ; người nhặt được vé vẫn chưa lấy hàng nếu kho còn kiểm tra giấy tờ.",
        "### Ai đổi code và giữ token?",
        "- **BFF** (backend for frontend) là backend riêng đứng sau giao diện.",
        "| Loại client | Nơi đổi code và giữ token | Trình duyệt giữ gì? |\n|---|---|---|\n| Web render ở server, hoặc SPA qua BFF | Backend đổi code và giữ token | Chỉ cookie phiên, không cầm token |\n| SPA không có backend | Code của app gọi endpoint token kèm PKCE | Token trong bộ nhớ app |\n| App mobile | Code của app gọi endpoint token kèm PKCE | Token trong bộ nhớ app mobile, không phải trình duyệt |",
        "- App tự giữ token cần giữ token ngắn hạn. Với SPA, cần chống **XSS** (mã độc chạy trong trang web).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> OAuth2 cho phép ứng dụng truy cập dữ liệu theo quyền người dùng cấp mà không cầm mật khẩu. Với Authorization Code, client nhận code ngắn hạn qua trình duyệt rồi gọi riêng endpoint token để đổi code cùng bằng chứng client. Cách này giữ token khỏi URL chuyển hướng, nơi code có thể bị lộ qua lịch sử hoặc log. Backend có thể đổi và giữ token hộ, còn SPA thuần và mobile tự đổi code bằng PKCE. Client còn kiểm tra state khi nhận lại để chống CSRF.",
      ],
      board: {
        title: "Authorization Code flow: code trước, token sau",
        highlight: "code trước, token sau",
        chips: ["Mật khẩu không bao giờ đến tay client"],
        cards: [
          {
            title: "Bốn bước",
            diagram: {
              kind: "flow",
              steps: ["Client chuyển người dùng đi", "Người dùng đăng nhập", "Auth server trả code", "Client đổi code lấy token"],
              ok: ["Có bằng chứng client", "Access token"],
              bad: ["Thiếu bằng chứng client", "Không có token"],
            },
            notes: ["Bước 1 kèm `scope` và `state`; `state` được kiểm tra khi nhận lại để chống CSRF.", "Bằng chứng client là `client_secret`, hoặc PKCE khi ứng dụng không giữ được secret."],
            takeaway: "Code bị lộ cũng vô dụng nếu thiếu bằng chứng client",
          },
          {
            title: "Vì sao có code",
            diagram: {
              kind: "pipe",
              from: "Code qua URL trình duyệt",
              via: "Client gọi auth server",
              to: "Access token",
              skipped: ["Token trên URL chuyển hướng"],
              skippedLabel: "Không xảy ra",
            },
            notes: ["Code đi qua URL nên có thể lọt vào lịch sử, log, header Referer.", "Bước đổi code là một request riêng tới endpoint token: backend gửi nếu app có backend, SPA tự gửi kèm PKCE."],
            takeaway: "Token không đi qua URL chuyển hướng",
          },
        ],
        conclusion: "**Kết luận:** OAuth2 cấp quyền theo scope và thu hồi riêng từng ứng dụng, không cần đưa mật khẩu.",
      },
      widgetTitle: "Cho ứng dụng đọc danh bạ của bạn",
      compare: [
        way(
          "Đưa mật khẩu cho ứng dụng",
          `// ứng dụng bên thứ ba xin tài khoản và mật khẩu của bạn
login(username, password)   // rồi tự đăng nhập thay bạn`,
          [
            ask("Ứng dụng bị lộ dữ liệu", bad("Mật khẩu của bạn nằm trong tay ứng dụng, lộ là mất cả tài khoản.")),
            ask("Muốn thu hồi quyền", bad("Chỉ còn cách đổi mật khẩu, làm hỏng mọi ứng dụng khác đang dùng.")),
          ],
          "Ứng dụng có quyền toàn phần và không thu hồi riêng được.",
        ),
        way(
          "Authorization Code flow",
          `1. client chuyển người dùng tới authorization server (kèm scope, state)
2. người dùng đăng nhập và đồng ý ở đó
3. authorization server trả về code ngắn hạn
4. client đổi code lấy access token (kèm client authentication hoặc PKCE)`,
          [
            ask("Ứng dụng bị lộ dữ liệu", ok("Client chỉ có access token giới hạn theo **scope** và hết hạn, không có mật khẩu.")),
            ask("Muốn thu hồi quyền", ok("Thu hồi token của đúng ứng dụng đó, các ứng dụng khác không ảnh hưởng.")),
          ],
          "Quyền được cấp theo phạm vi và thu hồi riêng từng ứng dụng.",
        ),
      ],
      after: [
        "Tham số **`state`** là giá trị ngẫu nhiên client gửi đi rồi kiểm tra khi nhận lại, để chống CSRF vào bước chuyển hướng. **`redirect_uri`** phải khớp chính xác danh sách đã đăng ký.",
        "**OIDC** (OpenID Connect) là lớp xây trên đúng luồng này. OAuth2 chỉ trả lời \"ứng dụng được làm gì\" (access token có scope), không nói ai vừa đăng nhập. Thêm scope **`openid`** vào bước 1 thì bước 4 trả thêm một **ID token**: một JWT do authorization server ký, chứa danh tính người dùng (`sub`, email, thời điểm đăng nhập), dành cho client đọc.",
        "Cần thêm thông tin hồ sơ thì client gọi endpoint **userinfo** bằng access token. \"Đăng nhập bằng Google\" chính là OIDC: client dùng ID token để biết bạn là ai.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["Code đi qua URL trình duyệt (dễ lộ) → client đổi code lấy token bằng một request riêng tới endpoint token → token không nằm trong URL chuyển hướng. App có backend giữ token thì trình duyệt không cầm token; SPA thuần thì token ở trong app."],
      },
      trap: {
        title: "Dùng implicit flow hay password grant",
        text: "Hai luồng cũ này đã bị khuyến cáo bỏ. Implicit flow trả **thẳng token trên URL** trình duyệt, đúng chỗ dễ lộ mà code flow tránh. Password grant bắt client cầm mật khẩu người dùng. Hãy dùng **Authorization Code kèm PKCE** cho ứng dụng có người dùng, và **Client Credentials** cho dịch vụ gọi dịch vụ.",
      },
      quiz: {
        question: "Vì sao Authorization Code flow an toàn hơn đưa mật khẩu cho ứng dụng?",
        options: [
          "Client chỉ nhận token giới hạn quyền và thu hồi được, không bao giờ thấy mật khẩu",
          "Vì code dài hơn mật khẩu",
          "Vì dùng HTTPS",
          "Vì không cần authorization server",
        ],
        answer: 0,
        explain: "Mật khẩu chỉ nhập ở authorization server. Client giữ token có phạm vi và thời hạn.",
      },
    },
    {
      id: "pkce",
      scene: "pkce",
      senior: true,
      title: "PKCE: chống chặn authorization code",
      intro: [
        "**{{pkce}} là cơ chế buộc người đổi authorization code chứng minh mình giữ bí mật của lần xin code, để kẻ chặn code không lấy được token.**",
        "### Ví dụ: chặn code của public client",
        "Mobile và SPA là {{public-client}} (client không giữ được secret). Khác với client dùng `client_secret` ở bước đổi code, chúng cần bằng chứng khác để kẻ chặn được code không đổi token thay mình.",
        "```text\nKhông PKCE: kẻ chặn code có thể dùng code để đổi token\nCó PKCE: đổi code phải gửi thêm code_verifier đã giữ kín",
        "### Code có thể bị chặn ở đâu?",
        "- **Mobile:** app độc đăng ký cùng scheme của URL chuyển hướng, ví dụ `myapp://callback`, rồi nhận code thay app thật.",
        "- **Web:** code lọt qua log, lịch sử trình duyệt hoặc header `Referer`.",
        "### Ba bước với S256",
        "**Verifier** là chuỗi bí mật dùng làm bằng chứng; **challenge** là giá trị suy ra từ verifier để server đối chiếu.",
        "```text\nClient sinh code_verifier ngẫu nhiên và giữ kín\nKhi xin code: gửi code_challenge = BASE64URL(SHA256(verifier))\nKhi đổi token: gửi code_verifier thật để server tính và so lại",
        "| Không có PKCE | Có PKCE |\n|---|---|\n| Public client không có secret để chặn người lấy được code | Server còn kiểm tra verifier của lần xin code |\n| Kẻ chặn code có thể đổi token | Thiếu verifier thật thì không đổi được token |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> PKCE bảo vệ bước đổi authorization code, nhất là khi mobile hoặc SPA không giữ được client secret. Client sinh verifier ngẫu nhiên và giữ kín, rồi gửi challenge tính từ verifier lúc xin code. Khi đổi code, client gửi verifier thật để server đối chiếu. Vì vậy, kẻ chỉ chặn được code nhưng không có verifier không lấy được token.",
      ],
      widgetTitle: "Kẻ tấn công có được code",
      compare: [
        way(
          "Không PKCE (public client)",
          `# đổi code lấy token chỉ cần code
POST /token  code=abc&client_id=app`,
          [
            ask("Kẻ tấn công chặn được code", bad("Chỉ cần `code` và `client_id` (công khai) là đổi được token. Public client không có secret để chặn.")),
          ],
          "Code bị lộ là token bị lộ.",
        ),
        way(
          "PKCE (S256)",
          `verifier  = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"
challenge = BASE64URL(SHA256(verifier))      // gửi lúc xin code
POST /token  code=abc&code_verifier=<verifier>   // server so lại`,
          [
            ask("Kiểm tra cách tính", ok("Đã chạy: `S256` của ví dụ trong RFC 7636 ra `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM`, khớp RFC.")),
            ask("Kẻ tấn công chặn được code", ok("Đã chạy: verifier đoán bừa cho ra challenge **không khớp**. Không có `code_verifier` thật thì đổi token bị từ chối.")),
          ],
          "Chỉ client đã sinh `code_verifier` mới đổi được code.",
        ),
      ],
      after: [
        "Nay PKCE được khuyến nghị cho **mọi** client dùng Authorization Code, kể cả server-side. Spring Security `oauth2Login()` bật sẵn cho public client.",
      ],
      takeaway: {
        lines: ["Dùng PKCE `S256` cho **mọi** client dùng Authorization Code, không chỉ mobile và SPA."],
      },
      trap: {
        title: "Dùng phương thức plain",
        text: "PKCE có hai phương thức: `plain` (gửi verifier thẳng) và `S256`. Hãy dùng **`S256`**: với `plain`, kẻ chặn được yêu cầu đầu tiên biết luôn verifier.",
      },
      quiz: {
        question: "PKCE ngăn điều gì?",
        options: [
          "Kẻ chặn được authorization code đổi nó lấy token",
          "Mật khẩu bị lộ",
          "Token hết hạn",
          "Tấn công DDoS",
        ],
        answer: 0,
        explain: "Đổi code cần `code_verifier` mà chỉ client gốc biết, nên code bị chặn trở nên vô dụng.",
      },
      parts: [
        {
          id: "oauth2-code-flow",
          title: "Mô phỏng: Authorization Code + PKCE từng bước",
          intro: [
            "**Mô phỏng Authorization Code + PKCE giúp bạn theo dõi từng request để vẽ lại luồng đăng nhập khi phỏng vấn.**",
            "### Cách xem từng bước",
            "- Bấm từng bước để xem trình duyệt, BFF `shop-web`, Keycloak và `orders-api` gửi gì cho nhau.",
            "- Gặp câu hỏi thì tự trả lời trước khi xem đáp án.",
            "### Năm tình huống cần theo dõi",
            "| Tình huống | Điều cần xem |\n|---|---|\n| Đăng nhập | Các bên trao đổi code và token |\n| Access token hết hạn | Client dùng refresh token để lấy token mới |\n| Token bị sửa hoặc sai `aud` | API kiểm tra token; `aud` là đối tượng nhận token |\n| Code bị chặn, không có PKCE | Kẻ chặn code đổi token thế nào |\n| Code bị chặn, có PKCE | Verifier chặn việc đổi code thế nào |",
            "Token bị sửa và sai `aud` được giải thích kỹ ở phần kiểm tra JWT.",
          ],
          widget: "flow-oauth2-code",
          widgetTitle: "Authorization Code + PKCE từng bước",
        },
      ],
    },
    {
      id: "tokens",
      scene: "tokens",
      title: "Access token, ID token, refresh token",
      intro: [
        "**Access token, ID token và refresh token là ba loại token có nơi nhận khác nhau, giúp tách quyền gọi API, danh tính người dùng và việc lấy token mới.**",
        "### Phân biệt ba token",
        "Luồng ở hai phần trước trả về nhiều loại token. Đừng dùng lẫn chúng:",
        "**OIDC** (OpenID Connect, lớp xác thực danh tính trên OAuth2) dùng ID token để cung cấp danh tính cho client.",
        "| Token | Gửi cho ai? | Dùng làm gì? |\n|---|---|---|\n| Access token | Resource server, tức API | Chứng minh quyền truy cập |\n| ID token | Client | Cho client biết người dùng là ai qua OIDC |\n| Refresh token | Authorization server | Đổi lấy access token mới khi hết hạn |",
        "Bấm từng dòng bên dưới để xem câu nên nói khi phỏng vấn.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em phân biệt token theo nơi nhận và mục đích. Access token gửi cho API để chứng minh quyền truy cập. ID token của OIDC dành cho client biết người dùng là ai, không dùng thay access token gọi API. Refresh token chỉ gửi tới authorization server để lấy access token mới.",
      ],
      widgetTitle: "Ba token và scope",
      cheat: [
        { name: "Access token", one: "Gửi cho API để chứng minh được phép truy cập.", say: "Access token dành cho resource server. Nó ngắn hạn, mang scope, và client không nên đọc nội dung nó. API kiểm tra chữ ký, hạn, iss, aud rồi dùng scope để phân quyền." },
        { name: "ID token", one: "Cho client biết người dùng là ai (OIDC).", say: "ID token là JWT của OIDC chứa danh tính như sub, email, thời điểm đăng nhập, dành cho client. Không gửi nó cho API làm bằng chứng truy cập, vì audience của nó là client." },
        { name: "Refresh token", one: "Đổi lấy access token mới khi hết hạn.", say: "Refresh token dài hạn, chỉ gửi tới authorization server. Vì nhạy cảm nên em dùng rotation: mỗi lần dùng cấp token mới và phát hiện dùng lại token cũ." },
        { name: "Scope", one: "Phạm vi quyền được cấp.", say: "Scope giới hạn client được làm gì, ví dụ read:contacts. Người dùng đồng ý theo scope, và API kiểm tra scope trước khi trả dữ liệu." },
        { name: "Client Credentials", one: "Dịch vụ gọi dịch vụ, không có người dùng.", say: "Khi một job hay service gọi API mà không có người dùng, em dùng Client Credentials: client xác thực bằng secret để lấy access token cho chính nó." },
      ],
      quiz: {
        question: "Client cần biết email và tên người vừa đăng nhập. Dùng token nào?",
        options: ["ID token", "Access token gửi cho API", "Refresh token", "Authorization code"],
        answer: 0,
        explain: "ID token (OIDC) chứa danh tính cho client. Access token dành cho API, không dành cho client đọc danh tính.",
      },
      parts: [
        {
          id: "scope-vs-role",
          title: "Scope và role: hai câu hỏi khác nhau",
          intro: [
            "**Scope giới hạn ứng dụng được làm gì thay người dùng, còn role là vai trò của người dùng trong hệ thống; kiểm tra cả hai để không vượt quyền đã cấp.**",
            "### Ví dụ: xoá đơn hàng cần hai điều kiện",
            "```text\nĐiều kiện cho phép xoá: SCOPE_orders:write và ROLE_ADMIN\nApp có orders:write, người dùng chỉ là USER: không được xoá đơn người khác\nNgười dùng là ADMIN, app chỉ có orders:read: không được ghi",
            "### Scope khác role ở đâu?",
            "| | Scope (phạm vi quyền) | Role (vai trò người dùng) |\n|---|---|---|\n| Câu hỏi | App này được làm gì thay tôi? | Người này được làm gì? |\n| Ví dụ | `orders:read`, `orders:write` | `USER`, `ADMIN` |\n| Giới hạn | Quyền người dùng cấp cho client | Quyền gắn với người dùng trong hệ thống |",
            "- Access token mang scope, nhưng API còn có thể kiểm tra `ROLE_ADMIN`.",
            "- Quyền thực tế là **phần giao**: đủ scope của app và đủ role của người dùng mới được thực hiện hành động yêu cầu cả hai.",
            "### Spring Security đọc quyền thế nào?",
            "**Claim** là trường dữ liệu trong token; **authority** là quyền mà Spring Security dùng để kiểm tra truy cập.",
            "| Claim trong token | Resource server mặc định làm gì? |\n|---|---|\n| `scope` hoặc `scp` | Chuyển thành authority có tiền tố `SCOPE_`, ví dụ `SCOPE_orders:write` |\n| Claim chứa role, ví dụ `roles` | Không tự chuyển thành `ROLE_ADMIN` |",
            "- Muốn đọc claim role, cấu hình `JwtGrantedAuthoritiesConverter` với tên claim và tiền tố phù hợp.",
            "### Bẫy hay gặp",
            "- **Chỉ kiểm tra role:** bỏ qua giới hạn scope mà người dùng đã đồng ý cho app.",
            "- **Tưởng role tự được map:** có role trong token chưa có nghĩa Spring đã tạo `ROLE_ADMIN`.",
          ],
          widgetTitle: "Xoá đơn hàng: kiểm tra gì",
          compare: [
            way(
              "Chỉ kiểm tra role",
              `http.authorizeHttpRequests(a -> a
    .requestMatchers(HttpMethod.DELETE, "/orders/**").hasRole("ADMIN"));`,
              [
                ask("App chỉ xin scope `orders:read`, người dùng là ADMIN", bad("Nếu role đã được map thành authority thì request qua: scope người dùng cấp cho app bị bỏ qua, app làm được nhiều hơn điều người dùng đồng ý.")),
                ask("Chưa cấu hình converter cho claim `roles`", bad("`hasRole(\"ADMIN\")` không bao giờ khớp, vì mặc định chỉ có authority `SCOPE_...`: người dùng ADMIN vẫn bị 403.")),
              ],
              "Role không nói gì về việc người dùng đã cho app quyền nào.",
            ),
            way(
              "Kiểm tra cả scope và role",
              `// converter: claim "roles" -> ROLE_..., claim "scope" -> SCOPE_...
@PreAuthorize("hasAuthority('SCOPE_orders:write') and hasRole('ADMIN')")
public void delete(Long id) { ... }`,
              [
                ask("App chỉ có `orders:read`", ok("403: thiếu `SCOPE_orders:write`.")),
                ask("App có `orders:write`, người dùng chỉ là USER", ok("403: thiếu `ROLE_ADMIN`.")),
                ask("App có `orders:write`, người dùng là ADMIN", ok("Cho qua: đủ cả hai điều kiện.")),
              ],
              "Scope giới hạn app, role giới hạn người dùng; cần cả hai.",
            ),
          ],
          takeaway: {
            lines: [
              "Scope: app được làm gì. Role: người dùng được làm gì. Quyền thật là phần giao của hai, và Spring chỉ tự map `scope` thành `SCOPE_...`.",
            ],
          },
          quiz: {
            question: "Token chứa `scope=orders:read` và `roles=[ADMIN]`. Resource server dùng cấu hình mặc định. Authority nào có sẵn?",
            options: [
              "`ROLE_ADMIN` và `SCOPE_orders:read`",
              "Chỉ `SCOPE_orders:read`; `roles` cần cấu hình converter mới thành `ROLE_ADMIN`",
              "Chỉ `ROLE_ADMIN`",
              "Không có authority nào",
            ],
            answer: 1,
            explain: "`JwtGrantedAuthoritiesConverter` mặc định chỉ đọc claim `scope`/`scp` và thêm tiền tố `SCOPE_`. Claim `roles` phải được cấu hình tên claim và tiền tố mới thành `ROLE_...`.",
          },
        },
      ],
    },
    {
      id: "jwt-validate",
      scene: "jwt-validate",
      senior: true,
      title: "Kiểm tra JWT: đừng tin payload",
      intro: [
        "**Kiểm tra JWT là xác minh chữ ký, thuật toán và các claim trước khi API tin token, để không nhận token bị sửa, hết hạn hoặc cấp sai nơi.**",
        "### Ví dụ: chữ ký đúng nhưng sai API",
        "Hai API `orders-api` và `billing-api` cùng tin một authorization server. Token cấp cho `billing-api` có chữ ký đúng, nhưng `orders-api` không được nhận token đó chỉ vì chữ ký khớp.",
        "```text\nToken dành cho billing-api gửi tới orders-api\nChỉ kiểm tra chữ ký: nhận nhầm token\nKiểm tra thêm aud chứa orders-api: từ chối token",
        "### Vì sao không được tin payload?",
        "**JWT** (JSON Web Token, token gồm các phần dữ liệu và chữ ký) thường được dùng làm access token gửi tới resource server. Cấu trúc là `header.payload.signature`.",
        "- **Payload** (phần dữ liệu) chỉ được encode bằng base64url, không phải mã hoá bí mật. Ai cũng có thể đọc hoặc sửa phần này.",
        "- **Chữ ký** chứng minh payload chưa bị sửa và do chủ khoá ký. Sửa payload không có nghĩa tạo được chữ ký hợp lệ.",
        "- **Claim** (trường dữ liệu trong token) trả lời token có đúng nơi cấp, đúng người nhận và còn hạn không. Các điều này phải được kiểm tra riêng.",
        "### Năm việc cần kiểm tra",
        "| Kiểm tra | Câu hỏi cần trả lời |\n|---|---|\n| Chữ ký | Payload có bị sửa không? Thư viện dùng so sánh hằng thời gian |\n| Thuật toán | Có thuộc thuật toán định trước không, thay vì tin header token? |\n| `exp` (thời điểm hết hạn) | Token còn hạn không? |\n| `iss`, issuer (nơi cấp) | Có đúng authorization server mình tin không? |\n| `aud`, audience (đối tượng nhận) | Token có dành cho chính API này không? |",
        "- **So sánh hằng thời gian** là so sánh không dừng sớm theo vị trí khác biệt.",
        "- Dùng **decoder** (bộ giải mã và kiểm tra token) của thư viện, như Spring Security `NimbusJwtDecoder`, rồi khai báo **policy** (quy tắc kiểm tra) cho `iss`, `aud`, `exp`.",
        "- Đừng tự viết lại phần giải mã. Phần con bên dưới có mẫu đã chạy.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em không tin payload chỉ vì đọc được JWT hay thấy chữ ký đúng. Chữ ký chứng minh dữ liệu chưa bị sửa và do chủ khoá ký, còn API phải kiểm tra riêng exp, iss và aud. Thuật toán cũng phải được cấu hình cố định, không để header của token tự chọn. Trong Spring Security, em dùng NimbusJwtDecoder cùng policy kiểm tra claim thay vì tự viết decoder.",
      ],
      board: {
        title: "5 thứ phải kiểm tra trước khi tin một JWT",
        highlight: "5 thứ phải kiểm tra",
        chips: ["Payload chỉ là base64, ai cũng đọc và sửa được"],
        cards: [
          {
            title: "Kiểm tra token",
            diagram: {
              kind: "hub",
              inputs: [{ label: "chữ ký", mark: "ok" }, { label: "alg", mark: "ok" }, { label: "exp", mark: "ok" }, { label: "iss", mark: "ok" }, { label: "aud", mark: "ok" }],
              center: "Chấp nhận token",
              rulesTitle: "Điều kiện",
              rules: ["Chữ ký: so sánh hằng thời gian", "Thuật toán: chỉ loại định trước", "`exp`: token còn hạn", "`iss`: đúng server đã cấp", "`aud`: dành cho chính API này"],
            },
            notes: ["Chữ ký chỉ cho biết payload chưa bị sửa; `iss`, `aud`, `exp` cho biết token đúng nơi, đúng người nhận, còn hạn."],
            takeaway: "Chữ ký đúng chưa đủ: còn iss, aud, exp",
          },
        ],
        conclusion: "**Kết luận:** đừng tin payload; chỉ nhận token đã qua chữ ký, thuật toán cố định, `exp`, `iss` và `aud`.",
      },
      predict: {
        question: "Kẻ tấn công gửi token có header `alg: none` và không có chữ ký. Bản tự viết bên dưới xử lý thế nào?",
        options: [
          "Chấp nhận, vì không có chữ ký để so",
          "Từ chối ngay ở bước thuật toán, vì chỉ HS256 được chấp nhận",
          "Từ chối vì token hết hạn",
          "Chấp nhận nếu payload hợp lệ",
        ],
        answer: 1,
        explain: "Server cố định thuật toán, nên token tự khai `alg: none` bị loại trước cả bước kiểm tra chữ ký. Giả định: decoder cấu hình một thuật toán cố định, như ở demo đã chạy.",
      },
      widgetTitle: "Bản tự viết để học cơ chế",
      compare: [
        way(
          "Giải mã payload rồi tin luôn",
          `String payload = base64Decode(parts[1]);
if (payload.role.equals("ADMIN")) allow();      // không kiểm tra chữ ký`,
          [
            ask("Kẻ tấn công đổi role thành ADMIN, giữ nguyên chữ ký", bad("Hệ thống tin payload đã bị sửa, kẻ tấn công thành ADMIN.")),
            ask("Token alg none, không có chữ ký", bad("Nếu thư viện chấp nhận `alg: none` thì token không ký vẫn qua.")),
          ],
          "Payload không có gì bảo vệ, tin nó là mở cửa cho giả mạo.",
        ),
        way(
          "Tự viết: chữ ký, thuật toán, hạn",
          `parts = jwt.split(".");
if (!header.alg.equals("HS256")) reject;          // chỉ chấp nhận thuật toán định trước
if (!MessageDigest.isEqual(hmac(parts[0]+"."+parts[1]), signature)) reject;   // so sánh hằng thời gian
if (payload.exp < now) reject;
// demo học cơ chế: bỏ qua iss và aud. Khi làm thật dùng decoder thư viện kèm policy (phần con bên dưới)`,
          [
            ask("Token hợp lệ", ok("Đã chạy: `ok: {\"sub\":\"an\",\"role\":\"USER\",...}`.")),
            ask("Đổi role thành ADMIN, giữ chữ ký", ok("Đã chạy: `rejected: bad signature`.")),
            ask("alg none, hết hạn, sai khoá", ok("Đã chạy: `alg none` bị `rejected: alg not allowed (none)`, quá hạn bị `rejected: expired`, đổi khoá bị `rejected: bad signature`.")),
          ],
          "Đủ để thấy cơ chế chữ ký, thuật toán, hạn; chưa đủ để nhận token thật vì thiếu `iss` và `aud`.",
        ),
      ],
      after: [
        "Trong thực tế dùng thư viện (Spring Security Resource Server, Nimbus) và khai báo policy `iss`, `aud`, `exp`, cùng khoá công khai (JWK Set: danh sách khoá công khai của authorization server, xem bài Security). Nimbus là thư viện JOSE/JWT mà Spring Security dùng bên dưới. Nhưng hãy hiểu rõ thư viện đang kiểm tra những gì; phần con tiếp theo cho thấy từng claim bị chặn thế nào.",
      ],
      trap: {
        title: "Để token tự chọn thuật toán",
        text: "Cho phép header quyết định `alg` dẫn tới hai tấn công. Một là `alg: none`: token không chữ ký vẫn qua. Hai là nhầm thuật toán: server dùng RS256, khoá công khai thì ai cũng có. Kẻ tấn công ghi `alg: HS256` và ký token bằng chính khoá công khai đó làm secret HMAC; server nào nhận HS256 và lấy khoá công khai làm secret để verify sẽ thấy chữ ký hợp lệ, tức ai cũng ký được token. Luôn **cố định** thuật toán được chấp nhận ở phía server.",
      },
      quiz: {
        question: "Vì sao không được tin payload của JWT chưa kiểm tra chữ ký?",
        options: [
          "Vì payload chỉ encode base64, ai cũng sửa được",
          "Vì payload quá dài",
          "Vì payload được mã hoá mạnh",
          "Vì payload luôn rỗng",
        ],
        answer: 0,
        explain: "Đã chạy: đổi role thành ADMIN mà giữ chữ ký cũ thì bị `bad signature`. Không kiểm tra thì kẻ tấn công tự phong ADMIN.",
      },
      parts: [
        {
          id: "jwt-decoder-policy",
          senior: true,
          title: "Decoder thư viện và policy iss, aud, exp",
          intro: [
            "**Policy của decoder là bộ quy tắc kiểm tra nơi cấp, đối tượng nhận và thời hạn, để JWT đúng chữ ký vẫn bị từ chối nếu dùng sai chỗ.**",
            "### Ví dụ: chặn token của billing-api tại orders-api",
            "Decoder chỉ kiểm tra chữ ký vẫn nhận token cấp cho `billing-api` nếu hai API tin cùng khoá. Đoạn dưới cấu hình decoder HS256 cho demo và thêm policy:",
            "```java\nimport javax.crypto.SecretKey;\nimport org.springframework.security.oauth2.core.*;\nimport org.springframework.security.oauth2.jose.jws.MacAlgorithm;\nimport org.springframework.security.oauth2.jwt.*;\n\nclass DecoderPolicy {\n    static NimbusJwtDecoder create(SecretKey key, String issuer) {\n        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(key)\n                .macAlgorithm(MacAlgorithm.HS256).build();\n        OAuth2TokenValidator<Jwt> audience = jwt -> {\n            var recipients = jwt.getAudience();\n            return recipients != null && recipients.contains(\"orders-api\")\n                    ? OAuth2TokenValidatorResult.success()\n                    : OAuth2TokenValidatorResult.failure(new OAuth2Error(\n                            \"invalid_token\", \"aud must contain orders-api\", null));\n        };\n        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(\n                JwtValidators.createDefaultWithIssuer(issuer), audience));\n        return decoder;\n    }\n}",
            "### Ba lớp kiểm tra",
            "- **Chữ ký và thuật toán:** `NimbusJwtDecoder` chỉ nhận thuật toán đã cấu hình cố định.",
            "- **Thời hạn và nơi cấp:** `JwtValidators.createDefaultWithIssuer(issuer)` gộp kiểm tra `exp`, `nbf` (thời điểm token bắt đầu có hiệu lực) và `iss`.",
            "- **Lệch đồng hồ:** theo tài liệu, bộ kiểm tra thời gian cho phép lệch ngắn 60 giây. Đây là giá trị từ tài liệu, không phải kết quả đo.",
            "- **Đối tượng nhận:** Spring Security không tự biết tên API của bạn. Thêm validator (bộ kiểm tra) yêu cầu `aud` chứa tên API.",
            "### Kết quả đã chạy trong bài",
            "Đã chạy thử: Spring Security 6.5.11, `NimbusJwtDecoder`, khoá HS256 để demo gọn, JDK 21; bảy token và hai bộ kiểm tra.",
            "| Token | Chỉ chữ ký, validator luôn thành công | Có policy |\n|---|---|---|\n| `valid` | Nhận | Nhận |\n| Quá hạn | Nhận | Từ chối với lỗi `Jwt expired at ...` |\n| Sai `iss` | Nhận | Từ chối với lỗi `The iss claim is not valid` |\n| Sai `aud` | Nhận | Từ chối với lỗi `aud must contain orders-api` |\n| Payload bị sửa | Từ chối | Từ chối |\n| `alg: none` | Từ chối | Từ chối |\n| `HS512`, ngoài thuật toán cấu hình | Từ chối | Từ chối |",
            "### Khi dùng authorization server thật",
            "- Khoá thường là RSA/EC. Decoder lấy khoá từ **JWKS** (tập khoá công khai) bằng `NimbusJwtDecoder.withJwkSetUri(...)` hoặc `JwtDecoders.fromIssuerLocation(...)`.",
            "- Mẫu lấy khoá từ authorization server thật **chưa được chạy trong bài**.",
            "- Giá trị `aud` phải khớp tên authorization server gắn cho API. Cần chỉnh phía authorization server cho đúng.",
          ],
          widgetTitle: "Chỉ chữ ký, và có policy",
          compare: [
            way(
              "Chỉ kiểm tra chữ ký",
              `NimbusJwtDecoder decoder = NimbusJwtDecoder
    .withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
decoder.setJwtValidator(jwt -> OAuth2TokenValidatorResult.success());   // bỏ mọi policy`,
              [
                ask("Token quá hạn 10 phút", bad("Đã chạy: được nhận.")),
                ask("Token do issuer khác ký cùng khoá, hoặc cấp cho `billing-api`", bad("Đã chạy: được nhận, vì chữ ký đúng.")),
                ask("Payload bị sửa, `alg: none`, `HS512`", ok("Đã chạy: bị từ chối ở bước chữ ký và thuật toán.")),
              ],
              "Chữ ký chặn sửa token, không chặn token đúng chữ ký nhưng sai nơi dùng.",
            ),
            way(
              "Decoder kèm policy iss, aud, exp",
              `OAuth2TokenValidator<Jwt> audience = jwt -> jwt.getAudience().contains("orders-api")
    ? OAuth2TokenValidatorResult.success()
    : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "aud must contain orders-api", null));

decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
    JwtValidators.createDefaultWithIssuer("https://auth.example.test"), audience));`,
              [
                ask("Token hợp lệ (`iss`, `aud` đúng, còn hạn)", ok("Đã chạy: `accepted sub=an role=USER`.")),
                ask("Quá hạn", ok("Đã chạy: `Jwt expired at ...`.")),
                ask("Sai `iss`", ok("Đã chạy: `The iss claim is not valid`.")),
                ask("Sai `aud`", ok("Đã chạy: `aud must contain orders-api`.")),
              ],
              "Mỗi claim một câu hỏi riêng, thiếu câu nào là nhận nhầm token ở câu đó.",
            ),
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["Chữ ký đúng → payload chưa bị sửa → vẫn chưa biết token dành cho ai và còn hạn không → decoder cần policy `iss`, `aud`, `exp`."],
          },
          trap: {
            title: "Dùng ID token làm access token",
            text: "ID token cũng là JWT có chữ ký đúng của cùng authorization server, nhưng `aud` của nó là client, không phải API. Kiểm tra `aud` chặn đúng trường hợp này, nên đừng bỏ bước đó vì \"chữ ký đã khớp\".",
          },
          quiz: {
            question: "`orders-api` nhận một JWT có chữ ký đúng, còn hạn, `iss` đúng, nhưng `aud` là `billing-api`. Nên làm gì?",
            options: [
              "Nhận, vì chữ ký đúng chứng tỏ token thật",
              "Từ chối (401), vì token không dành cho API này",
              "Nhận nếu người dùng trong `sub` có quyền ở `orders-api`",
              "Chỉ từ chối khi token sắp hết hạn",
            ],
            answer: 1,
            explain: "Chữ ký đúng chỉ chứng minh token do authorization server ký. `aud` cho biết token dành cho ai; decoder có policy `aud` từ chối ngay (đã chạy: `aud must contain orders-api`). Giả định: `aud` của API này được authorization server cấp đúng tên `orders-api`.",
          },
        },
      ],
    },
    {
      id: "rotation",
      scene: "rotation",
      senior: true,
      title: "Refresh token rotation và phát hiện dùng lại",
      intro: [
        "**Refresh token rotation là việc cấp refresh token mới và vô hiệu token cũ sau mỗi lần dùng, để phát hiện token bị sao chép khi nó xuất hiện lại.**",
        "### Ví dụ: token đã dùng lại xuất hiện",
        "```text\nClient dùng refresh token R1: server cấp R2 và vô hiệu R1\nCó người gửi lại R1: server phát hiện dùng lại\nServer thu hồi cả family chứa R1 và R2",
        "### Vì sao cần xoay vòng?",
        "- Access token ngắn hạn, nên client cần refresh token để lấy access token mới.",
        "- Refresh token sống lâu. Nếu bị đánh cắp, nó có thể bị dùng để lấy thêm access token.",
        "- Mỗi lần refresh, server cấp refresh token mới và vô hiệu token vừa dùng.",
        "- Token cũ xuất hiện lại là dấu hiệu có bản sao. Server thu hồi cả **family** (nhóm mọi refresh token sinh ra từ cùng một lần đăng nhập).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Refresh token sống lâu nên bị đánh cắp sẽ nguy hiểm hơn access token ngắn hạn. Em dùng rotation: mỗi lần refresh thì cấp token mới và vô hiệu token cũ. Nếu token đã dùng xuất hiện lại, đó là dấu hiệu có bản sao. Server thu hồi cả family, tức nhóm refresh token sinh ra từ cùng một lần đăng nhập.",
      ],
      predict: {
        question: "Người dùng thật đã đổi R1 lấy R2. Sau đó kẻ tấn công gửi lại R1 và server thu hồi cả nhóm. Người dùng thật dùng R2 thì sao?",
        options: [
          "Vẫn dùng được, vì R2 chưa bị dùng",
          "Bị từ chối, R2 thuộc nhóm đã thu hồi nên phải đăng nhập lại",
          "Server cấp R3 cho người dùng thật",
          "Server khoá tài khoản vĩnh viễn",
        ],
        answer: 1,
        explain: "Server không biết ai là kẻ đánh cắp, nên thu hồi cả nhóm. Người dùng thật phải đăng nhập lại, đó là cái giá để chặn kẻ đánh cắp.",
      },
      widgetTitle: "Kẻ tấn công chép được refresh token R1",
      compare: [
        way(
          "Refresh token dùng đi dùng lại",
          `POST /refresh  token=R1   # luôn trả access token mới, R1 vẫn còn hiệu lực`,
          [
            ask("Kẻ tấn công chép được R1", bad("Dùng R1 được mãi mãi, và người dùng thật không hề biết.")),
          ],
          "Token bị đánh cắp dùng được cho tới khi hết hạn.",
        ),
        way(
          "Rotation và phát hiện dùng lại",
          `refresh(R1) -> R2, R1 đánh dấu đã dùng
refresh(R1) lần nữa -> REUSE DETECTED, thu hồi cả nhóm`,
          [
            ask("Người dùng thật refresh R1", ok("Đã chạy: `new token R2`.")),
            ask("Kẻ tấn công dùng lại R1", ok("Đã chạy: `REUSE DETECTED: family revoked`. Cả nhóm bị thu hồi.")),
            ask("Người dùng thật dùng R2 sau đó", bad("Đã chạy: `invalid`. Người dùng phải đăng nhập lại, đây là cái giá chấp nhận được để chặn kẻ đánh cắp.")),
          ],
          "Đánh cắp bị phát hiện ngay lần dùng lại, đổi lại là người dùng thật phải đăng nhập lại.",
        ),
      ],
      after: [
        "Kết hợp: access token ngắn (khoảng 15 phút), refresh token xoay vòng, và lưu refresh token trong cookie `HttpOnly` thay vì `localStorage` để JavaScript không đọc được.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["Token đã dùng xuất hiện lại → có bản sao → thu hồi cả nhóm → cả hai bên phải đăng nhập lại."],
      },
      trap: {
        title: "Xoay vòng nhưng không phát hiện dùng lại",
        text: "Chỉ cấp token mới mà không nhớ token cũ đã dùng thì kẻ tấn công vẫn dùng được token cũ. Phải lưu trạng thái (đã dùng hay chưa) theo nhóm token.",
      },
      quiz: {
        question: "Refresh token R1 đã được đổi lấy R2. Có người gửi lại R1. Server nên làm gì?",
        options: [
          "Thu hồi cả nhóm token vì R1 bị dùng lại, có thể đã bị đánh cắp",
          "Cấp R3 cho người đó",
          "Bỏ qua",
          "Xoá tài khoản",
        ],
        answer: 0,
        explain: "R1 đã dùng rồi mà vẫn xuất hiện nghĩa là có bản sao. Thu hồi cả nhóm buộc cả hai bên phải xác thực lại.",
      },
    },
    {
      id: "chon-luong",
      scene: "chon-luong",
      title: "Bài tập: dùng luồng và token nào?",
      intro: [
        "**Bài tập chọn luồng và token giúp bạn phân biệt cách đăng nhập với mục đích sử dụng từng token.**",
        "### Cách làm",
        "- Mỗi dòng là một tình huống riêng.",
        "- Chọn đáp án phù hợp cho từng tình huống.",
      ],
      widgetTitle: "Chọn luồng và token",
      drill: {
        choices: ["Authorization Code + PKCE", "Client Credentials", "Access token", "ID token", "Refresh token"],
        summary: "Hỏi: có người dùng không, ai là người nhận token, và token sống bao lâu.",
        items: [
          { q: "Ứng dụng mobile cho người dùng đăng nhập bằng Google.", a: "Authorization Code + PKCE", why: "Có người dùng, client công khai không giữ được bí mật." },
          { q: "Job chạy đêm gọi API nội bộ, không có người dùng.", a: "Client Credentials", why: "Dịch vụ xác thực bằng secret để lấy token cho chính nó." },
          { q: "Gửi kèm mỗi request tới resource server để chứng minh được phép truy cập.", a: "Access token", why: "Ngắn hạn, mang scope." },
          { q: "Client cần biết người vừa đăng nhập là ai (sub, email).", a: "ID token", why: "OIDC cung cấp danh tính cho client." },
          { q: "Access token vừa hết hạn, muốn lấy cái mới mà không bắt đăng nhập lại.", a: "Refresh token", why: "Dài hạn, chỉ gửi tới authorization server." },
        ],
      },
    },
    {
      id: "keycloak",
      scene: "keycloak",
      title: "Keycloak: authorization server dùng chung",
      intro: [
        "**Keycloak là identity provider (IdP, máy chủ quản lý danh tính) dùng chung, giúp các app tập trung việc đăng nhập, quản lý user và cấp token thay vì tự viết riêng.**",
        "### Ví dụ: công ty có 5 app",
        "Công ty có web bán hàng, admin, mobile, báo cáo và CRM. Nếu mỗi app tự giữ bảng `users`, form đăng nhập, quên mật khẩu và khoá tài khoản, cùng một việc phải làm lại ở nhiều nơi.",
        "- **MFA** (xác thực nhiều yếu tố) là một trong các chức năng bảo vệ tài khoản được quản lý tập trung.",
        "| Việc | Mỗi app tự làm | Dùng IdP chung |\n|---|---|---|\n| Đăng nhập | Người dùng đăng nhập 5 lần, nhớ 5 mật khẩu | Đăng nhập một lần ở Keycloak, app khác nhận token không hỏi lại mật khẩu |\n| Nhân viên nghỉ việc | Khoá ở 5 chỗ, sót một chỗ là lỗ hổng | Quản lý user tập trung |\n| Bảo vệ tài khoản | Mỗi team tự viết hash mật khẩu, MFA, chống dò mật khẩu: 5 lần cơ hội làm sai | Quản lý chung việc tạo, khoá user, gán role và bật MFA ở một màn hình |",
        "- **SSO** (Single Sign-On, đăng nhập một lần) là cơ chế dùng chung lần đăng nhập giữa các app.",
        "- App lo nghiệp vụ; Keycloak lo đăng nhập và cấp token. Đây là cách một sản phẩm thật đảm nhận vai authorization server đã học ở các phần trước.",
        "### Keycloak và Spring Boot giữ vai gì?",
        "**Bearer token** là token gửi kèm request để chứng minh quyền truy cập; **JWKS** là tập khoá công khai Keycloak công bố.",
        "| Thành phần | Vai trong OAuth2/OIDC | Trách nhiệm |\n|---|---|---|\n| Keycloak | Authorization Server và OpenID Provider (nhà cung cấp danh tính OIDC) | Cấp access token, ID token, refresh token |\n| API Spring Boot | Resource Server | Nhận Bearer token, kiểm tra chữ ký bằng public key từ JWKS của Keycloak rồi phân quyền |\n| Spring Boot tự render trang và chuyển người dùng sang Keycloak | OAuth2 client | Dùng `spring-boot-starter-oauth2-client` để tham gia đăng nhập |",
        "### Bẫy hay gặp",
        "- **Có Keycloak thì bỏ Spring Security:** sai. Keycloak cho biết người dùng là ai, có role gì và ký thông tin vào token; Spring Security vẫn phải kiểm tra chữ ký, `exp`, `iss` và quyết định endpoint cần role nào.",
        "- **Cấp token đồng nghĩa bảo vệ API:** sai. Bỏ phần kiểm tra trong app thì không còn ai kiểm tra token tại API.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Keycloak gom đăng nhập, quản lý user và cấp token về một nơi để nhiều app dùng chung. Nó đóng vai Authorization Server và OpenID Provider, giúp SSO và quản lý tài khoản tập trung. API Spring Boot vẫn là Resource Server: nhận token, kiểm tra chữ ký, thời hạn, nơi cấp rồi phân quyền. Vì vậy Keycloak bổ sung cho Spring Security, không thay thế việc kiểm tra bảo mật trong app.",
      ],
      takeaway: {
        lines: [
          "Keycloak cấp token và quản lý user (Authorization Server, OpenID Provider). App Spring Boot kiểm tra token và phân quyền (Resource Server). Hai thứ bổ sung, không thay thế nhau.",
        ],
      },
      quiz: {
        question: "Team đã dùng Keycloak. Một bạn đề xuất bỏ Spring Security khỏi order-service vì \"Keycloak lo bảo mật rồi\". Đúng không?",
        options: [
          "Đúng, Keycloak tự chặn request tới order-service",
          "Sai: Keycloak chỉ cấp token, order-service vẫn phải kiểm tra token và phân quyền bằng Spring Security (resource server)",
          "Đúng, nếu dùng HTTPS",
          "Sai, vì Keycloak không hỗ trợ JWT",
        ],
        answer: 1,
        explain: "Request đi thẳng tới order-service, không qua Keycloak. Không có ai kiểm tra chữ ký, hạn và role thì token giả hay không có token cũng lọt.",
      },
      parts: [
        {
          id: "keycloak-concepts",
          title: "Realm, client, user, role: các khái niệm của Keycloak",
          intro: [
            "**Realm, client, user và role là các đối tượng cấu hình của Keycloak, giúp tách không gian danh tính, đăng ký app và gán quyền cho người đăng nhập.**",
            "### Ví dụ: realm shop có client order-api",
            "```text\nRealm shop\n  Client order-api: client_id, redirect URI hợp lệ, loại client\n  User: username, mật khẩu đã hash, email, thuộc tính\n  Realm role ADMIN\n  Client role order:read thuộc order-api\nRealm hr: user, client, role tách khỏi shop",
            "Đây là các khái niệm thường gặp khi mở trang admin lần đầu và khi phỏng vấn.",
            "### Các đối tượng và quan hệ",
            "| Khái niệm | Ý nghĩa và quy tắc |\n|---|---|\n| Realm (không gian danh tính) | Giống tenant, tức không gian tách biệt; chứa user, client, role. Realm `shop` không thấy user của `hr` |\n| Client (ứng dụng đăng ký) | Ví dụ `shop-web`, `order-api`; có `client_id`, danh sách redirect URI hợp lệ và loại client |\n| User (người đăng nhập) | Có username, mật khẩu do Keycloak hash, email và thuộc tính |\n| Role (nhãn quyền) | Gán cho user; realm role như `ADMIN` dùng chung realm, client role như `order:read` chỉ có nghĩa với `order-api` |\n| Role mapping (gán role) | Gán role cho user hoặc group; role chỉ vào token khi đã được map |\n| Group (nhóm user) | Ví dụ `kế-toán`; gán role cho group thì mọi thành viên tự có role, không cần gán từng người |",
            "### Hai loại client",
            "| | Confidential client (client giữ được secret) | Public client (client không giữ được secret) |\n|---|---|---|\n| Chạy ở đâu? | Server: backend, service | Trình duyệt: SPA; hoặc app mobile |\n| Vì sao? | Giữ được `client_secret` trên server | Mã nguồn nằm trên máy người dùng, không giữ được secret |\n| Luồng dùng | Authorization Code kèm secret; Client Credentials khi service gọi service | Authorization Code kèm PKCE |",
            "### Export và import realm để cấu hình lặp lại",
            "Cấu hình bấm tay khó lặp lại giữa dev, test và prod. Export realm ra JSON chứa client, role, mapping, rồi import khi khởi động để dựng cùng cấu hình ở các môi trường.",
            "```text\nĐặt file JSON vào: /opt/keycloak/data/import/\nKhởi động container Keycloak với: start-dev --import-realm",
            "- Commit file cấu hình realm vào git để dựng lại được cấu hình.",
            "### Bẫy hay gặp",
            "- **Đặt user ứng dụng trong realm `master`:** realm này chỉ dành cho quản trị Keycloak. Dùng realm của ứng dụng cho user app.",
            "- **Đặt secret trong SPA hoặc mobile:** mã nguồn nằm trên máy người dùng nên không giữ bí mật được. Public client phải dùng Authorization Code kèm PKCE.",
          ],
          takeaway: {
            lines: [
              "Realm chứa tất cả (user, client, role). Client confidential giữ secret và chạy trên server; client public (SPA, mobile) không giữ được secret nên dùng PKCE.",
              "Realm role dùng chung cả realm, client role thuộc một client. Export realm ra JSON để cấu hình lặp lại được.",
            ],
          },
          trap: {
            title: "Đặt client secret vào SPA",
            text: "Đăng ký app React là confidential client rồi nhúng `client_secret` vào bundle JavaScript: ai mở DevTools cũng đọc được secret, và nó không còn là bí mật. SPA phải là **public client** dùng Authorization Code + PKCE.",
          },
          quiz: {
            question: "App mobile mới cần đăng nhập qua Keycloak. Đăng ký client thế nào?",
            options: [
              "Confidential client, nhúng client secret vào app",
              "Public client, dùng Authorization Code + PKCE",
              "Dùng Client Credentials vì không cần người dùng",
              "Tạo một realm riêng cho app mobile và dùng password grant",
            ],
            answer: 1,
            explain: "App mobile chạy trên máy người dùng nên không giữ được secret (giải nén app là thấy). Public client với PKCE chống được việc chặn authorization code mà không cần secret.",
          },
        },
        {
          id: "keycloak-roles-converter",
          senior: true,
          title: "Đọc role của Keycloak trong Spring Boot: vì sao hasRole ra 403",
          intro: [
            "**Converter role của Keycloak chuyển claim chứa role thành authority của Spring Security, để token hợp lệ có role `ADMIN` được kiểm tra đúng bởi `hasRole(\"ADMIN\")`.**",
            "### Ví dụ: alice có ADMIN nhưng vẫn bị 403",
            "Alice đã được gán `ADMIN` trên Keycloak. App có `issuer-uri` đúng và token hợp lệ, nhưng endpoint dùng `hasRole(\"ADMIN\")` vẫn trả **403** (bị từ chối truy cập).",
            "```text\n{\n  \"realm_access\": { \"roles\": [\"ADMIN\", \"offline_access\"] },\n  \"resource_access\": { \"order-api\": { \"roles\": [\"order:read\"] } },\n  \"scope\": \"openid profile\"\n}",
            "### Vì sao role chưa được đọc?",
            "| Claim | Chứa gì? | Converter mặc định đọc không? |\n|---|---|---|\n| `realm_access.roles` | Realm role như `ADMIN`, `offline_access` | Không |\n| `resource_access.<client_id>.roles` | Client role, lồng theo `client_id`, như `order:read` của `order-api` | Không |\n| `scope` hoặc `scp` | Scope; ví dụ `scope` là chuỗi `openid profile` cách nhau bằng dấu cách | Có, thêm tiền tố `SCOPE_` |",
            "- `JwtGrantedAuthoritiesConverter` mặc định không biết `realm_access`. Vì vậy không có `ROLE_ADMIN` để `hasRole(\"ADMIN\")` khớp.",
            "### Sửa: đọc realm role và giữ scope",
            "```java\nimport java.util.*;\nimport org.springframework.core.convert.converter.Converter;\nimport org.springframework.security.core.GrantedAuthority;\nimport org.springframework.security.core.authority.SimpleGrantedAuthority;\nimport org.springframework.security.oauth2.jwt.Jwt;\nimport org.springframework.security.oauth2.server.resource.authentication.*;\n\nclass KeycloakRealmRoleConverter\n        implements Converter<Jwt, Collection<GrantedAuthority>> {\n    private final JwtGrantedAuthoritiesConverter scopes =\n            new JwtGrantedAuthoritiesConverter();\n\n    @Override\n    public Collection<GrantedAuthority> convert(Jwt jwt) {\n        Collection<GrantedAuthority> out = new ArrayList<>(scopes.convert(jwt));\n        Map<String, Object> realm = jwt.getClaimAsMap(\"realm_access\");\n        if (realm != null && realm.get(\"roles\") instanceof Collection<?> roles) {\n            for (Object role : roles) {\n                if (role instanceof String name) {\n                    out.add(new SimpleGrantedAuthority(\"ROLE_\" + name));\n                }\n            }\n        }\n        return out;\n    }\n\n    static JwtAuthenticationConverter authenticationConverter() {\n        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();\n        converter.setJwtGrantedAuthoritiesConverter(new KeycloakRealmRoleConverter());\n        return converter;\n    }\n}",
            "Gắn converter trả về từ `authenticationConverter()` vào cấu hình JWT của resource server bằng `jwtAuthenticationConverter(...)`, như mẫu bên dưới.",
            "### Kết quả đã chạy trong bài",
            "Đã chạy thử: Spring Security 6.5.11, dựng `Jwt` bằng `Jwt.withTokenValue(...)` với đúng ba claim ở ví dụ, không chạy server Keycloak. Kiểm tra bằng `AuthorityAuthorizationManager.hasRole(\"ADMIN\")` sau từng converter.",
            "| Bộ chuyển đổi | Authorities ghi nhận trong lần chạy cũ | `hasRole(ADMIN)` |\n|---|---|---|\n| Mặc định | `[SCOPE_openid, SCOPE_profile]` | `false` |\n| Tự viết, đọc realm role và giữ scope | `[ROLE_ADMIN, ROLE_offline_access, SCOPE_openid, SCOPE_profile]` | `true` |",
            "### Bẫy hay gặp",
            "- **Tưởng converter đọc cả client role:** `hasAuthority(order:read)` vẫn là `false` trong lần chạy cũ. Muốn dùng client role, đọc thêm `resource_access.<client-id>.roles`.",
            "- **Thay role rồi mất scope:** phải giữ kết quả của converter mặc định trước khi thêm `ROLE_`, nếu còn dùng rule kiểm tra `SCOPE_`.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Token hợp lệ nhưng hasRole ADMIN bị 403 có thể do chưa map role của Keycloak. Converter mặc định chỉ đọc scope hoặc scp thành SCOPE_, không đọc realm_access.roles. Em viết converter thêm ROLE_ cho realm role, giữ scope cũ, rồi gắn vào JwtAuthenticationConverter. Nếu dùng client role thì phải đọc thêm resource_access theo đúng client_id.",
          ],
          predict: {
            question: "Token Keycloak có `realm_access.roles = [\"ADMIN\"]` và `scope = \"openid profile\"`. Resource server dùng converter mặc định. Authorities là gì?",
            options: [
              "`[ROLE_ADMIN, SCOPE_openid, SCOPE_profile]`",
              "`[SCOPE_openid, SCOPE_profile]`",
              "`[ADMIN]`",
              "Rỗng, vì token không có claim `roles`",
            ],
            answer: 1,
            explain: "Đã chạy: converter mặc định in ra `[SCOPE_openid, SCOPE_profile]`. Nó chỉ đọc `scope`, bỏ qua `realm_access`, nên `hasRole(\"ADMIN\")` ra `false`.",
          },
          widgetTitle: "Converter mặc định và converter đọc realm_access",
          compare: [
            way(
              "Converter mặc định",
              `# application.yml
spring.security.oauth2.resourceserver.jwt.issuer-uri: http://localhost:8080/realms/shop

http.authorizeHttpRequests(a -> a
        .requestMatchers("/admin/**").hasRole("ADMIN")
        .anyRequest().authenticated())
    .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()));`,
              [
                ask("alice có realm role `ADMIN` gọi `/admin/orders`", bad("403. Authorities chỉ có `[SCOPE_openid, SCOPE_profile]` (đã chạy), không có `ROLE_ADMIN`.")),
                ask("Gọi endpoint chỉ cần `authenticated()`", ok("200: token hợp lệ là đủ, không cần role.")),
              ],
              "Token đúng, xác thực qua, nhưng role nằm ở `realm_access` nên không ai đọc.",
            ),
            way(
              "Converter đọc realm_access.roles",
              `class KeycloakRealmRoleConverter implements Converter<Jwt, Collection<GrantedAuthority>> {
  private final JwtGrantedAuthoritiesConverter scopes = new JwtGrantedAuthoritiesConverter();

  @Override
  public Collection<GrantedAuthority> convert(Jwt jwt) {
    Collection<GrantedAuthority> out = new ArrayList<>(scopes.convert(jwt)); // giữ SCOPE_...
    Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
    if (realmAccess != null && realmAccess.get("roles") instanceof Collection<?> roles) {
      roles.forEach(r -> out.add(new SimpleGrantedAuthority("ROLE_" + r)));
    }
    return out;
  }
}

@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
  var jwtAuth = new JwtAuthenticationConverter();
  jwtAuth.setJwtGrantedAuthoritiesConverter(new KeycloakRealmRoleConverter());
  http.authorizeHttpRequests(a -> a
          .requestMatchers("/admin/**").hasRole("ADMIN")
          .anyRequest().authenticated())
      .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(jwtAuth)));
  return http.build();
}`,
              [
                ask("alice có realm role `ADMIN` gọi `/admin/orders`", ok("Qua. Authorities thành `[ROLE_ADMIN, ROLE_offline_access, SCOPE_openid, SCOPE_profile]` (đã chạy).")),
                ask("Vẫn cần kiểm tra scope", ok("Còn nguyên `SCOPE_...` vì converter gọi lại converter mặc định trước khi thêm role.")),
                ask("Kiểm tra client role `order:read`", bad("Vẫn `false` (đã chạy): converter này chưa đọc `resource_access.order-api.roles`.")),
              ],
              "Map `realm_access.roles` thành `ROLE_...` và giữ `SCOPE_...`.",
            ),
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Keycloak để role ở `realm_access.roles` / `resource_access.<client>.roles` → converter mặc định chỉ đọc `scope` → không có `ROLE_ADMIN` → `hasRole(\"ADMIN\")` ra 403 → viết converter thêm tiền tố `ROLE_` và gắn vào `JwtAuthenticationConverter`.",
            ],
          },
          trap: {
            title: "Converter mới làm mất SCOPE_",
            text: "Viết converter chỉ trả về `ROLE_...` mà quên gọi `JwtGrantedAuthoritiesConverter` mặc định thì mọi rule `hasAuthority('SCOPE_...')` đang chạy bỗng ra 403. Gộp cả hai: scope từ converter mặc định, role từ `realm_access`.",
          },
          quiz: {
            question: "Muốn `hasRole(\"ADMIN\")` khớp với realm role `ADMIN` trong token Keycloak, cần làm gì?",
            options: [
              "Không cần làm gì, Spring Boot tự hiểu token Keycloak",
              "Đổi sang `hasAuthority(\"ADMIN\")`",
              "Viết converter đọc `realm_access.roles`, thêm tiền tố `ROLE_`, gắn vào `JwtAuthenticationConverter` của resource server",
              "Thêm `ADMIN` vào claim `scope` trên Keycloak",
            ],
            answer: 2,
            explain: "Converter mặc định chỉ sinh `SCOPE_...` từ claim `scope`. `hasAuthority(\"ADMIN\")` cũng không khớp vì không có authority nào tên `ADMIN`. Phải map `realm_access.roles` thành `ROLE_ADMIN`.",
          },
        },
      ],
    },
  ],
  cards: [
    { q: "OAuth2 và OIDC khác nhau thế nào?", a: "OAuth2 ủy quyền truy cập (access token). OIDC xây trên OAuth2, thêm xác thực: ID token cho biết người dùng là ai." },
    { q: "Authorization Code flow gồm những bước nào?", a: "Client chuyển người dùng tới authorization server, người dùng đăng nhập và đồng ý, client nhận code ngắn hạn, đổi code lấy token. Dùng state chống CSRF và redirect_uri khớp chính xác." },
    { q: "PKCE hoạt động thế nào?", a: "Client sinh code_verifier, gửi challenge = BASE64URL(SHA256(verifier)) lúc xin code, rồi gửi verifier lúc đổi token. Kẻ chặn code không có verifier nên không đổi được. Dùng S256, không dùng plain." },
    { q: "Access token và ID token khác nhau thế nào?", a: "Access token cho API, ngắn hạn, mang scope. ID token cho client biết danh tính người dùng. Không dùng ID token để gọi API." },
    { q: "Cần kiểm tra gì khi nhận JWT?", a: "Chữ ký (so hằng thời gian), thuật toán cố định phía server (loại alg none), exp, iss, aud. Payload chỉ base64 nên không tin khi chưa kiểm tra chữ ký. Dùng decoder thư viện kèm policy, vì chữ ký đúng chưa nói token dành cho API nào." },
    { q: "Token có chữ ký đúng nhưng aud là API khác thì sao?", a: "Từ chối. Chữ ký chỉ chứng minh token do authorization server ký; aud cho biết token dành cho ai. Spring có sẵn kiểm tra iss và exp (createDefaultWithIssuer), aud thì thêm validator." },
    { q: "Token có đi qua trình duyệt trong Authorization Code flow không?", a: "Không đi qua URL chuyển hướng. App có backend (hoặc BFF) đổi code và giữ token, còn SPA thuần tự đổi code kèm PKCE nên token nằm trong app." },
    { q: "Refresh token rotation là gì?", a: "Mỗi lần dùng cấp token mới và vô hiệu token cũ. Token cũ bị dùng lại thì thu hồi cả nhóm. Người dùng thật phải đăng nhập lại, đó là cái giá để chặn kẻ đánh cắp." },
  ],
  modelAnswer:
    "OAuth2 ủy quyền truy cập bằng access token có scope, OIDC thêm ID token để biết người dùng là ai. Em dùng Authorization Code kèm PKCE S256 cho ứng dụng có người dùng, nên kẻ chặn được code không đổi được token, và Client Credentials cho dịch vụ gọi dịch vụ. Token không đi qua URL chuyển hướng: app có backend giữ token, SPA thuần tự đổi code kèm PKCE. Khi nhận JWT em dùng decoder của thư viện với policy: chữ ký và thuật toán cố định, exp, iss, aud, vì chữ ký đúng mà aud sai thì vẫn là token của API khác. Refresh token em xoay vòng và phát hiện dùng lại để thu hồi cả nhóm, lưu trong cookie HttpOnly, còn access token sống ngắn.",
};
