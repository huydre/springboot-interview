import timeline from "../timelines/exception.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Every Java output quoted below was run on JDK 21; the @Transactional numbers come from the order-service lab test; the logging output used SLF4J 2.0.17 with Logback 1.5.21.
export const exception: Lesson = {
  slug: "exception",
  crumb: "Exception",
  // Per-scene clips cut by `video-kit/pipeline.py <project> publish`, which also rewrites videoVersion.
  videoDir: "/videos/exception-handling",
  videoVersion: "9815d896",
  scenes: timeline as Scene[],
  title: "Exception Handling: bắt lỗi sao cho đúng",
  subtitle:
    "Cây exception, checked hay unchecked (vì sao checked không đi qua lambda, và vì sao nó quyết định @Transactional commit hay rollback), những bẫy của finally, try-with-resources, và cách thiết kế exception cho dự án Spring.",
  openingQuiz: {
    question: "static int f() { try { return 1; } finally { return 2; } } trả về gì?",
    options: ["1", "2", "Lỗi biên dịch", "Ném exception"],
    answer: 1,
    explain:
      "finally luôn chạy sau try, và return trong finally ghi đè giá trị return của try. Đã chạy thật: f() = 2. Vì vậy không bao giờ return trong finally.",
  },
  roadmap: [
    "Chặng 1: cây exception, và checked hay unchecked. Vì sao checked không dùng được trong lambda, và vì sao nó làm @Transactional commit nhầm.",
    "Chặng 2: finally và try-with-resources. Các bẫy nuốt exception, và cách giữ lỗi gốc khi close() cũng lỗi.",
    "Chặng 3: thiết kế exception trong dự án Spring. BusinessException, @RestControllerAdvice, exception chaining và các anti-pattern.",
  ],
  sections: [
    {
      id: "hierarchy",
      title: "Phần 1: Cây exception",
      scene: "tree",
      intro: [
        "**Exception là đối tượng biểu diễn lỗi để chương trình báo lỗi và chuyển việc xử lý tới nơi phù hợp.** Chỉ `Throwable` và các class con của nó mới dùng với `throw` được.",
        "### Ví dụ: đọc file có thể lỗi",
        "```java\nimport java.io.IOException;\nimport java.nio.file.Files;\nimport java.nio.file.Path;\n\nclass FileReader {\n    static String read(Path p) throws IOException {\n        return Files.readString(p);\n    }\n}",
        "- `Files.readString(p)` khai báo `throws IOException`. Method gọi nó phải `catch` hoặc khai báo `throws IOException` như ví dụ trên.",
        "- **Checked** (được compiler kiểm tra) nghĩa là không làm một trong hai cách đó thì code không biên dịch được.",
        "Thông báo `javac` đã ghi nhận: `error: unreported exception IOException; must be caught or declared to be thrown`.",
        "### Cây `Throwable`",
        "| Nhánh | Ý nghĩa | Compiler buộc catch hoặc throws? |\n|---|---|---|\n| `Error` và class con | Lỗi nghiêm trọng của JVM, ví dụ `OutOfMemoryError` | Không, thuộc unchecked |\n| `Exception`, trừ nhánh `RuntimeException` | Lỗi chương trình có thể xử lý | Có, thuộc checked |\n| `RuntimeException` và class con | Nhánh unchecked (không bị compiler buộc xử lý) của `Exception` | Không |",
        "### Ví dụ: unchecked vẫn có thể lỗi khi chạy",
        "```java\nint value = Integer.parseInt(\"x\");",
        "Dòng này biên dịch bình thường nhưng khi chạy sẽ ném `NumberFormatException`. Unchecked không có nghĩa là không có lỗi, chỉ là compiler không buộc bạn `catch` hoặc `throws`.",
        "Chọn từng class trong widget để xem nó thuộc nhánh nào.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Chỉ Throwable và các class con mới throw được. Throwable chia thành Error cho lỗi nghiêm trọng của JVM và Exception cho lỗi chương trình có thể xử lý. Checked là Exception trừ nhánh RuntimeException, nên compiler buộc catch hoặc throws. RuntimeException cùng các class con và Error là unchecked, nên không có yêu cầu đó.",
      ],
      widget: "exception-tree",
      widgetTitle: "Class này checked hay unchecked?",
      after: [
        "Có nên catch `OutOfMemoryError`? Nói chung là không: JVM đang ở trạng thái không đáng tin. Để process dừng, bật `-XX:+HeapDumpOnOutOfMemoryError` rồi điều tra.",
      ],
      quiz: {
        question: "UncheckedIOException là checked hay unchecked?",
        options: ["Checked, vì có chữ IO", "Unchecked, vì nó extends RuntimeException", "Là Error", "Tuỳ nơi ném"],
        answer: 1,
        explain: "UncheckedIOException kế thừa RuntimeException, nên unchecked. Nó sinh ra đúng để bọc IOException khi cần ném qua lambda.",
      },
    },
    {
      id: "checked-unchecked",
      title: "Phần 2: Checked hay unchecked?",
      scene: "checked",
      intro: [
        "**Chọn checked hay unchecked là chọn có buộc người gọi nghĩ tới việc xử lý lỗi hay không.** Checked buộc `catch` hoặc `throws`, còn unchecked không có yêu cầu này.",
        "### Ví dụ: lỗi đọc file và lỗi tham số",
        "```java\nString read(java.nio.file.Path path) throws java.io.IOException {\n    return java.nio.file.Files.readString(path);\n}\n\nint parse(String value) {\n    return Integer.parseInt(value);\n}",
        "- `read()` khai báo checked exception: người gọi phải bắt lỗi hoặc khai báo tiếp.",
        "- `parse()` có thể ném unchecked exception khi tham số sai, nhưng không buộc người gọi bắt lỗi.",
        "### Chọn theo khả năng phục hồi",
        "| Loại | Khi nên chọn | Ví dụ |\n|---|---|---|\n| Checked | Người gọi làm được gì đó để phục hồi | File không tồn tại thì cho chọn file khác; mất mạng thì thử lại |\n| Unchecked | Người gọi ở giữa không sửa được lỗi | `NullPointerException`, truyền tham số sai, hết hàng, số dư không đủ |",
        "Với unchecked, để lỗi đi lên một chỗ xử lý chung thay vì ép từng lớp ở giữa bắt lỗi (Phần 5).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi chọn theo khả năng phục hồi của người gọi. Checked buộc người gọi catch hoặc throws, phù hợp khi họ có thể chọn file khác hay thử lại khi mất mạng. Unchecked phù hợp với lỗi lập trình hoặc vi phạm nghiệp vụ mà các lớp ở giữa không sửa được. Những lỗi đó nên đi tới chỗ xử lý chung.",
      ],
      widgetTitle: "Lỗi này nên là checked hay unchecked?",
      drill: {
        choices: ["Checked", "Unchecked"],
        summary: "Hỏi: người gọi ngay phía trên có làm được gì để phục hồi không? Có thì checked, không thì unchecked.",
        items: [
          { q: "Đọc file cấu hình do người dùng chọn, file không tồn tại.", a: "Checked", why: "Người gọi xử lý được: báo lỗi và cho chọn file khác. Đó là lý do `IOException` là checked." },
          { q: "Đặt hàng nhưng sản phẩm đã hết.", a: "Unchecked", why: "Vi phạm nghiệp vụ. Controller hay service ở giữa không sửa được, chỉ cần báo về cho client qua chỗ xử lý chung." },
          { q: "Gọi method với tham số `null` trong khi tài liệu ghi rõ không được null.", a: "Unchecked", why: "Lỗi lập trình: sửa code, không phải bắt lỗi. Ví dụ `NullPointerException`, `IllegalArgumentException`." },
          { q: "Thư viện gửi email thử lại được khi mất mạng tạm thời.", a: "Checked", why: "Người gọi có cách phục hồi rõ ràng (thử lại), nên ép họ nghĩ tới nó là hợp lý." },
          { q: "Chuyển tiền nhưng số dư không đủ.", a: "Unchecked", why: "Vi phạm nghiệp vụ. Trong dự án Spring nó là `InsufficientBalanceException extends RuntimeException`, và còn một lý do quan trọng ở mục @Transactional bên dưới." },
        ],
      },
      quiz: {
        question: "Theo quy ước, vì sao `IOException` là checked còn `IllegalArgumentException` là unchecked?",
        options: [
          "Vì IOException chậm hơn",
          "IO lỗi do môi trường bên ngoài, người gọi có thể phục hồi; tham số sai là lỗi lập trình, phải sửa code",
          "Vì IllegalArgumentException kế thừa Error",
          "Không có lý do, chỉ là ngẫu nhiên",
        ],
        answer: 1,
        explain: "Checked dành cho lỗi bên ngoài mà người gọi xử lý được. Lỗi lập trình thì không có gì để bắt, chỉ cần sửa code, nên là unchecked.",
      },
      parts: [
        {
          id: "checked-lambda",
          title: "Checked trong lambda: tùy interface đích",
          scene: "lambda",
          intro: [
            "**Lambda chỉ được ném checked exception khi method của interface đích khai báo lỗi tương thích, để giữ đúng hợp đồng của method đó.**",
            "### Ví dụ: đọc file trong `map()`",
            "```java\n// Không biên dịch: Function.apply() không khai báo throws.\npaths.stream().map(p -> Files.readString(p)).toList();",
            "### Cách sửa: bọc thành `UncheckedIOException`",
            "```java\npaths.stream().map(p -> {\n    try {\n        return Files.readString(p);\n    } catch (IOException e) {\n        throw new UncheckedIOException(e);\n    }\n}).toList();",
            "- Lambda trong `map()` là phần thân method `apply` của {{functional-interface|interface}} `Function`.",
            "- Chữ ký JDK là `R apply(T t);`, không có `throws`. Bạn không sửa được chữ ký này để thêm `throws IOException`.",
            "- `Files.readString(p)` có `throws IOException`, nên compiler báo lỗi nếu không bắt ngay trong lambda. Thêm `throws` ở method bên ngoài không đổi được hợp đồng của `apply()`.",
            "- `UncheckedIOException` là unchecked nên ném qua `apply()` được.",
            "- Lỗi gốc vẫn nằm trong `getCause()`. Chọn từng cách bên dưới để xem kết quả thật.",
            "### Cách khác: interface cho phép checked exception",
            "```java\njava.util.concurrent.Callable<String> task =\n    () -> java.nio.file.Files.readString(path);",
            "| Interface đích | Method | Ném `IOException` trực tiếp? |\n|---|---|---|\n| `Function` | `R apply(T t)` | Không, phải bắt và bọc |\n| `Callable` | `V call() throws Exception` | Có, vì `IOException` tương thích với `Exception` |",
          ],
          widgetTitle: "Đọc nhiều file bằng stream",
          compare: [
            way(
              "Gọi thẳng trong lambda",
              `List<String> readAll(List<Path> paths) {
    return paths.stream()
        .map(p -> Files.readString(p))  // throws IOException
        .toList();
}`,
              [
                ask("Biên dịch", bad("Đã chạy `javac`: `error: unreported exception IOException; must be caught or declared to be thrown`, chỉ đúng vào `Files.readString(p)`.")),
                ask("Thêm throws IOException vào readAll()", bad("Đã chạy: **vẫn lỗi y hệt**. Lỗi nằm trong thân lambda, tức trong `apply()`, chứ không nằm trong `readAll()`.")),
              ],
              "Không biên dịch được.",
            ),
            way(
              "Bọc thành UncheckedIOException",
              `List<String> readAll(List<Path> paths) {
    return paths.stream()
        .map(p -> {
            try { return Files.readString(p); }
            catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        })
        .toList();
}`,
              [
                ask("Một file có nội dung hello", ok("Đã chạy: `[hello]`.")),
                ask("Thêm một file không tồn tại", ok("Đã chạy: bắt được `UncheckedIOException`, và `getCause()` là `java.nio.file.NoSuchFileException: missing.txt`. Lỗi gốc không mất.")),
              ],
              "Biên dịch được, lỗi gốc nằm trong cause.",
            ),
          ],
          quiz: {
            question: "Vì sao `.map(p -> Files.readString(p))` không biên dịch được, kể cả khi method bên ngoài đã khai báo `throws IOException`?",
            options: [
              "Vì stream không hỗ trợ đọc file",
              "Vì lambda là thân của Function.apply, mà apply không khai báo throws",
              "Vì IOException là unchecked",
              "Vì phải dùng parallelStream",
            ],
            answer: 1,
            explain: "Exception checked phải được khai báo ở đúng method chứa lời gọi, ở đây là apply(). Chữ ký R apply(T t) không có throws, nên phải bắt và bọc lại ngay trong lambda.",
          },
        },
        {
          id: "checked-rollback",
          senior: true,
          title: "Checked làm @Transactional commit nhầm",
          scene: "rollback",
          intro: [
            "**`@Transactional` gom các thao tác database vào một {{transaction|transaction}} để chúng cùng được lưu hoặc cùng bị huỷ theo quy tắc xử lý lỗi.** Lưu gọi là {{commit|commit}}, huỷ gọi là {{rollback|rollback}}.",
            "### Ví dụ: thanh toán lỗi sau khi đã lưu đơn và trừ kho",
            "```java\nclass PaymentFailedException extends Exception {}\n\n@org.springframework.transaction.annotation.Transactional\npublic void checkout() throws PaymentFailedException {\n    saveOrder();\n    decreaseStock();\n    charge(); // Ném PaymentFailedException ra khỏi method\n}",
            "Lab `order-service` có `checkout()` chạy theo thứ tự này:",
            "| Bước | Việc làm | Trạng thái mong muốn nếu thanh toán lỗi |\n|---|---|---|\n| 1 | Lưu đơn hàng | Huỷ đơn vừa lưu |\n| 2 | Trừ kho bàn phím từ 10 xuống 8 | Kho trở lại 10 |\n| 3 | Gọi cổng thanh toán `charge()` | Báo thanh toán thất bại |",
            "### Vì sao checked có thể làm commit nhầm?",
            "| Exception thoát khỏi method | Mặc định của `@Transactional` |\n|---|---|\n| `RuntimeException` hoặc `Error` | Rollback |\n| Checked exception như `PaymentFailedException extends Exception` | Vẫn commit |",
            "- `charge()` ném checked exception nên đơn vẫn được lưu, kho còn 8 dù thanh toán thất bại.",
            "- Nếu lỗi thuộc loại unchecked, quy tắc mặc định sẽ rollback. Thử đổi loại exception bên dưới để so sánh.",
          ],
          predict: {
            question: "`charge()` ném `PaymentFailedException extends Exception` (checked) ra khỏi `checkout()`. Database còn lại gì?",
            options: [
              "0 đơn, kho vẫn 10, vì có exception là rollback",
              "1 đơn chưa thanh toán, kho bị trừ còn 8",
              "Transaction treo cho tới timeout",
              "Lỗi biên dịch vì checked trong @Transactional",
            ],
            answer: 1,
            explain: "Gặp checked exception, Spring vẫn commit. Bước 1 và 2 đã làm được lưu lại, dù thanh toán thất bại.",
          },
          board: {
            title: "Checked exception làm @Transactional commit nhầm",
            highlight: "commit nhầm",
            chips: ["Mặc định chỉ rollback RuntimeException và Error", "Checked: Spring vẫn commit"],
            cards: [
              {
                title: "checkout() thất bại ở bước 3",
                diagram: {
                  kind: "flow",
                  steps: ["checkout()", "Lưu đơn hàng", "Trừ kho 10 → 8", "charge() thất bại"],
                  ok: ["Ném unchecked", "ROLLBACK: 0 đơn, kho 10"],
                  bad: ["Ném checked", "COMMIT: 1 đơn, kho 8"],
                },
                notes: ["Test thật trong lab: ném checked thì đơn chưa thanh toán vẫn được lưu, kho bị trừ, khách còn nhận email xác nhận."],
                code: `@Transactional
          public void checkout(Cart cart) throws PaymentFailedException {
            // lưu đơn, trừ kho, rồi charge()
          }`,
                takeaway: "Cùng một lỗi thanh toán, loại exception quyết định commit hay rollback",
              },
              {
                title: "Quy tắc mặc định của Spring",
                diagram: {
                  kind: "hub",
                  inputs: [{ label: "RuntimeException" }, { label: "Error" }, { label: "Exception (checked)" }],
                  center: "@Transactional",
                  rulesTitle: "Mặc định",
                  rules: ["`RuntimeException` và `Error`: rollback", "Checked: **commit**", "`rollbackFor` đổi được quy tắc"],
                },
                notes: ["Hai cách sửa: `@Transactional(rollbackFor = PaymentFailedException.class)`, hoặc cho exception nghiệp vụ `extends RuntimeException` ngay từ đầu."],
                takeaway: "Muốn rollback thì khai báo rollbackFor hoặc dùng unchecked",
              },
            ],
            conclusion: "**Kết luận:** exception nghiệp vụ trong method `@Transactional` nên là unchecked, hoặc phải có `rollbackFor`. Và đừng `catch` rồi nuốt lỗi, vì Spring chỉ thấy exception thoát ra khỏi method.",
          },
          widget: "transaction-rollback",
          widgetTitle: "checkout(): commit hay rollback?",
          after: [
            "Kết quả lấy từ test thật trong lab (`CheckedExceptionRollbackTest`): ném checked thì 1 đơn chưa thanh toán vẫn được lưu, kho bị trừ 10 → 8, và khách còn nhận email xác nhận. Thêm `rollbackFor` thì 0 đơn, kho vẫn 10.",
            "Vì sao Spring mặc định như vậy? Spring giữ quy ước cũ của EJB: checked là một kết quả **đã được báo trước** mà người gọi sẽ tự xử lý, nên phần việc đã làm vẫn được lưu. Còn unchecked là sự cố bất ngờ, nên huỷ hết cho an toàn.",
            "Có hai cách sửa: thêm `@Transactional(rollbackFor = PaymentFailedException.class)` ở từng method, hoặc gọn hơn là cho exception nghiệp vụ `extends RuntimeException` ngay từ đầu. Dự án Spring thường chọn cách thứ hai (Phần 5).",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Exception nghiệp vụ là checked → `@Transactional` mặc định không rollback → đơn đã lưu, kho đã trừ dù thanh toán lỗi.",
            ],
          },
          trap: {
            title: "Bắt exception ngay trong method @Transactional",
            text: "Nếu `checkout()` tự `catch` lỗi rồi không ném lại, Spring không thấy exception nào thoát ra, nên vẫn commit, kể cả khi đó là `RuntimeException`. Muốn rollback thì phải để exception bay ra khỏi method.",
          },
          quiz: {
            question: "Method @Transactional ném IOException (checked) ra ngoài. Mặc định transaction sẽ…",
            options: ["Rollback", "Commit", "Treo cho tới timeout", "Tuỳ database"],
            answer: 1,
            explain: "Quy tắc mặc định chỉ rollback với RuntimeException và Error. Checked exception thì commit, trừ khi khai báo rollbackFor.",
          },
        },
      ],
    },
    {
      id: "finally-traps",
      title: "Phần 3: Những bẫy của finally",
      scene: "finally",
      intro: [
        "**`finally` là khối chạy sau `try`/`catch` để dọn tài nguyên, kể cả khi có `return` hay exception.** Nhưng code trong đó có thể thay thế kết quả hoặc làm mất exception đang đi ra.",
        "### Ví dụ: `return` trong `finally` che kết quả của `try`",
        "```java\nstatic int wrong() {\n    try {\n        return 1;\n    } finally {\n        return 2; // Ghi đè kết quả của try\n    }\n}",
        "### Cách sửa: không trả về từ `finally`",
        "```java\nstatic int keepResult(Runnable cleanup) {\n    try {\n        return 1;\n    } finally {\n        cleanup.run();\n    }\n}",
        "### Bẫy hay gặp",
        "- **`return` ghi đè `return`:** giá trị trả về trong `finally` thay thế giá trị trả về của `try`.",
        "- **`return` nuốt exception:** nếu `try` đang ném exception mà `finally` trả về, bên gọi chỉ nhận giá trị bình thường, exception biến mất.",
        "- **Sửa biến không đổi giá trị đã chốt:** với `int x`, nếu `try` đã `return x` thì gán `x = 99` trong `finally` không đổi kết quả đó.",
        "- **Không phải lúc nào cũng chạy được:** `System.exit()`, JVM sập hoặc thread bị kill có thể khiến `finally` không chạy.",
        "Chọn từng đoạn code trong widget để xem JVM trả về gì. Đây là chỗ dễ làm mất exception sau khi đã chọn loại lỗi để ném (Phần 2).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> finally chạy sau try/catch, kể cả khi có return hoặc exception, trừ khi chương trình hay thread dừng theo cách không cho khối này chạy. Return trong finally có thể ghi đè kết quả hoặc nuốt exception của try. Ngược lại, sửa biến int sau khi giá trị return đã chốt không đổi giá trị trả về. Tôi không return hay throw trong finally và ưu tiên try-with-resources để đóng tài nguyên.",
      ],
      widget: "finally",
      widgetTitle: "finally trả về gì?",
      after: [
        "Quy tắc: không bao giờ `return` hay `throw` trong `finally`. `finally` chỉ để dọn tài nguyên, mà từ Java 7 việc đó đã có try-with-resources.",
        "Một quy tắc nhỏ về nhiều `catch`: exception cụ thể đặt trước, exception cha đặt sau. Nếu `catch (IOException)` đứng trước `catch (FileNotFoundException)` thì nhánh sau không bao giờ chạy tới được (mọi `FileNotFoundException` đã bị nhánh trên bắt), nên javac từ chối: `exception FileNotFoundException has already been caught`.",
      ],
      quiz: {
        question: "try ném IllegalStateException, finally có return 0. Bên gọi nhận được gì?",
        options: ["IllegalStateException", "0, và exception biến mất", "Cả hai", "Lỗi biên dịch"],
        answer: 1,
        explain: "return trong finally thay thế mọi kết quả của try, kể cả exception đang bay ra. Đã chạy thật: swallowed() = 0, không có exception nào.",
      },
      parts: [
        {
          id: "final-finally-finalize",
          title: "final, finally, finalize: ba thứ chỉ giống tên",
          intro: [
            "**`final`, `finally` và `finalize()` là ba cơ chế khác nhau: giới hạn thay đổi, dọn tài nguyên và cơ chế thu hồi object cũ.** Chúng chỉ giống tên, không thay thế cho nhau.",
            "### Ví dụ: `final` và `finally` trong cùng method",
            "```java\nstatic int read(Runnable cleanup) {\n    final int value = 1;\n    try {\n        return value;\n    } finally {\n        cleanup.run();\n    }\n}",
            "### Phân biệt khi phỏng vấn junior",
            "| Tên | Là gì? | Quy tắc |\n|---|---|---|\n| `final` | Từ khoá giới hạn thay đổi | Biến chỉ gán một lần; method không override được; class không kế thừa được, ví dụ `String` |\n| `finally` | Khối sau `try`/`catch` để dọn tài nguyên | Chạy dù có exception hay không, với các ngoại lệ dừng chương trình đã nêu ở trên |\n| `finalize()` | Method của `Object` mà GC (bộ thu gom rác) từng gọi trước khi thu hồi object | Không có hạn chạy, có thể không bao giờ chạy và làm GC chậm đi |",
            "- **Deprecated** (không còn được khuyến nghị dùng): `finalize()` bị đánh dấu từ Java 9, rồi đánh dấu sẽ xoá từ Java 18.",
            "- Trên JDK 21, lần chạy `javac -Xlint:removal` với class override `finalize()` đã ghi nhận cảnh báo: `warning: [removal] finalize() in Object has been deprecated and marked for removal`.",
            "- Dọn tài nguyên thì dùng try-with-resources, không chờ `finalize()` (Phần 4).",
          ],
          trap: {
            title: "Dùng finalize() để đóng file hay connection",
            text: "Không có gì đảm bảo `finalize()` được gọi, hay được gọi lúc nào: chương trình có thể hết file handle trước khi GC chạy. Đóng tài nguyên bằng try-with-resources.",
          },
        },
      ],
    },
    {
      id: "try-with-resources",
      title: "Phần 4: try-with-resources",
      scene: "twr",
      intro: [
        "**Try-with-resources là cú pháp tự đóng tài nguyên sau khi dùng, kể cả khi có exception, để việc dọn tài nguyên an toàn hơn `finally` tự viết.** Cú pháp này có từ Java 7.",
        "### Ví dụ: đọc file và tự đóng reader",
        "```java\nstatic String firstLine(java.nio.file.Path path) throws java.io.IOException {\n    try (var reader = java.nio.file.Files.newBufferedReader(path)) {\n        return reader.readLine();\n    }\n}",
        "- Tài nguyên khai báo trong `try (...)` phải implement `AutoCloseable`, interface có method `close()` để đóng tài nguyên.",
        "- Khi rời khối `try`, Java tự gọi `close()`, dù thân `try` chạy xong bình thường hay ném exception.",
        "### Nhiều tài nguyên: đóng theo thứ tự ngược",
        "```java\ntry (var connection = dataSource.getConnection();\n     var statement = connection.createStatement()) {\n    statement.execute(\"SELECT 1\");\n}",
        "| Thứ tự mở | Thứ tự đóng | Vì sao? |\n|---|---|---|\n| `Connection`, rồi `Statement` | `Statement`, rồi `Connection` | Resource mở sau có thể dùng resource mở trước, nên phải đóng trước |",
        "### Khi cả thân `try` và `close()` cùng lỗi",
        "- Lỗi của thân `try` vẫn là lỗi chính được ném ra.",
        "- Lỗi lúc đóng là **suppressed exception** (lỗi được giữ kèm), lấy bằng `getSuppressed()` trên lỗi chính.",
        "Bật tắt từng loại lỗi trong widget và so với cách tự `close()` trong `finally`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Try-with-resources tự gọi close cho tài nguyên AutoCloseable khai báo trong try, dù có exception hay không. Nếu mở nhiều tài nguyên, chúng được đóng theo thứ tự ngược vì tài nguyên sau có thể phụ thuộc tài nguyên trước. Khi thân try và close cùng lỗi, lỗi thân try là lỗi chính, lỗi đóng nằm trong getSuppressed(). Tôi dùng cách này thay cho tự đóng bằng finally khi tài nguyên hỗ trợ AutoCloseable.",
      ],
      board: {
        title: "try-with-resources đóng ngược thứ tự và không làm mất lỗi gốc",
        highlight: "không làm mất lỗi gốc",
        chips: ["Mở A rồi B, đóng B rồi A", "Lỗi của thân try là lỗi chính"],
        cards: [
          {
            title: "Thứ tự mở và đóng",
            diagram: {
              kind: "flow",
              steps: ["Mở A", "Mở B", "Chạy thân try", "close() B rồi close() A"],
              ok: ["Thân try ổn", "Return bình thường"],
              bad: ["Thân try lỗi", "Lỗi chính + suppressed"],
            },
            notes: ["Nhiều resource đóng theo thứ tự ngược với lúc mở.", "Lỗi lúc `close()` được gắn vào `getSuppressed()` của lỗi chính."],
            code: `try (A a = new A(); B b = new B()) {
        // thân try
      }   // close() b, rồi close() a`,
            takeaway: "Dù có exception hay không, mọi resource đều được close()",
          },
          {
            title: "Tự close trong finally",
            diagram: {
              kind: "flow",
              steps: ["finally: b.close(), a.close()", "b.close() ném lỗi", "Dòng a.close() bị bỏ qua"],
              ok: ["try-with-resources", "Mọi close() đều chạy"],
              bad: ["Tự close trong finally", "A bị rò, mất lỗi gốc"],
            },
            notes: ["Lỗi lúc close đè mất lỗi gốc, và khi `b.close()` lỗi thì `a.close()` không bao giờ chạy."],
            takeaway: "Dọn tài nguyên thì dùng try-with-resources, đừng tự viết finally",
          },
        ],
        conclusion: "**Kết luận:** resource nào implement `AutoCloseable` thì khai báo trong `try (...)`: đóng đủ, đóng đúng thứ tự, giữ được lỗi gốc.",
      },
      widget: "resources",
      widgetTitle: "try-with-resources vs tự close trong finally",
      after: [
        "Mọi tổ hợp trong mô phỏng là output thật trên JDK 21. Tự close trong finally có hai lỗi: lỗi lúc close đè mất lỗi gốc, và khi `b.close()` lỗi thì `a.close()` không bao giờ chạy, tức resource A bị rò.",
      ],
      quiz: {
        question: "try-with-resources mở A rồi B; thân try và cả hai close() đều lỗi. Exception chính là gì?",
        options: ["close failed A", "close failed B", "body failed, kèm 2 suppressed", "Chỉ exception cuối cùng"],
        answer: 2,
        explain: "Lỗi của thân try là exception chính; close failed B rồi close failed A nằm trong getSuppressed(), đúng thứ tự đóng.",
      },
    },
    {
      id: "spring-design",
      title: "Phần 5: Thiết kế exception trong dự án Spring",
      scene: "custom",
      intro: [
        "**Thiết kế exception trong Spring là để service báo đúng lỗi, còn một nơi chung chuyển lỗi thành HTTP response nhất quán cho client.**",
        "### Ví dụ: exception nghiệp vụ có mã lỗi",
        "```java\nclass BusinessException extends RuntimeException {\n    private final String errorCode;\n\n    BusinessException(String errorCode, String message) {\n        super(message);\n        this.errorCode = errorCode;\n    }\n\n    public String getErrorCode() {\n        return errorCode;\n    }\n}\n\nclass ResourceNotFoundException extends BusinessException {\n    ResourceNotFoundException(String message) {\n        super(\"RESOURCE_NOT_FOUND\", message);\n    }\n}",
        "- `BusinessException extends RuntimeException` là lớp gốc, mang `errorCode` (mã lỗi) để phân biệt lỗi nghiệp vụ.",
        "- Tạo lớp con cụ thể như `ResourceNotFoundException`, `InsufficientBalanceException` để diễn đạt đúng tình huống.",
        "### Mỗi tầng một trách nhiệm",
        "| Nơi | Trách nhiệm |\n|---|---|\n| Service | Chỉ ném exception, không tự bắt bừa |\n| `@RestControllerAdvice` | Class bắt exception cho mọi controller, map từng loại sang HTTP status và trả format lỗi thống nhất |",
        "- Log đúng một lần ở nơi xử lý chung, kèm `traceId` (mã gắn vào mọi dòng log của một request) để tra đúng request bị lỗi.",
        "Chọn exception mà service ném trong widget để xem client nhận gì.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Trong Spring, tôi dùng BusinessException extends RuntimeException mang errorCode làm lớp gốc cho lỗi nghiệp vụ. Các lỗi cụ thể như ResourceNotFoundException hay InsufficientBalanceException là lớp con, service chỉ ném lỗi. RestControllerAdvice xử lý tập trung, map từng loại sang HTTP status và trả format lỗi thống nhất. Tôi log đúng một lần kèm traceId để tra được request gặp lỗi.",
      ],
      widget: "exception-advice",
      widgetTitle: "Service ném gì, client nhận gì?",
      after: [
        "Khi bọc exception kỹ thuật, luôn truyền cause: `new PaymentFailedException(\"...\", e)`. Đã chạy thật: log còn dòng `Caused by: java.io.IOException: timeout`; không truyền thì `getCause()` là null.",
        "Anti-pattern hay gặp:",
        "- **Nuốt exception**: `catch (Exception e) {}` làm lỗi biến mất, không ai biết có chuyện gì.",
        "- **Catch `Exception` ở tầng giữa**: bắt luôn cả lỗi mà tầng ngoài đáng ra phải xử lý hay map sang status, và giấu mất loại lỗi thật.",
        "- **Log rồi ném lại ở mọi tầng**: một lỗi bị in nhiều lần, log rối và khó đếm số lỗi thật.",
        "- **`e.printStackTrace()`**: in ra stderr, không qua logger nên không có level, traceId hay định dạng chung.",
        "- **Dùng exception để điều khiển luồng**: tạo exception tốn kém vì phải thu thập stack trace.",
      ],
      quiz: {
        question: "Vì sao không nên log rồi ném lại exception ở mọi tầng?",
        options: [
          "Vì Spring cấm",
          "Một lỗi bị in nhiều lần trong log, rất rối; nên log một lần ở tầng ngoài cùng",
          "Vì làm mất stack trace",
          "Vì exception sẽ thành checked",
        ],
        answer: 1,
        explain: "Hoặc xử lý, hoặc ném tiếp. Log tập trung một lần ở @RestControllerAdvice, kèm traceId để tra cứu.",
      },
      parts: [
        {
          id: "logging-stacktrace",
          title: "Log exception đúng cách và đọc stack trace",
          intro: [
            "**Log exception đúng cách là giữ cả stack trace (dấu vết chuỗi lời gọi) và cause (exception nguyên nhân được bọc) để tìm được nơi gây lỗi.** Bọc lỗi phải truyền cause, nhưng log cũng phải nhận chính exception thì chuỗi `Caused by` mới hiện ra.",
            "### Ví dụ: chỉ log thông báo làm mất dấu vết",
            "```java\ncatch (RuntimeException ex) {\n    log.error(\"Settle failed orderId={}: {}\", id, ex.getMessage());\n}",
            "### Cách sửa: exception là đối số cuối",
            "```java\ncatch (RuntimeException ex) {\n    log.error(\"Settle failed orderId={}\", id, ex);\n}",
            "- Khi điều tra sự cố lúc 3 giờ sáng, chỉ thấy `ERROR Settle failed orderId=42: settle failed` thì không biết lỗi từ ngân hàng, database hay code mình.",
            "- `ex.getMessage()` chỉ lấy thông báo của exception ngoài cùng, bỏ toàn bộ stack trace và chuỗi `Caused by`.",
            "| Cách log | Thông tin giữ lại |\n|---|---|\n| `ex.getMessage()` | Chỉ thông báo ngoài cùng |\n| Truyền `ex` cuối cùng, không có `{}` dành cho nó | Đầy đủ stack trace và chuỗi `Caused by` |",
            "- **SLF4J** là thư viện log Spring Boot dùng, mặc định chạy trên Logback.",
            "- SLF4J nhận đối số cuối là `Throwable` thì in exception kèm stack trace. Không cần thêm `{}` cho exception này.",
          ],
          predict: {
            question: "`log.error(\"Settle failed orderId={}\", id, ex)`: chỉ có một `{}` nhưng truyền hai đối số. Chuyện gì xảy ra với `ex`?",
            options: [
              "Bị bỏ qua vì thiếu `{}`",
              "In toàn bộ stack trace và chuỗi `Caused by` ở dưới dòng log",
              "Chỉ in `ex.toString()` vào cuối dòng",
              "Lỗi biên dịch",
            ],
            answer: 1,
            explain: "Đối số cuối là `Throwable` và không có `{}` nào dành cho nó, nên SLF4J coi nó là exception của dòng log và in đủ stack trace.",
          },
          widgetTitle: "Cùng một lỗi, hai cách log",
          compare: [
            way(
              "Log ex.getMessage()",
              `catch (RuntimeException ex) {
  log.error("Settle failed orderId={}: {}", id, ex.getMessage());
}`,
              [
                ask("Lỗi gốc là IOException từ ngân hàng, bọc hai lớp", bad("Đã chạy: chỉ in `ERROR Settle - Settle failed orderId=42: settle failed`. Không stack trace, không `Caused by`, không biết lỗi gốc là `read timeout`.")),
              ],
              "Mất hết thông tin để điều tra.",
            ),
            way(
              "Exception là đối số cuối",
              `catch (RuntimeException ex) {
  log.error("Settle failed orderId={}", id, ex);
}`,
              [
                ask("Cùng lỗi đó", ok("Đã chạy: in dòng log, rồi `java.lang.RuntimeException: settle failed`, rồi `Caused by: java.lang.IllegalStateException: charge failed id=42`, rồi `Caused by: java.io.IOException: read timeout` kèm dòng `at com.shop.Settle.callBank(Settle.java:9)`.")),
              ],
              "Đủ chuỗi nguyên nhân, đi thẳng tới dòng code gây lỗi.",
            ),
          ],
          after: [
            "**Đọc stack trace** từ kết quả trên:",
            "- **Khối đầu tiên** là exception ngoài cùng (`settle failed`), lớp bọc sau cùng.",
            "- **`Caused by` sâu nhất** (cuối cùng) là **nguyên nhân gốc**: `IOException: read timeout`. Bắt đầu điều tra từ đây.",
            "- Trong khối đó, đọc từ trên xuống tới **dòng đầu tiên thuộc package của bạn** (`com.shop...`): đó là dòng code của bạn liên quan tới lỗi.",
            "- **`... 2 common frames omitted`** (Logback) hay **`... 2 more`** (`printStackTrace` của JDK, đã chạy) **không phải bị cắt mất**: đó là các frame trùng với khối ngay phía trên, Java không in lặp lại.",
            "**Chọn level log**, mỗi level một mục đích:",
            "- **ERROR**: lỗi không lường trước, cần người xử lý (5xx), luôn kèm stack trace.",
            "- **WARN**: bất thường nhưng hệ thống tự xử lý được (retry thành công, 4xx do client gửi sai), thường không cần stack trace.",
            "- **INFO**: sự kiện nghiệp vụ quan trọng (đơn đã thanh toán, ứng dụng đã khởi động).",
            "- **DEBUG**: chi tiết để dò lỗi, mặc định tắt ở production. Đã chạy: `log.debug(...)` khi level là INFO không in gì. Viết `{}` thay vì cộng chuỗi để khi DEBUG tắt thì chuỗi không bị ghép; nhưng đối số vẫn được tính, nên đừng truyền lời gọi nặng như `toJson(order)`.",
          ],
          takeaway: {
            lines: [
              "Exception là đối số cuối, không `{}`: `log.error(\"... id={}\", id, ex)`. Đừng log `ex.getMessage()`.",
              "Nguyên nhân gốc là `Caused by` sâu nhất; `... N more` là frame trùng, không phải bị cắt.",
            ],
          },
          trap: {
            title: "Log `ex.getMessage()` hoặc `\"\" + ex`",
            text: "Cả hai chỉ còn một dòng chữ, mất stack trace và chuỗi `Caused by`. Truyền chính `ex` làm đối số cuối của `log.error`.",
          },
          quiz: {
            question: "Stack trace có ba khối: `RuntimeException: settle failed`, `Caused by: IllegalStateException: charge failed`, `Caused by: IOException: read timeout`. Nguyên nhân gốc là gì?",
            options: [
              "RuntimeException: settle failed, vì nó in đầu tiên",
              "IllegalStateException: charge failed",
              "IOException: read timeout, vì là `Caused by` sâu nhất",
              "Không biết được nếu không có `... N more`",
            ],
            answer: 2,
            explain: "Mỗi lớp bọc thêm một khối phía trên. Khối cuối cùng là exception đầu tiên được ném ra, tức nguyên nhân gốc.",
          },
        },
        {
          id: "exception-cost",
          senior: true,
          title: "Tạo exception tốn ở đâu, và OmitStackTraceInFastThrow",
          intro: [
            "**Tạo exception tốn chi phí thu thập stack trace, nên không dùng exception thay cho điều khiển luồng bình thường.** Chi phí được nói tới ở đây nằm ở lúc tạo, không phải lúc `throw`.",
            "### Ví dụ: tạo exception mặc định",
            "```java\nclass BizEx extends RuntimeException {\n    BizEx(String message) {\n        super(message);\n    }\n}",
            "- Constructor của `Throwable` gọi `fillInStackTrace()`, đi ngược **call stack** (chuỗi lời gọi method) và ghi lại từng **frame** (một lời gọi trong chuỗi đó).",
            "- Stack càng sâu càng tốn, nhất là khi Spring, filter và proxy chồng nhau.",
            "### Cách giảm chi phí: không thu thập stack trace",
            "```java\nclass BizEx extends RuntimeException {\n    BizEx(String message) {\n        super(message, null, false, false);\n    }\n}",
            "| Cách tạo | Thu thập stack trace? | Khi cân nhắc |\n|---|---|---|\n| `super(message)` | Có | Giữ dấu vết để điều tra lỗi |\n| `super(message, null, false, false)` | Không, tham số cuối là `writableStackTrace = false` | Exception nghiệp vụ ném rất thường xuyên mà không ai cần đọc stack trace |",
            "### Vì sao NPE lặp lại có thể mất stack trace?",
            "- **NPE** là `NullPointerException`. JVM có cờ `-XX:+OmitStackTraceInFastThrow`, bật mặc định.",
            "- **JIT** (biên dịch lúc chạy) là cơ chế JVM dịch method chạy nhiều thành mã máy, được giải thích trong bài JVM.",
            "- Khi exception ngầm bị ném rất nhiều lần tại cùng một chỗ và code đã được JIT biên dịch, JVM có thể thay bằng exception dựng sẵn không có stack trace.",
            "- Các lỗi thuộc trường hợp này gồm `NullPointerException`, `ArrayIndexOutOfBoundsException`, `ArithmeticException`, `ClassCastException`.",
          ],
          widgetTitle: "Đo chi phí tạo exception và xem NPE mất stack trace",
          compare: [
            way(
              "Exception mặc định",
              `class BizEx extends RuntimeException {
          BizEx(String m) { super(m); }
        }
        // tạo 200.000 object ở độ sâu 100 frame, không ném`,
              [
                ask("Tạo 200.000 object `BizEx` ở độ sâu 100 frame, không ném", bad("Đã chạy: mỗi object phải thu thập cả stack, mất khoảng 650 đến 840 ms (3 lần đo, tuỳ máy).")),
                ask("NPE ở một chỗ code nóng, lặp lại hàng nghìn lần", bad("Đã chạy: ban đầu NPE có stack trace; tới lần thứ 6222 của lần chạy đó thì `getStackTrace().length == 0`. Log chỉ còn `java.lang.NullPointerException` trơ trọi. Chạy lại với `-XX:-OmitStackTraceInFastThrow` thì không bao giờ rỗng.")),
              ],
              "Tạo đắt, và NPE lặp lại có thể mất dấu vết lúc chạy lâu.",
            ),
            way(
              "Tắt stack trace cho exception tần suất cao",
              `class BizEx extends RuntimeException {
          BizEx(String m) { super(m, null, false, false); }
        }`,
              [
                ask("Cùng phép đo: 200.000 object, độ sâu 100 frame", ok("Đã chạy: khoảng 115 ms, nhanh gấp khoảng 6 lần (3 lần đo, tuỳ máy).")),
                ask("`getStackTrace().length`", ok("Đã chạy: bằng 0. Đổi lại log không còn dòng `at ...`, nên chỉ dùng cho exception nghiệp vụ mà `message` và `errorCode` đã đủ để biết chuyện gì xảy ra.")),
              ],
              "Rẻ hơn nhiều, nhưng chấp nhận mất stack trace.",
            ),
          ],
          after: [
            "Cách xử lý khi gặp NPE không stack trace trên production: tìm các lần xuất hiện **sớm hơn** của cùng lỗi trong log (lúc đó stack trace còn đủ), hoặc khởi động với `-XX:-OmitStackTraceInFastThrow` khi cần điều tra.",
            "Không phải lúc nào cũng cần tối ưu. Exception hiếm thì chi phí này không đáng kể; chỉ để ý khi exception nằm trong vòng lặp nóng hoặc ném hàng nghìn lần mỗi giây.",
          ],
          takeaway: {
            lines: [
              "Exception đắt ở `fillInStackTrace()` lúc tạo, không phải lúc ném.",
              "NPE lặp lại ở code nóng có thể mất stack trace vì `-XX:+OmitStackTraceInFastThrow` (mặc định bật).",
            ],
          },
          quiz: {
            question: "Log production có `java.lang.NullPointerException` không kèm dòng `at ...` nào, dù trước đó cùng lỗi từng có stack trace. Nguyên nhân nhiều khả năng nhất?",
            options: [
              "Logback cắt bớt stack trace",
              "JVM đã thay bằng exception dựng sẵn không có stack trace vì lỗi này bị ném lặp lại ở code nóng",
              "NPE luôn không có stack trace",
              "Exception bị nuốt trước khi log",
            ],
            answer: 1,
            explain: "`-XX:+OmitStackTraceInFastThrow` bật mặc định. Xem log sớm hơn, hoặc chạy lại với `-XX:-OmitStackTraceInFastThrow`.",
          },
        },
      ],
    },
  ],
  modelAnswer:
    "Exception chia thành Error, là lỗi nghiêm trọng của JVM mà em không catch, và Exception. Checked là Exception trừ nhánh RuntimeException, compiler bắt buộc catch hoặc throws, dành cho lỗi bên ngoài phục hồi được như IO. Trong dự án Spring em dùng unchecked cho nghiệp vụ, vì checked làm code rườm rà, không dùng được trong lambda, và @Transactional mặc định chỉ rollback với unchecked: ném checked thì transaction vẫn commit. Em có BusinessException gốc mang mã lỗi, service chỉ ném, còn @RestControllerAdvice map sang HTTP status và log một lần kèm traceId. Khi bọc lỗi kỹ thuật em luôn truyền cause. Em không return trong finally vì nó nuốt exception, và dùng try-with-resources để lỗi lúc close thành suppressed thay vì đè mất lỗi gốc.",
};
