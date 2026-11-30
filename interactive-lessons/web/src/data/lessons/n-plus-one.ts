import timeline from "../timelines/n-plus-one.json";
import type { Lesson, Scene } from "../types";

// Measured on Spring Boot 3.5 + Hibernate ORM 6.6 + PostgreSQL 16.14 (Docker), JDK 21; data: 10 orders, 3 items each, 10 customers;
// query counts from Hibernate statistics. See study note 05.07. Video not rendered yet: scenes stay empty until publish.
export const nPlusOne: Lesson = {
  slug: "n-plus-one",
  crumb: "Lazy Loading & N+1",
  videoDir: "/videos/n-plus-one",
  videoVersion: "5351a04f",
  scenes: timeline as Scene[],
  title: "Lazy Loading & N+1",
  subtitle:
    "FetchType mặc định và proxy, LazyInitializationException và OSIV, tái hiện và phát hiện N+1, bốn cách sửa có số query, bẫy JOIN FETCH với phân trang và MultipleBagFetchException.",
  openingQuiz: {
    question: "findAll() 10 order rồi duyệt o.getItems().size(). Bao nhiêu query?",
    options: ["1", "2", "11", "30"],
    answer: 2,
    explain: "Đã đo 11: 1 query lấy order, mỗi order thêm 1 query lấy items.",
  },
  roadmap: [
    "Chặng 1: FetchType, proxy, LazyInitializationException và OSIV.",
    "Chặng 2: N+1 và bốn cách sửa.",
    "Chặng 3: JOIN FETCH với phân trang, nhiều collection.",
  ],
  sections: [
    {
      id: "fetch-type",
      title: "Phần 1: FetchType mặc định và proxy",
      scene: "proxy",
      intro: [
        "Cả bài xoay quanh một lỗi: **{{n-plus-one|N+1}}**. Lấy một danh sách N phần tử bằng 1 query, rồi trong vòng lặp truy cập quan hệ của từng phần tử, mỗi lần lại thêm 1 query: tổng cộng 1 + N query thay vì 1 hoặc 2. Phần 3 tái hiện và sửa nó; phần này xem gốc rễ là cách Hibernate tải quan hệ.",
        "Mô hình dùng trong bài: `Order` có `@ManyToOne(fetch = LAZY) Customer customer` và `@OneToMany List<OrderItem> items`.",
        "**LAZY** nghĩa là quan hệ chưa được tải cùng entity cha, chỉ tải khi bạn truy cập lần đầu. **EAGER** nghĩa là luôn tải cùng lúc với entity cha. Mặc định theo spec: `@ManyToOne`, `@OneToOne` là **EAGER**; `@OneToMany`, `@ManyToMany` là LAZY.",
        "LAZY đặt vào một vật thế chỗ: to-one là {{proxy|proxy}} (class con của entity, lúc đầu chỉ chứa id; đo được `Customer$HibernateProxy`), collection là `PersistentBag`. `c.getId()` **0 query** vì proxy đã biết id, `c.getName()` 1 query.",
      ],
      quiz: {
        question: "FetchType mặc định của @ManyToOne?",
        options: ["LAZY", "EAGER", "Tuỳ Hibernate", "Không có"],
        answer: 1,
        explain: "Phía to-One mặc định EAGER: nên đổi sang LAZY.",
      },
      parts: [
        {
          id: "fetch-eager-n-plus-one",
          title: "EAGER cũng gây N+1",
          intro: [
            "Thêm một entity `Invoice` có `@ManyToOne Customer customer` không ghi fetch, tức dùng mặc định EAGER.",
            "EAGER cũng gây N+1: `invoiceRepo.findAll()` và JPQL `select i from Invoice i` đều **11 query** cho 10 invoice thuộc 10 customer khác nhau. Vì sao: JPQL chỉ select bảng `invoice`, không quan tâm fetch type; xong rồi Hibernate mới thấy `customer` là EAGER nên **bắt buộc** đi load customer cho từng dòng, mỗi dòng một query. EAGER không tắt được ở mức query, nên best practice là mọi association LAZY, rồi fetch theo từng use case.",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["JPQL chỉ select bảng `invoice` → Hibernate mới thấy `customer` là EAGER → bắt buộc load customer cho từng dòng → 1 + N query. Vì vậy mọi association nên LAZY."],
          },
          quiz: {
            question: "`Invoice` có `@ManyToOne Customer` mặc định EAGER. `invoiceRepo.findAll()` trên 10 invoice của 10 customer khác nhau ra bao nhiêu query?",
            options: ["1", "2", "11: 1 query lấy invoice, rồi mỗi customer một query", "10"],
            answer: 2,
            explain: "EAGER buộc Hibernate load customer cho từng dòng sau khi chạy query chính, mà không tắt được ở mức query.",
          },
        },
        {
          id: "fetch-reference",
          title: "getReferenceById: proxy không cần SELECT",
          intro: [
            "`getReferenceById` trả proxy mà không SELECT, tiện để gán khoá ngoại (0 SELECT). Proxy là class con nên `getClass() == Customer.class` là false: `equals` nên dùng `instanceof` và getter.",
          ],
          quiz: {
            question: "`order.setCustomer(customerRepo.getReferenceById(5L))` rồi save. Có SELECT customer không?",
            options: ["Có, 1 SELECT", "Không: proxy chỉ chứa id, đủ để gán khoá ngoại", "Có, N SELECT", "Lỗi vì chưa load"],
            answer: 1,
            explain: "Proxy đã biết id nên Hibernate ghi được cột `customer_id` mà không chạm bảng customer.",
          },
        },
      ],
    },
    {
      id: "osiv",
      senior: true,
      title: "Phần 2: LazyInitializationException và OSIV",
      scene: "osiv",
      intro: [
        "Phần 1 chọn LAZY cho mọi association. Cái giá của LAZY: chạm vào proxy hoặc collection LAZY sau khi persistence context đóng: `failed to lazily initialize a collection of role: demo.Order.items: could not initialize proxy - no Session`. Đọc message là biết association nào.",
        "**OSIV** ({{osiv|Open Session In View}}, property `spring.jpa.open-in-view`) là interceptor của Spring MVC giữ EntityManager mở suốt HTTP request, kể cả sau khi transaction của service đã kết thúc. Spring Boot **bật mặc định** (log WARN lúc khởi động).",
        "Thí nghiệm: endpoint `GET /orders/{id}/item-count` gọi `orders.findById(id)` (transaction của repository kết thúc ngay đó), rồi ngay trong controller trả `o.getItems().size()`, tức lazy load ở controller. Order thử có 3 item. Bật và tắt OSIV để so.",
      ],
      predict: {
        question: "OSIV đang bật (mặc định của Boot). Transaction của `findById` đã kết thúc, controller gọi `o.getItems().size()`. Kết quả?",
        options: [
          "`LazyInitializationException`, vì transaction đã kết thúc",
          "HTTP 200, body `3`: EntityManager vẫn mở nên lazy load chạy thêm 1 query",
          "Body `0`, vì collection chưa load",
          "HTTP 500 do thiếu `@Transactional` ở controller",
        ],
        answer: 1,
        explain: "OSIV giữ EntityManager mở suốt request, nên lazy load ở controller vẫn chạy được. Tắt OSIV thì mới ra `LazyInitializationException`.",
      },
      widget: "osiv",
      widgetTitle: "Cùng controller, bật và tắt OSIV",
      after: [
        "Đã đo: OSIV bật thì HTTP 200, body `3`, 2 query (1 order, 1 items); tắt thì `LazyInitializationException`.",
        "Nên tắt OSIV, vì:",
        "- **N+1 ẩn**: query lazy ngoài transaction dễ thành N+1 mà không ai thấy.",
        "- **Giữ EntityManager (và connection) cả request**: OSIV (Open Session In View) giữ EntityManager mở để controller có thể chạy thêm SQL sau khi transaction của service đã kết thúc, ví dụ Jackson đọc `items` lúc tạo JSON và kích hoạt thêm một SELECT. Đã đo (Boot 3.5.16, Hibernate 6.6, PostgreSQL 17, Hikari): sau khi `findById` xong, OSIV bật thì pool còn **1 connection active**, OSIV tắt thì **0**. Đó là số đo cho cấu hình này; nó cho thấy connection bị giữ lâu hơn transaction, nên nếu controller còn serialize JSON hay chờ API ngoài thì tải cao có thể làm cạn pool.",
        "- **Lỗi bị che**: lazy load ngoài service chạy êm khi OSIV bật nên dev không thấy lỗi; đến lúc ai đó tắt OSIV hoặc đổi cách gọi thì mới nổ `LazyInitializationException` ở production.",
        "Sửa đúng: fetch đủ trong service hoặc map sang DTO; không đổi sang EAGER, không bật `enable_lazy_load_no_trans`, không `@Transactional` lên controller.",
        "Tắt OSIV trên dự án đang chạy thì làm theo thứ tự: bật log SQL ở môi trường test, chạy integration test của các API chính để tìm mọi chỗ lazy load ngoài service, sửa từng chỗ bằng fetch join hoặc DTO, rồi mới đặt `spring.jpa.open-in-view=false`. Tắt thẳng ở production sẽ làm các chỗ chưa sửa ném exception.",
      ],
      quiz: {
        question: "Tắt OSIV trên dự án đang chạy an toàn thế nào?",
        options: ["Tắt luôn ở production", "Bật log SQL ở test, chạy integration test các API chính, sửa từng chỗ bằng fetch join hoặc DTO rồi mới tắt", "Đổi mọi association sang EAGER", "Không bao giờ tắt"],
        answer: 1,
        explain: "Mọi chỗ lazy load ngoài service sẽ ném exception sau khi tắt.",
      },
    },
    {
      id: "n-plus-one",
      title: "Phần 3: N+1 và bốn cách sửa",
      board: {
        title: "N+1 query và cách sửa",
        highlight: "N+1",
        chips: ["Đo trên 10 order", "Log org.hibernate.SQL để phát hiện"],
        cards: [
          {
            title: "11 query thay vì 1",
            diagram: {
              kind: "flow",
              steps: ["Lấy 10 order: 1 query", "Duyệt từng order", "order.getItems()"],
              ok: ["JOIN FETCH / EntityGraph", "1 query"],
              bad: ["Lazy load từng order", "11 query"],
            },
            notes: ["Dấu hiệu: một câu SQL lặp lại với tham số khác."],
            code: `@Query("select o from Order o left join fetch o.items")
List<Order> findAllWithItems();`,
            takeaway: "1 query cha cộng N query con là N+1",
          },
          {
            title: "Số query sau khi sửa",
            diagram: {
              kind: "hub",
              inputs: [{ label: "JOIN FETCH", mark: "calc" }, { label: "@EntityGraph", mark: "calc" }, { label: "Batch size 4", mark: "calc" }, { label: "DTO projection", mark: "calc" }],
              center: "Số query",
              rulesTitle: "Đã đo với 10 order",
              rules: ["JOIN FETCH: **1**", "`@EntityGraph`: **1**", "Batch size 4: **4**", "DTO: **1**"],
            },
            notes: ["Batch size 4 với 10 order: 1 + ceil(10/4) = 4 query."],
            takeaway: "Chọn cách sửa theo màn hình dùng",
          },
        ],
        conclusion: "**Kết luận:** batch fetch làm lưới an toàn chung, EntityGraph hoặc JOIN FETCH cho màn chi tiết, DTO cho API danh sách.",
      },
      scene: "nplusone",
      intro: [
        "1 query lấy danh sách cha, rồi N query lấy association của từng phần tử. Đã đo với 10 order: `getItems().size()` 11 query, `getCustomer().getName()` cũng 11. Cách phát hiện:",
        "- **Log `org.hibernate.SQL`**: một câu lặp lại với tham số khác.",
        "- **Hibernate statistics**: để assert số query trong test.",
        "- **APM**: ở production.",
        "Bốn cách sửa, đã đo trên cùng 10 order (30 item):",
        "- **(1) JOIN FETCH**: `@Query(\"select o from Order o left join fetch o.items\")`, lấy order và items trong một câu JOIN: **1** query. Dùng `left join fetch` để order không có item vẫn được trả; `join fetch` thường (inner) sẽ làm mất các order đó. Hibernate 5 trả order bị lặp lại (mỗi item một dòng, phải thêm `distinct`); Hibernate 6 tự loại trùng parent, nên ra đúng 10 order mà không cần `distinct`.",
        "- **(2) `@EntityGraph(attributePaths = \"items\")`** gắn lên method repository: kết quả giống JOIN FETCH (sinh `left join`) mà không phải viết JPQL: **1** query.",
        "- **(3) Batch fetching**, `spring.jpa.properties.hibernate.default_batch_fetch_size=N`: vẫn lazy, nhưng khi load items của order đầu tiên, Hibernate gom luôn id của tối đa N order khác đang chờ vào **một** câu `where order_id = any (?)`. Với N = 4: 1 + ceil(10/4) = 1 + 3 = **4** query. Với N = 50: 1 + 1 = **2** query.",
        "- **(4) DTO projection**: `select new demo.OrderSummary(o.id, c.name, o.total, size(o.items)) from Order o join o.customer c`, chỉ lấy đúng cột cần, không tạo entity: **1** query.",
        "Dự án: batch fetch size 50–100 làm lưới an toàn toàn cục, `@EntityGraph`/JOIN FETCH cho màn chi tiết, DTO cho API danh sách.",
      ],
      widget: "n-plus-one",
      widgetTitle: "10 order, đếm query",
      quiz: {
        question: "default_batch_fetch_size=4 với 10 order: bao nhiêu query?",
        options: ["2", "4: 1 + ceil(10/4) = 3 câu batch", "10", "11"],
        answer: 1,
        explain: "Mỗi câu batch gom tối đa 4 id vào = any (?).",
      },
    },
    {
      id: "traps",
      senior: true,
      title: "Phần 4: JOIN FETCH với phân trang và nhiều collection",
      scene: "traps",
      intro: [
        "Phần 3 khuyên JOIN FETCH cho màn chi tiết. Nó có hai bẫy khi dùng sai chỗ.",
        "**Bẫy 1**, JOIN FETCH collection + Pageable: `WARN HHH90003004: firstResult/maxResults specified with collection fetch; applying in memory`, SQL **không có LIMIT**. Lý do: câu JOIN trả mỗi cặp (order, item) một dòng, nên `LIMIT 3` sẽ cắt theo **dòng join** chứ không theo order, có thể ra một order thiếu item. Hibernate đành load hết rồi cắt trang trong bộ nhớ. Ở đây ta yêu cầu trang đầu `PageRequest.of(0, 3)` (3 order mỗi trang) trên 10 order: kết quả đúng `content=3, total=10`, nhưng production dễ OutOfMemoryError.",
        "Bật `fail_on_pagination_over_collection_fetch=true` ở test. Sửa: phân trang id trước rồi fetch theo id (3 query, 3 order 9 item, không WARN), hoặc phân trang thường để batch fetching lo. Fetch to-one với Pageable thì không sao.",
        "**Bẫy 2**, fetch join hai `List` cùng lúc. Hibernate gọi một `List` không có cột thứ tự là **bag**, và không fetch được hai bag trong một query: `MultipleBagFetchException: cannot simultaneously fetch multiple bags`. Đổi sang `Set` hết lỗi nhưng còn **tích Descartes** (Cartesian product: ghép mọi cặp dòng của hai collection), ví dụ một order có 50 item và 20 payment ra 50 × 20 = 1000 dòng. Nên fetch từng collection bằng query riêng trong cùng transaction, hoặc một cái fetch join, cái kia batch fetching.",
      ],
      widget: "fetch-trap",
      widgetTitle: "Chạy đúng, nguy hiểm hay exception",
      quiz: {
        question: "Vì sao JOIN FETCH collection + Pageable không thêm LIMIT vào SQL?",
        options: ["Lỗi Hibernate", "LIMIT cắt theo dòng join (order × item) nên có thể ra thiếu order; Hibernate load hết rồi cắt trong memory", "PostgreSQL không hỗ trợ LIMIT", "Vì có count query"],
        answer: 1,
        explain: "Fetch to-one không nhân dòng nên LIMIT vẫn đúng.",
      },
    },
  ],
  modelAnswer:
    "N+1 là khi load một danh sách cha bằng 1 query, rồi truy cập association lazy trong vòng lặp nên mỗi phần tử sinh thêm 1 query; em tái hiện với 10 order thì ra 11 query. Em phát hiện bằng log org.hibernate.SQL, dấu hiệu là một câu SELECT lặp lại, và trong test thì assert số query bằng Hibernate statistics. Sửa có bốn cách em đã đo: JOIN FETCH và @EntityGraph còn 1 query, batch fetch size 50 còn 2, DTO projection 1. Cần cẩn thận JOIN FETCH collection với phân trang vì Hibernate cắt trang trong memory, em sửa bằng phân trang id trước; và fetch hai List cùng lúc thì MultipleBagFetchException. Em đặt mọi association LAZY, tắt OSIV để lazy load không chạy ngầm ngoài transaction.",
  cards: [
    { q: "JPQL `select i from Invoice i` trên 10 dòng, `Invoice.customer` đang `EAGER`. Có bao nhiêu query, và sửa ở đâu?", a: "1 + N (11 query): JPQL chỉ select bảng invoice, sau đó Hibernate thấy customer EAGER nên phải load customer cho từng dòng. Sửa gốc: để mọi association `LAZY`, rồi fetch đúng chỗ cần." },
    { q: "Màn chi tiết một đơn hàng cần order kèm items. Chọn JOIN FETCH, EntityGraph hay batch fetching, và `join fetch` hay `left join fetch`?", a: "JOIN FETCH hoặc `@EntityGraph(attributePaths = \"items\")`: một query lấy cả order và items. Dùng `left join fetch` để đơn chưa có item vẫn được trả; `join fetch` thường (inner) làm mất các đơn đó." },
    { q: "Danh sách 20 đơn mỗi trang, mỗi đơn cần items. `join fetch` collection kèm `Pageable`, hay cách khác?", a: "Không dùng `join fetch` collection kèm `Pageable`: Hibernate cắt trang trong bộ nhớ (`HHH90003004`, SQL không có LIMIT). Phân trang id trước rồi fetch theo id, hoặc phân trang bình thường và để batch fetching (`default_batch_fetch_size`) gom việc tải items." },
    { q: "OSIV đang bật (mặc định của Boot). Controller đọc `order.getItems()` sau khi service xong và chạy êm. Vì sao đó là vấn đề, và tắt OSIV thì sao?", a: "Lazy load chạy ngoài service nên thêm query mà không ai thấy (N+1 ẩn) và giữ EntityManager (đã đo: còn 1 connection active sau khi transaction của service xong). Tắt OSIV thì ra `LazyInitializationException`; sửa bằng cách fetch đủ trong service hoặc map sang DTO trước khi tắt ở production." },
    { q: "Một `join fetch` kéo hai `List` (items và payments) cùng lúc. Chuyện gì xảy ra, đổi sang `Set` có đủ không?", a: "`MultipleBagFetchException`. Đổi sang `Set` hết lỗi nhưng còn tích Descartes: 50 item × 20 payment ra 1000 dòng. Nên fetch từng collection bằng query riêng trong cùng transaction." },
    { q: "Làm sao để CI phát hiện N+1 trước khi lên production?", a: "Đếm số query trong test bằng Hibernate statistics (assert số câu SQL của endpoint), hoặc đọc log `org.hibernate.SQL` thấy một câu lặp với tham số khác. Ở production dùng APM." },
  ],
};
