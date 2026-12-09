import timeline from "../timelines/security.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Outputs from a Spring Boot 3.5 project (Spring Security 6, oauth2-resource-server, HS256 tokens signed in tests) on JDK 21;
// see study note 03.09. RS256 is described, not run.
export const security: Lesson = {
  slug: "security",
  crumb: "Spring Security & JWT",
  videoDir: "/videos/spring-security-jwt",
  // Per-scene clips cut by `video-kit/pipeline.py security-video publish`, which also rewrites videoVersion.
  videoVersion: "1fa80eb0",
  scenes: timeline as Scene[],
  title: "Spring Security & JWT",
  subtitle:
    "Filter chain, authentication và authorization, cấu hình SecurityFilterChain, cấu trúc JWT, HS256 với RS256, access và refresh token, BCrypt, CORS với CSRF, @PreAuthorize và OWASP cơ bản.",
  openingQuiz: {
    question: "Ai có JWT trong tay thì đọc được gì?",
    options: [
      "Không đọc được gì vì JWT được mã hoá",
      "Đọc được toàn bộ header và payload bằng base64url decode, nhưng không sửa được mà không bị phát hiện",
      "Chỉ đọc được header",
      "Đọc và sửa được tuỳ ý",
    ],
    answer: 1,
    explain: "Encode không phải encrypt. Đã thử đổi USER thành ADMIN và giữ chữ ký cũ: 401 Invalid signature.",
  },
  roadmap: [
    "Chặng 1: filter chain, filter tự viết, 401 với 403, cấu hình SecurityFilterChain, session hay JWT.",
    "Chặng 2: JWT, HS256 với RS256, access và refresh token, BCrypt.",
    "Chặng 3: CORS với CSRF, chống CSRF khi dùng cookie, @PreAuthorize, OWASP cơ bản.",
  ],
  sections: [
    {
      id: "filter-chain",
      title: "Phần 1: Filter chain",
      scene: "chain",
      intro: [
        "**Filter chain (chuỗi bộ lọc) của Spring Security kiểm tra request trước `DispatcherServlet`, để xác thực người gọi và kiểm tra quyền trước khi vào controller.**",
        "### Ví dụ: đường đi của một request",
        "```text\nRequest\n  DelegatingFilterProxy\n  FilterChainProxy\n  SecurityFilterChain khớp URL\n  DispatcherServlet\n  Controller",
        "Giống cửa an ninh sân bay: request phải qua lần lượt từng chốt rồi mới tới cửa lên máy bay.",
        "### Ba lớp của chain",
        "| Lớp | Việc làm |\n|---|---|\n| `DelegatingFilterProxy` | Filter của servlet container, tìm bean khi cần (lazy) |\n| `FilterChainProxy` | Nhận việc từ proxy và chuyển tới chain phù hợp |\n| `SecurityFilterChain` | Khớp URL và chứa các filter bảo mật thật |",
        "Đã chạy thử: project demo in ra 14 filter trong chain.",
        "| Filter tiêu biểu | Việc làm |\n|---|---|\n| `CorsFilter` | Xử lý CORS, cơ chế cho phép browser đọc response khác origin (Phần 6) |\n| `BearerTokenAuthenticationFilter` | Verify JWT, token có chữ ký, rồi đặt `Authentication`, thông tin xác thực của người gọi |\n| `ExceptionTranslationFilter` | Chuyển lỗi kiểm tra quyền thành phản hồi 401 hoặc 403 |\n| `AuthorizationFilter` | Kiểm tra quyền |",
        "### Vì sao có lúc 401, có lúc 403?",
        "- `ExceptionTranslationFilter` đứng **trước** `AuthorizationFilter` và bọc lời gọi tới filter phía sau trong `try/catch`.",
        "- Khi `AuthorizationFilter` ném `AccessDeniedException`, request **anonymous** (chưa đăng nhập) nhận 401.",
        "- Request đã đăng nhập nhưng thiếu quyền nhận 403.",
        "### Bẫy hay gặp",
        "- **`@RestControllerAdvice` không bắt exception từ filter.** Advice xử lý lỗi bên trong `DispatcherServlet`, còn filter đứng trước servlet này.",
        "- **Muốn body `ProblemDetail` cho lỗi bảo mật phải cấu hình đúng chỗ.** `ProblemDetail` là body mô tả lỗi HTTP; dùng `AuthenticationEntryPoint` cho 401 và `AccessDeniedHandler` cho 403.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Spring Security dùng chuỗi Servlet Filter đứng trước DispatcherServlet để xác thực và kiểm tra quyền. DelegatingFilterProxy tìm bean, FilterChainProxy chọn SecurityFilterChain phù hợp với URL. ExceptionTranslationFilter bọc AuthorizationFilter và chuyển lỗi thiếu quyền thành 401 nếu chưa đăng nhập, hoặc 403 nếu đã đăng nhập. Lỗi trong filter không tới RestControllerAdvice, nên body lỗi cần AuthenticationEntryPoint và AccessDeniedHandler.",
      ],
      board: {
        title: "Request đi qua Spring Security thế nào",
        highlight: "Spring Security",
        chips: ["Filter chạy trước DispatcherServlet", "Exception trong filter không tới @RestControllerAdvice"],
        cards: [
          {
            title: "Chuỗi filter",
            diagram: {
              kind: "flow",
              steps: ["Request", "CorsFilter", "Bearer: verify JWT", "AuthorizationFilter"],
              ok: ["Đủ quyền", "Tới controller"],
              bad: ["Thiếu quyền", "AccessDeniedException"],
            },
            notes: ["`BearerTokenAuthenticationFilter` verify JWT và đặt `Authentication`.", "`ExceptionTranslationFilter` đứng trước `AuthorizationFilter` và bọc nó trong try/catch."],
            takeaway: "Mọi request phải qua từng chốt trước khi tới controller",
          },
          {
            title: "401 hay 403",
            diagram: {
              kind: "flow", neutral: true,
              steps: ["AuthorizationFilter ném lỗi", "ExceptionTranslationFilter bắt"],
              ok: ["Đã đăng nhập, thiếu quyền", "403"],
              bad: ["Anonymous", "401"],
            },
            notes: ["Cùng một `AccessDeniedException`, mã lỗi tuỳ request đã đăng nhập hay chưa."],
            takeaway: "401 là chưa biết bạn là ai, 403 là biết rồi nhưng không đủ quyền",
          },
          {
            title: "Body lỗi của filter",
            diagram: {
              kind: "pipe",
              from: "Lỗi trong filter",
              via: "AuthenticationEntryPoint",
              to: "Body ProblemDetail",
              skipped: ["@RestControllerAdvice"],
              skippedLabel: "Không bắt được",
            },
            notes: ["Advice chỉ bắt lỗi bên trong `DispatcherServlet`, mà filter chạy trước nó.", "Body cho 403 thì cấu hình `AccessDeniedHandler`."],
            takeaway: "Muốn body lỗi cho 401 và 403 thì cấu hình đúng hai handler của filter",
          },
        ],
        conclusion: "**Kết luận:** security nằm trong chuỗi filter trước controller, nên lỗi của nó cũng phải xử lý ở tầng filter.",
      },
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["Filter chạy trước `DispatcherServlet` → `@RestControllerAdvice` không bắt được lỗi 401 và 403 → dùng `AuthenticationEntryPoint` và `AccessDeniedHandler`."],
      },
      trap: {
        title: "@Async không tự có user",
        text: "`SecurityContextHolder` lưu user trong ThreadLocal, tức gắn với thread đang chạy request. Method `@Async` chạy ở thread khác nên không thấy user đó.",
      },
      quiz: {
        question: "Vì sao cần DelegatingFilterProxy?",
        options: [
          "Để chạy nhanh hơn",
          "Container khởi tạo filter độc lập với Spring context; proxy lazy tìm bean springSecurityFilterChain nên logic security là Spring bean, dùng được DI",
          "Để thay DispatcherServlet",
          "Để bật CSRF",
        ],
        answer: 1,
        explain: "Servlet container tạo filter trước khi Spring tạo xong bean. DelegatingFilterProxy là filter của container, tới lúc có request mới tìm bean springSecurityFilterChain và chuyển việc cho nó.",
      },
      parts: [
        {
          id: "custom-filter",
          title: "Tự viết một filter: OncePerRequestFilter",
          intro: [
            "**`OncePerRequestFilter` là lớp nền để viết filter riêng, tránh xử lý lặp trong cùng request dispatch khi cần cơ chế xác thực như `X-API-Key`.**",
            "### Ví dụ: thêm filter cho đối tác gọi bằng API key",
            "```java\nhttp.addFilterBefore(\n    new ApiKeyFilter(keys),\n    UsernamePasswordAuthenticationFilter.class\n);",
            "`ApiKeyFilter` là filter riêng kế thừa `OncePerRequestFilter`; `keys` chứa thông tin kiểm tra API key. Cấu hình trên đặt nó trước filter đăng nhập `UsernamePasswordAuthenticationFilter`.",
            "Đã chạy thử: chain của project demo có sẵn 14 filter; filter riêng chỉ cần khi có cơ chế xác thực khác, chẳng hạn header `X-API-Key` thay vì JWT.",
            "### Ba bước trong filter xác thực",
            "- **Đọc thông tin đăng nhập** từ header hoặc cookie của request.",
            "- **Hợp lệ thì đặt `Authentication` vào `SecurityContextHolder`.** Đây là nơi giữ thông tin người dùng đã xác thực của request.",
            "- **Gọi `chain.doFilter(...)` để đi tiếp trong luồng này.** Thiếu header thì không tự trả 401; để request tiếp tục. Nếu tài nguyên cần đăng nhập, `AuthorizationFilter` từ chối anonymous và `ExceptionTranslationFilter` trả 401.",
            "### Phạm vi chạy một lần",
            "- `OncePerRequestFilter` dùng dấu đánh trên request để tránh chạy lại khi forward trong lúc filter còn xử lý request đó.",
            "- Error dispatch (lượt xử lý lỗi riêng) mặc định được bỏ qua. Không hiểu tên lớp thành bảo đảm một lần cho mọi kiểu dispatch nếu đã đổi cấu hình xử lý lỗi.",
            "### Tự viết filter hay dùng resource server?",
            "| Nhu cầu | Cách chọn |\n|---|---|\n| Header riêng như `X-API-Key` | Tự viết `OncePerRequestFilter` |\n| JWT chuẩn | Dùng `oauth2ResourceServer` có sẵn, không tự làm lại việc verify JWT |",
            "Hai cách xử lý JWT được so chi tiết bên dưới.",
          ],
          widgetTitle: "Xác thực JWT: tự viết filter hay dùng cái có sẵn",
          compare: [
            way(
              "Tự viết OncePerRequestFilter",
              `public class JwtFilter extends OncePerRequestFilter {
  @Override
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res,
                                  FilterChain chain) throws ServletException, IOException {
    String h = req.getHeader("Authorization");
    if (h != null && h.startsWith("Bearer ")) {
      Claims c = jwtService.parse(h.substring(7));     // tự verify chữ ký, exp, alg
      var auth = new UsernamePasswordAuthenticationToken(
          c.getSubject(), null, toAuthorities(c));     // 3 tham số = đã xác thực
      SecurityContextHolder.getContext().setAuthentication(auth);
    }
    chain.doFilter(req, res);                          // luôn đi tiếp
  }
}`,
              [
                ask("Verify chữ ký, `exp`, chặn `alg: none`", bad("Tự làm hết. Quên một bước là lỗ hổng.")),
                ask("Token sai thì trả gì", bad("Tự quyết: ném exception trong filter không tới được `@RestControllerAdvice`, phải tự ghi 401 hoặc để chain xử lý.")),
                ask("Header kiểu riêng, như `X-API-Key`", ok("Đây mới là chỗ nên tự viết filter.")),
              ],
              "Hợp với cơ chế xác thực riêng, không hợp để tự làm lại JWT.",
            ),
            way(
              "oauth2ResourceServer có sẵn",
              `http.oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()));

# application.yml
spring.security.oauth2.resourceserver.jwt.jwk-set-uri: https://auth.shop.vn/jwks`,
              [
                ask("Verify chữ ký, `exp`, chặn `alg: none`", ok("`BearerTokenAuthenticationFilter` và `JwtDecoder` làm sẵn, thuật toán cố định theo cấu hình.")),
                ask("Kiểm tra `iss` và `aud`", bad("Chỉ khai `jwk-set-uri` thì decoder mặc định chỉ kiểm tra chữ ký và thời hạn. Cần khai thêm `issuer-uri` (kiểm tra `iss`) và `spring.security.oauth2.resourceserver.jwt.audiences` (kiểm tra `aud`), theo tài liệu Spring Boot và Spring Security; hai dòng cấu hình này chưa được chạy trong bài. Mẫu viết bằng code đã chạy ở bài OAuth2 và OIDC.")),
                ask("Token sai thì trả gì", ok("401 kèm header `WWW-Authenticate`, đi qua `AuthenticationEntryPoint`.")),
                ask("Đọc claim `roles` thành `ROLE_`", ok("Cấu hình `JwtGrantedAuthoritiesConverter` (Phần 2).")),
              ],
              "JWT chuẩn thì dùng cái có sẵn.",
            ),
          ],
          trap: {
            title: "Filter đánh `@Component` bị đăng ký hai chỗ",
            text: "Spring Boot tự đăng ký **mọi bean kiểu `Filter`** vào servlet container. Filter của bạn có `@Component` và cũng được `addFilterBefore` vào security chain, nên nó còn chạy thêm một lần ở ngoài chain, sai vị trí. Hoặc đừng đánh `@Component` (tạo bằng `new` như trên), hoặc khai báo `FilterRegistrationBean` cho nó với `setEnabled(false)`.",
          },
          takeaway: {
            lines: [
              "Filter xác thực: đọc thông tin, hợp lệ thì đặt `Authentication`, **luôn** gọi `chain.doFilter`. Để `AuthorizationFilter` quyết định 401 hay 403.",
            ],
          },
          quiz: {
            question: "Trong `JwtFilter` tự viết, request không có header `Authorization`. Filter nên làm gì?",
            options: [
              "Ghi 401 rồi return ngay",
              "Không đặt Authentication, gọi `chain.doFilter` để request đi tiếp; endpoint công khai vẫn chạy, endpoint cần đăng nhập sẽ bị chain trả 401",
              "Ném `RuntimeException` để `@RestControllerAdvice` bắt",
              "Đặt một Authentication rỗng có role USER",
            ],
            answer: 1,
            explain: "Filter chạy cho mọi URL, kể cả `/login` hay `/actuator/health`. Tự trả 401 là chặn luôn các endpoint công khai.",
          },
        },
      ],
    },
    {
      id: "authn-authz",
      title: "Phần 2: Authentication, authorization và cấu hình",
      scene: "config",
      intro: [
        "**Authentication (xác thực) kiểm tra bạn là ai, còn authorization (phân quyền) kiểm tra bạn được làm gì, để API chỉ cho đúng người thực hiện đúng việc.**",
        "### Ví dụ: REST API chỉ nhận Bearer token",
        "```java\n@Bean\nSecurityFilterChain api(HttpSecurity http) throws Exception {\n    return http\n        .csrf(csrf -> csrf.disable())\n        .sessionManagement(session -> session\n            .sessionCreationPolicy(SessionCreationPolicy.STATELESS))\n        .authorizeHttpRequests(auth -> auth\n            .requestMatchers(\"/api/admin/**\").hasRole(\"ADMIN\")\n            .anyRequest().authenticated())\n        .oauth2ResourceServer(resource -> resource\n            .jwt(Customizer.withDefaults()))\n        .build();\n}",
        "Ví dụ này chỉ dành cho API không nhận cookie làm thông tin xác thực. JWT decoder và key verify phải được cấu hình cho resource server.",
        "### Hai câu hỏi khác nhau",
        "| Bước | Kiểm tra gì? | Khi thất bại |\n|---|---|---|\n| Authentication | Password hoặc chữ ký token để xác định người gọi | 401 |\n| Authorization | Role (vai trò) hoặc permission (quyền thực hiện việc cụ thể) | 403 nếu đã xác thực nhưng thiếu quyền |",
        "### Đăng nhập bằng password",
        "```text\nAuthenticationManager\n  DaoAuthenticationProvider\n    UserDetailsService: tải user\n    PasswordEncoder: kiểm tra mật khẩu",
        "### Đọc cấu hình Spring Security 6",
        "- Spring Security 6 đã xoá `WebSecurityConfigurerAdapter`. Khai báo bean `SecurityFilterChain` bằng lambda DSL (cấu hình bằng các lời gọi nhận lambda).",
        "- `csrf.disable()` tắt bảo vệ CSRF (giả mạo request nhờ browser tự gửi thông tin xác thực). Chỉ tắt cho đường API không nhận credential (thông tin xác thực) do browser tự gửi, như cookie.",
        "- API chỉ nhận `Authorization: Bearer` do app tự gắn có thể tắt CSRF. Endpoint còn nhận cookie, chẳng hạn refresh token, phải giữ bảo vệ CSRF (Phần 6).",
        "- `sessionCreationPolicy(STATELESS)` không tạo HTTP session để lưu xác thực. Mỗi request tự mang token.",
        "- `requestMatchers(...)` được xét theo thứ tự: rule đầu tiên khớp thắng. Đặt rule cụ thể trước và `anyRequest()` cuối.",
        "- `oauth2ResourceServer(o -> o.jwt(...))` bật `BearerTokenAuthenticationFilter`, đọc `Authorization: Bearer <token>` và verify JWT.",
        "- **Authority** (chuỗi biểu diễn quyền) là phần tử trong danh sách quyền của user, ví dụ `ROLE_ADMIN` hoặc `SCOPE_read`. `hasRole('X')` tìm authority `ROLE_X`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Authentication xác định người gọi, còn authorization quyết định người đó được làm gì. Trong Spring Security 6, tôi khai báo SecurityFilterChain bằng lambda DSL và đặt rule cụ thể trước anyRequest. Với API chỉ nhận Bearer token do app gắn, tôi dùng STATELESS và oauth2ResourceServer để verify JWT. Tôi chỉ tắt CSRF khi endpoint không nhận cookie làm thông tin xác thực. Quyền được lưu thành authority, trong đó hasRole thêm tiền tố ROLE_.",
      ],
      trap: {
        title: "Token có roles nhưng vẫn 403",
        text: "Xem trước Phần 3: payload của JWT là một JSON gồm các **claim** (cặp khoá và giá trị), ví dụ `\"sub\": \"alice\"`, `\"roles\": [\"ADMIN\"]`. Resource server mặc định chỉ đọc claim `scope` và đổi mỗi giá trị thành authority `SCOPE_...`; nó không biết claim `roles`. Vì vậy token có `\"roles\": [\"ADMIN\"]` không sinh ra `ROLE_ADMIN`, và `hasRole(\"ADMIN\")` luôn 403. Sửa: cấu hình `JwtGrantedAuthoritiesConverter` đọc claim `roles` với prefix `ROLE_`.",
      },
      quiz: {
        question: "Token có claim \"roles\": [\"ADMIN\"], không cấu hình converter, gọi API có hasRole(\"ADMIN\"). Kết quả?",
        options: ["200", "403 vì authority chỉ có SCOPE_..., không có ROLE_ADMIN", "401", "500"],
        answer: 1,
        explain: "Cấu hình JwtGrantedAuthoritiesConverter: setAuthoritiesClaimName(\"roles\"), setAuthorityPrefix(\"ROLE_\").",
      },
      parts: [
        {
          id: "session-vs-jwt",
          title: "Đăng nhập bằng session hay JWT",
          intro: [
            "**Session lưu trạng thái đăng nhập ở server, còn JWT mang thông tin người dùng và quyền trong token để các request có thể được xác thực mà không tra session.**",
            "### Ví dụ: session sau khi đăng nhập",
            "```text\nSet-Cookie: JSESSIONID=<id ngẫu nhiên>; HttpOnly; Secure; SameSite=Lax",
            "Đây là dạng header cấu hình, không phải output đo được. Server kiểm tra mật khẩu, tạo session lưu user và trả cookie chứa id; các request sau browser tự gửi cookie để server tra ra user.",
            "### Session: stateful (server nhớ trạng thái)",
            "- Mặc định session nằm trong RAM của từng instance (bản chạy ứng dụng).",
            "- Khi chạy nhiều instance, dùng **Spring Session** để lưu session vào Redis hoặc DB. Instance nào cũng tra được cùng session.",
            "### JWT: stateless (không lưu session xác thực)",
            "```text\nAuthorization: Bearer <JWT>",
            "JWT tự chứa user và quyền dưới dạng **claim** (cặp khoá và giá trị). Server verify chữ ký và điều kiện hợp lệ của token, không cần tra session.",
            "### So sánh session và JWT",
            "| Tiêu chí | Session | JWT |\n|---|---|---|\n| Thu hồi | Xoá session ở server là hết hiệu lực ngay | Còn hiệu lực tới hết hạn, trừ khi thêm blacklist (danh sách token bị chặn) |\n| Nhiều instance | Cần kho session chung như Redis | Mỗi instance verify bằng key |\n| CSRF | Cookie tự gửi nên cần chống CSRF | Header do app gắn không tự gửi; để JWT trong cookie thì vẫn cần chống CSRF |\n| Kích thước | Cookie chỉ mang id ngắn | Token mang claim nên lớn hơn |\n| Phù hợp | Web một domain, render ở server hoặc SPA đi qua backend của chính nó; dễ thu hồi | API cho mobile, đối tác, nhiều service cùng verify |",
            "SPA (ứng dụng web chạy phía browser) không bắt buộc phải dùng JWT; session vẫn đủ cho web một domain.",
            "### Chọn chính sách session",
            "- `sessionCreationPolicy` quyết định cách Spring Security dùng session. Mặc định `IF_REQUIRED`: tạo khi cần.",
            "- API xác thực bằng token từng request dùng `STATELESS`, như cấu hình phía trên.",
          ],
          trap: {
            title: "Session fixation",
            text: "Kẻ tấn công lấy một session id hợp lệ (chưa đăng nhập) rồi tìm cách cài nó vào browser nạn nhân. Nạn nhân đăng nhập, nếu server giữ nguyên id thì session đó giờ đã đăng nhập, và kẻ tấn công dùng chính id đó là vào được. Cách chặn: **đổi session id ngay khi đăng nhập**. Spring Security làm sẵn: chiến lược mặc định là `changeSessionId` (gọi `HttpServletRequest.changeSessionId()` của Servlet 3.1, giữ dữ liệu, đổi id). Đừng tắt nó bằng `sessionFixation(f -> f.none())`.",
          },
          takeaway: {
            lines: [
              "Session: server nhớ, thu hồi ngay, cần kho chung và chống CSRF. JWT: server không nhớ, scale dễ, thu hồi khó.",
              "Đăng nhập thành công thì session id phải đổi, Spring Security làm mặc định.",
            ],
          },
          quiz: {
            question: "Admin khoá tài khoản một nhân viên và muốn người đó bị đăng xuất **ngay lập tức** trên mọi thiết bị. Cách nào làm được dễ nhất?",
            options: [
              "JWT access token 1 giờ, không có blacklist",
              "Session lưu ở server (Spring Session + Redis): xoá các session của user đó là xong",
              "JWT với HS256 thay vì RS256",
              "Lưu JWT trong localStorage",
            ],
            answer: 1,
            explain: "Session nằm ở server nên xoá là hết hiệu lực ngay. JWT phải chờ hết hạn, hoặc thêm blacklist hay token version, tức lại cần tra cứu ở server.",
          },
        },
      ],
    },
    {
      id: "jwt",
      title: "Phần 3: JWT: cấu trúc và luồng",
      scene: "jwt",
      intro: [
        "**JWT (JSON Web Token) mang thông tin dưới dạng JSON có chữ ký, để server xác thực từng request mà không lưu session.**",
        "### Ví dụ: cấu trúc của JWT đã dùng trong demo",
        "```text\nheader.payload.signature",
        "Mỗi phần dùng base64url (cách biểu diễn dữ liệu bằng ký tự phù hợp URL). Header và payload chỉ được encode, không được mã hoá bí mật; decode không cần key.",
        "Đã chạy thử: decode không cần key cho ra header và payload sau.",
        "```text\n{\"alg\":\"HS256\"}\n{\"sub\":\"alice\",\"exp\":1794572543,\"iat\":1794571043,\"roles\":[\"USER\"]}",
        "### Vì sao sửa payload bị phát hiện?",
        "- Chữ ký được tính trên `header.payload`. Đổi nội dung mà giữ chữ ký cũ thì bước verify thất bại.",
        "- Mỗi request tự mang token chứa đủ thông tin xác thực, hợp **scale ngang** (thêm instance) và microservices (hệ thống gồm nhiều service).",
        "- `oauth2ResourceServer` bật việc verify JWT trong cấu hình trước đó (Phần 2).",
        "### Những điều phải kiểm tra",
        "| Thành phần | Ý nghĩa | Vì sao cần kiểm tra? |\n|---|---|---|\n| Chữ ký | Token do key được tin cậy ký | Phát hiện nội dung bị sửa |\n| `iss` (issuer, bên cấp) | Server nào cấp token | Chỉ tin bên cấp đã chọn |\n| `aud` (audience, bên nhận) | API nào được dùng token | Token của dịch vụ khác có thể cùng authorization server và cùng key |\n| `exp` (expiration, hạn dùng) | Thời điểm hết hạn | Không nhận token đã hết hạn |",
        "### Bẫy hay gặp",
        "- **Đặt dữ liệu cá nhân trong payload.** Email và số điện thoại đều đọc được; chữ ký không che nội dung.",
        "- **Token quá to.** Token được gửi kèm mọi request, nên claim dư làm tăng dữ liệu truyền.",
        "- **Chỉ kiểm tra chữ ký.** Token của dịch vụ khác vẫn có thể qua bước này nếu cùng authorization server ký; không được bỏ qua `iss`, `aud` và `exp`.",
        "- **Tin `alg` do token tự khai.** Kẻ tấn công có thể ghi `alg: none` để bỏ chữ ký hoặc đổi thuật toán để lừa server. Decoder của Spring cố định thuật toán; xem thêm bài OAuth2 và OIDC.",
        "- **Secret HS256 ngắn.** Kẻ tấn công có thể brute-force offline (thử khoá hàng loạt mà không gọi server).",
        "- **Đổi role nhưng tin rằng token cũ đã đổi theo.** Token cũ giữ role cũ tới hết hạn. Giữ access token ngắn; muốn thu hồi thì dùng blacklist theo `jti` (claim chứa id duy nhất của token) hoặc token version (phiên bản token để đối chiếu).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> JWT có ba phần header, payload và signature; header và payload đọc được mà không cần key. Chữ ký bảo vệ tính toàn vẹn, không mã hoá nội dung. Server cần kiểm tra chữ ký, thuật toán cho phép, issuer, audience và hạn dùng. JWT hợp nhiều instance vì không cần session chung, nhưng role trong token cũ vẫn còn tới khi hết hạn nếu không có cơ chế thu hồi.",
      ],
      predict: {
        question: "Token của alice có `roles: [\"USER\"]`. Kẻ tấn công sửa thành `ADMIN`, giữ nguyên chữ ký cũ, rồi gọi `/api/admin/stats`. Kết quả?",
        options: [
          "200, vì payload giờ ghi ADMIN",
          "403, vì alice không phải admin",
          "401, chữ ký không khớp nên token bị từ chối",
          "500, vì token hỏng",
        ],
        answer: 2,
        explain: "Chữ ký tính trên `header.payload` bằng secret, sửa một chữ là lệch. Token không qua bước xác thực nên ra 401, chưa tới bước kiểm tra quyền.",
      },
      widget: "jwt-lab",
      widgetTitle: "Gửi token khác nhau",
      quiz: {
        question: "Muốn ẩn nội dung payload thì sao?",
        options: ["Đổi sang HS512", "Dùng JWE, nhưng tốt hơn là đừng đặt dữ liệu nhạy cảm vào token và luôn dùng HTTPS", "Nén payload", "Không thể"],
        answer: 1,
        explain: "Chỉ để sub, role cơ bản, exp, jti; thông tin khác tra ở server.",
      },
    },
    {
      id: "tokens",
      senior: true,
      title: "Phần 4: HS256 với RS256, access và refresh token",
      scene: "tokens",
      intro: [
        "**Thuật toán ký quyết định ai được tạo JWT, còn access token và refresh token tách việc gọi API khỏi việc gia hạn đăng nhập để giới hạn rủi ro lộ token.**",
        "### Ví dụ: resource server lấy public key",
        "```text\nspring.security.oauth2.resourceserver.jwt.jwk-set-uri: https://auth.shop.vn/jwks",
        "**JWKS** (JSON Web Key Set, tập key dạng JSON) được auth server công bố qua URL. `jwk-set-uri` cho Spring biết nơi lấy public key để verify chữ ký; riêng cấu hình này không thay thế kiểm tra `iss` và `aud`.",
        "### HS256 và RS256/ES256",
        "| Thuật toán | Key để ký | Key để verify | Hệ quả | Phù hợp |\n|---|---|---|---|---|\n| HS256 (đối xứng) | Shared secret (khoá bí mật dùng chung) | Cùng secret đó | Service verify được cũng có thể ký token giả | Monolith (ứng dụng một khối) |\n| RS256/ES256 (bất đối xứng) | Private key (khoá riêng) tại auth server | Public key (khoá công khai) tại service | Service chỉ giữ public key không tự ký được | Microservices, Keycloak, Auth0 |",
        "- Header JWT có `kid` (key id, mã định danh key) để chọn key đã ký token.",
        "- Khi **xoay key** (đổi key ký mới), auth server vẫn công bố public key cũ trong thời gian cần verify token cũ. Token mới và cũ được chọn đúng key nhờ `kid`.",
        "### Access token và refresh token",
        "| Token | Thời hạn | Khi nào gửi? | Server có lưu không? |\n|---|---|---|---|\n| Access token (token gọi API) | Ngắn, thường 5 đến 15 phút | Mọi request API cần xác thực | Không lưu từng token trong mô hình stateless này |\n| Refresh token (token gia hạn) | Dài ngày | Chỉ khi xin access token mới | Có, để thu hồi được |",
        "- **Rotation** (thay token sau mỗi lần dùng) áp dụng cho refresh token. Token đã dùng mà xuất hiện lại là dấu hiệu bị đánh cắp; thu hồi cả phiên.",
        "### Lưu token ở client",
        "| Nơi lưu | Đặc điểm | Rủi ro cần xử lý |\n|---|---|---|\n| `localStorage` | JavaScript đọc được | XSS (chèn script vào trang) có thể đọc và lấy token |\n| Cookie `HttpOnly` | JavaScript không đọc được | Browser tự gửi nên cần chống CSRF |\n| Cách SPA hay dùng | Access token trong memory (bộ nhớ của app), refresh token trong cookie `HttpOnly` | Vẫn phải bảo vệ endpoint refresh dùng cookie khỏi CSRF |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> HS256 dùng chung secret nên service verify được cũng ký token được; nhiều service thường dùng RS256 để chỉ auth server giữ private key. Service lấy public key qua JWKS và chọn key bằng kid để hỗ trợ xoay key. Access token sống ngắn để gọi API, còn refresh token sống dài và được lưu phía server để thu hồi. Tôi dùng rotation cho refresh token và thu hồi cả phiên khi phát hiện dùng lại token cũ. Với SPA, có thể giữ access token trong memory và refresh token trong cookie HttpOnly, nhưng endpoint dùng cookie vẫn cần chống CSRF.",
      ],
      takeaway: {
        lines: ["HS256 thì ai verify được cũng ký được. Nhiều service thì dùng RS256 với JWKS."],
      },
      quiz: {
        question: "Logout với JWT làm thế nào?",
        options: [
          "Không cần làm gì",
          "Client xoá token, server thu hồi refresh token; cần cắt ngay thì đưa jti vào blacklist Redis với TTL bằng thời gian còn lại",
          "Đổi secret mỗi lần logout",
          "Gọi DELETE /token",
        ],
        answer: 1,
        explain: "Access token còn sống tới khi hết hạn nếu không có blacklist.",
      },
    },
    {
      id: "bcrypt",
      title: "Phần 5: Lưu mật khẩu: BCrypt",
      scene: "bcrypt",
      intro: [
        "**BCrypt là thuật toán hash mật khẩu một chiều, dùng salt ngẫu nhiên và chi phí tính toán có chủ đích để làm việc dò mật khẩu chậm hơn.**",
        "### Ví dụ: lưu hash và kiểm tra mật khẩu",
        "```java\nPasswordEncoder encoder = new BCryptPasswordEncoder(12);\nString hash = encoder.encode(rawPassword); // lưu hash này\nboolean valid = encoder.matches(rawPassword, hash); // lúc đăng nhập",
        "Mật khẩu dùng để đăng nhập phải lưu dưới dạng **hash một chiều** (không giải ngược thành mật khẩu), trước khi cấp token cho user.",
        "### Vì sao không dùng SHA-256?",
        "| Thuật toán | Đặc điểm khi lưu mật khẩu |\n|---|---|\n| SHA-256 | Quá nhanh, giúp kẻ tấn công thử nhiều mật khẩu |\n| BCrypt | Có salt ngẫu nhiên và cost tăng được, làm mỗi lần thử tốn công hơn |",
        "Đã chạy thử: project demo tính 100.000 hash SHA-256 trong 165,7 ms ngay sau khi JVM khởi động.",
        "Khi JVM chạy nóng, một luồng CPU có thể băm SHA-256 cỡ hàng triệu lần mỗi giây; tốc độ cụ thể tuỳ phần cứng. GPU còn nhanh hơn nhiều.",
        "### Salt và cost",
        "- **Salt** (dữ liệu ngẫu nhiên trộn vào mật khẩu) làm cùng mật khẩu vẫn sinh hash khác nhau. Salt nằm ngay trong chuỗi hash, như `$2a$10$...`.",
        "- **Cost**, còn gọi là strength (mức chi phí tính toán), khiến BCrypt chậm có chủ đích. Tăng mỗi bậc thì thời gian xấp xỉ gấp đôi.",
        "Đã chạy thử: BCrypt strength 10 khoảng 88 ms, strength 12 khoảng 386 ms, strength 14 khoảng 1,5 giây.",
        "### Đổi thuật toán sau này",
        "```java\nPasswordEncoder encoder =\n    PasswordEncoderFactories.createDelegatingPasswordEncoder();",
        "`DelegatingPasswordEncoder` chọn thuật toán theo tiền tố của hash, chẳng hạn `{bcrypt}` hoặc `{argon2}`, để hỗ trợ đổi thuật toán.",
        "### Bẫy hay gặp",
        "- **So `encode(raw).equals(hash)`.** Mỗi lần encode có salt mới nên không dùng cách này để xác thực; phải gọi `matches(raw, hash)`.",
        "- **Nhầm 72 byte với 72 ký tự.** BCrypt chỉ dùng 72 byte đầu, nên validate (kiểm tra đầu vào) độ dài theo byte trước khi encode và matches.",
        "Đã chạy thử: Spring Security 6.5 ném lỗi khi encode mật khẩu 73 byte; với mật khẩu thử gồm 72 ký tự một byte, `matches(mật_khẩu_72_ký_tự + \"x\", hash)` vẫn trả `true`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi lưu mật khẩu bằng hash một chiều như BCrypt, không dùng SHA-256 vì quá nhanh cho việc chống dò mật khẩu. BCrypt có salt ngẫu nhiên và cost điều chỉnh được; tăng một bậc cost thì thời gian xấp xỉ gấp đôi. Khi đăng nhập, tôi dùng matches thay vì encode rồi so chuỗi. Tôi validate giới hạn 72 byte và có thể dùng DelegatingPasswordEncoder để hỗ trợ đổi thuật toán về sau.",
      ],
      widget: "bcrypt-cost",
      widgetTitle: "Đổi strength",
      quiz: {
        question: "Đặt BCrypt strength thật cao (16) cho an toàn có ổn không?",
        options: ["Càng cao càng tốt", "Login chậm và dễ bị DoS vì mỗi request login đốt CPU; nhắm khoảng 100-500 ms, đo rồi chọn", "Không ảnh hưởng", "BCrypt không cho đặt"],
        answer: 1,
        explain: "Mỗi lần tăng 1 thì chậm gấp đôi.",
      },
    },
    {
      id: "cors-csrf",
      title: "Phần 6: CORS và CSRF",
      scene: "cors",
      intro: [
        "**CORS là cơ chế cho phép JavaScript đọc response khác origin, còn CSRF là tấn công lợi dụng browser tự gửi thông tin xác thực để làm việc trái ý người dùng.**",
        "### Ví dụ: API nhận Bearer token từ app",
        "```text\nGET /api/orders HTTP/1.1\nOrigin: https://shop.vn\nAuthorization: Bearer <token>",
        "Đây là mẫu request app muốn gửi. Với request khác origin có header `Authorization`, browser phải hỏi quyền trước bằng `OPTIONS`, không gửi request thật ngay.",
        "### Origin và preflight là gì?",
        "- **Origin** (nguồn của trang) gồm scheme (giao thức), host (tên máy chủ) và port (cổng), ví dụ `https://shop.vn:443`. Khác một thành phần là khác origin.",
        "- **CORS** (Cross-Origin Resource Sharing, chia sẻ tài nguyên khác origin) dựa vào header server trả để browser quyết định JavaScript được đọc response hay không.",
        "- **Preflight** (request hỏi quyền trước) là `OPTIONS` để hỏi origin, method và header này có được phép không. Header tự thêm như `Authorization` khiến request khác origin không còn là **simple request** (request đơn giản được gửi không cần preflight).",
        "### CORS khác CSRF thế nào?",
        "| Khái niệm | Điều cần nhớ |\n|---|---|\n| CORS | Quyết định JavaScript ở origin A được đọc response từ origin B hay không |\n| CSRF (Cross-Site Request Forgery, giả mạo request từ trang khác) | Lợi dụng credential (thông tin xác thực) browser tự gửi để thực hiện request trái ý user |",
        "### Khi nào có thể tắt CSRF?",
        "- Điều quyết định là **browser có tự gắn credential hay không**, không phải tên token.",
        "- `Authorization: Bearer` do code app gắn không được browser tự gửi thay cho trang khác. Đường API chỉ nhận cách xác thực này có thể tắt CSRF, như cấu hình trước đó (Phần 2).",
        "- Cookie được browser tự gửi theo chính sách cookie. Dù cookie chứa session id, JWT hay refresh token thì endpoint nhận nó vẫn phải chống CSRF.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> CORS kiểm soát JavaScript đọc response khác origin, còn CSRF là tấn công lợi dụng credential browser tự gửi. Origin được xác định bằng scheme, host và port. Request khác origin có Authorization cần preflight OPTIONS để browser hỏi quyền trước. API chỉ nhận Bearer header do app gắn có thể tắt CSRF, nhưng endpoint nhận cookie vẫn phải bảo vệ dù cookie chứa JWT.",
      ],
      predict: {
        question: "Preflight `OPTIONS /api/me` từ origin được phép, **không kèm token**, trong khi `/api/me` cần đăng nhập. Server trả gì?",
        options: [
          "401, vì không có token",
          "200, vì `CorsFilter` trả lời preflight trước filter xác thực",
          "403, vì preflight luôn bị chặn",
          "404, vì không có handler cho OPTIONS",
        ],
        answer: 1,
        explain: "Preflight không mang token, vì browser chỉ đang hỏi xin phép. `CorsFilter` đứng trước filter xác thực nên trả lời được ngay.",
      },
      widget: "cors-preflight",
      widgetTitle: "Preflight theo origin",
      after: [
        "Đã quan sát: preflight từ origin được phép ra 200 dù không có token, vì `CorsFilter` đứng trước filter xác thực; origin lạ ra 403 `Invalid CORS request`. Quên `.cors()` trong Security thì preflight chết 401 và `@CrossOrigin` ở controller vô dụng. `allowedOrigins(\"*\")` cùng `allowCredentials(true)` bị spec cấm.",
      ],
      takeaway: {
        lines: ["Credential do app gắn tay (header `Authorization`) thì không bị CSRF. Credential browser tự gửi (cookie) thì phải chống CSRF, dù bên trong là session hay JWT."],
      },
      quiz: {
        question: "CORS có chặn được kẻ tấn công gọi API bằng curl không?",
        options: ["Có", "Không: request không có Origin thì CORS không áp dụng; CORS chỉ bảo vệ người dùng trong browser", "Chỉ khi bật CSRF", "Chỉ với HTTPS"],
        answer: 1,
        explain: "Bảo vệ API là việc của authentication và authorization.",
      },
      parts: [
        {
          id: "csrf-cookie",
          senior: true,
          title: "Chống CSRF khi đăng nhập bằng cookie",
          intro: [
            "**Chống CSRF cho endpoint dùng cookie là yêu cầu request đổi dữ liệu chứng minh nó đến từ app hợp lệ, thay vì chỉ tin cookie browser tự gửi.**",
            "### Ví dụ: cookie hợp lệ vẫn có thể bị lợi dụng",
            "```text\nNgười dùng đang đăng nhập bank.vn.\nevil.com tự submit form ẩn:\nPOST https://bank.vn/transfer\nBrowser có thể tự gắn cookie bank.vn theo chính sách cookie.",
            "Nếu server chỉ thấy session hợp lệ rồi chuyển tiền, cuộc tấn công thành công. `evil.com` không cần đọc response để gây thay đổi dữ liệu.",
            "### Quyết định theo endpoint, không theo cả ứng dụng",
            "| Endpoint | Credential | CSRF |\n|---|---|---|\n| `/api/orders` | Chỉ nhận `Authorization: Bearer` do SPA gắn | Có thể tắt vì browser không tự gửi header này |\n| `/auth/refresh` | Refresh token trong cookie `HttpOnly` | Phải có CSRF token vì browser tự gửi cookie |",
            "- Dùng hai `SecurityFilterChain`, mỗi chain có `securityMatcher` riêng; code đầy đủ nằm bên dưới.",
            "- Chỉ tắt CSRF khi **toàn bộ chain không nhận cookie làm cách xác thực**. Chỉ một endpoint đọc cookie để xác thực cũng làm điều kiện này không còn đúng.",
            "### Cách 1: CSRF token",
            "- Server cấp chuỗi ngẫu nhiên gọi là **CSRF token**. Mỗi request đổi dữ liệu phải gửi lại token trong header hoặc field của form.",
            "- **Same-origin policy** (chính sách cùng origin của browser) ngăn `evil.com` đọc token. Request giả thiếu token sẽ bị 403.",
            "- Spring Security bật bảo vệ này khi không gọi `csrf.disable()`. Nó cần cho session cookie, JWT cookie và refresh token cookie `HttpOnly`.",
            "### Cách 2: SPA đọc CSRF token từ cookie",
            "```java\nCookieCsrfTokenRepository repository =\n    CookieCsrfTokenRepository.withHttpOnlyFalse();",
            "- Repository (nơi lưu và đọc token) này đặt CSRF token trong cookie `XSRF-TOKEN` cho JavaScript đọc; app gửi lại bằng header `X-XSRF-TOKEN`.",
            "- Đây chỉ là phần chọn repository, không phải toàn bộ cấu hình SPA. Spring Security 6.x cần cấu hình tay theo mục SPA trong tài liệu; Spring Security 7 gom thành `csrf(c -> c.spa())`.",
            "### Cách 3: cookie SameSite",
            "| Giá trị | Request từ site khác |\n|---|---|\n| `Lax` | Không gửi cookie theo POST khác site, nhưng vẫn gửi khi người dùng bấm link GET |\n| `Strict` | Không gửi cookie trong request khác site |",
            "### Cách 4: không đổi dữ liệu bằng GET",
            "- **GET phải không gây thay đổi dữ liệu.** `SameSite=Lax` vẫn gửi cookie khi điều hướng GET từ site khác, nên `GET /transfer?to=...` mở cửa cho CSRF.",
            "Bốn biện pháp trên dùng cùng nhau cho endpoint nhận cookie, không chọn một rồi bỏ các biện pháp còn lại.",
          ],
          trap: {
            title: "Cùng site chưa chắc cùng origin",
            text: "`SameSite` so **site** (scheme + tên miền chính, ví dụ `https://example.com`), không so origin. Request từ `evil.example.com` tới `app.example.com` là **cùng site**, nên cookie `SameSite=Strict` vẫn được gửi. Subdomain do người khác kiểm soát thì vẫn cần CSRF token.",
          },
          takeaway: {
            lines: [
              "Cookie thì browser tự gửi → endpoint đó cần CSRF token (cộng `SameSite`). Chain chỉ nhận header `Authorization` do app gắn thì browser không tự gửi → `csrf.disable()` cho chain đó là an toàn.",
              "Quyết định theo điều kiện \"endpoint có đọc cookie xác thực không\", không theo tên loại token.",
            ],
          },
          widgetTitle: "Hai luồng, hai cấu hình",
          compare: [
            way(
              "Tắt CSRF cho cả ứng dụng",
              `http.csrf(c -> c.disable())
    .authorizeHttpRequests(a -> a.anyRequest().authenticated());
// /api/orders (Bearer) và /auth/refresh (cookie) cùng chain`,
              [
                ask("`/api/orders` nhận Bearer", ok("An toàn: browser không tự gắn header `Authorization`.")),
                ask("`/auth/refresh` nhận cookie", bad("Trang khác tạo được POST tới endpoint này và browser tự gắn cookie. `SameSite` giảm nguy cơ nhưng không thay CSRF token (xem bẫy cùng site bên dưới).")),
              ],
              "Một dòng tắt CSRF che luôn endpoint dùng cookie.",
            ),
            way(
              "Tách hai chain theo cách xác thực",
              `@Bean @Order(1)
SecurityFilterChain bearerApi(HttpSecurity http) throws Exception {
  return http.securityMatcher("/api/**")
      .csrf(c -> c.disable())                      // chain này không đọc cookie
      .sessionManagement(s -> s.sessionCreationPolicy(STATELESS))
      .authorizeHttpRequests(a -> a.anyRequest().authenticated())
      .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
      .build();
}

@Bean @Order(2)
SecurityFilterChain cookieEndpoints(HttpSecurity http) throws Exception {
  return http.securityMatcher("/auth/**")          // CSRF giữ mặc định
      .authorizeHttpRequests(a -> a.anyRequest().permitAll())
      .build();
}`,
              [
                ask("Đã chạy: `POST /api/orders` kèm Bearer, không CSRF token", ok("200.")),
                ask("Đã chạy: `POST /api/orders` không Bearer", ok("401.")),
                ask("Đã chạy: `POST /auth/refresh` kèm cookie, không CSRF token", ok("403: `CsrfFilter` chặn.")),
                ask("Đã chạy: `POST /auth/refresh` kèm cookie và CSRF token", ok("200.")),
              ],
              "Mỗi chain khai báo đúng cách xác thực của nó. Kết quả chạy bằng MockMvc, Spring Security 6.5.11, JDK 21; endpoint `/auth/refresh` ở đây là mẫu tối giản, chưa kiểm tra refresh token thật.",
            ),
          ],
          quiz: {
            question: "Backend có `/api/orders` chỉ nhận Bearer và `/auth/refresh` nhận refresh token trong cookie. Cấu hình `csrf.disable()` cho cả ứng dụng \"cho tiện\". Rủi ro nằm ở đâu?",
            options: [
              "Không có rủi ro vì đã dùng HTTPS",
              "Ở `/auth/refresh`: trang khác tạo được POST, browser tự gắn cookie, và request được chấp nhận như của người dùng. `/api/orders` thì không bị ảnh hưởng",
              "Cả hai endpoint đều bị, vì Bearer cũng bị browser tự gửi",
              "Chỉ rủi ro với GET",
            ],
            answer: 1,
            explain: "Rủi ro đi theo cách xác thực của từng endpoint: cookie thì browser tự gửi, header Bearer do app gắn thì không. CORS chỉ chặn việc **đọc** response; form POST từ site khác vẫn được gửi đi kèm cookie. Tách chain như đã chạy ở trên (giữ CSRF cho endpoint nhận cookie) và đặt `SameSite` cho cookie.",
          },
        },
      ],
    },
    {
      id: "method-security",
      title: "Phần 7: @PreAuthorize và OWASP cơ bản",
      scene: "owasp",
      intro: [
        "**Method security (phân quyền tại method) kiểm tra quyền ngay khi gọi nghiệp vụ, để bổ sung cho rule theo URL khi quyền phụ thuộc method hoặc từng bản ghi.**",
        "### Ví dụ: chỉ ADMIN được xoá đơn",
        "```java\n@Configuration\n@EnableMethodSecurity\nclass MethodSecurityConfig {\n}",
        "```java\n@PreAuthorize(\"hasRole('ADMIN')\")\npublic void deleteOrder(long orderId) {\n    orderRepository.deleteById(orderId);\n}",
        "`deleteOrder` nằm trong bean service và dùng `orderRepository` đã được inject (cấp dependency). `@PreAuthorize` kiểm tra quyền trước khi method chạy.",
        "Đã chạy thử: token USER gọi `DELETE /api/orders/1` nhận 403; token ADMIN nhận 200.",
        "### Vì sao cần kiểm tra từng bản ghi?",
        "- **Broken Access Control** (kiểm soát quyền bị sai) thường gặp dưới dạng **IDOR** (Insecure Direct Object Reference, truy cập bản ghi qua id mà không kiểm tra quyền).",
        "- Đổi `/orders/42` thành `/orders/43` mà xem được đơn người khác là IDOR. Sửa bằng query theo cả id và owner (chủ sở hữu), không chỉ kiểm tra đã đăng nhập.",
        "### Chặn SQL injection",
        "**SQL injection** (chèn lệnh SQL qua đầu vào) được ngăn bằng bind tham số (truyền giá trị tách khỏi câu lệnh), không nối chuỗi đầu vào vào SQL.",
        "| Cách truy vấn | Cách truyền giá trị an toàn |\n|---|---|\n| JPQL | Tham số `:param` |\n| Derived query (query sinh từ tên method) | Truyền tham số cho method |\n| `JdbcTemplate` | Placeholder `?` |",
        "- Không nối chuỗi đầu vào kể cả trong native query (SQL viết trực tiếp).",
        "- Cột sort (sắp xếp) phải chọn từ whitelist (danh sách cho phép).",
        "### Bẫy hay gặp",
        "- **Quên `@EnableMethodSecurity`.** Annotation phân quyền im lặng không có tác dụng.",
        "- **Self-invocation** (method trong cùng object gọi nhau) có thể bỏ qua kiểm tra vì method security chạy qua **AOP proxy** (object trung gian chặn lời gọi), giống `@Transactional`.",
        "- **Lưu mật khẩu bằng MD5.** Dùng BCrypt thay thế (Phần 5).",
        "- **Public Actuator `/env`.** Endpoint quản trị này có thể lộ cấu hình.",
        "- **Dùng thư viện có CVE.** CVE là mã nhận diện lỗ hổng bảo mật đã được công bố.",
        "- **Log token hoặc mật khẩu.** Log trở thành nơi lộ thông tin xác thực.",
        "Đây là các vấn đề thường được hỏi theo **OWASP** (cộng đồng và tài liệu về an toàn ứng dụng web).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi dùng rule theo URL cùng method security, bật EnableMethodSecurity rồi đặt PreAuthorize tại nghiệp vụ cần bảo vệ. Kiểm tra role chưa đủ cho quyền theo bản ghi; query cần ràng buộc cả id và chủ sở hữu để tránh IDOR. Method security chạy qua AOP proxy nên lời gọi nội bộ cùng object có thể bỏ qua kiểm tra. Tôi bind tham số SQL, whitelist cột sort, dùng BCrypt và không public cấu hình hay log credential.",
      ],
      quiz: {
        question: "User chỉ được xem đơn của mình. Cách chắc nhất?",
        options: ["Ẩn nút trên UI", "Query theo cả id và ownerId lấy từ authentication, không có thì 404", "Kiểm tra đã đăng nhập là đủ", "Mã hoá id trên URL"],
        answer: 1,
        explain: "Đây là IDOR, thuộc Broken Access Control đứng đầu OWASP Top 10. Trả 403 cũng đúng; 404 còn giấu luôn việc đơn đó có tồn tại, nên kẻ dò không đếm được đơn. Chọn một cách và dùng nhất quán.",
      },
      parts: [
        {
          id: "owner-check-spel",
          title: "Kiểm tra chủ sở hữu bằng SpEL trong @PreAuthorize và @PostAuthorize",
          intro: [
            "**SpEL (Spring Expression Language, ngôn ngữ biểu thức Spring) cho method security kiểm tra chủ sở hữu qua người dùng, tham số hoặc kết quả, để chặn truy cập bản ghi của người khác.**",
            "### Ví dụ: kiểm tra trước khi đọc đơn của user",
            "```java\n@PreAuthorize(\"hasRole('ADMIN') or #userId == authentication.principal.id\")\npublic List<Order> ordersOf(long userId) {\n    return orderRepository.findByOwnerId(userId);\n}",
            "Ví dụ dùng repository truy vấn đơn theo owner và principal (object đại diện người đã xác thực) có thuộc tính `id`. `hasRole('ADMIN')` chỉ kiểm tra vai trò, không tự biết đơn thuộc ai; cần điều kiện chủ sở hữu để tránh IDOR.",
            "- `authentication` cho biểu thức truy cập thông tin xác thực hiện tại.",
            "- `#userId` là tham số method. Muốn dùng tên tham số qua `#tên`, biên dịch với `-parameters`.",
            "### Gói quy tắc vào bean riêng",
            "```java\n@PreAuthorize(\"@authz.canModify(authentication, #orderId)\")\npublic void cancel(long orderId) {\n    orderService.cancel(orderId);\n}",
            "`@authz` gọi bean tên `authz`; `canModify` gom quy tắc phức tạp vào chỗ test được. Khi bị từ chối, `@PreAuthorize` không cho thân method gọi `orderService.cancel`.",
            "### Kiểm tra kết quả bằng @PostAuthorize",
            "```java\n@PostAuthorize(\"returnObject.ownerId == authentication.principal.id\")\npublic Order find(long id) {\n    return orderRepository.findById(id).orElseThrow();\n}",
            "`returnObject` là kết quả method trả về; ví dụ dùng `Order` có thuộc tính `ownerId`. Kiểm tra diễn ra sau khi thân method đã chạy.",
            "| Annotation | Kiểm tra lúc nào? | Dữ liệu dùng được | Khi từ chối |\n|---|---|---|---|\n| `@PreAuthorize` | Trước method | `authentication`, tham số, bean kiểm tra quyền | Thân method không chạy |\n| `@PostAuthorize` | Sau method | Thêm `returnObject` | Kết quả bị chặn nhưng thân method đã chạy |",
            "### Kết quả đã quan sát",
            "Đã chạy thử: Spring Security 6.5.11, bật `@EnableMethodSecurity`, biên dịch với `-parameters`, principal là object có `id`.",
            "Đã chạy thử: user 5 gọi `ordersOf(5)` được phép; gọi `ordersOf(6)` gặp `AuthorizationDeniedException: Access Denied`; ADMIN gọi `ordersOf(6)` được phép.",
            "Đã chạy thử: với `@PostAuthorize`, `find(15)` trả đơn của user 5 được phép; `find(16)` bị từ chối. Bộ đếm đọc vẫn tăng lên 2 sau hai lần gọi vì thân method chạy cả khi kết quả bị chặn.",
            "Đã chạy thử: `cancel(25)` được bean `authz` cho phép; `cancel(26)` bị từ chối. Bộ đếm huỷ chỉ là 1 vì `@PreAuthorize` chặn trước thân method.",
            "Đã chạy thử: authority tên `ADMIN` không có tiền tố `ROLE_` vẫn bị `hasRole('ADMIN')` từ chối, vì biểu thức tìm `ROLE_ADMIN`.",
            "### Bẫy hay gặp",
            "- **Dùng `@PostAuthorize` để chặn thao tác ghi.** Lúc bị từ chối thì thân method đã chạy; dùng `@PreAuthorize` khi cần ngăn thao tác trước khi thực hiện.",
          ],
          predict: {
            question: "Method `find(id)` đánh `@PostAuthorize(\"returnObject.ownerId == authentication.principal.id\")`. User 5 gọi `find(16)` (đơn của người khác). Thân method `find` có chạy không?",
            options: ["Không, bị chặn trước khi chạy", "Có chạy, rồi kết quả bị từ chối", "Chỉ chạy nếu là ADMIN", "Chạy hai lần"],
            answer: 1,
            explain: "Đã chạy: bộ đếm đọc là 2 sau hai lần gọi, một lần được qua, một lần bị từ chối. `@PostAuthorize` cần kết quả để so sánh nên bắt buộc phải chạy method trước.",
          },
          widgetTitle: "Kiểm tra trước và kiểm tra sau",
          compare: [
            way(
              "@PreAuthorize: kiểm tra trước",
              `@PreAuthorize("hasRole('ADMIN') or #userId == authentication.principal.id")
public String ordersOf(long userId) { ... }

@PreAuthorize("@authz.canModify(authentication, #orderId)")
public String cancel(long orderId) { ... }`,
              [
                ask("User 5 gọi `ordersOf(6)`", ok("`AuthorizationDeniedException: Access Denied`, thân method không chạy.")),
                ask("User 5 gọi `cancel(26)`", ok("Bị từ chối, bộ đếm huỷ vẫn là 1: thân method không chạy.")),
                ask("Admin gọi `ordersOf(6)`", ok("Qua nhờ vế `hasRole('ADMIN')`.")),
              ],
              "Chặn trước khi làm gì: hợp cho thao tác ghi.",
            ),
            way(
              "@PostAuthorize: kiểm tra sau",
              `@PostAuthorize("returnObject.ownerId == authentication.principal.id")
public Order find(long id) { ... }`,
              [
                ask("User 5 gọi `find(16)` (đơn của người khác)", bad("Bị từ chối, nhưng thân method đã chạy (bộ đếm đọc tăng). Với method có tác dụng phụ như ghi hay gửi mail thì tác dụng phụ đã xảy ra.")),
                ask("User 5 gọi `find(15)` (đơn của mình)", ok("Qua, trả về `Order` bình thường.")),
              ],
              "Chỉ dùng cho method đọc, khi quyền phụ thuộc vào chính dữ liệu trả về.",
            ),
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["`hasRole` chỉ kiểm tra vai trò → quyền theo từng bản ghi cần SpEL so `authentication.principal` với tham số (`@PreAuthorize`) hoặc kết quả (`@PostAuthorize`). `@PostAuthorize` chạy thân method trước, nên đừng dùng cho thao tác ghi."],
          },
          quiz: {
            question: "Cần chặn user xoá đơn của người khác và đảm bảo không có thay đổi nào xảy ra nếu bị từ chối. Dùng gì?",
            options: [
              "`@PostAuthorize` so `returnObject.ownerId`",
              "`@PreAuthorize` kiểm tra quyền trên tham số đơn trước khi method chạy",
              "Ẩn nút xoá trên giao diện",
              "`@PreAuthorize(\"hasRole('USER')\")`",
            ],
            answer: 1,
            explain: "`@PreAuthorize` từ chối trước khi thân method chạy (đã chạy: bộ đếm huỷ không tăng). `@PostAuthorize` đã chạy method rồi mới từ chối, và `hasRole('USER')` không phân biệt chủ đơn.",
          },
        },
        {
          id: "role-vs-authority",
          title: "Role và authority: hasRole khác hasAuthority thế nào",
          intro: [
            "**Authority là chuỗi biểu diễn quyền, còn role là authority có tiền tố `ROLE_`, để Spring Security kiểm tra quyền cụ thể hoặc nhóm vai trò bằng cùng danh sách `GrantedAuthority`.**",
            "### Ví dụ: tên lưu phải khớp cách kiểm tra",
            "```java\nhttp.authorizeHttpRequests(auth -> auth\n    .requestMatchers(\"/admin/**\").hasRole(\"ADMIN\")\n    .requestMatchers(\"/patients/**\").hasAuthority(\"patient:read\")\n    .anyRequest().authenticated());",
            "Rule đầu tìm `ROLE_ADMIN`; rule sau tìm đúng `patient:read`. Tương tự, `hasAuthority('SCOPE_...')` tìm nguyên chuỗi authority tương ứng, không tự thêm tiền tố.",
            "### hasRole và hasAuthority",
            "| Kiểm tra | Chuỗi được tìm trong danh sách quyền |\n|---|---|\n| `hasAuthority(\"patient:read\")` | Đúng `patient:read`, không thêm bớt |\n| `hasRole(\"ADMIN\")` | `ROLE_ADMIN`, tự thêm `ROLE_` |",
            "Spring Security không có kiểu role riêng trong danh sách quyền: mỗi `GrantedAuthority` biểu diễn một chuỗi. Đặt sai tên hoặc tiền tố có thể khiến request đã xác thực vẫn nhận 403.",
            "### Thiết kế role và permission",
            "| Khái niệm | Mức độ | Ví dụ |\n|---|---|---|\n| Role (vai trò) | Nhóm thô theo chức danh | `ADMIN`, `DOCTOR`, `NURSE` |\n| Authority dùng làm permission (quyền hành động) | Quyền mịn theo việc làm | `patient:read`, `patient:write`, `invoice:approve` |",
            "Một role thường gom nhiều permission. Nếu code kiểm tra permission thì đổi cách nhóm role không phải sửa code kiểm tra quyền.",
            "### So sánh hành vi thực tế",
            "Đã chạy thử: Spring Security 6.5.11, dùng `AuthorityAuthorizationManager` phía sau `requestMatchers(...).hasRole(...)` và SpEL phía sau `@PreAuthorize`.",
            "| Authority đang lưu | Kiểm tra | Kết quả đã quan sát |\n|---|---|---|\n| `ROLE_ADMIN` | `hasRole(\"ADMIN\")` | `true` |\n| `ADMIN` | `hasRole(\"ADMIN\")` | `false`, vì tìm `ROLE_ADMIN` |\n| `ADMIN` | SpEL `hasAuthority('ADMIN')` | `true` |\n| `patient:read` | `hasAuthority(\"patient:read\")` | `true` |\n| `patient:read` | `hasRole(\"patient:read\")` | `false` |",
            "### Bẫy hay gặp",
            "- **Truyền cả `ROLE_` vào `hasRole` trong `requestMatchers`.** Với authority `ROLE_ADMIN`, rule `hasRole(\"ROLE_ADMIN\")` làm `refresh()` của context chứa `SecurityFilterChain` thất bại, nên app không khởi động.",
            "Đã chạy thử: nguyên nhân gốc là `IllegalArgumentException: ROLE_ADMIN should not start with ROLE_ since ROLE_ is automatically prepended when using hasAnyRole. Consider using hasAnyAuthority instead.`",
            "- **Tưởng SpEL xử lý giống `requestMatchers`.** Cùng authority `ROLE_ADMIN`, `@PreAuthorize(\"hasRole('ROLE_ADMIN')\")` không ném lỗi mà trả `true`, vì SpEL chỉ thêm `ROLE_` khi chuỗi chưa có tiền tố.",
            "- **Lưu `ADMIN` nhưng gọi `hasRole(\"ADMIN\")`.** Kiểm tra tìm `ROLE_ADMIN`, không phải `ADMIN`. Giữ quy ước lưu `ROLE_X`, gọi `hasRole(\"X\")`; permission thì dùng `hasAuthority`.",
          ],
          predict: {
            question: "UserDetails trả authority `ADMIN` (không có tiền tố). Rule là `.requestMatchers(\"/admin/**\").hasRole(\"ADMIN\")`. Kết quả?",
            options: ["Qua", "403, vì `hasRole` tìm `ROLE_ADMIN`", "App không khởi động", "401"],
            answer: 1,
            explain: "Đã chạy: lưu `ADMIN`, `hasRole(\"ADMIN\")` ra `false`. User đã xác thực nhưng thiếu quyền nên 403, không phải 401.",
          },
          widgetTitle: "Kiểm tra theo role và theo permission",
          compare: [
            way(
              "Chỉ dùng role",
              `// authorities: [ROLE_DOCTOR]
@PreAuthorize("hasRole('DOCTOR') or hasRole('NURSE')")
public Patient view(long id) { ... }`,
              [
                ask("Thêm role `RECEPTIONIST` cũng được xem bệnh nhân", bad("Phải sửa mọi `@PreAuthorize` liên quan và deploy lại.")),
                ask("Viết `hasRole(\"ROLE_DOCTOR\")` trong `requestMatchers`", bad("`IllegalArgumentException` lúc khởi động (đã chạy với `ROLE_ADMIN`, cùng quy tắc).")),
              ],
              "Code gắn với chức danh, đổi tổ chức là đổi code.",
            ),
            way(
              "Kiểm tra permission",
              `// authorities: [ROLE_DOCTOR, patient:read, patient:write]
@PreAuthorize("hasAuthority('patient:read')")
public Patient view(long id) { ... }`,
              [
                ask("Thêm role `RECEPTIONIST` cũng được xem bệnh nhân", ok("Gán thêm `patient:read` cho role đó trong dữ liệu, code không đổi.")),
                ask("User chỉ có `patient:read`", ok("`hasAuthority(\"patient:read\")` ra `true`, so đúng chuỗi (đã chạy).")),
              ],
              "Role gom permission ở tầng dữ liệu, code chỉ hỏi permission.",
            ),
          ],
          takeaway: {
            lines: [
              "`hasRole(\"X\")` = `hasAuthority(\"ROLE_X\")`. `hasAuthority` so đúng chuỗi.",
              "Role là nhóm thô, authority là quyền mịn. Lưu role thì nhớ tiền tố `ROLE_`, và đừng viết `ROLE_` trong `hasRole`.",
            ],
          },
          trap: {
            title: "Thiếu hoặc thừa tiền tố ROLE_",
            text: "Lưu `ADMIN` rồi gọi `hasRole(\"ADMIN\")`: 403 không rõ lý do. Lưu `ROLE_ADMIN` rồi gọi `hasRole(\"ROLE_ADMIN\")`: trong `requestMatchers` app không khởi động (`IllegalArgumentException`), trong `@PreAuthorize` lại chạy được, nên lỗi lọt qua review. Quy ước: lưu `ROLE_X`, gọi `hasRole(\"X\")`; permission thì gọi `hasAuthority`.",
          },
          quiz: {
            question: "User có authorities `[ROLE_NURSE, patient:read]`. Biểu thức nào ra `true`?",
            options: [
              "`hasRole('patient:read')`",
              "`hasAuthority('NURSE')`",
              "`hasAuthority('patient:read')`",
              "`hasRole('DOCTOR')`",
            ],
            answer: 2,
            explain: "`hasAuthority` so đúng chuỗi `patient:read`. `hasRole('patient:read')` tìm `ROLE_patient:read`, `hasAuthority('NURSE')` tìm `NURSE` (thiếu tiền tố), còn user không có `ROLE_DOCTOR`.",
          },
        },
      ],
    },
  ],
  modelAnswer:
    "Spring Security là chuỗi filter đứng trước DispatcherServlet; với JWT, BearerTokenAuthenticationFilter verify chữ ký rồi kiểm tra exp, iss và aud theo cấu hình decoder, sau đó đặt Authentication, AuthorizationFilter kiểm tra quyền, ExceptionTranslationFilter biến lỗi thành 401 khi chưa xác thực hoặc 403 khi thiếu quyền. Em cấu hình bằng bean SecurityFilterChain, stateless, tắt CSRF chỉ cho chain API nhận Bearer (endpoint nhận cookie như refresh vẫn giữ CSRF), và nhớ cấu hình converter để claim roles thành ROLE_. JWT chỉ được ký chứ không mã hoá: em đã decode payload không cần key, và sửa USER thành ADMIN thì bị 401 invalid signature, nên em không đặt dữ liệu nhạy cảm vào token. Microservices em dùng RS256 với JWKS; access token ngắn, refresh token lưu ở server có rotation để thu hồi được. Mật khẩu em hash bằng BCrypt và so bằng matches; em đo strength 10 mất khoảng 88 ms mỗi hash. CORS là browser cho phép đọc response khác origin, CSRF là tấn công dựa vào cookie; cuối cùng em kiểm tra quyền sở hữu ở server và luôn bind tham số SQL.",
};
