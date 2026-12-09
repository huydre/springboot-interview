import { lessonIndex } from "./lesson-index";

/** Each course is its own page: the sidebar lists only the current course's lessons and links to the others. */
export type Course = { id: string; title: string; tab: string; crumb: string; lessons: { slug: string; title: string }[] };

export const courses: Course[] = [
  {
    id: "java-core",
    title: "Java Core cho phỏng vấn",
    tab: "Java Core",
    crumb: "Java Core",
    lessons: [
      { slug: "oop", title: "OOP: 4 tính chất" },
      { slug: "solid", title: "SOLID: 5 nguyên tắc" },
      { slug: "equals-hashcode", title: "equals, hashCode & String" },
      { slug: "exception", title: "Exception Handling" },
      { slug: "java21", title: "Java 17 & 21" },
      { slug: "java-time", title: "Date-Time API và múi giờ" },
      { slug: "java-io", title: "I/O, Charset và Serialization" },
    ],
  },
  {
    id: "java-collections",
    title: "Collections & Stream",
    tab: "Collections",
    crumb: "Collections & Stream",
    lessons: [
      { slug: "hashmap", title: "HashMap Internals" },
      { slug: "collections", title: "Collections Framework" },
      { slug: "stream", title: "Lambda & Stream API" },
      { slug: "collectors", title: "Collectors" },
      { slug: "optional", title: "Optional & Parallel Stream" },
    ],
  },
  {
    id: "jvm",
    title: "JVM & Runtime",
    tab: "JVM",
    crumb: "JVM & Runtime",
    lessons: [
      { slug: "jvm", title: "JVM Memory & GC" },
      { slug: "java-runtime", title: "ClassLoader, JIT, AQS, StampedLock" },
    ],
  },
  {
    id: "concurrency",
    title: "Concurrency",
    tab: "Concurrency",
    crumb: "Concurrency",
    lessons: [
      { slug: "thread", title: "Thread Basics" },
      { slug: "threadpool", title: "ThreadPoolExecutor" },
      { slug: "completablefuture", title: "CompletableFuture" },
      { slug: "sync", title: "synchronized, volatile, Atomic" },
      { slug: "deadlock", title: "Deadlock, ThreadLocal & Virtual Threads" },
    ],
  },
  {
    id: "design-patterns",
    title: "Design Patterns và LLD",
    tab: "Patterns",
    crumb: "Design Patterns",
    lessons: [
      { slug: "patterns-creational", title: "Creational: Singleton, Factory, Builder..." },
      { slug: "patterns-structural", title: "Structural: Adapter, Decorator, Proxy..." },
      { slug: "patterns-behavioral-1", title: "Behavioral 1: Strategy, Observer, Command..." },
      { slug: "patterns-behavioral-2", title: "Behavioral 2: Chain, Iterator, Visitor..." },
      { slug: "lld-1", title: "LLD 1: Khung trả lời, Parking Lot, Rate Limiter" },
      { slug: "lld-2", title: "LLD 2: Movie Ticket, Elevator, Connect Four" },
    ],
  },
  {
    id: "spring",
    title: "Spring Core, Boot & MVC",
    tab: "Spring",
    crumb: "Spring",
    lessons: [
      { slug: "maven-basics", title: "Maven: pom.xml, dependency, lifecycle, build" },
      { slug: "ioc", title: "IoC & Dependency Injection" },
      { slug: "bean-lifecycle", title: "Bean Scope & Lifecycle" },
      { slug: "auto-config", title: "Spring Boot Auto-configuration" },
      { slug: "mvc-flow", title: "Spring MVC Request Flow" },
      { slug: "advice-aop", title: "Exception Handling, Validation & AOP" },
      { slug: "testing", title: "Testing Spring Boot" },
      { slug: "module-design", title: "Thiết kế một module từ DB đến API" },
      { slug: "webflux", title: "WebFlux, Reactor và virtual thread" },
    ],
  },
  {
    id: "database",
    title: "Database & SQL",
    tab: "Database",
    crumb: "Database & SQL",
    lessons: [
      { slug: "db-design", title: "Schema, ràng buộc, ACID và connection pool" },
      { slug: "index", title: "Index & EXPLAIN" },
      { slug: "sql", title: "SQL Queries & Pagination" },
    ],
  },
  {
    id: "jpa",
    title: "Transaction & JPA",
    tab: "JPA",
    crumb: "Transaction & JPA",
    lessons: [
      { slug: "tx-proxy", title: "Transaction Proxy Mechanism" },
      { slug: "tx-pitfalls", title: "Khi @Transactional không hoạt động" },
      { slug: "propagation", title: "Propagation" },
      { slug: "isolation", title: "Isolation & readOnly" },
      { slug: "tx-template", title: "TransactionTemplate & Events" },
      { slug: "entity-lifecycle", title: "Entity Lifecycle & Persistence Context" },
      { slug: "n-plus-one", title: "Lazy Loading & N+1" },
      { slug: "locking", title: "Locking, Batch & Mapping" },
    ],
  },
  {
    id: "api-security",
    title: "REST API & Security",
    tab: "API & Security",
    crumb: "API & Security",
    lessons: [
      { slug: "http-basics", title: "HTTP nhập môn: request, response, status, curl" },
      { slug: "rest", title: "REST API Design" },
      { slug: "api-reliability", title: "API: ETag, webhook và OpenAPI" },
      { slug: "security", title: "Spring Security & JWT" },
      { slug: "oauth2-oidc", title: "OAuth2, OIDC, PKCE và kiểm tra JWT" },
      { slug: "authorization", title: "Phân quyền: RBAC, ABAC và bảng dữ liệu" },
      { slug: "web-vulns", title: "Lỗ hổng web: SQLi, XSS, IDOR, SSRF" },
    ],
  },
  {
    id: "cache-messaging",
    title: "Redis, Kafka & Elasticsearch",
    tab: "Redis, Kafka & Search",
    crumb: "Redis, Kafka & Search",
    lessons: [
      { slug: "redis", title: "Redis Cache" },
      { slug: "redis-structures", title: "Redis: cấu trúc dữ liệu" },
      { slug: "redis-patterns", title: "Redis: khoá phân tán, rate limit, eviction" },
      { slug: "kafka", title: "Kafka Basics" },
      { slug: "rabbitmq", title: "RabbitMQ và hệ thống chấm bài" },
      { slug: "elasticsearch", title: "Elasticsearch: tìm kiếm full-text" },
    ],
  },
  {
    id: "production",
    title: "Production: Docker, K8s, Observability",
    tab: "Production",
    crumb: "Production",
    lessons: [
      { slug: "docker-k8s", title: "Docker và Kubernetes cho dev Spring" },
      { slug: "observability", title: "Observability: log, metric, tracing" },
    ],
  },
  {
    id: "system-design",
    title: "System Design",
    tab: "System Design",
    crumb: "System Design",
    lessons: [
      { slug: "sd-foundations", title: "Nền tảng hệ thống và Cloud" },
      { slug: "sd-concepts", title: "System Design Concepts" },
      { slug: "microservices", title: "Microservices" },
      { slug: "distributed-tx", title: "Giao dịch phân tán: Saga, Outbox, 2PC" },
      { slug: "approval-workflow", title: "Workflow phê duyệt: trình ký tuần tự và song song" },
      { slug: "raft-consensus", title: "Raft và đồng thuận" },
      { slug: "sd-practice", title: "System Design Practice" },
    ],
  },
  {
    id: "behavioral",
    title: "Behavioral",
    tab: "Behavioral",
    crumb: "Behavioral",
    lessons: [
      { slug: "star-story", title: "Project Story & STAR" },
      { slug: "behavioral", title: "Xung đột, thất bại, ownership và câu hỏi khó" },
      { slug: "git-agile", title: "Git và quy trình làm việc" },
      { slug: "ai-assisted-dev", title: "Dùng AI khi code: quy trình, SRS, MCP" },
      { slug: "real-interviews", title: "Đề phỏng vấn thật: ba buổi và chỗ hay bị hụt" },
    ],
  },
  {
    id: "review",
    title: "Ôn tập tổng hợp",
    tab: "Ôn tập",
    crumb: "Ôn tập tổng hợp",
    lessons: [
      { slug: "core-diagrams", title: "Sơ đồ cơ chế cốt lõi" },
      { slug: "weekly-quiz", title: "Bộ câu hỏi ôn tập hằng tuần" },
    ],
  },
  {
    id: "labs",
    title: "Labs thực hành",
    tab: "Labs",
    crumb: "Labs thực hành",
    lessons: [
      { slug: "lab-collections", title: "Lab 1: Collections" },
      { slug: "lab-streams", title: "Lab 2: Stream Queries" },
      { slug: "lab-concurrency", title: "Lab 3: Concurrency" },
      { slug: "lab-order-setup", title: "Lab 4: order-service Setup" },
      { slug: "lab-tx-bugs", title: "Lab 5: Transaction Bugs" },
      { slug: "lab-jpa-perf", title: "Lab 6: N+1, Locking & Index" },
      { slug: "lab-jwt-cache-tests", title: "Lab 7: JWT, Cache & Tests" },
    ],
  },
  {
    id: "sql-start",
    title: "Nền tảng và thiết kế dữ liệu",
    tab: "Nền tảng",
    crumb: "Nền tảng & thiết kế",
    lessons: [
      { slug: "sql-foundation", title: "Nền tảng Database và bộ dữ liệu T24" },
      { slug: "sql-erd", title: "Thiết kế ERD và lược đồ quan hệ" },
    ],
  },
  {
    id: "sql-query",
    title: "Truy vấn cơ bản",
    tab: "Truy vấn",
    crumb: "Truy vấn cơ bản",
    lessons: [
      { slug: "sql-select", title: "SELECT, FROM, DISTINCT và Alias" },
      { slug: "sql-filter", title: "Lọc và sắp xếp dữ liệu" },
      { slug: "sql-aggregate", title: "Hàm tổng hợp, GROUP BY và HAVING" },
    ],
  },
  {
    id: "sql-combine",
    title: "Kết hợp và xử lý dữ liệu",
    tab: "Kết hợp",
    crumb: "Kết hợp & xử lý",
    lessons: [
      { slug: "sql-join", title: "Kết hợp bảng với JOIN" },
      { slug: "sql-transform", title: "CASE WHEN, COALESCE, CAST, hàm chuỗi và ngày tháng" },
      { slug: "sql-subquery", title: "Subquery, EXISTS và CTE" },
      { slug: "sql-set", title: "UNION, INTERSECT và EXCEPT" },
    ],
  },
  {
    id: "sql-pro",
    title: "Nâng cao và tối ưu",
    tab: "Nâng cao",
    crumb: "Nâng cao & tối ưu",
    lessons: [
      { slug: "sql-window", title: "Window Functions" },
      { slug: "sql-dml", title: "INSERT, UPDATE, DELETE và Transaction" },
      { slug: "sql-optimize", title: "Index và Execution Plan" },
    ],
  },
  {
    id: "sql-review",
    title: "Ôn tập SQL",
    tab: "Ôn tập SQL",
    crumb: "Ôn tập SQL",
    lessons: [{ slug: "sql-capstone", title: "Bài tập tổng hợp trên dữ liệu T24" }],
  },
];

/** The course a lesson belongs to (the first course if the slug is unknown). */
export function courseOf(slug: string): Course {
  return courses.find((c) => c.lessons.some((l) => l.slug === slug)) ?? courses[0];
}

/** Where a course page starts: its first lesson that has content. */
export function courseHome(c: Course): string {
  return `?bai=${(c.lessons.find((l) => lessonIndex[l.slug]) ?? c.lessons[0]).slug}`;
}

