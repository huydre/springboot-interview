import timeline from "../timelines/java-runtime.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Every Java snippet and output below was run on JDK 21 (RuntimeDemo.java, Warm.java, Mask.java, plus Hello.java and the ClassNotFound/NoClassDefFound demo). Timings are from the author's machine and only show the shape: yours will differ.
export const javaRuntime: Lesson = {
  slug: "java-runtime",
  crumb: "ClassLoader, JIT, AQS",
  videoDir: "/videos/java-runtime",
  videoVersion: "4b953699",
  scenes: timeline as Scene[],
  title: "ClassLoader, JIT, AQS và StampedLock",
  subtitle:
    "Những thứ chạy bên dưới code Java: class được nạp thế nào, vì sao chương trình nhanh dần lên, lock được xây trên cái gì, và khi nào dùng StampedLock.",
  openingQuiz: {
    question: "Hai ClassLoader khác nhau cùng nạp class `Plugin` từ cùng một file. Hai `Class` đó là một hay hai?",
    options: ["Một, vì cùng tên", "Hai class khác nhau, ép kiểu giữa chúng ném `ClassCastException`", "Hai, nhưng ép kiểu được", "Tuỳ JVM"],
    answer: 1,
    explain: "Danh tính của một class là (tên, ClassLoader nạp nó). Đã chạy: cùng tên nhưng `c1 == c2` là `false`, và `cast` ném `ClassCastException`.",
  },
  roadmap: [
    "Chặng 1: ClassLoader. Phân cấp, ủy quyền cho cha, và vì sao cùng tên chưa chắc cùng class.",
    "Chặng 2: JIT. Vì sao chương trình chậm lúc đầu rồi nhanh lên.",
    "Chặng 3: AQS và StampedLock. Lock được xây trên gì, và đọc lạc quan.",
  ],
  sections: [
    {
      id: "classloader",
      scene: "classloader",
      title: "ClassLoader: phân cấp và ủy quyền",
      intro: [
        "**ClassLoader là bộ nạp class vào JVM để chương trình dùng được các class khi chạy.**",
        "### Ví dụ: xem loader nạp một class",
        "```java\npublic class LoaderDemo {\n    public static void main(String[] args) {\n        ClassLoader loader = LoaderDemo.class.getClassLoader();\n        ClassLoader parent = loader.getParent();\n    }\n}",
        "### Ba tầng ClassLoader",
        "Các ClassLoader xếp thành cây, mỗi tầng phụ trách một nhóm class:",
        "| Loader | Nạp gì? |\n|---|---|\n| Bootstrap | Class lõi JDK như `String` |\n| Platform | Các module như `java.sql` |\n| App | Class trên **classpath** (đường dẫn tìm class) của ứng dụng |",
        "### Quy tắc nạp class",
        "- **Parent-first delegation** (ủy quyền cho cha trước): khi cần một class, loader hỏi loader cha trước.",
        "- Danh tính của một class là **(tên, loader nạp nó)**.",
        "### Bẫy hay gặp",
        "- **Cùng tên chưa chắc cùng class.** Hai loader khác nhau nạp cùng tên thì tạo ra hai class khác nhau.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> ClassLoader nạp class vào JVM khi chương trình cần dùng. Các tầng chính là Bootstrap cho class lõi JDK, Platform cho các module như java.sql và App cho classpath của ứng dụng. Loader thường ủy quyền cho cha trước khi tự tìm class. Danh tính class gồm cả tên lẫn loader nạp nó, nên cùng tên nhưng khác loader vẫn là hai class khác nhau.",
      ],
      widgetTitle: "Hai plugin, một thư viện",
      compare: [
        way(
          "Mọi plugin chung classpath",
          `// classpath chung: mỗi class chỉ nạp một lần, một phiên bản duy nhất
java -cp app.jar:plugin-a.jar:plugin-b.jar Main`,
          [
            ask("Hai plugin cần hai phiên bản khác nhau của một thư viện", bad("Chỉ một phiên bản được nạp, plugin còn lại có thể lỗi `NoSuchMethodError`.")),
            ask("Gỡ một plugin khi đang chạy", bad("Class đã nạp vào loader chung thì không gỡ ra được.")),
          ],
          "Đơn giản, nhưng mọi thứ dùng chung một không gian tên.",
        ),
        way(
          "Mỗi plugin một ClassLoader",
          `URLClassLoader l1 = new URLClassLoader(urls, platformLoader);
URLClassLoader l2 = new URLClassLoader(urls, platformLoader);
Class<?> c1 = l1.loadClass("Plugin"), c2 = l2.loadClass("Plugin");`,
          [
            ask("Hai plugin cần hai phiên bản khác nhau", ok("Mỗi loader có không gian tên riêng nên mỗi plugin mang phiên bản của nó.")),
            ask("Truyền object giữa hai plugin", bad("Đã chạy: cùng tên `Plugin` nhưng `c1 == c2` là `false`, ép kiểu giữa hai loader ném `ClassCastException`.")),
          ],
          "Cách ly tốt, đổi lại không dùng chung class giữa các loader được.",
        ),
      ],
      after: [
        "Nạp một class gồm ba bước:",
        "- **Loading**: đọc byte của file `.class`.",
        "- **Linking**: kiểm tra bytecode, cấp chỗ cho field static.",
        "- **Initialization**: chạy khối `static` và gán giá trị cho field static.",
        "Đã chạy: `String` do bootstrap nạp (loader là `null`), `java.sql.Connection` do `platform` nạp, còn loader của bạn là `app`, cha là `platform`, cha nữa là `null` (bootstrap). Nhờ parent-first, một loader tự viết có nạp `java.lang.String` vẫn nhận đúng `String` của JVM.",
        "Application server và Spring DevTools (hot reload) dùng nhiều loader nên hay gặp `ClassCastException` kỳ lạ kiểu \"Plugin cannot be cast to Plugin\".",
        "Parent-first không phải lúc nào cũng được giữ. Tomcat cho mỗi webapp một loader **tự tìm trong `WEB-INF/lib` trước** rồi mới hỏi cha, để các app không đụng phiên bản thư viện của nhau. JDBC và các cơ chế plugin khác (SPI) thì dùng **context ClassLoader** của thread (`Thread.getContextClassLoader()`), vì code lõi do bootstrap nạp không nhìn thấy class driver nằm trong classpath của bạn.",
      ],
      trap: {
        title: "Cùng tên class nhưng khác loader",
        text: "Thông báo `X cannot be cast to X` nghĩa là hai class X nạp bởi hai loader khác nhau. Thường là hai bản jar trùng trong hai nơi, hoặc hot reload nạp lại class.",
      },
      quiz: {
        question: "Một loader tự viết (cha là bootstrap) được yêu cầu nạp `java.lang.String`. Nó nhận được class nào?",
        options: ["Một bản `String` riêng của loader đó", "`String` của JVM (bootstrap)", "`NoClassDefFoundError`", "Tuỳ máy"],
        answer: 1,
        explain: "Do ủy quyền cho cha trước, kết quả đúng là `String` của bootstrap (đã chạy: `== String.class` là `true`).",
      },
      parts: [
        {
          id: "jvm-jre-jdk",
          title: "JVM, JRE, JDK, và vì sao Java chạy được trên mọi hệ điều hành",
          intro: [
            "**JVM chạy bytecode, JRE cung cấp môi trường chạy, còn JDK thêm công cụ phát triển để bạn viết và kiểm tra chương trình Java.**",
            "### Ví dụ: từ file nguồn đến chương trình chạy",
            "```java\npublic class Hello {\n    public static void main(String[] args) {\n        System.out.println(\"Hello\");\n    }\n}",
            "```text\njavac Hello.java\njava Hello",
            "- `javac` biên dịch mã nguồn thành file `.class` chứa **bytecode** (tập lệnh của máy ảo), không phải mã máy của CPU.",
            "- ClassLoader nạp file `.class`, rồi JVM chạy bytecode đó.",
            "### JVM, JRE và JDK khác nhau thế nào?",
            "Ba lớp lồng vào nhau như búp bê Nga: JDK chứa JRE, JRE chứa JVM. Đây là câu hỏi khởi động hay gặp trong phỏng vấn.",
            "| Thành phần | Gồm những gì? | Dùng để làm gì? |\n|---|---|---|\n| **JVM** (Java Virtual Machine, máy ảo Java) | ClassLoader, bộ thông dịch, **JIT** (bộ biên dịch lúc chạy), **GC** (bộ thu gom rác) | Chạy bytecode |\n| **JRE** (Java Runtime Environment, môi trường chạy Java) | JVM và thư viện chuẩn như `java.lang`, `java.util` | Đủ để chạy chương trình |\n| **JDK** (Java Development Kit, bộ công cụ phát triển Java) | JRE và `javac`, `jar`, `jcmd`, `jstack`, `jlink` | Viết, biên dịch và kiểm tra chương trình |",
            "### Vì sao cùng file `.class` chạy trên nhiều nền tảng?",
            "- Bytecode giống nhau trên mọi máy. Cùng một file `.class` có thể chạy trên Windows, Linux hoặc macOS.",
            "- Mỗi hệ điều hành và loại CPU có bản JVM riêng để hiểu bytecode và đổi sang mã máy phù hợp.",
            "- **Write once, run anywhere** (viết một lần, chạy ở mọi nơi): bytecode độc lập nền tảng, còn JVM phụ thuộc nền tảng.",
            "### Runtime gọn từ Java 11",
            "- Từ Java 11, Oracle không phát hành JRE riêng nữa.",
            "- Muốn **runtime** (môi trường chạy) gọn cho container, dùng `jlink` để lấy đúng các module cần.",
            "- Cách khác là dùng image JRE do bên khác đóng gói, như `eclipse-temurin:21-jre`.",
            "### Chạy trực tiếp file nguồn từ Java 11",
            "```text\njava Hello.java",
            "Lệnh `java` tự biên dịch trong bộ nhớ rồi chạy, không cần gọi `javac` trước. Ví dụ `Hello.java` đã được chạy theo cách này và in ra kết quả.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> JVM chạy bytecode và có bản riêng cho từng hệ điều hành, CPU. JRE gồm JVM cùng thư viện chuẩn, đủ để chạy chương trình. JDK thêm công cụ phát triển như javac và jcmd. Java độc lập nền tảng ở bytecode: cùng file .class chạy trên nhiều hệ điều hành nhờ JVM tương ứng.",
          ],
          takeaway: {
            lines: [
              "JDK = JRE + công cụ phát triển; JRE = JVM + thư viện chuẩn. Bytecode giống nhau mọi nơi, mỗi hệ điều hành có JVM riêng.",
            ],
          },
          quiz: {
            question: "Vì sao cùng một file `.class` chạy được trên cả Windows lẫn Linux?",
            options: [
              "Vì `javac` dịch ra mã máy chạy được trên mọi CPU",
              "Vì file `.class` chứa bytecode giống nhau mọi nơi, và mỗi hệ điều hành có một JVM riêng đổi bytecode sang mã máy",
              "Vì JDK có sẵn trong Windows và Linux",
              "Vì Java chỉ chạy được trong trình duyệt",
            ],
            answer: 1,
            explain: "Độc lập nền tảng là của bytecode. JVM thì có bản riêng cho từng hệ điều hành và CPU.",
          },
        },
        {
          id: "cnfe-vs-ncdfe",
          title: "ClassNotFoundException và NoClassDefFoundError",
          intro: [
            "**`ClassNotFoundException` báo không tìm thấy class được yêu cầu bằng tên, còn `NoClassDefFoundError` báo JVM không dùng được định nghĩa class mà code cần lúc chạy.**",
            "Class được nạp lúc chạy khi code cần tới nó. Phân biệt hai lỗi này là câu hỏi phỏng vấn hay gặp.",
            "### Ví dụ: yêu cầu nạp class bằng tên",
            "```java\npublic class LoadByName {\n    public static void main(String[] args) {\n        try {\n            Class.forName(\"com.shop.MissingDriver\");\n        } catch (ClassNotFoundException e) {\n            System.err.println(\"Không tìm thấy class: \" + e.getMessage());\n        }\n    }\n}",
            "### Hai lỗi khác nhau ở đâu?",
            "| | `ClassNotFoundException` | `NoClassDefFoundError` |\n|---|---|---|\n| Loại | **Checked exception** (compiler buộc bắt hoặc khai báo) | **Error** (lỗi JVM không dùng được class) |\n| Cách gặp | Gọi `Class.forName(\"...\")` hoặc `loader.loadClass(...)` bằng tên dạng chuỗi nhưng không tìm thấy | Class có lúc compile, code gọi thẳng nó nhưng JVM không tìm được định nghĩa lúc chạy |\n| Nguyên nhân thường gặp | Thiếu driver JDBC hoặc gõ sai tên trong file cấu hình | Thiếu jar trên classpath lúc chạy hoặc xung đột hai phiên bản thư viện |\n| Cách xử lý | Bắt và xử lý việc không tìm thấy class | Kiểm tra jar và phiên bản thư viện lúc chạy |",
            "### Ví dụ: class có mặt nhưng khởi tạo thất bại",
            "```java\npublic class InitFailure {\n    static class Config {\n        static final int PORT = Integer.parseInt(\"abc\");\n        static int port() { return PORT; }\n    }\n\n    public static void main(String[] args) {\n        for (int i = 0; i < 2; i++) {\n            try {\n                Config.port();\n            } catch (ExceptionInInitializerError | NoClassDefFoundError e) {\n                e.printStackTrace();\n            }\n        }\n    }\n}",
            "| Lần dùng | JVM làm gì? | Lỗi nhận được |\n|---|---|---|\n| Lần đầu | Khối `static` ném exception, JVM đánh dấu class khởi tạo thất bại | `ExceptionInInitializerError` bọc exception gốc |\n| Các lần sau | Không thử khởi tạo lại class đã hỏng | `NoClassDefFoundError: Could not initialize class ...` |",
            "### Bẫy hay gặp",
            "- **Có class trên classpath vẫn có thể lỗi.** Khối `static` ném exception cũng khiến những lần dùng sau gặp `NoClassDefFoundError`.",
            "- **Chỉ đọc dòng log cuối sẽ bỏ lỡ nguyên nhân gốc.** Dòng `Could not initialize class ...` không nói khối `static` hỏng ở đâu; hãy tìm lần đầu có `ExceptionInInitializerError` và exception gốc.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> ClassNotFoundException là checked exception khi tôi chủ động nạp class bằng tên nhưng không tìm thấy. NoClassDefFoundError là Error khi JVM không dùng được class mà code cần, thường do thiếu jar lúc chạy hoặc xung đột phiên bản. Class vẫn có thể nằm trên classpath nhưng khởi tạo static thất bại. Khi đó lần đầu gặp ExceptionInInitializerError, các lần sau gặp NoClassDefFoundError và phải tìm log lỗi đầu tiên.",
          ],
          predict: {
            question: "Khối static của `Config` chạy `Integer.parseInt(\"abc\")`. Gọi `Config.port()` hai lần, mỗi lần bọc trong try/catch. Lần **thứ hai** ném gì?",
            options: [
              "`NumberFormatException`, giống lần đầu",
              "`ExceptionInInitializerError`, giống lần đầu",
              "`NoClassDefFoundError: Could not initialize class Config`",
              "Không lỗi, lần hai khởi tạo lại thành công",
            ],
            answer: 2,
            explain: "Khởi tạo class chỉ được thử một lần. Lần đầu thất bại ném `ExceptionInInitializerError`, JVM ghi nhớ class đó hỏng, và mọi lần sau ném `NoClassDefFoundError`.",
          },
          widgetTitle: "Ba cách một class không dùng được",
          compare: [
            way(
              "Nạp bằng tên lúc chạy",
              `try {
  Class.forName("com.shop.MissingDriver");
} catch (ClassNotFoundException e) {   // checked: compiler bắt phải xử lý
  System.out.println(e);
}`,
              [
                ask("Không có class nào tên đó", bad("Đã chạy: `java.lang.ClassNotFoundException: com.shop.MissingDriver`. Đây là exception bình thường, bắt được và xử lý được.")),
              ],
              "Bạn tự đưa tên class, nên không tìm thấy là chuyện dự tính được: checked exception.",
            ),
            way(
              "Gọi thẳng class đã compile",
              `Helper.hi();     // Helper có lúc compile

class Config {
  static final int PORT = Integer.parseInt("abc");
  static int port() { return PORT; }
}
Config.port(); Config.port();`,
              [
                ask("Xoá `Helper.class` sau khi compile rồi chạy", bad("Đã chạy: `java.lang.NoClassDefFoundError: Helper`.")),
                ask("`Config.port()` lần đầu", bad("Đã chạy: `java.lang.ExceptionInInitializerError`, bọc `NumberFormatException` từ khối static.")),
                ask("`Config.port()` lần hai", bad("Đã chạy: `java.lang.NoClassDefFoundError: Could not initialize class Config`. Nguyên nhân gốc chỉ nằm ở lần đầu.")),
              ],
              "Class đã có lúc compile mà lúc chạy không dùng được: Error, thường là lỗi đóng gói hoặc lỗi khởi tạo.",
            ),
          ],
          takeaway: {
            lines: [
              "`ClassNotFoundException`: checked, nạp bằng tên chuỗi và không thấy. `NoClassDefFoundError`: Error, có lúc compile nhưng lúc chạy thiếu hoặc khởi tạo hỏng.",
              "Thấy `Could not initialize class X`: tìm `ExceptionInInitializerError` đầu tiên trong log, đó mới là nguyên nhân.",
            ],
          },
          quiz: {
            question: "Log production chỉ có `NoClassDefFoundError: Could not initialize class PricingRules`, file jar vẫn đủ. Nên tìm gì tiếp?",
            options: [
              "Thêm lại jar chứa PricingRules",
              "Dòng `ExceptionInInitializerError` đầu tiên trong log: khối static của PricingRules đã ném lỗi ở lần dùng đầu",
              "Tăng heap",
              "Đổi sang `Class.forName`",
            ],
            answer: 1,
            explain: "\"Could not initialize class\" nghĩa là class đã được tìm thấy nhưng khởi tạo thất bại trước đó. Lỗi gốc nằm trong `ExceptionInInitializerError` ở lần dùng đầu tiên.",
          },
        },
      ],
    },
    {
      id: "jit",
      scene: "jit",
      title: "JIT: vì sao chương trình nhanh dần lên",
      intro: [
        "**{{jit|JIT compiler}} (bộ biên dịch lúc chạy) đổi bytecode của method chạy nhiều lần thành mã máy để chương trình chạy nhanh hơn.**",
        "### Ví dụ: gọi lặp một method để quan sát JIT",
        "```java\npublic class Warm {\n    static long work(int n) {\n        long sum = 0;\n        for (int i = 0; i < n; i++) {\n            sum += i;\n        }\n        return sum;\n    }\n\n    public static void main(String[] args) {\n        long total = 0;\n        for (int i = 0; i < 20_000; i++) {\n            total += work(200_000);\n        }\n        System.out.println(total);\n    }\n}",
        "```text\njava -XX:+PrintCompilation Warm.java",
        "### Vì sao chạy lâu lại nhanh hơn?",
        "- Sau khi class được nạp, JVM khởi đầu bằng **thông dịch** (thực thi bytecode thay vì chạy bản mã máy đã biên dịch).",
        "- JVM đếm số lần mỗi method chạy. Method chạy nhiều lần được gọi là **method nóng** và trở thành đối tượng để JIT biên dịch.",
        "- **Warm-up** (giai đoạn làm nóng) là lúc ứng dụng còn chậm khi vừa khởi động, rồi nhanh dần khi các method nóng có bản mã máy.",
        "Giống đi một con đường lạ: lần đầu phải nhìn bản đồ ở từng ngã rẽ, đi nhiều lần thì thuộc đường và đi nhanh hơn.",
        "### Hai tầng biên dịch C1 và C2",
        "**Tier** (mức thực thi) xuất hiện trong thông tin của `-XX:+PrintCompilation`:",
        "| Mức | Bộ thực thi hoặc biên dịch | Đặc điểm |\n|---|---|---|\n| Tier 0 | Bộ thông dịch | Chưa có bản mã máy do JIT biên dịch |\n| Tier 1 đến 3 | C1 | Biên dịch nhanh, ít tối ưu hơn C2 |\n| Tier 4 | C2 | Biên dịch chậm hơn nhưng tối ưu mạnh |",
        "- Method nóng thường đi qua tier 3: C1 có thu thập **profile** (dữ liệu về cách code chạy).",
        "- Sau đó method có thể lên tier 4, được C2 tối ưu mạnh hơn.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> JVM ban đầu thông dịch bytecode và theo dõi số lần method chạy. Method nóng được JIT biên dịch thành mã máy, thường qua C1 có thu thập profile rồi tới C2 tối ưu mạnh hơn. C1 tương ứng tier 1 đến 3, C2 là tier 4, còn tier 0 là thông dịch. Vì quá trình này cần thời gian nên ứng dụng Java có warm-up: lúc mới khởi động chậm hơn, sau đó nhanh dần.",
      ],
      predict: {
        question: "Có JIT, gọi `work(200000)` liên tiếp nhiều lần. Lần thứ 8 so với lần thứ 1 thế nào?",
        options: [
          "Như nhau, cùng một code",
          "Nhanh hơn khoảng 9 lần",
          "Chậm hơn, vì GC bắt đầu chạy",
          "Nhanh hơn chút ít, khoảng 10%",
        ],
        answer: 1,
        explain: "Sau vài lần gọi, `work` thành method nóng và được biên dịch thành mã máy. Trên máy tác giả: lần 1 khoảng 1500 µs, lần 8 còn khoảng 170 µs.",
      },
      widgetTitle: "Cùng một hàm, có và không có JIT",
      compare: [
        way(
          "Chỉ thông dịch (-Xint)",
          `java -Xint Warm            // tắt JIT, luôn thông dịch`,
          [
            ask("Gọi work(200000) nhiều lần liên tiếp", bad("Đã chạy (máy tác giả): mọi lần đều khoảng 1350 µs, không nhanh lên.")),
            ask("40 lần work(200000) mỗi vòng", bad("Khoảng 55 đến 65 ms mỗi vòng.")),
          ],
          "Không có biên dịch thì tốc độ không đổi, và chậm.",
        ),
        way(
          "Mặc định (có JIT)",
          `java Warm                  // tiered compilation: C1 rồi C2
java -XX:+PrintCompilation Warm     // xem method được biên dịch`,
          [
            ask("Gọi work(200000) nhiều lần liên tiếp", ok("Đã chạy: lần 1 mất khoảng 1500 µs, lần 8 còn khoảng 170 µs, và ổn định ở mức đó.")),
            ask("40 lần work(200000) mỗi vòng", ok("Khoảng 6 đến 8 ms mỗi vòng, nhanh hơn khoảng 9 lần. `PrintCompilation` cho thấy `work` được biên dịch tier 3 rồi tier 4 chỉ sau vài mili giây.")),
          ],
          "Method nóng được biên dịch nên nhanh hơn khoảng 9 lần so với thông dịch (theo số đo ở trên).",
        ),
      ],
      after: [
        "Hệ quả thực tế: vài request đầu sau khi khởi động hay chậm hơn. Cách giảm: warm-up bằng request giả, hoặc các kỹ thuật như AppCDS và native image (tìm hiểu thêm khi cần).",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Method chạy nhiều lần → JIT biên dịch thành mã máy (C1 rồi C2) → chạy nhanh dần.",
          "Nên vài request đầu chậm, và đo hiệu năng phải bỏ qua giai đoạn warm-up.",
        ],
      },
      trap: {
        title: "Microbenchmark đo vài lần đầu",
        text: "Đo bằng vài lần chạy đầu là đo cả thời gian warm-up. Dùng **JMH** với warm-up chuẩn. Các con số ở đây là của máy tác giả, chỉ để thấy hình dạng: chậm lúc đầu rồi nhanh.",
      },
      quiz: {
        question: "Vì sao ứng dụng Java thường chậm ở các request đầu tiên sau khi khởi động?",
        options: [
          "Vì code chưa được JIT biên dịch, đang chạy ở chế độ thông dịch",
          "Vì garbage collector tắt",
          "Vì thiếu bộ nhớ",
          "Vì network chậm",
        ],
        answer: 0,
        explain: "Method cần chạy đủ nhiều lần mới được biên dịch. Trước đó nó chạy chậm hơn nhiều (đã chạy: lần 1 chậm gấp khoảng 9 lần lần 8).",
      },
    },
    {
      id: "aqs",
      scene: "aqs",
      senior: true,
      title: "AQS: nền móng của hầu hết lock",
      intro: [
        "**{{aqs}} (AbstractQueuedSynchronizer, khung xây dựng công cụ đồng bộ) dùng một số nguyên `state` và hàng đợi thread chờ để tổ chức việc chặn, đánh thức thread.**",
        "### Ví dụ: công cụ được xây trên AQS",
        "```java\nimport java.util.concurrent.locks.ReentrantLock;\n\npublic class Counter {\n    private final ReentrantLock lock = new ReentrantLock();\n    private int count;\n\n    public void increment() {\n        lock.lock();\n        try {\n            count++;\n        } finally {\n            lock.unlock();\n        }\n    }\n}",
        "Phần này dùng kiến thức khoá Java và khoá nâng cao trong bài **sync** của khoá Concurrency. Nếu chưa học, bạn có thể đọc phần nhắc nhanh dưới đây hoặc quay lại sau bài đó.",
        "### Ba công cụ dùng chung nền móng AQS",
        "| Công cụ | Cách dùng | Ý nghĩa của `state` |\n|---|---|---|\n| `ReentrantLock` | Gọi `lock()` và `unlock()`, mỗi lúc chỉ một thread giữ lock | Đếm số lần thread giữ lock vào lại |\n| `Semaphore` | Đếm giấy phép, ví dụ cho tối đa 10 thread vào cùng lúc | Số giấy phép còn lại |\n| `CountDownLatch` | `await()` chờ tới khi đủ N lần `countDown()` | Bộ đếm lùi |",
        "### Ai làm phần việc nào?",
        "- Người xây lock định nghĩa cách lấy qua `tryAcquire` và cách nhả qua `tryRelease`.",
        "- AQS lo xếp hàng, chặn thread chưa lấy được lock và đánh thức thread đang chờ.",
        "- Với lock đơn giản, `state = 0` nghĩa là chưa ai giữ, `state = 1` nghĩa là đang bị giữ.",
        "- Với `ReentrantLock`, **reentrant** (vào lại được) nghĩa là thread đang giữ lock có thể lấy lại nó; `state` đếm số lần vào lại chứ không chỉ có 0 và 1.",
        "### Vì sao hai thread không cùng lấy được lock?",
        "- **CAS** (compare-and-set, so sánh rồi cập nhật nguyên tử) kiểm tra giá trị cũ và đổi sang giá trị mới trong một bước không bị chen ngang.",
        "- `compareAndSetState(0, 1)` chỉ đổi `state` thành 1 nếu nó vẫn là 0, tức là chưa ai giữ lock.",
        "- Hai thread cùng thử đổi từ 0 sang 1 thì chỉ một thread thắng.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> AQS là khung để xây các công cụ đồng bộ như ReentrantLock, Semaphore và CountDownLatch. Hai thành phần cốt lõi là biến state kiểu số nguyên và hàng đợi thread chờ. Mỗi công cụ diễn giải state khác nhau, chẳng hạn số lần giữ lock hoặc số giấy phép còn lại. Với lock độc quyền, người xây định nghĩa tryAcquire và tryRelease, còn AQS lo xếp hàng, chặn và đánh thức thread. CAS giúp việc kiểm tra rồi cập nhật state diễn ra nguyên tử.",
      ],
      predict: {
        question: "4 thread cùng chạy `counter++` 100.000 lần mỗi thread, **không khoá**. Nhận định nào luôn đúng về tổng cuối cùng?",
        options: [
          "Luôn đúng 400.000, vì mỗi thread đều cộng đủ 100.000 lần",
          "Có thể nhỏ hơn 400.000 do mất lượt tăng, nhưng không thể lớn hơn 400.000",
          "Có thể lớn hơn 400.000 vì hai thread cùng cộng một lần",
          "Chương trình chắc chắn ném exception",
        ],
        answer: 1,
        explain: "`counter++` gồm ba bước đọc, cộng, ghi. Hai thread có thể cùng đọc giá trị cũ rồi ghi cùng một kết quả, nên mất lượt tăng và tổng có thể thấp hơn. Không có cách nào làm tổng vượt 400.000, và cũng không đảm bảo bị mất: một lần chạy may mắn vẫn có thể ra đúng 400.000, nên đừng dựa vào số cụ thể.",
      },
      widgetTitle: "4 thread tăng một bộ đếm 100.000 lần",
      compare: [
        way(
          "Không khoá",
          `for (int i = 0; i < 100_000; i++) counter++;     // 4 thread cùng chạy`,
          [
            ask("4 thread, mỗi thread 100.000 lần", bad("Đã chạy ba lần trên JDK 21 ra 151638, 391220, 378051 thay vì 400.000; mỗi lần một khác. `counter++` là ba bước đọc, cộng, ghi, nên hai thread có thể cùng đọc một giá trị rồi ghi đè lẫn nhau (mất cập nhật). Ví dụ đời thường: hai quầy cùng đọc `10 vé đã bán`, cùng ghi `11`; bán hai vé nhưng chỉ đếm thêm một. Đây là một {{race-condition|race condition}}.")),
          ],
          "Race condition làm mất phần lớn cập nhật.",
        ),
        way(
          "Mutex tự viết trên AQS",
          `class Mutex {
  private static class Sync extends AbstractQueuedSynchronizer {
    protected boolean tryAcquire(int n) { return compareAndSetState(0, 1); }
    protected boolean tryRelease(int n) { setState(0); return true; }
  }
  private final Sync sync = new Sync();
  void lock() { sync.acquire(1); }  void unlock() { sync.release(1); }
}`,
          [
            ask("4 thread, mỗi thread 100.000 lần", ok("Đã chạy: đúng **400000**. Chỉ khoảng 10 dòng là có một khoá chạy đúng.")),
          ],
          "AQS lo phần phức tạp (hàng đợi, chặn, đánh thức), bạn chỉ định nghĩa luật lấy và nhả.",
        ),
      ],
      after: [
        "Biết AQS giúp bạn hiểu: vì sao `ReentrantLock` có chế độ `fair` (công bằng: thread chờ lâu nhất được vào trước, đổi lại chậm hơn) hay không, vì sao thread gọi `await()` của `CountDownLatch` nằm chờ trong một hàng đợi, và `Semaphore` chỉ là AQS với `state` là số giấy phép.",
      ],
      trap: {
        title: "Tự viết lock trong code sản phẩm",
        text: "Viết Mutex để hiểu cơ chế thì tốt. Trong sản phẩm hãy dùng `ReentrantLock` hay `synchronized` có sẵn, đã được kiểm chứng kỹ về công bằng và ngắt.",
      },
      quiz: {
        question: "AQS gồm hai thành phần cốt lõi nào?",
        options: [
          "Một biến `state` và hàng đợi các thread đang chờ",
          "Một `HashMap` và một `Thread`",
          "Một `volatile` và một `ExecutorService`",
          "Hai `synchronized`",
        ],
        answer: 0,
        explain: "Các lock xây trên AQS chỉ khác nhau ở cách hiểu `state` (khoá, giấy phép, bộ đếm).",
      },
    },
    {
      id: "stamped",
      scene: "stamped",
      senior: true,
      title: "StampedLock: đọc lạc quan",
      intro: [
        "**`StampedLock` hỗ trợ đọc lạc quan: đọc không giữ lock, rồi kiểm tra có thread ghi chen vào để biết có cần đọc lại bằng lock hay không.**",
        "### Ví dụ: đọc nhanh, lấy lock nếu cần đọc lại",
        "```java\nimport java.util.concurrent.locks.StampedLock;\n\npublic class Snapshot {\n    private final StampedLock lock = new StampedLock();\n    private int data;\n\n    public int read() {\n        long stamp = lock.tryOptimisticRead();\n        int value = data;\n        if (!lock.validate(stamp)) {\n            stamp = lock.readLock();\n            try {\n                value = data;\n            } finally {\n                lock.unlockRead(stamp);\n            }\n        }\n        return value;\n    }\n\n    public void write(int value) {\n        long stamp = lock.writeLock();\n        try {\n            data = value;\n        } finally {\n            lock.unlockWrite(stamp);\n        }\n    }\n}",
        "### Các bước đọc lạc quan",
        "- Lấy **stamp** (dấu kiểm tra trạng thái lock) bằng `tryOptimisticRead()` rồi chép dữ liệu vào biến cục bộ, không giữ lock đọc.",
        "- Gọi `validate(stamp)` sau khi đọc để kiểm tra có thread ghi chen vào không.",
        "- Nếu kiểm tra thất bại, lấy lock đọc và đọc lại dữ liệu.",
        "Phần này dùng `ReadWriteLock` và **reentrant** (vào lại được) trong bài **sync** của khoá Concurrency. Reentrant nghĩa là thread đang giữ lock có thể lấy lại nó mà không tự chặn mình.",
        "### So với ReadWriteLock",
        "| | `ReadWriteLock` | Đọc lạc quan của `StampedLock` |\n|---|---|---|\n| Cách đọc | Lấy lock đọc | Đọc không giữ lock, rồi `validate(stamp)` |\n| Khi có thread ghi | Chỉ một thread được ghi, không thread nào giữ lock đọc cùng lúc | Có thể đọc trúng lúc ghi; phải kiểm tra và đọc lại bằng lock nếu cần |\n| Khi không có thread ghi | Nhiều thread được giữ lock đọc cùng lúc | Không phải giữ lock đọc nếu kiểm tra thành công |",
        "### Khi nào phù hợp?",
        "- Đọc rất nhiều, ghi rất ít.",
        "- Đoạn đọc ngắn, nên việc đọc lại khi có ghi chen vào không tốn nhiều công.",
        "### Bẫy hay gặp",
        "- **Dùng dữ liệu trước khi validate.** Chỉ dùng giá trị đã đọc khi `validate(stamp)` thành công, hoặc sau khi đã đọc lại dưới lock đọc.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> ReadWriteLock cho nhiều thread đọc đồng thời, nhưng khi một thread ghi thì không thread nào được giữ lock đọc. StampedLock có thêm cách đọc lạc quan: đọc vào biến cục bộ mà không giữ lock, rồi gọi validate để kiểm tra. Nếu có ghi chen vào, tôi lấy lock đọc và đọc lại. Cách này hợp khi đọc rất nhiều, ghi rất ít và đoạn đọc ngắn.",
      ],
      widgetTitle: "Đọc lạc quan và kiểm tra",
      compare: [
        way(
          "ReadWriteLock",
          `lock.readLock().lock();
try { return data; } finally { lock.readLock().unlock(); }   // mỗi lần đọc đều lấy khoá`,
          [
            ask("Đọc rất nhiều, ghi hiếm", bad("Mỗi lần đọc đều phải lấy và nhả khoá đọc, tốn kém khi số lần đọc rất lớn.")),
            ask("Gọi lại từ cùng thread (reentrant)", ok("`ReentrantReadWriteLock` cho phép lấy lại khoá ở cùng thread.")),
          ],
          "Đơn giản, hỗ trợ reentrant, nhưng mỗi lần đọc đều có chi phí khoá.",
        ),
        way(
          "StampedLock",
          `long stamp = lock.tryOptimisticRead();     // không khoá
int v = data[0];
if (!lock.validate(stamp)) {               // có ai ghi chen vào?
  stamp = lock.readLock();
  try { v = data[0]; } finally { lock.unlockRead(stamp); }
}`,
          [
            ask("Có writer chen vào giữa lúc đọc", ok("Đã chạy: sau một lần ghi, `validate` trả `false` nên đọc lạc quan bị huỷ và phải đọc lại bằng `readLock`. Stamp mới lấy sau đó thì `validate` trả `true`.")),
            ask("Lấy writeLock hai lần trong cùng thread", bad("Đã chạy: lần thứ hai bị từ chối (`tryWriteLock` trả `0`). `StampedLock` **không reentrant**: lấy hai lần sẽ tự chặn mình.")),
          ],
          "Đọc nhanh hơn khi ít ghi, nhưng phức tạp hơn và không reentrant.",
        ),
      ],
      after: [
        "Chỉ đổi sang `StampedLock` khi đo được `ReadWriteLock` là điểm nghẽn. Mặc định `synchronized` hoặc `ReentrantLock` là đủ cho phần lớn trường hợp.",
      ],
      trap: {
        title: "Đọc trường rồi mới validate",
        text: "Với đọc lạc quan, bạn có thể đọc được dữ liệu **đang bị ghi dở**. Chỉ dùng giá trị đã đọc **sau khi** `validate` trả `true`. Chép các trường vào biến cục bộ trước rồi mới validate.",
      },
      quiz: {
        question: "Điểm nào đúng về `StampedLock`?",
        options: [
          "Không reentrant, và đọc lạc quan phải `validate` sau khi đọc",
          "Reentrant như `ReentrantLock`",
          "Luôn nhanh hơn `synchronized`",
          "Tự động validate",
        ],
        answer: 0,
        explain: "Đã chạy: lấy writeLock lần hai trong cùng thread bị từ chối, và stamp cũ `validate` ra `false` sau một lần ghi.",
      },
    },
    {
      id: "chon-khoa",
      scene: "chon-khoa",
      title: "Bài tập: chọn công cụ đồng bộ",
      intro: [
        "**Chọn công cụ đồng bộ là chọn cách cho thread chờ nhau hoặc giới hạn số thread được vào cùng lúc, tùy nhu cầu của từng tình huống.**",
        "Các công cụ này được dạy đầy đủ trong bài **sync** của khoá Concurrency. Nhắc nhanh trước khi làm bài:",
        "| Công cụ | Làm gì? | Điểm cần nhớ |\n|---|---|---|\n| `synchronized` | Từ khoá Java, mỗi lúc chỉ một thread chạy đoạn code được bảo vệ bởi cùng lock | Dùng khi cần loại trừ truy cập đồng thời |\n| `ReentrantLock` | Cũng cho mỗi lúc một thread giữ lock, nhưng lấy và nhả bằng code | Có thể thử lấy lock với thời hạn |\n| `Semaphore` | Giới hạn số thread được vào cùng lúc | Dùng số giấy phép để giới hạn số lượng |",
        "### Cách làm bài",
        "- Mỗi dòng bên dưới là một tình huống.",
        "- Chọn công cụ phù hợp với yêu cầu của dòng đó.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi chọn công cụ theo yêu cầu thread phải chờ nhau thế nào. synchronized cho mỗi lúc một thread chạy đoạn code được bảo vệ bởi cùng lock. ReentrantLock làm việc tương tự bằng code và có thêm cách thử lấy lock với thời hạn. Semaphore phù hợp khi cần giới hạn số thread được vào cùng lúc.",
      ],
      widgetTitle: "Chọn công cụ",
      drill: {
        choices: ["synchronized", "ReentrantLock", "ReadWriteLock", "StampedLock", "Semaphore"],
        summary: "Bắt đầu từ cái đơn giản nhất (`synchronized`), chỉ chuyển khi cần tính năng cụ thể.",
        items: [
          { q: "Đoạn găng ngắn, đơn giản, không cần tính năng đặc biệt.", a: "synchronized", why: "Đơn giản và đủ dùng, JVM tối ưu rất tốt." },
          { q: "Cần thử lấy khoá có thời hạn, và có thể bị ngắt khi đang chờ.", a: "ReentrantLock", why: "Có `tryLock(timeout)` và `lockInterruptibly()`." },
          { q: "Cache đọc nhiều ghi ít, cần reentrant.", a: "ReadWriteLock", why: "Nhiều thread đọc cùng lúc, và hỗ trợ lấy lại khoá ở cùng thread." },
          { q: "Đọc cực nhiều, đoạn đọc rất ngắn, chấp nhận đọc lại khi bị ghi chen và không cần reentrant.", a: "StampedLock", why: "Đọc lạc quan không khoá, validate sau khi đọc." },
          { q: "Giới hạn tối đa 10 kết nối đồng thời tới một dịch vụ.", a: "Semaphore", why: "Một bộ đếm giấy phép, đúng nghĩa giới hạn số lượng." },
        ],
      },
    },
  ],
  cards: [
    { q: "Hierarchy của ClassLoader và parent-first delegation?", a: "Bootstrap (lõi JDK, loader là null), platform (java.sql...), app (classpath). Loader hỏi cha trước rồi mới tự nạp, nên không ai thay được String của JVM." },
    { q: "Cùng tên class nhưng khác ClassLoader thì sao?", a: "Là hai class khác nhau (c1 == c2 là false), ép kiểu ném ClassCastException 'X cannot be cast to X'. Hay gặp ở hot reload, application server, jar trùng." },
    { q: "JIT làm gì, và vì sao có warm-up?", a: "Method chạy đủ nhiều thì được biên dịch thành mã máy (C1 là tier 1 đến 3, thường thấy tier 3; rồi C2 là tier 4). Trước đó chạy thông dịch nên chậm. Ví dụ đo: lần 1 chậm gấp khoảng 9 lần lần 8, -Xint thì luôn chậm." },
    { q: "Vì sao không nên đo hiệu năng bằng vài lần chạy đầu?", a: "Sẽ đo cả warm-up. Dùng JMH với warm-up đúng cách." },
    { q: "AQS là gì?", a: "Khung gồm một biến state và hàng đợi thread chờ. ReentrantLock, Semaphore, CountDownLatch xây trên đó. Bạn chỉ viết tryAcquire và tryRelease." },
    { q: "StampedLock khác ReadWriteLock thế nào?", a: "Có đọc lạc quan không khoá (tryOptimisticRead rồi validate). Nhanh hơn khi đọc nhiều nhưng không reentrant, và phải validate sau khi đọc." },
  ],
  modelAnswer:
    "JVM nạp class bằng các ClassLoader theo cây bootstrap, platform, app và ủy quyền cho cha trước, nên danh tính của class là tên cộng loader: cùng tên khác loader là hai class khác nhau, gây ClassCastException. JIT biên dịch các method nóng thành mã máy (C1 rồi C2), nên Java chậm lúc khởi động rồi nhanh dần, và em đo hiệu năng bằng JMH có warm-up. Lock như ReentrantLock hay Semaphore xây trên AQS gồm biến state và hàng đợi chờ. StampedLock cho đọc lạc quan không khoá rồi validate, hợp khi đọc nhiều ghi ít, nhưng không reentrant.",
};
