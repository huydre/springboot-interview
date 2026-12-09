import timeline from "../timelines/testing.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Outputs from a Spring Boot 3.5 project (JUnit 5, Mockito, Testcontainers 1.21) on JDK 21 with real PostgreSQL 16, Redis 7 and
// Kafka 3.9.1 in Docker; see study note 03.12.
export const testing: Lesson = {
  slug: "testing",
  crumb: "Testing Spring Boot",
  videoDir: "/videos/testing-spring-boot",
  // Per-scene clips cut by `video-kit/pipeline.py testing-video publish`, which also rewrites videoVersion.
  videoVersion: "6cc52141",
  scenes: timeline as Scene[],
  title: "Testing Spring Boot",
  subtitle:
    "Test pyramid, JUnit 5 và Mockito, @WebMvcTest và MockMvc, @MockitoBean, @DataJpaTest và bẫy H2, @SpringBootTest với Testcontainers và @ServiceConnection, và test flaky.",
  openingQuiz: {
    question: "Native query dùng ON CONFLICT (sku) DO NOTHING. Spring Boot 3.5, classpath có cả H2 và driver PostgreSQL, spring.datasource.url là URL PostgreSQL thường (không phải container test). Test @DataJpaTest mặc định thì sao?",
    options: [
      "Pass, giống production vì URL trỏ tới PostgreSQL",
      "Lỗi cú pháp: URL thường không được nhận diện là DB test nên Boot thay DataSource bằng H2 nhúng",
      "Bị bỏ qua",
      "Pass nhưng chậm",
    ],
    answer: 1,
    explain: "Đã chạy (Boot 3.5.16, PostgreSQL 17): URL thường thì DataSource thật là jdbc:h2:mem:... và native query ném InvalidDataAccessResourceUsageException. Giữ PostgreSQL khi dùng Testcontainers với @ServiceConnection (lần 1 trả 1, lần 2 trả 0), hoặc đặt replace = NONE. Chỉ đúng với mặc định Replace.NON_TEST.",
  },
  roadmap: [
    "Chặng 1: test pyramid, unit test với Mockito.",
    "Chặng 2: @WebMvcTest, @MockitoBean, @DataJpaTest và bẫy H2.",
    "Chặng 3: @SpringBootTest với Testcontainers, context caching, test flaky.",
  ],
  sections: [
    {
      id: "pyramid",
      title: "Phần 1: Test pyramid",
      scene: "pyramid",
      intro: [
        "**Test pyramid (kim tự tháp kiểm thử) là cách chia test thành nhiều test nhỏ ở đáy và ít test xuyên tầng ở đỉnh để bắt lỗi mà không làm bộ test quá chậm.**",
        "### Ví dụ: kiểm tra kết quả thay vì cách cài đặt",
        "```java\n@Test\nvoid calculatesTotal() {\n    assertEquals(200, pricing.total(100, 2));\n}",
        "- **Behavior (hành vi)** là kết quả nhìn thấy từ bên ngoài: giá trị trả về, dữ liệu đã lưu hoặc response (phản hồi).",
        "- **Implementation (cách cài đặt)** là các bước bên trong tạo ra kết quả đó. Test bám từng lời gọi nội bộ bằng `verify` dễ đỏ hàng loạt khi refactor (đổi cấu trúc code) dù hành vi không đổi. Cách dùng `verify` nằm ở phần sau (Phần 2).",
        "### Chọn tầng thấp nhất còn bắt được lỗi",
        "| Tầng từ đáy lên | Công cụ | Cần kiểm tra |\n|---|---|---|\n| Unit test (kiểm thử đơn vị) | Mockito, không dựng Spring | Logic nghiệp vụ |\n| Web | `@WebMvcTest` | URL, validation (kiểm tra đầu vào), JSON, HTTP status (mã trạng thái) |\n| Dữ liệu | `@DataJpaTest` | Query (truy vấn) và mapping (ánh xạ dữ liệu) |\n| Xuyên tầng | `@SpringBootTest` | Luồng xuyên tầng, transaction (giao dịch), cache (bộ nhớ đệm), Kafka |",
        "- Test càng gần môi trường thật thì thường càng chậm, nhưng kết quả càng đáng tin cho luồng thật.",
        "- Test nặng cũng dễ **flaky (lúc pass lúc fail dù code không đổi)** hơn. Cách xử lý nằm ở cuối bài (Phần 6).",
        "### Thời gian đã đo",
        "Đã chạy thử: thời gian từng class, gồm khởi động, là unit khoảng 1 s; `@WebMvcTest` 0,8 s; `@DataJpaTest` H2 2,1 s; PostgreSQL container 19 s; Redis container 23 s; Kafka container 72 s, trong đó có 20 s chờ cố ý.",
        "- Class unit trông chậm hơn `@WebMvcTest` vì có chi phí khởi động một lần: nạp Mockito và sinh class mock (object giả). Không có nghĩa từng unit test chậm hơn.",
        "- Số tuyệt đối tùy máy. Điểm cần nhìn là chênh lệch hàng chục lần giữa đáy và đỉnh.",
        "### Bẫy hay gặp",
        "- **Viết toàn `@SpringBootTest`** có thể kéo bộ test tới 20 phút, khiến dev bỏ test. Đây là cảnh báo về cách chọn tầng test, không phải số đo thời gian từng class ở trên.",
        "- **Mock hết mọi thứ** có thể cho test xanh dù query thật vẫn sai.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em đặt mỗi kiểm tra ở tầng thấp nhất còn bắt được lỗi đó. Em dùng nhiều unit test cho logic, slice test cho web và dữ liệu, rồi một ít `@SpringBootTest` cho luồng xuyên tầng. Em kiểm tra hành vi quan sát được thay vì bám từng lời gọi nội bộ. Như vậy test vẫn bắt được lỗi thật mà ít bị vỡ khi refactor và không phải khởi động cả ứng dụng cho mọi trường hợp.",
      ],
      widget: "test-pyramid",
      widgetTitle: "Kiểm tra này thuộc tầng nào",
      takeaway: {
        lines: ["Mỗi kiểm tra đặt ở tầng thấp nhất còn bắt được lỗi đó. Tầng đỉnh chậm hơn đáy hàng chục lần, nên chỉ để ít."],
      },
      quiz: {
        question: "Test kiểm tra \"implementation\" thay vì \"behavior\" có hại gì?",
        options: ["Không hại gì", "verify từng lời gọi nội bộ nên refactor một chút là đỏ hàng loạt dù hành vi không đổi", "Chạy chậm hơn", "Không biên dịch được"],
        answer: 1,
        explain: "Kiểm tra kết quả quan sát được từ bên ngoài.",
      },
    },
    {
      id: "mockito",
      title: "Phần 2: Unit test với JUnit 5 và Mockito",
      scene: "mockito",
      intro: [
        "**Unit test kiểm tra logic của một class riêng lẻ; JUnit 5 chạy test, còn Mockito thay phụ thuộc bằng object giả để không cần dựng Spring.**",
        "**Stub (dặn trước kết quả)** là cấu hình mock trả gì khi được gọi.",
        "### Ví dụ: stub repository và kiểm tra tham số",
        "```java\n@ExtendWith(MockitoExtension.class)\nclass ProductServiceTest {\n    @Mock ProductRepository repo;\n    @InjectMocks ProductService service;\n    @Captor ArgumentCaptor<Long> idCaptor;\n\n    @Test\n    void getsProduct() {\n        Product p = new Product();\n        when(repo.findById(9L)).thenReturn(Optional.of(p));\n\n        assertEquals(p, service.getProduct(9L));\n        verify(repo).findById(idCaptor.capture());\n        assertEquals(Long.valueOf(9L), idCaptor.getValue());\n    }\n}",
        "Đã chạy thử: stub `repo.findById(9L)`, gọi `service.getProduct(9L)` rồi capture tham số; captor giữ đúng id 9 mà service truyền xuống.",
        "### Năm công cụ, mỗi công cụ một việc",
        "| Công cụ | Dùng để làm gì? |\n|---|---|\n| `@Mock` | Tạo object giả hoàn toàn; method chưa stub trả giá trị rỗng như `Optional.empty()`, `0`, danh sách rỗng |\n| `@Spy` | Bọc object thật; method chưa stub chạy code thật |\n| `@InjectMocks` | Tạo object của class cần test và tiêm mock vào nó |\n| `verify` | Kiểm tra lời gọi, chẳng hạn `verify(repo, times(1)).findById(9L)` |\n| `ArgumentCaptor` | Giữ lại tham số đã truyền vào mock để kiểm tra chi tiết |",
        "### Stub spy mà không gọi method thật",
        "```java\nList<String> spy = spy(new ArrayList<String>());\n// Sai: get(5) chạy thật trước khi stub, ném IndexOutOfBoundsException.\n// when(spy.get(5)).thenReturn(\"x\");\ndoReturn(\"x\").when(spy).get(5);",
        "### Quy tắc dùng mock",
        "- `MockitoExtension` mặc định **strict (kiểm tra nghiêm stub thừa)**: stub không được code dùng sẽ làm test fail với `UnnecessaryStubbingException`.",
        "- Stub thừa thường báo test đang kiểm tra sai thứ, không phải lỗi cần né của Mockito.",
        "- Mock ở ranh giới: repository, client gọi API ngoài hoặc `Clock`. Không mock DTO (object chuyển dữ liệu) hay chính class đang test.",
        "### Bẫy hay gặp",
        "- **Dùng `when(...)` trên spy** có thể chạy code thật trước khi stub. Dùng `doReturn(...).when(spy)` khi cần tránh lời gọi đó.",
        "- **Dùng `any()` khắp nơi trong `verify`** khiến test vẫn pass dù code truyền sai tham số.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em dùng JUnit 5 và Mockito để kiểm tra logic mà không khởi động Spring. Em mock phụ thuộc ở ranh giới, stub dữ liệu cần cho test và ưu tiên kiểm tra kết quả. Khi cần kiểm tra tương tác, em dùng `verify` với tham số cụ thể hoặc `ArgumentCaptor`. Với spy, em nhớ method chưa stub chạy thật và dùng `doReturn` để tránh gọi thật lúc stub. Em bỏ stub thừa thay vì tắt strict mode.",
      ],
      predict: {
        question: "Gọi `add(\"a\")` rồi `size()` trên một **mock** `ArrayList` và trên một **spy** bọc `ArrayList` thật. `size()` trả gì?",
        options: ["Mock 1, spy 1", "Mock 0, spy 1", "Mock 1, spy 0", "Cả hai ném exception"],
        answer: 1,
        explain: "Mock không chạy code thật: method chưa stub trả giá trị rỗng, nên `size()` là 0. Spy chạy code thật nên `add` thật sự thêm phần tử.",
      },
      widget: "mock-spy",
      widgetTitle: "Mock và spy trên ArrayList",
      quiz: {
        question: "Có nên unit test interface repository của Spring Data?",
        options: [
          "Có, mock repository rồi verify",
          "Không: query tự viết thì test bằng @DataJpaTest với DB thật; findById, save của framework thì không cần test",
          "Chỉ khi dùng H2",
          "Luôn dùng @SpringBootTest",
        ],
        answer: 1,
        explain: "Mock repository thì chẳng kiểm tra được gì.",
      },
      parts: [
        {
          id: "matcher-rule",
          title: "Luật trộn giá trị thô và matcher",
          intro: [
            "**Matcher (bộ khớp tham số) cho Mockito biết lời gọi nào cần khớp mà không phải ghi mọi giá trị cụ thể.**",
            "### Ví dụ: giữ USD, nhận bất kỳ số ngày nào",
            "```java\n// Sai: trộn giá trị thô với matcher.\n// when(rates.rate(\"USD\", anyInt())).thenReturn(1.0);\n\n// Đúng: mọi tham số đều là matcher.\nwhen(rates.rate(eq(\"USD\"), anyInt())).thenReturn(1.0);",
            "- `rates.rate(\"USD\", 30)` chỉ khớp đúng hai giá trị đó.",
            "- `anyInt()` khớp bất kỳ số nguyên nào. `eq(\"USD\")` biến giá trị cố định thành matcher.",
            "### Hai cách viết hợp lệ",
            "```java\n// Toàn giá trị thô.\nwhen(rates.rate(\"USD\", 30)).thenReturn(1.0);\n\n// Toàn matcher, dùng được cả trong verify.\nverify(mailer, never()).send(eq(\"b@x.vn\"), anyString());",
            "| Trong cùng một lời gọi | Hợp lệ? |\n|---|---|\n| Mọi tham số là giá trị thô | Có |\n| Mọi tham số là matcher | Có |\n| Trộn giá trị thô và matcher | Không, ném `InvalidUseOfMatchersException` |",
            "Đã chạy thử: Mockito 5.20.0 trên JDK 21; `when(rates.rate(\"USD\", anyInt()))` ném `InvalidUseOfMatchersException`, còn bản dùng `eq(\"USD\")` và `verify(mailer, never()).send(eq(\"b@x.vn\"), anyString())` chạy bình thường.",
            "### Bẫy hay gặp",
            "- **Thay một tham số bằng `any...()` nhưng giữ nguyên tham số thô còn lại** làm stub đang chạy tốt bị lỗi. Bọc mọi giá trị cố định còn lại bằng `eq(...)`.",
          ],
          predict: {
            question: "`Rates` có method `double rate(String ccy, int days)`. Dòng nào chạy được?",
            options: [
              "`when(rates.rate(\"USD\", anyInt())).thenReturn(1.0)`",
              "`when(rates.rate(eq(\"USD\"), anyInt())).thenReturn(1.0)`",
              "Cả hai",
              "Không dòng nào",
            ],
            answer: 1,
            explain: "Đã chạy: dòng đầu ném `InvalidUseOfMatchersException`, dòng thứ hai (mọi tham số đều là matcher) chạy được.",
          },
          widgetTitle: "Trộn tham số trong when(...)",
          compare: [
            way(
              "Trộn giá trị thô với matcher",
              `when(rates.rate("USD", anyInt())).thenReturn(1.0);`,
              [
                ask("Chạy test", bad("`InvalidUseOfMatchersException`: có một matcher thì mọi tham số phải là matcher.")),
              ],
              "Một tham số thô, một tham số matcher: không hợp lệ.",
            ),
            way(
              "Mọi tham số đều là matcher",
              `when(rates.rate(eq("USD"), anyInt())).thenReturn(1.0);
verify(mailer, never()).send(eq("b@x.vn"), anyString());`,
              [
                ask("Chạy test", ok("Cả `when` lẫn `verify` đều chạy bình thường.")),
              ],
              "`eq(...)` biến giá trị cố định thành matcher.",
            ),
          ],
          takeaway: {
            title: "Điều rút ra",
            lines: ["Trong cùng một lời gọi stub hoặc verify: hoặc toàn giá trị thô, hoặc toàn matcher. Muốn giữ một giá trị cố định cạnh matcher thì bọc bằng `eq(...)`."],
          },
          quiz: {
            question: "Cần stub `send(String to, String body)` với `to` đúng `a@x.vn` và `body` bất kỳ. Viết thế nào?",
            options: [
              "`send(\"a@x.vn\", anyString())`",
              "`send(eq(\"a@x.vn\"), anyString())`",
              "`send(\"a@x.vn\", any())` kèm `@Mock`",
              "`send(anyString())`",
            ],
            answer: 1,
            explain: "Có matcher thì tham số cố định phải bọc `eq(...)`. Cách thứ nhất ném `InvalidUseOfMatchersException`.",
          },
        },
        {
          id: "test-doubles",
          title: "Stub, mock, spy, fake: test kết quả hay test tương tác",
          intro: [
            "**Test double (đối tượng thay thế trong test) thay một phụ thuộc để kiểm tra kết quả hoặc tương tác mà không dùng phụ thuộc thật.**",
            "### Ví dụ: tính tiền đúng nhưng quên gửi mail",
            "Service `pay(amount)` nhân số tiền với tỷ giá rồi gửi mail xác nhận. Tỷ giá là stub, còn mailer là mock.",
            "```java\nwhen(rates.rate(\"USD\")).thenReturn(25000.0);\n\nassertEquals(50000.0, service.pay(2));\n// Nếu chỉ assert kết quả, lỗi quên gửi mail vẫn lọt.\nverify(mailer).send(\"a@x.vn\", \"paid 50000.0\");",
            "### Phân biệt stub, mock, spy và fake",
            "| Loại | Cách hoạt động | Test quan tâm gì? |\n|---|---|---|\n| Stub | Trả giá trị cố định đã dặn để test chạy tiếp | Kết quả của code đang test |\n| Mock | Ghi lại lời gọi để `verify` | Gọi gì, mấy lần, tham số nào |\n| Spy | Bọc object thật, method chưa stub chạy code thật | Hành vi thật với một số method được stub |\n| Fake (bản cài đặt nhẹ) | Chạy thật bằng cách đơn giản hơn, ví dụ repository lưu trong `Map` | Kết quả khi dùng bản cài đặt nhẹ |",
            "Trong Mockito, cùng một object `mock()` có thể làm stub lẫn mock. Khác biệt nằm ở cách test dùng nó, không phải hai loại object tách biệt.",
            "### `verify` bắt lỗi gửi mail thế nào?",
            "`verify(mailer).send(\"a@x.vn\", \"paid 50000.0\")` mặc định yêu cầu đúng một lần gọi.",
            "| Lời gọi gửi mail | Kết quả kiểm tra |\n|---|---|\n| Gửi đúng một lần, đúng nội dung | Qua |\n| Gửi nhiều hơn một lần | `TooManyActualInvocations` |\n| Không gửi | `WantedButNotInvoked` |\n| Gửi sai nội dung | `ArgumentsAreDifferent` |",
            "Đã chạy thử: Mockito 5.20.0, tỷ giá USD = 25000, `pay(2)` trả `50000.0`; gửi tổng 3 lời gọi làm `verify` báo `TooManyActualInvocations`.",
            "### Bẫy hay gặp",
            "- **Chỉ assert kết quả trả về** không bắt được lỗi quên gửi mail nếu số tiền vẫn đúng.",
            "- **`verify` mọi lời gọi nội bộ** làm test gắn chặt vào cách cài đặt. Chỉ kiểm tra tương tác khi tương tác chính là hành vi cần bảo đảm, như gửi mail hoặc ghi log kiểm toán; còn lại kiểm tra kết quả.",
          ],
          predict: {
            question: "Service gửi mail hai lần cho một lần `pay(2)`. Test chỉ có `verify(mailer).send(\"a@x.vn\", \"paid 50000.0\")`. Kết quả?",
            options: ["Qua, vì có ít nhất một lần gửi", "`TooManyActualInvocations`", "`WantedButNotInvoked`", "`NullPointerException`"],
            answer: 1,
            explain: "Đã chạy: `verify` mặc định là `times(1)`, gửi nhiều hơn một lần thì báo `TooManyActualInvocations`.",
          },
          widgetTitle: "Test kết quả hay test tương tác",
          compare: [
            way(
              "Stub: kiểm tra kết quả",
              `when(rates.rate("USD")).thenReturn(25000.0);

assertEquals(50000.0, service.pay(2));`,
              [
                ask("Service quên gửi mail", bad("Test vẫn xanh: kết quả trả về không đổi, nên không ai biết mail không được gửi.")),
                ask("Đổi cách tính nội bộ nhưng kết quả như cũ", ok("Test vẫn xanh: nó chỉ quan tâm kết quả.")),
              ],
              "Chắc với hành vi nhìn thấy được, mù với tác dụng phụ.",
            ),
            way(
              "Mock: kiểm tra tương tác",
              `service.pay(2);

verify(mailer).send("a@x.vn", "paid 50000.0");`,
              [
                ask("Service quên gửi mail", ok("`WantedButNotInvoked`: test bắt được.")),
                ask("Service gửi mail hai lần", ok("`TooManyActualInvocations`: test bắt được.")),
                ask("Sai nội dung mail", ok("`ArgumentsAreDifferent`: test bắt được.")),
              ],
              "Bắt được tác dụng phụ. Dùng khi tương tác là hành vi cần bảo đảm.",
            ),
          ],
          takeaway: {
            title: "Điều rút ra",
            lines: ["Stub cho test chạy tiếp và kiểm tra kết quả; mock cho kiểm tra tương tác bằng `verify`; spy bọc object thật; fake là bản chạy thật nhẹ. Dùng `verify` khi tương tác chính là hành vi."],
          },
          quiz: {
            question: "Test cần bảo đảm khi thanh toán xong hệ thống gửi đúng một mail xác nhận. Dùng gì?",
            options: [
              "Chỉ `assertEquals` trên kết quả trả về",
              "Mock mailer và `verify(mailer).send(...)`",
              "Spy bọc class đang test",
              "Một fake repository",
            ],
            answer: 1,
            explain: "Gửi mail là tác dụng phụ không nằm trong kết quả trả về. Chỉ `verify` trên mock mới bắt được lỗi quên gửi hoặc gửi hai lần.",
          },
        },
      ],
    },
    {
      id: "webmvc",
      title: "Phần 3: @WebMvcTest, MockMvc và @MockitoBean",
      scene: "webmvc",
      intro: [
        "**`@WebMvcTest` là slice test (kiểm thử một lát ứng dụng) chỉ dựng tầng web để kiểm tra controller mà không khởi động cả ứng dụng.**",
        "### Ví dụ: thay service bằng bean mock trong tầng web",
        "```java\n@WebMvcTest(OrderController.class)\nclass OrderControllerTest {\n    @Autowired MockMvc mvc;\n    @MockitoBean OrderService service;\n}",
        "- Slice nạp controller, `@RestControllerAdvice`, Jackson, validation, filter (bộ lọc request) và Spring Security.",
        "- Slice không nạp service và repository. `MockMvc` gửi request thử qua tầng web trong test.",
        "### Chọn annotation tạo mock",
        "| Annotation | Đưa mock vào application context (nơi Spring quản lý bean)? | Lưu ý |\n|---|---|---|\n| `@MockitoBean` | Có | Có từ Spring 6.2, dùng với Boot 3.4+ |\n| `@MockBean` | Có | Cách cũ vẫn chạy nhưng biên dịch báo `deprecated and marked for removal` |\n| `@Mock` | Không | Chỉ thuộc Mockito, không thay bean mà controller cần |",
        "- Mỗi tổ hợp `@MockitoBean` khác nhau tạo một context mới trong **context cache (bộ nhớ dùng lại context)**. Gom mock dùng chung về base class (class cha dùng chung) để tránh khác cấu hình không cần thiết (Phần 5).",
        "### Bẫy hay gặp",
        "- **Không nạp `SecurityConfig` không có nghĩa security bị tắt.** Khi Spring Security có trên classpath (tập thư viện của ứng dụng), slice vẫn dùng security mặc định của Boot: mọi request cần đăng nhập và CSRF (cơ chế chống giả mạo request) bật sẵn.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em dùng `@WebMvcTest` để kiểm tra URL, đầu vào, JSON và mã HTTP của controller bằng `MockMvc`. Em thay phụ thuộc của controller bằng `@MockitoBean`, vì `@Mock` không đưa object vào Spring context. Slice chỉ dựng tầng web chứ không dựng service và repository. Em không giả định security đã tắt: nếu cấu hình riêng chưa được nạp, Boot vẫn áp dụng security mặc định. Em giữ cấu hình mock đồng nhất giữa các class để dùng lại context.",
      ],
      predict: {
        question: "Trong `@WebMvcTest`, class `SecurityConfig` của bạn không được nạp. Gửi `POST /api/orders` **chưa đăng nhập và thiếu CSRF token**. Kết quả?",
        options: ["201, vì slice không có security", "401, vì chưa đăng nhập", "403, vì thiếu CSRF token", "404, vì không có service"],
        answer: 2,
        explain: "Slice vẫn bật security mặc định của Boot, có CSRF. `CsrfFilter` đứng trước `AuthorizationFilter` nên POST thiếu token bị chặn 403 trước cả bước kiểm tra đăng nhập.",
      },
      widget: "webmvc-slice",
      widgetTitle: "POST /api/orders trong slice",
      after: [
        "Đã kiểm tra: class `SecurityConfig` của mình **không** có trong context, nên slice dùng security mặc định của Boot: không user ra 401, POST thiếu CSRF ra 403. Test rule thật thì `@Import(SecurityConfig.class)` và `.with(jwt())`.",
      ],
      quiz: {
        question: "Dùng @Mock thay @MockitoBean trong @WebMvcTest thì sao?",
        options: ["Như nhau", "Mock không được đưa vào context, controller vẫn đòi bean thật: NoSuchBeanDefinitionException", "Nhanh hơn", "Tự chuyển thành MockitoBean"],
        answer: 1,
        explain: "@Mock thuộc Mockito, không liên quan Spring.",
      },
      parts: [
        {
          id: "security-test",
          title: "Test phân quyền: @WithMockUser và jwt()",
          intro: [
            "**Test phân quyền dùng user hoặc JWT giả để kiểm tra ai được gọi endpoint mà không cần xin token thật.**",
            "### Ví dụ: chỉ ADMIN được xoá đơn",
            "```java\n@Test\n@WithMockUser(roles = \"ADMIN\")\nvoid adminCanDelete() throws Exception {\n    mvc.perform(delete(\"/api/orders/1\").with(csrf()))\n       .andExpect(status().is2xxSuccessful());\n}",
            "Test chạy trong `@WebMvcTest` vẫn đi qua security. Thư viện `spring-security-test` cung cấp các cách đặt user giả vào request.",
            "- Với Boot 3, khai báo dependency `spring-security-test` ở scope test (chỉ dùng khi test).",
            "- Với Boot 4, dùng starter có sẵn `spring-boot-starter-security-test`.",
            "### Cách 1: user giả theo role",
            "```java\n@Test\n@WithMockUser(roles = \"ADMIN\")\nvoid adminRequest() throws Exception {\n    mvc.perform(delete(\"/api/orders/1\").with(csrf()))\n       .andExpect(status().is2xxSuccessful());\n}",
            "- `@WithMockUser(roles = \"ADMIN\")` trên method test tạo user tên `user`, có **authority (quyền được cấp)** là `ROLE_ADMIN`.",
            "- `roles` tự thêm tiền tố `ROLE_`; dùng `authorities` thì phải ghi đầy đủ authority.",
            "### Cách 2: request chưa đăng nhập",
            "```java\n@Test\n@WithAnonymousUser\nvoid anonymousCannotDelete() throws Exception {\n    mvc.perform(delete(\"/api/orders/1\").with(csrf()))\n       .andExpect(status().isUnauthorized());\n}",
            "### Cách 3: JWT giả trên từng request",
            "```java\nmvc.perform(delete(\"/api/orders/1\")\n        .with(jwt().authorities(new SimpleGrantedAuthority(\"ROLE_ADMIN\")))\n        .with(csrf()))\n   .andExpect(status().is2xxSuccessful());",
            "| Cách | Đặt trạng thái gì? | Dùng khi nào? |\n|---|---|---|\n| `@WithMockUser` | User giả đã đăng nhập, có role hoặc authority | Kiểm tra rule theo quyền |\n| `@WithAnonymousUser` | Chưa đăng nhập | Kiểm tra 401 |\n| `.with(jwt())` | `JwtAuthenticationToken` giả, đúng loại resource server (server nhận bearer token) tạo ra | Cần request mang JWT |",
            "### Bẫy hay gặp",
            "- **Thiếu CSRF token** có thể chặn POST, PUT, DELETE trước khi kiểm tra quyền. Thêm `.with(csrf())` nếu security chain (chuỗi bộ lọc security) chưa tắt CSRF.",
            "- Mỗi rule nên có ba test: chưa đăng nhập trả **401**, đã đăng nhập nhưng thiếu quyền trả **403**, đủ quyền trả **2xx**.",
          ],
          widgetTitle: "Test DELETE /api/orders/1 chỉ cho ADMIN",
          compare: [
            way(
              "@WithMockUser",
              `@Test @WithMockUser(roles = "USER")
void userBiChan() throws Exception {
  mvc.perform(delete("/api/orders/1").with(csrf()))
     .andExpect(status().isForbidden());           // 403
}

@Test @WithAnonymousUser
void chuaDangNhap() throws Exception {
  mvc.perform(delete("/api/orders/1").with(csrf()))
     .andExpect(status().isUnauthorized());        // 401
}`,
              [
                ask("Kiểm tra `hasRole('ADMIN')`", ok("Đủ: rule chỉ nhìn authority, mà `@WithMockUser` đặt sẵn `ROLE_USER` hay `ROLE_ADMIN`.")),
                ask("Controller đọc `@AuthenticationPrincipal Jwt jwt`", bad("Principal là user giả kiểu `User`, không phải `Jwt`, nên tham số này là `null`.")),
              ],
              "Gọn, đủ cho rule theo role.",
            ),
            way(
              ".with(jwt())",
              `mvc.perform(delete("/api/orders/1")
        .with(jwt()
            .jwt(j -> j.subject("alice").claim("roles", List.of("ADMIN")))
            .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
   .andExpect(status().isNoContent());             // 204`,
              [
                ask("Kiểm tra `hasRole('ADMIN')`", ok("Đủ, authority khai báo trong `.authorities(...)`.")),
                ask("Controller đọc `@AuthenticationPrincipal Jwt jwt`", ok("Có `Jwt` với `sub = alice` và claim `roles`, giống request thật.")),
              ],
              "Dùng khi code đọc claim từ token.",
            ),
          ],
          after: [
            "Nhớ chuyện ở trên: muốn test rule **của bạn** thì `@Import(SecurityConfig.class)`, nếu không slice chạy security mặc định của Boot. `.with(jwt())` đặt authority trực tiếp, **không** chạy converter `roles` → `ROLE_` của bạn; muốn kiểm tra converter đó thì viết test riêng cho nó.",
          ],
          takeaway: {
            lines: ["Mỗi rule phân quyền ba test: 401 (`@WithAnonymousUser`), 403 (thiếu role), 2xx (đủ role). Code đọc claim thì dùng `.with(jwt())`."],
          },
          quiz: {
            question: "Endpoint có `@PreAuthorize(\"hasRole('ADMIN')\")`. Test chạy với `@WithMockUser(roles = \"USER\")` và đã có `.with(csrf())`. Mong đợi mã nào?",
            options: ["200", "401, vì user giả không phải user thật", "403, vì đã xác thực nhưng thiếu `ROLE_ADMIN`", "500"],
            answer: 2,
            explain: "`@WithMockUser` tạo một user **đã xác thực**, nên thiếu quyền là 403 chứ không phải 401. Muốn 401 thì dùng `@WithAnonymousUser`.",
          },
        },
      ],
    },
    {
      id: "datajpa",
      title: "Phần 4: @DataJpaTest và bẫy H2",
      scene: "datajpa",
      intro: [
        "**`@DataJpaTest` là slice test chỉ dựng tầng JPA để kiểm tra query và mapping, với mỗi test chạy trong transaction rồi rollback (hoàn tác thay đổi).**",
        "### Ví dụ: buộc SQL chạy trước khi test kết thúc",
        "```java\n@DataJpaTest\nclass ProductRepositoryTest {\n    @Autowired EntityManager em;\n\n    @Test\n    void persistsProduct() {\n        Product product = new Product();\n        product.setSku(\"sku-test\");\n        em.persist(product);\n        em.flush();\n        em.clear();\n        assertNotNull(em.find(Product.class, product.getId()));\n    }\n}",
        "- `flush()` đẩy SQL xuống DB ngay để lỗi **constraint (ràng buộc dữ liệu)** xuất hiện trong test.",
        "- `clear()` xoá object khỏi **persistence context (vùng JPA quản lý entity)** để lần đọc sau không chỉ lấy lại object đang giữ trong bộ nhớ.",
        "- Quên flush có thể khiến lỗi constraint không lộ ra vì test rollback trước khi SQL cần chạy.",
        "### Rollback chỉ áp dụng trong thread của test",
        "- Code `@Async` chạy trên thread khác, không thấy transaction của test.",
        "- Dữ liệu code đó ghi và commit (chốt giao dịch) thật không bị transaction của test rollback.",
        "### H2 không thay thế hoàn toàn PostgreSQL",
        "| Nội dung | Vì sao H2 không đủ? |\n|---|---|\n| `ON CONFLICT` | Lỗi cú pháp trên H2 nhưng đúng trên PostgreSQL 16 |\n| Kiểu và hành vi riêng | Khác ở `jsonb`, collation (quy tắc so sánh chuỗi), `FOR UPDATE SKIP LOCKED` |\n| Migration Flyway (script đổi cấu trúc DB) | Script viết cho PostgreSQL chưa chắc chạy trên H2 |",
        "- Mặc định `@DataJpaTest` **có thể** thay `DataSource` (nguồn kết nối DB) bằng DB nhúng, chẳng hạn H2 có trên classpath. Điều kiện cụ thể nằm ở phần nhỏ bên dưới.",
        "Đã chạy thử: với URL PostgreSQL thường trong cấu hình đã đo, URL thật là `jdbc:h2:mem:...`; test kế tiếp đếm được 0 dòng sau rollback.",
        "### Bẫy hay gặp",
        "- **H2 xanh không có nghĩa PostgreSQL xanh.** Test repository bằng Testcontainers cùng version DB ở production (môi trường chạy thật).",
        "- **Đổi sang container nhưng quên cấu hình tạo schema (cấu trúc DB)** có thể gặp `relation \"product\" does not exist`. Boot chỉ tự tạo schema mặc định cho DB nhúng; với container phải cấu hình `ddl-auto` phù hợp hoặc dùng migration.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em dùng `@DataJpaTest` để kiểm tra query và mapping với transaction được rollback sau mỗi test. Em gọi `flush()` để SQL và lỗi constraint chạy thật, rồi `clear()` trước khi đọc lại từ DB. Với query riêng của PostgreSQL, em chạy Testcontainers cùng version production thay vì tin kết quả trên H2. Em kiểm tra cả DataSource thật và cấu hình tạo schema. Em cũng tự dọn dữ liệu ghi từ thread khác, vì transaction của test không bao phủ code `@Async`.",
      ],
      takeaway: {
        lines: ["Test repository trên DB thật cùng version production. H2 xanh không có nghĩa là PostgreSQL xanh."],
      },
      quiz: {
        question: "Code trong @Async ghi dữ liệu khi chạy @DataJpaTest thì sao?",
        options: ["Bị rollback như bình thường", "Thread đó không thấy transaction của test và dữ liệu nó ghi không bị rollback", "Không chạy", "Ném exception"],
        answer: 1,
        explain: "Transaction của test chỉ bao phủ thread của test.",
      },
      parts: [
        {
          id: "datajpa-replace",
          title: "Khi nào @DataJpaTest đổi sang H2",
          intro: [
            "**Cấu hình `replace` quyết định `@DataJpaTest` có thay DataSource bằng DB nhúng hay giữ DB bạn chọn, để test không vô tình chạy sai loại DB.**",
            "### Ví dụ: cùng query, khác cấu hình DB",
            "```sql\ninsert into product(sku)\nvalues (:sku)\non conflict (sku) do nothing",
            "Đây là query có named parameter (tham số đặt tên) `:sku` trong repository. Test giữ nguyên query, chỉ đổi cấu hình DB.",
            "Đã chạy thử: Spring Boot 3.5.16, JDK 21, H2 do Boot quản lý phiên bản và driver PostgreSQL cùng trên classpath, PostgreSQL 17 trong Docker; các trường hợp giữ PostgreSQL chèn lần đầu trả 1, lần hai trả 0.",
            "| Cấu hình test | URL DataSource thật | Kết quả |\n|---|---|---|\n| Không đặt `spring.datasource.url` | `jdbc:h2:mem:...` | `InvalidDataAccessResourceUsageException` |\n| URL thường `jdbc:postgresql://localhost:55440/lab` | `jdbc:h2:mem:...` | Query lỗi |\n| `@ServiceConnection` trên `PostgreSQLContainer` | `jdbc:postgresql://...` | Giữ PostgreSQL, chèn được |\n| URL thường và `replace = Replace.NONE` | URL PostgreSQL đã cấu hình | Giữ PostgreSQL, chèn được |\n| `@ServiceConnection` và `replace = Replace.ANY` | `jdbc:h2:mem:...` | Query lỗi |",
            "### Cách 1: không cho thay DataSource",
            "```java\n@DataJpaTest\n@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)\nclass ProductRepositoryTest {\n}",
            "### Cách 2: để Boot nhận diện container test",
            "```java\n@DataJpaTest\n@Testcontainers\nclass ProductRepositoryTest {\n    @Container\n    @ServiceConnection\n    static PostgreSQLContainer<?> postgres =\n            new PostgreSQLContainer<>(\"postgres:17\");\n}",
            "### Các giá trị `replace` trong Boot 3.5",
            "| Giá trị | Khi nào thay DataSource? |\n|---|---|\n| `NON_TEST`, mặc định | Thay trừ khi DataSource được auto-config (Boot tự cấu hình) và đang nối DB test được nhận diện |\n| `AUTO_CONFIGURED` | Chỉ thay DataSource được auto-config |\n| `ANY` | Thay mọi DataSource, kể cả đang nối container test |\n| `NONE` | Không thay DataSource nào |",
            "Boot nhận diện DB test qua một trong các dấu hiệu:",
            "- Bean có `ContainerImageMetadata`, gồm Testcontainers dùng `@ServiceConnection` và Docker Compose.",
            "- URL được đặt qua `@DynamicPropertySource`.",
            "- URL dùng cú pháp JDBC của Testcontainers.",
            "### Bẫy hay gặp",
            "- **Nói mặc định luôn đổi sang H2** là thiếu điều kiện. Với `NON_TEST`, việc thay cần DB nhúng trên classpath và DataSource không thuộc trường hợp auto-config nối DB test được nhận diện.",
            "- **Chỉ nhìn URL trong cấu hình** không biết chắc DB đang dùng. Đặt tường minh `replace = NONE` hoặc dùng `@ServiceConnection` với mặc định `NON_TEST`, rồi kiểm tra URL thật.",
            "```java\ntry (var connection = dataSource.getConnection()) {\n    String actualUrl = connection.getMetaData().getURL();\n}",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["Boot 3.5: DataSource không nhận diện được là DB test → thay bằng H2 nhúng → native query kiểu PostgreSQL lỗi. Dùng `@ServiceConnection` hoặc `replace = NONE` để giữ PostgreSQL."],
          },
          quiz: {
            question: "Boot 3.5, @DataJpaTest, container PostgreSQL khai báo `@Container @ServiceConnection static PostgreSQLContainer<?>`, H2 vẫn có trên classpath, không đặt `replace`. DataSource trong test là gì?",
            options: [
              "H2 nhúng, vì @DataJpaTest luôn thay bằng H2",
              "PostgreSQL của container, vì mặc định NON_TEST không thay DataSource đang nối DB test",
              "Lỗi khởi động vì có hai DataSource",
              "H2, trừ khi đặt `spring.jpa.hibernate.ddl-auto=none`",
            ],
            answer: 1,
            explain: "Đã chạy: URL là jdbc:postgresql://... và ON CONFLICT chạy đúng (trả 1 rồi 0). Giả định: Boot 3.5, replace để mặc định NON_TEST; đặt replace = ANY thì vẫn bị đổi sang H2.",
          },
        },
      ],
    },
    {
      id: "testcontainers",
      title: "Phần 5: @SpringBootTest với Testcontainers",
      scene: "containers",
      intro: [
        "**Testcontainers chạy dịch vụ thật trong Docker khi test để `@SpringBootTest` kiểm tra luồng xuyên tầng với PostgreSQL, Redis hoặc Kafka thật.**",
        "### Ví dụ: nối Spring Boot với PostgreSQL container",
        "```java\n@SpringBootTest\n@Testcontainers\nclass ApplicationIntegrationTest {\n    @Container\n    @ServiceConnection\n    static PostgreSQLContainer<?> postgres =\n            new PostgreSQLContainer<>(\"postgres:16.14\");\n}",
        "- Từ Boot 3.1, `@ServiceConnection` tự tạo `ConnectionDetails` (thông tin kết nối dịch vụ). Không cần dùng `@DynamicPropertySource` để chép URL thủ công.",
        "- Tầng dữ liệu cần DB thật; test ở đỉnh pyramid còn có thể cần Redis hoặc Kafka thật cho luồng xuyên tầng.",
        "### Redis dùng GenericContainer phải ghi tên dịch vụ",
        "```java\n@Container\n@ServiceConnection(name = \"redis\")\nstatic GenericContainer<?> redis =\n        new GenericContainer<>(DockerImageName.parse(\"redis:7\"))\n                .withExposedPorts(6379);",
        "`GenericContainer` không có kiểu container riêng cho từng dịch vụ. Boot cần `name = \"redis\"` để chọn loại `ConnectionDetails` phải tạo.",
        "Đã chạy thử: cả PostgreSQL, Redis và Kafka trong container; Redis có key `product::1` với TTL (thời gian sống) 600, PostgreSQL báo version `16.14`, `KafkaTemplate` gửi được vào broker (server nhận và lưu message) trong container.",
        "### Bốn quy tắc",
        "- Khai báo container **`static`** để dùng chung trong class. Nếu không, mỗi test method khởi động một container mới.",
        "- Ghim version image (bản đóng gói container), không dùng `latest`.",
        "- Tự dọn dữ liệu: `@SpringBootTest` không tự rollback. Với `RANDOM_PORT`, HTTP thật chạy trên thread của Tomcat, không phải thread của test.",
        "- Tránh rải `@DirtiesContext` vì nó phá việc dùng lại context. Phần nhỏ bên dưới giải thích context cache.",
        "### Bẫy hay gặp",
        "- **Nghĩ `@SpringBootTest` tự rollback như `@DataJpaTest`** khiến dữ liệu test còn lại. Request HTTP thật ở thread khác càng cần tự dọn dữ liệu.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em dùng một ít `@SpringBootTest` với Testcontainers để kiểm tra luồng xuyên tầng trên dịch vụ thật trong Docker. Em dùng `@ServiceConnection` để Boot lấy thông tin kết nối, riêng Redis qua `GenericContainer` thì ghi rõ tên dịch vụ. Em giữ container static, ghim version image và tránh làm mất context cache. Em tự chuẩn bị và dọn dữ liệu vì `@SpringBootTest` không tự rollback, đặc biệt khi gọi HTTP qua `RANDOM_PORT`.",
      ],
      quiz: {
        question: "@SpringBootTest có tự rollback như @DataJpaTest không?",
        options: ["Có", "Không tự động; thêm @Transactional thì rollback code cùng thread (MockMvc được), RANDOM_PORT thì phải tự dọn", "Chỉ với H2", "Chỉ khi có Testcontainers"],
        answer: 1,
        explain: "Request HTTP thật chạy trên thread khác.",
      },
      parts: [
        {
          id: "context-cache",
          senior: true,
          title: "Context cache: vì sao test chậm dần",
          intro: [
            "**Context cache là cơ chế Spring Test dùng lại application context giữa các test class có cấu hình giống nhau để giảm thời gian khởi động.**",
            "### Ví dụ: hai class dùng chung cấu hình",
            "```java\n@SpringBootTest\nabstract class SharedContextTest {\n    @MockitoBean OrderService orderService;\n}\n\nclass CreateOrderTest extends SharedContextTest {\n}\n\nclass CancelOrderTest extends SharedContextTest {\n}",
            "- Dựng application context kèm container mất vài giây. Dùng lại context thì chỉ class đầu tiên phải chờ khởi động.",
            "- Có 30 test class mà dựng context 30 lần thì bộ test rất chậm.",
            "### Cấu hình nào làm mất cơ hội dùng lại?",
            "| Thay đổi | Hệ quả |\n|---|---|\n| Cấu hình giống hệt nhau | Dùng lại context đã có |\n| Khác một `@MockitoBean` | Cần context riêng, giữ thêm context trong bộ nhớ |\n| Khác một property (thuộc tính cấu hình) | Cần context riêng, giữ thêm context trong bộ nhớ |\n| Có `@DirtiesContext` | Context bị loại khỏi cache, lần cần tiếp phải dựng lại |",
            "### Bẫy hay gặp",
            "- **Mỗi class khai báo mock hoặc property khác một chút** làm cache không dùng chung được. Gom cấu hình chung về base class khi các test cần cùng cấu hình.",
            "- **Dùng `@DirtiesContext` tràn lan** buộc Spring dựng lại context thay vì tái sử dụng.",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["Cấu hình test giống hệt nhau → dùng lại một context → chỉ class đầu tiên chờ khởi động. Mỗi `@MockitoBean` hay property khác là thêm một context mới."],
          },
          quiz: {
            question: "Hai test class dùng cùng `@SpringBootTest`, nhưng class B có thêm một `@MockitoBean` mà class A không có. Chuyện gì xảy ra?",
            options: [
              "Dùng chung một context vì cùng `@SpringBootTest`",
              "Class B dựng một context mới, vì cấu hình khác nhau thì không dùng lại được",
              "Class B bị lỗi vì context đã có",
              "Spring gộp hai mock vào context của A",
            ],
            answer: 1,
            explain: "Khoá của context cache gồm cấu hình test, trong đó có tập `@MockitoBean`. Khác khoá thì dựng context riêng. Vì vậy nên gom các `@MockitoBean` về base class.",
          },
        },
      ],
    },
    {
      id: "flaky",
      senior: true,
      title: "Phần 6: Test flaky",
      scene: "flaky",
      intro: [
        "**Test flaky là test lúc pass lúc fail dù code không đổi; sửa nguồn bất định giúp kết quả test đáng tin thay vì phải chạy lại cầu may.**",
        "### Ví dụ: không chờ bất đồng bộ bằng thời gian ngủ cố định",
        "```java\n// Dễ flaky: hết thời gian ngủ chưa chắc công việc đã xong.\nThread.sleep(1000);\nassertTrue(processed.get());\n\n// Chờ điều kiện đúng, nhưng vẫn có hạn chờ.\nawait().atMost(10, SECONDS).until(processed::get);",
        "`processed` trong ví dụ là `AtomicBoolean` được tác vụ bất đồng bộ cập nhật. Awaitility chờ điều kiện thay vì đoán lúc tác vụ hoàn tất.",
        "### Cố định thời gian để tránh lỗi lúc nửa đêm",
        "```java\nClock clock = Clock.fixed(Instant.EPOCH, ZoneOffset.UTC);\nLocalDate today = LocalDate.now(clock);",
        "Truyền `Clock` vào code cần lấy ngày thay vì gọi trực tiếp `LocalDate.now()`. Test dùng clock cố định nên không đổi ngày giữa lúc chạy.",
        "### Nguyên nhân và cách sửa",
        "| Nguồn bất định | Ví dụ | Cách sửa |\n|---|---|---|\n| Thời gian | `LocalDate.now()` qua nửa đêm | Dùng `Clock` cố định |\n| Bất đồng bộ | `Thread.sleep` rồi assert | Dùng Awaitility với điều kiện và hạn chờ |\n| Dữ liệu từ test khác | Test cần dữ liệu test trước để lại | Mỗi test tự chuẩn bị và dọn dữ liệu |\n| Thứ tự không được bảo đảm | Thứ tự duyệt `HashMap` | Không assert thứ tự khi không có cam kết |\n| Version container thay đổi | Môi trường test không cố định | Ghim version container |",
        "### Bẫy hay gặp",
        "- **Chạy lại cho xanh** che lỗi và làm team mất niềm tin vào test. Test flaky nguy hiểm hơn test fail hẳn vì dễ tạo thói quen bỏ qua thất bại.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em coi test flaky là lỗi cần sửa nguồn bất định, không phải chạy lại đến khi xanh. Với thời gian em truyền `Clock` cố định, với tác vụ bất đồng bộ em dùng Awaitility có hạn chờ thay `Thread.sleep`. Mỗi test tự chuẩn bị và dọn dữ liệu để không phụ thuộc test khác. Em không kiểm tra thứ tự khi API không bảo đảm và ghim version container để giữ môi trường ổn định.",
      ],
      quiz: {
        question: "Test kiểm tra consumer Kafka bằng Thread.sleep(1000) rồi assert. Vấn đề và cách sửa?",
        options: [
          "Không vấn đề",
          "Máy chậm thì 1 s chưa đủ, máy nhanh thì phí thời gian; dùng Awaitility chờ tới khi điều kiện đúng hoặc hết hạn",
          "Tăng lên 10 s là xong",
          "Bỏ assert",
        ],
        answer: 1,
        explain: "Awaitility poll điều kiện và dừng ngay khi đúng.",
      },
    },
  ],
  modelAnswer:
    "Em theo test pyramid: nhiều unit test JUnit và Mockito cho logic nghiệp vụ, mock ở ranh giới như repository hay client API ngoài; @WebMvcTest với MockMvc cho controller, validate và format lỗi, nhớ là cấu hình security của mình không tự nạp vào slice nên em @Import nó; @DataJpaTest cho query tự viết, nhưng chạy trên PostgreSQL qua Testcontainers vì em đã gặp native query ON CONFLICT lỗi cú pháp trên H2; và một ít @SpringBootTest với Testcontainers và @ServiceConnection cho luồng xuyên tầng như cache Redis hay Kafka. Em dùng @MockitoBean thay @MockBean đã deprecated, giữ container static và cấu hình test đồng nhất để tận dụng context cache. Test flaky em sửa tận gốc: inject Clock, dùng Awaitility thay sleep, mỗi test tự chuẩn bị dữ liệu.",
};
