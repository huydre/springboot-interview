import type { Flow } from "../../components/flow-sim";

/**
 * Authorization Code + PKCE walked message by message. Facts match the oauth2-oidc lesson:
 * Keycloak realm `shop` as authorization server, a Spring Boot BFF (`oauth2Login()`) keeps the tokens and the browser
 * only holds an HttpOnly session cookie, `orders-api` is the resource server checking signature via JWKS, exp, iss, aud
 * (measured message `aud must contain orders-api`), mobile public client with `myapp://callback`, S256 challenge from RFC 7636.
 */
export const OAUTH2_CODE_FLOW: Flow = {
  nodes: [
    { id: "browser", label: "Trình duyệt", sub: "alice", icon: "client", x: 130, y: 250 },
    { id: "attacker", label: "Kẻ tấn công", sub: "cầm token lạ", icon: "client", x: 130, y: 250 },
    { id: "mobile", label: "App mobile", sub: "public client", icon: "client", x: 130, y: 95 },
    { id: "evil", label: "App độc", sub: "cùng scheme myapp://", icon: "client", x: 130, y: 400 },
    { id: "kc", label: "Keycloak", sub: "realm shop", icon: "keycloak", x: 500, y: 95 },
    { id: "bff", label: "shop-web (BFF)", sub: "Spring Boot, oauth2Login", icon: "spring", x: 500, y: 400 },
    { id: "api", label: "orders-api", sub: "resource server", icon: "spring", x: 860, y: 400 },
  ],
  scenarios: [
    {
      id: "login",
      name: "Đăng nhập",
      intro: "alice bấm **Đăng nhập** trên `shop-web`. `shop-web` là BFF: backend đổi code và giữ token, trình duyệt chỉ giữ cookie phiên. BFF dùng cả `client_secret` lẫn PKCE `S256`.",
      nodes: ["browser", "kc", "bff", "api"],
      steps: [
        { from: "browser", to: "bff", label: "GET /oauth2/authorization/keycloak", note: "Đường dẫn mặc định mà Spring Security `oauth2Login()` dùng để bắt đầu đăng nhập với client `keycloak`." },
        {
          from: "bff", to: "browser", label: "302 /auth ?state&code_challenge",
          guess: { question: "BFF gửi gì kèm lệnh chuyển hướng sang Keycloak?", options: ["`client_secret`", "`state` và `code_challenge`", "`code_verifier`", "Mật khẩu của alice"], answer: 1 },
          note: "BFF sinh `state` và `code_verifier`, giữ cả hai trong session. URL chỉ mang `code_challenge = BASE64URL(SHA256(verifier))`, nên lộ URL cũng không lộ verifier.",
        },
        { from: "browser", to: "kc", label: "alice đăng nhập, đồng ý", note: "Mật khẩu chỉ nhập ở Keycloak. `shop-web` không bao giờ thấy nó." },
        { from: "kc", to: "browser", label: "302 callback?code=abc&state", note: "Code đi qua URL trình duyệt, nơi có thể lọt vào lịch sử, log, Referer. Vì vậy code sống ngắn và một mình nó chưa đủ." },
        { from: "browser", to: "bff", label: "GET /login/oauth2/code/keycloak", note: "BFF so `state` nhận về với `state` đã gửi để chặn CSRF, rồi mới đổi code." },
        {
          from: "bff", to: "kc", label: "POST /token code+verifier+secret",
          guess: { question: "Bước đổi code lấy token đi đường nào?", options: ["Qua URL chuyển hướng trên trình duyệt", "BFF gọi thẳng endpoint token của Keycloak", "JavaScript trong trang gọi"], answer: 1 },
          note: "Request riêng từ server tới server. Keycloak tính lại `SHA256(verifier)`, so với challenge đã lưu, và kiểm tra `client_secret`.",
        },
        { from: "kc", to: "bff", label: "access + refresh + ID token", tone: "ok", note: "Có scope `openid` nên kèm ID token để BFF biết alice là ai. Ba token nằm ở BFF; trình duyệt chỉ nhận cookie phiên `HttpOnly`." },
        { from: "bff", to: "api", label: "GET /orders Bearer eyJ…", note: "BFF gắn access token vào request. `orders-api` kiểm tra chữ ký bằng khoá công khai lấy từ JWKS của Keycloak (cache theo `kid`), rồi `exp`, `iss`, `aud`." },
        { from: "api", to: "bff", label: "200 đơn hàng của alice", tone: "ok", note: "Token đạt đủ điều kiện. BFF trả dữ liệu cho trình duyệt qua cookie phiên." },
      ],
      end: "Mật khẩu chỉ ở Keycloak, token chỉ ở BFF, trình duyệt chỉ có cookie. Code đi qua URL nhưng vô dụng nếu thiếu `code_verifier` và `client_secret`.",
      endTone: "good",
    },
    {
      id: "refresh",
      name: "Token hết hạn",
      intro: "15 phút sau, access token của alice đã quá `exp`. Refresh token vẫn còn hạn. alice mở lại trang đơn hàng.",
      nodes: ["browser", "kc", "bff", "api"],
      steps: [
        { from: "browser", to: "bff", label: "GET /orders + cookie phiên", note: "Trình duyệt chỉ gửi cookie, không biết gì về token." },
        {
          from: "bff", to: "bff", label: "access token quá exp", tone: "warn",
          guess: { question: "Access token đã hết hạn. BFF nên làm gì?", options: ["Gửi luôn, API tự gia hạn", "Bắt alice đăng nhập lại", "Dùng refresh token xin access token mới", "Tự sửa `exp` trong payload"], answer: 2 },
          note: "`OAuth2AuthorizedClientManager` của Spring thấy token đã hết hạn (có trừ hao lệch đồng hồ 60 giây) nên refresh trước khi gọi API. Gửi token hết hạn đi thì API chỉ trả 401.",
        },
        { from: "bff", to: "kc", label: "POST /token grant=refresh_token", note: "Refresh token chỉ gửi tới authorization server, không bao giờ gửi cho API. BFF kèm `client_secret`." },
        { from: "kc", to: "bff", label: "access mới + refresh R2", tone: "ok", note: "Nếu realm bật rotation, Keycloak cấp R2 và vô hiệu R1; R1 xuất hiện lại là dấu hiệu bị chép." },
        { from: "bff", to: "api", label: "GET /orders Bearer (mới)", note: "Token mới có `exp` mới, chữ ký vẫn của Keycloak." },
        {
          from: "api", to: "bff", label: "200 đơn hàng", tone: "ok",
          guess: { question: "`orders-api` có cần gọi Keycloak để hỏi token mới có hợp lệ không?", options: ["Có, mỗi request đều hỏi", "Không: tự kiểm tra chữ ký bằng khoá JWKS đã cache", "Chỉ khi token là refresh token"], answer: 1 },
          note: "JWT tự mang đủ thông tin. Khoá ký không đổi thì API không cần gọi Keycloak.",
        },
        { from: "bff", to: "browser", label: "200 trang đơn hàng", tone: "ok", note: "alice không phải đăng nhập lại và không thấy gì xảy ra." },
      ],
      end: "Access token ngắn hạn giới hạn thiệt hại khi lộ; refresh token giữ trải nghiệm liền mạch và chỉ đi giữa BFF và Keycloak.",
      endTone: "good",
    },
    {
      id: "reject",
      name: "Token giả, sai aud",
      intro: "Kẻ tấn công gọi thẳng `orders-api` hai lần: một token đã sửa payload, và một token thật nhưng cấp cho `billing-api`. Decoder có policy `iss`, `aud`, `exp`.",
      nodes: ["attacker", "kc", "api"],
      steps: [
        { from: "attacker", to: "attacker", label: "sửa role USER thành ADMIN", tone: "warn", note: "Payload chỉ là base64, ai cũng sửa được. Chữ ký cũ được giữ nguyên." },
        { from: "attacker", to: "api", label: "GET /orders Bearer (đã sửa)", note: "Request đi thẳng tới API, không qua Keycloak." },
        { from: "api", to: "kc", label: "GET /realms/shop/…/certs", note: "Decoder lấy JWKS (khoá công khai) của Keycloak theo `kid`, thường chỉ lần đầu rồi cache." },
        {
          from: "api", to: "attacker", label: "401 invalid_token", tone: "ok",
          guess: { question: "Payload bị sửa, chữ ký giữ nguyên. Kết quả?", options: ["Qua, vì chữ ký là thật", "401: chữ ký không còn khớp payload", "403 vì role ADMIN không có quyền"], answer: 1 },
          note: "Chữ ký được tính trên header và payload, sửa một ký tự là không khớp. Spring trả 401 kèm `WWW-Authenticate: Bearer error=\"invalid_token\"`.",
        },
        { from: "attacker", to: "api", label: "GET /orders Bearer (aud=billing)", note: "Token thật do Keycloak ký, còn hạn, `iss` đúng, nhưng `aud` là `billing-api`." },
        {
          from: "api", to: "attacker", label: "401 aud must contain orders-api", tone: "ok",
          guess: { question: "Chữ ký đúng, còn hạn, `iss` đúng, chỉ `aud` sai. Kết quả?", options: ["200, vì chữ ký chứng minh token thật", "401, token không dành cho API này", "200 nếu `sub` có quyền ở `orders-api`"], answer: 1 },
          note: "Chữ ký chỉ chứng minh Keycloak đã ký. Validator `aud` mới trả lời \"token này cho ai\". Cùng lý do, ID token (có `aud` là client) cũng bị chặn ở đây.",
        },
      ],
      end: "Chữ ký chặn token bị sửa; `aud` chặn token thật nhưng dùng sai chỗ. Bỏ validator `aud` thì token thứ hai lọt.",
      endTone: "good",
    },
    {
      id: "no-pkce",
      name: "Chặn code, không PKCE",
      intro: "App mobile là public client, không giữ được secret, và **không** dùng PKCE. Một app độc trên cùng máy đã đăng ký cùng scheme `myapp://callback`.",
      nodes: ["mobile", "evil", "kc", "api"],
      steps: [
        { from: "mobile", to: "kc", label: "GET /auth (không PKCE)", note: "App mở trang đăng nhập Keycloak, chỉ kèm `client_id`, `scope`, `state`." },
        { from: "kc", to: "evil", label: "myapp://callback?code=abc", tone: "warn", note: "Hệ điều hành giao URL cho app độc vì nó cũng đăng ký scheme này. Code rơi vào tay kẻ tấn công." },
        {
          from: "evil", to: "kc", label: "POST /token code=abc&client_id",
          guess: { question: "Public client không có secret, không có PKCE. Keycloak đổi code cho app độc không?", options: ["Không, Keycloak nhận ra app lạ", "Có: `code` và `client_id` công khai là đủ", "Chỉ khi app độc biết mật khẩu alice"], answer: 1 },
          note: "Không có gì phân biệt app thật với app độc: `client_id` là công khai.",
        },
        { from: "kc", to: "evil", label: "200 access_token", tone: "bad", note: "Code bị lộ là token bị lộ." },
        { from: "evil", to: "api", label: "GET /orders Bearer eyJ…", tone: "bad", note: "Token thật: chữ ký, `iss`, `aud` đều đúng." },
        { from: "api", to: "evil", label: "200 đơn hàng của alice", tone: "bad", note: "API không thể biết ai đang cầm token. Kiểm tra JWT kỹ đến đâu cũng không cứu được ở đây." },
      ],
      end: "Lỗ hổng nằm ở bước đổi code, không ở API. Bấm **Chặn code, có PKCE** để xem cách chặn.",
      endTone: "bad",
    },
    {
      id: "pkce",
      name: "Chặn code, có PKCE",
      intro: "Cùng app độc, nhưng app mobile dùng PKCE `S256`.",
      nodes: ["mobile", "evil", "kc", "api"],
      steps: [
        { from: "mobile", to: "mobile", label: "sinh code_verifier", note: "Chuỗi ngẫu nhiên, giữ kín trong bộ nhớ app, không bao giờ đi qua URL." },
        { from: "mobile", to: "kc", label: "GET /auth code_challenge=E9Mel…", note: "Gửi `BASE64URL(SHA256(verifier))`. Với verifier mẫu của RFC 7636, challenge là `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM`. Keycloak lưu challenge cùng code." },
        { from: "kc", to: "evil", label: "myapp://callback?code=abc", tone: "warn", note: "App độc vẫn chặn được code như trước." },
        { from: "evil", to: "kc", label: "POST /token, thiếu verifier", note: "App độc có code và `client_id`, nhưng không có verifier. Challenge trên URL không giúp được: SHA256 không đảo ngược được." },
        {
          from: "kc", to: "evil", label: "400 invalid_grant", tone: "ok",
          guess: { question: "Keycloak xử lý request đổi code thiếu verifier thế nào?", options: ["Vẫn cấp token vì code đúng", "Từ chối: không có verifier khớp với challenge đã lưu", "Cấp token chỉ đọc"], answer: 1 },
          note: "Server so `BASE64URL(SHA256(verifier))` với challenge đã lưu. Thiếu hoặc sai là từ chối, code bị chặn trở nên vô dụng.",
        },
      ],
      end: "Cột `orders-api` không có mũi tên: kẻ tấn công không có token để gọi. Dùng `S256`, không dùng `plain`, và bật PKCE cho **mọi** client dùng Authorization Code.",
      endTone: "good",
    },
  ],
};
