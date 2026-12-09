import timeline from "../timelines/redis.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Outputs from a Spring Boot 3.5 project (Spring Data Redis 3.5) on JDK 21 against Redis 7 via Testcontainers; see study note 03.10.
// Caffeine is described, not measured.
// Evict-vs-commit order: Spring Boot 3.5.16 context with a logging transaction manager and a logging cache (no real DB or Redis).
// condition/unless, per-cache TTL, RedisTemplate key bytes, Lettuce default, stampede lock + double-check, jitter, RBloomFilter: Spring Boot 3.5.16, Redisson 4.8.0, Redis 7.4 in Docker.
// --hotkeys and OBJECT FREQ: local Redis 8.6.2 with maxmemory-policy allkeys-lfu.
export const redis: Lesson = {
  slug: "redis",
  crumb: "Redis Cache",
  videoDir: "/videos/redis-cache",
  // Per-scene clips cut by `video-kit/pipeline.py redis-video publish`, which also rewrites videoVersion.
  videoVersion: "69b502da",
  scenes: timeline as Scene[],
  title: "Redis Cache",
  subtitle:
    "Cache-aside, @Cacheable và @CacheEvict, TTL và serialization, self-invocation, invalidation với DB, xoá cache sau commit, penetration, stampede, avalanche, hot key, và Caffeine với Redis.",
  openingQuiz: {
    question: "50 request đồng thời cùng gọi một key chưa có trong cache, method có @Cacheable(sync = true) với RedisCacheManager mặc định của Boot. DB bị load mấy lần?",
    options: ["1", "50", "0", "2"],
    answer: 1,
    explain: "Đã đo: 50. sync = true không chặn được với cache writer mặc định (non-locking). Với Caffeine thì chặn được trong một JVM.",
  },
  roadmap: [
    "Chặng 1: cache-aside, @Cacheable, TTL, key và serialization.",
    "Chặng 2: self-invocation và invalidation với DB.",
    "Chặng 3: penetration, stampede, avalanche, Caffeine với Redis.",
  ],
  sections: [
    {
      id: "cache-aside",
      title: "Phần 1: Cache-aside và @Cacheable",
      scene: "aside",
      intro: [
        "**Cache-aside là cách đọc cache trước, chỉ đọc DB khi cache chưa có, để giảm tải DB và giảm latency (thời gian chờ phản hồi).**",
        "### Ví dụ: đọc sản phẩm qua Spring Cache",
        "```java\n@Cacheable(cacheNames = \"product\", key = \"#id\")\npublic ProductDto getProduct(long id) {\n    return repository.findProduct(id);\n}",
        "- **Cache hit** (tìm thấy trong cache): trả dữ liệu ngay, không gọi method.",
        "- **Cache miss** (không tìm thấy trong cache): gọi method đọc DB, rồi ghi kết quả vào cache kèm **TTL** (thời gian sống của dữ liệu trong cache). TTL cần được cấu hình.",
        "- Khi ghi dữ liệu: UPDATE DB trước, rồi xoá cache bằng `@CacheEvict` để lần đọc sau nạp lại từ DB.",
        "### Spring Cache làm gì?",
        "Spring Cache là **abstraction** (lớp API chung cho các loại cache), chạy qua **proxy** (object bọc bean để xử lý thêm khi gọi method), giống `@Transactional`.",
        "| Annotation | Có gọi method không? | Tác dụng với cache |\n|---|---|---|\n| `@Cacheable` | Chỉ gọi khi miss | Đọc cache trước, miss thì nạp kết quả |\n| `@CacheEvict` | Có | Xoá entry (mục dữ liệu trong cache) |\n| `@CachePut` | Luôn gọi | Ghi kết quả mới vào cache |",
        "### Khi nào nên dùng?",
        "- Cache hợp với dữ liệu **đọc nhiều, ghi ít**; đổi lại, dữ liệu trả về có thể cũ.",
        "- Giống ghi số điện thoại hay gọi lên giấy dán cạnh bàn: tra nhanh hơn mở danh bạ, nhưng ai đổi số thì tờ giấy sai tới khi được sửa.",
        "### Bẫy hay gặp",
        "- **Quên `@EnableCaching`:** annotation im lặng không có tác dụng.",
        "- **Cache dữ liệu cần đúng tức thì:** không dùng cách này cho tồn kho realtime hay số dư.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Cache-aside đọc cache trước, miss mới đọc DB và ghi kết quả vào cache với TTL. Khi cập nhật, em ghi DB rồi xoá cache để lần đọc sau nạp dữ liệu mới. Spring Cache dùng proxy: `@Cacheable` xử lý đọc, `@CacheEvict` xử lý xoá, còn `@CachePut` luôn chạy method rồi ghi cache. Cache giảm tải DB cho dữ liệu đọc nhiều, ghi ít, nhưng phải chấp nhận dữ liệu có thể cũ.",
      ],
      board: {
        title: "Cache-aside: đọc cache trước, ghi thì xoá cache",
        highlight: "đọc cache trước",
        chips: ["Đó là việc @Cacheable làm", "Quên @EnableCaching thì annotation không tác dụng"],
        cards: [
          {
            title: "Đọc",
            diagram: {
              kind: "flow", neutral: true,
              steps: ["getProduct(1)", "Đọc cache"],
              ok: ["Hit", "Trả luôn, không gọi DB"],
              bad: ["Miss", "Đọc DB, ghi cache + TTL"],
            },
            notes: ["Gọi 3 lần khi cache trống thì DB chỉ bị đọc 1 lần."],
            code: `@Cacheable("product")
public Product getProduct(long id) {
  return repo.findById(id).orElseThrow();
}`,
            takeaway: "Chỉ lần miss mới tốn một lần đọc DB",
          },
          {
            title: "Ghi",
            diagram: {
              kind: "flow",
              steps: ["UPDATE database", "Xoá cache (@CacheEvict)"],
              ok: ["Lần đọc sau miss", "Nạp lại giá trị mới"],
              bad: ["Quên xoá cache", "Còn dữ liệu cũ"],
            },
            notes: ["Cache cho dữ liệu đọc nhiều, ghi ít; đừng cache tồn kho realtime hay số dư."],
            takeaway: "Ghi DB rồi xoá cache để lần đọc sau nạp lại",
          },
        ],
        conclusion: "**Kết luận:** cache-aside giảm tải DB, đổi lại dữ liệu có thể cũ trong một cửa sổ ngắn.",
      },
      predict: {
        question: "Cache đang trống. Gọi `getProduct(1)` có `@Cacheable` **3 lần** liên tiếp. DB bị đọc mấy lần?",
        options: ["0", "1", "2", "3"],
        answer: 1,
        explain: "Lần đầu miss nên đọc DB rồi ghi cache. Hai lần sau trúng cache, method không chạy.",
      },
      widget: "cache-aside",
      widgetTitle: "Đếm số lần đọc DB",
      after: [
        "Đã chạy với Redis thật: gọi `getProduct(1)` 3 lần chỉ đọc DB 1 lần; `updatePrice(1, 90)` xoá `product::1`; lần đọc sau đọc DB lần 2 ra giá 90.",
      ],
      quiz: {
        question: "Gọi `updatePrice(1, 90)` có `@CacheEvict`, rồi gọi `getProduct(1)`. Chuyện gì xảy ra?",
        options: [
          "Trả giá cũ từ cache",
          "Entry product::1 đã bị xoá, nên đọc DB lần nữa ra giá 90 rồi ghi lại cache",
          "Ném lỗi vì cache rỗng",
          "Redis tự cập nhật giá mới",
        ],
        answer: 1,
        explain: "Đã chạy: sau updatePrice, lần đọc tiếp theo là lần đọc DB thứ 2 và ra giá 90.",
      },
      parts: [
        {
          id: "cache-aside-flow",
          title: "Mô phỏng: một request đi qua cache-aside",
          intro: [
            "**Mô phỏng cache-aside cho thấy một request đi qua cache và DB thế nào, để bạn tự vẽ lại luồng khi phỏng vấn.**",
            "### Ví dụ: theo dõi từng bước của request",
            "- Bấm từng bước để xem request đi qua những thành phần nào.",
            "- Tới bước có câu hỏi, tự trả lời trước khi xem đáp án.",
            "| Tình huống | Điều cần theo dõi trên cùng một sơ đồ |\n|---|---|\n| Đọc lần đầu | Miss: cache chưa có dữ liệu |\n| Đọc lần hai | Hit: cache đã có dữ liệu |\n| Đổi giá | Ghi DB và xoá cache |\n| Xoá cache trước commit | Xoá khi DB chưa chốt thay đổi |\n| Redis sập | Request đi tiếp thế nào khi cache không dùng được |",
          ],
          widget: "flow-cache-aside",
          widgetTitle: "Luồng cache-aside từng bước",
        },
        {
          id: "cacheable-condition-unless",
          title: "@Cacheable: key, condition, unless và TTL riêng từng cache",
          intro: [
            "**`key`, `condition` và `unless` quyết định dữ liệu nào dùng chung cache và kết quả nào được lưu, để tránh cache nhầm hoặc cache dữ liệu không muốn giữ.**",
            "### Ví dụ: không lưu kết quả user không tồn tại",
            "```java\n@Cacheable(cacheNames = \"user\", key = \"#id\",\n           unless = \"#result == null\")\npublic String findUser(long id) {\n    return repository.findUserName(id);\n}",
            "`@Cacheable(\"product\")` đã đủ bật cache cho method. Nhưng nếu `findUser(404)` trả `null` vì user chưa tồn tại, Redis cache mặc định vẫn lưu cả `null`; ví dụ trên dùng `unless` để bỏ lần ghi đó.",
            "### Key và thời điểm xét điều kiện",
            "**SpEL** (ngôn ngữ biểu thức của Spring) cho phép lấy tham số hoặc kết quả để tạo key và xét điều kiện.",
            "| Thuộc tính | Được tính lúc nào? | Tác dụng |\n|---|---|---|\n| `key` | Khi xác định entry cần dùng | `key = \"#id\"` với cache `user` và id `1` tạo `user::1`; không ghi thì Spring dùng mọi tham số làm key |\n| `condition` | Trước khi method chạy, chỉ thấy tham số | `false` thì bỏ qua cả đọc lẫn ghi cache |\n| `unless` | Sau khi method chạy, thấy `#result` | `true` thì không ghi kết quả vào cache |",
            "### Cách viết: lọc theo tham số",
            "```java\n@Cacheable(cacheNames = \"user\", key = \"#id\", condition = \"#id > 100\")\npublic String findUser(long id) {\n    return repository.findUserName(id);\n}",
            "- **Id rác hoặc kết quả rỗng cần quyết định riêng:** điều kiện theo tham số đặt trong `condition`, điều kiện theo kết quả đặt trong `unless`.",
          ],
          predict: {
            question: "`@Cacheable(cacheNames = \"userCondResult\", key = \"#id\", condition = \"#result != null\")`. Gọi `find(7)` (trả `\"user-7\"`) hai lần. Method chạy mấy lần?",
            options: ["1 lần, lần hai trúng cache", "2 lần, không bao giờ cache", "Ném lỗi vì `#result` không tồn tại", "0 lần"],
            answer: 1,
            explain: "`condition` tính trước khi method chạy, lúc đó chưa có kết quả nên `#result` là null, điều kiện luôn `false`. Đã chạy: 2 lần gọi method, không có key `userCondResult::7`. Muốn lọc theo kết quả thì dùng `unless`.",
          },
          widgetTitle: "Lọc theo tham số hay theo kết quả",
          compare: [
            way(
              "condition: lọc theo tham số, trước khi chạy",
              `@Cacheable(cacheNames = "userCond", key = "#id",
           condition = "#id > 100")
public String find(long id) { ... }`,
              [
                ask("`find(5)` hai lần", ok("Đã chạy: method chạy 2 lần. `#id > 100` sai nên cache bị bỏ qua cả khi đọc lẫn khi ghi.")),
                ask("`find(500)` hai lần", ok("Đã chạy: method chạy 1 lần, lần hai trúng cache.")),
                ask("Viết `condition = \"#result != null\"`", bad("Đã chạy: không bao giờ cache (2 lần gọi, không có key). Lúc tính `condition` chưa có `#result`.")),
              ],
              "Dùng khi quyết định được chỉ từ tham số.",
            ),
            way(
              "unless: lọc theo kết quả, sau khi chạy",
              `@Cacheable(cacheNames = "user", key = "#id",
           unless = "#result == null")
public String find(long id) { ... }`,
              [
                ask("`find(1)` hai lần (có user)", ok("Đã chạy: method chạy 1 lần, key `user::1` được ghi.")),
                ask("`find(404)` hai lần (trả `null`)", ok("Đã chạy: method chạy 2 lần, không có key `user::404`. Bỏ `unless` thì method chạy 1 lần và key `userPlain::404` nằm trong Redis: `null` đã bị cache.")),
              ],
              "Dùng khi quyết định cần nhìn kết quả.",
            ),
          ],
          after: [
            "Cache `null` không hẳn là sai: đó chính là cách chống penetration ở Phần 5, miễn là TTL ngắn. Cái sai là cache `null` **không có TTL**: user đăng ký sau đó vẫn bị báo \"không tồn tại\" mãi mãi.",
            "**TTL riêng từng cache**. Mỗi loại dữ liệu cũ đi với tốc độ khác nhau, nên đặt TTL theo tên cache bằng builder của `RedisCacheManager`:",
            "- Trong Spring Boot, khai báo bean `RedisCacheManagerBuilderCustomizer`: `builder -> builder.withCacheConfiguration(\"user\", RedisCacheConfiguration.defaultCacheConfig().entryTtl(Duration.ofMinutes(10)))`.",
            "- Đã chạy: `TTL user::1` ra `600`, còn `userPlain::404` (cache không được cấu hình) ra `-1`, tức không bao giờ hết hạn.",
            "**Quên TTL**: mỗi id từng được đọc nằm lại trong Redis mãi. Không đặt `maxmemory` thì Redis phình tới khi máy hết RAM; đặt `maxmemory` với `noeviction` thì tới lúc đầy mọi lệnh ghi bị từ chối (xem phần eviction trong bài Redis Patterns).",
          ],
          takeaway: {
            lines: [
              "`condition` tính trước, chỉ thấy tham số. `unless` tính sau, thấy `#result`: `unless = \"#result == null\"` để không cache kết quả rỗng.",
              "Đặt TTL theo từng cache bằng `withCacheConfiguration`; cache không cấu hình là TTL `-1`.",
            ],
          },
          trap: {
            title: "Dùng #result trong condition",
            text: "`condition = \"#result != null\"` không báo lỗi, chỉ làm method không bao giờ được cache. Đã chạy: 2 lần gọi là 2 lần chạy method. Điều kiện theo kết quả phải đặt trong `unless`.",
          },
          quiz: {
            question: "Muốn cache user tìm thấy nhưng **không** cache khi method trả `null`. Viết thế nào?",
            options: [
              "`condition = \"#result != null\"`",
              "`unless = \"#result == null\"`",
              "`condition = \"#id != null\"`",
              "`unless = \"#id == null\"`",
            ],
            answer: 1,
            explain: "`unless` tính sau khi method chạy nên thấy `#result`, và `true` nghĩa là không ghi cache. Đã chạy: `find(404)` hai lần gọi method 2 lần, không có key.",
          },
        },
      ],
    },
    {
      id: "ttl",
      title: "Phần 2: TTL, key và serialization",
      scene: "ttl",
      intro: [
        "**TTL (thời gian sống của entry) giới hạn thời gian dữ liệu nằm trong cache, làm lưới an toàn khi quên evict (xoá cache).**",
        "### Ví dụ: đặt TTL khi tự cấu hình cache",
        "```java\n@Bean\nRedisCacheConfiguration redisCacheConfiguration() {\n    return RedisCacheConfiguration.defaultCacheConfig()\n        .entryTtl(Duration.ofMinutes(10));\n}",
        "Đã chạy thử: `RedisCacheManager.create()` mặc định cho `TTL raw::2` bằng `-1`, tức không bao giờ hết hạn; cấu hình riêng cache `product` 10 phút thì `TTL product::1` bằng `600`.",
        "### Quy tắc cấu hình",
        "- Luôn đặt TTL; bật được `@Cacheable` chưa có nghĩa cache đã an toàn.",
        "- TTL quyết định entry sống bao lâu; key và serializer được giải thích ở các phần con bên dưới.",
        "### Bẫy hay gặp",
        "- **Tự khai báo bean `RedisCacheConfiguration`:** Boot không tạo bean mặc định nữa, nên mọi property `spring.cache.redis.*`, kể cả `time-to-live`, bị bỏ qua mà không báo gì. Phải tự đặt TTL trong cấu hình của mình.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> TTL giới hạn thời gian dữ liệu cũ tồn tại trong cache nếu bỏ sót lần xoá. Em luôn cấu hình TTL, vì mặc định của Spring Data Redis là không hết hạn. Nếu tự khai báo bean `RedisCacheConfiguration`, em đặt TTL trực tiếp trong bean đó thay vì trông chờ `spring.cache.redis.time-to-live`.",
      ],
      takeaway: {
        lines: ["Luôn đặt TTL, và tự khai báo bean `RedisCacheConfiguration` thì phải tự đặt TTL trong đó."],
      },
      quiz: {
        question: "Không cấu hình TTL thì entry Redis cache sống bao lâu?",
        options: ["30 phút", "Mãi mãi: TTL = -1", "1 ngày", "Tới khi restart app"],
        answer: 1,
        explain: "Mặc định của Spring Data Redis là không hết hạn.",
      },
      parts: [
        {
          id: "key-serializer",
          title: "Key và serializer",
          intro: [
            "**Key phân biệt kết quả cần cache, còn serializer (bộ chuyển dữ liệu thành byte và đọc ngược lại) giúp dữ liệu lưu trong Redis đọc lại được.**",
            "### Ví dụ: key phải chứa đủ thông tin",
            "```java\n@Cacheable(cacheNames = \"v2:product\", key = \"{#id, #locale}\")\npublic ProductDto getProduct(long id, String locale) {\n    return repository.findProduct(id, locale);\n}",
            "- Key mặc định có dạng `<cacheName>::<key>`; mọi tham số làm thay đổi kết quả phải được phân biệt trong key.",
            "- Thiếu `locale` có thể khiến user tiếng Việt nhận cache tiếng Anh.",
            "- Thiếu `userId` có thể làm lộ dữ liệu người khác.",
            "### Cách viết: lưu DTO bằng JSON",
            "```java\nRedisCacheConfiguration.defaultCacheConfig()\n    .serializeValuesWith(RedisSerializationContext.SerializationPair\n        .fromSerializer(new GenericJackson2JsonRedisSerializer()));",
            "| Serializer | Dữ liệu lưu | Điều cần nhớ |\n|---|---|---|\n| JDK serialization mặc định | Byte theo định dạng Java | `record ProductDto` không implement `Serializable` sẽ lỗi |\n| `GenericJackson2JsonRedisSerializer` | JSON | Field `@class` giữ tên class đầy đủ |",
            "### Bẫy hay gặp",
            "- **DTO không implement `Serializable` khi dùng mặc định:** ném `SerializationException: Cannot serialize`.",
            "- **Đổi package nhưng dùng lại cache JSON cũ:** `@class` vẫn trỏ tới tên class cũ, nên không đọc được. Thêm tiền tố version vào tên cache để dùng vùng key mới.",
            "- **Cache entity thay vì DTO:** entity mang proxy lazy (object đại diện chỉ tải dữ liệu khi cần) và kiểu riêng của Hibernate, nên serialize không sạch hoặc lỗi khi đọc lại.",
            "- **Nhầm vai trò TTL:** TTL chỉ giới hạn thời gian sống, không sửa key thiếu thông tin hay serializer không phù hợp.",
          ],
          takeaway: {
            lines: ["Key phải đủ phân biệt kết quả (`locale`, `userId`). Cache DTO bằng serializer JSON, không cache entity."],
          },
          quiz: {
            question: "Cache lưu JSON bằng `GenericJackson2JsonRedisSerializer`. Deploy bản mới đổi package của `ProductDto`. Entry cũ trong Redis còn sống. Chuyện gì xảy ra khi đọc?",
            options: [
              "Đọc bình thường, JSON không phụ thuộc class",
              "Không đọc được vì field `@class` trong JSON trỏ tới tên class cũ; nên thêm tiền tố version vào tên cache",
              "Redis tự xoá entry cũ khi deploy",
              "Spring tự đổi `@class` sang package mới",
            ],
            answer: 1,
            explain: "JSON ghi kèm tên class đầy đủ trong `@class`. Đổi package thì tên đó không còn tồn tại, đọc entry cũ sẽ lỗi cho tới khi hết TTL (suy ra từ cách `@class` hoạt động, bài không chạy lại tình huống này). Tiền tố version trong tên cache làm bản mới dùng key mới.",
          },
        },
        {
          id: "redis-template-serializer",
          title: "RedisTemplate và StringRedisTemplate: key thành byte lạ",
          intro: [
            "**Serializer của `RedisTemplate` quyết định cả key lẫn value thành byte gì, nên hai service phải dùng cùng định dạng để đọc được dữ liệu của nhau.**",
            "### Ví dụ: ghi bằng một template, đọc bằng công cụ khác",
            "```java\nredisTemplate.opsForValue().set(\"user:1\", \"Alice\");",
            "```text\nredis-cli GET user:1",
            "Service A ghi bằng `RedisTemplate` mặc định, còn service B hoặc bạn đọc bằng `redis-cli`. Chuỗi key trong code giống nhau chưa đảm bảo byte key trong Redis giống nhau.",
            "### Hai bean Spring Boot tạo sẵn",
            "| Bean | Serializer cho key và value | Dạng lưu |\n|---|---|---|\n| `RedisTemplate<Object, Object>` | `JdkSerializationRedisSerializer` | Byte theo Java serialization |\n| `StringRedisTemplate` | `StringRedisSerializer` | Đúng chuỗi đưa vào |",
            "### Cách viết: dùng chuỗi cho cả key và value",
            "```java\nstringRedisTemplate.opsForValue().set(\"user:1\", \"Alice\");",
            "- Serializer của cache ở phần trên không tự quyết định serializer của template; khi tự gọi Redis, phải kiểm tra cấu hình của template đang dùng.",
          ],
          predict: {
            question: "Ghi bằng `RedisTemplate` mặc định với key `\"user:1\"`, rồi đọc `GET user:1` bằng `redis-cli` hay `StringRedisTemplate`. Kết quả?",
            options: ["`Alice`", "`nil`: key thật trong Redis không phải chuỗi `user:1`", "Lỗi serialize", "`\"Alice\"` có dấu nháy"],
            answer: 1,
            explain: "Key đã bị Java serialization thành byte, có tiền tố lạ phía trước. Đã chạy: `StringRedisTemplate.get(\"user:1\")` ra `null`, `RedisTemplate.get(\"user:1\")` ra `Alice`.",
          },
          widgetTitle: "Cùng một key, hai template",
          compare: [
            way(
              "RedisTemplate mặc định",
              `redisTemplate.opsForValue().set("user:1", "Alice");

$ redis-cli KEYS '*'
1) "\\xac\\xed\\x00\\x05t\\x00\\x06user:1"`,
              [
                ask("Key thật trong Redis", bad("Đã chạy: `KEYS *` ra `\"\\xac\\xed\\x00\\x05t\\x00\\x06user:1\"`. `\\xac\\xed\\x00\\x05` là phần đầu của mọi luồng Java serialization, `t` đánh dấu String, `\\x00\\x06` là độ dài 6.")),
                ask("Service viết bằng ngôn ngữ khác, hoặc `redis-cli GET user:1`", bad("Không tìm thấy key. Chỉ Java với đúng serializer đó mới đọc lại được.")),
              ],
              "Chạy được trong Java, nhưng key không đọc được từ bên ngoài.",
            ),
            way(
              "StringRedisTemplate",
              `stringRedisTemplate.opsForValue().set("user:2", "Bob");

$ redis-cli KEYS '*'
2) "user:2"`,
              [
                ask("Key thật trong Redis", ok("Đã chạy: `KEYS *` ra `\"user:2\"`, `GET user:2` ra `Bob`.")),
                ask("Cần lưu object", ok("Tự chuyển sang JSON, hoặc dùng `RedisTemplate<String, T>` với `StringRedisSerializer` cho key và serializer JSON cho value.")),
              ],
              "Key và value là chuỗi đúng như bạn thấy.",
            ),
          ],
          after: [
            "**Client mặc định là Lettuce**. Đã chạy: chỉ có `spring-boot-starter-data-redis` thì `RedisConnectionFactory` là `LettuceConnectionFactory`. Lettuce chạy trên Netty, một kết nối dùng chung được cho nhiều thread. **Jedis** là client đồng bộ kiểu cũ, mỗi thread mượn một kết nối từ pool; muốn dùng phải loại `lettuce-core` khỏi starter và thêm `jedis`.",
            "Thêm `redisson-spring-boot-starter` thì factory đổi thành `RedissonConnectionFactory` (đã chạy), nhưng serializer mặc định của `RedisTemplate` vẫn là `JdkSerializationRedisSerializer`.",
          ],
          takeaway: {
            lines: [
              "Key là chuỗi thì dùng `StringRedisTemplate`, hoặc đặt `StringRedisSerializer` cho key. `RedisTemplate` mặc định biến key thành byte Java serialization.",
            ],
          },
          quiz: {
            question: "`redis-cli KEYS '*'` hiện `\"\\xac\\xed\\x00\\x05t\\x00\\x06user:1\"`. Nguyên nhân?",
            options: [
              "Redis bị lỗi encoding",
              "Key được ghi bằng `RedisTemplate` với serializer mặc định `JdkSerializationRedisSerializer`",
              "Key được ghi bằng `StringRedisTemplate`",
              "Lettuce nén key",
            ],
            answer: 1,
            explain: "`\\xac\\xed\\x00\\x05` là phần đầu của Java serialization. Dùng `StringRedisTemplate` hoặc `StringRedisSerializer` cho key thì key là chuỗi `user:1`.",
          },
        },
      ],
    },
    {
      id: "self-invocation",
      title: "Phần 3: Self-invocation",
      scene: "self",
      intro: [
        "**Self-invocation (method trong bean gọi method khác của chính bean đó) bỏ qua proxy, nên `@Cacheable` không kiểm tra cache.**",
        "### Ví dụ: cache có sẵn nhưng vẫn đọc DB",
        "```java\npublic ProductDto getViaThis(long id) {\n    return this.getProduct(id);\n}\n\n@Cacheable(cacheNames = \"product\", key = \"#id\")\npublic ProductDto getProduct(long id) {\n    return repository.findProduct(id);\n}",
        "Đã chạy thử: `product::1` đang có trong Redis; gọi `getViaThis(1)` hai lần vẫn làm số lần đọc DB tăng thêm 2.",
        "### Vì sao proxy không chặn được?",
        "- Bean được inject là proxy bọc object thật; Spring Cache chỉ xử lý annotation khi lời gọi đi qua proxy.",
        "- Gọi từ bean khác đi qua proxy, nên proxy kiểm tra cache trước.",
        "- Gọi `this.getProduct()` đi thẳng trên object thật, không có ai kiểm tra cache.",
        "### Cách sửa: tách method cache sang bean khác",
        "```java\n@Service\nclass ProductReader {\n    private final ProductCache productCache;\n\n    ProductReader(ProductCache productCache) {\n        this.productCache = productCache;\n    }\n\n    public ProductDto getProduct(long id) {\n        return productCache.getProduct(id);\n    }\n}",
        "`ProductCache` là bean riêng chứa method `@Cacheable`; gọi qua bean được inject giữ lời gọi đi qua proxy.",
        "### Bẫy hay gặp",
        "- **Method ném exception không tạo entry:** `@Cacheable` không cache kết quả của lần gọi bị lỗi.",
        "Đã chạy thử: gọi `getProduct(999)` không tồn tại và ném lỗi hai lần thì DB bị đọc 2 lần.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Spring Cache chỉ có tác dụng khi lời gọi đi qua proxy. Khi dùng `this.getProduct()`, lời gọi chạy trên object thật nên bỏ qua cache dù Redis đã có dữ liệu. Em tách method `@Cacheable` sang bean khác rồi gọi qua bean được inject. Nếu method ném exception, lần gọi đó cũng không tạo cache.",
      ],
      quiz: {
        question: "Vì sao this.getProduct() không dùng cache?",
        options: ["Vì Redis chậm", "Vì gọi thẳng object thật, không đi qua proxy nên không có ai kiểm tra cache", "Vì key sai", "Vì thiếu TTL"],
        answer: 1,
        explain: "Giống hệt @Transactional.",
      },
      parts: [
        {
          id: "private-method",
          title: "@Cacheable trên method private",
          intro: [
            "**CGLIB proxy là class con sinh lúc chạy để chặn lời gọi method và kiểm tra cache, nhưng không thể override method `private`.**",
            "### Ví dụ: annotation trên method private bị bỏ qua",
            "```java\n@Cacheable(cacheNames = \"product\", key = \"#id\")\nprivate ProductDto getProduct(long id) {\n    return repository.findProduct(id);\n}",
            "- Với cấu hình mặc định của Spring Boot trong bài, Spring tạo CGLIB proxy kế thừa class của bạn và override method để chèn kiểm tra cache trước khi gọi method thật.",
            "- Class con không override được method `private`, nên xử lý `@Cacheable` trên method đó không bao giờ chạy.",
            "### So sánh quyền truy cập",
            "| Method | CGLIB cache được không? | Điều kiện |\n|---|---|---|\n| `private` | Không | Class con không override được |\n| `protected` | Có từ Spring 6 | Gọi từ bean khác qua proxy |\n| Package-private (không ghi từ khoá truy cập) | Có từ Spring 6 | Gọi từ bean khác qua proxy |",
            "### Bẫy hay gặp",
            "- **Không có cảnh báo không có nghĩa cache chạy:** Spring không báo lỗi khi đặt `@Cacheable` trên method `private`.",
          ],
          quiz: {
            question: "@Cacheable đặt trên method private có chạy không?",
            options: ["Có", "Không: CGLIB không override được method private nên proxy không chặn, và không báo lỗi", "Chỉ với Redis", "Chỉ khi có @EnableCaching"],
            answer: 1,
            explain: "Cùng cơ chế với self-invocation: lời gọi không đi qua phần proxy chèn vào.",
          },
        },
      ],
    },
    {
      id: "invalidation",
      senior: true,
      title: "Phần 4: Invalidation và consistency với DB",
      scene: "invalid",
      intro: [
        "**Invalidation (xoá dữ liệu cache khi dữ liệu gốc đổi) giúp thu nhỏ thời gian cache lệch với DB, vì hai nơi không có transaction (đơn vị thay đổi được chốt cùng nhau) chung.**",
        "### Ví dụ: ghi DB rồi SET cache có thể đảo thứ tự",
        "```text\nRequest A: ghi DB giá 100, rồi gửi SET cache giá 100\nRequest B: ghi DB giá 200, rồi gửi SET cache giá 200",
        "| Thời điểm | DB | Lệnh tới Redis |\n|---|---|---|\n| 1 | A ghi giá 100 | Chưa nhận SET của A |\n| 2 | B ghi giá 200 sau A | Chưa nhận SET của B |\n| 3 | Giữ giá 200 | SET của B tới trước |\n| 4 | Giữ giá 200 | SET của A tới sau |",
        "- Thứ tự ghi DB không đảm bảo trùng thứ tự lệnh SET tới Redis.",
        "- Mục tiêu là thu nhỏ cửa sổ sai lệch, không coi cache và DB là một transaction chung.",
        "- TTL là lưới an toàn để dữ liệu cache cũ không tồn tại mãi.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Cache và DB không có transaction chung, nên cache có thể lệch DB trong một khoảng thời gian. Hai request ghi giá lần lượt là 100 rồi 200 trong DB chưa chắc gửi SET tới Redis cùng thứ tự đó. Em không dựa vào thứ tự ghi DB để kết luận cache đang giữ giá mới nhất. Mục tiêu là thu nhỏ cửa sổ sai lệch và có TTL làm lưới an toàn.",
      ],
      predict: {
        question: "DB = 200. SET cache của B (200) tới Redis trước, SET của A (100) tới sau. Cache giữ giá nào?",
        options: ["200, khớp DB", "100, sai tới hết TTL", "Trống, vì hai lệnh SET huỷ nhau", "Redis báo lỗi xung đột"],
        answer: 1,
        explain: "Redis chỉ giữ lệnh SET tới sau cùng, không biết request nào ghi DB sau. Vì vậy khi ghi nên xoá cache thay vì SET.",
      },
      widget: "cache-write-race",
      widgetTitle: "Thứ tự ghi DB và cache",
      after: [
        "Cache = 100, sai tới hết TTL. Vì vậy **xoá** cache thay vì update cache khi ghi. DEL thì idempotent: xoá mấy lần, theo thứ tự nào cũng như nhau, lần đọc sau nạp 200 từ DB.",
        "**Ghi DB trước, xoá cache sau**. Xoá trước thì một request đọc chen vào giữa (sau khi xoá, trước khi DB ghi xong) sẽ nạp lại giá cũ vào cache.",
        "Ghi DB trước vẫn còn một khe nhỏ: một request đọc đã lấy giá cũ từ DB trước đó, rồi ghi vào cache **sau** lúc bạn xoá. **Delayed double delete** nhắm vào khe này: xoá cache, ghi DB, chờ vài trăm ms rồi xoá cache lần nữa để dọn giá trị cũ bị nạp chen vào. Nó thu nhỏ cửa sổ sai, nhưng vẫn là cách ước lượng (chờ bao lâu là đủ thì không ai chắc), nên TTL vẫn là lưới an toàn.",
        "Xoá cache thất bại thì dữ liệu cũ sống tới hết TTL: retry, phát event, hoặc dùng **CDC** (change data capture: đọc log thay đổi của DB, như binlog của MySQL) để xoá. Không cache dữ liệu cần đúng tuyệt đối mọi lúc.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["Ghi DB trước → xoá cache sau (không SET) → lần đọc tiếp nạp giá mới từ DB. TTL là lưới an toàn cho mọi khe còn sót."],
      },
      quiz: {
        question: "Delayed double delete là gì?",
        options: [
          "Xoá DB hai lần",
          "Xoá cache, ghi DB, chờ vài trăm ms rồi xoá cache lần nữa để dọn giá trị cũ bị nạp chen vào",
          "Xoá cache ở hai instance",
          "Đặt hai TTL",
        ],
        answer: 1,
        explain: "Giảm cửa sổ sai nhưng vẫn là heuristic.",
      },
      parts: [
        {
          id: "evict-after-commit",
          senior: true,
          title: "@CacheEvict và commit: cái nào chạy trước",
          intro: [
            "**Xoá cache sau commit (chốt transaction) tránh để request khác nạp lại giá cũ trong lúc DB chưa công bố thay đổi.**",
            "### Ví dụ: method xoá cache xong nhưng transaction vẫn mở",
            "```java\n@Transactional\npublic void checkout(long id) {\n    productService.updatePrice(id); // bean khác, có @CacheEvict\n    finishCheckout(id);\n}",
            "| Bước | Transaction ghi | Request đọc chen vào |\n|---|---|---|\n| 1 | UPDATE giá mới, chưa commit | Vẫn đọc được giá cũ |\n| 2 | `updatePrice()` trả về, cache bị xoá | Cache miss |\n| 3 | Transaction ngoài còn mở | Đọc giá cũ từ DB, nạp lại cache |\n| 4 | Commit | Cache đã cũ, có thể sai tới hết TTL |",
            "- Ghi DB trước, xoá cache sau phải hiểu là **sau commit**, không chỉ sau câu `UPDATE`.",
            "- Với hành vi mặc định, `@CacheEvict` xoá khi method của nó trả về; thời điểm đó chưa chắc transaction đã commit.",
            "### So sánh hai cách đặt annotation",
            "| Cách đặt | Thời điểm xoá cache | Điều cần nhớ |\n|---|---|---|\n| Method có `@CacheEvict` được gọi trong transaction ngoài đang mở | Trước commit của transaction ngoài | Ví dụ `checkout()` có `@Transactional` gọi `productService.updatePrice()` |\n| Cùng method có cả `@Transactional` và `@CacheEvict` | Thử nghiệm thấy sau commit | Proxy cache bọc ngoài proxy transaction trong lần thử đó; không đảm bảo thứ tự này |",
            "Đã chạy thử: Spring Boot 3.5.16 dùng transaction manager và cache thay bằng bản ghi log từng bước, không có DB thật; trường hợp hai annotation cùng method cho thấy xoá sau commit vì proxy cache bọc ngoài proxy transaction.",
            "### Bẫy hay gặp",
            "- **Dựa vào thứ tự proxy quan sát được:** cả hai mặc định có cùng `order` (mức ưu tiên chạy) là `LOWEST_PRECEDENCE`, nên không được dựa vào thứ tự đó để đảm bảo xoá sau commit.",
          ],
          predict: {
            question: "`checkout()` có `@Transactional`, bên trong gọi `productService.updatePrice(1)` (bean khác, có `@CacheEvict`), rồi còn làm thêm việc khác. Lệnh xoá cache chạy lúc nào?",
            options: [
              "Sau khi transaction commit",
              "Trước commit, ngay khi `updatePrice()` trả về",
              "Không chạy, vì `updatePrice()` không có `@Transactional`",
              "Lúc transaction bắt đầu",
            ],
            answer: 1,
            explain: "Đã chạy: `BEGIN, UPDATE db, EVICT 1, more work in outer tx, COMMIT`. `@CacheEvict` không biết gì về transaction ngoài, nó xoá ngay khi method của nó xong.",
          },
          widgetTitle: "checkout() gọi updatePrice() có @CacheEvict",
          compare: [
            way(
              "Cache manager thường",
              `@Transactional
public void checkout(long id) {
  productService.updatePrice(id);   // @CacheEvict: xoá khi method này trả về
  // ... việc khác, transaction vẫn mở
}`,
              [
                ask("Thứ tự các bước", bad("Đã chạy: `BEGIN, UPDATE db, EVICT 1, more work in outer tx, COMMIT`. Xoá trước commit.")),
                ask("Một request đọc chen vào giữa EVICT và COMMIT", bad("Miss, đọc DB ra giá cũ (giá mới chưa commit), nạp lại cache. Cache sai tới hết TTL.")),
              ],
              "Xoá chạy khi DB vẫn còn trả giá cũ.",
            ),
            way(
              "Cache manager transaction-aware",
              `@Bean
RedisCacheManager cacheManager(RedisConnectionFactory cf) {
  return RedisCacheManager.builder(cf)
      .transactionAware()     // put và evict hoãn tới sau commit
      .build();
}`,
              [
                ask("Thứ tự các bước", ok("Đã chạy (bọc cache bằng `TransactionAwareCacheManagerProxy`, cùng cơ chế với `transactionAware()`): `BEGIN, UPDATE db, more work in outer tx, COMMIT, EVICT 1`.")),
                ask("Transaction rollback", ok("Lệnh xoá được đăng ký chạy sau commit, nên rollback thì không xoá: cache vẫn khớp với DB.")),
              ],
              "Xoá chỉ chạy khi commit thành công.",
            ),
          ],
          after: [
            "Cách khác, không đụng tới cache manager: phát một event trong transaction rồi xoá cache trong `@TransactionalEventListener(phase = AFTER_COMMIT)`, hoặc tự đăng ký `TransactionSynchronization.afterCommit()`.",
            "`@CacheEvict(beforeInvocation = true)` thì xoá ngay trước khi method chạy, kể cả với cache transaction-aware. Đã chạy: `BEGIN, EVICT-IF-PRESENT 1, UPDATE db, ..., COMMIT`. Đừng dùng nó cho dữ liệu đang ghi trong transaction.",
            "Xoá sau commit vẫn còn khe nhỏ đã nói ở trên: một request đã đọc giá cũ từ trước rồi ghi cache sau lúc xoá. TTL vẫn là lưới an toàn.",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Xoá cache trước commit → request đọc chen vào lấy giá cũ từ DB → nạp lại cache → sai tới hết TTL. Hoãn xoá tới **sau commit**: `transactionAware()` hoặc `AFTER_COMMIT`.",
            ],
          },
          quiz: {
            question: "Vì sao xoá cache trước khi transaction commit vẫn có thể để lại giá cũ trong cache?",
            options: [
              "Vì Redis xoá chậm",
              "Vì trước commit DB vẫn trả giá cũ; request đọc chen vào sau lúc xoá sẽ nạp giá cũ đó vào cache",
              "Vì `@CacheEvict` không xoá được key",
              "Vì TTL bị reset",
            ],
            answer: 1,
            explain: "Giá mới chỉ thấy được sau commit. Xoá trước commit tạo đúng khe hở cho một lần nạp lại giá cũ.",
          },
        },
      ],
    },
    {
      id: "incidents",
      senior: true,
      title: "Phần 5: Penetration, stampede, avalanche",
      scene: "incidents",
      intro: [
        "**Penetration, stampede và avalanche là ba sự cố cache có thể gây quá tải hoặc lỗi request, cần chặn theo đúng nguyên nhân để hệ thống không sập.**",
        "### Ví dụ: nhiều thread cùng nạp một key",
        "```java\n@Cacheable(cacheNames = \"product\", key = \"#id\", sync = true)\npublic ProductDto getProduct(long id) {\n    return repository.findProduct(id);\n}",
        "Đã chạy thử: 50 thread cùng miss một key, loader (đoạn nạp dữ liệu) chậm 200 ms.",
        "`sync = true` thường là lựa chọn được nghĩ tới để chống stampede; cần kiểm tra hành vi của cache provider (thư viện thực hiện cache) đang dùng.",
        "### Phân biệt ba sự cố",
        "| Sự cố | Nguyên nhân | Cách chặn |\n|---|---|---|\n| **Penetration** (truy vấn xuyên cache) | Liên tục hỏi key không tồn tại, như id bịa; cache không có nên mọi request tới DB | Cache giá trị rỗng với TTL ngắn, validate input (kiểm tra đầu vào), hoặc Bloom filter |\n| **Stampede** (nhiều request cùng nạp lại một key) | Một key rất nóng hết hạn, hàng nghìn request cùng miss và load DB | Single-flight hoặc refresh (làm mới) trước khi hết hạn |\n| **Avalanche** (nhiều cache mất tác dụng cùng lúc) | Nhiều key cùng hết hạn hoặc Redis sập | TTL có jitter, replica và circuit breaker |",
        "### Các cách bảo vệ có nghĩa gì?",
        "- **Bloom filter** là cấu trúc dữ liệu nhỏ trả lời nhanh \"chắc chắn chưa được thêm vào\" hoặc \"có thể có\". Chỉ dùng kết quả âm tính để loại id trước DB khi đã nạp đủ mọi id có thật.",
        "- **Single-flight** là chỉ một request load; các request khác chờ và dùng chung kết quả của nó.",
        "- **Jitter** là khoảng ngẫu nhiên cộng vào TTL để các key không cùng hết hạn.",
        "- **Replica** là bản sao Redis để hỗ trợ khi Redis gặp sự cố.",
        "- **Circuit breaker** ngắt tạm lời gọi tới hệ thống đang lỗi để không dồn thêm tải.",
        "### Bẫy hay gặp",
        "- **Redis sập không tự động chuyển sang DB:** `@Cacheable` ném exception lên request. `CacheErrorHandler` có thể cho bỏ qua lỗi cache, nhưng khi đó toàn bộ tải dồn vào DB.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Penetration là hỏi dữ liệu không tồn tại, em chặn bằng kiểm tra đầu vào, cache rỗng TTL ngắn hoặc Bloom filter đã nạp đủ id. Stampede là một key nóng hết hạn khiến nhiều request cùng load DB, nên cần single-flight hoặc refresh sớm. Avalanche là nhiều key cùng hết hạn hoặc Redis sập, nên cần jitter TTL và bảo vệ khi cache lỗi. Bỏ qua lỗi cache bằng `CacheErrorHandler` không miễn phí, vì DB phải chịu toàn bộ tải.",
      ],
      predict: {
        question: "50 thread cùng miss một key. Dùng `@Cacheable(sync = true)` với RedisCacheManager mặc định của Boot. Loader chạy mấy lần?",
        options: ["1 lần, sync = true khoá lại", "50 lần, writer mặc định không khoá", "2 lần", "0 lần, Redis tự nạp"],
        answer: 1,
        explain: "Cache writer mặc định của Boot là non-locking, nên `sync = true` không chặn được giữa các thread. Phải dùng `lockingRedisCacheWriter`.",
      },
      widget: "cache-stampede",
      widgetTitle: "50 request cùng miss một key",
      after: [
        "Đã đo 50 thread cùng miss một key, loader chậm 200 ms: `@Cacheable` thường 50 lần load; `sync = true` với RedisCacheManager mặc định vẫn 50; `lockingRedisCacheWriter` còn 1 lần load nhưng tổng 3090 ms. Lâu như vậy vì các thread không giữ khoá phải ngủ rồi kiểm tra lại khoá, lần lượt từng thread: đổi tải DB lấy độ trễ.",
        "Bật writer có khoá bằng cách tự dựng `RedisCacheManager` từ `RedisCacheWriter.lockingRedisCacheWriter(connectionFactory)`: `RedisCacheManager.builder(RedisCacheWriter.lockingRedisCacheWriter(connectionFactory)).cacheDefaults(config).build()` (các phương thức này có trong spring-data-redis 3.5.13, đã kiểm tra chữ ký bằng `javap`; đoạn cấu hình này chưa chạy lại trong bài). Chọn nó thì phải chấp nhận độ trễ ở trên; lựa chọn khác là single-flight trong code ứng dụng.",
      ],
      quiz: {
        question: "Cache giá trị rỗng để chống penetration có hại gì?",
        options: [
          "Không hại gì",
          "Bản ghi được tạo sau đó vẫn hiện \"không tồn tại\" tới hết TTL, và bot gửi id ngẫu nhiên làm đầy Redis key rác",
          "Làm Redis chậm",
          "Không lưu được null",
        ],
        answer: 1,
        explain: "TTL ngắn, evict khi tạo mới, kết hợp Bloom filter hoặc rate limit.",
      },
      parts: [
        {
          id: "stampede-sim",
          title: "Mô phỏng: cache stampede và bốn cách chống",
          intro: [
            "**Mô phỏng stampede cho phép đổi lượng request và xem số query vào DB theo từng nhịp, để so sánh cách chống tải dồn khi key nóng hết hạn.**",
            "### Ví dụ: chọn chiến lược rồi tăng request",
            "| Chiến lược | Cách hoạt động |\n|---|---|\n| Không bảo vệ | Nhiều request cùng miss thì cùng xuống DB |\n| Khoá single-flight | Chỉ một request load, số còn lại chờ |\n| TTL có jitter | Rải thời điểm hết hạn để nhiều key không cùng trống |\n| Làm mới sớm | Refresh trước khi key hết hạn |",
            "- Chỉnh lượng request, rồi quan sát số query vào DB theo từng nhịp.",
            "### Bẫy hay gặp",
            "- **Dùng mô phỏng làm benchmark Redis:** mô phỏng dùng seed (giá trị khởi tạo ngẫu nhiên) cố định, không phải số đo trên Redis thật. Chỉ dùng để so sánh hình dạng của tải, không trích số liệu.",
          ],
          widget: "stampede-sim",
          widgetTitle: "Chọn chiến lược, tăng lượng request, xem DB có vượt ngưỡng không",
          after: [
            "Không bảo vệ: mỗi lần hết hạn là một cột query nhọn vượt ngưỡng DB. Khoá single-flight san cột đó về gần 1 query mỗi lần hết hạn. Jitter chỉ có tác dụng khi nhiều key được set cùng lúc, với một key nóng thì không giúp. Làm mới sớm giữ hit rate gần 100% vì key không bao giờ thực sự trống.",
          ],
          takeaway: { lines: ["Một key nóng: single-flight hoặc refresh sớm.", "Nhiều key hết hạn cùng lúc: jitter TTL."] },
          quiz: {
            question: "10.000 key sản phẩm được nạp cùng lúc lúc 0h với TTL 1 giờ. Cách rẻ nhất để tránh DB bị dồn tải lúc 1h là gì?",
            options: ["Tăng TTL lên 2 giờ", "Thêm jitter ngẫu nhiên vào TTL của mỗi key", "Tắt cache", "Dùng @Cacheable(sync = true)"],
            answer: 1,
            explain: "Tăng TTL chỉ dời thời điểm cùng hết hạn. Jitter rải thời điểm hết hạn ra, nên các key không trống cùng lúc. sync = true chỉ khoá trong một instance và theo từng key, không giải quyết việc nhiều key cùng hết hạn.",
          },
        },
        {
          id: "hot-key",
          senior: true,
          title: "Hot key: cache trúng gần 100% mà Redis vẫn nghẽn",
          intro: [
            "**Hot key (key bị đọc quá nhiều) có thể làm một node Redis nghẽn dù cache hit (đọc trúng cache) gần như mọi lần, nên phải chia tải đọc thay vì chỉ chống miss.**",
            "### Ví dụ: mọi user cùng mở sản phẩm flash sale",
            "```text\nredis-cli GET product:42",
            "- Ba sự cố trước bắt đầu từ cache miss; hot key vẫn gây chậm khi cache trúng gần như mọi lần.",
            "- Một key nằm trên một node Redis. Trong Redis Cluster, key thuộc một **slot** (nhóm phân vùng key), và slot đó thuộc một node; thêm node không chia tải của riêng key ấy.",
            "Ví dụ tính băng thông: value 500 KB × 10.000 lượt đọc mỗi giây cần 5 GB/s, vượt card mạng 10 Gbit, khoảng 1,25 GB/s, của node đó dù CPU vẫn rảnh.",
            "### Cách tìm: bộ đếm LFU và metric của app",
            "```text\nredis-cli --hotkeys\nredis-cli OBJECT FREQ product:42",
            "- **LFU** (Least Frequently Used, ít được dùng nhất) theo dõi tần suất truy cập. `redis-cli --hotkeys` cần `maxmemory-policy` là `allkeys-lfu` hoặc `volatile-lfu` vì dựa vào bộ đếm LFU.",
            "- `OBJECT FREQ key` xem bộ đếm của một key.",
            "- Có thể đếm phía client bằng metric (số liệu theo dõi) theo key ở tầng app.",
            "Đã chạy thử: Redis 8.6.2 local với `allkeys-lfu`, 200 key; `GET product:42` 5.000 lần, `GET product:7` 50 lần. `--hotkeys` báo counter tương ứng là `33` và `8`; key chỉ được `SET` một lần có counter `5`.",
            "- Bộ đếm LFU tăng theo kiểu logarit, **không phải số lượt đọc**.",
            "### So sánh cách chia tải đọc",
            "| Cách | Tác dụng | Đổi lại |\n|---|---|---|\n| Cache L1 (tầng cache trong app) bằng Caffeine, TTL vài giây, chỉ cho key nóng | Phần lớn lượt đọc không tới Redis | App giữ thêm bản cache |\n| Nhân bản `product:42#0` tới `product:42#9`, đọc ngẫu nhiên một bản | Các bản rơi vào slot khác nhau, chia tải đọc | Ghi phải cập nhật hoặc xoá cả 10 bản |\n| Đọc từ replica | Chia tải đọc sang bản sao | Chấp nhận dữ liệu trễ một chút |\n| Thu nhỏ value | Chỉ cache field cần hiển thị để giảm băng thông | Không giữ field không cần dùng |",
          ],
          trap: {
            title: "Nhầm hot key với stampede",
            text: "Stampede là một key nóng **hết hạn** và nhiều request cùng miss; chữa bằng single-flight. Hot key là cache vẫn trúng nhưng một node gánh hết; single-flight không giúp gì, phải chia tải đọc ra (L1, nhân bản key, replica).",
          },
          takeaway: {
            lines: [
              "Một key chỉ nằm trên một node. Key quá nóng thì chia tải đọc ra: L1 trong app, nhân bản key, hoặc đọc replica.",
            ],
          },
          quiz: {
            question: "Redis Cluster 6 node, hit ratio 99%, nhưng một node CPU và mạng luôn đầy còn 5 node kia rảnh. Thêm node thứ 7 có giúp không?",
            options: [
              "Có, tải tự chia đều",
              "Không: tải dồn vào một key (hot key) và key đó vẫn nằm trên một node; phải dùng L1 cache hoặc nhân bản key",
              "Có, nếu tăng TTL",
              "Không, phải xoá key đó",
            ],
            answer: 1,
            explain: "Cluster chia tải theo slot, không chia được tải của một key. Thêm node chỉ chuyển slot khác đi, key nóng vẫn ở nguyên một chỗ.",
          },
        },
        {
          id: "stampede-lock-jitter-bloom",
          senior: true,
          title: "Tự chặn stampede bằng khoá và double-check, jitter TTL, Bloom filter",
          intro: [
            "**Single-flight bằng khoá Redisson cho các request dùng chung một lần nạp DB, để chặn stampede khi `sync = true` với `RedisCacheManager` mặc định không bảo vệ được.**",
            "### Ví dụ: key nóng vừa hết hạn",
            "Đã chạy thử: key `product:42` vừa hết hạn, 50 request cùng tới, loader đọc DB mất 200 ms; cache-aside thường cho cả 50 cùng miss và gọi DB 50 lần.",
            "### Ý tưởng đầu tiên: đặt khoá quanh lần nạp",
            "```java\nRLock lock = redisson.getLock(\"lock:\" + key);\nlock.lock();\ntry {\n    String value = loadFromDb();\n    stringRedisTemplate.opsForValue().set(key, value, Duration.ofMinutes(10));\n} finally {\n    lock.unlock();\n}",
            "- **Khoá phân tán** là khoá được nhiều instance dùng chung; ở đây nó giới hạn mỗi lúc một request nạp DB.",
            "- Chỉ xếp hàng chưa đủ để các request dùng chung kết quả; cần **double-check** (đọc lại cache sau khi lấy khoá). So sánh bên dưới cho thấy khác biệt.",
            "### Cách sửa: đọc lại cache bên trong khoá",
            "```java\nString value = stringRedisTemplate.opsForValue().get(key);\nif (value == null) {\n    RLock lock = redisson.getLock(\"lock:\" + key);\n    lock.lock();\n    try {\n        value = stringRedisTemplate.opsForValue().get(key);\n        if (value == null) {\n            value = loadFromDb();\n            stringRedisTemplate.opsForValue().set(key, value, Duration.ofMinutes(10));\n        }\n    } finally {\n        lock.unlock();\n    }\n}",
            "### Các lớp bảo vệ tiếp theo",
            "- Avalanche: thêm jitter (khoảng ngẫu nhiên) vào TTL để nhiều key không cùng hết hạn.",
            "- Penetration: dùng Bloom filter đã nạp đủ id để loại request không tồn tại trước khi tới DB.",
            "- Phần dưới dùng code cụ thể cho khoá Redisson, jitter TTL và Bloom filter.",
          ],
          predict: {
            question: "50 request cùng miss. Mỗi request lấy khoá rồi gọi DB và ghi cache, **không** đọc lại cache sau khi lấy được khoá. DB bị gọi mấy lần?",
            options: ["1", "2", "50", "0"],
            answer: 2,
            explain: "Khoá chỉ xếp hàng 50 request, không làm chúng bỏ việc. Request thứ hai lấy khoá sau khi request đầu đã ghi cache, nhưng nó đã quyết định \"miss\" từ trước nên vẫn gọi DB. Đã chạy: 50 lần, lại còn chậm hơn.",
          },
          widgetTitle: "50 request trên một key nóng vừa hết hạn",
          compare: [
            way(
              "Khoá, không double-check",
              `String v = redis.get(key);
if (v == null) {
  RLock lock = redisson.getLock("lock:" + key);
  lock.lock();
  try {
    v = loadFromDb();                      // ai lấy khoá cũng gọi DB
    redis.set(key, v, Duration.ofMinutes(10));
  } finally { lock.unlock(); }
}`,
              [
                ask("50 request cùng miss", bad("Đã chạy: **50** lần gọi DB, tổng **11253 ms**. Không giảm tải DB mà còn bắt 50 request đứng xếp hàng, mỗi lượt 200 ms.")),
              ],
              "Tệ hơn không khoá: vẫn 50 lần gọi DB, chậm gấp nhiều lần.",
            ),
            way(
              "Khoá và double-check",
              `String v = redis.get(key);
if (v == null) {
  RLock lock = redisson.getLock("lock:" + key);
  lock.lock();
  try {
    v = redis.get(key);                    // đọc lại sau khi có khoá
    if (v == null) {
      v = loadFromDb();
      redis.set(key, v, Duration.ofMinutes(10));
    }
  } finally { lock.unlock(); }
}`,
              [
                ask("50 request cùng miss", ok("Đã chạy: **1** lần gọi DB, tổng **395 ms**. Request đầu nạp và ghi cache; 49 request sau lấy khoá, đọc lại thấy cache đã có nên trả luôn.")),
              ],
              "Một lần gọi DB, các request khác dùng chung kết quả.",
            ),
          ],
          after: [
            "Đây là **double-checked locking**: kiểm tra một lần không khoá (đường nhanh khi cache trúng), kiểm tra lại sau khi có khoá (vì trong lúc chờ, người khác có thể đã nạp xong). Bỏ lần kiểm tra thứ hai là khoá vô dụng.",
            "**Avalanche: TTL có jitter**. Nạp 10.000 key cùng lúc với TTL đúng 600 giây thì 10 phút sau chúng hết hạn cùng lúc. Cộng một khoảng ngẫu nhiên để rải thời điểm hết hạn:",
            "- `Duration.ofSeconds(600 + ThreadLocalRandom.current().nextInt(0, 120))`. Dùng `ThreadLocalRandom` vì mỗi thread có bộ sinh riêng, không tranh nhau như một `Random` dùng chung.",
            "- Đã chạy 5 key: `TTL` ra `646, 642, 643, 695, 613`.",
            "**Penetration: Bloom filter**. Bloom filter là một mảng bit cộng vài hàm băm. Thêm một id là bật vài bit; hỏi một id thì xem các bit đó có bật hết không. Với Redisson: `RBloomFilter<Long> f = redisson.getBloomFilter(\"bf:product\"); f.tryInit(10_000, 0.01);` rồi `f.add(id)` cho mọi id có thật, và chặn request khi `!f.contains(id)`.",
            "- **Không có false negative**: đã chạy, thêm id 1 tới 10000, cả 10000 id đều được báo là có.",
            "- **Âm tính chỉ đáng tin khi filter đã chứa đủ mọi id hiện có.** Ví dụ: sản phẩm 42 vừa lưu vào DB nhưng job nạp Bloom filter chưa thêm nó; `contains(42)` trả `false`, và nếu bạn chặn luôn thì khách thấy 'không có sản phẩm' dù DB có. Vì vậy phải nạp sẵn mọi id có thật **trước khi** bật chặn (khởi động hoặc dựng lại filter), và mỗi khi tạo mới phải `add(id)` **trước hoặc cùng lúc** với lúc sản phẩm hiện ra. Khi chưa chắc filter đã đồng bộ (đang dựng lại, vừa tạo), đừng tin kết quả âm tính: vẫn hỏi DB. Đoạn này là thiết kế, chưa chạy.",
            "- **Có false positive**: hỏi 100000 id chưa từng thêm, 1260 id (1,26%) bị báo nhầm là có, sát mức 1% đã đặt. Các id đó vẫn rơi xuống cache và DB, nên vẫn giữ cache giá trị rỗng TTL ngắn.",
            "- **Không xoá được phần tử**: một bit có thể thuộc nhiều id. Interface `RBloomFilter` của Redisson 4.8.0 không có method xoá phần tử (chỉ có `removeListener`). Xoá sản phẩm nhiều thì định kỳ dựng lại filter.",
            "- Kích thước: Redisson tính ra 95850 bit (khoảng 12 KB) và 7 hàm băm cho 10000 phần tử với 1% sai, rất nhỏ so với cache 10000 key.",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Miss → lấy khoá → **đọc lại cache** → vẫn miss mới gọi DB → ghi cache → mở khoá. Thiếu bước đọc lại thì khoá chỉ làm chậm.",
              "Avalanche: TTL cộng jitter. Penetration: Bloom filter chỉ được chặn khi đã nạp đủ mọi id hiện có (id vừa tạo mà chưa add thì vẫn phải hỏi DB), cộng cache rỗng TTL ngắn cho phần lọt qua.",
            ],
          },
          trap: {
            title: "Khoá mà không double-check",
            text: "Đã chạy: 50 request, khoá nhưng không đọc lại cache sau khi lấy khoá, DB vẫn bị gọi 50 lần và tổng thời gian lên 11253 ms, so với 297 ms khi không khoá. Bước đọc lại cache bên trong khoá mới là thứ chặn stampede.",
          },
          quiz: {
            question: "Bloom filter báo `contains(id) = false`. Kết luận nào đúng?",
            options: [
              "Id chắc chắn không có trong DB, chặn luôn mọi lúc",
              "Id chưa từng được thêm vào filter; chỉ khi filter đã chứa đủ mọi id hiện có thì mới được chặn luôn, còn nếu filter có thể chưa đồng bộ (sản phẩm vừa tạo, đang dựng lại) thì vẫn hỏi DB",
              "Id đã bị xoá khỏi filter",
              "Filter đầy, cần dựng lại",
            ],
            answer: 1,
            explain: "Bloom filter không có false negative với những id đã được add: đã chạy, 10000 id đã thêm đều được báo có. Nhưng 'chưa add' khác 'không có trong DB': sản phẩm 42 vừa lưu mà chưa kịp add thì `contains(42)` vẫn là false. Chỉ câu trả lời \"có\" mới có thể sai theo kiểu false positive (1,26% trong thử nghiệm).",
          },
        },
      ],
    },
    {
      id: "local-vs-redis",
      title: "Phần 6: Caffeine với Redis",
      scene: "local",
      intro: [
        "**Caffeine là cache trong heap (bộ nhớ object của JVM), còn Redis là cache dùng chung qua mạng, để chọn giữa tốc độ đọc tại chỗ và chia sẻ dữ liệu giữa các instance.**",
        "### Ví dụ: giới hạn local cache bằng Caffeine",
        "```java\nCache<String, ProductDto> cache = Caffeine.newBuilder()\n    .maximumSize(1_000)\n    .expireAfterWrite(Duration.ofSeconds(5))\n    .build();",
        "Giới hạn và TTL trong ví dụ là cấu hình minh hoạ, không phải số đo hay giá trị bắt buộc.",
        "### So sánh hai lựa chọn",
        "| Tiêu chí | Caffeine | Redis |\n|---|---|---|\n| Đường đọc | Nhanh nhất, không qua mạng, không serialize | Có network round-trip (một lượt gửi yêu cầu và nhận phản hồi qua mạng) |\n| Chia sẻ | Mỗi instance một bản | Các instance dùng chung |\n| Evict | Xoá ở A không xoá ở B | Xoá một lần trên cache dùng chung |\n| Tài nguyên | Ăn heap, mất khi restart | Scale (mở rộng tài nguyên) riêng với app |",
        "### Cách dùng hai tầng cho tải lớn",
        "- **L1** (tầng cache đầu tiên) dùng Caffeine với TTL ngắn; **L2** (tầng cache tiếp theo) dùng Redis.",
        "- Invalidation L1 qua Redis **pub/sub** (publish/subscribe, phát và đăng ký nhận thông báo): một instance báo \"key này đã đổi\", các instance đang đăng ký nhận rồi xoá bản L1 của mình.",
        "### Bẫy hay gặp",
        "- **Local cache cho dữ liệu hay đổi khi chạy nhiều instance:** user lúc thấy giá cũ, lúc thấy giá mới.",
        "- **Caffeine không giới hạn `maximumSize`:** cache có thể làm đầy heap.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Caffeine đọc nhanh vì nằm trong heap, không qua mạng và không serialize, nhưng mỗi instance giữ một bản riêng. Redis có network round-trip nhưng dùng chung giữa các instance và scale riêng với app. Với tải lớn, có thể dùng L1 Caffeine TTL ngắn, L2 Redis và phát thông báo qua pub/sub để xoá L1 ở các instance khác. Em luôn giới hạn `maximumSize` và tránh local cache cho dữ liệu đổi thường xuyên nếu chưa xử lý invalidation giữa các instance.",
      ],
      quiz: {
        question: "Dữ liệu nào hợp Caffeine local hơn Redis?",
        options: ["Session đăng nhập", "Cấu hình và danh mục gần như bất biến", "Rate limit theo user", "Distributed lock"],
        answer: 1,
        explain: "Các lựa chọn còn lại cần chia sẻ giữa instance.",
      },
    },
  ],
  modelAnswer:
    "Em dùng cache-aside qua @Cacheable cho dữ liệu đọc nhiều ghi ít, cache DTO chứ không cache entity, serializer JSON, và luôn đặt TTL vì em đã thấy mặc định là không hết hạn. Khi ghi em update DB trước rồi xoá cache bằng @CacheEvict, vì xoá idempotent còn set cache có thể lệch thứ tự. @Cacheable chạy bằng proxy nên gọi this.method() là bỏ qua cache, em đã đo số lần đọc DB tăng dù key đang có. Ba sự cố: penetration em cache giá trị rỗng TTL ngắn hoặc Bloom filter đã nạp đủ id có thật (chưa nạp xong thì không tin kết quả âm tính); stampede em làm single-flight, và em biết sync = true với RedisCacheManager mặc định không chặn được, em đo 50 request vẫn 50 lần load; avalanche em thêm jitter vào TTL. Dữ liệu gần như bất biến em có thể dùng Caffeine, dữ liệu dùng chung giữa nhiều instance thì Redis.",
};
