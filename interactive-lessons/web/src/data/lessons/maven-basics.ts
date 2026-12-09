import type { Lesson } from "../types";

// Maven for Spring Boot juniors. The commands and outputs in the board code fields were run on a copy of labs/order-service
// (Spring Boot 3.5.16, Maven wrapper 3.10.0, JDK 21), trimmed to the relevant lines. Scope rules, lifecycle phases and the
// NoSuchMethodError mechanism are standard Maven behaviour; the NoSuchMethodError itself was not reproduced.
export const mavenBasics: Lesson = {
  slug: "maven-basics",
  crumb: "Maven",
  videoDir: "/videos/maven-basics",
  videoVersion: "0",
  scenes: [],
  title: "Maven cho Spring Boot: pom.xml, scope, lifecycle, wrapper và đọc lỗi build",
  subtitle:
    "Maven giải quyết gì, cấu trúc dự án và toạ độ GAV, pom.xml với parent và BOM, dependency scope, dependency transitive và xung đột phiên bản, lifecycle và fat jar, Maven Wrapper, cách đọc lỗi build thường gặp, Gradle khác gì, và cách trả lời phỏng vấn.",
  openingQuiz: {
    question: "Trong pom.xml của dự án Spring Boot, bạn khai báo `spring-boot-starter-web` mà không ghi `<version>`. Maven lấy phiên bản từ đâu?",
    options: [
      "Tự tải bản mới nhất trên Maven Central",
      "Từ `spring-boot-starter-parent` (parent này import BOM `spring-boot-dependencies` có sẵn danh sách phiên bản)",
      "Từ file `application.yml`",
      "Không có phiên bản thì build lỗi",
    ],
    answer: 1,
    explain:
      "Parent `spring-boot-starter-parent` kế thừa phần `dependencyManagement` của `spring-boot-dependencies`, nên các starter và nhiều thư viện phổ biến đã có phiên bản cố định đi kèm bản Spring Boot đó (Phần 2). Maven không bao giờ tự lấy 'bản mới nhất'.",
  },
  roadmap: [
    "Chặng 1: Maven giải quyết gì, cấu trúc dự án, toạ độ GAV; pom.xml với parent, BOM, properties và plugin.",
    "Chặng 2: dependency scope, dependency transitive, xung đột phiên bản và `dependency:tree`; lifecycle và các lệnh hay dùng, fat jar.",
    "Chặng 3: Maven Wrapper; đọc lỗi build thường gặp; Gradle khác gì; cách trả lời phỏng vấn.",
  ],
  sections: [
    {
      id: "what-maven-solves",
      title: "Phần 1: Maven giải quyết gì, cấu trúc dự án và toạ độ GAV",
      intro: [
        "**Maven là công cụ build (biên dịch, test, đóng gói) và quản lý dependency (thư viện dự án cần) theo quy ước, giúp cả team dùng chung cấu trúc và cách build.**",
        "### Ví dụ: khai báo thư viện thay vì tải jar bằng tay",
        "Trong khối `dependencies` của `pom.xml`, bạn ghi thư viện và phiên bản cần dùng:",
        "```text\n<dependency>\n    <groupId>com.fasterxml.jackson.core</groupId>\n    <artifactId>jackson-databind</artifactId>\n    <version>2.21.4</version>\n</dependency>",
        "- Không có Maven, bạn phải tải các file `.jar` của Spring, Jackson, Hibernate rồi chép vào `lib`. Các thư viện này lại cần thư viện khác; đổi phiên bản phải tải lại, mỗi máy trong team dễ build một kiểu.",
        "- Maven tải thư viện từ kho trung tâm **Maven Central** và cất vào **cache** (bộ nhớ đệm trên máy) `~/.m2/repository`.",
        "- **Dependency transitive** (thư viện được kéo theo) là thư viện mà dependency bạn khai báo cần dùng; Maven tải cả những thư viện đó.",
        "- Maven có cấu trúc thư mục và chuỗi bước build mặc định, nên người mở dự án biết code ở đâu và chạy lệnh nào mà không cần cấu hình lại.",
        "### Cấu trúc thư mục mặc định",
        "| Đường dẫn | Dùng để làm gì? |\n|---|---|\n| `src/main/java` | Code Java của ứng dụng |\n| `src/main/resources` | Cấu hình và tài nguyên như `application.yml`, template, được chép vào jar |\n| `src/test/java` | Code test |\n| `src/test/resources` | Tài nguyên chỉ dùng khi test |\n| `pom.xml` | File mô tả dự án, POM là Project Object Model |\n| `target/` | Kết quả build |",
        "### Toạ độ GAV: địa chỉ của artifact",
        "**Artifact** (sản phẩm được lưu trong kho, như file jar) có **GAV** (bộ ba `groupId`, `artifactId`, `version`) để định danh. Có thể hình dung GAV như địa chỉ nhà.",
        "```text\n<groupId>com.shop</groupId>\n<artifactId>order-service</artifactId>\n<version>0.0.1-SNAPSHOT</version>",
        "- `groupId`: tổ chức hoặc nhóm, thường viết theo tên miền ngược như `com.shop`.",
        "- `artifactId`: tên module (thành phần dự án), như `order-service`.",
        "- `version`: phiên bản, như `0.0.1-SNAPSHOT`. Bộ ba này xác định duy nhất file jar tương ứng trong kho.",
        "| Loại phiên bản | Ý nghĩa |\n|---|---|\n| Có hậu tố `-SNAPSHOT` | Bản đang phát triển, nội dung có thể đổi liên tục |\n| Release, không có hậu tố `-SNAPSHOT` | Bản phát hành bất biến, nội dung không được đổi sau khi phát hành |",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Maven giúp quản lý dependency và build dự án theo quy ước. Tôi khai báo thư viện trong `pom.xml`, Maven tải cả dependency transitive và lưu vào `~/.m2/repository`. Code, tài nguyên và test có thư mục mặc định, còn kết quả build nằm trong `target/`. Mỗi artifact được định danh bằng GAV; SNAPSHOT có thể thay đổi, còn release phải giữ nguyên nội dung.",
      ],
      board: {
        title: "Maven nhìn từ bên ngoài",
        highlight: "Maven",
        chips: ["pom.xml", "GAV", "Maven Central", "~/.m2"],
        cards: [
          {
            title: "Mọi thứ Maven cần nằm trong pom.xml và thư mục chuẩn",
            diagram: {
              kind: "hub",
              inputs: [
                { label: "pom.xml", mark: "plus" },
                { label: "src/main/java", mark: "plus" },
                { label: "src/main/resources", mark: "plus" },
                { label: "src/test/java", mark: "plus" },
              ],
              center: "Maven",
              rulesTitle: "Maven làm gì với chúng",
              rules: [
                "Tải dependency từ **Maven Central** về `~/.m2/repository`",
                "Biên dịch, chạy test, đóng gói thành `.jar`",
                "Cùng một lệnh trên mọi máy và trên CI",
              ],
            },
            notes: ["Phần dự án của order-service chỉ khai báo toạ độ của chính nó như dưới đây, còn thư viện khác thì khai báo trong `<dependencies>`."],
            code: `<groupId>com.shop</groupId>
<artifactId>order-service</artifactId>
<version>0.0.1-SNAPSHOT</version>`,
            takeaway: "GAV là địa chỉ duy nhất của một artifact",
          },
        ],
        conclusion: "**Kết luận:** Maven thay việc tải jar bằng tay và mỗi người build một kiểu bằng một file `pom.xml` và một cấu trúc thư mục chung.",
      },
      takeaway: {
        lines: [
          "Maven = quản lý dependency + build theo quy ước. Cấu hình nằm ở `pom.xml`, kết quả ở `target/`.",
          "GAV (groupId, artifactId, version) định danh duy nhất một artifact. `-SNAPSHOT` là bản còn thay đổi.",
        ],
      },
      quiz: {
        question: "Code test (JUnit) của dự án Maven chuẩn nằm ở đâu?",
        options: ["`src/main/java`", "`src/test/java`", "`target/test`", "`lib/test`"],
        answer: 1,
        explain: "Quy ước của Maven: code ứng dụng ở `src/main/java`, code test ở `src/test/java`. Nhờ quy ước, Maven biết biên dịch và chạy chúng mà không cần cấu hình.",
      },
    },
    {
      id: "pom-structure",
      title: "Phần 2: pom.xml gồm những gì",
      intro: [
        "**`pom.xml` là file mô tả dự án Maven, nơi khai báo thư viện, phiên bản và plugin (thành phần thực hiện công việc build).**",
        "### Ví dụ: các khối chính của dự án Spring Boot",
        "```text\n<project xmlns=\"http://maven.apache.org/POM/4.0.0\">\n    <modelVersion>4.0.0</modelVersion>\n    <parent>\n        <groupId>org.springframework.boot</groupId>\n        <artifactId>spring-boot-starter-parent</artifactId>\n        <version>3.5.16</version>\n        <relativePath/>\n    </parent>\n    <groupId>com.shop</groupId>\n    <artifactId>order-service</artifactId>\n    <version>0.0.1-SNAPSHOT</version>\n    <properties>\n        <java.version>21</java.version>\n    </properties>\n    <dependencies>\n        <dependency>\n            <groupId>org.springframework.boot</groupId>\n            <artifactId>spring-boot-starter-web</artifactId>\n        </dependency>\n    </dependencies>\n    <build>\n        <plugins>\n            <plugin>\n                <groupId>org.springframework.boot</groupId>\n                <artifactId>spring-boot-maven-plugin</artifactId>\n            </plugin>\n        </plugins>\n    </build>\n</project>",
        "- **Parent** (POM cha để kế thừa): `spring-boot-starter-parent` cấp phiên bản Java mặc định, cấu hình plugin, encoding (bảng mã) UTF-8 và phiên bản của hàng trăm thư viện.",
        "- **Properties** (biến dùng chung): parent đọc `java.version` để đặt mức biên dịch Java, ở đây là Java 21.",
        "- **Dependencies**: thư viện mà dự án cần dùng.",
        "- **Build / plugins**: plugin thêm hành vi cho build, như `spring-boot-maven-plugin`.",
        "### Vì sao starter không cần ghi version?",
        "**BOM** (Bill of Materials, bảng phiên bản thư viện) là POM chứa danh sách phiên bản trong `dependencyManagement`, đã được thử cùng nhau. `spring-boot-dependencies` là BOM của Spring Boot; `spring-boot-starter-parent` kế thừa BOM này.",
        "Chọn một phiên bản Spring Boot thì các starter và thư viện phổ biến như Jackson, Hibernate, Tomcat lấy phiên bản tương thích từ bảng đó, nếu bạn không ghi đè.",
        "| Khối | Vai trò | Có thêm thư viện vào classpath (nơi Java tìm class) không? |\n|---|---|---|\n| `dependencies` | Khai báo dùng thư viện | Có |\n| `dependencyManagement` | Quản lý phiên bản và scope (phạm vi sử dụng); cấp phiên bản khi dependency không ghi version | Không |",
        "### Cách khác: đã có parent của công ty thì import BOM",
        "Đặt khối sau trong `project` để có bảng phiên bản mà không thay parent đang dùng:",
        "```text\n<dependencyManagement>\n    <dependencies>\n        <dependency>\n            <groupId>org.springframework.boot</groupId>\n            <artifactId>spring-boot-dependencies</artifactId>\n            <version>3.5.16</version>\n            <type>pom</type>\n            <scope>import</scope>\n        </dependency>\n    </dependencies>\n</dependencyManagement>",
        "| Cách dùng | Có bảng phiên bản thư viện? | Kế thừa cấu hình plugin của Boot parent? |\n|---|---|---|\n| Kế thừa `spring-boot-starter-parent` | Có | Có |\n| Chỉ import `spring-boot-dependencies` | Có | Không |",
        "### Plugin của Spring Boot làm gì?",
        "```text\n./mvnw spring-boot:run\n./mvnw package",
        "- `spring-boot:run` chạy ứng dụng.",
        "- Khi `package`, goal (tác vụ plugin) `repackage` đóng gói lại jar thường thành **fat jar** (jar chạy được chứa cả thư viện) nếu đã cấu hình như ví dụ trên (Phần 4).",
        "- Parent quản lý phiên bản `spring-boot-maven-plugin`, nên ví dụ không cần ghi version cho plugin.",
        "### Bẫy hay gặp",
        "- **Có trong `dependencyManagement` chưa có nghĩa là đã dùng thư viện.** Vẫn cần khai báo ở `dependencies` để đưa thư viện vào classpath.",
        "- **Import BOM không thay thế toàn bộ parent.** Bạn chỉ nhận bảng phiên bản, không nhận cấu hình plugin của parent.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Trong `pom.xml`, tôi dùng `dependencies` để khai báo thư viện và `build/plugins` để cấu hình công việc build. `spring-boot-starter-parent` cấp cấu hình chung và kế thừa BOM `spring-boot-dependencies`, nên nhiều thư viện không cần ghi version. `dependencyManagement` chỉ quản lý phiên bản và scope, không tự thêm thư viện vào classpath. Nếu dự án đã có parent công ty, tôi import BOM để lấy bảng phiên bản nhưng phải tự lo cấu hình plugin.",
      ],
      predict: {
        question: "Bạn chỉ đổi `<version>` của parent từ 3.5.16 lên bản vá mới hơn, không sửa gì khác. Điều gì xảy ra với phiên bản Jackson, Tomcat, Hibernate?",
        options: [
          "Giữ nguyên, vì bạn chưa đổi chúng",
          "Tự đổi theo bản mà Spring Boot mới đó đã chọn, vì chúng được quản lý trong BOM của parent",
          "Maven báo lỗi vì lệch phiên bản",
          "Phải sửa từng dependency một",
        ],
        answer: 1,
        explain: "Các thư viện không ghi version đều lấy từ `dependencyManagement` của parent, nên đổi parent là đổi cả bộ phiên bản đã được Spring Boot kiểm thử cùng nhau. Đó là lý do nâng cấp Spring Boot thường chỉ sửa một dòng.",
      },
      board: {
        title: "pom.xml của order-service",
        highlight: "pom.xml",
        chips: ["parent", "properties", "dependencies", "plugin"],
        cards: [
          {
            title: "Bốn khối chính",
            diagram: {
              kind: "pipe",
              from: "parent: spring-boot-starter-parent 3.5.16",
              via: "pom.xml của dự án",
              to: "Build chạy được, phiên bản thư viện tương thích",
              skipped: ["Ghi version cho từng starter", "Ghi version cho spring-boot-maven-plugin", "Tự đặt encoding và mức Java"],
              skippedLabel: "Nhờ parent nên không phải làm",
            },
            notes: ["Đoạn dưới là phần rút gọn, đúng nguyên văn từ `labs/order-service/pom.xml`."],
            code: `<parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.5.16</version>
</parent>

<properties>
    <java.version>21</java.version>
</properties>

<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>   <!-- không có version -->
    </dependency>
    <dependency>
        <groupId>org.postgresql</groupId>
        <artifactId>postgresql</artifactId>
        <scope>runtime</scope>
    </dependency>
</dependencies>

<build>
    <plugins>
        <plugin>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-maven-plugin</artifactId>
        </plugin>
    </plugins>
</build>`,
            takeaway: "Chọn một version parent, cả bộ thư viện đi theo",
          },
        ],
        conclusion: "**Kết luận:** `dependencies` là cái bạn dùng, `dependencyManagement` (BOM) là bảng phiên bản. Parent đã sẵn có bảng đó.",
      },
      cheat: [
        { name: "dependencies", one: "Khai báo thư viện thật sự dùng, vào classpath", say: "Trong dependencies mình khai báo thư viện cần dùng. Thư viện đó vào classpath của dự án." },
        { name: "dependencyManagement", one: "Chỉ quản lý phiên bản và scope, không thêm thư viện vào classpath", say: "dependencyManagement chỉ là bảng phiên bản. Nó không thêm gì vào classpath, chỉ để các dependency không cần ghi version và để cả dự án dùng cùng một bản." },
        { name: "BOM", one: "POM chỉ có dependencyManagement, danh sách phiên bản tương thích", say: "BOM là bill of materials, một danh sách phiên bản đã kiểm thử cùng nhau. Spring Boot cung cấp spring-boot-dependencies, parent starter kế thừa sẵn." },
        { name: "properties", one: "Biến dùng chung như java.version", say: "properties là biến dùng chung. java.version cho Spring Boot parent biết mức Java để biên dịch." },
        { name: "spring-boot-maven-plugin", one: "Chạy ứng dụng và đóng gói fat jar", say: "Plugin này cho lệnh spring-boot:run và repackage jar thành fat jar chạy được bằng java -jar." },
      ],
      compare: [
        {
          label: "Để BOM quản lý phiên bản",
          code: `<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-validation</artifactId>
</dependency>
<!-- version nằm ở parent 3.5.16 -->`,
          scenarios: [
            { ask: "Nâng Spring Boot sang bản vá mới", outcome: [{ text: "Sửa **một** dòng version của parent, cả bộ thư viện đi theo.", kind: "ok" }] },
            { ask: "Thêm một starter nữa", outcome: [{ text: "Chỉ ghi groupId và artifactId, version tự đúng.", kind: "ok" }] },
            { ask: "Jackson và Tomcat có tương thích nhau không?", outcome: [{ text: "Có, vì Spring Boot đã chọn và kiểm thử bộ phiên bản đó cùng nhau.", kind: "ok" }] },
          ],
          verdict: "Cách chuẩn: một nguồn phiên bản duy nhất, ít lỗi lệch bản.",
        },
        {
          label: "Tự ghi version từng dependency",
          code: `<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
    <version>3.5.16</version>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-validation</artifactId>
    <version>3.5.16</version>
</dependency>`,
          scenarios: [
            { ask: "Nâng Spring Boot sang bản vá mới", outcome: [{ text: "Phải sửa version ở **từng** dependency, dễ sót một cái và lệch bản.", kind: "err" }] },
            { ask: "Thêm một starter nữa", outcome: [{ text: "Phải nhớ ghi đúng version, ghi sai là lệch với phần còn lại.", kind: "err" }] },
            { ask: "Jackson và Tomcat có tương thích nhau không?", outcome: [{ text: "Không ai đảm bảo, bạn tự chịu trách nhiệm.", kind: "err" }] },
          ],
          verdict: "Chạy được nhưng tự gánh việc đồng bộ phiên bản, trái với mục đích của BOM.",
        },
      ],
      widgetTitle: "Cùng một pom.xml, hai cách ghi version",
      after: ["Ghi version thẳng vào một dependency vẫn được và sẽ **thắng** bảng phiên bản của BOM. Ta dùng chính điều đó để làm một thí nghiệm xung đột phiên bản ở Phần 3."],
      takeaway: {
        lines: [
          "Parent `spring-boot-starter-parent` mang theo BOM, nên starter không cần version.",
          "`dependencyManagement` chỉ quản lý phiên bản, `dependencies` mới đưa thư viện vào classpath.",
        ],
      },
      quiz: {
        question: "Dự án đã có parent riêng của công ty nên không thể dùng `spring-boot-starter-parent`. Làm sao vẫn có bảng phiên bản của Spring Boot?",
        options: [
          "Không thể, bắt buộc dùng parent của Spring Boot",
          "Import BOM `spring-boot-dependencies` trong `dependencyManagement` với `<type>pom</type>` và `<scope>import</scope>`",
          "Chép toàn bộ phiên bản vào `application.yml`",
          "Cài plugin `spring-boot-maven-plugin` là đủ",
        ],
        answer: 1,
        explain: "Scope `import` chỉ dùng trong `dependencyManagement` với `type pom`: nó kéo bảng phiên bản của BOM vào dự án mà không cần kế thừa. Plugin không cấp bảng phiên bản.",
      },
    },
    {
      id: "scope-and-transitive",
      title: "Phần 3: Dependency scope, transitive và xung đột phiên bản",
      intro: [
        "**Scope (phạm vi sử dụng) cho Maven biết dependency cần ở lúc biên dịch, chạy hay test, từ đó quyết định classpath và cách đóng gói.**",
        "### Ví dụ: driver PostgreSQL chỉ cần khi chạy",
        "Đặt dependency sau trong `dependencies`; phiên bản lấy từ BOM của Spring Boot:",
        "```text\n<dependency>\n    <groupId>org.postgresql</groupId>\n    <artifactId>postgresql</artifactId>\n    <scope>runtime</scope>\n</dependency>",
        "Code gọi **JDBC** (API Java chung để truy cập DB), không import class riêng của driver PostgreSQL, nên không cần driver lúc biên dịch. Khi chạy, ứng dụng mới cần driver để kết nối DB.",
        "### Năm scope cần biết",
        "| Scope | Biên dịch code ứng dụng | Chạy ứng dụng | Biên dịch và chạy test | Đóng gói / mục đích |\n|---|---|---|---|---|\n| `compile`, mặc định | Có | Có | Có | Vào fat jar Spring Boot, ví dụ `spring-boot-starter-web` |\n| `provided` | Có | Không trên runtime classpath thường | Có | Nơi chạy được kỳ vọng cấp sẵn; Maven đóng gói thông thường không kèm thư viện này, Boot `repackage` có quy tắc riêng |\n| `runtime` | Không | Có | Có | Cần lúc chạy, ví dụ driver `postgresql` |\n| `test` | Không | Không | Có | Không vào jar ứng dụng, ví dụ `spring-boot-starter-test`, `h2` |\n| `import` | Không phải thư viện để biên dịch | Không phải thư viện để chạy | Không phải thư viện để test | Chỉ nhập BOM trong `dependencyManagement`, đi cùng `type` là `pom` |",
        "- `provided` thường dùng cho API servlet (API xử lý request web) khi ứng dụng chạy trên Tomcat bên ngoài.",
        "- `import` chỉ đưa bảng quản lý phiên bản của BOM vào dự án, không thêm jar vào classpath (Phần 2).",
        "### Ngoại lệ: provided trong WAR chạy được của Spring Boot",
        "**WAR** (gói ứng dụng web) được Boot `repackage` có thể vừa chạy bằng `java -jar`, vừa đưa lên Tomcat bên ngoài. Plugin đặt thư viện `provided`, như Tomcat nhúng, vào `WEB-INF/lib-provided` để hỗ trợ cả hai cách chạy.",
        "```text\n<dependency>\n    <groupId>org.springframework.boot</groupId>\n    <artifactId>spring-boot-starter-tomcat</artifactId>\n    <scope>provided</scope>\n</dependency>",
        "Đã chạy thử: Boot 3.5.16, packaging `war`, `spring-boot-starter-tomcat` có scope `provided`; `package` tạo WAR với 3 jar trong `WEB-INF/lib-provided`: `tomcat-embed-core-10.1.55`, `tomcat-embed-el-10.1.55`, `tomcat-embed-websocket-10.1.55`.",
        "### Dependency transitive: khai báo ít, thư viện kéo theo nhiều",
        "**Dependency transitive** (thư viện được kéo theo) xuất hiện khi A cần B, B cần C: Maven tải cả B và C. Vì thế vài dependency khai báo có thể tạo ra hàng chục jar trên classpath.",
        "```text\n./mvnw dependency:tree",
        "- Lệnh này in cây dependency để biết thư viện đến từ đâu và đang dùng phiên bản nào.",
        "- Khi nghi có thư viện lạ hoặc sai bản, đọc cây trước khi đoán; bảng bên dưới có trích đoạn thật đã cắt bớt.",
        "Đã chạy thử: order-service khai báo 16 dependency, jar cuối cùng chứa 88 file trong `BOOT-INF/lib`.",
        "### Bẫy hay gặp",
        "- **Không ghi scope thì mặc định là `compile`.** Dependency có mặt khi biên dịch, chạy và test.",
        "- **`provided` không có nghĩa là mọi kiểu đóng gói đều bỏ thư viện.** WAR chạy được của Spring Boot vẫn có `WEB-INF/lib-provided`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Scope xác định dependency cần ở giai đoạn nào, mặc định là `compile`. Tôi dùng `runtime` cho driver PostgreSQL khi code chỉ gọi JDBC, `test` cho thư viện test và `provided` khi nơi chạy cung cấp sẵn thư viện. `import` chỉ dùng với BOM trong `dependencyManagement` và `type` là `pom`. Maven còn tải dependency transitive, nên tôi dùng `dependency:tree` để kiểm tra thư viện thực sự có mặt.",
      ],
      board: {
        title: "Cây dependency của order-service",
        highlight: "dependency",
        chips: ["compile", "runtime", "test", "transitive"],
        cards: [
          {
            title: "Một starter kéo theo cả chùm",
            diagram: {
              kind: "flow",
              steps: ["Bạn khai báo starter-web", "Maven đọc pom của nó", "Kéo starter-json, starter-tomcat...", "Kéo tiếp jackson-databind, tomcat-embed-core..."],
              ok: ["Jar cuối cùng", "88 file trong BOOT-INF/lib"],
              bad: ["Không khai báo scope test", "h2 và starter-test không vào jar"],
              neutral: true,
            },
            notes: [
              "Lệnh: `./mvnw dependency:tree`. Các dòng bên dưới là trích, mỗi cấp thụt vào là một cấp transitive. Ở cuối mỗi dòng là scope.",
            ],
            code: `com.shop:order-service:jar:0.0.1-SNAPSHOT
+- org.springframework.boot:spring-boot-starter-web:jar:3.5.16:compile
|  +- org.springframework.boot:spring-boot-starter:jar:3.5.16:compile
|  |  +- org.springframework.boot:spring-boot:jar:3.5.16:compile
|  |  +- org.springframework.boot:spring-boot-starter-logging:jar:3.5.16:compile
|  +- org.springframework.boot:spring-boot-starter-json:jar:3.5.16:compile
|  |  +- com.fasterxml.jackson.core:jackson-databind:jar:2.21.4:compile
|  \\- org.springframework.boot:spring-boot-starter-tomcat:jar:3.5.16:compile
|     +- org.apache.tomcat.embed:tomcat-embed-core:jar:10.1.55:compile
...
+- org.postgresql:postgresql:jar:42.7.11:runtime
+- com.h2database:h2:jar:2.3.232:test`,
            takeaway: "Khai báo ít, classpath nhiều: đó là transitive",
          },
        ],
        conclusion: "**Kết luận:** `dependency:tree` cho biết thư viện nào đến từ đâu, phiên bản nào, scope nào. Đọc nó trước khi đoán mò.",
      },
      drill: {
        choices: ["compile", "provided", "runtime", "test"],
        items: [
          { q: "`spring-boot-starter-web`: code của bạn dùng `@RestController` trực tiếp", a: "compile", why: "Cần ở lúc biên dịch lẫn lúc chạy và phải có trong jar." },
          { q: "Driver `postgresql`: code chỉ dùng JDBC chung, driver chỉ cần khi chạy", a: "runtime", why: "Không cần để biên dịch, chỉ cần có trên classpath khi chạy. Đúng như pom của order-service." },
          { q: "`spring-boot-starter-test` và `h2` dùng cho unit test và integration test", a: "test", why: "Chỉ có khi test, không đi vào jar cuối cùng." },
          { q: "Servlet API khi bạn build WAR để chạy trên Tomcat có sẵn của máy chủ", a: "provided", why: "Cần để biên dịch nhưng Tomcat đã có sẵn lúc chạy, đóng gói thêm sẽ xung đột." },
        ],
        summary: "Hỏi hai câu: cần lúc biên dịch không, cần lúc chạy không. Cần cả hai và phải đóng gói thì compile.",
      },
      takeaway: {
        lines: [
          "compile (mặc định), provided (nơi chạy cung cấp), runtime (chỉ lúc chạy), test (chỉ lúc test), import (nhập BOM).",
          "Dependency transitive: bạn khai báo ít nhưng classpath có nhiều. Dùng `dependency:tree` để nhìn.",
        ],
      },
      quiz: {
        question: "Vì sao driver `postgresql` thường để scope `runtime`?",
        options: [
          "Vì driver không bao giờ vào jar",
          "Vì code chỉ dùng JDBC chung, không import class của driver nên biên dịch không cần, chỉ cần khi chạy",
          "Vì runtime nhanh hơn compile",
          "Vì Maven bắt buộc",
        ],
        answer: 1,
        explain: "Scope `runtime` nghĩa là không cần lúc biên dịch nhưng có ở lúc chạy và có trong jar. Driver được nạp qua JDBC chung nên hợp scope này. Để `compile` vẫn chạy được, nhưng cho phép code vô tình import class của driver.",
      },
      parts: [
        {
          id: "version-conflict",
          title: "Phần 3b: Xung đột phiên bản, nearest wins và exclusions",
          senior: true,
          intro: [
            "**Xung đột phiên bản xảy ra khi nhiều đường dependency yêu cầu cùng thư viện ở các phiên bản khác nhau, và Maven phải chọn một bản cho classpath.**",
            "### Ví dụ: ghi tay phiên bản Jackson lệch với BOM",
            "Thêm dependency trực tiếp này vào `dependencies`, trong khi BOM đang chọn `jackson-databind` 2.21.4:",
            "```text\n<dependency>\n    <groupId>com.fasterxml.jackson.core</groupId>\n    <artifactId>jackson-databind</artifactId>\n    <version>2.12.0</version>\n</dependency>",
            "Đã chạy thử: thêm `jackson-databind` 2.12.0 vào pom khi BOM chọn 2.21.4; phiên bản ghi trực tiếp được chọn thay cho bản BOM.",
            "### Nearest wins: đường gần gốc cây nhất thắng",
            "- **Nearest wins** (bản gần gốc cây nhất thắng) so số cấp từ dự án tới dependency, không so phiên bản mới hay cũ.",
            "- Dependency khai báo trực tiếp ở gần gốc nhất, nên thắng bản cùng thư viện được kéo gián tiếp khi áp dụng quy tắc này.",
            "- Nếu hai đường có cùng độ sâu, bản khai báo trước thắng.",
            "- Trong Spring Boot, `dependencyManagement` từ BOM của dự án ấn định phiên bản transitive trước khi áp dụng nearest wins cho xung đột còn lại; ghi version trực tiếp vẫn có thể ghi đè bản BOM và làm lệch bộ thư viện.",
            "| Tình huống | Maven chọn gì? |\n|---|---|\n| Dependency transitive được `dependencyManagement` của dự án quản lý | Phiên bản được quản lý |\n| Xung đột còn lại, hai đường khác độ sâu | Bản gần gốc cây hơn |\n| Xung đột còn lại, hai đường cùng độ sâu | Bản khai báo trước |\n| Ghi trực tiếp `jackson-databind` 2.12.0 thay cho bản BOM 2.21.4 | Bản ghi tay 2.12.0 |",
            "### Xem cả những bản bị loại",
            "```text\n./mvnw dependency:tree -Dverbose",
            "- `-Dverbose` hiện cả phiên bản không được chọn.",
            "- Dòng trong ngoặc có `omitted for conflict` nghĩa là bản đó bị bỏ do xung đột phiên bản.",
            "### Exclusion: bỏ một nhánh dependency",
            "**Exclusion** (khai báo loại trừ) đặt ngay trong dependency kéo nhánh đó về. Ví dụ loại nhánh `spring-boot-starter-tomcat` khỏi `spring-boot-starter-web`:",
            "```text\n<dependency>\n    <groupId>org.springframework.boot</groupId>\n    <artifactId>spring-boot-starter-web</artifactId>\n    <exclusions>\n        <exclusion>\n            <groupId>org.springframework.boot</groupId>\n            <artifactId>spring-boot-starter-tomcat</artifactId>\n        </exclusion>\n    </exclusions>\n</dependency>",
            "### Bẫy hay gặp",
            "- **Maven không mặc định chọn bản mới nhất.** Bản cũ ở gần gốc hơn vẫn có thể thắng bản mới nằm sâu trong cây.",
            "- **Ghi tay version có thể phá bộ phiên bản của BOM.** Với ví dụ Jackson, bỏ dòng `<version>2.12.0</version>` để dùng lại bản BOM quản lý.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Khi nhiều đường kéo cùng thư viện ở các phiên bản khác nhau, Maven chỉ chọn một bản cho classpath. `dependencyManagement` của dự án ấn định phiên bản transitive; nearest wins xử lý xung đột còn lại, ưu tiên đường gần gốc nhất rồi tới thứ tự khai báo nếu cùng độ sâu. Với Spring Boot, tôi để BOM quản lý phiên bản thay vì ghi tay gây lệch bộ thư viện. Tôi dùng `dependency:tree -Dverbose` để xem bản bị loại, còn exclusion dùng để cắt nhánh dependency không cần.",
          ],
          board: {
            title: "Thí nghiệm: ghi tay version lệch với BOM",
            highlight: "nearest wins",
            chips: ["nearest wins", "-Dverbose", "exclusions"],
            cards: [
              {
                title: "Bản khai báo trực tiếp thắng",
                diagram: {
                  kind: "flow",
                  steps: ["Pom thêm jackson-databind 2.12.0", "starter-json kéo jackson-databind 2.21.4", "Maven so độ gần gốc cây"],
                  ok: ["Thắng: 2.12.0", "Khai báo trực tiếp, độ sâu 1"],
                  bad: ["Bị loại: 2.21.4", "Nằm sâu hơn trong cây"],
                },
                notes: [
                  "Đã chạy trên bản copy của order-service. Lệnh: `./mvnw dependency:tree -Dverbose -Dincludes=com.fasterxml.jackson.core:jackson-databind`. Trích đoạn:",
                ],
                code: `+- com.fasterxml.jackson.core:jackson-databind:jar:2.12.0:compile
|  +- (com.fasterxml.jackson.core:jackson-databind:jar:2.21.4:compile
|      - version managed from 2.21.4; omitted for conflict with 2.12.0)
...`,
                takeaway: "Ghi tay version là ghi đè cả BOM",
              },
              {
                title: "Exclusion: cắt một nhánh transitive",
                diagram: {
                  kind: "pipe",
                  from: "starter-web",
                  via: "exclusion spring-boot-starter-tomcat",
                  to: "Không còn tomcat-embed-core trong cây",
                  skipped: ["spring-boot-starter-tomcat", "tomcat-embed-core", "tomcat-embed-websocket"],
                  skippedLabel: "Bị cắt khỏi cây",
                },
                notes: [
                  "Dùng khi muốn thay Tomcat bằng Jetty hoặc Undertow. Đã kiểm tra: sau khi thêm exclusion này, `dependency:tree -Dincludes=org.apache.tomcat.embed` chỉ còn `tomcat-embed-el` (do thư viện khác kéo vào), không còn `tomcat-embed-core`.",
                ],
                code: `<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
    <exclusions>
        <exclusion>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-tomcat</artifactId>
        </exclusion>
    </exclusions>
</dependency>`,
                takeaway: "Exclusion gỡ một nhánh, không đổi phiên bản",
              },
            ],
            conclusion: "**Kết luận:** thấy lỗi lạ liên quan thư viện thì chạy `dependency:tree -Dverbose`, tìm dòng 'omitted for conflict'. Cách sửa gọn nhất là bỏ version tay để BOM quyết, hoặc đổi một property của BOM.",
          },
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Hai đường kéo cùng thư viện, khác bản, Maven giữ bản gần gốc hơn. Khai báo trực tiếp luôn gần nhất.",
              "Version ghi tay trong dự án Spring Boot ghi đè BOM. Thư viện khác vẫn kỳ vọng bản của BOM, nên dễ vỡ lúc chạy.",
            ],
          },
          trap: {
            title: "Bẫy: 'Maven chọn bản mới nhất'",
            text: "Sai. Maven không chọn bản mới nhất, nó chọn bản **gần gốc cây nhất**. Bản cũ khai báo trực tiếp thắng bản mới nằm sâu trong cây.",
          },
          quiz: {
            question: "pom khai báo trực tiếp `jackson-databind:2.12.0`, trong khi starter-json kéo `2.21.4` và BOM cũng chọn `2.21.4`. Classpath có bản nào?",
            options: ["2.21.4 vì mới hơn", "2.12.0 vì khai báo trực tiếp là gần gốc nhất", "Cả hai", "Build lỗi"],
            answer: 1,
            explain: "Đúng như `dependency:tree -Dverbose` đã in: 2.12.0 được giữ, 2.21.4 bị 'omitted for conflict'. Nearest wins không quan tâm bản nào mới hơn.",
          },
        },
      ],
    },
    {
      id: "lifecycle-and-commands",
      title: "Phần 4: Lifecycle, các lệnh và fat jar",
      intro: [
        "**Lifecycle (vòng đời build) là chuỗi phase (giai đoạn) có thứ tự cố định, giúp Maven thực hiện đủ các bước trước khi tạo hoặc phát hành artifact.**",
        "### Ví dụ: đóng gói ứng dụng",
        "```text\n./mvnw clean package",
        "- `clean` thuộc lifecycle riêng, xoá thư mục `target/`.",
        "- `package` thuộc lifecycle mặc định; Maven chạy các phase trước nó trong cùng lifecycle rồi mới đóng gói.",
        "### Những phase chính của lifecycle mặc định",
        "| Phase | Công việc |\n|---|---|\n| `validate` | Kiểm tra pom hợp lệ |\n| `compile` | Biên dịch `src/main/java` ra `target/classes` |\n| `test` | Chạy unit test (kiểm thử đơn vị) bằng plugin Surefire, mặc định tìm các lớp tên `*Test`, `*Tests`, `Test*` |\n| `package` | Tạo `.jar` hoặc `.war` trong `target/` |\n| `verify` | Kiểm tra sau đóng gói: kiểm tra chất lượng, xác nhận integration test (kiểm thử tích hợp) nếu đã cấu hình Failsafe |\n| `install` | Chép artifact vào kho local (trên máy) `~/.m2/repository` để dự án khác cùng máy dùng |\n| `deploy` | Đẩy artifact lên kho từ xa như Nexus, Artifactory cho cả team |",
        "### Package khác install thế nào?",
        "```text\nmvn clean package\nmvn clean install",
        "| Lệnh | Điểm dừng | Khi nào dùng? |\n|---|---|---|\n| `mvn clean package` | Có jar trong `target/` | Đủ cho ứng dụng Spring Boot đứng một mình |\n| `mvn clean install` | Chạy tiếp `verify`, rồi chép artifact vào `~/.m2/repository` | Khi module khác trên cùng máy cần dùng artifact này |",
        "### Hai cách bỏ test không giống nhau",
        "```text\n./mvnw -DskipTests clean package\n./mvnw -Dmaven.test.skip=true clean package",
        "| Tuỳ chọn | Biên dịch test? | Chạy test? |\n|---|---|---|\n| `-DskipTests` | Có | Không |\n| `-Dmaven.test.skip=true` | Không | Không |",
        "- Chỉ bỏ test khi biết rõ lý do, chẳng hạn test cần Docker nhưng máy build chưa có Docker; đừng biến thành thói quen.",
        "- Bảng bên dưới có log thật của `./mvnw -DskipTests clean package`. Mỗi dòng bắt đầu bằng `---` cho biết plugin và goal đang chạy ở phase tương ứng.",
        "### Bẫy hay gặp",
        "- **Gọi `package` không có nghĩa là chỉ đóng gói.** Các phase trước nó trong lifecycle mặc định cũng chạy.",
        "- **`install` không phải đẩy lên kho cho cả team.** Nó chỉ chép vào kho trên máy; `deploy` mới đẩy lên kho từ xa.",
        "- **`-DskipTests` vẫn biên dịch test.** Muốn bỏ cả hai bước thì tuỳ chọn là `-Dmaven.test.skip=true`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Maven chạy theo lifecycle gồm các phase có thứ tự, gọi phase nào thì chạy cả các phase trước nó trong cùng lifecycle. `clean` thuộc lifecycle riêng và xoá `target/`, còn `package` tạo jar hoặc war trong thư mục đó. `install` chạy tiếp qua `verify` rồi chép artifact vào kho local; `deploy` đưa artifact lên kho từ xa. Với ứng dụng Spring Boot độc lập, tôi thường chỉ cần `package` và không bỏ test nếu không có lý do rõ ràng.",
      ],
      board: {
        title: "Từ mã nguồn tới fat jar",
        highlight: "fat jar",
        chips: ["clean", "package", "surefire", "repackage"],
        cards: [
          {
            title: "Chuỗi plugin của `clean package`",
            diagram: {
              kind: "flow",
              steps: ["clean xoá target/", "resources chép file cấu hình", "compiler biên dịch code", "surefire chạy test", "jar tạo jar thường", "spring-boot repackage"],
              ok: ["BUILD SUCCESS", "target/order-service-0.0.1-SNAPSHOT.jar"],
              bad: ["Test đỏ hoặc lỗi biên dịch", "Dừng ngay, không tạo jar"],
            },
            notes: ["Log thật, đã lược phần ngoài lề. Với `-DskipTests`, surefire vẫn chạy nhưng in 'Tests are skipped.'."],
            code: `--- clean:3.4.1:clean (default-clean) @ order-service ---
--- resources:3.3.1:resources (default-resources) @ order-service ---
--- compiler:3.14.1:compile (default-compile) @ order-service ---
--- resources:3.3.1:testResources (default-testResources) @ order-service ---
--- compiler:3.14.1:testCompile (default-testCompile) @ order-service ---
--- surefire:3.5.6:test (default-test) @ order-service ---
Tests are skipped.
--- jar:3.4.2:jar (default-jar) @ order-service ---
--- spring-boot:3.5.16:repackage (repackage) @ order-service ---
BUILD SUCCESS   Total time: 3.767 s`,
            takeaway: "Gọi một phase là chạy mọi phase trước nó",
          },
          {
            title: "Fat jar do spring-boot-maven-plugin repackage",
            diagram: {
              kind: "pipe",
              from: "jar thường: 70 KB, chỉ có code của bạn",
              via: "spring-boot:repackage",
              to: "fat jar: 71 MB, kèm 88 jar thư viện, chạy bằng java -jar",
              skipped: ["Cài Tomcat riêng", "Chép từng jar vào classpath", "Viết script khởi động"],
              skippedLabel: "Không còn phải làm",
            },
            notes: [
              "Đã chạy `./mvnw -q -DskipTests package`, rồi `ls -la` và `unzip -l`. Jar thường được giữ lại với đuôi `.original`:",
            ],
            code: `-rw-r--r--  71166499  target/order-service-0.0.1-SNAPSHOT.jar
-rw-r--r--     70419  target/order-service-0.0.1-SNAPSHOT.jar.original

Main-Class: org.springframework.boot.loader.launch.JarLauncher
Start-Class: com.shop.orderservice.OrderServiceApplication

org/springframework/boot/loader/launch/JarLauncher.class
BOOT-INF/classes/com/shop/orderservice/...    <- code của bạn
BOOT-INF/classes/application.yml
BOOT-INF/lib/spring-boot-3.5.16.jar
BOOT-INF/lib/tomcat-embed-core-10.1.55.jar
BOOT-INF/lib/postgresql-42.7.11.jar            <- 88 jar trong lib`,
            takeaway: "Fat jar = code + mọi thư viện + launcher",
          },
        ],
        conclusion: "**Kết luận:** `java -jar` chạy `JarLauncher`, nó đọc `BOOT-INF/lib` và gọi `Start-Class` là lớp `main` của bạn. Tomcat nằm sẵn trong jar nên không cần cài gì thêm.",
      },
      cheat: [
        { name: "mvn clean package", one: "Xoá target, build lại, tạo jar trong target/", say: "clean package xoá kết quả build cũ rồi biên dịch, chạy test và đóng gói jar trong target. Không chép vào kho local." },
        { name: "mvn clean install", one: "Như package, thêm chép artifact vào ~/.m2", say: "install chạy tới verify rồi chép artifact vào kho local, để dự án khác trên cùng máy dùng được. Ứng dụng đứng một mình thì package là đủ." },
        { name: "mvn deploy", one: "Đẩy artifact lên kho từ xa (Nexus, Artifactory)", say: "deploy đẩy artifact lên kho từ xa cho cả team. Thường chạy trên CI, không chạy tay." },
        { name: "-DskipTests", one: "Biên dịch test nhưng không chạy", say: "-DskipTests bỏ qua chạy test nhưng vẫn biên dịch test. Chỉ dùng khi có lý do rõ, ví dụ test cần Docker mà máy build không có." },
        { name: "mvn test", one: "Chạy tới phase test, không tạo jar", say: "mvn test dừng ở phase test: biên dịch và chạy unit test bằng surefire, không đóng gói." },
        { name: "mvn spring-boot:run", one: "Chạy ứng dụng ngay từ source", say: "spring-boot:run chạy ứng dụng trực tiếp từ mã nguồn, tiện khi phát triển, không cần tạo jar." },
      ],
      takeaway: {
        lines: [
          "Phase chạy theo thứ tự: validate, compile, test, package, verify, install, deploy. Gọi phase nào là chạy mọi phase trước nó.",
          "`package` tạo jar trong `target/`, `install` chép thêm vào `~/.m2`, `deploy` đẩy lên kho từ xa.",
        ],
      },
      trap: {
        title: "Bẫy: jar tạo ra chưa chắc chạy được",
        text: "Ở bản copy order-service, `java -jar` chạy `JarLauncher` đúng, nhưng ứng dụng báo lỗi vì cấu hình mặc định không có `url` cho DataSource. Jar đóng gói đúng là chuyện khác với cấu hình runtime đúng: cần chạy với profile `dev` và PostgreSQL, Redis đang chạy.",
      },
      quiz: {
        question: "Bạn chạy `mvn package`. Những phase nào đã chạy?",
        options: [
          "Chỉ `package`",
          "Mọi phase từ `validate` tới `package` (gồm compile và test)",
          "`package` rồi `install`",
          "Chỉ compile và package, bỏ qua test",
        ],
        answer: 1,
        explain: "Lifecycle là chuỗi: gọi một phase thì mọi phase trước nó chạy theo, gồm cả `test`. Muốn bỏ test phải thêm `-DskipTests`.",
      },
    },
    {
      id: "maven-wrapper",
      title: "Phần 5: Maven Wrapper (mvnw)",
      intro: [
        "**Maven Wrapper là bộ script đi cùng dự án để tải và chạy đúng phiên bản Maven đã chọn, giúp cả team và CI (hệ thống build tự động) không phải cài Maven riêng.**",
        "### Ví dụ: dùng Maven của dự án thay vì bản cài trên máy",
        "```text\n# macOS, Linux\n./mvnw -v\n\n# Windows\nmvnw.cmd -v",
        "- `mvnw` là script cho macOS, Linux; `mvnw.cmd` dành cho Windows.",
        "- Hai script đi cùng thư mục `.mvn/wrapper`; file `maven-wrapper.properties` trong đó ghi phiên bản Maven cần dùng.",
        "- Lần đầu chạy `./mvnw`, script đọc cấu hình, tải đúng Maven về `~/.m2/wrapper` rồi chạy.",
        "### Vì sao cần cố định phiên bản?",
        "Cùng một `pom.xml` vẫn có thể build khác nhau nếu máy bạn dùng Maven 3.9, đồng nghiệp dùng Maven 3.6, còn CI dùng bản khác. Wrapper cho mọi người dùng chung một phiên bản và người mới không phải tự cài Maven.",
        "| Cách chạy | Phiên bản Maven lấy từ đâu? |\n|---|---|\n| `mvn` | Bản cài trên từng máy, có thể khác nhau |\n| `./mvnw` hoặc `mvnw.cmd` | Cấu hình Wrapper đã lưu trong dự án |",
        "### Đổi phiên bản cho cả team",
        "- Commit `mvnw`, `mvnw.cmd` và `.mvn/wrapper` vào git cùng dự án.",
        "- Khi đổi phiên bản Maven, sửa dòng `distributionUrl` rồi commit để cả team và CI nhận cùng thay đổi.",
        "- Bảng bên dưới có kết quả thật đã rút gọn của `./mvnw -v` trên order-service.",
        "### Bẫy hay gặp",
        "- **Có Wrapper nhưng vẫn gọi `mvn` thì chưa dùng phiên bản của dự án.** Hãy dùng script tương ứng với hệ điều hành.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Maven Wrapper giúp team và CI chạy đúng phiên bản Maven mà dự án quy định. Script đọc `maven-wrapper.properties`, tự tải Maven về `~/.m2/wrapper` rồi chạy nên không cần cài Maven riêng. Tôi commit các script và `.mvn/wrapper` vào git, rồi dùng `./mvnw` trên macOS hoặc Linux, `mvnw.cmd` trên Windows. Đổi phiên bản cho cả team là sửa `distributionUrl` và commit thay đổi đó.",
      ],
      board: {
        title: "Maven Wrapper trong order-service",
        highlight: "Wrapper",
        chips: ["mvnw", "mvnw.cmd", ".mvn/wrapper"],
        cards: [
          {
            title: "Cùng một phiên bản Maven cho cả team",
            diagram: {
              kind: "hub",
              inputs: [
                { label: "Máy dev macOS", mark: "ok" },
                { label: "Máy dev Windows", mark: "ok" },
                { label: "CI server", mark: "ok" },
              ],
              center: "./mvnw",
              rulesTitle: "Cả ba cùng nhận",
              rules: [
                "Cùng **Maven 3.10.0** như ghi trong `maven-wrapper.properties`",
                "Không cần cài Maven trước",
                "Đổi phiên bản bằng một commit",
              ],
            },
            notes: ["Nội dung thật của `.mvn/wrapper/maven-wrapper.properties` và kết quả `./mvnw -v`:"],
            code: `wrapperVersion=3.3.4
distributionType=only-script
distributionUrl=https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.10.0/apache-maven-3.10.0-bin.zip

$ ./mvnw -v
Apache Maven 3.10.0 (c43a36b8d67be7e0805a411bc0898af1a51f5472)
Maven home: ~/.m2/wrapper/dists/apache-maven-3.10.0/dae9a06d
Java version: 21.0.12.1, vendor: Microsoft`,
            takeaway: "Wrapper cố định phiên bản Maven theo dự án",
          },
        ],
        conclusion: "**Kết luận:** luôn dùng `./mvnw`, không dùng `mvn` cài sẵn trên máy, để kết quả build giống nhau ở mọi nơi.",
      },
      takeaway: {
        lines: [
          "`mvnw` tải và dùng đúng phiên bản Maven ghi trong dự án, nên cả team và CI cùng một bản.",
          "Commit `mvnw`, `mvnw.cmd` và `.mvn/wrapper` vào git. Đổi phiên bản Maven là sửa một dòng `distributionUrl`.",
        ],
      },
      quiz: {
        question: "Vì sao nên chạy `./mvnw` thay vì `mvn` đã cài trên máy?",
        options: [
          "`mvnw` build nhanh hơn `mvn`",
          "`mvnw` đảm bảo mọi máy và CI dùng cùng phiên bản Maven theo `maven-wrapper.properties`",
          "`mvn` không chạy được với Spring Boot",
          "`mvnw` bỏ qua test",
        ],
        answer: 1,
        explain: "Giá trị của wrapper là tính nhất quán: phiên bản Maven nằm trong repo, ai chạy cũng giống nhau, không cần cài Maven. Không liên quan tốc độ.",
      },
    },
    {
      id: "build-errors",
      title: "Phần 6: Đọc lỗi build, Gradle và cách trả lời phỏng vấn",
      senior: true,
      intro: [
        "**Đọc lỗi build là tìm thông báo nguyên nhân và plugin đang chạy để sửa đúng bước, thay vì chỉ nhìn dòng build thất bại cuối cùng.**",
        "### Ví dụ: lấy thêm thông tin khi compile lỗi",
        "```text\n./mvnw compile\n./mvnw -e compile\n./mvnw -X compile",
        "- Tìm dòng `[ERROR]` đầu tiên, đọc câu mô tả và tên plugin như `maven-compiler-plugin`, Surefire để biết bước nào hỏng.",
        "- `-e` hiện **stack trace** (chuỗi lời gọi dẫn tới lỗi); `-X` hiện log chi tiết hơn khi cần.",
        "### Ba nhóm lỗi hay gặp",
        "Các lỗi resolve và mức Java bên dưới đã được dựng bằng cách sửa bản copy order-service rồi chạy `./mvnw compile`. Nhóm lỗi thư viện lúc chạy chỉ được giải thích theo cơ chế, chưa dựng lại thành lỗi chạy thật trong bài.",
        "| Thông báo / nhóm lỗi | Xuất hiện khi nào? | Kiểm tra gì? |\n|---|---|---|\n| `Could not resolve dependencies` | Maven tìm hoặc tải artifact | GAV, mạng, quyền truy cập kho |\n| `Source option 5 is no longer supported` | Compiler (bộ biên dịch) xử lý code | Mức Java trong pom và JDK đang chạy |\n| `NoSuchMethodError`, `ClassNotFoundException`, `NoClassDefFoundError` do lệch thư viện | Build thành công nhưng lỗi lúc chạy | Bản thư viện thực sự trên classpath |",
        "### Không resolve được dependency",
        "- **Sai version:** phiên bản khai báo không tồn tại.",
        "- **Sai toạ độ:** `groupId` hoặc `artifactId` bị ghi sai.",
        "- **Không truy cập được kho:** mất mạng hoặc proxy (máy chủ trung gian) chặn kết nối.",
        "- **Kho riêng chưa sẵn sàng:** Nexus chưa được khai báo hoặc tài khoản thiếu quyền.",
        "- **SNAPSHOT chưa có trong kho:** artifact chưa được ai deploy.",
        "### Mức Java quá cũ so với JDK",
        "Lỗi `Source option 5 is no longer supported` thường xuất hiện khi `maven.compiler.source` đặt quá thấp hoặc dự án cũ chưa có `java.version`. Với Boot parent, đặt mức Java đúng rồi chạy bằng JDK tương ứng:",
        "```text\n<properties>\n    <java.version>21</java.version>\n</properties>",
        "### Build thành công nhưng lỗi thư viện lúc chạy",
        "Classpath có thể chứa phiên bản khác bản mà code hoặc thư viện khác đã dùng để biên dịch, gây lỗi thiếu method hoặc class (Phần 3b).",
        "```text\n./mvnw dependency:tree -Dverbose",
        "- Tìm `omitted for conflict` để biết bản nào đã bị loại.",
        "- Bỏ version ghi tay hoặc đưa dependency về bản BOM quản lý để đồng bộ lại bộ thư viện.",
        "### Bẫy hay gặp",
        "- **Cùng số version SNAPSHOT không đảm bảo cùng nội dung.** Bản `-SNAPSHOT` có thể bị deploy đè, khiến mỗi lần build tải nội dung khác và gây cảnh hôm qua chạy, hôm nay hỏng.",
        "- **Release chính thức không nên phụ thuộc SNAPSHOT.** Dùng phiên bản cố định để tránh thư viện thay đổi ngoài dự kiến.",
        "- **Build thành công chưa chứng minh runtime (lúc chạy) đúng.** Lệch phiên bản thư viện có thể chỉ lộ khi ứng dụng chạy.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Khi Maven lỗi, tôi đọc dòng `[ERROR]` đầu tiên và tên plugin để xác định bước hỏng, rồi dùng `-e` hoặc `-X` nếu cần thêm thông tin. Lỗi resolve thì kiểm tra GAV và quyền truy cập kho, lỗi compiler thì kiểm tra mức Java và JDK. Nếu build được nhưng chạy lỗi do lệch thư viện, tôi xem `dependency:tree -Dverbose` rồi bỏ version ghi tay hoặc đưa về BOM. Với release chính thức, tôi tránh dependency SNAPSHOT vì nội dung có thể bị thay đổi dù version giữ nguyên.",
      ],
      board: {
        title: "Ba lỗi build có thật",
        highlight: "lỗi build",
        chips: ["resolve", "compiler", "classpath"],
        cards: [
          {
            title: "Could not resolve dependencies",
            diagram: {
              kind: "flow",
              steps: ["Ghi version 3.5.99 cho starter-web", "./mvnw compile", "Maven hỏi Maven Central"],
              ok: ["Có artifact", "Tải về, build tiếp"],
              bad: ["Không có artifact", "BUILD FAILURE ở bước resolve"],
            },
            notes: ["Đã chạy thật trên bản copy. Sửa bằng cách ghi version đúng hoặc bỏ version để BOM quyết:"],
            code: `Failed to execute goal on project order-service:
  Could not resolve dependencies for project com.shop:order-service:jar:0.0.1-SNAPSHOT
dependency: org.springframework.boot:spring-boot-starter-web:jar:3.5.99 (compile)
  Could not find artifact org.springframework.boot:spring-boot-starter-web:jar:3.5.99
  in central (https://repo.maven.apache.org/maven2)`,
            takeaway: "Đọc dòng 'Could not find artifact': nó nêu đủ GAV",
          },
          {
            title: "Source option 5 is no longer supported",
            diagram: {
              kind: "flow",
              steps: ["pom đặt maven.compiler.source = 1.5", "maven-compiler-plugin gọi javac", "javac của JDK 21 từ chối"],
              ok: ["java.version = 21", "Biên dịch bình thường"],
              bad: ["Source option 5", "COMPILATION ERROR"],
            },
            notes: [
              "Đã chạy thật. Lưu ý: nếu chỉ đổi `java.version` thành `1.5` với Spring Boot parent thì lỗi hơi khác: `Fatal error compiling: error: release version 1.5 not supported`. Cả hai cùng một gốc là mức Java quá cũ so với JDK.",
            ],
            code: `COMPILATION ERROR :
Source option 5 is no longer supported. Use 8 or later.
Failed to execute goal org.apache.maven.plugins:maven-compiler-plugin:3.14.1:compile
(default-compile) on project order-service: Compilation failure`,
            takeaway: "Tên plugin trong lỗi cho biết bước nào hỏng",
          },
        ],
        conclusion: "**Kết luận:** đọc dòng `[ERROR]` đầu tiên, xác định plugin và goal, rồi mới sửa. Lỗi resolve là lỗi về artifact, lỗi compiler là lỗi về mức Java hoặc code, lỗi chạy do hai bản thư viện thì dùng `dependency:tree`.",
      },
      cheat: [
        { name: "Could not resolve dependencies", one: "Maven không tìm được artifact với GAV đã khai", say: "Đầu tiên mình đọc GAV trong thông báo xem sai version hay tên, rồi kiểm tra mạng, proxy và kho riêng, và có phải bản SNAPSHOT chưa ai deploy không." },
        { name: "Source option 5 is no longer supported", one: "Mức Java biên dịch quá cũ so với JDK", say: "Pom đang đặt mức Java quá thấp. Mình đặt java.version đúng và đảm bảo JDK đang chạy là bản tương ứng." },
        { name: "NoSuchMethodError lúc chạy", one: "Hai phiên bản của cùng thư viện, classpath giữ bản không khớp", say: "Mình chạy dependency:tree -Dverbose để tìm omitted for conflict, rồi bỏ version ghi tay để BOM quyết, hoặc thêm exclusion." },
        { name: "SNAPSHOT", one: "Bản đang phát triển, nội dung có thể đổi dù số version giữ nguyên", say: "SNAPSHOT có thể bị deploy đè nên build không lặp lại được. Release dùng bản cố định." },
      ],
      parts: [
        {
          id: "gradle-briefly",
          title: "Phần 6b: Gradle khác gì và khi nào gặp",
          senior: true,
          intro: [
            "**Gradle là công cụ build và quản lý dependency như Maven, nhưng dùng script và task graph (đồ thị các tác vụ cần chạy) để tuỳ biến quy trình build.**",
            "### Ví dụ: chạy build bằng Wrapper của từng công cụ",
            "```text\n# Maven\n./mvnw package\n\n# Gradle\n./gradlew build",
            "- Maven có `mvnw`, Gradle có `gradlew`; cả hai Wrapper đều giúp dùng phiên bản công cụ đã chọn cho dự án.",
            "- Gradle hay gặp ở dự án Kotlin, Android và một số dự án Java mới. Spring Boot hỗ trợ cả hai; trang khởi tạo dự án cho chọn Maven hoặc Gradle.",
            "### Maven và Gradle khác nhau ở đâu?",
            "| Điểm so sánh | Maven | Gradle |\n|---|---|---|\n| Cấu hình | XML khai báo trong `pom.xml` | Script Groovy trong `build.gradle`, hoặc Kotlin DSL (ngôn ngữ cấu hình chuyên dụng) trong `build.gradle.kts` |\n| Cách tổ chức build | Lifecycle cố định, chuẩn hoá, đơn giản và dễ đoán | Task graph tuỳ biến hơn |\n| Độ linh hoạt | Theo quy ước rõ ràng | Script thường ngắn hơn, linh hoạt hơn nhưng dễ viết phức tạp |\n| Tốc độ, nhận định chung | Thường chậm hơn Gradle trong các tình huống tận dụng được tối ưu của Gradle | Thường nhanh hơn nhờ incremental (chỉ build lại phần thay đổi), cache và daemon (tiến trình chạy nền) |\n| Wrapper | `mvnw` | `gradlew` |",
            "So sánh tốc độ là nhận định chung, bài này không đo hiệu năng Maven và Gradle.",
            "### Đi làm và phỏng vấn cần nhớ gì?",
            "- Công ty thường đã chọn sẵn công cụ cho dự án; hiểu khái niệm quan trọng hơn thuộc cú pháp.",
            "- Cả hai đều có dependency, scope, BOM và mục tiêu build lặp lại được; biết một công cụ giúp học công cụ kia nhanh hơn.",
            "- Khi phỏng vấn, chưa cần biết sâu Gradle; cần nói rõ khác biệt chính về cấu hình, quy trình build và Wrapper.",
            "### Bẫy hay gặp",
            "- **Nhận định Gradle thường nhanh hơn không phải số đo của bài này.** Đừng trình bày nó như kết quả benchmark (đo so sánh hiệu năng) đã chạy.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Maven dùng XML và lifecycle cố định nên đơn giản, chuẩn hoá và dễ đoán. Gradle dùng Groovy hoặc Kotlin DSL với task graph linh hoạt hơn, nhưng script cũng dễ phức tạp. Gradle thường build nhanh nhờ incremental, cache và daemon, còn bài này không có số đo so sánh. Spring Boot hỗ trợ cả hai, và các khái niệm dependency, scope, BOM, Wrapper vẫn là nền tảng chung.",
          ],
          takeaway: {
            lines: [
              "Maven: XML, lifecycle cố định, dễ đoán. Gradle: Groovy/Kotlin DSL, build nhanh nhờ cache và incremental, linh hoạt hơn.",
              "Cùng ý tưởng: dependency, scope, BOM, wrapper. Biết một thì học cái kia nhanh.",
            ],
          },
          quiz: {
            question: "Điểm khác chính giữa file cấu hình của Maven và Gradle là gì?",
            options: [
              "Maven dùng XML khai báo, Gradle dùng script Groovy hoặc Kotlin DSL",
              "Maven không có wrapper còn Gradle thì có",
              "Gradle không quản lý dependency",
              "Maven không chạy được test",
            ],
            answer: 0,
            explain: "Maven mô tả dự án bằng XML (`pom.xml`). Gradle dùng script (`build.gradle` hoặc `.kts`). Cả hai đều quản lý dependency và đều có wrapper (`mvnw`, `gradlew`).",
          },
        },
      ],
      takeaway: {
        lines: [
          "Gặp lỗi build: đọc `[ERROR]` đầu tiên, xác định plugin, rồi chọn hướng: artifact, mức Java hay xung đột phiên bản.",
          "Lỗi chạy do hai bản thư viện: `dependency:tree -Dverbose`, tìm 'omitted for conflict'. Tránh phụ thuộc SNAPSHOT cho bản release.",
        ],
      },
      quiz: {
        question: "Build báo `Could not find artifact ...:3.5.99 in central`. Bước điều tra hợp lý đầu tiên là gì?",
        options: [
          "Xoá toàn bộ `~/.m2` rồi build lại",
          "Đọc GAV trong thông báo: version 3.5.99 có tồn tại không, hay gõ sai. Ở dự án Spring Boot thì thường bỏ version để BOM quyết",
          "Tắt test bằng `-DskipTests`",
          "Đổi sang Gradle",
        ],
        answer: 1,
        explain: "Thông báo đã nêu đủ GAV artifact không tìm thấy. Lỗi này xảy ra ở bước resolve, trước cả khi test chạy, nên `-DskipTests` không liên quan. Xoá `~/.m2` hiếm khi cần và tốn thời gian tải lại.",
      },
    },
  ],
  modelAnswer:
    "Em hiểu Maven là công cụ build và quản lý dependency theo quy ước: mọi thứ khai báo trong pom.xml, mỗi artifact có toạ độ groupId, artifactId, version. Dự án Spring Boot kế thừa spring-boot-starter-parent, nên nhờ BOM mà starter không cần ghi version và nâng Spring Boot chỉ sửa một dòng. Về scope, thư viện cần cả lúc biên dịch và chạy thì để compile, driver database thì runtime, thư viện test thì test, provided là môi trường chạy cung cấp sẵn. Dependency được kéo theo transitive nên em dùng dependency:tree để xem, và khi hai đường kéo khác phiên bản thì Maven theo nearest wins, bản khai báo trực tiếp thắng, nên version ghi tay có thể ghi đè BOM. Lifecycle chạy tuần tự validate, compile, test, package, verify, install, deploy. Package tạo jar trong target, install chép thêm vào kho local, và spring-boot-maven-plugin repackage thành fat jar chạy bằng java -jar. Em luôn dùng mvnw để cả team và CI cùng phiên bản Maven. Khi lỗi build em đọc dòng ERROR đầu tiên để biết plugin và bước nào hỏng, còn lỗi lúc chạy như NoSuchMethodError thì em kiểm tra xung đột phiên bản bằng dependency:tree với tham số verbose.",
  cards: [
    { q: "Maven giải quyết hai việc gì?", a: "Quản lý dependency (tải thư viện và các thư viện kéo theo từ Maven Central) và build theo quy ước (cấu trúc thư mục, lifecycle cố định)." },
    { q: "Toạ độ GAV là gì?", a: "groupId (nhóm hoặc tổ chức), artifactId (tên module), version. Ba thứ này định danh duy nhất một artifact. -SNAPSHOT là bản còn thay đổi." },
    { q: "Vì sao starter của Spring Boot không cần ghi version?", a: "Parent spring-boot-starter-parent kế thừa BOM spring-boot-dependencies, trong dependencyManagement đã có phiên bản cho starter và thư viện phổ biến." },
    { q: "dependencies khác dependencyManagement?", a: "dependencies khai báo thư viện thật sự dùng và đưa vào classpath. dependencyManagement chỉ quản lý phiên bản và scope, không thêm gì vào classpath." },
    { q: "Năm scope của dependency?", a: "compile (mặc định, mọi giai đoạn), provided (nơi chạy cung cấp), runtime (chỉ lúc chạy, như driver), test (chỉ test), import (nhập BOM trong dependencyManagement)." },
    { q: "Nearest wins là gì?", a: "Khi cùng thư viện xuất hiện với nhiều phiên bản, Maven giữ bản gần gốc cây hơn. Bản khai báo trực tiếp luôn thắng, không phải bản mới nhất." },
    { q: "Xem cây dependency và xung đột bằng lệnh nào?", a: "./mvnw dependency:tree. Thêm -Dverbose để thấy các bản bị loại ('omitted for conflict'). Dùng exclusion để gỡ một nhánh transitive." },
    { q: "Các phase của lifecycle mặc định?", a: "validate, compile, test, package, verify, install, deploy. Gọi một phase thì mọi phase trước nó chạy theo." },
    { q: "mvn clean package khác install?", a: "package tạo jar trong target/. install chạy thêm tới verify và chép artifact vào ~/.m2 cho dự án khác trên máy dùng. clean xoá target/." },
    { q: "Fat jar của Spring Boot là gì?", a: "spring-boot-maven-plugin repackage jar thường thành jar chứa cả code, BOOT-INF/lib (mọi thư viện) và JarLauncher, chạy bằng java -jar." },
    { q: "Vì sao dùng Maven Wrapper (mvnw)?", a: "Cố định phiên bản Maven theo dự án (maven-wrapper.properties) nên mọi máy và CI build giống nhau, không cần cài Maven. Commit các file wrapper vào git." },
    { q: "Gặp 'Could not resolve dependencies' thì làm gì?", a: "Đọc GAV trong thông báo, kiểm tra version và tên có đúng không, rồi mạng, proxy, kho riêng, và bản SNAPSHOT chưa deploy." },
  ],
};
