import timeline from "../timelines/locking.json";
import type { Lesson, Scene } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Measured on Spring Boot 3.5 + Hibernate ORM 6.6 + PostgreSQL 16.14 (Docker), JDK 21; JDBC round trips counted with a proxy around
// the DataSource. See study note 05.08.
export const locking: Lesson = {
  slug: "locking",
  crumb: "Locking, Batch & Mapping",
  videoDir: "/videos/locking",
  videoVersion: "65d34677",
  scenes: timeline as Scene[],
  title: "Locking, Batch & Mapping",
  subtitle:
    "Lost update và ba cách giải: @Version, SELECT FOR UPDATE, UPDATE nguyên tử; batch insert và bẫy IDENTITY; bulk update với @Modifying; mapping quan hệ; equals, hashCode và Lombok @Data.",
  openingQuiz: {
    question: "Stock 10, 20 thread cùng chạy update ... set stock = stock - 1 where id = ? and stock >= 1. Kết quả?",
    options: ["Stock âm", "10 thành công, 10 trả về 0 dòng, stock cuối 0", "Deadlock", "Chỉ 1 thành công"],
    answer: 1,
    explain: "Đã đo. DB khoá dòng trong lúc update và đánh giá lại điều kiện trên giá trị mới.",
  },
  roadmap: [
    "Chặng 1: lost update, optimistic, pessimistic, UPDATE nguyên tử.",
    "Chặng 2: batch insert và bulk update.",
    "Chặng 3: mapping quan hệ, equals và hashCode.",
  ],
  sections: [
    {
      id: "locks",
      title: "Phần 1: Lost update và ba cách giải",
      scene: "locks",
      board: {
        title: "Lost update: hai người cùng ghi đè",
        highlight: "Lost update",
        chips: ["Balance 100, Tx 1 rút 50, Tx 2 rút 30", "Đúng phải là 20"],
        cards: [
          {
            title: "Timeline lost update",
            diagram: {
              kind: "flow",
              steps: ["Tx 1 và Tx 2 cùng đọc 100", "Tx 2 ghi 70, commit", "Tx 1 ghi 50 (100 - 50)"],
              ok: ["Có @Version", "Tx 1 bị từ chối"],
              bad: ["Không có @Version", "còn 50, đúng là 20"],
            },
            notes: ["Mỗi câu SELECT và UPDATE đều hợp lệ ở READ COMMITTED. Lỗi nằm ở giá trị Java đã cũ lúc ghi."],
            takeaway: "Không lỗi nào được báo, khoản rút 30 biến mất",
          },
          {
            title: "10 thread trừ 1",
            diagram: {
              kind: "pipe",
              from: "10 thread cùng đọc 100",
              via: "trừ 1 rồi ghi",
              to: "99 (đúng là 90)",
              skipped: ["@Version", "FOR UPDATE", "UPDATE nguyên tử"],
              skippedLabel: "Chưa dùng cách nào",
            },
            notes: ["Đã đo trên entity không có `@Version`: cả 10 thread cùng đọc 100 và cùng ghi 99."],
            takeaway: "Ba cách giải nằm ở các phần nhỏ bên dưới",
          },
        ],
        conclusion: "**Kết luận:** đọc vào Java rồi ghi lại trên giá trị cũ thì đè mất cập nhật của bên kia.",
      },
      intro: [
        "**Lost update (mất cập nhật) là lỗi một transaction ghi đè thay đổi của transaction khác vì tính trên dữ liệu đã đọc từ trước, nên cần bảo vệ cả việc đọc và ghi.**",
        "### Ví dụ: đọc số dư, trừ trong Java rồi ghi lại",
        "```java\n@Transactional\npublic void withdraw(Long id, long amount) {\n    Account a = accountRepo.findById(id).orElseThrow();\n    a.setBalance(a.getBalance() - amount);\n}",
        "**Dirty checking** (tự phát hiện entity đã đổi) của Hibernate sinh câu UPDATE lúc **commit** (chốt transaction). Giá trị ghi xuống là kết quả Java đã tính, không phải phép trừ trên số dư mới nhất trong DB.",
        "```sql\nUPDATE account SET balance = ? WHERE id = ?;",
        "### Vì sao khoản rút bị mất?",
        "Hai transaction cùng thao tác trên tài khoản có balance 100. Tx 1 rút 50, Tx 2 rút 30:",
        "| Thời điểm | Tx 1 | Tx 2 | Balance trong DB |\n|---|---|---|---|\n| 1 | Đọc 100 | | 100 |\n| 2 | | Đọc 100 | 100 |\n| 3 | | Tính 100 - 30, ghi 70, commit | 70 |\n| 4 | Tính 100 - 50 từ giá trị cũ, ghi 50, commit | | **50**, đúng ra là **20** |",
        "- Khoản rút 30 biến mất vì Tx 1 ghi đè kết quả của Tx 2.",
        "- **READ COMMITTED** (chỉ đọc dữ liệu đã commit), mức isolation mặc định của PostgreSQL, không ngăn được ví dụ này: từng câu SELECT và UPDATE đều hợp lệ.",
        "- Lỗi nằm ở giá trị Java đã cũ lúc ghi, không phải ở một câu SQL bị lỗi.",
        "Đã chạy thử: entity không có `@Version`, xen kẽ như bảng cho balance cuối **50**. Với 10 thread cùng đọc 100 rồi trừ 1, kết quả là **99** thay vì **90**, vì cả 10 cùng ghi 99.",
        "### Ba cách giải",
        "| Cách | Ý tưởng |\n|---|---|\n| Optimistic lock (khoá lạc quan) | Kiểm tra version khi ghi để phát hiện dữ liệu cũ |\n| Pessimistic lock (khoá bi quan) | Khoá dòng lúc đọc, bên khác phải chờ |\n| UPDATE nguyên tử | Để DB tính và ghi trong một câu có điều kiện |",
        "Ba phần nhỏ bên dưới đi vào từng cách.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Lost update xảy ra khi nhiều transaction cùng đọc một giá trị rồi tính trong Java và ghi lại, khiến bên ghi sau đè thay đổi của bên trước. Với PostgreSQL READ COMMITTED, từng câu lệnh vẫn hợp lệ nên ví dụ này không báo lỗi. Em dùng optimistic lock để phát hiện version cũ, pessimistic lock để tuần tự hoá truy cập, hoặc UPDATE nguyên tử để DB tự tính trên dữ liệu hiện tại.",
      ],
      widget: "lock-race",
      widgetTitle: "Cùng tranh một dòng",
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Đọc vào Java → tính trên giá trị đã đọc → lúc ghi giá trị đó đã cũ → ghi đè bên kia → mất cập nhật mà không có lỗi nào.",
        ],
      },
      quiz: {
        question: "Balance 100. Tx 1 và Tx 2 cùng đọc 100, Tx 2 trừ 30 rồi commit, sau đó Tx 1 trừ 50 trên giá trị đã đọc rồi commit. Balance cuối là bao nhiêu?",
        options: ["20", "50", "70", "Lỗi vì hai transaction đụng nhau"],
        answer: 1,
        explain: "Tx 1 tính 100 - 50 = 50 trên giá trị đọc từ trước và ghi đè số 70 của Tx 2. Không có lỗi nào: mỗi câu lệnh đều hợp lệ ở READ COMMITTED. Đó là lost update, và đã đo đúng con số 50.",
      },
      parts: [
        {
          id: "locks-optimistic",
          title: "Optimistic lock với @Version",
          scene: "locks-optimistic",
          board: {
            title: "@Version bắt lost update thế nào",
            highlight: "@Version",
            chips: ["Không khoá lúc đọc", "Kiểm tra version lúc ghi"],
            cards: [
              {
                title: "Câu UPDATE có version",
                diagram: {
                  kind: "flow",
                  steps: ["Đọc stock 10, version 0", "Bên kia commit: version 1", "UPDATE ... AND version = 0"],
                  ok: ["Không ai ghi trước", "ghi thành công"],
                  bad: ["Có người ghi trước", "0 dòng, bị từ chối"],
                },
                notes: ["Hibernate thêm `AND version = ?` vào câu UPDATE. Khớp 0 dòng thì ném `StaleObjectStateException`, Spring bọc thành `ObjectOptimisticLockingFailureException`."],
                code: `@Entity
          class Product {
              @Id Long id;
              int stock;
              @Version Long version;
          }`,
                takeaway: "Xung đột lộ ra thành exception, không mất dữ liệu",
              },
              {
                title: "Retry ở đâu",
                diagram: {
                  kind: "flow",
                  steps: ["Bị từ chối lúc commit", "Transaction đã rollback"],
                  ok: ["Retry ngoài @Transactional", "giao dịch mới"],
                  bad: ["Retry bên trong method", "không bắt được"],
                },
                notes: ["Exception bật ra lúc flush hoặc commit, khi method đã chạy xong. Mỗi lần thử phải đọc lại version mới nhất.", "Hoặc trả 409 Conflict cho người dùng."],
                takeaway: "Mỗi lần thử là một transaction mới",
              },
            ],
            conclusion: "**Kết luận:** optimistic lock hợp khi xung đột hiếm, bên ghi sau bị từ chối thay vì ghi đè.",
          },
          intro: [
            "**Optimistic lock (khoá lạc quan) dùng cột version để phát hiện dữ liệu đã bị sửa, thay vì khoá lúc đọc, phù hợp khi xung đột hiếm.**",
            "### Ví dụ: thêm version vào entity",
            "```java\n@Entity\nclass Account {\n    @Id Long id;\n    long balance;\n    @Version Long version;\n}",
            "Hibernate dùng version lúc đọc làm điều kiện UPDATE và tăng version lên 1 khi ghi:",
            "```sql\nUPDATE account\nSET balance = ?, version = ?\nWHERE id = ? AND version = ?;",
            "### Vì sao bắt được lost update?",
            "- Transaction khác ghi trước thì version trong DB đã tăng.",
            "- Điều kiện `WHERE id = ? AND version = ?` dùng version cũ không còn khớp, nên UPDATE ảnh hưởng **0 dòng**.",
            "- Hibernate ném `StaleObjectStateException`; Spring bọc thành `ObjectOptimisticLockingFailureException`. Code có thể bắt lớp cha `OptimisticLockingFailureException` của Spring.",
            "### Cách 1: thử lại cả transaction",
            "```java\n@Retryable(retryFor = OptimisticLockingFailureException.class, maxAttempts = 3)\npublic void withdraw(Long id, long amount) {\n    transactionalService.withdraw(id, amount);\n}",
            "- **Retry** (thử lại) phải bọc bên ngoài method `@Transactional`; trong ví dụ, `transactionalService.withdraw` là method đó trên bean khác.",
            "- Exception thường xuất hiện lúc **flush** (đẩy thay đổi xuống DB) hoặc commit, có thể sau khi thân method đã chạy xong. Transaction thất bại phải rollback, tức huỷ thay đổi.",
            "- Mỗi lần thử cần transaction mới, đọc lại dữ liệu và version mới nhất, không dùng lại kết quả cũ.",
            "### Cách 2: yêu cầu người dùng tải lại",
            "```text\n409 Conflict",
            "- Với form chỉnh sửa, gửi `version` về client cùng form; lúc lưu, so version gửi lên với version trong DB.",
            "- Nếu dữ liệu đã bị người khác sửa, trả **409 Conflict** và báo người dùng tải lại.",
            "### Khi nào nên dùng?",
            "| Tình huống | Đánh đổi |\n|---|---|\n| Xung đột hiếm, như form chỉnh sửa | Không cần khoá lúc đọc, kiểm tra lúc ghi |\n| Tranh mua liên tục | Phần lớn request bị từ chối rồi retry, tốn tài nguyên |",
            "### Bẫy hay gặp",
            "- **Chỉ thử lại đoạn ghi hoặc dùng lại transaction cũ:** không đọc được dữ liệu và version mới để tính lại.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Em dùng `@Version` để Hibernate kiểm tra version lúc UPDATE và tăng version khi ghi thành công. Nếu transaction khác đã sửa dòng, UPDATE khớp 0 dòng và Spring báo optimistic locking failure. Em thử lại cả transaction từ bên ngoài, hoặc trả 409 để người dùng tải lại form. Cách này hợp khi ít xung đột, không hợp cảnh tranh mua liên tục.",
          ],
          widgetTitle: "Cùng một entity, có và không có @Version",
          compare: [
            way(
              "Không có @Version",
              `@Entity
class Account {
    @Id Long id;
    long balance;
}

@Transactional
void withdraw(Long id, long amount) {
    Account a = repo.findById(id).orElseThrow();
    a.setBalance(a.getBalance() - amount);
}`,
              [
                ask("Câu UPDATE lúc commit", bad("`update account set balance=? where id=?`: không kiểm tra gì về giá trị đã đọc.")),
                ask("Hai transaction xen kẽ", bad("Đã đo: balance 100, rút 50 và 30 xen kẽ như timeline ở trên, cuối còn **50** (đúng là 20). Không có exception nào.")),
              ],
              "Bên ghi sau âm thầm đè bên ghi trước.",
            ),
            way(
              "Có @Version",
              `@Entity
class Product {
    @Id Long id;
    int stock;
    @Version Long version;
}

@Transactional
void take(Long id, int q) {
    Product p = repo.findById(id).orElseThrow();
    p.setStock(p.getStock() - q);
}`,
              [
                ask("Câu UPDATE lúc commit", ok("Đã đo: `update product set name=?,stock=?,version=? where id=? and version=?`.")),
                ask("Hai transaction xen kẽ", ok("Đã đo: stock 10, version 0. Bên kia trừ 1 và commit trước (stock 9, version 1). Bên mình ghi với `version=0`, khớp 0 dòng, nhận `ObjectOptimisticLockingFailureException`. DB giữ stock 9, version 1: bên sau bị từ chối thay vì ghi đè.")),
              ],
              "Xung đột lộ ra thành exception, không mất dữ liệu.",
            ),
          ],
          quiz: {
            question: "Vì sao retry khi gặp `OptimisticLockingFailureException` phải đặt bên ngoài method `@Transactional`?",
            options: [
              "Vì Spring cấm bắt exception trong transaction",
              "Vì exception bật ra lúc commit, khi transaction đã rollback; mỗi lần thử phải là một transaction mới đọc lại dữ liệu",
              "Vì retry bên trong sẽ chạy nhanh quá",
              "Vì @Version chỉ hoạt động ngoài transaction",
            ],
            answer: 1,
            explain: "Exception thường xuất hiện lúc flush hoặc commit, sau khi code trong method đã chạy xong, nên retry bên trong method không bắt được nó, và transaction đó đã rollback. Mỗi lần thử phải đọc lại version mới nhất trong một transaction mới. Spring không cấm bắt exception, và @Version cần transaction để ghi.",
          },
        },
        {
          id: "locks-pessimistic",
          title: "Pessimistic lock: SELECT ... FOR UPDATE",
          scene: "locks-pessimistic",
          intro: [
            "**Pessimistic lock (khoá bi quan) khoá dòng ngay lúc đọc để transaction khác phải chờ trước khi cùng sửa dữ liệu.**",
            "### Ví dụ: đọc tài khoản kèm khoá ghi",
            "```java\n@Lock(LockModeType.PESSIMISTIC_WRITE)\n@Query(\"select a from Account a where a.id = :id\")\nOptional<Account> findForUpdate(@Param(\"id\") Long id);",
            "```java\n@Transactional\npublic void withdraw(Long id, long amount) {\n    Account a = accountRepo.findForUpdate(id).orElseThrow();\n    a.setBalance(a.getBalance() - amount);\n}",
            "- Khoá sống tới khi transaction commit hoặc rollback.",
            "- Transaction khác muốn lấy khoá ghi cùng dòng phải chờ bên giữ khoá kết thúc, rồi mới đọc được giá trị mới.",
            "### SQL khác nhau theo DB",
            "| DB và Hibernate | Khoá sinh ra | Ảnh hưởng |\n|---|---|---|\n| PostgreSQL, Hibernate 6 | `FOR NO KEY UPDATE` | Chặn bên khác sửa hoặc lấy khoá ghi cùng dòng, nhưng không chặn thêm dòng con có khoá ngoại trỏ tới nó |\n| MySQL | `FOR UPDATE` | Dùng khoá ghi của MySQL |",
            "PostgreSQL dùng `FOR KEY SHARE` (khoá chia sẻ để kiểm tra khoá ngoại) khi thêm dòng con. `FOR NO KEY UPDATE` nhẹ hơn `FOR UPDATE` một bậc vì không xung đột với khoá này.",
            "### Cách không chờ: NOWAIT",
            "```java\n@Lock(LockModeType.PESSIMISTIC_WRITE)\n@QueryHints(@QueryHint(\n    name = \"jakarta.persistence.lock.timeout\", value = \"0\"))\n@Query(\"select a from Account a where a.id = :id\")\nOptional<Account> findForUpdateNoWait(@Param(\"id\") Long id);",
            "Đặt lock timeout bằng 0 để yêu cầu `NOWAIT`: không đứng chờ dòng đang bị khoá.",
            "### Cách lấy job: SKIP LOCKED",
            "```sql\nSELECT * FROM job ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED;",
            "Với hàng đợi job trên PostgreSQL, `SKIP LOCKED` bỏ qua dòng đang bị khoá và lấy dòng kế tiếp. Nhiều worker lấy việc song song mà không chờ nhau; câu lệnh vẫn phải chạy trong transaction.",
            "### Bẫy hay gặp",
            "- **Gọi `@Lock` ngoài transaction:** cần `@Transactional`; đã chạy thử và nhận `InvalidDataAccessApiUsageException: Query requires transaction be in progress`.",
            "- **Deadlock** (vòng chờ khoá): Tx 1 giữ A chờ B, Tx 2 giữ B chờ A; hai bên chờ tới khi DB phát hiện và huỷ một transaction.",
            "- **Khoá khác thứ tự:** mọi transaction phải khoá cùng thứ tự, ví dụ id nhỏ trước. Nếu cùng lấy A rồi B, bên tới sau chờ ở A chứ không giữ B trong lúc chờ A, nên không tạo vòng chờ này.",
            "- **Gọi API ngoài khi giữ khoá:** request khác trên cùng dòng phải xếp hàng, còn connection bị giữ lâu. Giữ transaction ngắn.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Em dùng `PESSIMISTIC_WRITE` trong transaction để khoá dòng lúc đọc, giữ khoá tới commit hoặc rollback. Trên PostgreSQL với Hibernate 6, SQL dùng `FOR NO KEY UPDATE`, còn MySQL dùng `FOR UPDATE`. Em khoá các dòng theo cùng thứ tự và tránh gọi API ngoài để giảm deadlock và thời gian chờ. Nếu không muốn chờ, em dùng NOWAIT; với hàng đợi job, em dùng SKIP LOCKED.",
          ],
          widgetTitle: "Thread A giữ khoá 1000 ms, thread B tới sau",
          compare: [
            way(
              "Chờ (PESSIMISTIC_WRITE)",
              `@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select a from Account a where a.id = :id")
Optional<Account> findForUpdate(@Param("id") Long id);`,
              [
                ask("SQL sinh ra trên PostgreSQL", ok("Đã đo: `select a1_0.id,a1_0.balance from account a1_0 where a1_0.id=? for no key update`.")),
                ask("A khoá, ngủ 1000 ms rồi trừ 50; B trừ 30", ok("Đã đo: B chờ **1125 ms** cho tới khi A commit, rồi đọc 50 và trừ tiếp. Balance cuối **20**, đúng.")),
              ],
              "Bên sau chờ, không mất cập nhật.",
            ),
            way(
              "Không chờ (NOWAIT)",
              `@Lock(LockModeType.PESSIMISTIC_WRITE)
@QueryHints(@QueryHint(
    name = "jakarta.persistence.lock.timeout", value = "0"))
@Query("select a from Account a where a.id = :id")
Optional<Account> findForUpdateNoWait(@Param("id") Long id);`,
              [
                ask("SQL sinh ra trên PostgreSQL", ok("Đã đo: `... for no key update nowait`.")),
                ask("A khoá, ngủ 1000 ms rồi trừ 50; B trừ 30", bad("Đã đo: B không chờ mà nhận ngay `PessimisticLockingFailureException`, gốc là `PSQLException: could not obtain lock on row in relation \"account\"`. Code phải tự báo lỗi hoặc thử lại.")),
              ],
              "Bên sau thất bại ngay thay vì chờ.",
            ),
          ],
          quiz: {
            question: "Chuyển tiền A sang B và B sang A cùng lúc với FOR UPDATE. Tránh deadlock thế nào?",
            options: ["Dùng SERIALIZABLE", "Luôn khoá theo thứ tự id tăng dần bất kể chiều chuyển", "Thêm @Version", "Tăng timeout"],
            answer: 1,
            explain: "Cùng thứ tự thì bên sau chỉ chờ, không vòng chờ nhau.",
          },
        },
        {
          id: "locks-atomic",
          title: "Câu UPDATE nguyên tử có điều kiện",
          scene: "locks-atomic",
          intro: [
            "**UPDATE nguyên tử có điều kiện để DB tự tính và ghi trong một câu, tránh ghi đè dữ liệu cũ khi trừ kho hoặc trừ tiền, là cách đơn giản và nhanh nhất cho phép trừ dạng này.**",
            "### Ví dụ: trừ kho chỉ khi còn đủ hàng",
            "```java\n@Transactional\n@Modifying\n@Query(\"update Product p set p.stock = p.stock - :q \"\n     + \"where p.id = :id and p.stock >= :q\")\nint decreaseStock(@Param(\"id\") Long id, @Param(\"q\") int q);",
            "- Không đọc stock trước vào Java, nên không có kết quả tính trên giá trị cũ để ghi đè.",
            "- Method trả **số dòng bị ảnh hưởng**: 1 là mua được, 0 là không khớp điều kiện, tức hết hoặc không đủ hàng với sản phẩm đang mua.",
            "### Vì sao không bị lost update?",
            "| Bước | Transaction đầu | Transaction sau |\n|---|---|---|\n| 1 | UPDATE và giữ khoá dòng | UPDATE cùng dòng phải chờ |\n| 2 | Commit, nhả khoá | Đọc lại giá trị mới |\n| 3 | | Kiểm tra lại `stock >= :q`: đủ thì trừ tiếp, không đủ thì khớp 0 dòng |",
            "PostgreSQL giữ khoá dòng tới hết transaction. Việc kiểm tra lại điều kiện trên giá trị mới giải thích vì sao câu hỏi mở đầu có 10 lần thành công và stock không âm.",
            "### So với đọc rồi trừ trong Java",
            "| Cách | Nơi tính phép trừ | Rủi ro |\n|---|---|---|\n| Đọc rồi trừ trong Java | Giá trị đã đọc trước đó | Có thể ghi đè thay đổi của bên khác |\n| UPDATE có điều kiện | DB tính trên dòng được khoá | Không ghi đè từ giá trị Java cũ, nhưng logic nằm trong SQL |",
            "### Bẫy hay gặp",
            "- **Quy tắc phức tạp:** logic nằm trong SQL nên khó áp dụng khi có khuyến mãi hoặc liên quan nhiều bảng.",
            "- **Entity đã load vẫn giữ stock cũ:** đây là **bulk update** (cập nhật trực tiếp bằng câu lệnh), bỏ qua **persistence context** (bộ nhớ các entity đang được quản lý).",
            "- **`@Version` không tự tăng:** phải tự thêm `set p.version = p.version + 1` nếu cần tăng version trong câu update. Phần bulk update giải thích kỹ hơn (Phần 3).",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Với phép trừ kho đơn giản, em dùng UPDATE tính trực tiếp trong DB và thêm điều kiện `stock >= :q`. PostgreSQL khoá dòng, bên sau chờ rồi kiểm tra lại điều kiện trên giá trị mới nên không trừ quá số hàng còn lại. Em kiểm tra số dòng bị ảnh hưởng để biết mua được hay hết hàng. Đây vẫn là bulk update, bỏ qua persistence context và không tự tăng `@Version`.",
          ],
          widgetTitle: "Trừ kho khi nhiều người cùng mua",
          compare: [
            way(
              "Đọc rồi trừ trong Java",
              `@Transactional
void buy(Long id, int q) {
    Product p = repo.findById(id).orElseThrow();
    if (p.getStock() < q) throw new OutOfStockException(id);
    p.setStock(p.getStock() - q);
}`,
              [
                ask("Nhiều thread cùng trừ 1", bad("Đã đo với kiểu đọc rồi trừ này, không có @Version: 10 thread trừ 1 từ 100 còn **99**, đúng là 90.")),
                ask("Kiểm tra hết hàng", bad("`if` chạy trên giá trị đã đọc, có thể đã cũ lúc ghi, nên hai người cùng thấy \"còn 1\" và cùng mua.")),
              ],
              "Đúng khi chạy một mình, sai khi chạy song song.",
            ),
            way(
              "UPDATE có điều kiện",
              `@Modifying
@Query("update Product p set p.stock = p.stock - :q " +
       "where p.id = :id and p.stock >= :q")
int decrease(@Param("id") Long id, @Param("q") int q);

@Transactional
void buy(Long id, int q) {
    if (repo.decrease(id, q) == 0) throw new OutOfStockException(id);
}`,
              [
                ask("Nhiều thread cùng trừ 1", ok("Đã đo: stock 10, **20 thread** cùng mua 1: đúng 10 thành công, 10 nhận 0 dòng, stock cuối **0**, không âm.")),
                ask("Kiểm tra hết hàng", ok("Điều kiện `stock >= :q` được DB kiểm tra lại trên giá trị mới nhất, trong cùng câu ghi.")),
              ],
              "Một câu, không cần version hay khoá tay.",
            ),
          ],
          takeaway: {
            title: "Chọn cách nào",
            lines: [
              "**@Version**: xung đột hiếm, form chỉnh sửa. Bị từ chối thì thử lại hoặc trả 409.",
              "**FOR UPDATE**: cần đọc rồi quyết định trên giá trị mới nhất, chấp nhận bên sau chờ. Khoá theo cùng thứ tự.",
              "**UPDATE có điều kiện**: trừ kho, trừ tiền với quy tắc đơn giản. Một câu, nhanh nhất.",
            ],
          },
          quiz: {
            question: "Stock 1. Hai transaction cùng chạy `update ... set stock = stock - 1 where id = ? and stock >= 1`. Transaction thứ hai thấy gì?",
            options: [
              "Nó cũng trừ được, stock thành -1",
              "Nó chờ bên đầu commit, đọc lại stock = 0, điều kiện sai nên khớp 0 dòng",
              "PostgreSQL báo deadlock",
              "Nó trừ trên giá trị 1 đã đọc từ trước, stock thành 0 cho cả hai",
            ],
            answer: 1,
            explain: "UPDATE khoá dòng; bên sau chờ, rồi kiểm tra lại WHERE trên giá trị mới (0). Không âm, không deadlock vì chỉ có một dòng, và không có giá trị cũ nào trong Java để ghi đè.",
          },
        },
      ],
    },
    {
      id: "batch",
      senior: true,
      title: "Phần 2: Batch insert và bẫy IDENTITY",
      scene: "batch",
      intro: [
        "**JDBC batching (gom lệnh theo lô) gửi nhiều câu INSERT cùng dạng trong một lần xuống DB để giảm round trip (lượt gửi lệnh tới DB) khi một transaction ghi nhiều dòng.**",
        "### Ví dụ: bật batching trong Hibernate",
        "```text\nspring.jpa.properties.hibernate.jdbc.batch_size=50\nspring.jpa.properties.hibernate.order_inserts=true\nspring.jpa.properties.hibernate.order_updates=true",
        "- `hibernate.jdbc.batch_size=50` đặt số lệnh trong mỗi lô.",
        "- `order_inserts` và `order_updates` xếp các câu cùng bảng đứng liền nhau để gom lô.",
        "- Phần trước xử lý nhiều transaction cùng ghi một dòng; ở đây là một transaction ghi rất nhiều dòng (Phần 1).",
        "### Cách sinh id: IDENTITY",
        "DB chỉ sinh id lúc INSERT, trong khi Hibernate cần id ngay khi `persist`.",
        "```java\n@Id\n@GeneratedValue(strategy = GenerationType.IDENTITY)\nLong id;",
        "- **Persistence context** (bộ nhớ đệm các entity transaction đang quản lý) tra entity theo id, nên Hibernate phải lấy id ngay thay vì chờ gom INSERT.",
        "### Cách viết để gom được INSERT: SEQUENCE",
        "```java\n@Id\n@GeneratedValue(strategy = GenerationType.SEQUENCE, generator = \"item_ids\")\n@SequenceGenerator(name = \"item_ids\", sequenceName = \"item_seq\", allocationSize = 50)\nLong id;",
        "SEQUENCE cấp id trước INSERT, nên Hibernate có thể dồn INSERT tới lúc flush rồi gom batch. `allocationSize` phải khớp `INCREMENT BY` của sequence trong DB.",
        "| Cách sinh id | Khi có id | Gom JDBC batch cho INSERT |\n|---|---|---|\n| IDENTITY | Sau INSERT | Không, phải INSERT ngay từng dòng |\n| SEQUENCE | Trước INSERT | Có thể dồn INSERT rồi gom lô |",
        "### Bẫy hay gặp",
        "- **Chỉ bật batch size nhưng vẫn dùng IDENTITY:** Hibernate vẫn phải INSERT lẻ để lấy id, nên cấu hình batch không đủ.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> JDBC batching giúp một transaction gửi nhiều INSERT cùng dạng theo lô thay vì gửi lẻ. Em bật batch size và sắp xếp INSERT, UPDATE theo bảng. Nhưng IDENTITY cần INSERT ngay để lấy id nên không gom được INSERT; em dùng SEQUENCE để có id trước. Khi đó Hibernate mới có thể giữ INSERT tới lúc flush và gửi theo batch.",
      ],
      predict: {
        question: "Bật `batch_size=50`, lưu 1 000 entity có id `GenerationType.IDENTITY`. Hibernate gửi bao nhiêu batch?",
        options: [
          "20 batch, mỗi batch 50 câu INSERT",
          "1 batch chứa cả 1 000 câu",
          "0 batch: 1 000 câu INSERT lẻ, vì phải INSERT ngay để lấy id",
          "50 batch, mỗi batch 20 câu",
        ],
        answer: 2,
        explain: "IDENTITY chỉ có id sau INSERT, mà Hibernate cần id ngay khi `persist`, nên nó INSERT từng dòng và batching bị tắt. Đã đo: 1 000 câu INSERT lẻ, 0 batch. Đổi sang SEQUENCE với `allocationSize = 50` mới ra 20 batch.",
      },
      widget: "batch-insert",
      widgetTitle: "IDENTITY và SEQUENCE",
      after: [
        "Vì cần id ngay, Hibernate phải INSERT từng dòng ngay lập tức, và **batching bị tắt**. Với `SEQUENCE` và `allocationSize = 50`, Hibernate gọi `nextval` một lần rồi tự cấp 50 id trong bộ nhớ, INSERT được dồn tới lúc flush và gom thành batch.",
        "Đã đo 1 000 entity: IDENTITY ra 1 000 câu INSERT lẻ, 0 batch; SEQUENCE ra 1 000 / 50 = **20** lần `nextval` và **20** lần `executeBatch`.",
        "Batch lớn: gọi `flush()` (gửi các INSERT đang chờ) rồi `clear()` (bỏ mọi entity khỏi persistence context, giải phóng object và bản chụp dùng cho dirty checking) mỗi 50 dòng. Đã đo 50 000 entity: cuối transaction context còn 0 entity thay vì 50 000. Hàng triệu dòng thì bỏ qua JPA: `JdbcTemplate.batchUpdate` hoặc lệnh `COPY` của PostgreSQL (nạp dữ liệu hàng loạt từ file hay luồng). `allocationSize` phải khớp `INCREMENT BY` của sequence trong DB, lệch thì có thể sinh trùng id.",
      ],
      takeaway: {
        lines: [
          "Batch insert với JPA: `SEQUENCE` có `allocationSize` khớp `INCREMENT BY`, cộng `flush()` và `clear()` mỗi lô.",
          "Hàng triệu dòng thì bỏ qua JPA: `JdbcTemplate.batchUpdate` hoặc `COPY`.",
        ],
      },
      quiz: {
        question: "Vì sao IDENTITY làm hỏng JDBC batching?",
        options: ["Vì chậm", "Hibernate cần id ngay khi persist mà IDENTITY chỉ có id sau INSERT, nên phải INSERT ngay từng dòng", "Vì PostgreSQL không hỗ trợ", "Vì thiếu order_inserts"],
        answer: 1,
        explain: "Đổi sang SEQUENCE với allocationSize.",
      },
    },
    {
      id: "bulk",
      title: "Phần 3: Bulk update với @Modifying",
      scene: "bulk",
      intro: [
        "**Bulk update (cập nhật trực tiếp bằng câu lệnh) dùng `@Modifying` cùng `@Query` để sửa DB mà không đi qua persistence context, nên cần xử lý entity đã load để tránh dùng dữ liệu cũ.**",
        "### Ví dụ: đặt stock về 0",
        "```java\n@Transactional\n@Modifying\n@Query(\"update Product p set p.stock = 0 where p.id = :id\")\nint resetStock(@Param(\"id\") Long id);",
        "UPDATE nguyên tử cũng là một bulk update qua `@Modifying`; ở đây ta xem ảnh hưởng lên entity đã load (Phần 1).",
        "### Vì sao đọc lại vẫn thấy stock cũ?",
        "- Câu update chạy thẳng xuống DB, không sửa object đang nằm trong persistence context.",
        "- `findById` có thể trả lại đúng instance đã load thay vì đọc dữ liệu mới từ DB.",
        "Đã chạy thử: load stock **10**, bulk update về **0**, rồi `findById` vẫn thấy **10** và cùng instance. Thêm `clearAutomatically = true` thì lần đọc sau thấy **0**.",
        "### Cách viết: flush trước, clear sau",
        "```java\n@Transactional\n@Modifying(flushAutomatically = true, clearAutomatically = true)\n@Query(\"update Product p set p.stock = 0 where p.id = :id\")\nint resetStock(@Param(\"id\") Long id);",
        "| Tuỳ chọn | Việc làm | Cần nhớ |\n|---|---|---|\n| `flushAutomatically = true` | Flush thay đổi đang chờ trước bulk update | Giữ lại thay đổi chưa ghi của các entity khác |\n| `clearAutomatically = true` | Xoá entity khỏi context sau bulk update | Lần đọc sau lấy dữ liệu mới, nhưng thay đổi chưa flush sẽ mất nếu không flush trước |",
        "### Bẫy hay gặp",
        "- **Chỉ clear mà chưa flush:** mất cả những thay đổi chưa flush của entity khác trong context. Thêm `flushAutomatically = true` để ghi chúng trước khi chạy bulk.",
        "- **Gọi ngoài transaction:** `@Modifying` cần transaction; đã chạy thử và nhận `InvalidDataAccessApiUsageException: Executing an update/delete query`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> `@Modifying` với query update chạy trực tiếp xuống DB, bỏ qua persistence context nên entity đã load vẫn giữ giá trị cũ. Em dùng `clearAutomatically` để lần đọc sau lấy dữ liệu mới. Trước khi clear, em bật `flushAutomatically` để không mất thay đổi chưa flush của entity khác. Method bulk update vẫn phải chạy trong transaction.",
      ],
      predict: {
        question: "Trong một transaction: load product (stock 10, có `@Version`), bulk update đặt stock = 0, rồi `setStock(getStock() - 1)` trên entity đã load và flush. DB cuối thế nào?",
        options: [
          "Stock 0, vì bulk update chạy sau cùng trong DB",
          "Stock 9: kết quả bulk update bị ghi đè, không có xung đột nào",
          "Ném `OptimisticLockingFailureException` vì `@Version` phát hiện xung đột",
          "Stock -1, vì trừ tiếp từ 0",
        ],
        answer: 1,
        explain: "Bulk update không tăng `@Version` và không sửa entity trong bộ nhớ, nên entity vẫn là 10, trừ 1 ra 9, và `where version=0` vẫn khớp. Đã đo: DB cuối stock 9, version 1.",
      },
      widget: "bulk-update",
      widgetTitle: "Bulk update và entity đã load",
      after: [
        "Bẫy nguy hiểm nhất, đã đo theo bốn bước trong một transaction:",
        "- **(1)** load product: stock 10, version 0.",
        "- **(2)** bulk update đặt stock = 0 trong DB; version vẫn là 0 vì bulk update không đụng tới `@Version`, còn entity trong bộ nhớ vẫn là 10.",
        "- **(3)** `setStock(getStock() - 1)` trên entity cũ: 10 - 1 = 9.",
        "- **(4)** lúc flush, Hibernate ghi `... where id=? and version=0`; version trong DB vẫn là 0 nên **khớp**, không có xung đột nào được phát hiện.",
        "DB cuối **stock 9, version 1**: kết quả bulk update bị ghi đè.",
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: [
          "Bulk update không qua persistence context và không tăng `@Version` → entity đã load giữ giá trị cũ → flush ghi đè kết quả bulk mà không báo xung đột.",
        ],
      },
      quiz: {
        question: "clearAutomatically = true có rủi ro gì?",
        options: ["Không có", "Xoá luôn thay đổi chưa flush của entity khác; thêm flushAutomatically = true", "Làm chậm DB", "Tắt @Version"],
        answer: 1,
        explain: "Flush trước rồi mới chạy bulk.",
      },
    },
    {
      id: "mapping",
      title: "Phần 4: Mapping quan hệ",
      scene: "mapping",
      intro: [
        "**Mapping quan hệ là khai báo cách entity liên kết qua khoá ngoại để Hibernate lưu đúng quan hệ; với quan hệ hai chiều, code phải đồng bộ cả hai phía.**",
        "### Ví dụ: Order và OrderItem",
        "```java\n@Entity\n@Table(name = \"orders\")\nclass Order {\n    @Id @GeneratedValue Long id;\n    @OneToMany(mappedBy = \"order\")\n    List<OrderItem> items = new ArrayList<>();\n\n    public void addItem(OrderItem item) {\n        items.add(item);\n        item.order = this;\n    }\n\n    public void removeItem(OrderItem item) {\n        items.remove(item);\n        item.order = null;\n    }\n}\n\n@Entity\nclass OrderItem {\n    @Id @GeneratedValue Long id;\n    String sku;\n    @ManyToOne(fetch = FetchType.LAZY)\n    @JoinColumn(name = \"order_id\")\n    Order order;\n\n    protected OrderItem() {}\n\n    public OrderItem(String sku) {\n        this.sku = sku;\n    }\n}",
        "**Owner** (phía quyết định khoá ngoại) là phía có `@JoinColumn`, thường là `@ManyToOne`. Ở đây `OrderItem` giữ `order_id`; phía `mappedBy` không quyết định giá trị khoá ngoại khi ghi.",
        "### Code sai: chỉ thêm vào collection",
        "```java\norder.items.add(item);\nem.persist(order);\nem.persist(item);",
        "| Bước | Điều xảy ra |\n|---|---|\n| Chỉ `order.getItems().add(item)` hoặc thêm trực tiếp vào List | Collection đổi trong bộ nhớ, nhưng đây là phía `mappedBy` |\n| Quên `item.setOrder(order)` hoặc gán `item.order` | Phía owner vẫn null |\n| Persist item trực tiếp hoặc qua `cascade = PERSIST` | INSERT có `order_id` null, hoặc lỗi NOT NULL nếu cột bắt buộc |\n| Chỉ `save(order)` và không cascade | Item không được INSERT |",
        "### Cách sửa: helper cập nhật cả hai phía",
        "```java\norder.addItem(item);\nem.persist(order);\nem.persist(item);",
        "- `addItem` vừa thêm vào List vừa đặt `item.order`; `removeItem` làm ngược lại. Đừng chỉ sửa collection rồi quên phía owner.",
        "- Nếu cấu hình `cascade = PERSIST`, persist order sẽ persist cả item, không cần `em.persist(item)` riêng.",
        "Đã chạy thử: Boot **3.5.16**, PostgreSQL **17**, entity id gán tay. Không cascade, chỉ thêm item rồi persist order: bảng item **rỗng**.",
        "Đã chạy thử: persist thêm item nhưng không đặt order, dòng **i2** có `order_id` **NULL**.",
        "Đã chạy thử: đặt cả hai phía và persist cả hai, dòng **i3** có `order_id = C`.",
        "Đã chạy thử: có `cascade = PERSIST` nhưng chỉ sửa collection, dòng **c1** vẫn có `order_id` **NULL**.",
        "### Chọn cách tải và hướng quan hệ",
        "| Lựa chọn | Ý nghĩa và lý do |\n|---|---|\n| LAZY | Chỉ tải khi code dùng tới; nên đặt cho mọi association |\n| EAGER | Tải ngay cùng cha, có thể kéo dữ liệu không cần và gây N+1 |\n| `@ManyToOne` một chiều | Ưu tiên vì ít code đồng bộ, tránh vô tình load collection lớn |",
        "**Association** (liên kết giữa entity) có thể gây **N+1** (một câu lấy cha rồi N câu lấy con, mỗi con một câu) nếu cách tải kéo thêm query.",
        "### Quy tắc lưu và xoá",
        "- **Composition** (quan hệ sở hữu, con không tồn tại độc lập với cha), như Order sở hữu OrderItem, mới phù hợp với `cascade = ALL` và `orphanRemoval`.",
        "Đã chạy thử: với `orphanRemoval`, gọi `removeItem` sinh **1 DELETE** dù không gọi `delete`.",
        "- Bảng trung gian có thêm cột như số lượng hoặc ngày thì map thành entity riêng; `@ManyToMany` không có chỗ cho các cột thêm.",
        "### Bẫy hay gặp",
        "- **Cascade trên `@ManyToOne` hoặc `@ManyToMany`:** phía kia là dữ liệu dùng chung; xoá order có thể xoá luôn customer hoặc tag.",
        "- **Dùng `List` cho `@ManyToMany`:** khi sửa, Hibernate có thể xoá hết dòng trung gian rồi insert lại. Dùng `Set` cho quan hệ này.",
        "- **Trả entity thẳng ra JSON:** quan hệ hai chiều khiến serializer đi vòng qua cha và con mãi.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Trong quan hệ hai chiều, phía có `@JoinColumn` quyết định khoá ngoại, còn `mappedBy` là phía ngược lại. Em dùng helper thêm và gỡ con để đồng bộ cả hai phía, đồng thời đảm bảo item được persist trực tiếp hoặc qua cascade. Em ưu tiên LAZY và `@ManyToOne` một chiều khi đủ dùng. Chỉ dùng ALL cùng orphanRemoval cho con thuộc vòng đời cha, không xoá lan sang dữ liệu dùng chung hay trả entity hai chiều thẳng ra JSON.",
      ],
      quiz: {
        question: "orphanRemoval = true khác CascadeType.REMOVE ở đâu?",
        options: ["Giống nhau", "Ngoài xoá cha thì xoá con, gỡ con khỏi collection cũng xoá con", "orphanRemoval chỉ cho ManyToOne", "REMOVE xoá cả cha"],
        answer: 1,
        explain: "Đo được 1 DELETE khi removeItem mà không gọi delete.",
      },
      parts: [
        {
          id: "mapping-cascade-types",
          title: "Từng loại CascadeType và orphanRemoval: khi nào dùng loại nào",
          intro: [
            "**Cascade (lan truyền thao tác) lặp lại thao tác `EntityManager` từ entity cha lên các entity mà association trỏ tới, để lưu hoặc quản lý cả cụm khi phù hợp với vòng đời của chúng.**",
            "### Ví dụ: persist order có item mới",
            "```java\nOrder order = new Order();\norder.addItem(new OrderItem(\"SKU-1\"));\nem.persist(order);",
            "Nếu `Order.items` chỉ có `@OneToMany(mappedBy = \"order\")`, không cascade, việc thêm item vào collection không tự persist item. Cần persist từng item hoặc khai báo PERSIST trên association.",
            "### Cách 1: chỉ lan truyền persist",
            "```java\n@OneToMany(mappedBy = \"order\", cascade = CascadeType.PERSIST)\nList<OrderItem> items = new ArrayList<>();",
            "### Cách 2: lan truyền mọi thao tác cho composition",
            "```java\n@OneToMany(mappedBy = \"order\", cascade = CascadeType.ALL, orphanRemoval = true)\nList<OrderItem> items = new ArrayList<>();",
            "`ALL` cùng `orphanRemoval` chỉ dành cho composition: con thuộc vòng đời cha. Không cascade trên `@ManyToOne` hoặc `@ManyToMany` trỏ tới dữ liệu dùng chung.",
            "### Mỗi CascadeType làm gì?",
            "| Loại | Thao tác được lan truyền | Khi cần nhớ |\n|---|---|---|\n| PERSIST | `persist(cha)` persist cả con mới | Tạo mới cả cụm |\n| MERGE | `merge(cha)` merge cả con | Spring Data `save()` gọi merge khi entity không còn mới, như cập nhật cụm từ DTO hoặc entity detached (đã tách khỏi context) |\n| REMOVE | `remove(cha)` remove cả con | Chạy khi chính cha bị xoá |\n| REFRESH | `refresh(cha)` đọc lại cả con từ DB | Bỏ thay đổi chưa flush |\n| DETACH | `detach(cha)` tách cả con khỏi persistence context | Không còn được context quản lý |\n| ALL | Cả năm thao tác trên | Chỉ chọn khi cần toàn bộ, không mặc định dùng mọi nơi |",
            "### REMOVE khác orphanRemoval",
            "| Cơ chế | Khi xoá con | Khai báo |\n|---|---|---|\n| `CascadeType.REMOVE` | Khi xoá cha | Một loại CascadeType |\n| `orphanRemoval = true` | Khi gỡ con khỏi collection hoặc liên kết với cha, dù cha vẫn còn | Thuộc tính của `@OneToMany` và `@OneToOne`, không phải CascadeType |",
            "### Bẫy hay gặp",
            "- **Đồng bộ hai phía không thay thế cascade:** `addItem` đặt đúng khoá ngoại trong bộ nhớ, nhưng item mới vẫn cần persist trực tiếp hoặc qua PERSIST.",
            "- **Nhầm REMOVE với orphanRemoval:** gỡ con khỏi collection không phải xoá cha, nên chỉ REMOVE không đáp ứng việc xoá con mồ côi.",
            "### Câu trả lời mẫu khi phỏng vấn",
            "> Cascade lan truyền thao tác EntityManager qua association: PERSIST, MERGE, REMOVE, REFRESH và DETACH; ALL gồm cả năm. Em chỉ chọn loại cần cho vòng đời dữ liệu, dùng ALL cùng orphanRemoval cho composition chứ không cho dữ liệu dùng chung. REMOVE xoá con khi xoá cha, còn orphanRemoval xoá con khi gỡ khỏi cha dù cha vẫn còn. Cascade không thay việc đồng bộ phía owner, và đồng bộ hai phía cũng không tự làm item mới được persist.",
          ],
          predict: {
            question: "`Order.items` là `@OneToMany(mappedBy = \"order\")`, không cascade. Gọi `order.addItem(item)` (đã set cả hai phía) rồi `em.persist(order)` và flush. Kết quả?",
            options: [
              "INSERT cả order lẫn item, vì item nằm trong `items`",
              "Chỉ INSERT order; item không được lưu và không có lỗi nào",
              "Ném `TransientObjectException`",
              "INSERT item với `order_id` null",
            ],
            answer: 1,
            explain: "Đã chạy: chỉ có `insert into nocascade_order (code,id) values (?,default)`, đếm bảng item ra 0, không exception. Không có cascade thì không ai persist item.",
          },
          widgetTitle: "Chạy thật cùng một Order hai item: không cascade và cascade = {PERSIST, REMOVE}",
          compare: [
            way(
              "Không cascade",
              `@OneToMany(mappedBy = "order")
List<OrderItem> items = new ArrayList<>();`,
              [
                ask("`em.persist(order)` với 2 item mới", bad("Chỉ `insert into nocascade_order ...`. Item mất mà không có lỗi nào.")),
                ask("`em.remove(order)` khi order còn item", bad("Hibernate chạy `delete from nocascade_order where id=?` và DB chặn: `ConstraintViolationException: could not execute statement [Referential integrity constraint violation: \"FK8267DE9H47XYIQ84PKRVB8SJ2: PUBLIC.NOCASCADE_ITEM FOREIGN KEY(ORDER_ID) ...`.")),
                ask("`order.removeItem(item)` rồi flush", bad("`update nocascade_item set order_id=?,sku=? where id=?` với `order_id` null. Dòng vẫn còn, thành dòng mồ côi.")),
              ],
              "Phải tự persist và tự xoá từng con; quên là mất dữ liệu hoặc lỗi khoá ngoại.",
            ),
            way(
              "cascade = {PERSIST, REMOVE}",
              `@OneToMany(mappedBy = "order",
    cascade = {CascadeType.PERSIST, CascadeType.REMOVE})
List<OrderItem> items = new ArrayList<>();`,
              [
                ask("`em.persist(order)` với 2 item mới", ok("1 `insert into persist_order` rồi 2 câu `insert into persist_item (order_id,sku,id) values (?,?,default)`, đếm ra 2.")),
                ask("`em.remove(order)` khi order còn item", ok("Hibernate load các item, chạy 2 câu `delete from remove_item where id=?` rồi `delete from remove_order where id=?`. Bảng item còn 0 dòng.")),
                ask("`order.removeItem(item)` rồi flush", bad("Vẫn chỉ là `update remove_item set order_id=?,sku=? where id=?` với `order_id` null, không có DELETE. `REMOVE` không lo việc này, cần `orphanRemoval = true`.")),
              ],
              "Lưu và xoá theo cha, nhưng gỡ khỏi collection vẫn để lại dòng mồ côi.",
            ),
          ],
          after: [
            "Đã chạy bằng `@DataJpaTest` trên Spring Boot 3.5.16, Hibernate 6.6.53, H2 2.3.232, gọi thẳng `EntityManager` rồi `flush()`, bật `spring.jpa.show-sql`. Thêm bốn trường hợp:",
            "- **`orphanRemoval = true`** (kèm `PERSIST`): `order.removeItem(item)` rồi flush sinh `delete from orphan_item where id=?`, bảng còn 1 trong 2 item, không cần gọi `remove`.",
            "- **Persist con trỏ tới cha còn mới**: `em.persist(item)` với `item.order` là order chưa lưu. Hibernate INSERT item với `order_id` null, tới flush thì ném `IllegalStateException` bọc `org.hibernate.TransientObjectException: persistent instance references an unsaved transient instance of 'demo.NoCascadeOrder' (save the transient instance before flushing)`. Chữ trong thông báo có thể khác giữa các phiên bản Hibernate; cụm chung là `unsaved transient instance`.",
            "- **Cùng trường hợp đó khi `Order.items` có `PERSIST`**: vẫn đúng exception ấy (`... of 'demo.PersistOrder'`). Cascade chỉ đi theo chiều khai báo, từ `Order.items` xuống item, không đi ngược từ `item.order` lên order.",
            "- **`MERGE`**: lưu order và item, `em.clear()` cho cả cụm thành detached, sửa `sku` của item, rồi chỉ gọi `em.merge(order)`. Không có `MERGE` thì không có câu UPDATE nào, `sku` trong DB vẫn là `OLD`. Có `MERGE` thì Hibernate load order kèm item bằng một `left join` và chạy `update merge_item set order_id=?,sku=? where id=?`, `sku` thành `NEW`.",
          ],
          cheat: [
            { name: "Composition: Order sở hữu OrderItem", one: "`cascade = ALL, orphanRemoval = true`", say: "Con không có nghĩa nếu thiếu cha, nên lưu, cập nhật, xoá theo cha, và gỡ khỏi collection là xoá." },
            { name: "Lưu cha kèm con mới, cập nhật cả cụm qua `save()`", one: "`{PERSIST, MERGE}`", say: "Đủ cho tạo và sửa cả cụm. Thiếu MERGE thì sửa con trên entity detached rồi `save(cha)` sẽ mất thay đổi của con mà không báo lỗi." },
            { name: "Con phải giữ lại khi xoá cha (hoá đơn, lịch sử thanh toán)", one: "Không `REMOVE`, không `orphanRemoval`", say: "Để khoá ngoại chặn việc xoá cha còn con, xử lý con bằng nghiệp vụ rõ ràng thay vì để Hibernate xoá ngầm." },
            { name: "Gỡ con khỏi collection phải xoá dòng", one: "`orphanRemoval = true`", say: "`REMOVE` chỉ chạy khi xoá cha; gỡ khỏi collection với REMOVE chỉ đặt khoá ngoại về null." },
            { name: "Cần `refresh` hay `detach` cả cụm", one: "`REFRESH`, `DETACH`", say: "Hiếm khi khai báo riêng; thường đi kèm trong ALL của một composition." },
            { name: "`@ManyToOne`, `@ManyToMany` tới dữ liệu dùng chung", one: "Không cascade", say: "Như phần trên: phía bên kia (customer, tag) không thuộc về entity này." },
          ],
          takeaway: {
            title: "Quy tắc vàng",
            lines: [
              "Cascade đi một chiều, từ cha sở hữu xuống con qua `@OneToMany`/`@OneToOne` phía cha; nó không giúp khi lưu con mà cha còn mới.",
              "`REMOVE` = xoá cha thì xoá con. `orphanRemoval` = gỡ con khỏi cha thì xoá con. Hai việc khác nhau.",
              "Không chắc thì bắt đầu với `{PERSIST, MERGE}`; chỉ thêm `REMOVE`, `orphanRemoval` (tức lên ALL) khi con không có nghĩa nếu thiếu cha.",
            ],
          },
          trap: {
            title: "Thiếu cascade không phải lúc nào cũng báo lỗi",
            text: "Trong các lần chạy ở trên, chỉ trường hợp con trỏ tới cha chưa lưu ném `TransientObjectException`. Thiếu `PERSIST` trên phía `mappedBy` thì item không được lưu, thiếu `MERGE` thì thay đổi của item detached bị bỏ qua, và cả hai đều không có exception. Test nên đọc lại dữ liệu từ DB sau khi flush và clear, đừng chỉ kiểm tra không có lỗi.",
          },
          quiz: {
            question: "`Order.items` có `cascade = {PERSIST, REMOVE}`, không có `orphanRemoval`. Gọi `order.removeItem(item)` (gỡ khỏi list và set `item.order = null`) rồi commit. DB thấy gì?",
            options: [
              "`DELETE` dòng item, vì có `REMOVE`",
              "`UPDATE` item đặt `order_id` về null, dòng vẫn còn",
              "Lỗi khoá ngoại",
              "Không có câu SQL nào",
            ],
            answer: 1,
            explain: "Đã chạy: chỉ có `update remove_item set order_id=?,sku=? where id=?` với `order_id` null. `REMOVE` chỉ áp khi xoá chính order; muốn xoá dòng khi gỡ khỏi collection thì cần `orphanRemoval = true`.",
          },
        },
      ],
    },
    {
      id: "equals",
      title: "Phần 5: equals, hashCode và Lombok @Data",
      scene: "equals",
      intro: [
        "**`equals` và `hashCode` của entity quyết định hai object có cùng danh tính và nằm ở đâu trong collection dùng hash, nên phải ổn định trước và sau persist thay vì lấy mọi field bằng Lombok `@Data`.**",
        "### Ví dụ: id được sinh sau khi đã thêm vào HashSet",
        "```java\n@Data\n@Entity\nclass Product {\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n}",
        "```java\nSet<Product> products = new HashSet<>();\nProduct product = new Product(); // id còn null\nproducts.add(product);\nem.persist(product);            // id được gán\nboolean found = products.contains(product);",
        "Nếu `hashCode()` phụ thuộc id được sinh lúc persist, object có thể không còn được tìm thấy trong Set dù vẫn nằm trong đó.",
        "### Cách viết: so id, giữ hashCode cố định",
        "```java\n@Entity\nclass Product {\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n\n    public Long getId() {\n        return id;\n    }\n\n    @Override\n    public boolean equals(Object obj) {\n        if (this == obj) return true;\n        if (!(obj instanceof Product other)) return false;\n        return getId() != null && getId().equals(other.getId());\n    }\n\n    @Override\n    public int hashCode() {\n        return Product.class.hashCode();\n    }\n}",
        "### Vì sao HashSet có thể tìm sai ngăn?",
        "- **Bucket** (ngăn chứa theo mã hash) được chọn bằng `hashCode()` lúc thêm object vào `HashSet`.",
        "- Lúc thêm, id null; sau persist, id có giá trị. Nếu Lombok `@Data` dùng id để tính hash thì mã hash đổi theo.",
        "- `contains` tính hash mới để tìm ở ngăn mới, trong khi object vẫn nằm ở ngăn cũ.",
        "Đã chạy thử: thêm child id null vào `HashSet`, persist rồi `contains(child)` trả **false** dù size vẫn là **1**.",
        "### Hai cách chọn danh tính",
        "| Cách | equals | hashCode | Đánh đổi |\n|---|---|---|---|\n| Id sinh khi persist | Cùng instance, hoặc id khác null và bằng id đọc qua getter của bên kia | Hằng số theo lớp, như `Product.class.hashCode()` | Không đổi sau persist; Set rất lớn chậm hơn vì các object cùng lớp chung ngăn |\n| Business key (khoá nghiệp vụ) bất biến | So cùng khoá, như SKU hoặc email chuẩn hoá | Tính từ cùng khoá bất biến | Chỉ dùng nếu khoá thực sự không đổi |",
        "### Bẫy hay gặp",
        "- **`@Data` dùng mọi field, kể cả association:** quan hệ hai chiều làm `hashCode()` và `toString()` gọi vòng qua cha và con. Đây là bẫy khác của mapping hai chiều (Phần 4).",
        "Đã chạy thử: parent và child trỏ vào nhau khiến `parent.hashCode()` và `toString()` ném **`StackOverflowError`**.",
        "- **Log entity qua `toString()`:** có thể kích hoạt lazy load ngoài ý muốn.",
        "- **So lớp bằng `getClass()`:** **proxy** (lớp con Hibernate sinh để đại diện entity) có lớp khác entity thật. Dùng `instanceof` và đọc id qua getter để so với proxy.",
        "- **Trả `getClass().hashCode()`:** proxy và entity thật có thể cho hash khác nhau. Viết tên lớp cố định như `Product.class.hashCode()` để giữ cùng hash.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Em không dùng `@Data` cho entity vì association hai chiều có thể gây đệ quy và việc sinh id làm hashCode thay đổi. Với id được sinh khi persist, em so cùng instance trước, sau đó so id khác null qua getter và dùng instanceof để chấp nhận proxy. HashCode trả hằng số theo lớp để object không đổi ngăn trong HashSet sau persist, đổi lại Set rất lớn sẽ chậm hơn. Nếu có business key bất biến, em dùng cùng key đó cho cả equals và hashCode.",
      ],
      takeaway: {
        lines: [
          "`hashCode` của entity phải **không đổi** trước và sau persist, nên không dùng `@Data` cho entity.",
        ],
      },
      quiz: {
        question: "Vì sao equals của entity không nên so getClass()?",
        options: ["Vì chậm", "Entity có thể là proxy Hibernate (subclass), so với entity thật ra false", "Vì getClass là final", "Không sao"],
        answer: 1,
        explain: "Dùng instanceof hoặc Hibernate.getClass(), đọc id qua getter.",
      },
    },
  ],
  modelAnswer:
    "Hai người cùng mua sản phẩm cuối cùng là bài toán lost update: đọc, tính trong Java, ghi lại thì bên sau đè bên trước, em đo 10 thread trừ 1 từ 100 chỉ còn 99. Có ba cách: optimistic lock bằng @Version, update kèm where version, xung đột thì ObjectOptimisticLockingFailureException, hợp khi xung đột hiếm; pessimistic lock bằng PESSIMISTIC_WRITE, trên PostgreSQL ra for no key update, bên sau chờ, cần khoá theo thứ tự để tránh deadlock; và câu UPDATE nguyên tử có điều kiện stock >= q, em đo 20 thread tranh 10 sản phẩm thì đúng 10 thành công. Với batch insert em dùng SEQUENCE thay IDENTITY vì IDENTITY tắt JDBC batching, 1000 INSERT so với 20 batch, và flush, clear theo lô. Bulk update bỏ qua persistence context và @Version nên dễ bị ghi đè. Entity em không dùng @Data: StackOverflowError, lazy load ngoài ý muốn và hashCode đổi sau persist.",
  cards: [
    { q: "Hai request cùng đọc `balance = 100`, một trừ 30, một trừ 50, ghi sau cùng thắng. Lỗi gọi là gì và hệ thống có báo lỗi không?", a: "Lost update, và không có lỗi nào được báo: khoản trừ ghi trước biến mất. Ba cách sửa: atomic UPDATE, optimistic lock (`@Version`), pessimistic lock (`FOR UPDATE`). Đổi isolation level không phải cách sửa." },
    { q: "Trừ kho bằng `update ... set stock = stock - :q where id = :id and stock >= :q`. Giá trị trả về 1 và 0 nghĩa là gì, và khi nào không nên dùng cách này?", a: "1 là mua được, 0 là hết hàng (không khớp điều kiện). Không nên dùng khi quy tắc phức tạp (khuyến mãi, nhiều bảng) vì logic nằm trong SQL. Lưu ý đây là bulk update: bỏ qua persistence context và không tăng `@Version`." },
    { q: "Sửa hồ sơ người dùng, xung đột hiếm khi xảy ra. Chọn optimistic hay pessimistic? Còn flash sale cùng một dòng kho thì sao?", a: "Hồ sơ: optimistic với `@Version`, không khoá lúc đọc, bên thua nhận `ObjectOptimisticLockingFailureException` rồi retry hoặc báo người dùng tải lại. Flash sale: xung đột liên tục nên `@Version` làm phần lớn request thất bại; dùng atomic UPDATE." },
    { q: "Transaction 1 khoá dòng A rồi chờ B, transaction 2 khoá B rồi chờ A. Chuyện gì xảy ra và cách phòng?", a: "Deadlock: DB phát hiện và huỷ một bên. Phòng bằng cách mọi transaction khoá theo cùng một thứ tự (ví dụ id nhỏ trước), và giữ transaction ngắn, không gọi API ngoài khi đang giữ khoá." },
    { q: "Nhiều worker cùng lấy job từ một bảng và không muốn chờ nhau. Dùng khoá nào?", a: "`SELECT ... FOR UPDATE SKIP LOCKED` (PostgreSQL): bỏ qua các dòng đang bị khoá và lấy dòng kế tiếp, nên nhiều worker lấy việc song song mà không chờ nhau. Cần chạy trong transaction." },
    { q: "Bạn đã load product (stock 10, version 0), rồi một bulk update đặt stock = 0. Tiếp đó code `setStock(getStock() - 1)` trên entity cũ rồi flush. Có bắt được xung đột không?", a: "Không. Bulk update không đụng tới `@Version` nên DB vẫn version 0, câu UPDATE `where version = 0` khớp, và ghi đè 9 lên DB. Sau bulk update phải `clear()` hoặc `refresh()` entity, hoặc tự tăng version trong câu update." },
  ],
};
