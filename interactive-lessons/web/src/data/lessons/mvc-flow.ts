import timeline from "../timelines/mvc-flow.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Execution order printed from real requests on Spring Boot 3.5 (embedded Tomcat 10.1), JDK 21; see study note 04.04.
//
export const mvcFlow: Lesson = {
  slug: "mvc-flow",
  crumb: "Spring MVC Request Flow",
  videoDir: "/videos/mvc-request-flow",
  // Per-scene clips cut by `video-kit/pipeline.py mvc-video publish`, which also rewrites videoVersion.
  videoVersion: "daf7ce5e",
  scenes: timeline as Scene[],
  title: "Spring MVC Request Flow",
  subtitle:
    "Một request đi qua Tomcat, Filter, DispatcherServlet, HandlerMapping, Interceptor, HandlerAdapter và Controller; các thành phần bên trong; Filter, Interceptor hay AOP; lấy dữ liệu từ request và trả 201.",
  openingQuiz: {
    question: "POST /orders với body sai, có @Valid @RequestBody và một @Around aspect bọc controller. Aspect có chạy không?",
    options: [
      "Có, aspect luôn chạy trước controller",
      "Không: validate xảy ra lúc HandlerAdapter chuẩn bị tham số, trước khi gọi method và trước proxy AOP",
      "Chạy sau khi controller trả lỗi",
      "Tuỳ thứ tự @Order",
    ],
    answer: 1,
    explain: "Đã in ra từ request thật: Filter và preHandle chạy, aspect và controller không chạy, @RestControllerAdvice trả 400.",
  },
  roadmap: [
    "Chặng 1: bức tranh tổng thể và thứ tự thực thi đo thực tế.",
    "Chặng 2: các thành phần bên trong DispatcherServlet, Filter với Interceptor với AOP.",
    "Chặng 3: @RestController, lấy dữ liệu từ request, ResponseEntity và 201.",
  ],
  sections: [
    {
      id: "flow",
      title: "Phần 1: Bức tranh tổng thể",
      board: {
        title: "Đường đi của một request",
        highlight: "một request",
        chips: ["Một worker thread", "Front Controller"],
        cards: [
          {
            title: "Từ Tomcat tới response",
            diagram: {
              kind: "flow", neutral: true,
              steps: ["Tomcat cấp worker thread", "Filter chain", "DispatcherServlet", "HandlerMapping", "Interceptor preHandle", "HandlerAdapter gọi controller"],
              ok: ["Controller trả kết quả", "Converter ghi response"],
              bad: ["Controller ném exception", "@RestControllerAdvice"],
            },
            notes: ["DispatcherServlet là điểm vào duy nhất nên việc chung chỉ viết một lần.", "Sau handler: `HttpMessageConverter`, `postHandle`, `afterCompletion`."],
            takeaway: "Mọi request đi qua cùng một chuỗi",
          },
          {
            title: "Lỗi đã được xử lý",
            diagram: {
              kind: "pipe",
              from: "OrderNotFoundException",
              via: "@RestControllerAdvice",
              to: "404",
              skipped: ["afterCompletion nhận exception"],
              skippedLabel: "Không xảy ra",
            },
            notes: ["Exception xử lý xong trước `afterCompletion`, nên tham số `ex` là `null`.", "Muốn đếm lỗi thì dựa vào status của response."],
            takeaway: "Đếm lỗi bằng status, không bằng `ex`",
          },
        ],
        conclusion: "**Kết luận:** Filter thấy request thô, Interceptor chạy sát handler, advice xử lý exception của controller.",
      },
      scene: "flow",
      intro: [
        "**Spring MVC request flow là chuỗi xử lý request từ Tomcat tới controller rồi ghi response, giúp các việc chung đi qua một đầu mối là `DispatcherServlet`.**",
        "### Ví dụ: lấy đơn hàng",
        "```text\nGET /orders/7\nGET /orders/0",
        "Đơn `7` tồn tại. Với đơn `0`, controller ném `OrderNotFoundException`; `@RestControllerAdvice` là class gom các `@ExceptionHandler` để chuyển exception này thành response 404.",
        "### Request đi qua những bước nào?",
        "Tomcat cấp một **worker thread** (thread nhận việc xử lý request), rồi request đi qua chuỗi sau:",
        "| Bước | Thành phần | Việc thực hiện |\n|---|---|---|\n| 1 | Filter chain (chuỗi Filter) | Security, CORS, logging; chỉ thấy request thô |\n| 2 | `DispatcherServlet` | Front Controller (đầu mối nhận request), gom việc chung để chỉ viết một lần |\n| 3 | `HandlerMapping` | Tìm handler (thành phần xử lý) theo URL và HTTP method |\n| 4 | Interceptor `preHandle` | Chạy trước khi handler được gọi |\n| 5 | `HandlerAdapter` | Đọc body, chuyển kiểu, validate (kiểm tra ràng buộc) rồi gọi controller |\n| 6 | Ghi kết quả | Qua `HttpMessageConverter`, rồi `postHandle`, `afterCompletion` |",
        "### Thử với request thật",
        "Một Filter, một Interceptor và một **aspect** (code bọc quanh method controller, học ở bài AOP) cùng in log để theo dõi thứ tự.",
        "Đã chạy thử: 3 request theo thứ tự dưới đây.",
        "- **(1) `GET /orders/7`:** lấy đơn tồn tại.",
        "- **(2) `GET /orders/0`:** controller ném `OrderNotFoundException`, được `@RestControllerAdvice` map sang 404.",
        "- **(3) `POST /orders`:** body vi phạm `@Valid`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Request vào Tomcat được cấp worker thread, qua Filter chain rồi tới DispatcherServlet. DispatcherServlet dùng HandlerMapping tìm handler theo URL và HTTP method, rồi gọi preHandle của Interceptor. HandlerAdapter đọc body, chuyển kiểu và validate tham số trước khi gọi controller. Kết quả được ghi qua HttpMessageConverter, sau đó tới postHandle và afterCompletion; exception của controller có thể được @RestControllerAdvice chuyển thành response lỗi.",
      ],
      predict: {
        question: "Request (2): controller ném `OrderNotFoundException`, `@RestControllerAdvice` map sang 404. Tham số `ex` mà Interceptor `afterCompletion` nhận được là gì?",
        options: [
          "`OrderNotFoundException`",
          "`null`, vì exception đã được `@ExceptionHandler` xử lý",
          "`afterCompletion` không chạy khi có exception",
          "Một `ServletException` bọc ngoài",
        ],
        answer: 1,
        explain: "Exception đã được xử lý xong trước khi tới `afterCompletion`, nên nó nhận `ex=null`. Muốn đếm lỗi thì dựa vào status của response.",
      },
      widget: "mvc-trace",
      widgetTitle: "Ba request, thứ tự thật",
      after: [
        "Kết quả đã in: request (1) đi đủ các bước. Request (2) thì `postHandle` bị bỏ qua, `@RestControllerAdvice` trả 404. Request (3) thì aspect và controller không chạy, vì validate xảy ra lúc HandlerAdapter chuẩn bị tham số, trước khi gọi method; `@RestControllerAdvice` trả 400. `afterCompletion` nhận `ex=null` khi exception đã được `@ExceptionHandler` xử lý, nên muốn đếm lỗi thì dựa vào status của response.",
        "`afterCompletion` chạy sau khi xử lý xong, kể cả khi có exception (miễn `preHandle` của chính interceptor đó đã trả `true`), còn `postHandle` thì bị bỏ qua khi có exception. Vì vậy với request **đồng bộ** (controller trả kết quả ngay trên worker thread), `afterCompletion` là chỗ chắc chắn để dọn `ThreadLocal`. Request không đồng bộ thì khác, xem phần nhỏ bên dưới.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["`@Valid` chạy lúc HandlerAdapter chuẩn bị tham số → body sai thì dừng trước khi gọi method → controller và aspect quanh controller không chạy, Filter và `preHandle` vẫn chạy."],
      },
      quiz: {
        question: "Request đồng bộ: controller xong ngay trên worker thread. Code dọn ThreadLocal sau mỗi request nên đặt ở đâu trong Interceptor?",
        options: ["preHandle", "postHandle", "afterCompletion, vì postHandle bị bỏ qua khi có exception", "Không đặt được"],
        answer: 2,
        explain: "afterCompletion chạy cả khi có exception, còn postHandle thì không. Điều kiện: request đồng bộ, vì thread chạy afterCompletion cũng là thread đã chạy preHandle.",
      },
      parts: [
        {
          id: "mvc-request-flow",
          title: "Mô phỏng: một request đi qua từng thành phần",
          intro: [
            "**Mô phỏng request flow cho thấy request chạm từng thành phần nào, để bạn luyện kể lại đường đi thường được hỏi khi phỏng vấn.**",
            "### Ví dụ: lấy một đơn hàng",
            "```text\nGET /orders/7",
            "Bấm từng bước để xem request đang ở thành phần nào. Gặp câu hỏi thì tự trả lời trước khi xem đáp án.",
            "### Các tình huống trên cùng một sơ đồ",
            "| Tình huống | Điều cần theo dõi |\n|---|---|\n| Lấy đơn `7` | Đường đi khi xử lý thành công |\n| Body sai | Response 400 |\n| Thiếu token | Spring Security chặn với 401 |\n| Exception không ai map (ánh xạ sang response) | Đường đi của lỗi chưa được xử lý |\n| Exception được `@RestControllerAdvice` map | Response 404 |",
            "- **Cách luyện:** đi hết các tình huống rồi tự kể lại bước nào chạy, bước nào bị chặn.",
          ],
          widget: "flow-mvc-request",
          widgetTitle: "Request qua Spring MVC từng bước",
        },
        {
          id: "flow-async",
          senior: true,
          title: "Request bất đồng bộ: dọn ThreadLocal ở đâu",
          intro: [
            "**Request bất đồng bộ cho phép Tomcat trả worker thread về pool (nhóm thread dùng lại) trong lúc task chạy, nên phải dọn `ThreadLocal` trên đúng thread đã đặt nó.**",
            "### Ví dụ: controller trả `Callable` thay vì `String`",
            "```java\n@GetMapping(\"/async\")\npublic Callable<String> async() {\n    return () -> \"ok\";\n}",
            "Tomcat nhả worker thread ban đầu để nhận request khác. Một thread khác chạy `Callable`, rồi Tomcat cấp worker thread để ghi response khi task xong.",
            "**MDC** (Mapped Diagnostic Context, map dữ liệu log riêng của từng thread) thường chứa request id (mã nhận diện request). Interceptor đặt MDC ở `preHandle` nhưng chỉ dọn ở `afterCompletion` sẽ để sót dữ liệu trên thread ban đầu.",
            "### Cách sai: chỉ dọn ở cuối request",
            "Code dưới dùng URI làm nhãn MDC để minh hoạ chỗ đặt và dọn. Thí nghiệm ghi ở dưới dùng request id `r-async` thay cho URI; lỗi dọn nhầm thread vẫn như nhau.",
            "```java\n@Override\npublic boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {\n    MDC.put(\"requestId\", request.getRequestURI());\n    return true;\n}\n\n@Override\npublic void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) {\n    MDC.remove(\"requestId\");\n}",
            "### Cách sửa: dùng `AsyncHandlerInterceptor`",
            "Giữ `preHandle` và `afterCompletion` như trên, nhưng class phải implement `AsyncHandlerInterceptor` và thêm callback sau:",
            "```java\n@Override\npublic void afterConcurrentHandlingStarted(HttpServletRequest request, HttpServletResponse response, Object handler) {\n    MDC.remove(\"requestId\");\n}",
            "### Vì sao chỉ `afterCompletion` không đủ?",
            "| Loại request | Thread chạy `preHandle` và `afterCompletion` | Chỗ dọn dữ liệu |\n|---|---|---|\n| Đồng bộ | Cùng worker thread | `afterCompletion` |\n| Bất đồng bộ | Có thể khác worker thread | `afterConcurrentHandlingStarted` cho thread ban đầu, `afterCompletion` cho thread cuối |",
            "Đã chạy thử: Spring Boot 3.5.16, Tomcat nhúng với 3 thread, JDK 21; Interceptor in tên thread và MDC. Với `GET /sync`, `preHandle` và `afterCompletion` cùng chạy trên `exec-1`.",
            "Đã chạy thử: với `GET /async`, `preHandle` ở dispatch `REQUEST` chạy trên `exec-2` và đặt MDC là `r-async`; `afterConcurrentHandlingStarted` cũng trên `exec-2`, MDC vẫn là `r-async` lúc thread sắp về pool.",
            "Đã chạy thử: `Callable` chạy trên `task-1`, thấy MDC là `null` vì dữ liệu thuộc thread khác. `preHandle` lần hai ở dispatch `ASYNC` và `afterCompletion` chạy trên `exec-3`, nên chỉ dọn MDC của `exec-3`.",
            "Đã chạy thử: 4 request đồng bộ tiếp theo, request rơi vào `exec-2` thấy `mdcOnEntry=r-async`. Thread này chưa được dọn nên log của request mới mang nhầm request id cũ.",
            "### Quy tắc dọn và truyền MDC",
            "- **Thread ban đầu:** dọn `ThreadLocal` trong `afterConcurrentHandlingStarted`.",
            "- **Thread cuối:** dọn trong `afterCompletion`.",
            "- **Thread chạy task:** truyền request id tường minh bằng `TaskDecorator` (thành phần bọc task) hoặc copy giá trị rồi set lại trong task nếu muốn log có request id.",
            "### Bẫy hay gặp",
            "- **Trông chờ `ThreadLocal` tự đi theo task:** dữ liệu thuộc từng thread, không tự chuyển sang thread chạy `Callable`.",
            "- **Chỉ dọn ở `afterCompletion`:** callback có thể chạy trên thread khác, để MDC cũ dính sang request sau dùng lại thread ban đầu.",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["Request async nhả thread ban đầu ở `afterConcurrentHandlingStarted` → `afterCompletion` chạy trên thread khác → MDC của thread ban đầu dính sang request sau nếu không dọn ở đó."],
          },
          quiz: {
            question: "Controller trả `Callable`. Interceptor đặt MDC ở `preHandle` (thread A) và chỉ dọn ở `afterCompletion`. Request đó xong, điều gì được quan sát?",
            options: [
              "Mọi thứ sạch, vì afterCompletion luôn chạy",
              "afterCompletion có thể chạy trên thread B nên chỉ dọn thread B; thread A vẫn mang MDC cũ, request sau rơi vào A sẽ thấy nó",
              "preHandle không chạy với Callable",
              "MDC tự copy sang task-1 nên log trong Callable có request id",
            ],
            answer: 1,
            explain: "Đã chạy: exec-2 chạy preHandle, exec-3 chạy afterCompletion, exec-2 giữ r-async, và Callable trên task-1 thấy MDC null. Dọn ở afterConcurrentHandlingStarted (AsyncHandlerInterceptor) cho thread ban đầu.",
          },
        },
      ],
    },
    {
      id: "components",
      title: "Phần 2: Các thành phần bên trong DispatcherServlet",
      scene: "components",
      intro: [
        "**`DispatcherServlet` điều phối các thành phần chuyên trách để tìm controller, chuẩn bị tham số, xử lý kết quả và xử lý lỗi của request.**",
        "### Ví dụ: nhận JSON rồi trả object",
        "```java\nrecord OrderRequest(String customer) {}\n\n@PostMapping(\"/orders\")\npublic OrderRequest create(@RequestBody OrderRequest request) {\n    return request;\n}",
        "### Mỗi thành phần làm gì?",
        "| Thành phần | Trách nhiệm |\n|---|---|\n| `HandlerMapping` | Tìm controller method theo URL và HTTP method; `RequestMappingHandlerMapping` đọc `@GetMapping` |\n| `HandlerAdapter` | Biết cách gọi controller method đã tìm được |\n| `HandlerMethodArgumentResolver` | Tạo giá trị cho từng tham số, như `@PathVariable`, `@RequestBody`, `Pageable` |\n| `HttpMessageConverter` | Chuyển body thành object và ngược lại; Jackson xử lý JSON |\n| `HandlerMethodReturnValueHandler` | Xử lý giá trị method trả về |\n| `HandlerExceptionResolver` | Tìm `@ExceptionHandler` khi có exception |\n| `ViewResolver` | Tìm template (mẫu giao diện), chỉ dùng khi trả view (trang giao diện) |",
        "### Ai đọc `@RequestBody`?",
        "- **`RequestResponseBodyMethodProcessor`** là argument resolver (bộ tạo giá trị tham số) phụ trách đọc `@RequestBody`.",
        "- Nó chọn converter (bộ chuyển đổi) phù hợp. Với JSON, converter là `MappingJackson2HttpMessageConverter`, bên trong dùng Jackson `ObjectMapper`.",
        "- Khi đọc body, converter dựa vào `Content-Type` (kiểu nội dung client gửi). Khi ghi response, việc chọn kiểu nội dung dựa vào `Accept` (kiểu nội dung client chấp nhận).",
        "Đã chạy thử: response thường có kiểu `application/json`; `ProblemDetail`, chuẩn mô tả lỗi dạng JSON, có kiểu `application/problem+json`. Bài sau sẽ học kỹ `ProblemDetail`.",
        "### Bẫy hay gặp",
        "- **415:** thiếu hoặc sai `Content-Type`.",
        "- **406:** `Accept` không khớp với kiểu response server có thể ghi.",
        "- **400:** JSON hỏng hoặc giá trị sai kiểu.",
        "- **405:** URL đúng nhưng HTTP method sai.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> DispatcherServlet điều phối chứ không tự làm hết mọi việc. HandlerMapping tìm controller method, HandlerAdapter gọi method và dùng argument resolver chuẩn bị tham số. Với @RequestBody, RequestResponseBodyMethodProcessor chọn HttpMessageConverter; JSON được chuyển bằng Jackson ObjectMapper. Return value handler xử lý kết quả, exception resolver tìm @ExceptionHandler khi có lỗi, còn ViewResolver chỉ cần khi trả view.",
      ],
      widget: "mvc-status",
      widgetTitle: "Lỗi trước khi tới controller",
      quiz: {
        question: "Ai chuyển JSON thành object OrderRequest?",
        options: ["DispatcherServlet", "RequestResponseBodyMethodProcessor chọn MappingJackson2HttpMessageConverter, bên trong dùng ObjectMapper", "Tomcat", "Controller"],
        answer: 1,
        explain: "Có @Valid thì validate luôn tại đây.",
      },
    },
    {
      id: "filter-interceptor-aop",
      title: "Phần 3: Filter, Interceptor hay AOP",
      scene: "layers",
      intro: [
        "**Filter, Interceptor và AOP là ba chỗ chèn xử lý chung ở các phạm vi khác nhau, nên chọn theo dữ liệu mà công việc cần nhìn thấy.**",
        "### Ví dụ: Interceptor chặn request",
        "```java\n@Override\npublic boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {\n    response.setStatus(HttpServletResponse.SC_FORBIDDEN);\n    return false;\n}",
        "`preHandle` trả `boolean`: `false` dừng chuỗi, nên `DispatcherServlet` không gọi controller. Phải đặt status, như 403 trong ví dụ, trước khi trả về.",
        "### So sánh phạm vi và công việc",
        "| Tầng | Nhìn thấy gì? | Dùng cho việc gì? |\n|---|---|---|\n| Filter, thuộc Servlet API | Request thô trước `DispatcherServlet`, kể cả request sai URL trả 404 | Security, CORS, gắn traceId (mã theo dõi) vào MDC |\n| Interceptor, thuộc Spring MVC | Handler và controller method được chọn | Đọc annotation trên handler, locale (ngôn ngữ và vùng), đo theo endpoint (điểm nhận request) |\n| AOP, lập trình hướng khía cạnh | Bọc method của bean, không chỉ controller | Log nghiệp vụ, transaction (giao dịch), cache (bộ nhớ đệm), retry (thử lại) |",
        "**MDC** (Mapped Diagnostic Context) là map riêng của từng thread. Logger (bộ ghi log) đọc MDC để in traceId vào mọi dòng log.",
        "### Cách chặn ở Filter",
        "```java\n@Override\npublic void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)\n        throws IOException, ServletException {\n    ((HttpServletResponse) response).setStatus(HttpServletResponse.SC_FORBIDDEN);\n    // Không gọi chain.doFilter(request, response).\n}",
        "### Cách chặn ở AOP",
        "```java\n@Around(\"execution(* com.shop.OrderController.*(..))\")\npublic Object block(ProceedingJoinPoint joinPoint) {\n    // Không gọi joinPoint.proceed().\n    throw new ResponseStatusException(HttpStatus.FORBIDDEN);\n}",
        "### Quy tắc chọn tầng",
        "- **Filter:** xử lý HTTP thô cho mọi request.",
        "- **Interceptor:** xử lý cần biết handler nào sắp chạy.",
        "- **AOP:** xử lý nghiệp vụ quanh method của bean; không gọi `proceed()` thì method được bọc không chạy.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em chọn Filter cho security, CORS hoặc gắn traceId vì nó đứng trước DispatcherServlet và thấy request thô. Interceptor phù hợp khi cần biết controller method, đọc annotation hoặc đo theo endpoint. AOP bọc method của bean, nên hợp với log nghiệp vụ, transaction, cache và retry. Filter chặn bằng cách không gọi chain.doFilter, Interceptor đặt status rồi trả false từ preHandle, còn AOP không gọi proceed.",
      ],
      trap: {
        title: "Bẫy của Filter",
        text: "Filter là `@Component` được tự đăng ký cho mọi URL, dùng `FilterRegistrationBean` để giới hạn. Một request có thể đi qua Filter nhiều lần khi server chuyển tiếp nội bộ (forward, include, async dispatch), nên kế thừa `OncePerRequestFilter` để chạy đúng một lần. Exception trong Filter không tới `@RestControllerAdvice`. Quên `MDC.remove` trong `finally` thì traceId dính sang request sau trên cùng thread, vì Tomcat tái sử dụng thread.",
      },
      widget: "filter-interceptor-aop",
      widgetTitle: "Chọn tầng cho từng việc",
      takeaway: {
        lines: ["Việc HTTP thô cho mọi request: **Filter**. Việc cần biết handler: **Interceptor**. Việc nghiệp vụ trên method của bean: **AOP**."],
      },
      quiz: {
        question: "Interceptor muốn chặn request không có quyền thì làm thế nào?",
        options: ["Ném exception trong postHandle", "Trong preHandle set status, ghi body nếu cần rồi return false", "Gọi chain.doFilter", "Không chặn được"],
        answer: 1,
        explain: "Kiểm tra quyền nên ưu tiên Spring Security.",
      },
    },
    {
      id: "request-data",
      title: "Phần 4: @RestController và lấy dữ liệu từ request",
      scene: "request",
      intro: [
        "**`@RestController` đánh dấu controller trả dữ liệu thẳng vào response body, giúp viết API mà không phải phân giải tên view qua `ViewResolver`.**",
        "### Ví dụ: API quên `@ResponseBody`",
        "```java\n@Controller\nclass OrderController {\n    @GetMapping(\"/orders/status\")\n    public String status() {\n        return \"ready\"; // Bị coi là tên view, không phải body.\n    }\n}",
        "### Cách sửa: dùng `@RestController`",
        "```java\n@RestController\nclass OrderController {\n    @GetMapping(\"/orders/status\")\n    public String status() {\n        return \"ready\";\n    }\n}",
        "`@RestController` kết hợp `@Controller` và `@ResponseBody`. Nếu vẫn dùng `@Controller`, cần thêm `@ResponseBody` cho method trả dữ liệu API.",
        "### Lấy dữ liệu ở đâu thì dùng annotation đó",
        "| Annotation (chú thích Java) | Dữ liệu cần lấy | Quy tắc |\n|---|---|---|\n| `@PathVariable` | Định danh trong đường dẫn, như `/orders/{id}` | Lấy `id` từ URL |\n| `@RequestParam` | Điều kiện lọc, sort (sắp xếp), phân trang | Mặc định `required = true` |\n| `@RequestBody` | JSON để tạo hoặc sửa | Chỉ dùng một lần mỗi method vì body là stream (luồng dữ liệu đọc tuần tự) |\n| `@RequestHeader` | Trace id | Lấy từ header của request |",
        "### Ví dụ: bắt lỗi field JSON sai tên",
        "```java\nrecord OrderRequest(@NotBlank String customer) {}\n\n@PostMapping(\"/orders\")\npublic OrderRequest create(@Valid @RequestBody OrderRequest request) {\n    return request;\n}",
        "- **Field bắt buộc:** dùng `@NotNull` hoặc `@NotBlank` phù hợp, kết hợp `@Valid` để lỗi thành response 400 rõ ràng.",
        "### Bẫy hay gặp",
        "- **Gửi `custmer` thay vì `customer`:** mặc định Spring Boot cấu hình Jackson bỏ qua field lạ im lặng, nên `customer` trong object là `null`.",
        "- **Tưởng field sai tên luôn trả 400:** nếu thiếu ràng buộc kiểm tra field bắt buộc, Jackson vẫn có thể tạo object thiếu dữ liệu.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> @RestController kết hợp @Controller và @ResponseBody, nên giá trị trả về được ghi vào body thay vì coi là tên view. Em dùng @PathVariable cho định danh, @RequestParam cho lọc, sắp xếp và phân trang, @RequestBody cho JSON, @RequestHeader cho trace id. @RequestParam mặc định bắt buộc, còn body là stream nên chỉ dùng một @RequestBody mỗi method. Với field JSON bắt buộc, em thêm @NotNull hoặc @NotBlank và @Valid vì Jackson mặc định bỏ qua field sai tên, có thể để field đúng tên thành null.",
      ],
      quiz: {
        question: "Client gửi JSON có field `custmer` (sai chính tả) thay vì `customer`. Mặc định chuyện gì xảy ra?",
        options: ["400 ngay vì field lạ", "Jackson bỏ qua field lạ, `customer` trong object là null, nên cần `@NotBlank` để thành 400", "Controller không được gọi", "Spring tự sửa tên field"],
        answer: 1,
        explain: "Mặc định Spring Boot tắt FAIL_ON_UNKNOWN_PROPERTIES nên field lạ bị bỏ qua im lặng; ràng buộc `@NotBlank` mới biến lỗi thành 400 rõ ràng.",
      },
      parts: [
        {
          id: "method-validation",
          title: "Validate thẳng trên tham số",
          intro: [
            "**Method validation (kiểm tra ràng buộc của method) có sẵn từ Spring 6.1, giúp kiểm tra trực tiếp tham số controller mà không cần `@Validated` trên class.**",
            "### Ví dụ: không cho số trang âm",
            "```java\n@RestController\nclass OrderController {\n    @GetMapping(\"/orders\")\n    public String list(@RequestParam(\"page\") @Min(0) int page) {\n        return \"page=\" + page;\n    }\n}",
            "- **`@Min(0)`:** đặt thẳng lên tham số `@RequestParam` hoặc `@PathVariable` để yêu cầu giá trị không nhỏ hơn 0.",
            "- **Không cần `@Validated` trên class:** ví dụ dùng cơ chế method validation sẵn có của Spring MVC từ Spring 6.1.",
            "Đã chạy thử: `?page=-1` với `@Min(0)` trả 400, thông báo `Validation failure`.",
          ],
          quiz: {
            question: "@Min(0) trên @RequestParam có hiệu lực khi class không có @Validated không?",
            options: ["Không", "Có, nhờ built-in method validation từ Spring 6.1: ?page=-1 trả 400 \"Validation failure\"", "Chỉ với @PathVariable", "Chỉ khi có Hibernate"],
            answer: 1,
            explain: "Đã đo với `ProblemDetail` bật (chuẩn lỗi JSON, học ở bài sau).",
          },
        },
      ],
    },
    {
      id: "response",
      title: "Phần 5: ResponseEntity và 201 Created",
      scene: "created",
      intro: [
        "**`ResponseEntity` cho phép API chọn status, header và body theo logic xử lý, chẳng hạn trả 201 Created cùng địa chỉ tài nguyên vừa tạo.**",
        "### Ví dụ: tạo đơn hàng và trả `Location`",
        "```java\nrecord OrderResponse(long id, String customer) {}\n\n@PostMapping(\"/orders\")\npublic ResponseEntity<OrderResponse> create(@Valid @RequestBody OrderRequest request) {\n    OrderResponse body = orderService.create(request);\n    URI location = ServletUriComponentsBuilder.fromCurrentRequest()\n        .path(\"/{id}\")\n        .buildAndExpand(body.id())\n        .toUri();\n    return ResponseEntity.created(location).body(body);\n}",
        "`ServletUriComponentsBuilder.fromCurrentRequest()` lấy URL request hiện tại. Thêm `/{id}` rồi điền id vừa tạo để có `Location` (header chỉ địa chỉ tài nguyên mới).",
        "Đã chạy thử: `HTTP/1.1 201`, `Location: http://localhost:53961/orders/42`, body `{\"id\":42,\"customer\":\"An\"}`.",
        "### So sánh các cách trả response",
        "| Cách viết | Status | Header |\n|---|---|---|\n| Trả object trực tiếp | Mặc định 200 | Không chủ động đặt header qua giá trị trả về |\n| `@ResponseStatus(HttpStatus.CREATED)` trên method | Giá trị cố định trong annotation | Annotation không thêm được header |\n| `ResponseEntity.created(location).body(body)` | 201 Created | Thêm `Location` theo tài nguyên vừa tạo |",
        "### Trả 200 kèm body",
        "```java\nreturn ResponseEntity.ok(body);",
        "### Trả 201 kèm `Location`",
        "```java\nreturn ResponseEntity.created(location).body(body);",
        "### DELETE không có body",
        "```java\nreturn ResponseEntity.noContent().build();",
        "### Chấp nhận xử lý async (bất đồng bộ)",
        "```java\nreturn ResponseEntity.status(HttpStatus.ACCEPTED).build();",
        "### Quy tắc cần nhớ",
        "- **Status cố định:** dùng `@ResponseStatus` trên method nếu chỉ cần đổi status.",
        "- **Header hoặc body theo logic:** dùng `ResponseEntity`, nhất là khi cần `Location` động sau khi tạo tài nguyên.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Trả object trực tiếp trong API thì mặc định là 200. Khi tạo tài nguyên, em dùng ResponseEntity.created(location).body(body) để trả 201 và header Location. Location được dựng từ request hiện tại, thêm đường dẫn chứa id mới tạo. @ResponseStatus cũng đổi được status nhưng giá trị cố định và không thêm được header, còn ResponseEntity cho phép điều khiển status, header và body theo logic.",
      ],
      quiz: {
        question: "@ResponseStatus(HttpStatus.CREATED) khác ResponseEntity.created(...) ở đâu?",
        options: ["Giống nhau", "@ResponseStatus chỉ đặt status cố định, không thêm được header động như Location", "@ResponseStatus nhanh hơn", "ResponseEntity không đặt được status"],
        answer: 1,
        explain: "ResponseEntity điều khiển status, header và body theo logic.",
      },
      parts: [
        {
          id: "project-structure",
          title: "Chia package: theo tầng hay theo tính năng",
          intro: [
            "**Chia package là cách nhóm class theo tầng kỹ thuật hoặc theo tính năng, để người đọc tìm code và kiểm soát phần nào được gọi từ bên ngoài.**",
            "Request đi qua Controller, Service, Repository rồi trả **DTO** (Data Transfer Object, object trao đổi dữ liệu). Khi phỏng vấn, câu hỏi đi kèm là đặt những class đó ở package nào và vì sao.",
            "### Ví dụ: chia theo tầng (package by layer)",
            "```text\ncom.shop.controller.OrderController\ncom.shop.service.OrderService\ncom.shop.repository.OrderRepository\ncom.shop.entity.Order\ncom.shop.dto.OrderDto\ncom.shop.mapper.OrderMapper\ncom.shop.config\ncom.shop.exception",
            "Mỗi package chứa một loại class của mọi tính năng. Ví dụ `controller/` chứa controller của cả đơn hàng lẫn sản phẩm; các tầng còn lại tổ chức tương tự.",
            "### Ví dụ: chia theo tính năng (package by feature)",
            "```text\ncom.shop.order\n    OrderController\n    OrderService\n    OrderRepository\n    Order\n    OrderDto\n    OrderMapper\ncom.shop.product\n    ProductController\n    ProductService\n    ProductRepository\n    Product\n    ProductDto\n    ProductMapper\ncom.shop.common\n    config\n    xử lý lỗi chung",
            "Chỉ phần dùng chung thật sự, như `config/` và xử lý lỗi chung, mới đặt riêng. DTO và mapper (thành phần chuyển đổi dữ liệu) đặt cạnh tính năng dùng chúng.",
            "### Vì sao quyền truy cập Java tạo khác biệt?",
            "**Package-private** (quyền truy cập trong cùng package) nghĩa là class không ghi `public`, chỉ code cùng package mới dùng được.",
            "| Tiêu chí | Theo tầng | Theo tính năng |\n|---|---|---|\n| Cách nhóm | Một loại class của mọi tính năng | Các class cùng một tính năng |\n| `OrderService` gọi `OrderRepository` | Khác package nên repository phải `public` | Cùng package nên repository có thể package-private |\n| Code bên ngoài gọi repository | Gọi được vì repository là `public` | Không gọi trực tiếp được nếu repository package-private; đi qua `OrderService` public |\n| Vị trí DTO và mapper | Package `dto/` và `mapper/` | Ngay trong package tính năng |",
            "### Quy tắc giữ hợp đồng API",
            "- **Controller trả DTO, không trả entity:** entity (object dữ liệu được lưu) là chi tiết của tầng dữ liệu, còn DTO là hợp đồng API. Quy tắc này đúng với cả hai cách chia package. Xem bài REST, phần 7: DTO, không trả entity.",
            "- **Cửa vào nghiệp vụ:** với cách chia theo tính năng, có thể dùng `OrderService` public làm cửa vào và giữ `OrderRepository` package-private.",
          ],
          widgetTitle: "Cùng một app đơn hàng, hai cách chia package",
          compare: [
            way(
              "Theo tầng",
              `com.shop
├── controller   OrderController, ProductController
├── service      OrderService, ProductService
├── repository   OrderRepository, ProductRepository
├── entity       Order, Product
├── dto          OrderDto, ProductDto
├── mapper       OrderMapper, ProductMapper
├── config
└── exception`,
              [
                ask("Dự án nhỏ, team mới vào", ok("Quen thuộc, hầu hết tutorial và Spring Initializr mẫu đều chia kiểu này, nhìn là biết class nằm đâu.")),
                ask("Sửa một tính năng của đơn hàng", bad("Mở 5 đến 6 package, mỗi package lẫn class của mọi tính năng khác.")),
                ask("Không cho `ProductService` gọi thẳng `OrderRepository`", bad("Không chặn được bằng compiler: `OrderRepository` buộc phải `public`.")),
                ask("Sau này tách `order` thành module hay service riêng", bad("Phải nhặt class từ nhiều package, phụ thuộc chéo bị che giữa các tầng.")),
              ],
              "Gọn khi app nhỏ, rối dần khi số tính năng tăng.",
            ),
            way(
              "Theo tính năng",
              `com.shop
├── order
│   ├── OrderController     (public)
│   ├── OrderService        (public, cửa vào của order)
│   ├── OrderRepository     (package-private)
│   ├── Order, OrderDto, OrderMapper
├── product
│   ├── ProductController, ProductService, ...
└── common                  config, xử lý lỗi chung`,
              [
                ask("Dự án nhỏ, team mới vào", ok("Vẫn dễ hiểu: mỗi thư mục là một nghiệp vụ, tên package nói app làm gì.")),
                ask("Sửa một tính năng của đơn hàng", ok("Hầu hết thay đổi nằm trong một package (cohesion cao).")),
                ask("Không cho `ProductService` gọi thẳng `OrderRepository`", ok("Để `OrderRepository` package-private: gọi từ `product` là lỗi biên dịch, phải đi qua `OrderService`.")),
                ask("Sau này tách `order` thành module hay service riêng", ok("Chuyển nguyên package; mọi chỗ dùng `order` từ ngoài đã đi qua các class `public`, dễ thấy ranh giới.")),
              ],
              "Ranh giới theo nghiệp vụ, được compiler giữ hộ.",
            ),
          ],
          takeaway: {
            lines: [
              "Theo tầng: quen, hợp app nhỏ, nhưng một tính năng trải khắp package và mọi thứ phải `public`.",
              "Theo tính năng: gắn kết cao, giấu được chi tiết bằng package-private, dễ tách module hay service sau này.",
            ],
          },
          trap: {
            title: "Chia theo tính năng nhưng vẫn để mọi class `public`",
            text: "IDE tạo class mới mặc định `public`. Không bỏ đi thì cấu trúc trông gọn nhưng mất lợi ích chính: package khác vẫn gọi thẳng repository và entity của nhau.",
          },
          quiz: {
            question: "Lợi ích nào chỉ có được khi chia package theo tính năng?",
            options: [
              "App chạy nhanh hơn",
              "Repository và chi tiết bên trong có thể để package-private, chỉ lộ service làm cửa vào, nên compiler chặn gọi chéo",
              "Không cần DTO nữa",
              "Spring quét bean nhanh hơn",
            ],
            answer: 1,
            explain: "Chia theo tầng buộc mọi class dùng chéo tầng phải `public`. Chia theo tính năng giữ các class cùng nghiệp vụ trong một package, nên dùng được quyền package-private để giấu chi tiết.",
          },
        },
      ],
    },
  ],
  modelAnswer:
    "Request vào Tomcat được cấp một worker thread, đi qua filter chain như Spring Security và CORS, tới DispatcherServlet. DispatcherServlet hỏi HandlerMapping để tìm controller method theo URL và HTTP method, gọi preHandle của interceptor, rồi HandlerAdapter dùng argument resolver và HttpMessageConverter đọc body JSON, validate, và gọi controller. Kết quả được ghi ra JSON qua converter, rồi postHandle và afterCompletion. Có exception thì HandlerExceptionResolver chuyển cho @RestControllerAdvice, và postHandle bị bỏ qua. Em đã in thứ tự từ request thật: body sai thì controller và aspect quanh controller không chạy vì validate xảy ra lúc chuẩn bị tham số. Việc HTTP thô cho mọi request em đặt ở Filter, việc cần biết handler ở Interceptor, việc nghiệp vụ ở AOP. API tạo mới em trả 201 kèm Location.",
};
