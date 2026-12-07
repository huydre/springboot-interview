# Review: `api-security`

Phạm vi: đã đọc toàn văn 7/7 bài, gồm code, quiz, thẻ và đáp án. Chỉ đánh giá phòng vệ, không thử khai thác dịch vụ. Probe Java chạy JDK 21 tại scratchpad ngoài repo.

## Wrong

1. `interactive-lessons/web/src/data/lessons/web-vulns.ts`, `ssrf`: ba cờ InetAddress không chặn đủ dải nội bộ, riêng IPv6 ULA không được isSiteLocalAddress nhận diện. JDK 21 probe với `fc00::1`: `ULA blocked=false`. Bài đã nhắc DNS rebinding và đích thực mỗi kết nối, nhưng snippet/thẻ vẫn dễ bị chép thành bộ lọc đầy đủ. Dùng policy địa chỉ đã duyệt, kiểm đích kết nối thực, scheme/port allowlist và egress; ghi rõ snippet chỉ minh họa.
2. `interactive-lessons/web/src/data/lessons/oauth2-oidc.ts`, `jwt-validate`: `jwt.split(".")` dùng regex dấu chấm khớp mọi ký tự, không tách ba phần JWT. JDK 21 probe: `"aaa.bbb.ccc".split(".").length` cho `split-dot=0`. Minh họa Java phải escape dấu chấm và giữ phần rỗng để từ chối định dạng sai; không coi pseudocode này là verifier chạy được. So exp dùng `< now` cũng bỏ lọt đúng thời điểm hết hạn nếu không có skew, chuẩn yêu cầu now trước exp.

## Misleading

1. `interactive-lessons/web/src/data/lessons/api-reliability.ts`, `webhook-sign`, `etag`: phần sau đã dạy replay trong cửa sổ và inbox bền, không phải gap. Sửa kết luận “mốc thời gian chặn phát lại” thành giới hạn tuổi request. If-None-Match chỉ trả 304 cho GET/HEAD, method khác điều kiện không đạt trả 412; If-Match cần strong validator, không dùng weak ETag làm khóa ghi.
2. `interactive-lessons/web/src/data/lessons/security.ts:264,302`: JWT không phải lúc nào cũng là JWS ba phần có chữ ký; JWKS là tập khóa, `jwks_uri` là địa chỉ. Ghi rõ ví dụ access token JWS của bài và sửa chữ “JWKS là URL”.
3. `interactive-lessons/web/src/data/lessons/authorization.ts:431,507`: Đọc DB không bảo đảm thu hồi tức thì nếu dùng replica trễ hoặc request đã đi qua kiểm tra. Ràng buộc trong một repository cũng không tự áp sang mọi đường truy cập. Nêu consistency/scope của từng lớp, không hứa bảo đảm chung.
4. `interactive-lessons/web/src/data/glossary.ts:26,31,35`: Idempotence là cùng hiệu ứng dự kiến trên server, không phải cùng response; PKCE chứng minh giữ verifier, không xác thực danh tính client; HMAC là MAC đối xứng, không có tính không thể chối bỏ như chữ ký số.
5. `interactive-lessons/web/src/data/lessons/security.ts`, `custom-filter`: OncePerRequestFilter không bảo đảm once toàn logical request mọi dispatch; mặc định bỏ async/error và tùy mapping. “Luôn chain.doFilter” chỉ đúng khi thiếu credential hoặc xác thực thành công, không đúng credential đã gửi nhưng invalid. Phân biệt absent/invalid, xử lý authentication failure bằng entry point rồi dừng, không để rơi về anonymous hay auth khác.
6. `interactive-lessons/web/src/data/lessons/security.ts`, `csrf-cookie`: chỉ hai chain match `/api/**` và `/auth/**` không bảo vệ endpoint ngoài hai vùng. Thêm chain cuối denyAll hoặc nói rõ mẫu chỉ có hai vùng; bật CSRF không tự xác thực refresh token, bài đã ghi endpoint demo chưa làm việc đó.
7. `interactive-lessons/web/src/data/lessons/oauth2-oidc.ts`, `rotation`: dùng lại refresh token có thể do retry sau mất response hoặc hai tab đồng thời, không chứng minh chắc bị trộm. Giữ revoke-family là policy an toàn nhưng nêu false positive, serialize refresh phía client và atomic consume/issue phía server. “Dùng mãi mãi” phải giới hạn tới expiration/revocation.
8. `interactive-lessons/web/src/data/lessons/oauth2-oidc.ts`, `keycloak-concepts`: export realm có thể chứa client secret và dữ liệu user, không hướng dẫn commit nguyên file production. Chỉ commit bản cấu hình đã bỏ bí mật, inject secret từ kho riêng; start-dev chỉ dùng dev, import startup không phải đồng bộ cập nhật realm đã tồn tại.
9. `interactive-lessons/web/src/data/lessons/rest.ts`, `cursor-pagination`, `status`: Base64 là encoding, không mã hóa bảo mật; cursor không giữ snapshot nếu sort key hay filter đổi giữa trang, chỉ tránh dịch offset trong tình huống insert mẫu. Retry phải xét idempotency kể cả 503/504/lỗi mạng, không suy từ status là thao tác chưa xảy ra.
10. `interactive-lessons/web/src/data/lessons/rest.ts`, `dto-mapping`: convertValue dùng TokenBuffer rồi deserialize, không bắt buộc dựng cây JSON; MapStruct không bắt mọi sai lệch ngữ nghĩa ở build. Nêu compiler chỉ kiểm phần mapping/kiểu được cấu hình, giữ test giá trị nghiệp vụ cho map nhầm nguồn.
11. `interactive-lessons/web/src/data/lessons/http-basics.ts`, `status-codes`, `debug-versions`: 429 có thể thành công khi retry y hệt sau chờ nên không gọi mọi 4xx bất biến; 502/504 có thể do gateway route/DNS/timeout cấu hình, không kết luận backend chết. HTTP dạng chữ/TCP chỉ HTTP/1.1, không HTTP/2/3; H2 vẫn có TCP head-of-line khi mất gói.
12. `interactive-lessons/web/src/data/lessons/web-vulns.ts`, `envelope-key-management`: key để config vẫn có thể bọc lại DEK, không buộc mã hóa lại mọi file; vị trí KEK không quyết định có envelope hay không. KMS rotation thường giữ vật liệu cũ tự giải mã, khác rewrap sang key mới. Vault Transit có tùy chọn exportable nên “không bao giờ rời” phải là policy cấu hình, không bảo đảm mọi sản phẩm.

