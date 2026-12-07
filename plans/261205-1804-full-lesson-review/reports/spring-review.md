# Review: `spring`

Phạm vi: đã đọc toàn văn 9/9 bài theo thứ tự khóa, gồm prose, code, quiz, thẻ và đáp án. Không chạy lại các benchmark Spring của tác giả; số đo không bị coi là sai chỉ vì thiếu fixture.

## Wrong

1. `interactive-lessons/web/src/data/lessons/maven-basics.ts:19,106`: Opening quiz nói `spring-boot-starter-parent` import BOM, phần giải thích sau nói đúng là kế thừa `spring-boot-dependencies`. Sửa đáp án để phân biệt kế thừa parent và import BOM khi dùng parent khác.
2. `interactive-lessons/web/src/data/lessons/ioc.ts:205-206`: Method instance `@Bean` private/final trong full `@Configuration` là lỗi kiểm tra cấu hình, không âm thầm gọi code gốc; static `@Bean` cũng không được override. Tách full/lite/static trong ví dụ.

## Misleading

1. `interactive-lessons/web/src/data/lessons/advice-aop.ts:499-513`: Scheduler một thread là mặc định cấu hình cụ thể, không áp cho scheduler tùy chỉnh hoặc Boot dùng virtual threads. Gắn cấu hình vào intro và quiz; phân biệt dồn lần chạy fixed-rate với fixed-delay.
2. `interactive-lessons/web/src/data/lessons/maven-basics.ts`, `what-maven-solves`, `scope-and-transitive`: GAV chưa định danh duy nhất file, còn type/extension và classifier như sources/tests. Dependency compile không tự nằm trong jar Maven thường, chỉ được gom bởi packaging/plugin như Boot repackage. Nêu phân biệt classpath và archive, giữ ngoại lệ provided của executable Boot archive.
3. `interactive-lessons/web/src/data/lessons/ioc.ts`, `context`, `circular`, `injection`: ApplicationContext chỉ pre-instantiate singleton không lazy; BeanFactory cũng có thể được yêu cầu preInstantiateSingletons. Cấm circular references không có nghĩa mọi đồ thị vòng đều fail ngay nếu có lazy proxy. Lombok RequiredArgsConstructor còn nhận field @NonNull; hai constructor không có no-arg có thể fail thay vì tự tìm constructor không tồn tại. Thay các câu tuyệt đối bằng điều kiện cụ thể.
4. `interactive-lessons/web/src/data/lessons/bean-lifecycle.ts`, `scopes`, `bpp`: singleton là mỗi bean definition trong container, không một instance mỗi class. @RequestScope còn đặt scoped proxy, không chỉ viết tắt @Scope("request"). Quiz @Value: BFPP đăng ký resolver, BPP mới resolve và inject field lúc tạo bean, không có field value trên definition để thay trước. Sửa trình tự và phân biệt annotation với definition property.
5. `interactive-lessons/web/src/data/lessons/auto-config.ts`, `precedence`, `graceful-packaging`: system properties và SPRING_APPLICATION_JSON cũng có thể thắng env var, không chỉ command-line. Timeout shutdown là mỗi phase, nên 10s preStop cộng 20s không bảo đảm tổng tắt chỉ 30s khi có nhiều phase. Nêu ngân sách tổng và đo drain của ingress, không coi sleep 10 đảm bảo gỡ xong.
6. `interactive-lessons/web/src/data/lessons/mvc-flow.ts`, `filter-interceptor-aop`: OncePerRequestFilter không bảo đảm đúng một lần toàn vòng đời logical request với mọi dispatcher type. Nêu once per dispatch/thread theo cấu hình, mặc định skip async/error và hook override; mapping filter cũng quyết định nó có thấy request hay không.
7. `interactive-lessons/web/src/data/lessons/advice-aop.ts`, `async`, `proxy-limits`: default core 8 cần điều kiện chưa bật virtual threads/chưa custom executor. CallerRunsPolicy có thể chạy ngay caller nên @Async không bảo đảm thread khác, và mất task khi shutdown. Method final chỉ không advise được bằng subclass proxy, JDK interface proxy vẫn chặn lời gọi tới final implementation. Gắn giới hạn với loại proxy trong đáp án.
8. `interactive-lessons/web/src/data/lessons/testing.ts`, `security-test`, `context-cache`: jwt() bypass decoder và converter, không chứng minh chữ ký/issuer/audience; phần converter đã nhắc nhưng cần nêu decoder. @PreAuthorize cần bật method security trong slice. @DirtiesContext loại và đóng context, không đơn thuần giữ thêm context. Sửa các giới hạn này cạnh ví dụ.
9. `interactive-lessons/web/src/data/lessons/module-design.ts`, `api-design`, `test-and-answer`: giấu version khỏi request/update contract không cho client phát hiện chỉnh sửa từ bản đọc cũ; @Version chỉ bắt xung đột transaction đang chạy, cần version/If-Match nếu yêu cầu chống lost update từ UI. Test soft delete có @Transactional ngoài che flush/commit, nên thêm ca không có transaction test hoặc flush/clear trước đọc và xác nhận row vẫn tồn tại.
10. `interactive-lessons/web/src/data/lessons/webflux.ts`, `reactor`, `errors`, `context`: lazy không đúng với mọi hot/eager publisher, giới hạn lời hứa vào cold sources mẫu. Cancel upstream không bảo đảm hủy tác dụng đã xảy ra ở service remote, retry vẫn cần idempotency. Automatic propagation chỉ restore ThreadLocal có accessor đã đăng ký, không tự copy mọi MDC key tùy ý. Nêu cả ba giới hạn trong thẻ.

## Interview gap

Không ghi nhận trong lượt rà này.

## Unclear

1. `interactive-lessons/web/src/data/lessons/testing.ts:65-77`: Mở ca test bằng kết quả nghiệp vụ cần quan sát và dependency không thể gọi thật. Giới thiệu stub phục vụ ví dụ trước, đưa bốn công cụ Mockito còn lại xuống bảng.

## Style

Không ghi nhận trong lượt rà này.

## Phạm vi theo thứ tự khóa

- [x] `maven-basics`: POM, scope, mediation, lifecycle, wrapper, lỗi build, Gradle và thẻ.
- [x] `ioc`: context, injection, circular, nhiều bean, full/lite config và đáp án.
- [x] `bean-lifecycle`: scopes, prototype, lifecycle, BPP/BFPP, PostConstruct và quiz.
- [x] `auto-config`: imports, conditions, startup, binding/profile, Actuator, probes, shutdown.
- [x] `mvc-flow`: flow đồng bộ/async, resolver, filter/interceptor, request/response và package.
- [x] `advice-aop`: ProblemDetail, validation/groups, pointcut/order/proxy, async/scheduled.
- [x] `testing`: pyramid, Mockito/matcher, slices/security, DB replacement, containers, cache/flaky.
- [x] `module-design`: yêu cầu, schema, API, service, sequence, kiểm thử và đáp án.
- [x] `webflux`: Reactor, backpressure, Netty, blocking/scheduler, lỗi, context, virtual thread.

## Viết lại hay sửa nhỏ

Viết lại đoạn full/lite của `ioc`; các mục còn lại ưu tiên sửa nhỏ.

## Câu hỏi mở

Chỗ nào ghi “Đã đo” cần kèm dữ liệu đầu vào và lệnh tái lập? Không suy ra số đo là sai hoặc chưa từng chạy chỉ vì chưa chạy lại trong review.
