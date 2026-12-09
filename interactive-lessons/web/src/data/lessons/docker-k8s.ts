import timeline from "../timelines/docker-k8s.json";
import type { Lesson, Scene } from "../types";

// Docker and Kubernetes for Spring developers. Image sizes, layer caching, JVM flags inside a memory limit, the two kinds of OOM
// and graceful shutdown were run on Docker Desktop 29.2.1 (8 CPUs) with a copy of labs/order-service (Spring Boot 3.5.16, Java 21).
// The Kubernetes YAML was written for the lesson but not applied to a cluster.
export const dockerK8s: Lesson = {
  slug: "docker-k8s",
  crumb: "Docker & Kubernetes",
  videoDir: "/videos/docker-k8s",
  videoVersion: "2030ed70",
  scenes: timeline as Scene[],
  title: "Docker và Kubernetes cho dev Spring",
  subtitle:
    "Container khác VM ở đâu, image và layer, Dockerfile tốt cho Spring Boot (multi-stage, layered jar, JRE nhỏ, user non-root), JVM trong container (MaxRAMPercentage, OOMKilled và OutOfMemoryError, CPU), Pod, Deployment, Service, ConfigMap, Secret, health probe, và graceful shutdown để deploy không lỗi 503.",
  openingQuiz: {
    question: "Container Spring Boot chạy với `-m 512m` và không đặt cờ heap nào. Java 21 cho heap tối đa khoảng bao nhiêu?",
    options: ["512 MB, bằng giới hạn container", "Khoảng 128 MB, tức 25% giới hạn", "Bằng 25% RAM của máy chủ", "Không giới hạn"],
    answer: 1,
    explain:
      "JVM đọc giới hạn của container (UseContainerSupport bật sẵn) và mặc định lấy `MaxRAMPercentage=25`. Đã chạy trong bài: `MaxHeapSize = 134217728` (128 MB) với `-m 512m`. Phần 3 giải thích vì sao nên tăng lên khoảng 75%.",
  },
  roadmap: [
    "Chặng 1: container và VM, image và layer, vì sao thứ tự lệnh trong Dockerfile quyết định cache; Dockerfile tốt cho Spring Boot.",
    "Chặng 2: JVM trong container: heap theo giới hạn, OOMKilled khác OutOfMemoryError, CPU và số thread.",
    "Chặng 3: Kubernetes cho dev: Pod, Deployment, Service, ConfigMap, Secret, rolling update; liveness, readiness, startup probe; graceful shutdown và preStop để deploy không 503.",
  ],
  sections: [
    {
      id: "container-image",
      scene: "container-image",
      title: "Phần 1: Container, image, layer và cache khi build",
      intro: [
        "**Container là một process (tiến trình) chạy từ image, dùng chung kernel (nhân hệ điều hành) của máy chủ, giúp chạy app mà không cần hệ điều hành riêng.**",
        "Bài Nền tảng hệ thống giải thích vì sao cần Kubernetes. Bài này tập trung vào container chạy app Spring và lỗi khi đóng gói, deploy.",
        "### Ví dụ: sửa code làm mất cache dependency",
        "```text\nFROM maven:3.9-eclipse-temurin-21\nWORKDIR /app\nCOPY . .\nRUN mvn -q -DskipTests package",
        "Sửa một dòng Java làm `COPY . .` đổi. Docker chạy lại bước Maven phía sau và tải dependency lại, dù `pom.xml` không đổi.",
        "### Sửa thứ tự lệnh để giữ cache",
        "```text\nFROM maven:3.9-eclipse-temurin-21\nWORKDIR /app\nCOPY pom.xml .\nRUN mvn -q dependency:go-offline\nCOPY src ./src\nRUN mvn -q -DskipTests package",
        "### VM và container",
        "| | VM | Container |\n|---|---|---|\n| Chạy gì | Giả lập cả máy, có kernel riêng và hệ điều hành đầy đủ | Process trên máy chủ, dùng chung kernel |\n| Cô lập | Mạnh hơn | Yếu hơn VM vì chung kernel |\n| Tài nguyên, khởi động | Khởi động từ chục giây đến phút; hệ điều hành tốn vài trăm MB đến vài GB | Khởi động gần bằng thời gian chạy app; nhẹ, chạy được nhiều container trên máy |",
        "Linux cô lập container bằng **namespaces** (không gian tên, giới hạn process thấy cây thư mục, mạng và PID nào) và **cgroups** (nhóm điều khiển, giới hạn CPU và RAM). Container chung kernel với máy chủ nên không nên chạy bằng root (Phần 2).",
        "### Image, container và layer",
        "- **Image** là bản đóng gói chỉ đọc, gồm hệ thống file tối thiểu, JRE, file jar và lệnh khởi động.",
        "- **Container** là một lần chạy image, có thêm lớp ghi được trên cùng. Một image có thể chạy nhiều container.",
        "- **Layer** là lớp trong image. Mỗi lệnh `RUN`, `COPY`, `ADD` tạo layer mới, chỉ chứa thay đổi so với layer dưới.",
        "- Khi build, Docker xét lệnh từ trên xuống. Lệnh giống hệt lần trước và các file nó dùng không đổi thì layer được cache. Từ lệnh đầu tiên đổi trở xuống, mọi layer build lại.",
        "### Sắp xếp lệnh để giữ cache",
        "- Đặt thứ ít đổi, như tải dependency, lên trước.",
        "- Đặt thứ hay đổi, như code, xuống dưới.",
        "- Với `COPY . .` trước Maven, đổi một file làm layer COPY đổi và Maven chạy lại tải dependency dù `pom.xml` không đổi.",
        "- Tách `COPY pom.xml` và tải dependency lên trước giúp sửa code không làm tải lại dependency.",
        "- Thêm `.dockerignore` gồm ít nhất `target` và `.git` để build context không chứa rác, cũng tránh làm `COPY` đổi vì file không liên quan.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Container là process dùng chung kernel của máy chủ, được cô lập bằng namespaces và giới hạn tài nguyên bằng cgroups. Image là gói chỉ đọc; container là lần chạy image với lớp ghi được. Image gồm nhiều layer, Docker cache layer theo lệnh và file đầu vào. Đặt bước ít đổi như tải dependency trước khi copy code để sửa code không làm build lại dependency.",
      ],
      predict: {
        question: "Dockerfile có `COPY . .` rồi mới `RUN mvn package`. Bạn sửa một dòng trong một file Java rồi build lại. Bước tải dependency Maven có được cache không?",
        options: [
          "Có, vì `pom.xml` không đổi",
          "Không: `COPY . .` thấy một file đổi nên layer đó và mọi bước sau, kể cả tải dependency trong `mvn package`, đều chạy lại",
          "Có, Docker tự hiểu Maven",
          "Chỉ khi dùng BuildKit",
        ],
        answer: 1,
        explain: "Cache xét theo từng lệnh. `COPY . .` gom cả code lẫn `pom.xml`, nên code đổi là layer đổi, và `mvn package` sau nó phải tải lại dependency từ đầu. Tách `COPY pom.xml` và bước tải dependency lên trước thì code đổi không đụng tới chúng.",
      },
      widgetTitle: "Cùng một app, hai thứ tự lệnh",
      compare: [
        {
          label: "COPY . . trước",
          code: `FROM maven:3.9-eclipse-temurin-21
WORKDIR /app
COPY . .
RUN mvn -q -DskipTests package
ENTRYPOINT ["java", "-jar", "target/order-service-0.0.1-SNAPSHOT.jar"]`,
          scenarios: [
            {
              ask: "Sửa một dòng code rồi build lại",
              outcome: [
                { text: "`COPY . .` đổi, nên `mvn package` chạy lại từ đầu, tải lại mọi dependency (lần build đầu bước này mất 154,4 giây)", kind: "err" },
              ],
            },
            {
              ask: "Kích thước image",
              outcome: [
                { text: "Đã đo: 1,24 GB trên đĩa, 427 MB nén. Chứa cả JDK, Maven, mã nguồn và 139 MB thư mục `.m2`", kind: "err" },
              ],
            },
            {
              ask: "Chạy bằng user nào",
              outcome: [{ text: "`root`, vì không có lệnh `USER`", kind: "err" }],
            },
          ],
          verdict: "Đơn giản nhưng build chậm, image to, mang theo công cụ build và chạy bằng root vào production.",
        },
        {
          label: "pom.xml trước, code sau",
          code: `FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q -DskipTests package`,
          scenarios: [
            {
              ask: "Sửa một dòng code rồi build lại",
              outcome: [
                { text: "Đã chạy: `COPY pom.xml` và `dependency:go-offline` đều CACHED (lần đầu bước tải mất 295 giây)", kind: "ok" },
                { text: "Chỉ `COPY src` và `mvn package` chạy lại: 31,6 giây", kind: "ok" },
              ],
            },
            {
              ask: "Sửa `pom.xml` (thêm dependency)",
              outcome: [{ text: "Bước tải dependency chạy lại, đúng như mong muốn vì dependency thật sự đổi", kind: "ok" }],
            },
            {
              ask: "Kích thước image",
              outcome: [{ text: "Đây mới là stage build. Phần 2 thêm stage chạy trên JRE để image nhỏ lại", kind: "ok" }],
            },
          ],
          verdict: "Thứ ít đổi ở trên, thứ hay đổi ở dưới: sửa code không làm tải lại dependency.",
        },
      ],
      after: [
        "Một lưu ý nhỏ: thêm file `.dockerignore` (ít nhất `target` và `.git`) để build context không kéo theo rác, và để `COPY` không bị đổi vì những file không liên quan.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["Một file đổi → lệnh COPY chứa nó đổi → mọi layer phía dưới build lại. Nên tải dependency trước, copy code sau."],
      },
      quiz: {
        question: "Container khác VM ở điểm cốt lõi nào?",
        options: [
          "Container có kernel riêng, VM thì không",
          "Container là process dùng chung kernel máy chủ, được cô lập bằng namespaces và giới hạn bằng cgroups; VM có kernel và hệ điều hành riêng",
          "Container chỉ chạy được Java",
          "Không khác, chỉ khác tên",
        ],
        answer: 1,
        explain: "Chung kernel nên container nhẹ và khởi động nhanh, đổi lại cô lập yếu hơn VM.",
      },
    },
    {
      id: "dockerfile-spring",
      scene: "dockerfile-spring",
      title: "Phần 2: Dockerfile tốt cho Spring Boot",
      intro: [
        "**Dockerfile tốt cho Spring Boot tách build (biên dịch, đóng gói) khỏi runtime (môi trường chạy), để image cuối chỉ chứa phần cần chạy và giảm rủi ro chạy app bằng root.**",
        "### Ví dụ: tách stage build và runtime",
        "```text\nFROM maven:3.9-eclipse-temurin-21 AS build\nWORKDIR /app\nCOPY pom.xml .\nRUN mvn -q dependency:go-offline\nCOPY src ./src\nRUN mvn -q -DskipTests package\nFROM eclipse-temurin:21-jre-alpine\nWORKDIR /app\nRUN addgroup -S app && adduser -S app -G app\nCOPY --from=build /app/target/order-service-0.0.1-SNAPSHOT.jar app.jar\nUSER app\nENTRYPOINT [\"java\", \"-jar\", \"app.jar\"]",
        "**Multi-stage build** (build nhiều giai đoạn) dùng một stage có JDK (bộ công cụ phát triển Java) và Maven để build. Stage runtime bắt đầu từ image chỉ có JRE (môi trường chạy Java), nhận đúng phần cần chạy qua `COPY --from=build`.",
        "| | Stage build | Stage runtime |\n|---|---|---|\n| Công việc | Biên dịch và đóng gói | Chạy app |\n| Thành phần | JDK, Maven, mã nguồn | JRE và phần được `COPY --from=build` |\n| Có trong image cuối? | Không, trừ phần được copy sang | Có |",
        "### Bốn việc trong Dockerfile",
        "- **Multi-stage build**: build bằng JDK và Maven, chạy từ image chỉ có JRE.",
        "- **Layered jar** (jar chia lớp): tách jar thành 4 layer theo tần suất thay đổi, thay vì copy cả jar thành một layer (phần sau).",
        "Đã chạy thử: jar của app có kích thước 71 MB; layered jar tránh đưa cả 71 MB vào một layer duy nhất.",
        "- **Base image nhỏ**: dùng `eclipse-temurin:21-jre-alpine` thay cho image JDK đầy đủ.",
        "- **User non-root**: tạo user riêng và đặt `USER app`. Container dùng chung kernel máy chủ; nếu app bị chiếm quyền, root trong container nguy hiểm hơn user thường.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Dockerfile Spring Boot dùng multi-stage build: JDK và Maven chỉ ở stage build, còn stage cuối dùng JRE và chỉ nhận phần cần chạy. Layered jar tách thư viện ít đổi khỏi code hay đổi. Base image JRE nhỏ hơn JDK đầy đủ. Chạy bằng user non-root giảm rủi ro khi app bị chiếm quyền.",
      ],
      board: {
        title: "Multi-stage: build bằng JDK, chạy bằng JRE",
        highlight: "multi-stage",
        chips: ["Đã build và chạy", "Spring Boot 3.5.16, Java 21"],
        cards: [
          {
            title: "Dockerfile đầy đủ",
            diagram: {
              kind: "pipe",
              from: "Stage build: JDK + Maven",
              via: "COPY --from=build",
              to: "Stage chạy: JRE alpine, user app",
              skipped: ["Maven", "JDK", "mã nguồn", ".m2"],
              skippedLabel: "Bỏ lại",
            },
            code: `FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q -DskipTests package \\
 && java -Djarmode=tools -jar target/*.jar extract --layers --launcher --destination /layers

FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S app && adduser -S app -G app
USER app
WORKDIR /app
COPY --from=build /layers/dependencies/ ./
COPY --from=build /layers/spring-boot-loader/ ./
COPY --from=build /layers/snapshot-dependencies/ ./
COPY --from=build /layers/application/ ./
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
EXPOSE 8080
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]`,
            notes: ["Đã chạy: container khởi động, `id` trong container in `uid=100(app)`.", "`ENTRYPOINT` dạng mảng (exec form) để `java` là PID 1 và nhận được SIGTERM (Phần 6)."],
            takeaway: "Image chạy chỉ chứa JRE và app",
          },
          {
            title: "Kích thước đo được",
            diagram: {
              kind: "hub",
              inputs: [
                { label: "Một stage, JDK + Maven: 1,24 GB", mark: "minus" },
                { label: "Multi-stage, JRE alpine: 431 MB", mark: "plus" },
              ],
              center: "Nhỏ hơn khoảng 3 lần",
              rulesTitle: "Số nén (đẩy lên registry)",
              rules: ["Một stage: 427 MB", "Multi-stage: 140 MB", "Image một stage chạy bằng `root`"],
            },
            notes: ["Docker Desktop 29 hiện hai cột: DISK USAGE (đã giải nén) và CONTENT SIZE (nén). Số trên lấy từ `docker image ls`."],
            takeaway: "Bỏ công cụ build ra khỏi image chạy",
          },
        ],
        conclusion: "**Kết luận:** multi-stage giữ công cụ build ở stage đầu, image chạy chỉ có JRE, app, và một user thường.",
      },
      after: [
        "Image JRE alpine vẫn còn 431 MB trên đĩa, phần lớn là JRE và 68 MB thư viện của app. Muốn nhỏ hơn nữa có `jlink` (tự đóng JRE chỉ gồm module cần dùng) hoặc image distroless, nhưng phỏng vấn thường chỉ cần nêu được 4 việc ở trên.",
      ],
      quiz: {
        question: "Vì sao multi-stage build làm image nhỏ đi nhiều?",
        options: [
          "Vì Docker nén mạnh hơn",
          "Vì stage cuối bắt đầu từ image JRE và chỉ copy phần cần chạy; JDK, Maven, mã nguồn, `.m2` ở stage build bị bỏ lại",
          "Vì multi-stage tự xoá log",
          "Vì Spring Boot tự thu nhỏ jar",
        ],
        answer: 1,
        explain: "Chỉ những gì được `COPY --from` sang mới có mặt trong image cuối. Đã đo: 1,24 GB còn 431 MB.",
      },
      parts: [
        {
          id: "layered-jar",
          title: "Layered jar: tách jar theo tần suất thay đổi",
          intro: [
            "**Layered jar chia jar Spring Boot thành các lớp riêng theo tần suất thay đổi, để sửa code không phải đẩy lại toàn bộ thư viện.**",
            "### Ví dụ: thay một dòng code",
            "**Fat jar** là jar chứa code app cùng các thư viện cần chạy. Copy cả jar thành một layer khiến sửa một dòng code cũng phải đẩy và kéo lại cả layer.",
            "Đã chạy thử: jar Spring Boot có kích thước 71 MB; code app chưa tới 1 MB, phần còn lại là thư viện. Copy nguyên jar khiến mỗi lần sửa code tạo layer mới 71 MB.",
            "### Bốn layer trong `layers.idx`",
            "Spring Boot ghi file `layers.idx` trong jar, xếp 4 layer từ ít đổi tới hay đổi:",
            "| Layer | Nội dung |\n|---|---|\n| `dependencies` | Thư viện có version cố định |\n| `spring-boot-loader` | Bộ khởi động Spring Boot |\n| `snapshot-dependencies` | Thư viện bản SNAPSHOT, đổi thường xuyên hơn; app này rỗng |\n| `application` | Class và resource của app |",
            "Đã chạy thử: `dependencies` 68 MB, `spring-boot-loader` 604 KB, `application` 316 KB.",
            "### Tách layer và copy vào image",
            "```text\njava -Djarmode=tools -jar app.jar extract --layers --launcher",
            "Từ Spring Boot 3.3, dùng lệnh trên. Cờ `--launcher` giữ cấu trúc để chạy bằng `JarLauncher`.",
            "- Lệnh cũ `-Djarmode=layertools ... extract` vẫn chạy trên Boot 3.5.16 nhưng in cảnh báo:",
            "```text\nWarning: This command is deprecated. Use '-Djarmode=tools extract --layers --launcher' instead.",
            "- Mỗi layer có một lệnh `COPY` riêng trong Dockerfile, theo đúng thứ tự trên.",
            "```text\nCOPY --from=build /layers/dependencies/ ./\nCOPY --from=build /layers/spring-boot-loader/ ./\nCOPY --from=build /layers/snapshot-dependencies/ ./\nCOPY --from=build /layers/application/ ./",
            "Đoạn này dùng sau khi stage `build` tách jar vào `/layers`, như Dockerfile đầy đủ của phần trước.",
            "- Khi sửa code, ba layer đầu được cache, không cần đẩy lại; chỉ layer `application` được tạo mới. Registry và node dùng lại thư viện giữa các bản build.",
            "Đã chạy thử: sau khi sửa code, `docker history` chỉ ghi dòng `COPY /layers/application/` có thời gian tạo mới, kích thước 410 kB; 68 MB thư viện được dùng lại.",
            "### Bẫy hay gặp",
            "- **Dùng lệnh cũ mà bỏ qua cảnh báo deprecation**: từ Boot 3.3, dùng `jarmode=tools` và `--launcher`; lệnh `jarmode=layertools` vẫn chạy trên Boot 3.5.16 nhưng đã deprecated.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Spring Boot ghi `layers.idx` để chia jar thành dependencies, spring-boot-loader, snapshot-dependencies và application. Các layer ít thay đổi nằm trước, code ứng dụng nằm cuối. Tách layer bằng `java -Djarmode=tools -jar app.jar extract --layers --launcher` rồi copy từng layer riêng trong Dockerfile. Khi sửa code, Docker có thể giữ cache các layer thư viện và chỉ tạo lại layer application.",
          ],
          board: {
            title: "Sửa code chỉ đổi layer nhỏ nhất",
            highlight: "layer nhỏ nhất",
            chips: ["Đã build lại sau khi sửa một file Java"],
            cards: [
              {
                title: "Build lại sau khi sửa code",
                diagram: {
                  kind: "flow",
                  steps: ["COPY dependencies (71,1 MB)", "COPY spring-boot-loader (696 kB)", "COPY snapshot-dependencies", "COPY application (410 kB)"],
                  ok: ["Ba layer đầu", "CACHED, không đẩy lại"],
                  bad: ["Layer application", "Tạo mới 410 kB"],
                },
                notes: ["Số lấy từ `docker history` của image build lại: chỉ dòng `COPY /layers/application/` có thời gian tạo mới."],
                takeaway: "Deploy bản sửa code chỉ đẩy vài trăm KB",
              },
            ],
            conclusion: "**Kết luận:** layered jar cho phép registry và node dùng lại 68 MB thư viện giữa các bản build.",
          },
          quiz: {
            question: "Lệnh nào tách layer của jar trên Spring Boot 3.3 trở lên?",
            options: [
              "`java -jar app.jar --layers`",
              "`java -Djarmode=tools -jar app.jar extract --layers --launcher`",
              "`mvn layers:extract`",
              "`docker layer app.jar`",
            ],
            answer: 1,
            explain: "`jarmode=tools` là cách mới từ Boot 3.3. `jarmode=layertools` vẫn chạy nhưng đã deprecated và in cảnh báo.",
          },
        },
      ],
    },
    {
      id: "jvm-in-container",
      scene: "jvm-in-container",
      title: "Phần 3: JVM trong container: bộ nhớ, CPU và số thread",
      intro: [
        "**Giới hạn tài nguyên của container áp dụng cho toàn process JVM, nên JVM phải tính heap và tác vụ phụ thuộc CPU theo cgroups, không theo tài nguyên máy chủ.**",
        "### Ví dụ: heap trong giới hạn 512 MB",
        "**Heap** (vùng nhớ chứa object) chỉ là một phần bộ nhớ JVM; giới hạn container áp dụng cho toàn process.",
        "Từ Java 10 và Java 8u191, `UseContainerSupport` bật sẵn. JVM đọc giới hạn RAM, CPU từ cgroups. Heap tối đa mặc định là 25% giới hạn (`MaxRAMPercentage=25`).",
        "```text\njava -XX:+PrintFlagsFinal -version | grep MaxHeapSize",
        "Đã chạy thử: lệnh trên trong container Temurin 21 trên Docker có 8 CPU. Không giới hạn: `MaxHeapSize = 2055208960`, khoảng 1960 MB, bằng 25% RAM máy ảo Docker.",
        "Đã chạy thử: `-m 512m` cho `MaxHeapSize = 134217728`, tức 128 MB; heap chỉ dùng một phần tư giới hạn, ba phần tư còn lại không dành cho heap.",
        "Đã chạy thử: `-m 512m -XX:MaxRAMPercentage=75` cho `MaxHeapSize = 402653184`, tức 384 MB.",
        "### Chừa bộ nhớ ngoài heap",
        "Heap không phải toàn bộ bộ nhớ JVM. Phần ngoài heap gồm:",
        "- **Metaspace** (vùng chứa thông tin class).",
        "- **Thread stack** (ngăn xếp của thread), thường 1 MB mỗi thread.",
        "- **Code cache** (vùng lưu mã máy) của JIT, bộ biên dịch khi chạy.",
        "- **Direct buffer** (bộ đệm ngoài heap) của Netty và NIO.",
        "- Bộ nhớ của **GC** (bộ thu gom rác).",
        "- Chọn 75% thay vì 100% vì heap bằng toàn bộ giới hạn khiến tổng bộ nhớ JVM vượt giới hạn và container bị kill.",
        "- Dùng `-XX:MaxRAMPercentage` thay vì `-Xmx` cố định để heap tự đổi theo giới hạn YAML, không cần build lại image. Đặt qua `JAVA_TOOL_OPTIONS` như Dockerfile Phần 2.",
        "Đã chạy thử: order-service với `-m 512m` và 75% khởi động sau 18,6 giây; `docker stats` báo `269.9MiB / 512MiB`.",
        "### CPU giới hạn và số thread",
        "Đã chạy thử: `--cpus=1.5` tương ứng Kubernetes `limits.cpu: 1500m`, làm `Runtime.availableProcessors()` trả về 2 do làm tròn lên. Không giới hạn, máy Docker có 8 CPU trả về 8.",
        "- Số CPU ảnh hưởng số thread GC và lựa chọn GC. JVM coi máy là không phải server khi dưới 2 CPU hoặc dưới khoảng 1792 MB RAM.",
        "Đã chạy thử: với `-m 512m`, JVM chọn `SerialGC`, chỉ dùng một thread GC. Với `--cpus=2 -m 2g`, JVM chọn `G1`.",
        "- `parallelStream()` và `CompletableFuture.supplyAsync()` không truyền executor dùng chung `ForkJoinPool`, kích thước pool phụ thuộc CPU.",
        "- Code và thư viện có thể tự tính kích thước thread pool từ số CPU.",
        "- `-XX:ActiveProcessorCount=N` ép số CPU JVM nhìn thấy. Thread pool Tomcat mặc định tối đa 200, không phụ thuộc số CPU.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> JVM bật `UseContainerSupport` mặc định từ Java 10 và Java 8u191, nên đọc giới hạn CPU, RAM từ cgroups. Heap tối đa mặc định là 25% giới hạn; thường đặt `MaxRAMPercentage=75` để chừa chỗ cho metaspace, thread stack, code cache, direct buffer và GC. Giới hạn CPU ảnh hưởng `availableProcessors()`, loại GC, thread GC và ForkJoinPool chung. `ActiveProcessorCount` điều chỉnh CPU JVM nhìn thấy, còn thread pool Tomcat không phụ thuộc số CPU.",
      ],
      drill: {
        choices: ["Tăng MaxRAMPercentage", "Tăng giới hạn bộ nhớ container", "Sửa code giữ object", "Đặt ActiveProcessorCount hoặc tăng CPU"],
        items: [
          { q: "Container 1 GB, heap dùng 250 MB thì GC chạy liên tục, `docker stats` mới 400 MB", a: "Tăng MaxRAMPercentage", why: "Heap đang bị giới hạn ở 25% mặc định trong khi container còn dư. Tăng lên khoảng 75%." },
          { q: "Heap 75% đã đủ lớn nhưng app vẫn ném `OutOfMemoryError: Java heap space` dần dần sau vài giờ, heap dump đầy một Map cache", a: "Sửa code giữ object", why: "Rò rỉ bộ nhớ: tăng heap chỉ làm lỗi đến muộn hơn." },
          { q: "Container bị `OOMKilled` dù heap mới dùng một nửa, app mở rất nhiều thread và dùng nhiều direct buffer", a: "Tăng giới hạn bộ nhớ container", why: "Phần ngoài heap đã vượt giới hạn. Tăng giới hạn (hoặc giảm số thread, giảm buffer), không phải tăng heap." },
          { q: "`parallelStream()` chỉ chạy trên 1 thread worker trong container `--cpus=1`", a: "Đặt ActiveProcessorCount hoặc tăng CPU", why: "Pool chung dựa vào `availableProcessors()`, ở đây là 1." },
        ],
        summary: "Heap nhỏ so với container thì tăng phần trăm. Phần ngoài heap vượt thì tăng giới hạn. Rò rỉ thì sửa code.",
      },
      takeaway: {
        lines: [
          "JVM đọc giới hạn của container; heap mặc định 25%, nên đặt `-XX:MaxRAMPercentage=75` để chừa chỗ cho phần ngoài heap.",
          "Giới hạn CPU đổi `availableProcessors()`, kéo theo loại GC, số thread GC và ForkJoinPool chung.",
        ],
      },
      quiz: {
        question: "Vì sao không đặt heap bằng đúng giới hạn bộ nhớ của container?",
        options: [
          "Vì JVM không cho phép",
          "Vì JVM còn dùng bộ nhớ ngoài heap (metaspace, thread stack, code cache, direct buffer); tổng sẽ vượt giới hạn và container bị kill",
          "Vì heap lớn làm khởi động chậm",
          "Vì Docker tính bộ nhớ gấp đôi",
        ],
        answer: 1,
        explain: "Giới hạn của container áp lên cả process, không chỉ heap. Chừa khoảng 25% cho phần ngoài heap là mức thường dùng.",
      },
      parts: [
        {
          id: "oom-kinds",
          title: "OOMKilled khác OutOfMemoryError",
          intro: [
            "**`OutOfMemoryError` do JVM ném khi bộ nhớ do JVM quản lý chạm trần; `OOMKilled` do kernel giết process khi toàn process vượt giới hạn cgroup.**",
            "### Ví dụ: Pod báo `OOMKilled`, log không có `OutOfMemoryError`",
            "**Swap** (bộ nhớ hoán đổi) là phần bộ nhớ dùng thêm ngoài RAM. Cờ `--memory-swap` kiểm soát phần này trong lần chạy thử.",
            "Đã chạy thử: cùng chương trình cấp phát 10 MB mỗi lần rồi giữ lại, trong container `-m 256m --memory-swap 256m`.",
            "Đã chạy thử: `-XX:MaxRAMPercentage=75` cho heap tối đa 185 MB, log `Exception in thread \"main\" java.lang.OutOfMemoryError: Java heap space`, trạng thái `exit=1 OOMKilled=false`.",
            "Đã chạy thử: `-Xmx1g` đặt heap lớn hơn container, log tới `allocated MB=100` rồi im lặng, trạng thái `exit=137 OOMKilled=true`.",
            "### Hai kiểu hết bộ nhớ",
            "| | `OutOfMemoryError` | `OOMKilled` |\n|---|---|---|\n| Bên gây ra | JVM ném lỗi | Kernel gửi SIGKILL |\n| Giới hạn bị chạm | Heap hoặc metaspace do JVM đặt | Bộ nhớ toàn process theo cgroup |\n| Chẩn đoán | Có stack trace, có thể bật heap dump | Không kịp in log JVM hay heap dump |\n| Process | Có thể vẫn sống | Đã bị giết, mã thoát 137 |",
            "- **`OutOfMemoryError`**: JVM ném khi heap hoặc metaspace chạm trần JVM tự đặt. Có stack trace, có thể bật `-XX:+HeapDumpOnOutOfMemoryError` để lấy heap dump. Process có thể vẫn sống.",
            "- **`OOMKilled`**: kernel gửi SIGKILL vì cả process vượt giới hạn cgroup. JVM không kịp in log hay heap dump. Mã thoát 137 bằng 128 + 9, ứng với SIGKILL.",
            "### Khác biệt swap và bẫy `-Xmx`",
            "Đã chạy thử: lần đầu không đặt `--memory-swap`, Docker Desktop cấp thêm swap nên process cấp phát tới 400 MB mới bị giết.",
            "- Kubernetes mặc định không dùng swap, nên process bị kill ngay khi vượt giới hạn.",
            "- **`-Xmx` lớn hơn limit**: copy `-Xmx1g` từ máy dev vào Deployment có `limits.memory: 512Mi` khiến JVM nghĩ heap có 1 GB, không GC sớm và kernel giết process với mã 137, không có dấu vết trong log. Dùng `MaxRAMPercentage` để heap đi theo limit.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> `OutOfMemoryError` là JVM báo heap hoặc metaspace chạm trần do JVM đặt; thường có stack trace và có thể tạo heap dump. `OOMKilled` là kernel gửi SIGKILL khi toàn process vượt limit cgroup. Trạng thái này thường không có log JVM và mã thoát là 137. `-Xmx` lớn hơn limit có thể khiến kernel giết process trước khi heap chạm trần.",
          ],
          trap: {
            title: "Bẫy: -Xmx cố định lớn hơn giới hạn",
            text: "Copy `-Xmx1g` từ máy dev vào Deployment có `limits.memory: 512Mi`. JVM tưởng mình có 1 GB, không GC sớm, và bị kernel giết với mã 137 mà không để lại dấu vết nào trong log. Dùng `MaxRAMPercentage` để heap luôn đi theo giới hạn.",
          },
          quiz: {
            question: "Pod restart, trạng thái trước đó là `OOMKilled` với exit code 137, log không có stack trace. Kết luận đúng?",
            options: [
              "JVM ném OutOfMemoryError nhưng log bị mất",
              "Kernel giết process vì tổng bộ nhớ vượt giới hạn container; thường do heap đặt quá lớn so với giới hạn hoặc phần ngoài heap quá lớn",
              "Liveness probe fail",
              "Image hỏng",
            ],
            answer: 1,
            explain: "137 là SIGKILL. OutOfMemoryError do JVM ném thì có stack trace và exit code thường là 1.",
          },
        },
      ],
    },
    {
      id: "k8s-basics",
      scene: "k8s-basics",
      title: "Phần 4: Kubernetes cho dev: Pod, Deployment, Service, ConfigMap, Secret",
      intro: [
        "**Kubernetes chạy image trên cluster, giữ số Pod mong muốn và cung cấp địa chỉ ổn định, cấu hình cùng quy tắc tài nguyên cho app.**",
        "### Ví dụ: order-service có ba bản chạy",
        "```text\napiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: order-service\nspec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: order-service\n  template:\n    metadata:\n      labels:\n        app: order-service\n    spec:\n      containers:\n        - name: app\n          image: registry.example.com/order-service:1.4.2",
        "YAML này là ví dụ cho bài học, chưa apply lên cluster. Deployment yêu cầu ba bản chạy của cùng image.",
        "### Năm đối tượng cần nắm",
        "- **Pod** là đơn vị nhỏ nhất, chứa một hoặc vài container chạy chung và dùng chung IP. Pod chết thì tạo Pod mới với IP mới; không sửa Pod cũ.",
        "- **Deployment** khai báo số bản và image. Qua ReplicaSet, nó giữ đúng số Pod và lo rolling update khi đổi image.",
        "- **Service** cấp tên DNS và IP ổn định cho nhóm Pod được chọn theo label. Pod đổi IP, client vẫn gọi `http://order-service`. Service chỉ chuyển request tới Pod ready (Phần 5).",
        "- **ConfigMap** chứa cấu hình không bí mật, đưa vào Pod dưới dạng biến môi trường hoặc file. Spring Boot relaxed binding đổi `SPRING_PROFILES_ACTIVE` thành `spring.profiles.active`.",
        "- **Secret** dành cho mật khẩu, token. Mặc định Secret chỉ mã hoá base64, không phải mã hoá thật. Có thể bật mã hoá etcd, giới hạn RBAC hoặc dùng Vault, External Secrets.",
        "| | ConfigMap | Secret |\n|---|---|---|\n| Nội dung | Cấu hình không bí mật | Mật khẩu, token |\n| Đưa vào Pod | Biến môi trường hoặc file | Biến môi trường hoặc file |\n| Bảo vệ bí mật | Không dành cho dữ liệu nhạy cảm | Base64 không phải mã hoá thật; cần mã hoá etcd, giới hạn RBAC hoặc Vault, External Secrets |",
        "### Rolling update: thay dần Pod cũ",
        "- **Rolling update** (cập nhật cuốn chiếu): đổi `image` trong Deployment, Kubernetes tạo Pod mới, chờ Pod ready rồi tắt Pod cũ theo từng đợt.",
        "- `maxSurge` là số Pod được tạo thêm trên `replicas`.",
        "- `maxUnavailable` là số Pod được phép thiếu. Đặt `maxUnavailable: 0` để luôn đủ số Pod phục vụ trong lúc deploy.",
        "- Nếu bản mới lỗi, chạy `kubectl rollout undo deployment/order-service` để hoàn tác.",
        "### Requests và limits",
        "| | `requests` | `limits` |\n|---|---|---|\n| Ý nghĩa | Phần tài nguyên được đảm bảo | Mức trần |\n| Kubernetes dùng để | Scheduler chọn node đủ tài nguyên | Khống chế tài nguyên process dùng |\n| Vượt giới hạn | Không phải mức trần sử dụng | Vượt RAM: `OOMKilled`; vượt CPU: throttle, không giết process |",
        "- **Throttle** (bóp tốc độ CPU) có thể làm tăng độ trễ. Nhiều đội đặt memory request bằng limit, chỉ đặt CPU request và bỏ CPU limit để tránh tình trạng này.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Pod chạy một hoặc vài container chung IP, và Pod mới có thể nhận IP khác khi Pod cũ chết. Deployment giữ số bản mong muốn và cập nhật dần image; Service cung cấp địa chỉ ổn định tới Pod ready. ConfigMap lưu cấu hình không bí mật, Secret lưu dữ liệu nhạy cảm nhưng mặc định chỉ base64. Requests giúp scheduler xếp Pod, còn limits là trần RAM và CPU.",
      ],
      board: {
        title: "Một Deployment cho order-service",
        highlight: "Deployment",
        chips: ["YAML viết cho bài học, chưa apply lên cluster"],
        cards: [
          {
            title: "Deployment, Service, ConfigMap",
            diagram: {
              kind: "hub",
              inputs: [{ label: "Pod 1" }, { label: "Pod 2" }, { label: "Pod 3" }],
              center: "Service order-service",
              rulesTitle: "Service làm gì",
              rules: ["Chọn Pod theo label `app: order-service`", "Chỉ gửi request tới Pod ready", "Một tên DNS ổn định"],
            },
            code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: order-service
spec:
  replicas: 3
  selector:
    matchLabels:
      app: order-service
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: order-service
    spec:
      containers:
        - name: app
          image: registry.example.com/order-service:1.4.2
          ports:
            - containerPort: 8080
          envFrom:
            - configMapRef:
                name: order-service-config
            - secretRef:
                name: order-service-secret
          resources:
            requests:
              cpu: "500m"
              memory: "768Mi"
            limits:
              memory: "768Mi"
---
apiVersion: v1
kind: Service
metadata:
  name: order-service
spec:
  selector:
    app: order-service
  ports:
    - port: 80
      targetPort: 8080
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: order-service-config
data:
  SPRING_PROFILES_ACTIVE: prod`,
            notes: ["Không có cluster trong lúc soạn bài, YAML này chưa được apply.", "Probe và graceful shutdown được thêm ở Phần 5 và Phần 6."],
            takeaway: "Deployment giữ số Pod, Service giữ địa chỉ",
          },
        ],
        conclusion: "**Kết luận:** Deployment lo số Pod và rolling update, Service lo địa chỉ ổn định, ConfigMap và Secret tách cấu hình khỏi image.",
      },
      cheat: [
        { name: "Pod", one: "Đơn vị chạy nhỏ nhất, dùng xong vứt", say: "Pod là một hoặc vài container chung IP. Pod chết thì Deployment tạo Pod mới với IP mới, không ai sửa Pod cũ." },
        { name: "Deployment", one: "Giữ đúng số Pod, lo rolling update", say: "Em khai báo số bản và image, Deployment qua ReplicaSet giữ đúng số Pod và thay dần Pod cũ bằng Pod mới khi đổi image." },
        { name: "Service", one: "Tên DNS ổn định trước nhóm Pod ready", say: "Service chọn Pod theo label và chỉ chuyển request tới Pod đang ready, nên client không cần biết IP của Pod." },
        { name: "Secret", one: "Mặc định chỉ base64", say: "Secret chỉ là base64, nên cần bật mã hoá etcd, giới hạn RBAC hoặc dùng Vault, External Secrets cho dữ liệu nhạy cảm." },
        { name: "requests và limits", one: "Đảm bảo và trần", say: "Request để scheduler xếp Pod, limit là trần. Vượt RAM thì OOMKilled, vượt CPU thì bị throttle chứ không bị giết." },
      ],
      quiz: {
        question: "Rolling update với `maxSurge: 1, maxUnavailable: 0` và `replicas: 3` diễn ra thế nào?",
        options: [
          "Tắt cả 3 Pod cũ rồi tạo 3 Pod mới",
          "Tạo thêm 1 Pod mới, chờ nó ready, tắt 1 Pod cũ, lặp lại; lúc nào cũng có ít nhất 3 Pod sẵn sàng",
          "Tạo 3 Pod mới cùng lúc rồi tắt 3 Pod cũ",
          "Không deploy được vì maxUnavailable bằng 0",
        ],
        answer: 1,
        explain: "maxUnavailable 0 nghĩa là không được thiếu Pod nào, nên phải tạo thêm (maxSurge 1) và chờ Pod mới ready trước khi tắt Pod cũ.",
      },
    },
    {
      id: "health-probes",
      scene: "health-probes",
      title: "Phần 5: Liveness, readiness, startup probe với Spring Boot Actuator",
      intro: [
        "**Liveness, readiness và startup probe cho Kubernetes biết khi nào cần restart app, nhận traffic hoặc chờ app khởi động.**",
        "Bài Nền tảng hệ thống giới thiệu ba probe. Phần này nối chúng với Spring Boot Actuator và chỉ ra cấu hình có thể làm sập hệ thống.",
        "### Ví dụ: ba probe dùng hai health group",
        "```text\nmanagement.endpoint.health.probes.enabled=true",
        "```text\nstartupProbe:\n  httpGet:\n    path: /actuator/health/liveness\n    port: 8080\n  periodSeconds: 5\n  failureThreshold: 24\nlivenessProbe:\n  httpGet:\n    path: /actuator/health/liveness\n    port: 8080\n  periodSeconds: 10\n  failureThreshold: 3\nreadinessProbe:\n  httpGet:\n    path: /actuator/health/readiness\n    port: 8080\n  periodSeconds: 5\n  failureThreshold: 2",
        "Đây là cấu hình cho container trong Pod, chưa apply lên cluster.",
        "Spring Boot Actuator có hai **health group** (nhóm kiểm tra sức khoẻ) `/actuator/health/liveness` và `/actuator/health/readiness`.",
        "- Hai group tự bật khi app phát hiện đang chạy trên Kubernetes. Cũng có thể bật bằng `management.endpoint.health.probes.enabled=true`; order-service đã bật.",
        "Đã chạy thử: trong container, cả hai endpoint trả JSON `{\"status\":\"UP\"}`.",
        "### Liveness và readiness",
        "Hai health group mặc định không kiểm tra database hay Redis:",
        "- **liveness** phản ánh `LivenessState`: `CORRECT` hoặc `BROKEN` khi trạng thái bên trong app hỏng và không tự hồi phục.",
        "- **readiness** phản ánh `ReadinessState`: `ACCEPTING_TRAFFIC` khi app khởi động xong, `REFUSING_TRAFFIC` khi app đang tắt.",
        "- Health tổng `/actuator/health` có `db` và `redis`; không dùng group này làm liveness.",
        "### Startup probe cho app khởi động chậm",
        "Startup probe dành cho app khởi động chậm. App lớn có thể mất cả phút.",
        "Đã chạy thử: order-service khởi động mất 18,6 giây trong container 512 MB.",
        "- Khi startup probe chưa thành công, liveness và readiness chưa chạy. Vì vậy liveness không restart nhầm Pod đang khởi động.",
        "- `failureThreshold x periodSeconds` là thời gian tối đa cho phép khởi động.",
        "| Probe | Câu hỏi | Khi thất bại |\n|---|---|---|\n| Liveness (khả năng sống) | App có cần restart không? | Restart container khi đủ số lần fail |\n| Readiness (sẵn sàng nhận request) | App có nên nhận traffic không? | Rút khỏi Service, không restart |\n| Startup (khởi động) | App đã khởi động xong chưa? | Tiếp tục chờ trong thời gian cấu hình; liveness và readiness chưa chạy |",
        "### Bẫy hay gặp",
        "- **Đưa database vào liveness**: database chậm 30 giây có thể làm liveness của mọi Pod cùng fail và Kubernetes restart tất cả. Restart không chữa database; mỗi Pod mở connection pool mới, tăng tải lên database yếu và có thể khiến không Pod nào phục vụ.",
        "- **Readiness phụ thuộc database dùng chung**: database chậm khiến mọi Pod bị rút khỏi Service, người dùng nhận 503 thay vì lỗi có kiểm soát từ app.",
        "- **Restart không chữa được dependency bên ngoài**: lỗi phụ thuộc nên xử lý trong app bằng timeout (thời gian chờ tối đa), circuit breaker (ngắt gọi tạm thời khi phụ thuộc lỗi) và trả lỗi có kiểm soát.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Liveness cho biết app có cần restart không, readiness cho biết app có thể nhận traffic không. Startup probe trì hoãn hai probe kia trong lúc app khởi động chậm. Actuator cung cấp health group riêng cho liveness và readiness, mặc định không kiểm tra database hay Redis. Không đưa dependency dùng chung vào liveness vì lỗi dependency có thể làm restart đồng loạt các Pod mà không khắc phục được nguyên nhân.",
      ],
      board: {
        title: "Ba probe trỏ vào đâu",
        highlight: "Ba probe",
        chips: ["YAML chưa apply lên cluster"],
        cards: [
          {
            title: "Cấu hình probe",
            diagram: {
              kind: "flow",
              steps: ["startupProbe: tối đa 24 x 5s = 120s", "livenessProbe: /actuator/health/liveness", "readinessProbe: /actuator/health/readiness"],
              ok: ["Readiness fail", "Bỏ khỏi Service, không restart"],
              bad: ["Liveness fail 3 lần", "Restart container"],
              neutral: true,
            },
            code: `startupProbe:
  httpGet:
    path: /actuator/health/liveness
    port: 8080
  periodSeconds: 5
  failureThreshold: 24
livenessProbe:
  httpGet:
    path: /actuator/health/liveness
    port: 8080
  periodSeconds: 10
  failureThreshold: 3
readinessProbe:
  httpGet:
    path: /actuator/health/readiness
    port: 8080
  periodSeconds: 5
  failureThreshold: 2`,
            notes: ["Startup probe dùng lại endpoint liveness, chỉ khác thời gian chờ."],
            takeaway: "Liveness hỏi \"có cần restart không\", readiness hỏi \"có nên nhận request không\"",
          },
        ],
        conclusion: "**Kết luận:** liveness chỉ kiểm tra chính app; phụ thuộc bên ngoài không bao giờ là lý do để restart.",
      },
      trap: {
        title: "Bẫy: liveness kiểm tra database làm restart dây chuyền",
        text: "Thêm `db` vào group liveness (`management.endpoint.health.group.liveness.include=livenessState,db`). Database chậm 30 giây, liveness của **mọi** Pod cùng fail, Kubernetes restart tất cả cùng lúc. Restart không chữa được database, mà còn làm mỗi Pod mới mở lại connection pool, dồn thêm tải lên database đang yếu, và hệ thống không có Pod nào phục vụ. Ngay cả readiness cũng cần cân nhắc: database dùng chung chậm thì mọi Pod cùng bị rút khỏi Service, người dùng nhận 503 thay vì một lỗi rõ ràng từ app. Lỗi phụ thuộc nên xử lý trong app bằng timeout, circuit breaker và trả lỗi có kiểm soát.",
      },
      quiz: {
        question: "Vì sao không nên cho liveness probe kiểm tra kết nối database?",
        options: [
          "Vì liveness không gọi được HTTP",
          "Vì database lỗi làm liveness của mọi Pod cùng fail, Kubernetes restart tất cả, không chữa được database mà còn dồn thêm tải và mất hết Pod phục vụ",
          "Vì kiểm tra database tốn tiền",
          "Vì Actuator không hỗ trợ",
        ],
        answer: 1,
        explain: "Liveness chỉ nên fail khi chính app hỏng và restart giúp được. Phụ thuộc bên ngoài lỗi thì restart không giúp gì.",
      },
    },
    {
      id: "graceful-shutdown",
      scene: "graceful-shutdown",
      senior: true,
      title: "Phần 6: Graceful shutdown và lỗi 503 khi deploy",
      intro: [
        "**Graceful shutdown để Pod cũ hoàn tất request đang chạy trước khi dừng, nhưng cần đủ thời gian chờ để tránh bị SIGKILL.**",
        "### Ví dụ: dừng Pod khi request còn chạy",
        "Rolling update đã chờ Pod mới ready nhưng deploy vẫn có thể lỗi ở phía Pod cũ đang tắt.",
        "```text\nserver.shutdown=graceful\nspring.lifecycle.timeout-per-shutdown-phase=30s",
        "- Kubernetes bắt đầu tính `terminationGracePeriodSeconds` trước khi chạy **preStop hook** (tác vụ trước khi dừng). Sau hook, kubelet gửi **SIGTERM** (tín hiệu yêu cầu kết thúc); app chỉ còn thời gian còn lại trong cùng ngân sách.",
        "- `terminationGracePeriodSeconds` mặc định 30 giây, gồm cả preStop và thời gian app dừng. Hết ngân sách, Kubernetes gửi **SIGKILL** (tín hiệu buộc dừng).",
        "- `docker stop` cũng gửi SIGTERM rồi SIGKILL nếu hết hạn; thời gian chờ mặc định là 10 giây.",
        "Spring Boot nhận `SIGTERM` và chạy shutdown hook. Với `server.shutdown=graceful`, web server ngừng nhận kết nối mới nhưng chờ request đang chạy xong, tối đa `spring.lifecycle.timeout-per-shutdown-phase` (mặc định 30 giây).",
        "- Spring Boot 3.4 trở lên bật graceful mặc định. Bản cũ cần đặt `server.shutdown=graceful`.",
        "Đã chạy thử: order-service Boot 3.5.16 không đặt thêm cấu hình, gửi request mất 8 giây rồi gọi `docker stop -t 30` sau 2 giây.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Khi Pod dừng, Kubernetes tính `terminationGracePeriodSeconds` từ trước preStop, chạy hook rồi gửi SIGTERM; app dùng phần thời gian còn lại trước khi bị SIGKILL. Spring Boot graceful shutdown ngừng nhận kết nối mới và chờ request đang chạy, tối đa `spring.lifecycle.timeout-per-shutdown-phase`. Graceful bật mặc định từ Spring Boot 3.4; bản cũ cần bật `server.shutdown=graceful`. Ngân sách Kubernetes phải đủ cho preStop, thời gian graceful và một chút dư.",
      ],
      board: {
        title: "Request đang chạy có kịp xong không",
        highlight: "kịp xong",
        chips: ["Đã chạy với docker stop", "Log thật"],
        cards: [
          {
            title: "Graceful (mặc định Boot 3.4+)",
            diagram: {
              kind: "flow",
              steps: ["15:21:21 slow request started", "15:21:23 SIGTERM: Commencing graceful shutdown", "15:21:29 slow request finished"],
              ok: ["Graceful shutdown complete", "curl: HTTP 200 sau 8,29s"],
              bad: ["Kết nối mới trong lúc chờ", "Connection refused"],
            },
            code: `INFO ... SlowController : slow request started, will take 8000 ms
INFO ... GracefulShutdown : Commencing graceful shutdown. Waiting for active requests to complete
INFO ... SlowController : slow request finished
INFO ... GracefulShutdown : Graceful shutdown complete
INFO ... HikariDataSource : HikariPool-1 - Shutdown initiated...
INFO ... HikariDataSource : HikariPool-1 - Shutdown completed.`,
            notes: ["Container thoát với mã 143 (128 + 15, SIGTERM). Request mới gửi trong lúc chờ bị `Connection refused`."],
            takeaway: "Request đang chạy được làm xong rồi mới đóng connection pool",
          },
          {
            title: "Immediate hoặc hết thời gian chờ",
            diagram: {
              kind: "flow",
              steps: ["SIGTERM khi request còn chạy"],
              ok: ["server.shutdown=immediate", "curl: HTTP 000 sau 2,18s"],
              bad: ["timeout-per-shutdown-phase=3s", "Graceful shutdown aborted, HTTP 000"],
            },
            notes: [
              "Với 3s, log in `Graceful shutdown aborted with one or more requests still active`.",
              "Lần chạy đầu, container trên máy soạn bài có StopTimeout 1 giây: Docker gửi SIGKILL khi request còn chạy, mã thoát 137, curl nhận HTTP 000. Đó chính là điều xảy ra khi `terminationGracePeriodSeconds` ngắn hơn thời gian cần để xong việc.",
            ],
            takeaway: "Thời gian chờ ngắn hơn request thì request vẫn bị cắt",
          },
        ],
        conclusion: "**Kết luận:** graceful shutdown cho request đang chạy làm xong, miễn là cả timeout của Spring lẫn thời gian chờ của Kubernetes đủ dài.",
      },
      after: [
        "Quan hệ giữa các con số: `terminationGracePeriodSeconds` phải lớn hơn tổng thời gian preStop (phần sau) cộng `timeout-per-shutdown-phase`, nếu không Kubernetes sẽ SIGKILL giữa chừng.",
        "Graceful shutdown chỉ lo request **đã vào**. Nó không giải quyết request **mới** vẫn bị gửi tới Pod đang tắt. Đó là phần tiếp theo.",
      ],
      quiz: {
        question: "Boot 3.5, `server.shutdown` để mặc định, `terminationGracePeriodSeconds: 30`. Một request mất 8 giây đang chạy thì Pod nhận SIGTERM. Điều gì xảy ra?",
        options: [
          "Request bị cắt ngay",
          "Tomcat ngừng nhận kết nối mới, chờ request chạy xong rồi mới đóng context; request trả 200",
          "Kubernetes chờ request xong rồi mới gửi SIGTERM",
          "Request được chuyển sang Pod khác",
        ],
        answer: 1,
        explain: "Từ Boot 3.4 graceful là mặc định, timeout mỗi phase 30 giây đủ cho 8 giây. Đã chạy với docker stop: request trả 200 sau 8,29 giây.",
      },
      parts: [
        {
          id: "prestop-sleep",
          senior: true,
          title: "preStop sleep: vì sao vẫn 503 khi đã graceful",
          intro: [
            "**preStop sleep giữ app nhận request trong lúc mạng cập nhật danh sách backend, nhưng chỉ mua thời gian chứ không bảo đảm hết lỗi 503.**",
            "### Ví dụ: hai luồng xử lý khi xoá Pod",
            "Khi Pod bị xoá, hai việc chạy song song, không chờ nhau:",
            "- **kubelet** (thành phần quản lý container trên node) chạy preStop hook rồi gửi `SIGTERM` cho container.",
            "- **Control plane** (bộ điều khiển cluster) rút Pod khỏi **EndpointSlice** (danh sách endpoint của Service).",
            "- kube-proxy trên từng node, ingress controller và load balancer lần lượt cập nhật danh sách backend. Việc này mất từ vài trăm mili giây tới vài giây.",
            "Nếu `SIGTERM` tới trước khi ingress ngừng gửi request, app đã ngừng nhận kết nối nhưng ingress vẫn gửi request tới Pod. Người dùng nhận 502 hoặc 503 khi deploy; có thể thấy `Connection refused`.",
            "### Thêm preStop sleep",
            "```text\nspec:\n  terminationGracePeriodSeconds: 45\n  containers:\n    - name: app\n      lifecycle:\n        preStop:\n          exec:\n            command: [\"sh\", \"-c\", \"sleep 10\"]",
            "Đây là phần cấu hình lifecycle của container, chưa apply lên cluster.",
            "- preStop hook ngủ vài giây; trong lúc đó app vẫn chạy và phục vụ request đến muộn, trong khi mạng kịp rút Pod khỏi backend.",
            "- Sau khi sleep, Kubernetes gửi `SIGTERM`; graceful shutdown xử lý nốt request đang chạy.",
            "- Tổng thời gian preStop, graceful shutdown và một chút dư phải nhỏ hơn `terminationGracePeriodSeconds`.",
            "### Bẫy hay gặp",
            "- **Xem 10 giây là bảo đảm**: đó chỉ là ước lượng thời gian cập nhật mạng. Nếu ingress cập nhật backend sau 12 giây, sleep 10 giây xong thì app dừng nhận kết nối, nhưng ingress còn gửi request trong khoảng 2 giây; request vẫn lỗi.",
            "- Đo từ lúc xoá Pod tới lúc request cuối cùng ngừng đi vào Pod trong môi trường của mình, rồi đặt sleep dài hơn thời gian đo và chừa dư.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Khi xoá Pod, kubelet chạy preStop rồi gửi SIGTERM, trong khi control plane và các thành phần mạng đồng thời cập nhật danh sách backend. Nếu app dừng nhận kết nối trước khi ingress ngừng gửi request, người dùng có thể nhận 502 hoặc 503. preStop sleep giữ app chạy để mạng kịp hội tụ, rồi graceful shutdown hoàn tất request đang chạy. Sleep chỉ là khoảng đệm; cần đo thời gian cập nhật mạng và giữ tổng thời gian shutdown trong `terminationGracePeriodSeconds`.",
          ],
          board: {
            title: "Thứ tự tắt Pod không lỗi",
            highlight: "không lỗi",
            chips: ["YAML chưa apply lên cluster"],
            cards: [
              {
                title: "preStop, rồi SIGTERM, rồi graceful",
                diagram: {
                  kind: "flow",
                  steps: ["Pod bị xoá: rút khỏi endpoints (song song)", "preStop: sleep 10s, app vẫn phục vụ", "SIGTERM: graceful, chờ request đang chạy (tối đa 30s)", "Thoát trước mốc 45s"],
                  ok: ["Đủ thời gian", "Lỗi giảm mạnh nếu sleep lớn hơn thời gian mạng cập nhật"],
                  bad: ["Quá 45s", "SIGKILL, request bị cắt"],
                },
                code: `spec:
  terminationGracePeriodSeconds: 45
  containers:
    - name: app
      lifecycle:
        preStop:
          exec:
            command: ["sh", "-c", "sleep 10"]
# application.yml
# server.shutdown: graceful            (mặc định từ Boot 3.4)
# spring.lifecycle.timeout-per-shutdown-phase: 30s`,
                notes: [
                  "`exec` sleep cần image có `sh` (alpine có). Kubernetes 1.30 trở lên có thêm action `sleep` gắn sẵn, không cần shell.",
                  "10 + 30 = 40 giây, nhỏ hơn 45.",
                  "10 giây là giá trị ví dụ. Nếu ingress cần 12 giây để rút Pod thì vẫn còn khoảng 2 giây gửi nhầm.",
                ],
                takeaway: "Ngủ trước SIGTERM để mạng có thêm thời gian rút Pod",
              },
            ],
            conclusion: "**Kết luận:** graceful shutdown lo request đã vào, preStop sleep cho mạng thêm thời gian rút Pod khỏi danh sách backend. Nó giảm lỗi, không bảo đảm hết lỗi.",
          },
          trap: {
            title: "Bẫy: ENTRYPOINT dạng shell",
            text: "Viết `ENTRYPOINT java -jar app.jar` (không có ngoặc vuông) thì PID 1 là `/bin/sh`, và sh không chuyển SIGTERM cho java. App không bao giờ graceful, chờ hết grace period rồi bị SIGKILL. Dùng dạng mảng `[\"java\", ...]` hoặc `exec java ...` trong script. Log của order-service in `1 ---`, tức java đúng là PID 1.",
          },
          quiz: {
            question: "App đã bật graceful shutdown nhưng mỗi lần rolling update vẫn có vài request 503. Nguyên nhân hợp lý nhất?",
            options: [
              "Graceful shutdown không chạy trên Kubernetes",
              "SIGTERM tới trước khi ingress và kube-proxy rút Pod khỏi danh sách backend; app đã ngừng nhận kết nối mà request mới vẫn được gửi tới. Thêm preStop sleep vài giây",
              "Readiness probe quá nhanh",
              "Image quá lớn",
            ],
            answer: 1,
            explain: "Rút endpoint và gửi SIGTERM chạy song song. preStop sleep giữ app phục vụ thêm vài giây để mạng cập nhật xong. Sleep chỉ giảm lỗi: nếu mạng cập nhật lâu hơn sleep (ví dụ 12 giây so với 10 giây) thì vẫn còn một khoảng request bị gửi nhầm.",
          },
        },
      ],
    },
  ],
  modelAnswer:
    "Em đóng gói Spring Boot bằng multi-stage build: stage đầu dùng JDK và Maven, copy pom.xml và tải dependency trước rồi mới copy code, để sửa code không làm tải lại dependency. Em tách jar bằng jarmode tools thành bốn layer, dependencies, loader, snapshot và application, nên mỗi bản deploy chỉ đổi vài trăm KB. Stage chạy dùng JRE alpine và user non-root; em đã đo với order-service, image từ 1,24 GB còn 431 MB. Trong container, JVM đọc giới hạn của cgroup nhưng heap mặc định chỉ 25%, nên em đặt MaxRAMPercentage khoảng 75 và chừa phần còn lại cho metaspace, thread stack, direct buffer. Em phân biệt OutOfMemoryError do JVM ném, có stack trace, với OOMKilled mã 137 do kernel giết vì cả process vượt giới hạn. Trên Kubernetes, em dùng Deployment với maxUnavailable bằng 0, liveness trỏ vào health liveness và không bao giờ kiểm tra database, readiness trỏ vào health readiness, startup probe cho app khởi động chậm. Khi tắt Pod, em dựa vào graceful shutdown, mặc định từ Boot 3.4, cộng một preStop sleep khoảng 10 giây để ingress kịp rút Pod, và đặt terminationGracePeriodSeconds lớn hơn tổng hai khoảng đó. Sleep chỉ giảm lỗi 503 chứ không bảo đảm hết, nên em đo thời gian ingress rút Pod để chọn số giây.",
  cards: [
    { q: "Container khác VM ở đâu?", a: "Container là process chung kernel máy chủ, cô lập bằng namespaces, giới hạn bằng cgroups. VM có kernel và hệ điều hành riêng, nặng hơn nhưng cô lập mạnh hơn." },
    { q: "Vì sao COPY pom.xml và tải dependency trước khi COPY src?", a: "Cache layer xét từng lệnh từ trên xuống. Code đổi chỉ làm các lệnh từ COPY src trở xuống chạy lại, bước tải dependency vẫn CACHED." },
    { q: "Bốn layer của Spring Boot layered jar?", a: "dependencies, spring-boot-loader, snapshot-dependencies, application; từ ít đổi tới hay đổi. Tách bằng `java -Djarmode=tools -jar app.jar extract --layers --launcher` (Boot 3.3+)." },
    { q: "Kích thước đo được: một stage JDK + Maven so với multi-stage JRE alpine?", a: "1,24 GB so với 431 MB trên đĩa (427 MB so với 140 MB nén)." },
    { q: "Heap mặc định của JVM trong container -m 512m?", a: "25%, tức 128 MB (MaxHeapSize 134217728). Với MaxRAMPercentage=75 là 384 MB." },
    { q: "OOMKilled khác OutOfMemoryError?", a: "OutOfMemoryError do JVM ném khi heap chạm trần, có stack trace, exit 1. OOMKilled do kernel SIGKILL khi cả process vượt giới hạn cgroup, exit 137, không log." },
    { q: "Giới hạn CPU ảnh hưởng gì tới JVM?", a: "availableProcessors() theo giới hạn (1.5 CPU thành 2), kéo theo loại GC (dưới 2 CPU hoặc ít RAM thì SerialGC), số thread GC và ForkJoinPool chung." },
    { q: "Liveness và readiness của Spring Boot mặc định kiểm tra gì?", a: "Chỉ LivenessState và ReadinessState của app, không kiểm tra database hay Redis. Đừng thêm db vào liveness: database chậm sẽ làm restart mọi Pod." },
    { q: "Startup probe để làm gì?", a: "Cho app khởi động chậm đủ thời gian; trong lúc nó chưa thành công, liveness chưa chạy nên không giết oan Pod." },
    { q: "Graceful shutdown trong Spring Boot?", a: "server.shutdown=graceful (mặc định từ Boot 3.4): ngừng nhận kết nối mới, chờ request đang chạy tối đa spring.lifecycle.timeout-per-shutdown-phase (mặc định 30s)." },
    { q: "Vì sao cần preStop sleep?", a: "Rút Pod khỏi endpoints và gửi SIGTERM chạy song song. Ngủ vài giây trước SIGTERM cho ingress, kube-proxy thêm thời gian ngừng gửi request tới Pod, giảm 502/503 khi deploy. Không bảo đảm hết lỗi: nếu mạng cập nhật lâu hơn sleep thì vẫn còn request bị gửi nhầm." },
    { q: "terminationGracePeriodSeconds cần lớn cỡ nào?", a: "Lớn hơn preStop sleep cộng timeout graceful của Spring, nếu không Kubernetes SIGKILL giữa chừng (exit 137)." },
  ],
};