## Interview gap

1. `interactive-lessons/web/src/data/lessons/authorization.ts:182-186,507-508,629-635`: “Làm sao CI chứng minh truy vấn mới không đọc hoặc ghi chéo tenant nếu ứng dụng quên scope?” Bài đã có tenant ID, kiểm membership, cache key và nhắc RLS, nhưng thiếu tiêu chí chứng minh trên hai tenant và chính sách DB với đúng role ứng dụng.

## Unclear

Không ghi nhận trong lượt rà này.

## Style

Không ghi nhận trong lượt rà này.

## Phạm vi theo thứ tự khóa

- [x] `http-basics`: wire format, method/status/header, state, curl, TLS và phiên bản HTTP.
- [x] `rest`: resource/status/jobs, idempotency/unknown outcome, cursor, compatibility, DTO/mapping.
- [x] `api-reliability`: ETag, ký/retry/inbox webhook, OpenAPI và ôn tập.
- [x] `security`: toàn bộ filter/session/JWT/password/CORS/CSRF/method security và role/authority.
- [x] `oauth2-oidc`: flow/PKCE/token/policy/rotation, Keycloak và converter.
- [x] `authorization`: schema/hierarchy/tenant, ABAC, cache, data scope, audit và ôn tập.
- [x] `web-vulns`: toàn bộ phòng vệ injection/XSS/IDOR/SSRF/traversal/password/envelope.

## Viết lại hay sửa nhỏ

Viết lại phần phòng vệ SSRF của `web-vulns`; giữ mục tiêu phòng vệ, bỏ minh họa có thể bị hiểu là kiểm soát đầy đủ.

## Câu hỏi mở

Chỗ nào ghi “Đã đo” cần kèm dữ liệu đầu vào và lệnh tái lập? Không suy ra số đo là sai hoặc chưa từng chạy chỉ vì chưa chạy lại trong review.

Probe `SecurityBoundaries.java` JDK 21: `split-dot=0`, `ULA blocked=false`; độ dài bốn body HTTP mẫu lần lượt `25, 30, 24, 30` byte, khớp Content-Length, không ghi nhận lỗi độ dài.
