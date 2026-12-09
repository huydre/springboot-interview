import type { Flow } from "../../components/flow-sim";

/**
 * One request through a Spring MVC app, component by component. Facts match the mvc-flow lesson:
 * GET /orders/7 (order exists), GET /orders/0 (OrderNotFoundException mapped to 404 by @RestControllerAdvice),
 * POST /orders with a @Valid body that fails (400, controller and aspect never run, preHandle still runs),
 * afterCompletion receives ex=null once an @ExceptionHandler has handled the exception.
 */
export const MVC_REQUEST_FLOW: Flow = {
  nodes: [
    { id: "client", label: "Client", sub: "curl / app", icon: "client", x: 130, y: 250 },
    { id: "filters", label: "Filter chain", sub: "Spring Security, CORS", icon: "auth", x: 380, y: 95 },
    { id: "ds", label: "DispatcherServlet", sub: "Front Controller", icon: "spring", x: 380, y: 400 },
    { id: "ctrl", label: "OrderController", sub: "@RestController", icon: "service", x: 640, y: 250 },
    { id: "svc", label: "OrderService", sub: "nghiệp vụ", icon: "service", x: 870, y: 95 },
    { id: "advice", label: "@RestControllerAdvice", sub: "các @ExceptionHandler", icon: "spring", x: 870, y: 400 },
  ],
  scenarios: [
    {
      id: "ok",
      name: "Lấy đơn 7",
      intro: "Đơn 7 tồn tại. Client gọi `GET /orders/7` kèm token hợp lệ. Tomcat cấp một worker thread và thread đó đi hết chặng đường dưới đây.",
      nodes: ["client", "filters", "ds", "ctrl", "svc", "advice"],
      steps: [
        { from: "client", to: "filters", label: "GET /orders/7", note: "Filter chạy trước DispatcherServlet và chỉ thấy request thô: URL, header, body. Spring Security kiểm tra token ở đây." },
        { from: "filters", to: "ds", label: "chain.doFilter()", note: "Filter cho đi tiếp bằng cách gọi `chain.doFilter`. Không gọi thì request dừng ngay tại Filter." },
        {
          from: "ds", to: "ds", label: "HandlerMapping: getOrder",
          guess: { question: "Ai trả lời câu hỏi \"`GET /orders/7` thuộc method nào\"?", options: ["Tomcat", "`HandlerMapping` (`RequestMappingHandlerMapping` đọc `@GetMapping`)", "Chính controller tự kiểm tra URL", "Filter chain"], answer: 1 },
          note: "DispatcherServlet hỏi `RequestMappingHandlerMapping`, nó khớp URL và HTTP method với `@GetMapping(\"/orders/{id}\")` và trả về method `getOrder`.",
        },
        { from: "ds", to: "ds", label: "preHandle() trả true", note: "Interceptor chạy sát handler và đã biết controller method nào. Trả `false` là dừng, controller không được gọi." },
        { from: "ds", to: "ctrl", label: "getOrder(id = 7)", note: "`HandlerAdapter` gọi method. Argument resolver cho `@PathVariable` đổi chuỗi `\"7\"` thành `Long` trước khi gọi." },
        { from: "ctrl", to: "svc", label: "findById(7)", note: "Controller chỉ điều phối, nghiệp vụ nằm ở service." },
        { from: "svc", to: "ctrl", label: "Order #7", note: "Service trả object Java, chưa có gì là JSON." },
        { from: "ctrl", to: "ds", label: "return OrderDto", note: "Vì là `@RestController`, giá trị trả về đi thẳng vào body, không qua `ViewResolver`." },
        {
          from: "ds", to: "client", label: "200 application/json", tone: "ok",
          guess: { question: "Ai biến `OrderDto` thành chuỗi JSON?", options: ["Controller tự gọi `toString()`", "`HttpMessageConverter` (Jackson) chọn theo header `Accept`", "Tomcat", "Filter chain lúc trả về"], answer: 1 },
          note: "`MappingJackson2HttpMessageConverter` ghi JSON theo `Accept`. Sau đó `postHandle` rồi `afterCompletion` chạy, response đi ngược qua Filter chain về client.",
        },
      ],
      end: "Mọi request đều đi đúng chuỗi này: Filter, DispatcherServlet, HandlerMapping, `preHandle`, HandlerAdapter, controller, converter. Cột `@RestControllerAdvice` không có mũi tên vì không có exception.",
      endTone: "good",
    },
    {
      id: "invalid",
      name: "Body sai: 400",
      intro: "`POST /orders` gửi `{\"customer\": \"\"}`. Tham số là `@Valid @RequestBody OrderRequest`, field `customer` có `@NotBlank`. Có thêm một aspect `@Around` bọc controller.",
      nodes: ["client", "filters", "ds", "ctrl", "svc", "advice"],
      steps: [
        { from: "client", to: "filters", label: "POST /orders {customer: \"\"}", note: "Filter không biết gì về `@Valid`, nó cho request đi như mọi request khác." },
        { from: "filters", to: "ds", label: "chain.doFilter()", note: "Request vào DispatcherServlet." },
        { from: "ds", to: "ds", label: "preHandle() trả true", note: "HandlerMapping đã tìm ra `createOrder`, Interceptor vẫn chạy bình thường. Lỗi chưa xảy ra." },
        {
          from: "ds", to: "ds", label: "đọc body + @Valid", tone: "bad",
          guess: { question: "Validate thất bại. Controller và aspect `@Around` có chạy không?", options: ["Có, aspect luôn chạy trước controller", "Không: validate xảy ra lúc HandlerAdapter chuẩn bị tham số, trước khi gọi method", "Controller chạy, nhận object có `customer` rỗng", "Chỉ aspect chạy"], answer: 1 },
          note: "`RequestResponseBodyMethodProcessor` đọc JSON bằng Jackson thành `OrderRequest` rồi validate. `@NotBlank` hỏng nên ném `MethodArgumentNotValidException`, method chưa hề được gọi nên aspect bọc nó cũng không chạy.",
        },
        { from: "ds", to: "advice", label: "MethodArgumentNotValidException", note: "`HandlerExceptionResolver` tìm `@ExceptionHandler` phù hợp trong `@RestControllerAdvice`." },
        { from: "advice", to: "ds", label: "400 + lỗi từng field", note: "Handler đọc `getBindingResult()` để trả field nào sai, sai thế nào." },
        { from: "ds", to: "client", label: "400 Bad Request", tone: "warn", note: "Client nhận 400 rõ ràng thay vì một đơn hàng không có tên khách." },
      ],
      end: "Cột `OrderController` và `OrderService` không có mũi tên: body sai bị chặn trước khi gọi method. Filter và `preHandle` vẫn chạy.",
      endTone: "good",
    },
    {
      id: "unauth",
      name: "Thiếu token: 401",
      intro: "Client gọi `GET /orders/7` nhưng quên header `Authorization`. API là resource server dùng JWT, mọi endpoint cần `authenticated()`.",
      nodes: ["client", "filters", "ds", "ctrl", "advice"],
      steps: [
        { from: "client", to: "filters", label: "GET /orders/7 (không token)", note: "Request vào Filter chain như mọi khi." },
        {
          from: "filters", to: "filters", label: "AuthorizationFilter: từ chối", tone: "bad",
          guess: { question: "Request bị từ chối ở Filter. Nó có tới DispatcherServlet không?", options: ["Có, DispatcherServlet mới trả 401", "Không: Filter không gọi `chain.doFilter`, request dừng tại đây", "Có, nhưng controller không chạy"], answer: 1 },
          note: "Người dùng ẩn danh không qua được `authenticated()`. Filter chain dừng, DispatcherServlet không hề thấy request này.",
        },
        { from: "filters", to: "filters", label: "AuthenticationEntryPoint", note: "`ExceptionTranslationFilter` bắt lỗi và gọi `AuthenticationEntryPoint`. Với resource server JWT, nó ghi 401 kèm `WWW-Authenticate: Bearer`." },
        {
          from: "filters", to: "client", label: "401 Unauthorized", tone: "warn",
          guess: { question: "Muốn 401 trả body JSON theo format chung của team thì sửa ở đâu?", options: ["Thêm `@ExceptionHandler(AuthenticationException.class)` vào advice", "Cấu hình `AuthenticationEntryPoint` trong `SecurityFilterChain`", "Trả `false` trong `preHandle`"], answer: 1 },
          note: "Exception trong Filter không tới `@RestControllerAdvice`, vì advice nằm sau DispatcherServlet. Đổi body 401 thì sửa entry point.",
        },
      ],
      end: "Ba cột bên phải không có mũi tên nào: request bị chặn ngay ở Filter. Đây là lý do `@ExceptionHandler` cho lỗi xác thực không bao giờ chạy.",
    },
    {
      id: "no-advice",
      name: "Không có advice",
      intro: "Client gọi `GET /orders/0`. `OrderService` ném `OrderNotFoundException` (một `RuntimeException`), nhưng app **chưa có** `@ExceptionHandler` nào cho nó và exception không gắn `@ResponseStatus`.",
      nodes: ["client", "filters", "ds", "ctrl", "svc"],
      steps: [
        { from: "client", to: "filters", label: "GET /orders/0", note: "Request bình thường." },
        { from: "filters", to: "ds", label: "chain.doFilter()", note: "Qua Filter, vào DispatcherServlet, HandlerMapping và `preHandle` như lần lấy đơn 7." },
        { from: "ds", to: "ctrl", label: "getOrder(id = 0)", note: "HandlerAdapter gọi controller." },
        { from: "ctrl", to: "svc", label: "findById(0)", note: "Không có đơn 0." },
        { from: "svc", to: "ctrl", label: "throw OrderNotFoundException", tone: "bad", note: "Exception bay ngược qua controller, controller không bắt." },
        { from: "ctrl", to: "ds", label: "exception bay ra", tone: "bad", note: "`postHandle` bị bỏ qua. Không resolver nào nhận exception này." },
        {
          from: "ds", to: "client", label: "500 Internal Server Error", tone: "bad",
          guess: { question: "Không ai map `OrderNotFoundException`. Client nhận gì?", options: ["404, vì tên exception là NotFound", "500", "200 với body rỗng", "Request treo"], answer: 1 },
          note: "Exception đi ra khỏi DispatcherServlet, Spring Boot chuyển sang `/error` và trả 500. Lần này `afterCompletion` nhận `ex` khác `null`, vì chưa ai xử lý nó.",
        },
      ],
      end: "Client thấy 500 cho một chuyện bình thường là \"không có đơn\", và monitoring báo lỗi server giả. Bấm **Advice map 404** để xem cách sửa.",
      endTone: "bad",
    },
    {
      id: "advice",
      name: "Advice map 404",
      intro: "Cùng `GET /orders/0`, giờ đã có `@RestControllerAdvice` với `@ExceptionHandler(OrderNotFoundException.class)` trả 404.",
      nodes: ["client", "filters", "ds", "ctrl", "svc", "advice"],
      steps: [
        { from: "client", to: "filters", label: "GET /orders/0", note: "Request bình thường." },
        { from: "filters", to: "ds", label: "chain.doFilter()", note: "Qua Filter, HandlerMapping và `preHandle`." },
        { from: "ds", to: "ctrl", label: "getOrder(id = 0)", note: "HandlerAdapter gọi controller." },
        { from: "ctrl", to: "svc", label: "findById(0)", note: "Không có đơn 0." },
        { from: "svc", to: "ctrl", label: "throw OrderNotFoundException", tone: "warn", note: "Controller không bắt, exception bay tiếp." },
        { from: "ctrl", to: "ds", label: "exception bay ra", tone: "warn", note: "Về tới DispatcherServlet. `postHandle` bị bỏ qua." },
        {
          from: "ds", to: "advice", label: "tìm @ExceptionHandler",
          guess: { question: "DispatcherServlet giao exception cho ai?", options: ["Tomcat, để trả trang lỗi", "`HandlerExceptionResolver`, nó tìm `@ExceptionHandler` trong `@RestControllerAdvice`", "Filter chain", "Interceptor `postHandle`"], answer: 1 },
          note: "`ExceptionHandlerExceptionResolver` khớp loại exception với handler trong advice.",
        },
        { from: "advice", to: "ds", label: "ResponseEntity 404", note: "Handler trả 404, có thể kèm `ProblemDetail` (`application/problem+json`)." },
        {
          from: "ds", to: "client", label: "404 Not Found", tone: "ok",
          guess: { question: "Sau đó `afterCompletion` của Interceptor nhận `ex` là gì?", options: ["`OrderNotFoundException`", "`null`, vì exception đã được xử lý", "`afterCompletion` không chạy khi có exception"], answer: 1 },
          note: "Exception đã được `@ExceptionHandler` xử lý xong, nên `afterCompletion` nhận `ex=null`. Muốn đếm lỗi thì dựa vào status của response.",
        },
      ],
      end: "Client nhận 404 đúng nghĩa. Nhớ: advice chỉ thấy exception ném ra **sau** DispatcherServlet; lỗi trong Filter (như 401 của Security) không tới đây.",
      endTone: "good",
    },
  ],
};
