import timeline from "../timelines/entity-lifecycle.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Measured on Spring Boot 3.5 + Hibernate ORM 6.6 + PostgreSQL 16.14 (Docker), JDK 21; query counts from Hibernate statistics
// (getPrepareStatementCount). See study note 05.06. Video not rendered yet: scenes stay empty until publish.
export const entityLifecycle: Lesson = {
  slug: "entity-lifecycle",
  crumb: "Entity Lifecycle & Persistence Context",
  videoDir: "/videos/entity-lifecycle",
  videoVersion: "95bba880",
  scenes: timeline as Scene[],
  title: "Entity Lifecycle & Persistence Context",
  subtitle:
    "JPA, Hibernate và Spring Data JPA là ba tầng; bốn trạng thái entity; persist, merge và save; first-level cache; dirty checking; flush chạy SQL lúc nào; repository: derived query, @Query, phân trang, projection, auditing.",
  openingQuiz: {
    question: "Trong @Transactional, findById rồi setName(\"Binh\"), không gọi save(). DB có đổi không?",
    options: ["Không, phải gọi save()", "Có: dirty checking sinh 1 câu UPDATE lúc flush", "Chỉ khi readOnly", "Chỉ khi có @DynamicUpdate"],
    answer: 1,
    explain: "Đã đo 1 UPDATE. Entity managed được so với snapshot lúc flush.",
  },
  roadmap: [
    "Chặng 1: ba tầng và bốn trạng thái entity.",
    "Chặng 2: persist, merge, save và first-level cache.",
    "Chặng 3: dirty checking và flush.",
    "Chặng 4: tầng repository của Spring Data: query, phân trang, projection, auditing và soft delete.",
  ],
  sections: [
    {
      id: "layers",
      title: "Phần 1: JPA, Hibernate, Spring Data JPA",
      scene: "layers",
      intro: [
        "**JPA, Hibernate và Spring Data JPA là ba tầng giúp ứng dụng làm việc với dữ liệu qua entity: JPA đặt quy tắc, Hibernate thực thi, Spring Data JPA giảm code repository.**",
        "### Ví dụ: lưu một entity mới",
        "```java\ninterface OrderRepository extends JpaRepository<Order, Long> {}\n\n// o là entity mới\norderRepo.save(o);",
        "- `orderRepo.save(o)` chạy qua `SimpleJpaRepository.save()`, rồi gọi `persist()` hoặc `merge()`.",
        "- Hibernate mới là tầng sinh câu `INSERT` để lưu entity mới xuống DB.",
        "### Ba tầng khác nhau ở đâu?",
        "| Tầng | Vai trò | Công cụ quen thuộc |\n|---|---|---|\n| JPA | Specification (đặc tả): quy định API, không tự chạy | Interface, annotation, `EntityManager`, JPQL (ngôn ngữ truy vấn theo entity) |\n| Hibernate | Implementation (bản thực thi JPA), ORM (ánh xạ object với dữ liệu quan hệ) | Sinh SQL, quản lý cache (bộ nhớ đệm) và proxy (object đại diện) |\n| Spring Data JPA | Lớp tiện ích bên trên | `JpaRepository`, derived query (query sinh từ tên method), `Pageable` (yêu cầu phân trang) |",
        "### Transaction ở repository",
        "- `SimpleJpaRepository` đặt `@Transactional(readOnly = true)` ở class.",
        "- Method ghi đặt lại `@Transactional` để cho phép ghi dữ liệu.",
        "- Gọi `repo.findById()` mà không có transaction ở service bao ngoài thì method repository có một transaction ngắn riêng.",
        "### Bẫy hay gặp",
        "- **Spring Data JPA không phải ORM.** Nó không tự sinh SQL; Hibernate làm việc đó.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> JPA là đặc tả, không phải thư viện tự chạy SQL. Hibernate là bản thực thi JPA, chịu trách nhiệm sinh SQL, cache và proxy. Spring Data JPA cung cấp repository để giảm code, như JpaRepository và query theo tên method. Khi gọi save, lớp repository chọn persist hoặc merge rồi Hibernate thực thi việc lưu.",
      ],
      quiz: {
        question: "JpaRepository thuộc tầng nào?",
        options: ["JPA spec", "Spring Data JPA", "Hibernate", "JDBC"],
        answer: 1,
        explain: "Package org.springframework.data.jpa.repository. JPA chỉ có EntityManager, Query, annotation mapping.",
      },
    },
    {
      id: "states",
      title: "Phần 2: Bốn trạng thái của entity",
      scene: "states",
      intro: [
        "**Trạng thái entity cho biết Hibernate có đang theo dõi object hay không, để biết thay đổi nào sẽ được ghi xuống DB.**",
        "**{{persistence-context|persistence context}}** (vùng quản lý entity) là vùng nhớ Hibernate mở cho mỗi transaction. Nó là map từ `(loại entity, id)` tới object, kèm snapshot (bản chụp giá trị lúc load). Object nằm trong map thì được theo dõi (Phần 4).",
        "### Ví dụ: cùng object, trạng thái khác nhau",
        "```java\n// Trong một transaction\nCustomer c = new Customer(\"An\"); // transient\nem.persist(c);                   // managed\nem.flush();                      // ghi INSERT trước khi detach\nem.detach(c);                    // detached\nc.setName(\"Binh\");              // không được theo dõi\n\nCustomer tracked = em.find(Customer.class, c.getId());\nem.remove(tracked);              // removed",
        "### Bốn trạng thái",
        "| Trạng thái | Nghĩa là gì? | Hibernate làm gì? |\n|---|---|---|\n| Transient (mới tạo) | Vừa `new`, không ai theo dõi | Chưa quản lý object |\n| Managed (được quản lý) | Nằm trong persistence context | Có dirty checking và lazy load |\n| Detached (đã tách) | Có id nhưng không còn được theo dõi | Sửa field không tự lưu |\n| Removed (đánh dấu xoá) | Entity đã được đánh dấu xoá | Chạy `DELETE` lúc flush |",
        "- **{{dirty-checking|dirty checking}}** (kiểm tra thay đổi): Hibernate tự sinh `UPDATE` khi field của entity managed đổi.",
        "- **Lazy load** (tải khi cần): quan hệ được tải khi truy cập lần đầu (bài N+1).",
        "- **{{flush|flush}}** (đẩy SQL xuống DB): lúc Hibernate gửi các thay đổi đang chờ xuống DB.",
        "- Entity thành detached khi persistence context đóng, thường là lúc method `@Transactional` kết thúc.",
        "Đã chạy thử: sửa entity detached bên trong một transaction khác sinh **0 UPDATE**.",
        "### Bẫy hay gặp",
        "- **Có id không có nghĩa là managed.** Id không chứng minh object nằm trong context hiện tại.",
        "- **Đứng trong `@Transactional` không làm mọi object thành managed.** Entity phải được load hoặc persist trong chính context đó.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Entity có bốn trạng thái: transient, managed, detached và removed. Entity managed nằm trong persistence context nên Hibernate theo dõi thay đổi và cho phép lazy load. Khi context đóng, entity thành detached; sửa object này trong transaction khác không tự sinh UPDATE. Entity removed được đánh dấu xoá và DELETE chạy lúc flush.",
      ],
      after: [
        "Một ngoại lệ về thời điểm detached: **OSIV** ({{osiv|Open Session In View}}, `spring.jpa.open-in-view`) là cấu hình giữ persistence context mở suốt cả HTTP request, kể cả lúc controller và Jackson chạy. OSIV bật (mặc định của Boot) thì entity còn managed tới hết request; tắt OSIV thì entity thành detached ngay khi method `@Transactional` kết thúc (bài N+1 nói kỹ).",
      ],
      takeaway: {
        lines: ["Chỉ entity **managed** mới được Hibernate theo dõi. Có id hay đang đứng trong `@Transactional` đều không đủ: entity phải được load hoặc persist trong chính persistence context đó."],
      },
      quiz: {
        question: "Entity load ở transaction trước (nay đã detached), sửa field bên trong một transaction mới. Có UPDATE không?",
        options: ["Có, vì đang trong @Transactional", "Không: entity không thuộc persistence context mới nên không được dirty checking", "Có, vì entity có id", "Lỗi exception"],
        answer: 1,
        explain: "Đã đo 0 UPDATE. Chỉ entity được load hoặc persist trong chính context đó mới managed.",
      },
    },
    {
      id: "persist-merge",
      title: "Phần 3: persist, merge và save",
      scene: "merge",
      intro: [
        "**`persist`, `merge` và `save` đưa dữ liệu vào cơ chế quản lý của Hibernate, nhưng khác nhau ở object nào trở thành managed.**",
        "### Ví dụ: phải sửa bản `merge` trả về",
        "```java\n// Trong một transaction, detached là entity đã tách khỏi context cũ\nCustomer managed = em.merge(detached);\ndetached.setName(\"ignored\"); // sửa object cũ: không được theo dõi\nmanaged.setName(\"Binh\");    // sửa bản managed: được theo dõi",
        "### Ba method khác nhau ở đâu?",
        "| Method | Cách hoạt động | Object được theo dõi |\n|---|---|---|\n| `persist(e)` | Đưa entity mới vào context | Chính `e` trở thành managed |\n| `merge(e)` với entity detached | Chép dữ liệu sang bản managed rồi trả bản đó | Bản trả về; `e` vẫn detached |\n| `save(e)` | Entity mới, thường id còn `null`, thì gọi `persist`; ngược lại gọi `merge` | Tuỳ nhánh; dùng giá trị trả về |",
        "### Cách báo entity có id tự gán vẫn là mới",
        "```java\n// Field trong entity dùng version kiểu wrapper\n@Version\nprivate Long version; // null nghĩa là entity mới",
        "- Cách khác: implement `Persistable<ID>` và tự trả lời `isNew()`.",
        "- Khi Spring Data biết entity mới, `save()` chọn `persist()` thay vì `merge()`.",
        "### Entity đã managed có cần `save()` không?",
        "```java\n// Trong cùng một transaction\nCustomer c = repo.findById(id).orElseThrow();\nc.setName(\"Binh\"); // không cần repo.save(c)",
        "- `UPDATE` do dirty checking sinh lúc flush, không phải do gọi `save()` (Phần 5).",
        "- Gọi `save()` trên entity đã managed cũng vô hại: `merge()` trả về chính object đó.",
        "### Bẫy hay gặp",
        "- **Id tự gán làm `save()` chọn `merge()`.** `Tag(\"java\")` đã có id nên `merge()` chạy `SELECT` trước khi lưu entity mới.",
        "Đã chạy thử: lưu một entity mới có id tự gán theo cách trên chạy **2 câu SQL**.",
        "- **`persist()` không nhận entity detached.** Trường hợp này ném `EntityExistsException: detached entity passed to persist`.",
        "- **`remove()` không nhận entity detached.** Trường hợp này ném `IllegalArgumentException: Removing a detached instance`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> persist làm chính object mới trở thành managed, còn merge entity detached trả về một bản managed khác. save của Spring Data chọn persist nếu entity mới, ngược lại chọn merge. Với id tự gán, tôi dùng version kiểu wrapper hoặc Persistable để báo đúng trạng thái mới. Entity đã managed thì sửa trực tiếp, không cần save vì dirty checking sinh UPDATE lúc flush.",
      ],
      predict: {
        question: "`Customer managed = em.merge(detached);` rồi `detached.setName(\"ignored\")`, sau đó commit. Tên trong DB là gì?",
        options: [
          "`ignored`, vì đã merge rồi",
          "Vẫn tên cũ: `merge` trả về bản managed khác, sửa object cũ bị bỏ qua",
          "Lỗi `EntityExistsException`",
          "`null`",
        ],
        answer: 1,
        explain: "Đã đo `managed == detached` là false. Chỉ bản `managed` được theo dõi, nên luôn dùng giá trị `merge` trả về.",
      },
      widget: "merge-persist",
      widgetTitle: "persist, merge, save",
      quiz: {
        question: "Entity load bằng findById trong @Transactional rồi sửa, có cần gọi save()?",
        options: ["Bắt buộc", "Không: dirty checking lo; gọi save cũng vô hại vì merge entity đã managed trả về chính nó", "Không, nhưng phải flush", "Cần saveAndFlush"],
        answer: 1,
        explain: "save không phải thứ tạo ra UPDATE.",
      },
      parts: [
        {
          id: "dto-update",
          title: "Lưu thay đổi từ DTO: findById rồi copy, đừng merge",
          intro: [
            "**Cập nhật từ DTO (object truyền dữ liệu) là chép đúng field được phép sửa vào entity managed, để không ghi đè dữ liệu mà API không nhận.**",
            "### Ví dụ: DTO chỉ gửi trạng thái đơn hàng",
            "```java\n// Cách dễ làm sai: DTO chỉ có status\nOrder candidate = new Order();\ncandidate.setId(id);\ncandidate.setStatus(dto.status());\nem.merge(candidate); // các field còn lại đang null cũng bị chép",
            "`merge()` chép **mọi field** của object truyền vào lên bản managed. Field DTO không gửi, đang là `null` trong entity vừa dựng, có thể ghi đè dữ liệu thật trong DB.",
            "### Cách sửa: load rồi copy field cần đổi",
            "```java\n@Transactional\npublic void updateStatus(Long id, UpdateOrderDto dto) {\n    Order order = repo.findById(id).orElseThrow();\n    // Kiểm tra quy tắc nghiệp vụ trước khi sửa\n    order.setStatus(dto.status());\n}",
            "- `findById()` trong transaction lấy entity managed.",
            "- Chỉ copy field cần sửa từ DTO; những field khác giữ nguyên.",
            "- Dirty checking sinh `UPDATE`, không cần dựng entity khác để `merge()`.",
            "- Service kiểm soát field nào được đổi và có chỗ kiểm tra quy tắc nghiệp vụ.",
          ],
          quiz: {
            question: "Cách rõ ràng nhất để lưu thay đổi từ DTO vào entity?",
            options: ["merge object detached từ DTO", "Trong transaction, findById lấy bản managed rồi copy field cần sửa từ DTO vào", "persist lại", "Gọi refresh"],
            answer: 1,
            explain: "Tránh ghi đè field không mong muốn.",
          },
        },
      ],
    },
    {
      id: "first-level",
      title: "Phần 4: Persistence context và first-level cache",
      scene: "cache",
      intro: [
        "**First-level cache (bộ nhớ đệm cấp một) là persistence context giữ một instance cho mỗi `(loại entity, id)`, để các lần lấy cùng entity trong một transaction dùng chung object.**",
        "Context là một map kèm snapshot, sống theo transaction; đây là cơ chế quản lý đã giới thiệu (Phần 2).",
        "### Ví dụ: lấy cùng id hai lần",
        "```java\n// Trong cùng một transaction\nCustomer a = repo.findById(id).orElseThrow();\nCustomer b = repo.findById(id).orElseThrow();",
        "Đã chạy thử: hai lần `findById` trong cùng transaction chạy **1 query**, `a == b` là `true`.",
        "Đã chạy thử: không có transaction bao ngoài thì chạy **2 query**, `a == b` là `false`.",
        "### JPQL không phải tra cache theo id",
        "```java\nCustomer a = em.find(Customer.class, id);\nCustomer b = em.createQuery(\n    \"select c from Customer c where c.id = :id\", Customer.class)\n    .setParameter(\"id\", id).getSingleResult();",
        "Đã chạy thử: `findById` rồi JPQL cùng id chạy **2 query**, nhưng `a == b` vẫn là `true`.",
        "- JPQL vẫn chạy SQL. Nếu id đã có trong context, Hibernate trả instance cũ và **không ghi đè** giá trị của nó.",
        "- Ví dụ instance đang có tên `An`: transaction khác đổi thành `Binh` rồi commit, JPQL vẫn trả object có tên `An`.",
        "### Lấy lại dữ liệu và gỡ entity",
        "```java\nem.refresh(customer); // nạp lại dữ liệu cho entity managed\n\nem.flush(); // giữ thay đổi trước khi gỡ cả lô\nem.clear(); // lần load tiếp theo không dùng instance cũ",
        "| Thao tác | Phạm vi | Kết quả |\n|---|---|---|\n| `em.refresh(e)` | Một entity managed | Nạp lại giá trị từ DB |\n| `em.detach(e)` | Một entity | Gỡ khỏi context, thành detached |\n| `em.clear()` | Mọi entity trong context | Gỡ tất cả, thành detached |",
        "- Muốn lấy giá trị mới thì `refresh()`, hoặc `clear()` rồi load lại.",
        "- Thay đổi chưa flush của entity bị gỡ sẽ mất. Batch (xử lý theo lô) lớn thường `flush()` trước rồi `clear()` để giải phóng bộ nhớ.",
        "| Loại cache | Phạm vi sống | Mặc định |\n|---|---|---|\n| First-level cache | Một transaction | Có trong persistence context |\n| Second-level cache (bộ nhớ đệm cấp hai) | Dùng chung giữa các transaction | Tắt |",
        "### Bẫy hay gặp",
        "- **Chạy query mới không có nghĩa object được làm mới.** JPQL không ghi đè instance đã có trong context.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Persistence context là first-level cache, giữ entity theo loại và id cùng snapshot. Trong cùng transaction, lấy cùng id trả cùng một instance. JPQL vẫn chạy SQL nhưng không ghi đè object đã có, nên muốn dữ liệu mới phải refresh hoặc clear rồi load lại. detach gỡ một entity, clear gỡ tất cả; cần flush trước nếu muốn giữ thay đổi đang chờ.",
      ],
      takeaway: {
        lines: ["First-level cache sống theo transaction: cùng id thì cùng một instance. JPQL vẫn chạy SQL nhưng **không ghi đè** instance đã có; muốn giá trị mới thì `refresh()` hoặc `clear()`."],
      },
      quiz: {
        question: "em.clear() và em.detach(e) khác nhau thế nào?",
        options: ["Giống nhau", "detach gỡ một entity, clear gỡ tất cả; thay đổi chưa flush của entity bị gỡ sẽ mất", "clear xoá dữ liệu trong DB", "detach commit trước"],
        answer: 1,
        explain: "Batch lớn: flush() trước rồi clear().",
      },
    },
    {
      id: "dirty",
      title: "Phần 5: Dirty checking",
      board: {
        title: "Dirty checking: không gọi save vẫn có UPDATE",
        highlight: "không gọi save",
        chips: ["Snapshot lúc load", "So sánh lúc flush"],
        cards: [
          {
            title: "Snapshot và flush",
            diagram: {
              kind: "flow", neutral: true,
              steps: ["Load entity: chụp snapshot", "product.setStock(5)", "Flush: so từng field"],
              ok: ["Có field khác snapshot", "1 UPDATE"],
              bad: ["Giống snapshot", "0 UPDATE"],
            },
            notes: ["Gán đúng giá trị cũ, `readOnly = true` hoặc entity detached đều ra 0 UPDATE."],
            code: `@Transactional
void restock(long id) {
  Product p = repo.findById(id).orElseThrow();
  p.setStock(5); // không cần save()
}`,
            takeaway: "Entity managed tự được ghi khi flush",
          },
          {
            title: "Bẫy sửa để hiển thị",
            diagram: {
              kind: "flow",
              steps: ["order.setTotal(total * 0.9)", "Chỉ để tính hiển thị", "Commit"],
              ok: ["Tính trên DTO", "DB giữ nguyên"],
              bad: ["Sửa entity managed", "DB bị ghi đè"],
            },
            notes: ["Rollback chỉ huỷ phía DB, object Java vẫn mang giá trị đã set."],
            takeaway: "Muốn tính toán hiển thị, đừng sửa entity",
          },
        ],
        conclusion: "**Kết luận:** setter trên entity managed trong transaction là một lệnh ghi DB, dù không gọi `save()`.",
      },
      scene: "dirty",
      intro: [
        "**Dirty checking là cơ chế Hibernate so entity managed với snapshot lúc load, để tự ghi thay đổi khi flush mà không cần gọi `save()`.**",
        "### Ví dụ: setter cũng có thể ghi DB",
        "```java\n@Transactional\npublic void restock(long id) {\n    Product product = repo.findById(id).orElseThrow();\n    product.setStock(5); // không gọi save()\n}",
        "- Lúc load, Hibernate chụp snapshot của entity.",
        "- Lúc flush, Hibernate so từng field với snapshot. Có khác biệt thì sinh `UPDATE`.",
        "Đã chạy thử: gọi setter đổi giá trị mà không gọi `save()` sinh **1 UPDATE**.",
        "Đã chạy thử: gán đúng giá trị cũ, chạy trong `readOnly = true`, hoặc sửa entity detached đều sinh **0 UPDATE**.",
        "### UPDATE những cột nào?",
        "```sql\nupdate product set name=?,stock=?,version=? where id=? and version=?",
        "Đây là mẫu SQL có placeholder (chỗ giữ tham số), không phải câu lệnh để chạy trực tiếp. Mặc định Hibernate cập nhật tất cả cột được phép cập nhật, dù chỉ đổi `stock`.",
        "```java\n@Entity\n@DynamicUpdate\nclass Product {\n    @Id\n    private Long id;\n    private String name;\n    private int stock;\n    @Version\n    private Long version;\n}",
        "- `@DynamicUpdate` giới hạn phần dữ liệu cập nhật vào các cột thay đổi; cột version vẫn phục vụ kiểm tra phiên bản.",
        "### Chi phí khi context lớn",
        "- Flush duyệt mọi entity managed. Hàng chục nghìn entity khiến snapshot và việc so sánh tốn RAM, CPU.",
        "- Chỉ đọc thì dùng `readOnly` hoặc DTO projection (kết quả chỉ chứa dữ liệu cần dùng).",
        "- Xử lý theo lô thì `flush()` rồi `clear()` để không giữ mọi entity trong context.",
        "### Bẫy hay gặp",
        "- **Sửa entity chỉ để hiển thị vẫn có thể ghi DB.** `order.setTotal(total * 0.9)` trong transaction khiến giá trị giảm giá được lưu khi commit; hãy tính trên DTO.",
        "- **Rollback không phục hồi object Java.** Nó chỉ huỷ thay đổi phía DB; object vẫn mang giá trị đã set, nên sau exception đừng dùng lại object đó.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Hibernate chụp snapshot khi load entity và so sánh lúc flush. Nếu entity managed thay đổi, Hibernate tự sinh UPDATE nên không cần save. Gán lại giá trị cũ, entity detached hoặc transaction readOnly trong thử nghiệm không sinh UPDATE. Tôi không sửa entity để tính hiển thị, vì thay đổi đó có thể được lưu khi commit. Rollback chỉ huỷ phía DB, không đưa object Java về giá trị cũ.",
      ],
      widget: "dirty-check",
      widgetTitle: "Có câu UPDATE không",
      quiz: {
        question: "Exception xảy ra sau khi đã gọi setter. Object trong memory thế nào?",
        options: ["Quay về giá trị cũ", "Vẫn mang giá trị đã sửa dù DB rollback: đừng dùng lại object đó", "Bị xoá", "Thành transient"],
        answer: 1,
        explain: "Rollback chỉ huỷ phía DB.",
      },
    },
    {
      id: "flush",
      senior: true,
      title: "Phần 6: Flush: khi nào SQL thật sự chạy",
      scene: "flush",
      intro: [
        "**Flush là lúc Hibernate đẩy thay đổi đang chờ thành SQL xuống DB để đồng bộ dữ liệu trong transaction, nhưng không phải commit (chốt transaction).**",
        "### Ví dụ: có id chưa chắc đã INSERT",
        "```java\n// Trong một transaction, Customer dùng SEQUENCE\nem.persist(new Customer(\"Flush\"));\nem.createQuery(\"select count(p) from Product p\", Long.class)\n    .getSingleResult();\nem.createQuery(\"select count(c) from Customer c\", Long.class)\n    .getSingleResult();\nem.persist(new Customer(\"Native\"));\nem.createNativeQuery(\"select count(*) from customer\")\n    .getSingleResult();",
        "Đếm số câu `INSERT customer` đã chạy sau mỗi bước trong thí nghiệm này:",
        "| Bước | Thao tác | Cần quan sát |\n|---|---|---|\n| 1 | `persist(new Customer(\"Flush\"))` | Lấy id có buộc INSERT không? |\n| 2 | JPQL đếm `Product` | Query bảng khác có cần flush không? |\n| 3 | JPQL đếm `Customer` | Query có thể bị ảnh hưởng bởi dữ liệu đang chờ |\n| 4 | Persist thêm Customer rồi native query (SQL thuần) `select count(*) from customer` | SQL thuần tác động tới thời điểm flush thế nào? |",
        "### Khi nào `FlushMode.AUTO` flush?",
        "- **Trước commit.**",
        "- **Trước query có thể bị ảnh hưởng** bởi thay đổi đang chờ.",
        "- **Khi gọi `flush()` hoặc `saveAndFlush()`.**",
        "### Cách sinh id quyết định thời điểm INSERT",
        "| Cách sinh id | Lấy id thế nào? | INSERT lúc nào? |\n|---|---|---|\n| SEQUENCE (bộ cấp số trong DB) | Hibernate lấy id từ sequence trước | Có thể hoãn INSERT tới flush |\n| IDENTITY (cột tự tăng) | DB trả id sau khi INSERT dòng | `persist()` phải INSERT ngay |",
        "- Với H2 và PostgreSQL, cấu hình `@GeneratedValue` mặc định dùng SEQUENCE.",
        "### Bẫy hay gặp",
        "- **Có id không chứng minh INSERT đã chạy.** SEQUENCE cấp id trước khi cần INSERT.",
        "- **Flush không phải commit.** SQL đã gửi xuống DB vẫn nằm trong transaction chưa chốt.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Flush gửi SQL đang chờ xuống DB, còn commit mới chốt transaction. Với FlushMode.AUTO, Hibernate flush trước commit, trước query có thể bị ảnh hưởng, hoặc khi gọi flush hay saveAndFlush. SEQUENCE lấy id trước nên INSERT có thể chờ tới flush. IDENTITY cần INSERT để lấy id nên persist phải INSERT ngay.",
      ],
      predict: {
        question: "Sau bước (2), JPQL đếm `Product`, đã có bao nhiêu câu INSERT `customer` chạy?",
        options: [
          "1, vì mọi JPQL đều flush trước",
          "0: query không đụng bảng `customer` nên Hibernate chưa cần flush",
          "1, vì `persist` INSERT ngay",
          "0, vì JPQL không bao giờ flush",
        ],
        answer: 1,
        explain: "FlushMode.AUTO chỉ flush trước query có thể bị ảnh hưởng. Tới bước (3) đếm `Customer` thì mới flush.",
      },
      after: [
        "Đã đo: (1) 0 INSERT, còn chờ. (2) vẫn 0, vì Hibernate thấy query không đụng bảng `customer` nên không cần flush. (3) lên 1, flush để count thấy bản ghi mới. (4) lên 2, vì Hibernate không đọc hiểu SQL thuần nên flush tất cả cho chắc. Với IDENTITY thì khác: 1000 persist ra 1000 câu INSERT ngay lúc gọi.",
      ],
      trap: {
        title: "try/catch quanh save() và thứ tự flush",
        text: "Với SEQUENCE (hoặc bất cứ khi nào INSERT bị hoãn), `try { repo.save(x) } catch (DataIntegrityViolationException e)` thường không bắt được, vì INSERT trùng khoá chỉ chạy lúc flush khi commit, sau khi code đã ra khỏi `try`. Với IDENTITY thì INSERT chạy ngay trong `save()`, nên catch bắt được, nhưng đừng dựa vào điều đó. Cần bắt tại chỗ thì `saveAndFlush`, và đừng dùng nó trong vòng lặp. Thứ tự flush cũng cố định INSERT → UPDATE → collection → DELETE: remove rồi persist cùng email unique ném `duplicate key value violates unique constraint \"member_email_key\"`, vì INSERT chạy trước DELETE; gọi `flush()` sau delete.",
      },
      widget: "flush-timing",
      widgetTitle: "Đếm INSERT sau từng câu lệnh",
      quiz: {
        question: "Đã flush rồi exception làm rollback. Dữ liệu đã flush có vào DB không?",
        options: ["Có", "Không: flush chỉ gửi SQL trong transaction đang mở, rollback huỷ hết", "Một nửa", "Tuỳ FlushMode"],
        answer: 1,
        explain: "Transaction khác ở READ COMMITTED cũng không thấy dữ liệu flush mà chưa commit.",
      },
    },
    {
      id: "repository",
      title: "Phần 7 (Chặng 4, sang tầng repository): Repository của Spring Data: derived query và @Query",
      intro: [
        "**Repository của Spring Data JPA là lớp tiện ích bên trên Hibernate, giúp viết query bằng tên method hoặc tự khai báo query với `@Query`.**",
        "### Ví dụ: màn hình Đơn hàng của tôi",
        "Màn hình cần đơn của một khách theo trạng thái, mới nhất trước. Có hai cách khai báo query trong repository.",
        "### Cách 1: derived query",
        "**Derived query** (query suy ra từ tên method) cho Spring Data đọc tên method để tự sinh query.",
        "```java\ninterface OrderRepository extends JpaRepository<Order, Long> {\n    List<Order> findByCustomerIdAndStatusOrderByCreatedAtDesc(\n        Long customerId, OrderStatus status);\n}",
        "- Ghép điều kiện bằng `And`, `Or`; lọc bằng `Between`, `LessThan`, `In`, `IsNull`, `Containing`, `IgnoreCase`.",
        "- Sắp xếp bằng `OrderBy...Desc`; giới hạn kết quả bằng `Top10` hoặc `First`.",
        "- Ngoài `find`, dùng `countBy...` để trả số, `existsBy...` để trả `boolean`, `deleteBy...` để xoá.",
        "### Cách 2: tự viết `@Query`",
        "```java\n@Query(\"\"\"\n    select o from Order o\n    where o.customerId = :customerId and o.status = :status\n    order by o.createdAt desc\n    \"\"\")\nList<Order> findMine(@Param(\"customerId\") Long customerId,\n                     @Param(\"status\") OrderStatus status);",
        "| Cách viết | Ai viết query? | Khi nào dùng? |\n|---|---|---|\n| Derived query | Spring Data suy từ tên method | Ít điều kiện, tên ngắn và rõ |\n| `@Query` JPQL | Bạn viết theo entity và field | Tên method dài quá 2 hoặc 3 điều kiện, cần JOIN hay hàm gộp như `sum`, `group by` |\n| `@Query` native | Bạn viết SQL thuần theo bảng và cột | Cần viết trực tiếp SQL của DB |",
        "Phần so sánh bên dưới đặt cạnh nhau hai loại `@Query`: JPQL và SQL thuần.",
        "### Bẫy hay gặp",
        "- **Sai tên field trong derived query làm app không khởi động.** `findByStatuss` báo `PropertyReferenceException: No property 'statuss' found`, lỗi lộ ra trước khi người dùng bấm.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Với query ngắn, tôi dùng derived query để Spring Data sinh query từ tên method. Tên quá dài, nhiều điều kiện, cần JOIN hay hàm gộp thì tôi chuyển sang @Query. @Query có thể viết JPQL theo entity hoặc SQL thuần theo bảng, cột. Derived query kiểm tra tên field lúc khởi động nên lỗi gõ sai được phát hiện sớm.",
      ],
      widgetTitle: "Cùng một query, viết bằng JPQL hay SQL thuần",
      compare: [
        way(
          "@Query JPQL",
          `@Query("""
    select o from Order o
    where o.customerId = :customerId and o.status = :status
    order by o.createdAt desc""")
List<Order> findMine(Long customerId, OrderStatus status);`,
          [
            ask("Gõ sai tên field `o.statuss`", ok("Spring Data kiểm tra JPQL khi tạo repository: app không khởi động, báo `Query '...' validation failed for method ...`.")),
            ask("Đổi từ PostgreSQL sang MySQL", ok("JPQL dùng tên entity và field, Hibernate sinh SQL theo từng DB, không phải sửa.")),
            ask("Cần JSONB, window function, `ON CONFLICT`", bad("JPQL không có những thứ riêng của từng DB.")),
          ],
          "Viết theo entity, kiểm tra lúc khởi động, chạy được trên nhiều DB.",
        ),
        way(
          "@Query nativeQuery = true",
          `@Query(value = """
    select * from orders
    where customer_id = :customerId and status = :status
    order by created_at desc""", nativeQuery = true)
List<Order> findMine(Long customerId, String status);`,
          [
            ask("Gõ sai tên cột `statuss`", bad("Spring Data không kiểm tra SQL thuần lúc khởi động: app vẫn lên, lỗi chỉ xuất hiện khi method được gọi lần đầu.")),
            ask("Đổi từ PostgreSQL sang MySQL", bad("Câu SQL viết theo tên bảng, cột và cú pháp của một DB, có thể phải viết lại.")),
            ask("Cần JSONB, window function, `ON CONFLICT`", ok("Dùng được mọi tính năng của DB.")),
          ],
          "Toàn quyền với SQL, đổi lại mất kiểm tra sớm và tính di động.",
        ),
      ],
      after: [
        "Câu `UPDATE` hay `DELETE` trong `@Query` phải thêm `@Modifying` và chạy trong `@Transactional`. Câu này đi thẳng xuống DB, bỏ qua persistence context: entity đã load trước đó vẫn mang giá trị cũ, nên thêm `@Modifying(clearAutomatically = true)` nếu còn đọc lại trong cùng transaction.",
      ],
      takeaway: {
        lines: [
          "Query ngắn thì derived query, dài hay có JOIN thì `@Query` JPQL, chỉ dùng native khi cần tính năng riêng của DB. JPQL và derived query sai thì app không khởi động; native sai thì lỗi lúc chạy.",
        ],
      },
      quiz: {
        question: "Bạn gõ sai tên cột trong một `@Query(nativeQuery = true)`. Lỗi lộ ra khi nào?",
        options: [
          "Lúc biên dịch",
          "Lúc app khởi động, như JPQL",
          "Chỉ khi method được gọi lần đầu, vì Spring Data không kiểm tra SQL thuần lúc khởi động",
          "Không bao giờ, DB tự sửa",
        ],
        answer: 2,
        explain: "Spring Data chỉ kiểm tra JPQL (và derived query) lúc tạo repository. Native query cần test tích hợp chạy trên DB thật để bắt lỗi.",
      },
      parts: [
        {
          id: "repo-paging",
          title: "Page, Slice và countQuery",
          intro: [
            "**Phân trang với `Pageable` là lấy một phần kết quả mỗi lần, còn kiểu trả về quyết định có cần đếm tổng số dòng hay không.**",
            "### Ví dụ: lấy trang đầu, đơn mới nhất trước",
            "```java\nPageable pageable = PageRequest.of(\n    0, 20, Sort.by(\"createdAt\").descending());\nPage<Order> page = repo.findByCustomerId(customerId, pageable);",
            "Repository khai báo method nhận `Pageable`; có thể chọn `Page`, `Slice` hoặc `List` làm kiểu trả về.",
            "### Chọn kiểu trả về",
            "| Kiểu | Dữ liệu trả về | Cách lấy dữ liệu | Dùng khi nào? |\n|---|---|---|---|\n| `Page<Order>` | Nội dung trang, tổng qua `getTotalElements()` | Câu lấy dữ liệu và câu `select count(*)` để đếm tổng khi cần | Màn hình cần tổng số trang |\n| `Slice<Order>` | Nội dung và `hasNext()` (còn trang sau không) | Lấy `size + 1` dòng, không đếm | Nút Xem thêm hoặc cuộn vô tận |\n| `List<Order>` | Danh sách kết quả, không có thông tin trang | Chỉ `LIMIT`/`OFFSET` | Chỉ cần các dòng của phần đang lấy |",
            "### Bẫy hay gặp",
            "- **Đếm tổng có thể đắt hơn lấy dữ liệu.** Với bảng 50 triệu đơn hàng, `count(*)` mỗi lần chuyển trang có thể chậm hơn chính query lấy trang.",
            "- **Không cần tổng thì đừng chọn `Page`.** Màn hình không hiện kiểu `Trang 3 / 2.500` thì dùng `Slice` để tránh câu đếm.",
          ],
          predict: {
            question: "Bảng có 10.000 đơn. Method trả `Page<Order>`, gọi với trang 0, size 20. Spring Data chạy mấy câu SQL?",
            options: [
              "1 câu, có `LIMIT 20`",
              "2 câu: một câu lấy 20 dòng, một câu `count(*)` để biết tổng",
              "10.000 câu",
              "1 câu lấy 21 dòng",
            ],
            answer: 1,
            explain: "`Page` cần tổng số dòng nên chạy thêm câu đếm. Lấy 21 dòng là cách của `Slice`.",
          },
          after: [
            "Spring Data tự sinh câu đếm từ query của bạn. Với `@Query` có JOIN, câu đếm tự sinh có thể sai hoặc chậm, nên khai báo `countQuery` riêng. Nhưng **`join fetch` một collection kèm `Pageable` thì `countQuery` riêng cũng không cứu được**.",
            "Ví dụ: đơn A không có item, đơn B có hai item, màn hình muốn liệt kê cả hai. Query dữ liệu `select o from Ord o join fetch o.items` là inner join nên **bỏ đơn A**; `countQuery = \"select count(o) from Ord o\"` lại đếm cả A. Đã chạy (Boot 3.5.16, Hibernate 6.6, PostgreSQL 17), `PageRequest.of(n, 1)`: trang 0 ra `[B]` với `totalElements=2`, trang 1 ra `[]`; trang và tổng không khớp. Log còn có `HHH90003004: firstResult/maxResults specified with collection fetch; applying in memory`: Hibernate tải **cả** kết quả vào bộ nhớ rồi mới cắt trang, nên bảng lớn thì tốn RAM.",
            "Cách sửa: lấy **trang ID đơn hàng trước**, rồi tải item của các đơn trong trang. Đã chạy: `select o.id from Ord o order by o.id` phân trang ra `[A, B]` với `total=2`, rồi `select distinct o from Ord o left join fetch o.items where o.id in :ids` ra `A:0` và `B:2`, nên trang và tổng cùng tính cả A lẫn B.",
            "Trang đầu có ít dòng hơn `size` thì Spring Data biết luôn tổng số và bỏ qua câu đếm.",
          ],
          takeaway: {
            lines: ["`Page` = dữ liệu + câu `count(*)`. `Slice` = lấy `size + 1` dòng, không đếm. Query có JOIN thì tự viết `countQuery`; `join fetch` collection kèm `Pageable` thì lấy trang ID trước rồi mới tải item."],
          },
          quiz: {
            question: "App mobile có danh sách cuộn vô tận, không hiện tổng số trang. Kiểu trả về nào hợp nhất?",
            options: ["`Page<T>`", "`Slice<T>`, vì không cần câu `count(*)`", "`List<T>` không có Pageable", "`Stream<T>`"],
            answer: 1,
            explain: "`Slice` chỉ cần biết còn trang sau hay không, nên lấy thêm một dòng thay vì đếm cả bảng.",
          },
        },
        {
          id: "repo-projection",
          title: "Projection: chỉ lấy cột cần dùng",
          intro: [
            "**Projection (chọn một phần dữ liệu) là trả về kiểu nhỏ hơn entity, để màn hình chỉ đọc lấy đúng cột cần dùng mà không theo dõi cả entity.**",
            "### Ví dụ: danh sách chỉ cần mã, trạng thái và tổng tiền",
            "```java\n// Tải entity đầy đủ dù màn hình chỉ dùng ba field\nList<Order> orders = repo.findByCustomerId(customerId);",
            "- `List<Order>` tải đủ các cột và đưa từng entity vào persistence context.",
            "- Hibernate chụp snapshot cho dirty checking: nghìn dòng là nghìn snapshot mà màn hình chỉ đọc không dùng tới.",
            "### Cách 1: interface projection",
            "```java\ninterface OrderSummary {\n    Long getId();\n    OrderStatus getStatus();\n    BigDecimal getTotal();\n}\n\ninterface OrderRepository extends JpaRepository<Order, Long> {\n    List<OrderSummary> findByCustomerId(Long id);\n}",
            "Spring Data chỉ `select` ba cột tương ứng với các getter này.",
            "### Cách 2: DTO projection",
            "```java\n// File com/shop/OrderRow.java\npackage com.shop;\n\nimport java.math.BigDecimal;\n\npublic record OrderRow(Long id, OrderStatus status, BigDecimal total) {}",
            "```java\n@Query(\"\"\"\n    select new com.shop.OrderRow(o.id, o.status, o.total)\n    from Order o where o.customerId = :id\n    \"\"\")\nList<OrderRow> findRows(@Param(\"id\") Long id);",
            "| Cách trả về | Cột tải | Được theo dõi như entity? |\n|---|---|---|\n| `List<Order>` | Đủ cột của entity | Có context và snapshot |\n| Interface projection | Cột tương ứng các getter | Không |\n| DTO projection | Cột chọn trong JPQL | Không |",
            "- Kết quả projection không phải entity: không vào persistence context, không có dirty checking.",
            "- Thay đổi dữ liệu trong DTO không tự sinh `UPDATE`; projection hợp với màn hình chỉ đọc.",
          ],
          trap: {
            title: "Open projection tải lại cả entity",
            text: "Interface có method gắn `@Value(\"#{target.firstName + ' ' + target.lastName}\")` là open projection: Spring Data không biết cần cột nào nên tải đủ entity rồi mới tính. Muốn chỉ lấy vài cột thì dùng getter đúng tên field, hoặc DTO.",
          },
          takeaway: {
            lines: ["Màn hình chỉ đọc thì trả projection hoặc DTO: ít cột hơn, không snapshot, không dirty checking."],
          },
          quiz: {
            question: "Lợi ích chính của `List<OrderSummary>` (interface projection 3 getter) so với `List<Order>` cho màn hình danh sách?",
            options: [
              "Tự cache kết quả",
              "Chỉ select các cột cần, và kết quả không phải entity nên không vào persistence context, không tốn snapshot",
              "Tự động phân trang",
              "Cho phép sửa rồi tự lưu",
            ],
            answer: 1,
            explain: "Projection không được Hibernate theo dõi, nên nhẹ hơn và không có UPDATE ngoài ý muốn.",
          },
        },
        {
          id: "repo-auditing",
          title: "Auditing: tự điền created_at và updated_at",
          intro: [
            "**Auditing (tự ghi thông tin tạo và sửa) của Spring Data điền thời gian, người tạo và người sửa, để service không phải gán tay rồi bỏ sót.**",
            "### Ví dụ: tự điền `created_at` và `updated_at`",
            "```java\n@MappedSuperclass\n@EntityListeners(AuditingEntityListener.class)\nabstract class BaseEntity {\n    @CreatedDate\n    @Column(name = \"created_at\")\n    private Instant createdAt;\n\n    @LastModifiedDate\n    @Column(name = \"updated_at\")\n    private Instant updatedAt;\n}",
            "```java\n@Configuration\n@EnableJpaAuditing\nclass JpaAuditConfig {}",
            "- Field cần annotation, entity cần listener (bộ nhận sự kiện), cấu hình cần bật auditing.",
            "- `@EntityListeners(AuditingEntityListener.class)` thường đặt ở lớp cha `@MappedSuperclass BaseEntity` để các entity dùng chung.",
            "### Ghi cả người tạo và người sửa",
            "```java\n// Field trên entity hoặc BaseEntity\n@CreatedBy\nprivate String createdBy;\n\n@LastModifiedBy\nprivate String updatedBy;",
            "```java\n// Bean trong class cấu hình\n@Bean\nAuditorAware<String> auditorAware() {\n    return () -> Optional.ofNullable(\n            SecurityContextHolder.getContext().getAuthentication())\n        .filter(Authentication::isAuthenticated)\n        .filter(auth -> !(auth instanceof AnonymousAuthenticationToken))\n        .map(Authentication::getName);\n}",
            "`AuditorAware<String>` cung cấp người dùng hiện tại từ `SecurityContextHolder` cho `@CreatedBy` và `@LastModifiedBy`.",
            "### JPA callback và auditing",
            "**Callback** (hàm được gọi theo sự kiện) của JPA gồm `@PrePersist` và `@PreUpdate`, chạy trước INSERT hoặc UPDATE của entity.",
            "| Cơ chế | Cách khai báo | Khi nào chạy? |\n|---|---|---|\n| Spring Data auditing | Annotation field, listener, `@EnableJpaAuditing` | Khi thao tác đi qua entity |\n| JPA callback | Method gắn `@PrePersist` hoặc `@PreUpdate` | Trước thao tác INSERT hoặc UPDATE qua entity |",
            "### Bẫy hay gặp",
            "- **Quên `@EnableJpaAuditing` không báo lỗi.** Field auditing vẫn `null` dù đã có annotation và listener.",
            "- **Bulk update (cập nhật hàng loạt) bỏ qua entity.** `@Modifying @Query(\"update Order o set ...\")` và native query đi thẳng xuống DB, nên không chạy auditing hay callback để cập nhật `updated_at`.",
          ],
          takeaway: {
            lines: [
              "Auditing cần đủ ba thứ: annotation trên field, `AuditingEntityListener` trên entity, `@EnableJpaAuditing` ở cấu hình. Bulk update và native query bỏ qua nó.",
            ],
          },
          quiz: {
            question: "Entity có `@CreatedDate` và `@EntityListeners(AuditingEntityListener.class)`, nhưng sau khi save thì `createdAt` vẫn `null`, không có lỗi. Nguyên nhân hay gặp nhất?",
            options: [
              "Cột trong DB sai kiểu",
              "Quên `@EnableJpaAuditing` trên một class cấu hình",
              "Phải gọi `saveAndFlush`",
              "`@CreatedDate` chỉ chạy với MySQL",
            ],
            answer: 1,
            explain: "Không bật auditing thì listener không có gì để làm và field giữ nguyên `null`. Không có exception nên dễ bị bỏ sót tới khi có người hỏi dữ liệu.",
          },
        },
        {
          id: "repo-soft-delete",
          title: "Soft delete: đánh dấu xoá thay vì xoá thật",
          intro: [
            "**Soft delete (xoá mềm) là đánh dấu `deleted_at` thay vì xoá dòng, để giữ lịch sử của đơn hàng hoặc tài khoản.**",
            "### Ví dụ: `delete()` chỉ đánh dấu xoá",
            "```java\n@Entity\n@Table(name = \"orders\")\n@SQLDelete(sql = \"UPDATE orders SET deleted_at = now() WHERE id = ?\")\n@SQLRestriction(\"deleted_at IS NULL\")\nclass Order {\n    @Id\n    private Long id;\n    @Column(name = \"deleted_at\")\n    private Instant deletedAt;\n}",
            "- `repo.delete(o)` chạy câu `UPDATE` trong `@SQLDelete` thay cho `DELETE`.",
            "- `@SQLRestriction(\"deleted_at IS NULL\")` tự thêm điều kiện vào query entity do Hibernate sinh.",
            "- `@SQLRestriction` thay cho `@Where`, annotation đã bị đánh dấu lỗi thời từ Hibernate 6.3.",
            "### Giữ UNIQUE chỉ cho dòng còn sống",
            "Email của tài khoản đã xoá vẫn nằm trong bảng và chiếm giá trị UNIQUE. Trên PostgreSQL, dùng unique index có điều kiện:",
            "```sql\nCREATE UNIQUE INDEX ux_email_alive\nON users(email)\nWHERE deleted_at IS NULL;",
            "Đã chạy thử: câu SQL trên PGlite (PostgreSQL, không qua Hibernate) cho phép một dòng đã xoá và một dòng còn sống trùng giá trị; thêm dòng còn sống thứ hai báo `duplicate key`.",
            "### Bẫy hay gặp",
            "- **Native query không tự lọc dòng đã xoá.** `@SQLRestriction` chỉ áp cho query Hibernate sinh; SQL thuần phải tự thêm `deleted_at IS NULL`.",
            "- **Bảng vẫn lớn lên.** Cần job dọn dữ liệu hoặc chuyển dữ liệu cũ sang bảng lưu trữ.",
          ],
          takeaway: {
            lines: ["Soft delete = `@SQLDelete` + `@SQLRestriction`, kèm index unique có điều kiện `WHERE deleted_at IS NULL`."],
          },
          quiz: {
            question: "Tài khoản đã soft delete vẫn giữ email `a@x.com` trong bảng, và có cột `UNIQUE (email)`. Đăng ký lại bằng email đó thì sao?",
            options: [
              "Được, vì dòng cũ đã bị xoá",
              "Báo trùng, vì dòng soft delete vẫn nằm trong bảng; dùng unique index có điều kiện `WHERE deleted_at IS NULL`",
              "Hibernate tự bỏ qua dòng đã xoá",
              "Chỉ lỗi trên MySQL",
            ],
            answer: 1,
            explain: "Soft delete chỉ đặt `deleted_at`, dòng vẫn chiếm giá trị unique. Index có điều kiện chỉ ràng buộc các dòng còn sống.",
          },
        },
        {
          id: "repo-specification",
          title: "Lọc động với Specification: nhiều bộ lọc tuỳ chọn",
          intro: [
            "**`Specification<T>` là mảnh điều kiện lọc có thể ghép lúc chạy, giúp query chỉ chứa các bộ lọc người dùng đã điền.**",
            "### Ví dụ: tìm sản phẩm với ô lọc tuỳ chọn",
            "Màn hình có bốn ô: tên chứa chữ gì, danh mục, giá tối thiểu và còn bán hay không. Mỗi ô được điền hoặc bỏ trống nên có `2 x 2 x 2 x 2 = 16` tổ hợp, khác với derived query hay `@Query` có điều kiện cố định.",
            "```java\ninterface ProductRepository extends JpaRepository<Product, Long>,\n        JpaSpecificationExecutor<Product> {}\n\nstatic Specification<Product> inCategory(String category) {\n    return (root, query, cb) -> category == null\n        ? null : cb.equal(root.get(\"category\"), category);\n}\n\nstatic Specification<Product> priceAtLeast(BigDecimal min) {\n    return (root, query, cb) -> min == null\n        ? null : cb.greaterThanOrEqualTo(root.get(\"price\"), min);\n}",
            "```java\nSpecification<Product> spec = Specification.allOf(\n    inCategory(category), priceAtLeast(minPrice));\nList<Product> products = repo.findAll(spec);",
            "### Vì sao viết được bằng lambda?",
            "`Specification<T>` có một method `toPredicate(Root<T> root, CriteriaQuery<?> query, CriteriaBuilder cb)`. Nó trả `Predicate` (một điều kiện trong WHERE) của **JPA Criteria API** (API dựng query bằng Java), nên có thể viết bằng lambda.",
            "- `root` là entity trong FROM; `root.get(\"price\")` trỏ tới thuộc tính `price`.",
            "- `cb` là `CriteriaBuilder`, công cụ tạo điều kiện bằng `cb.equal`, `cb.like`, `cb.greaterThanOrEqualTo`.",
            "- Lambda trả `null` khi tham số trống; ghép bằng `and` hoặc `Specification.allOf(...)` thì Spring Data bỏ qua mảnh trả `null`.",
            "- Repository kế thừa thêm `JpaSpecificationExecutor<Product>` để có `findAll(spec)`, `findAll(spec, pageable)`, `count(spec)`, `exists(spec)`.",
            "### Những cách viết khác",
            "```java\n// Derived query cho tổ hợp đủ bốn ô\nList<Product> findByNameContainingAndCategoryAndPriceGreaterThanEqualAndActive(\n    String name, String category, BigDecimal min, Boolean active);",
            "```java\n// Nối query và gán tham số ở hai chỗ phải khớp nhau\nif (name != null) {\n    jpql += \" and p.name like :name\";\n}\n// Sau khi tạo query\nif (name != null) {\n    query.setParameter(\"name\", \"%\" + name + \"%\");\n}",
            "```java\n@Query(\"select p from Product p where (:category is null or p.category = :category)\")\nList<Product> search(@Param(\"category\") String category);",
            "```java\n// Querydsl: QProduct được sinh lúc build\nvar condition = QProduct.product.price.goe(min);",
            "| Cách | Xử lý ô tuỳ chọn | Đổi lại |\n|---|---|---|\n| Derived query | Mỗi tổ hợp một method | Bốn ô cần 16 method; thêm ô thứ năm thành 32 |\n| Nối chuỗi JPQL | Thêm điều kiện bằng `if`, rồi set tham số | Dễ lệch hai chỗ, sai cú pháp |\n| `@Query` với `(:category is null or p.category = :category)` | Một method cho mọi tổ hợp | Gọn nhưng có thể ảnh hưởng index, xem phần bẫy bên dưới |\n| Specification | Mỗi bộ lọc một mảnh, ô trống bỏ mảnh đó | Ghép điều kiện lúc chạy |\n| Querydsl | Ghép điều kiện bằng lớp `QProduct`, có kiểm tra kiểu | Cần thư viện và annotation processor (bộ sinh code lúc biên dịch); repository kế thừa `QuerydslPredicateExecutor` |",
            "### Bẫy hay gặp",
            "- **Nối trực tiếp giá trị người dùng vào JPQL gây SQL injection.** Đây là lỗi chèn lệnh qua dữ liệu đầu vào; dùng tham số query thay vì ghép giá trị vào chuỗi.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Với nhiều bộ lọc tuỳ chọn, tôi tách mỗi bộ lọc thành một Specification rồi ghép bằng allOf hoặc and. Mảnh trả null sẽ bị bỏ qua nên query chỉ có điều kiện của ô đã điền. Repository cần kế thừa JpaSpecificationExecutor để gọi findAll, phân trang, count hoặc exists với spec. Querydsl cũng ghép điều kiện nhưng dùng lớp sinh lúc build để có kiểm tra kiểu, đổi lại cần thêm thư viện và annotation processor.",
          ],
          predict: {
            question: "Người dùng chỉ điền tên \"phone\" và chọn \"còn bán\", hai ô kia trống. Câu SQL mà Specification ở dưới sinh ra có WHERE thế nào?",
            options: [
              "Đủ 4 điều kiện, hai điều kiện trống thành `? is null or ...`",
              "Chỉ 2 điều kiện: `lower(name) like ?` và `active = ?`",
              "Không có WHERE, Spring Data lọc trong Java",
              "Báo lỗi vì có tham số null",
            ],
            answer: 1,
            explain: "Mảnh nào trả `null` thì không vào câu SQL. Đã chạy: WHERE chỉ có `lower(p1_0.name) like ? escape '' and p1_0.active=?`.",
          },
          widgetTitle: "Cùng màn hình tìm sản phẩm: @Query một câu cho mọi tổ hợp hay Specification",
          compare: [
            way(
              "@Query với (:p is null or ...)",
              `@Query("""
    select p from Product p
    where (:category is null or p.category = :category)
      and (:active is null or p.active = :active)""")
List<Product> search(String category, Boolean active);

// SQL Hibernate gửi đi, mọi tổ hợp đều là câu này:
// where (? is null or p1_0.category=?)
//   and (? is null or p1_0.active=?)`,
              [
                ask("Thêm ô lọc thứ năm", ok("Thêm một dòng `and (:x is null or ...)` vào câu query.")),
                ask("Người dùng chỉ điền một ô", bad("DB vẫn nhận câu đủ mọi điều kiện, ô trống thành `null is null`. Mọi tổ hợp dùng chung một câu SQL nên có thể dùng chung một kế hoạch chạy.")),
                ask("Ô tên cần `like` không phân biệt hoa thường, ô giá cần khoảng", ok("Viết được trong JPQL, nhưng câu dài dần và khó đọc.")),
              ],
              "Ít code, nhưng một câu SQL phải phục vụ mọi tổ hợp.",
            ),
            way(
              "Specification",
              `interface ProductRepository extends JpaRepository<Product, Long>,
    JpaSpecificationExecutor<Product> {}

static Specification<Product> inCategory(String c) {
  return (root, query, cb) ->
      c == null ? null : cb.equal(root.get("category"), c);
}
static Specification<Product> priceAtLeast(BigDecimal min) {
  return (root, query, cb) ->
      min == null ? null : cb.greaterThanOrEqualTo(root.get("price"), min);
}
// nameContains, isActive viết tương tự

Specification<Product> spec = Specification.allOf(
    nameContains(f.name()), inCategory(f.category()),
    priceAtLeast(f.minPrice()), isActive(f.active()));
Page<Product> page = repo.findAll(spec,
    PageRequest.of(0, 2, Sort.by("price").descending()));`,
              [
                ask("Thêm ô lọc thứ năm", ok("Thêm một method trả `Specification` và đưa vào `allOf`.")),
                ask("Người dùng chỉ điền một ô", ok("Câu SQL chỉ có đúng điều kiện của ô đó, mỗi tổ hợp một câu riêng.")),
                ask("Gõ sai tên thuộc tính `root.get(\"pirce\")`", bad("Chuỗi tên thuộc tính không được kiểm tra lúc khởi động, lỗi chỉ lộ ra khi query chạy. JPA Metamodel (`Product_.price`) hay Querydsl khắc phục chỗ này.")),
              ],
              "Mỗi tổ hợp ra đúng câu SQL nó cần, ghép thêm `Pageable` và `Sort` như repository thường.",
            ),
          ],
          after: [
            "Đã chạy trên Spring Boot 3.5.16, Spring Data JPA 3.5.13, Hibernate 6.6.53, PostgreSQL 16.14 (Testcontainers), bật `spring.jpa.show-sql=true`, 6 sản phẩm mẫu. Hai tổ hợp khác nhau ra hai câu SQL khác nhau:",
            "- **Tên \"phone\", còn bán**: `select ... from product p1_0 where lower(p1_0.name) like ? escape '' and p1_0.active=?`, tham số `%phone%` và `true`, ra `iPhone 15` và `Galaxy Phone S24` (\"Old Phone\" bị loại vì đã ngừng bán).",
            "- **Danh mục laptop, giá từ 1000**: `select ... from product p1_0 where p1_0.category=? and p1_0.price>=?`, ra `MacBook Air` (1199) và `ThinkPad X1` (1499).",
            "- **Không điền ô nào**: `select ... from product p1_0`, không có WHERE, ra cả 6 dòng.",
            "- **Còn bán, kèm `PageRequest.of(0, 2, Sort.by(\"price\").descending())`**: hai câu, `... where p1_0.active=? order by p1_0.price desc offset ? rows fetch first ? rows only` và `select count(p1_0.id) from product p1_0 where p1_0.active=?`; trang đầu là ThinkPad X1, MacBook Air, tổng 5 dòng, 3 trang. Câu đếm cũng mang đúng điều kiện của Specification.",
            "`Specification.where(...)` vẫn hay gặp trong ví dụ cũ, nhưng trong Spring Data JPA 3.5.13 nó đã bị đánh dấu `@Deprecated`; dùng `Specification.allOf(...)` hoặc `Specification.unrestricted().and(...)`.",
          ],
          takeaway: {
            lines: [
              "Nhiều bộ lọc tuỳ chọn: mỗi bộ lọc một `Specification` trả `null` khi trống, ghép bằng `allOf`/`and`, gọi `findAll(spec, pageable)`. Mỗi tổ hợp ra đúng câu SQL nó cần.",
            ],
          },
          trap: {
            title: "Bẫy: (:p is null or col = :p) có thể làm mất index",
            text: "Câu `@Query` kiểu này gửi xuống DB cùng một chuỗi SQL cho mọi tổ hợp: đã thấy Hibernate sinh `where (? is null or p1_0.category=?) and (? is null or p1_0.active=?)`. Để xem DB xử lý ra sao, đã chạy EXPLAIN bằng `PREPARE` trực tiếp trên PostgreSQL 16.14 (không qua Hibernate), bảng 200.000 dòng có index trên `category`. Khi DB lập kế hoạch theo giá trị cụ thể (custom plan), `'laptop' is null` được rút gọn thành false nên vẫn dùng `Bitmap Index Scan on ix_product_category`. Khi DB dùng một kế hoạch chung cho mọi giá trị (generic plan, ép bằng `plan_cache_mode = force_generic_plan`), câu này ra `Seq Scan on product`, `Filter: (($1 IS NULL) OR ((category)::text = $1))`, tức quét cả bảng, trong khi câu `category = $1` vẫn dùng index ngay cả với generic plan. Ở chế độ mặc định `auto`, 7 lần chạy liên tiếp trong thử nghiệm đều chọn custom plan, nên đây là rủi ro chứ không phải lúc nào cũng xảy ra. Mỗi DB cache kế hoạch theo cách riêng; với bảng lớn hãy EXPLAIN trên DB thật, hoặc dùng Specification để mỗi tổ hợp có câu SQL riêng.",
          },
          quiz: {
            question: "Trên PostgreSQL, vì sao `where ($1 is null or category = $1)` có thể quét cả bảng dù có index trên `category`?",
            options: [
              "Vì index không dùng được với tham số",
              "Vì khi dùng kế hoạch chung cho mọi giá trị, DB không biết `$1` có null hay không, nên chọn cách chạy đúng cho cả hai trường hợp: quét cả bảng và lọc",
              "Vì `is null` luôn khoá bảng",
              "Vì Hibernate xoá index khi gặp `is null`",
            ],
            answer: 1,
            explain: "Đã chạy EXPLAIN: generic plan ra `Seq Scan` với `Filter: (($1 IS NULL) OR ...)`, còn custom plan với giá trị cụ thể vẫn dùng index. Câu `category = $1` dùng index ở cả hai.",
          },
        },
      ],
    },
  ],
  modelAnswer:
    "JPA là specification, Hibernate là implementation sinh SQL, Spring Data JPA là lớp repository bên trên. Entity có bốn trạng thái: transient, managed, detached, removed; chỉ managed mới được dirty checking, và khi tắt OSIV thì entity thành detached ngay lúc transaction kết thúc. Persistence context là first-level cache sống theo transaction: em đo hai lần findById trong cùng transaction chỉ một query và cùng một instance. Khi load, Hibernate chụp snapshot; lúc flush so field và sinh UPDATE, nên sửa entity managed không cần gọi save. save gọi persist nếu entity mới, ngược lại gọi merge, mà merge trả về một bản managed khác nên phải dùng giá trị trả về; với id tự gán thì save còn SELECT trước. Flush chạy trước commit, trước query liên quan và khi gọi flush, nên bắt lỗi constraint quanh save thường không được, phải saveAndFlush.",
  cards: [
    { q: "Entity đang managed trong một `@Transactional`. Bạn gọi `setStatus(...)` rồi return, không gọi `save`. Có UPDATE không, và khi nào thì KHÔNG có?", a: "Có: dirty checking so entity với bản chụp lúc load và sinh 1 UPDATE khi flush hoặc commit. Không có UPDATE nếu giá trị gán trùng giá trị cũ, nếu method là `readOnly = true`, hoặc nếu entity đã detached (không còn trong persistence context)." },
    { q: "Trong cùng một `@Transactional`, gọi `findById(1)` hai lần. Rồi so với hai lần gọi khi không có transaction bao ngoài. Mấy query mỗi trường hợp?", a: "Trong cùng transaction: 1 query, hai lần trả cùng một instance (first-level cache sống theo persistence context). Không có transaction bao ngoài: 2 query và hai object khác nhau, vì mỗi lần gọi mở persistence context riêng (giả định OSIV tắt)." },
    { q: "Màn hình danh sách 1000 đơn chỉ hiện mã, trạng thái, tổng tiền. Trả `List<Order>` hay projection/DTO?", a: "Projection hoặc DTO. `List<Order>` đưa 1000 entity vào persistence context và chụp 1000 snapshot cho dirty checking mà không ai sửa. Màn chỉ đọc thì lấy đúng ba cột." },
    { q: "App có danh sách cuộn vô tận, không hiện \"Trang 3/120\". Trả `Page<T>` hay `Slice<T>`?", a: "`Slice<T>`: lấy `size + 1` dòng để biết còn trang sau, không chạy câu `count(*)`. Chỉ dùng `Page<T>` khi giao diện cần tổng số trang." },
    { q: "Cần phân trang đơn kèm items, trong đó có đơn không có item. Viết `join fetch o.items` kèm `Pageable` có được không?", a: "Không nên. Đã chạy: inner join bỏ đơn rỗng, `countQuery` riêng vẫn đếm đơn rỗng nên trang và tổng lệch, và Hibernate cảnh báo `applying in memory` (cắt trang trong RAM). Lấy trang ID đơn hàng trước, rồi tải items của các đơn trong trang." },
    { q: "Test `@Transactional` lưu hai entity trùng cột UNIQUE (id gán tay) mà test PASS. Muốn test bắt được lỗi thì làm gì?", a: "Gọi `em.flush()` trước khi kết thúc. INSERT bị hoãn tới flush, và test rollback không tự flush lúc kết thúc nên DB chưa kiểm tra UNIQUE. Flush thì lỗi ném ra ngay." },
  ],
};
