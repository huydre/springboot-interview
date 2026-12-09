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
        "Một ứng dụng khác muốn đọc danh bạ của bạn. Đưa mật khẩu cho nó thì nó có toàn quyền tài khoản. OAuth2 giống chìa khoá phụ đưa cho người giữ xe: mở được cửa và nổ máy, nhưng không mở được cốp, và lấy lại được bất cứ lúc nào.",
        "OAuth2 có 4 vai:",
        "- **Resource owner**: người dùng.",
        "- **Client**: ứng dụng muốn truy cập.",
        "- **Authorization server**: cấp token.",
        "- **Resource server**: API giữ dữ liệu.",
        "Luồng chuẩn **Authorization Code**: người dùng đăng nhập ở authorization server, client nhận một **code** ngắn hạn, rồi đổi code lấy token. Mật khẩu không bao giờ đến tay client.",
        "Bốn bước:",
        "- **Bước 1**: client chuyển người dùng sang authorization server, kèm `scope` (quyền xin) và `state` (chuỗi ngẫu nhiên client tự sinh, được kiểm tra khi nhận lại để chặn request giả mạo trong CSRF, tức trang khác lừa trình duyệt gọi thay người dùng).",
        "- **Bước 2**: người dùng đăng nhập và đồng ý.",
        "- **Bước 3**: authorization server chuyển người dùng về client kèm **code**.",
        "- **Bước 4**: client gọi thẳng authorization server, đưa code cùng bằng chứng client để đổi lấy token.",
        "Ví dụ đời thường: bạn nhận một **vé nhận hàng** ở quầy. Bạn có thể tự cầm vé ra kho đổi hàng, hoặc nhờ lễ tân đổi và giữ hàng hộ. Vé không phải là hàng, và vé bị lộ cũng chưa lấy được hàng nếu kho còn kiểm tra thêm giấy tờ.",
        "Vì sao trả code rồi mới đổi lấy token, thay vì trả token luôn? Code về tay client qua **URL chuyển hướng trên trình duyệt**, nơi nó có thể lọt vào lịch sử, log, header Referer. Còn token thì **không đi qua URL chuyển hướng**: client gọi riêng endpoint token của authorization server để đổi code. Code bị lộ cũng vô dụng nếu không kèm bằng chứng client (bước 4 trong danh sách trên).",
        "Ai gửi request đổi code thì tuỳ loại client:",
        "- **App có backend** (web render ở server, hoặc SPA đi qua một backend riêng gọi là BFF, backend for frontend): backend đổi code và giữ token. Trình duyệt chỉ giữ cookie phiên, không cầm token.",
        "- **SPA không có backend** (và app mobile): chính code của app gọi endpoint token, kèm PKCE (phần sau). Token nằm trong bộ nhớ của app, nên cần chống XSS và giữ token ngắn hạn.",
        "**Client authentication** ở bước 4: client chứng minh mình là ai, thường bằng `client_secret` được cấp lúc đăng ký. Ứng dụng không giữ được secret (mobile, SPA) thì dùng PKCE ở phần sau.",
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
        "Bước 4 ở phần trước dựa vào `client_secret`. Nhưng ứng dụng mobile và SPA là {{public-client}}, không giữ được secret, nên kẻ chặn được `code` có thể đổi lấy token. Code bị chặn bằng cách nào:",
        "- **Trên mobile**: một app độc có thể đăng ký cùng scheme của redirect URL (ví dụ `myapp://callback`) và nhận code thay app thật.",
        "- **Trên web**: code có thể lọt qua log, lịch sử trình duyệt hay header Referer.",
        "{{pkce}} buộc người đổi code phải chứng minh chính là người đã xin code, qua 3 bước:",
        "- **Sinh verifier**: client sinh `code_verifier` ngẫu nhiên và giữ kín.",
        "- **Gửi challenge**: lúc xin code, gửi `code_challenge = BASE64URL(SHA256(verifier))`.",
        "- **Gửi verifier**: lúc đổi token, gửi `code_verifier` thật để server so lại.",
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
            "Phỏng vấn hay yêu cầu vẽ lại luồng đăng nhập. Bấm từng bước để xem trình duyệt, BFF `shop-web`, Keycloak và `orders-api` gửi gì cho nhau. Ở bước có câu hỏi, hãy tự trả lời trước khi xem.",
            "Năm tình huống: đăng nhập, access token hết hạn rồi refresh, token bị sửa hoặc sai `aud` (xem kỹ ở phần kiểm tra JWT), và code bị chặn khi không có và có PKCE.",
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
        "Luồng ở hai phần trước trả về nhiều loại token, và ba loại hay bị lẫn. Bấm từng dòng để xem câu nên nói khi phỏng vấn.",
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
            "Access token mang scope, nhưng API thường cũng kiểm tra `ROLE_ADMIN`. Hai thứ này có phải một không? Không, vì chúng trả lời hai câu hỏi khác nhau:",
            "- **Scope**: ứng dụng (client) được người dùng cấp quyền làm gì, ví dụ `orders:read`, `orders:write`. Câu hỏi: \"app này được làm gì thay tôi?\"",
            "- **Role**: người dùng là ai trong hệ thống, ví dụ `USER`, `ADMIN`. Câu hỏi: \"người này được làm gì?\"",
            "Quyền thực tế là **phần giao** của cả hai. App có scope `orders:write` nhưng người dùng chỉ là `USER` thì không xoá được đơn của người khác. Người dùng là `ADMIN` nhưng app chỉ xin `orders:read` thì app đó không ghi được, dù người dùng có quyền.",
            "Trong Spring Security, resource server mặc định chuyển claim `scope` (hoặc `scp`) thành authority có tiền tố `SCOPE_`, ví dụ `SCOPE_orders:write`. Claim chứa role (ví dụ `roles`) **không** tự thành `ROLE_ADMIN`: phải cấu hình `JwtGrantedAuthoritiesConverter` (đặt tên claim và tiền tố).",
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
        "Ví dụ: hai API `orders-api` và `billing-api` cùng tin một authorization server. Một token cấp cho `billing-api` có chữ ký hoàn toàn đúng. Nếu `orders-api` chỉ kiểm tra chữ ký thì nhận luôn token đó, dù nó không dành cho mình.",
        "Resource server nhận access token, thường ở dạng JWT. JWT gồm `header.payload.signature`. Payload chỉ là base64 (encode, không phải mã hoá bí mật), ai cũng đọc và sửa được. **Chữ ký chỉ chứng minh payload chưa bị sửa và do chủ khoá ký**; token có đúng nơi, đúng người nhận, còn hạn hay không là việc của các claim, phải kiểm tra riêng.",
        "Mỗi việc kiểm tra trả lời một câu hỏi khác nhau:",
        "- **Chữ ký**: payload có bị sửa không. Thư viện so sánh hằng thời gian.",
        "- **Thuật toán**: chỉ chấp nhận thuật toán định trước, không theo header của token.",
        "- **`exp`**: token còn hạn không.",
        "- **`iss`** (issuer): đúng authorization server mình tin đã cấp không.",
        "- **`aud`** (audience): token có dành cho chính API này không.",
        "Cách làm trong code thật: dùng **decoder của thư viện** (Spring Security `NimbusJwtDecoder`) và khai báo policy `iss`, `aud`, `exp`; đừng tự viết lại phần giải mã. Phần con bên dưới có mẫu đã chạy.",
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
            "Quay lại hai API: token cấp cho `billing-api` đến `orders-api`. Chữ ký đúng, nên decoder chỉ kiểm tra chữ ký sẽ nhận. Cần ba lớp, mỗi lớp trả lời một câu hỏi:",
            "- **Chữ ký và thuật toán**: `NimbusJwtDecoder` với thuật toán cấu hình cố định.",
            "- **Thời hạn và `iss`**: `JwtValidators.createDefaultWithIssuer(issuer)` gộp kiểm tra `exp`/`nbf` (có cho lệch đồng hồ ngắn, theo tài liệu là 60 giây) với kiểm tra `iss`.",
            "- **`aud`**: Spring Security không tự biết API của bạn tên gì, nên bạn thêm một validator kiểm tra `aud` chứa tên API.",
            "Đã chạy trên Spring Security 6.5.11 (`NimbusJwtDecoder`, khoá HS256 để demo cho gọn), JDK 21: bảy token, hai bộ kiểm tra.",
            "- **Chỉ chữ ký (validator luôn thành công)**: token đúng `valid`, quá hạn, sai `iss`, sai `aud` đều được nhận. Chỉ ba token bị từ chối: sửa payload, `alg: none`, và `HS512` (ngoài thuật toán đã cấu hình).",
            "- **Có policy**: chỉ token `valid` được nhận. Quá hạn bị `Jwt expired at ...`, sai `iss` bị `The iss claim is not valid`, sai `aud` bị `aud must contain orders-api`.",
            "Với authorization server thật, khoá thường là RSA/EC và decoder lấy khoá từ JWKS (`NimbusJwtDecoder.withJwkSetUri(...)` hoặc `JwtDecoders.fromIssuerLocation(...)`); mẫu đó chưa được chạy trong bài. `aud` cũng phải khớp tên mà authorization server gắn cho API này, nên chỉnh phía authorization server cho đúng.",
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
        "Access token ngắn hạn, nên client cần refresh token để lấy cái mới. Refresh token sống lâu nên bị đánh cắp là nguy hiểm. **Rotation**: mỗi lần dùng refresh token, server cấp token mới và **vô hiệu token cũ**. Nếu token cũ xuất hiện lại, nghĩa là có người đã chép nó, nên server thu hồi cả nhóm token (**family**: mọi refresh token sinh ra từ cùng một lần đăng nhập).",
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
      intro: ["Mỗi dòng là một tình huống. Chọn đáp án phù hợp."],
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
        "Các phần trước nói về \"authorization server\" như một vai trừu tượng. Trong dự án thật, ai đóng vai đó? Thường là một **identity provider** (IdP, máy chủ quản lý danh tính) như Keycloak, chứ không phải mỗi app tự viết.",
        "Bài toán: công ty có 5 app (web bán hàng, admin, mobile, báo cáo, CRM). Nếu app nào cũng tự có bảng `users`, form đăng nhập, quên mật khẩu, khoá tài khoản thì:",
        "- **Người dùng** phải đăng nhập 5 lần, nhớ 5 mật khẩu.",
        "- **Nhân viên nghỉ việc** phải khoá ở 5 chỗ, sót một chỗ là lỗ hổng.",
        "- **Mỗi team** tự viết lại hash mật khẩu, MFA, chống dò mật khẩu: 5 lần cơ hội làm sai.",
        "IdP gom phần đó về một chỗ:",
        "- **SSO** (Single Sign-On): đăng nhập một lần ở Keycloak, các app khác nhận token mà không hỏi lại mật khẩu.",
        "- **Quản lý user tập trung**: tạo, khoá, gán role, bật MFA ở một màn hình.",
        "- **Tách trách nhiệm**: app lo nghiệp vụ, Keycloak lo đăng nhập và cấp token.",
        "Vai trò trong OAuth2/OIDC: **Keycloak là Authorization Server và OpenID Provider** (cấp access token, ID token, refresh token). **App Spring Boot là Resource Server**: nhận Bearer token, kiểm tra chữ ký bằng public key Keycloak công bố (JWKS), rồi phân quyền. Nếu app Spring Boot tự render trang và tự chuyển người dùng sang Keycloak đăng nhập thì nó còn là **OAuth2 client** (`spring-boot-starter-oauth2-client`).",
        "Keycloak có thay Spring Security không? **Không, hai thứ bổ sung nhau.** Keycloak trả lời \"người này là ai, có role gì\" và ký điều đó vào token. Spring Security trong app vẫn phải kiểm tra token (chữ ký, `exp`, `iss`) và quyết định endpoint nào cần role nào. Bỏ Spring Security thì token không ai kiểm tra.",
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
            "Mở trang admin của Keycloak lần đầu sẽ thấy một loạt khái niệm. Phỏng vấn hay hỏi đúng các khái niệm này:",
            "- **Realm**: một không gian tách biệt, giống một tenant. User, client, role đều nằm **bên trong** một realm; realm `shop` không thấy user của realm `hr`. Realm `master` chỉ để quản trị Keycloak, đừng đặt user của app vào đó.",
            "- **Client**: một ứng dụng đăng ký để dùng Keycloak, ví dụ `shop-web`, `order-api`. Mỗi client có `client_id`, danh sách redirect URI hợp lệ, và loại client.",
            "- **User**: người đăng nhập, có username, mật khẩu (Keycloak hash), email, thuộc tính.",
            "- **Role**: nhãn quyền gán cho user. Có hai loại: **realm role** dùng chung cả realm (ví dụ `ADMIN`), và **client role** chỉ có nghĩa với một client (ví dụ role `order:read` của client `order-api`).",
            "- **Role mapping**: việc gán role cho user (hoặc cho group). Role chỉ vào token khi đã được map.",
            "- **Group**: nhóm user, ví dụ `kế-toán`. Gán role cho group thì mọi thành viên tự có role đó, đỡ phải gán từng người.",
            "Client có hai loại, và đây là câu hay bị hỏi nhất:",
            "- **Confidential client**: chạy trên server (backend, service), giữ được **client secret**. Dùng được Authorization Code kèm secret, hoặc Client Credentials khi service gọi service.",
            "- **Public client**: SPA chạy trong trình duyệt, app mobile. Mã nguồn nằm trên máy người dùng nên **không giữ được secret**; bắt buộc dùng Authorization Code kèm **PKCE** (phần PKCE ở trên).",
            "Cấu hình bấm tay trên màn hình admin rất khó lặp lại giữa dev, test, prod. Keycloak cho **export realm ra file JSON** (chứa client, role, mapping) và **import** khi khởi động, ví dụ chạy container với `start-dev --import-realm` và đặt file vào `/opt/keycloak/data/import/`. File đó commit vào git, môi trường nào cũng dựng ra cùng một cấu hình.",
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
            "Đã gán role `ADMIN` cho alice trên Keycloak, app cấu hình resource server đúng `issuer-uri`, token hợp lệ. Vậy mà endpoint `hasRole(\"ADMIN\")` vẫn trả **403**. Vì sao?",
            "Keycloak đặt role vào access token ở chỗ riêng của nó, không phải claim `scope`:",
            "- **Realm role**: `\"realm_access\": { \"roles\": [\"ADMIN\", \"offline_access\"] }`.",
            "- **Client role**: `\"resource_access\": { \"order-api\": { \"roles\": [\"order:read\"] } }`, lồng theo `client_id`.",
            "- **Scope**: `\"scope\": \"openid profile\"`, chuỗi cách nhau bằng dấu cách.",
            "Mà `JwtGrantedAuthoritiesConverter` mặc định của Spring chỉ đọc claim `scope` (hoặc `scp`) và thêm tiền tố `SCOPE_`. Nó không biết `realm_access` là gì, nên không có `ROLE_ADMIN`. Cách sửa: viết converter đọc `realm_access.roles`, thêm tiền tố `ROLE_`, rồi gắn vào `JwtAuthenticationConverter`.",
            "Đã chạy trên Spring Security 6.5.11: dựng một `Jwt` bằng `Jwt.withTokenValue(...)` có đúng ba claim ở trên (không chạy server Keycloak), đưa qua converter mặc định rồi qua converter tự viết, kiểm tra bằng `AuthorityAuthorizationManager.hasRole(\"ADMIN\")`:",
            "- **Mặc định**: authorities `[SCOPE_openid, SCOPE_profile]`, `hasRole(ADMIN)` ra `false`.",
            "- **Converter tự viết**: authorities `[ROLE_ADMIN, ROLE_offline_access, SCOPE_openid, SCOPE_profile]`, `hasRole(ADMIN)` ra `true`.",
            "- **Client role**: `hasAuthority(order:read)` vẫn `false`, vì converter này chỉ đọc realm role. Muốn dùng client role thì đọc thêm `resource_access.<client-id>.roles`.",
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
