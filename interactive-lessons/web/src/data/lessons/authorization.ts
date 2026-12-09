import type { Lesson } from "../types";
import { ask, bad, ok, way } from "./pattern-kit";

// Verified in a scratch Spring Boot 3.5.16 app (Spring Security 6.5, H2, JdbcTemplate) on JDK 21 with 9 MockMvc tests:
// the RBAC schema below was run as schema.sql; allowed, 403 for a missing authority, 403 for ABAC (other branch, wrong status),
// hasRole vs hasAuthority prefixes, RoleHierarchy, the data scope in a query, and a token that keeps a revoked role.
// Caching and JWT-vs-DB trade-offs are explained, not measured.
export const authorization: Lesson = {
  slug: "authorization",
  crumb: "Phân quyền RBAC & ABAC",
  videoDir: "/videos/authorization",
  videoVersion: "0",
  scenes: [],
  title: "Phân quyền: RBAC, ABAC và thiết kế bảng dữ liệu",
  subtitle:
    "Authentication khác authorization, các mô hình ACL, RBAC, ABAC, ReBAC, schema users, roles, permissions, role hierarchy và multi-tenant, policy theo thuộc tính, @PreAuthorize với hasAuthority và PermissionEvaluator, quyền trong JWT hay trong DB, lọc theo data scope để chặn IDOR, token giữ quyền cũ, và cách trả lời phỏng vấn.",
  openingQuiz: {
    question: "Nhân viên chi nhánh A có quyền `order:update`. Hệ thống chỉ kiểm tra quyền này rồi cho sửa đơn có id do client gửi. Điều gì có thể xảy ra?",
    options: [
      "Không sao, vì đã đủ quyền `order:update`",
      "Họ sửa được cả đơn của chi nhánh B: quyền đúng nhưng thiếu kiểm tra đơn nào thuộc phạm vi của họ",
      "Họ không sửa được đơn nào",
      "Hệ thống tự lọc theo chi nhánh",
    ],
    answer: 1,
    explain: "RBAC trả lời \"được làm hành động gì\", không trả lời \"trên bản ghi nào\". Muốn giới hạn theo chi nhánh hay trạng thái phải thêm điều kiện theo thuộc tính (ABAC) hoặc lọc theo data scope. Bài này đi qua cả hai (Phần 3 và 5).",
  },
  roadmap: [
    "Chặng 1: authentication khác authorization; ACL, RBAC, ABAC, ReBAC; thiết kế bảng users, roles, permissions và role hierarchy.",
    "Chặng 2: ABAC theo thuộc tính, khi nào chọn RBAC, ABAC hay kết hợp; cài trong Spring Security bằng hasAuthority, SpEL và PermissionEvaluator.",
    "Chặng 3: quyền trong JWT hay đọc DB, data scope và IDOR, token giữ quyền cũ, audit; cách trả lời phỏng vấn.",
  ],
  sections: [
    {
      id: "authz-models",
      title: "Phần 1: Authentication, authorization và các mô hình phân quyền",
      intro: [
        "**Authorization (phân quyền) quyết định một danh tính được làm gì, trên đối tượng nào, để chặn truy cập ngoài quyền được cấp.**",
        "### Ví dụ: quyền trên một file",
        "```text\nFile X:\n  alice: đọc\n  bob: ghi",
        "Danh sách này là **ACL** (Access Control List, danh sách kiểm soát truy cập): mỗi đối tượng giữ danh sách ai được làm gì với nó.",
        "### Authentication khác authorization ở đâu?",
        "| Bước | Câu hỏi | Kết quả | Khi thất bại |\n|---|---|---|---|\n| Authentication (xác thực) | Bạn là ai? | Danh tính user hoặc service | `401` |\n| Authorization (phân quyền) | Bạn được làm gì, trên cái gì? | Cho phép hoặc từ chối hành động | Đã biết danh tính nhưng thiếu quyền: `403` |",
        "Bài Spring Security đã giải thích **filter chain** (chuỗi bộ lọc) và hai mã lỗi này. Bài này tập trung vào mô hình biểu diễn quyền và cách lưu quyền trong bảng dữ liệu.",
        "### Bốn mô hình từ đơn giản tới linh hoạt",
        "**Role** (vai trò) là nhóm quyền có tên. **Policy** (chính sách quyết định quyền) là luật cho phép hoặc từ chối truy cập.",
        "| Mô hình | Cách quyết định | Điểm mạnh và giới hạn |\n|---|---|---|\n| ACL | Danh sách quyền trên từng đối tượng, như file X ở trên | Quyền rất mịn, hợp file hoặc tài liệu; số danh sách tăng theo số đối tượng nên khó quản lý |\n| RBAC (Role-Based Access Control, phân quyền theo vai trò) | Gán quyền cho role, gán role cho user | Phổ biến nhất, dễ audit (kiểm toán); user đổi việc thì đổi role, không sửa từng quyền |\n| ABAC (Attribute-Based Access Control, phân quyền theo thuộc tính) | Policy xét thuộc tính user, bản ghi, hành động và ngữ cảnh như giờ, IP | Linh hoạt nhất trong bốn mô hình, nhưng khó đọc và khó kiểm toán hơn |\n| ReBAC (Relationship-Based Access Control, phân quyền theo quan hệ) | Suy quyền từ đồ thị quan hệ, như user là owner (chủ sở hữu) của thư mục chứa file | Hợp chia sẻ kiểu Google Drive; Zanzibar của Google là hệ thống nổi tiếng theo hướng này |",
        "- Bốn mô hình không loại trừ nhau.",
        "- Hệ thống thật thường dùng RBAC cho phần lớn quyền, rồi thêm điều kiện theo thuộc tính (Phần 3).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Authentication xác định user hoặc service là ai, còn authorization quyết định danh tính đó được làm gì trên đối tượng nào. Xác thực thất bại trả 401, đã biết danh tính nhưng thiếu quyền trả 403. ACL lưu quyền từng đối tượng, RBAC gán quyền qua role, ABAC xét thuộc tính, còn ReBAC suy quyền từ quan hệ. Các mô hình có thể kết hợp, thường là RBAC cùng một số điều kiện ABAC.",
      ],
      cheat: [
        { name: "Authentication", one: "Bạn là ai; sai thì 401", say: "Authentication xác định danh tính, thất bại trả 401." },
        { name: "Authorization", one: "Bạn được làm gì, trên cái gì; thiếu quyền thì 403", say: "Authorization quyết định danh tính đã biết có được làm hành động đó không, thiếu quyền trả 403." },
        { name: "RBAC", one: "User có role, role có permission", say: "RBAC gán quyền cho role và role cho user, nên đổi quyền một nhóm người chỉ cần sửa ở role." },
        { name: "ABAC", one: "Policy trên thuộc tính user, resource, action, context", say: "ABAC quyết định bằng policy dựa trên thuộc tính, ví dụ cùng chi nhánh và trạng thái DRAFT, linh hoạt hơn RBAC nhưng khó audit hơn." },
        { name: "ReBAC", one: "Quyền suy ra từ quan hệ giữa các đối tượng", say: "ReBAC dùng đồ thị quan hệ như owner, member, viewer, hợp với chia sẻ kiểu Google Drive." },
      ],
      takeaway: {
        lines: [
          "Authentication là \"ai\", authorization là \"được làm gì trên cái gì\". Hai bước, hai mã lỗi 401 và 403.",
          "RBAC đơn giản và dễ kiểm toán, ABAC mịn hơn nhưng phức tạp hơn. Hệ thống thật thường kết hợp.",
        ],
      },
      quiz: {
        question: "Quyền \"chỉ chủ file và người được chủ file chia sẻ mới mở được\", chia sẻ theo thư mục cha, thuộc mô hình nào rõ nhất?",
        options: ["RBAC", "ReBAC (quan hệ owner, thư mục cha, viewer)", "Chỉ cần authentication", "Không mô hình nào"],
        answer: 1,
        explain: "Quyền suy ra từ quan hệ giữa user và đối tượng (chủ, thư mục cha, người được chia sẻ) là ReBAC. RBAC chỉ nói user có role gì, không biết file nào của ai.",
      },
    },
    {
      id: "rbac-schema",
      title: "Phần 2: RBAC và thiết kế bảng dữ liệu",
      intro: [
        "**RBAC gán permission (quyền thực hiện hành động) cho role rồi gán role cho user, để quản lý quyền theo nhóm mà không sửa code mỗi khi đổi vai trò.**",
        "### Ví dụ: kiểm tra quyền đọc đơn",
        "```java\n@PreAuthorize(\"hasRole('TELLER') or hasRole('ADMIN')\")\npublic Order read(long id) {\n    return orders.findById(id).orElseThrow();\n}",
        "Cách này buộc code biết tên từng role. Khi thêm `SUPERVISOR` cũng được xem đơn, bạn phải sửa và deploy lại mọi chỗ kiểm tra như vậy.",
        "```java\n@PreAuthorize(\"hasAuthority('order:read')\")\npublic Order read(long id) {\n    return orders.findById(id).orElseThrow();\n}",
        "Method nằm trong service đã bật method security (kiểm tra quyền khi gọi method). `orders` là repository của `Order`; ví dụ này chỉ minh hoạ kiểm tra permission, chưa lọc phạm vi dữ liệu (Phần 5).",
        "### Năm bảng cần thiết",
        "| Bảng | Lưu gì? |\n|---|---|\n| `users` | Người dùng |\n| `roles` | Nhóm quyền có tên như `TELLER`, `AUDITOR`, `ADMIN` |\n| `permissions` | Quyền mịn dạng `tài nguyên:hành động`, như `order:read`, `order:update` |\n| `user_roles` | Quan hệ nhiều-nhiều giữa user và role |\n| `role_permissions` | Quan hệ nhiều-nhiều giữa role và permission |",
        "- Quyền thực sự của user là hợp các permission từ mọi role người đó có.",
        "- JOIN qua `user_roles`, `role_permissions` và `permissions` cho ra danh sách permission. Danh sách này được chuyển thành `GrantedAuthority` (quyền Spring Security dùng để kiểm tra).",
        "- Role là nhóm để quản trị; permission là thứ code kiểm tra. Thêm role mới và gán `order:read` trong `role_permissions` không cần đổi code kiểm tra quyền.",
        "### Dữ liệu mẫu đã kiểm chứng",
        "Đã chạy thử: DDL (câu lệnh tạo cấu trúc bảng) bên dưới nằm trong `schema.sql`, chạy trên H2 với Spring Boot 3.5.16. Dữ liệu mẫu có `an` là `TELLER`, `chi` là `AUDITOR`; `authoritiesOf(userId)` ghép authority của role với permission lấy từ câu JOIN, cho kết quả:",
        "- **an**: `[ROLE_TELLER, order:read, order:update]`.",
        "- **chi**: `[ROLE_AUDITOR, audit:view, order:read]`.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi dùng năm bảng users, roles, permissions, user_roles và role_permissions. Quyền của user là hợp permission của các role được gán, rồi chuyển thành GrantedAuthority cho Spring Security. Code kiểm tra permission như order:read thay vì liệt kê tên role. Vì vậy thêm role có quyền đọc đơn chỉ cần đổi dữ liệu, không cần deploy lại code kiểm tra quyền.",
      ],
      board: {
        title: "Năm bảng RBAC và câu JOIN ra authority",
        highlight: "Năm bảng",
        chips: ["users", "roles", "permissions", "user_roles", "role_permissions"],
        cards: [
          {
            title: "Từ user tới danh sách quyền",
            diagram: {
              kind: "hub",
              inputs: [{ label: "users" }, { label: "user_roles" }, { label: "roles" }, { label: "role_permissions" }],
              center: "permissions",
              rulesTitle: "Quy tắc thiết kế",
              rules: [
                "Hai bảng nối đều có khoá chính kép, không thể gán trùng",
                "Code kiểm tra permission, không kiểm tra tên role",
                "Thêm role mới chỉ là thêm dòng dữ liệu",
              ],
            },
            notes: ["Đây là schema đã chạy trên H2. `permissions.code` là chuỗi `tài nguyên:hành động`, chính là chuỗi truyền vào `hasAuthority(...)`."],
            code: `CREATE TABLE users (
  id        BIGINT PRIMARY KEY,
  username  VARCHAR(50) NOT NULL UNIQUE,
  branch_id BIGINT NOT NULL
);
CREATE TABLE roles (
  id   BIGINT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);
CREATE TABLE permissions (
  id   BIGINT PRIMARY KEY,
  code VARCHAR(80) NOT NULL UNIQUE   -- order:read, order:update
);
CREATE TABLE user_roles (
  user_id BIGINT NOT NULL REFERENCES users(id),
  role_id BIGINT NOT NULL REFERENCES roles(id),
  PRIMARY KEY (user_id, role_id)
);
CREATE TABLE role_permissions (
  role_id       BIGINT NOT NULL REFERENCES roles(id),
  permission_id BIGINT NOT NULL REFERENCES permissions(id),
  PRIMARY KEY (role_id, permission_id)
);

-- quyền của một user
SELECT DISTINCT p.code
  FROM user_roles ur
  JOIN role_permissions rp ON rp.role_id = ur.role_id
  JOIN permissions p       ON p.id = rp.permission_id
 WHERE ur.user_id = ?;`,
            takeaway: "Năm bảng, quyền thật là hợp các permission của mọi role",
          },
        ],
        conclusion: "**Kết luận:** user có role, role có permission, code kiểm tra permission. Tách ba tầng này để đổi chính sách bằng dữ liệu thay vì deploy lại.",
      },
      predict: {
        question: "Công ty thêm role `SUPERVISOR` cũng được xem đơn. Code chỉ kiểm tra `hasAuthority('order:read')`. Cần làm gì?",
        options: [
          "Sửa mọi `@PreAuthorize` rồi deploy",
          "Tạo role `SUPERVISOR`, thêm dòng vào `role_permissions` cho `order:read`, gán role cho người dùng",
          "Cho `SUPERVISOR` tên giống `ADMIN`",
          "Không làm được",
        ],
        answer: 1,
        explain: "Code hỏi permission chứ không hỏi tên role, nên chỉ cần thay đổi dữ liệu ở `roles`, `role_permissions` và `user_roles`.",
      },
      cheat: [
        { name: "Bảng nối", one: "user_roles và role_permissions, khoá chính kép", say: "Quan hệ nhiều-nhiều giữa user và role, role và permission nằm ở hai bảng nối với khoá chính kép để không gán trùng." },
        { name: "Permission mịn", one: "tài nguyên:hành động, như order:update", say: "Permission đặt theo dạng tài nguyên và hành động, code kiểm tra đúng chuỗi đó." },
        { name: "Tách role khỏi permission", one: "Đổi chính sách bằng dữ liệu, không deploy", say: "Tách permission khỏi role để thêm hay đổi role chỉ là sửa dữ liệu mà không đụng code." },
      ],
      takeaway: {
        title: "Chuỗi nhân quả cần nhớ",
        lines: ["Code kiểm tra permission, không kiểm tra role → thêm hay sửa role chỉ là đổi dữ liệu trong `role_permissions` → không phải deploy lại."],
      },
      trap: {
        title: "Hard-code tên role khắp code",
        text: "Viết `hasRole('TELLER') or hasRole('ADMIN')` ở mỗi method. Mỗi lần doanh nghiệp đổi ai được làm gì là phải sửa code ở nhiều chỗ và deploy. Gom về permission, để role chỉ là nhóm trong dữ liệu.",
      },
      quiz: {
        question: "Vì sao cần bảng `role_permissions` thay vì ghi cứng \"role nào gọi được method nào\" trong code?",
        options: [
          "Để SQL chạy nhanh hơn",
          "Để đổi ai được làm gì bằng dữ liệu, không phải sửa code và deploy lại",
          "Vì Spring Security bắt buộc",
          "Để giảm số bảng",
        ],
        answer: 1,
        explain: "Quyền gắn vào role qua dữ liệu thì admin thay đổi được lúc chạy. Ghi cứng trong code thì mỗi thay đổi chính sách là một lần deploy.",
      },
      parts: [
        {
          id: "role-hierarchy-tenant",
          title: "Role hierarchy và phân quyền theo tổ chức (tenant)",
          intro: [
            "**Role hierarchy (phân cấp role) giúp role trên hưởng role dưới, còn multi-tenant (nhiều tổ chức dùng chung hệ thống) giới hạn role và dữ liệu trong từng tổ chức.**",
            "### Ví dụ: role trên hưởng role dưới",
            "```text\nROLE_ADMIN > ROLE_TELLER\nROLE_TELLER > ROLE_STAFF",
            "`ADMIN` cần làm được mọi việc của `TELLER`, và `TELLER` cần làm được mọi việc của nhân viên thường. Thay vì gán lặp đủ quyền cho từng role, với kiểm tra `hasRole` có thể dùng `RoleHierarchy` để nhận cả role được kế thừa.",
            "- Gắn hierarchy vào `MethodSecurityExpressionHandler` (bộ xử lý biểu thức quyền ở method).",
            "- Phân cấp `ROLE_` này không tự nạp permission từ `role_permissions` cho `hasAuthority('order:read')`. Nếu muốn permission cũng kế thừa, phần nạp authority phải lấy permission của cả các role được kế thừa.",
            "- Nếu admin cần sửa phân cấp lúc chạy, lưu quan hệ rõ ràng trong DB, ví dụ cột `parent_role_id`.",
            "Đã chạy thử: với hierarchy gắn vào `MethodSecurityExpressionHandler`, user chỉ có `ROLE_ADMIN` gọi method kiểm tra `hasRole('STAFF')` được 200; user chỉ có `ROLE_AUDITOR` bị 403. Kết quả này đã kiểm chứng với `hasRole`.",
            "### Cách 1: gán role trong một phạm vi",
            "```text\nuser_roles(user_id, role_id, org_id)\nPRIMARY KEY (user_id, role_id, org_id)",
            "Thêm `org_id` vào bảng nối user với role. Có thể dùng tên `branch_id` nếu phạm vi là chi nhánh.",
            "An là `TELLER` ở chi nhánh 10 nhưng chỉ là `AUDITOR` ở chi nhánh 20. Khoá chính `(user_id, role_id, org_id)` biểu diễn được hai phạm vi đó.",
            "### Cách 2: lọc mọi bản ghi theo tenant",
            "```sql\nSELECT * FROM orders\nWHERE id = :id AND tenant_id = :tenantId;",
            "Đây là mẫu truy vấn có tham số đặt tên của Spring. Mọi bản ghi nghiệp vụ mang `tenant_id`, và mọi truy vấn đều kèm điều kiện tenant đã xác thực (Phần 5).",
            "| Chốt chặn | Mục đích |\n|---|---|\n| Role có phạm vi trong `user_roles` | Quyết định được làm gì ở đâu |\n| `tenant_id` trong dữ liệu và câu truy vấn | Không để dữ liệu lẫn sang tenant khác, kể cả khi bảng quyền sai nhưng phạm vi tenant vẫn được áp dụng đúng |",
            "- Hai cách bổ sung cho nhau, không thay thế nhau.",
            "- Authority (quyền dùng để kiểm tra) của an không còn là một tập chung: chi nhánh 10 có `order:update`, chi nhánh 20 chỉ có `order:read`.",
            "- Mọi nơi tính, lưu cache (bộ nhớ đệm) hoặc đọc quyền đều phải mang tenant (Phần 4 và Phần 5).",
          ],
          widgetTitle: "Gán role phẳng và gán role theo phạm vi",
          compare: [
            way(
              "Role toàn cục",
              `-- user_roles(user_id, role_id)
INSERT INTO user_roles VALUES (1, 1);   -- an là TELLER`,
              [
                ask("An là teller ở chi nhánh 10 nhưng chỉ xem được ở chi nhánh 20", bad("Không biểu diễn được: role áp dụng cho mọi chi nhánh.")),
                ask("Thêm chi nhánh mới", ok("Không cần sửa quyền, nhưng mọi teller đều thấy chi nhánh mới.")),
              ],
              "Đơn giản, đủ cho hệ thống một tổ chức.",
            ),
            way(
              "Role theo phạm vi",
              `-- user_roles(user_id, role_id, branch_id)
INSERT INTO user_roles VALUES (1, 1, 10);  -- TELLER ở chi nhánh 10
INSERT INTO user_roles VALUES (1, 2, 20);  -- AUDITOR ở chi nhánh 20`,
              [
                ask("An là teller ở chi nhánh 10 nhưng chỉ xem được ở chi nhánh 20", ok("Hai dòng với hai `branch_id`, đúng ý.")),
                ask("Kiểm tra quyền", bad("Câu kiểm tra phải mang theo chi nhánh của bản ghi, nên phức tạp hơn.")),
              ],
              "Cần khi một người có vai trò khác nhau ở các tổ chức khác nhau.",
            ),
          ],
          takeaway: {
            lines: ["Hierarchy tránh gán lặp quyền cho role cấp cao. Với multi-tenant, thêm phạm vi vào bảng nối và luôn kèm `tenant_id` trong truy vấn."],
          },
          quiz: {
            question: "User cần là `TELLER` ở chi nhánh 10 và `AUDITOR` ở chi nhánh 20. Thiết kế nào phù hợp?",
            options: [
              "Hai tài khoản riêng",
              "Thêm cột phạm vi (`branch_id`) vào `user_roles` để mỗi dòng nói role áp dụng ở đâu",
              "Gán `ADMIN` cho chắc",
              "Không thể làm bằng RBAC",
            ],
            answer: 1,
            explain: "Role theo phạm vi: bảng nối mang thêm chi nhánh nên cùng một người có role khác nhau ở các nơi khác nhau.",
          },
        },
      ],
    },
    {
      id: "abac",
      title: "Phần 3: ABAC và chọn mô hình",
      intro: [
        "**ABAC (phân quyền theo thuộc tính) dùng policy để cho phép hoặc từ chối theo user, bản ghi, hành động và ngữ cảnh, nhằm xử lý luật mà role không đủ diễn tả.**",
        "### Ví dụ: chỉ sửa đơn cùng chi nhánh và còn DRAFT",
        "```java\nboolean canEdit(long userBranch, long orderBranch, String status) {\n    return userBranch == orderBranch && \"DRAFT\".equals(status);\n}",
        "RBAC trả lời user có quyền thực hiện hành động nào, như `order:update`. ABAC kiểm tra thêm bản ghi cụ thể: nhân viên chỉ sửa đơn của chi nhánh mình khi đơn còn `DRAFT`.",
        "### Bốn nhóm thuộc tính",
        "| Nhóm | Nghĩa | Ví dụ |\n|---|---|---|\n| Subject | Chủ thể, tức user | Chi nhánh, phòng ban, cấp bậc |\n| Resource | Tài nguyên hoặc bản ghi | Chi nhánh sở hữu, trạng thái, số tiền, chủ sở hữu |\n| Action | Hành động | Đọc, sửa, duyệt, xoá |\n| Context | Ngữ cảnh | Giờ, địa chỉ IP, thiết bị |",
        "- Policy ở ví dụ là `user.branch == order.branch AND order.status == DRAFT`.",
        "- Có thể thêm luật theo số tiền: đơn trên 100 triệu cần cấp trên.",
        "### Kết quả đã kiểm chứng",
        "Đã chạy thử: `an` ở chi nhánh 10 và có `order:update`, gọi sửa các đơn sau:",
        "| Đơn | Chi nhánh | Trạng thái | Kết quả |\n|---|---|---|---|\n| 100 | 10 | DRAFT | Cho phép |\n| 200 | 20 | DRAFT | `403`: khác chi nhánh |\n| 101 | 10 | APPROVED | `403`: không còn DRAFT |",
        "### Đánh đổi",
        "- Permission đúng nhưng thuộc tính không khớp thì vẫn bị từ chối.",
        "- Policy phân tán trong code làm luật khó quản lý.",
        "- Audit khó trả lời câu hỏi ai đang có quyền gì, vì kết quả phụ thuộc dữ liệu và ngữ cảnh.",
        "- Mỗi quyết định có thể cần truy vấn thêm dữ liệu, như đọc đơn để lấy trạng thái.",
        "### Bẫy hay gặp",
        "- **Nhồi chi nhánh và trạng thái vào role.** Một role cho mỗi tổ hợp chi nhánh và trạng thái làm số role bùng nổ.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> ABAC quyết định quyền bằng policy xét thuộc tính của user, tài nguyên, hành động và ngữ cảnh. Ví dụ user có order:update vẫn chỉ sửa được đơn cùng chi nhánh khi đơn còn DRAFT. Cách này tránh tạo role cho từng tổ hợp dữ liệu. Đổi lại, policy khó audit hơn và có thể cần đọc thêm dữ liệu mỗi lần kiểm tra.",
      ],
      predict: {
        question: "An có `order:update` và thuộc chi nhánh 10. Đơn 200 thuộc chi nhánh 20, trạng thái DRAFT. An gọi sửa đơn 200. Kết quả với luật `cùng chi nhánh AND DRAFT`?",
        options: ["Qua, vì có `order:update`", "403, vì chi nhánh không khớp", "401", "404"],
        answer: 1,
        explain: "Đã chạy: bị 403. Có permission là điều kiện cần (RBAC), thuộc tính khớp là điều kiện đủ (ABAC). Hai lớp kiểm tra nối nhau bằng `and`.",
      },
      drill: {
        choices: ["RBAC", "ABAC", "ReBAC", "Kết hợp RBAC và ABAC"],
        items: [
          { q: "Ứng dụng nội bộ: nhân viên, quản lý, admin, mỗi nhóm có danh sách chức năng cố định", a: "RBAC", why: "Quyền gắn vào vai trò, không phụ thuộc bản ghi. Đơn giản và dễ audit." },
          { q: "Teller chỉ sửa đơn của chi nhánh mình khi còn DRAFT", a: "Kết hợp RBAC và ABAC", why: "RBAC cho `order:update`, ABAC cho điều kiện chi nhánh và trạng thái. Không cần role mỗi chi nhánh." },
          { q: "Tài liệu chia sẻ: chủ thư mục cho người khác xem, quyền kế thừa xuống file con", a: "ReBAC", why: "Quyền suy ra từ quan hệ owner, thư mục cha, viewer." },
          { q: "Chỉ cho phép chuyển khoản lớn trong giờ hành chính, từ mạng công ty", a: "ABAC", why: "Quyết định dựa trên ngữ cảnh (giờ, IP) và số tiền, không phải role." },
        ],
        summary: "Bắt đầu bằng RBAC. Thêm điều kiện theo thuộc tính ở đúng chỗ cần. Quan hệ phức tạp thì nghĩ tới ReBAC.",
      },
      takeaway: {
        lines: [
          "RBAC: được làm hành động gì. ABAC: hành động đó trên bản ghi này, lúc này có được không.",
          "Cách thực dụng: RBAC cho phần lớn, ABAC cho một số ít luật phụ thuộc dữ liệu.",
        ],
      },
      quiz: {
        question: "Vì sao không tạo một role cho mỗi chi nhánh để giải bài toán \"sửa đơn của chi nhánh mình\"?",
        options: [
          "Spring không cho phép",
          "Số role bùng nổ theo số chi nhánh (và nhân với trạng thái, hành động), khó quản lý. Thuộc tính chi nhánh nên được so trực tiếp",
          "Role không lưu được vào database",
          "Vì role chỉ có tối đa 10",
        ],
        answer: 1,
        explain: "Thuộc tính như chi nhánh có hàng chục giá trị. Biến mỗi giá trị thành một role gây bùng nổ. So `user.branch == order.branch` là một dòng luật.",
      },
      parts: [
        {
          id: "choose-model",
          title: "Khi nào chọn RBAC, ABAC, hay kết hợp",
          intro: [
            "**Chọn mô hình phân quyền là chọn cách biểu diễn luật, dựa vào việc quyền có phụ thuộc bản ghi và ngữ cảnh hay chỉ phụ thuộc vai trò trong tổ chức.**",
            "### Ví dụ: tách cổng permission khỏi luật theo dữ liệu",
            "```text\nCổng RBAC: hasAuthority('order:update')\nĐiều kiện ABAC: user.branch == order.branch AND order.status == DRAFT\nCho phép khi cả hai điều kiện đều đúng",
            "### So sánh cách chọn",
            "| Mô hình | Khi nào hợp? | Cách quản lý |\n|---|---|---|\n| RBAC thuần | Quyền chỉ phụ thuộc vai trò trong tổ chức; ít luật, ít thay đổi | Dễ audit: truy vấn được ai có quyền gì |\n| ABAC thuần | Quyền phụ thuộc mạnh thuộc tính, ngữ cảnh và thay đổi theo chính sách | Hợp hệ thống lớn có đội governance (quản trị chính sách) riêng; thường dùng policy engine (bộ máy chính sách) như OPA, hoặc cơ chế đánh giá policy dùng Cedar/XACML, thay vì code rải rác |\n| RBAC kết hợp ABAC | Cần quyền tối thiểu rõ ràng và điều kiện trên từng bản ghi | Cách phổ biến nhất: RBAC làm cổng ngoài, ABAC gom luật theo dữ liệu ở một chỗ |",
            "### Bẫy hay gặp",
            "- **Tên role chứa giá trị dữ liệu**, như `TELLER_BRANCH_10`: dấu hiệu nên chuyển điều kiện đó sang thuộc tính.",
          ],
          widgetTitle: "Cùng yêu cầu, hai cách xử lý",
          compare: [
            way(
              "Mọi thứ là role",
              `-- TELLER_BRANCH_10, TELLER_BRANCH_20, ...
@PreAuthorize("hasRole('TELLER_BRANCH_10')")
public int updateAmount(long id, long amount) { ... }`,
              [
                ask("Mở chi nhánh thứ 21", bad("Thêm role mới, gán permission, sửa code hoặc cấu hình.")),
                ask("Thêm luật \"chỉ khi DRAFT\"", bad("Không biểu diễn được bằng role, vì trạng thái đổi theo từng bản ghi.")),
              ],
              "Role bùng nổ, và vẫn không xử lý được trạng thái.",
            ),
            way(
              "RBAC cộng ABAC",
              `@PreAuthorize("hasAuthority('order:update') and @orderAbac.canEdit(authentication, #id)")
public int updateAmount(long id, long amount) { ... }`,
              [
                ask("Mở chi nhánh thứ 21", ok("Không đổi gì: luật so `branch_id` của user với đơn.")),
                ask("Thêm luật \"chỉ khi DRAFT\"", ok("Sửa một chỗ: method `canEdit`.")),
              ],
              "Số role không đổi, luật theo dữ liệu nằm ở một nơi test được.",
            ),
          ],
          takeaway: {
            lines: ["RBAC làm cổng \"được làm hành động gì\", ABAC kiểm tra \"trên bản ghi này\". Role có tên chứa giá trị dữ liệu là dấu hiệu nên chuyển sang thuộc tính."],
          },
          quiz: {
            question: "Hệ thống chỉ có ba nhóm người dùng với danh sách chức năng cố định, ít thay đổi. Nên chọn gì?",
            options: ["ABAC với policy engine riêng", "RBAC, vì đơn giản và dễ audit", "ReBAC", "Không cần phân quyền"],
            answer: 1,
            explain: "Nhu cầu đơn giản thì RBAC là đủ và rẻ nhất để duy trì. Đừng dùng ABAC hay policy engine khi chưa có luật phụ thuộc dữ liệu.",
          },
        },
      ],
    },
    {
      id: "spring-authz",
      title: "Phần 4: Cài đặt trong Spring Security",
      intro: [
        "**Spring Security dùng authority để kiểm tra quyền của user tại method service, giúp chặn hành động không được phép trước khi chạy nghiệp vụ.**",
        "### Ví dụ: bật kiểm tra permission ở service",
        "```java\n@Configuration\n@EnableMethodSecurity\nclass MethodSecurityConfig {\n}\n\n@Service\nclass OrderService {\n    @PreAuthorize(\"hasAuthority('order:read')\")\n    public String readOrder() {\n        return \"order\";\n    }\n}",
        "Ví dụ lược phần import; `@Configuration` thuộc Spring Context, `@EnableMethodSecurity` và `@PreAuthorize` thuộc Spring Security, `@Service` thuộc Spring stereotype. Caller gọi method qua bean service do Spring quản lý.",
        "### Bốn mảnh ghép",
        "- Chuyển quyền user thành authority.",
        "- Dùng `@PreAuthorize` trên method service để kiểm tra trước khi chạy.",
        "- Thêm điều kiện theo thuộc tính khi permission chưa đủ.",
        "- Chọn nguồn lấy quyền cho mỗi request.",
        "### `hasRole` và `hasAuthority` khác nhau ở đâu?",
        "`hasAuthority` so đúng chuỗi, hợp permission mịn như `order:read`. `hasRole` mặc định thêm tiền tố `ROLE_`; bài Spring Security đã giải thích chi tiết hai cách kiểm tra này.",
        "Đã chạy thử: app của bài cho các kết quả sau:",
        "| Authority đã lưu | Biểu thức kiểm tra | Kết quả |\n|---|---|---|\n| `ROLE_ADMIN` | `hasRole('ADMIN')` | Qua |\n| `ROLE_ADMIN` | `hasAuthority('ROLE_ADMIN')` | Qua |\n| `ROLE_ADMIN` | `hasAuthority('ADMIN')` | `403` |\n| `ADMIN` không có tiền tố | `hasRole('ADMIN')` | `403` |\n| `ADMIN` không có tiền tố | `hasAuthority('ADMIN')` | Qua |",
        "- Với schema RBAC, `authoritiesOf(userId)` trả `ROLE_<tên role>` cho mỗi role và một authority cho mỗi permission (Phần 2).",
        "- Role dùng để quản trị và phân cấp; permission dùng để kiểm tra hành động.",
        "- Các test dựng `Authentication` (thông tin danh tính và quyền đã xác thực) từ dữ liệu DB. Mọi `@PreAuthorize` trong bài chạy qua Spring Security thật, và các kết quả `403` được kiểm chứng qua `MockMvc` (công cụ gọi thử HTTP của Spring MVC).",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Tôi bật method security bằng @EnableMethodSecurity rồi đặt @PreAuthorize trên method service. Quyền từ DB được chuyển thành GrantedAuthority trong Authentication. Tôi dùng hasAuthority để so đúng permission như order:read, còn hasRole mặc định tìm authority có tiền tố ROLE_. Khi cần giới hạn theo bản ghi, tôi thêm điều kiện ABAC thay vì chỉ kiểm tra role.",
      ],
      cheat: [
        { name: "hasAuthority('order:read')", one: "So đúng chuỗi authority", say: "hasAuthority so đúng chuỗi, nên hợp để kiểm tra permission mịn." },
        { name: "hasRole('ADMIN')", one: "Tự thêm ROLE_ nên tìm ROLE_ADMIN", say: "hasRole tự thêm tiền tố ROLE_, nên lưu authority thiếu tiền tố này sẽ không khớp." },
        { name: "@EnableMethodSecurity", one: "Bật @PreAuthorize và @PostAuthorize", say: "Method security phải được bật bằng @EnableMethodSecurity thì @PreAuthorize mới có tác dụng." },
      ],
      takeaway: {
        lines: [
          "Permission mịn dùng `hasAuthority`, role thô dùng `hasRole` (nhớ tiền tố `ROLE_`).",
          "Đặt `@PreAuthorize` ở service để mọi nơi gọi đều qua kiểm tra, không chỉ controller.",
        ],
      },
      quiz: {
        question: "Authority lưu là `ADMIN`. `@PreAuthorize(\"hasRole('ADMIN')\")` cho kết quả gì?",
        options: ["Qua", "403, vì `hasRole` tìm `ROLE_ADMIN`", "401", "Lỗi lúc khởi động"],
        answer: 1,
        explain: "Đã chạy: authority `ADMIN` với `hasRole('ADMIN')` bị 403, còn `hasAuthority('ADMIN')` thì qua.",
      },
      parts: [
        {
          id: "abac-in-spring",
          title: "ABAC trong Spring: bean SpEL và PermissionEvaluator",
          intro: [
            "**ABAC trong Spring gói luật theo thuộc tính vào bean SpEL hoặc `PermissionEvaluator`, để kiểm tra quyền trên từng bản ghi tại method service.**",
            "### Ví dụ: gọi bean từ biểu thức quyền",
            "```text\n@PreAuthorize(\"hasAuthority('order:update') and @orderAbac.canEdit(authentication, #id)\")",
            "**SpEL** (Spring Expression Language, ngôn ngữ biểu thức của Spring) gọi bean bằng `@tên`. Bean có method trả `boolean`; biểu thức đọc được `authentication` và tham số method như `#id`.",
            "- Biên dịch với `-parameters` để nhận tên tham số. Spring Boot Maven parent đã bật mặc định.",
            "- Bean `orderAbac` đọc `branch_id` và `status` của đơn trong DB, rồi so với `AppUser`, tức principal (đối tượng đại diện danh tính đã xác thực).",
            "### Cách khác: `PermissionEvaluator`",
            "```text\n@PreAuthorize(\"hasAuthority('order:update') and hasPermission(#id, 'Order', 'update')\")",
            "| Cách | Cài đặt | Khi nào hợp? |\n|---|---|---|\n| Bean SpEL | Method bean trả `boolean`, gọi qua `@tên` | Gói luật theo thuộc tính của nghiệp vụ |\n| `PermissionEvaluator` | Class implement `PermissionEvaluator`, đăng ký vào `MethodSecurityExpressionHandler` | Cơ chế chuẩn cho `hasPermission`; biểu thức dễ đọc, hợp nhiều loại đối tượng dùng chung nơi ra quyết định |",
            "Đã chạy thử: cả đường bean `/orders/{id}/amount` và evaluator `/v2/orders/{id}/amount` có cùng kết quả: đơn 200 khác chi nhánh bị `403`, đơn 100 cùng chi nhánh được qua.",
            "### Thao tác ghi: giữ điều kiện ngay trong `UPDATE`",
            "```sql\nUPDATE orders SET amount = ?\nWHERE id = ? AND branch_id = ? AND status = 'DRAFT';",
            "Đây là câu lệnh JDBC có tham số. Kiểm tra quyền hành động trước bằng `hasAuthority` và bean, rồi truyền chi nhánh từ `AppUser` đã xác thực vào câu lệnh ghi, không lấy từ body request.",
            "- Giữa lúc bean đọc để kiểm quyền và lúc `UPDATE`, request khác có thể đổi đơn từ `DRAFT` sang `APPROVED`.",
            "- Điều kiện đúng lúc đọc chưa chắc còn đúng lúc ghi. Giống hai lễ tân cùng thấy ô 9 giờ trống: khi một người đã ghi tên, người kia không được ghi tiếp.",
            "Đã chạy thử: H2, JDBC, JDK 21 cho các kết quả sau:",
            "| Đơn | Tình huống | Số dòng cập nhật |\n|---|---|---|\n| 100, chi nhánh 10 | Còn DRAFT, gọi với chi nhánh 10 | 1 |\n| 101 | Vừa bị duyệt chen vào | 0 |\n| 200, chi nhánh 20 | Gọi với chi nhánh 10 | 0 |",
            "### Bẫy hay gặp",
            "- **Coi 0 dòng là thành công.** Caller phải xử lý thất bại, trả `409` hoặc `404`.",
            "- **Đọc cùng bản ghi hai lần.** Mỗi lần ABAC có thể đọc DB một lần, rồi method lại đọc thêm lần nữa. Chi phí này chấp nhận được với thao tác ghi, nhưng cần cân nhắc ở endpoint đọc nhiều; có thể gộp điều kiện vào truy vấn (Phần 5).",
          ],
          widgetTitle: "Hai cách đặt luật ABAC",
          compare: [
            way(
              "Bean SpEL",
              `@Component("orderAbac")
public class OrderAbac {
  public boolean canEdit(Authentication auth, long orderId) {
    var u = (AppUser) auth.getPrincipal();
    var o = jdbc.queryForMap("SELECT branch_id, status FROM orders WHERE id = ?", orderId);
    return ((Number) o.get("BRANCH_ID")).longValue() == u.branchId()
        && "DRAFT".equals(o.get("STATUS"));
  }
}

@PreAuthorize("hasAuthority('order:update') and @orderAbac.canEdit(authentication, #id)")
public int updateAmount(long id, long amount) { ... }`,
              [
                ask("Đơn 200 của chi nhánh khác", ok("403, thân method không chạy.")),
                ask("Đơn 101 đã APPROVED", ok("403: luật trạng thái chặn.")),
                ask("Thêm luật thứ hai", ok("Thêm một method vào bean, gọi từ biểu thức.")),
              ],
              "Đơn giản, đủ cho đa số dự án. Biểu thức tự gọi bean theo tên.",
            ),
            way(
              "PermissionEvaluator",
              `@Bean static MethodSecurityExpressionHandler handler(PermissionEvaluator ev) {
  var h = new DefaultMethodSecurityExpressionHandler();
  h.setPermissionEvaluator(ev);
  return h;
}

@PreAuthorize("hasPermission(#id, 'Order', 'update')")
public int updateAmountViaEvaluator(long id, long amount) { ... }`,
              [
                ask("Đơn 200 của chi nhánh khác", ok("403, cùng kết quả với cách bean.")),
                ask("Thêm loại đối tượng thứ hai (hồ sơ khách)", ok("Thêm một nhánh `type` trong `hasPermission(...)`, không đổi biểu thức ở nơi dùng.")),
                ask("Người đọc code mới", bad("Phải biết có evaluator đăng ký ở đâu; chuỗi `'Order'` và `'update'` là chuỗi tự do, gõ sai thì luôn bị từ chối.")),
              ],
              "Chuẩn, gọn khi có nhiều loại đối tượng; đổi lại có một lớp gián tiếp.",
            ),
          ],
          takeaway: {
            lines: [
              "Luật ABAC gói vào một bean hoặc `PermissionEvaluator` để test và sửa một chỗ. Kết quả đã chạy giống nhau ở cả hai cách.",
              "Thao tác ghi: kiểm quyền hành động trước, rồi để `WHERE id = ? AND branch_id = ? AND status = 'DRAFT'` bảo vệ lúc ghi và kiểm tra số dòng được cập nhật.",
            ],
          },
          quiz: {
            question: "Biểu thức `hasPermission(#id, 'Order', 'update')` cần thêm gì để hoạt động?",
            options: [
              "Chỉ `@EnableMethodSecurity`",
              "Một `PermissionEvaluator` được đăng ký vào `MethodSecurityExpressionHandler`",
              "Một bảng `acl` bắt buộc",
              "Không cần gì, Spring tự đoán",
            ],
            answer: 1,
            explain: "`hasPermission` chuyển cho `PermissionEvaluator`. Mặc định evaluator từ chối tất cả, nên phải đăng ký evaluator của bạn.",
          },
        },
        {
          id: "jwt-vs-db",
          title: "Quyền nằm trong JWT hay đọc DB mỗi request",
          senior: true,
          intro: [
            "**Nguồn authority là nơi lấy quyền cho mỗi request, quyết định tốc độ kiểm tra và thời gian quyền cũ còn dùng được sau khi thu hồi.**",
            "### Ví dụ: cùng user, khác tenant thì khác quyền",
            "```text\nan tại chi nhánh 10: TELLER, có order:update\nan tại chi nhánh 20: AUDITOR, chỉ có order:read\nKhoá cache chỉ có userId: lần tính đầu dùng cho cả hai chi nhánh\nKhoá đúng khi quyền theo tenant: (userId, tenantId)",
            "**JWT** (JSON Web Token, token chứa các claim có chữ ký) có thể mang quyền ngay khi phát hành. **Claim** là trường thông tin trong token; **resource server** là server nhận token để bảo vệ tài nguyên.",
            "### So sánh ba nguồn quyền",
            "| Nguồn | Mỗi request làm gì? | Ưu điểm | Đánh đổi |\n|---|---|---|---|\n| Quyền trong JWT | Kiểm tra chữ ký và đọc quyền, không chạm DB | Nhanh, stateless (không giữ trạng thái phiên), dễ scale ngang (thêm server) | Quyền đóng băng tới khi token hết hạn; gỡ role không có hiệu lực ngay, token lớn nếu nhiều quyền |\n| JWT chỉ chứa user id, quyền từ DB | Truy vấn quyền hiện tại | Quyền sát dữ liệu gốc nhất, thu hồi có hiệu lực ngay | Mỗi request tốn một truy vấn, có thể gồm 2 JOIN |\n| Lai: quyền từ cache | Đọc cache có TTL ngắn hoặc vô hiệu theo sự kiện | Giảm tải đọc DB trong khi có thể cập nhật quyền qua vô hiệu cache | Phải chọn đúng khoá và xử lý quyền cũ |",
            "**TTL** (thời gian sống của mục cache) giới hạn thời gian giữ kết quả. Phần cache ở đây mô tả hướng thiết kế; lỗi khoá thiếu tenant đã được chạy thử (Phần 5).",
            "### Quy tắc cho cache",
            "- Khoá chứa mọi đầu vào làm đổi kết quả: một tổ chức có thể dùng `userId`, còn quyền theo tenant phải dùng `(userId, tenantId)` (Phần 2).",
            "- Admin đổi role thì xoá khoá đúng tenant đó.",
            "- Cách khác là dùng `authz_version` (số phiên bản quyền): token mang phiên bản lúc cấp, server so với phiên bản hiện tại đã tăng khi đổi quyền để nhận ra token cũ.",
            "### Tenant của request lấy ở đâu?",
            "- Từ ngữ cảnh đã xác thực, ví dụ claim do authorization server (server cấp token) phát hành.",
            "- Có thể lấy tenant từ URL, nhưng server phải kiểm tra user là thành viên tenant đó.",
            "### Bẫy hay gặp",
            "- **Tin header `X-Tenant-Id` client tự gửi.** Chưa đối chiếu danh sách tenant của user thì không được dùng header đó làm căn cứ cấp quyền.",
            "- **Chọn JWT rồi mặc định thu hồi tức thì.** Token ngắn hạn vài phút có thể đủ khi chấp nhận chậm thu hồi; nhân viên nghỉ việc hoặc tài khoản bị lộ cần kiểm tra phía server bằng cache có vô hiệu hoặc danh sách thu hồi (Phần 5).",
          ],
          widgetTitle: "Chọn nơi lấy quyền",
          compare: [
            way(
              "Quyền trong JWT",
              `// lúc phát hành token, cho tenant đang đăng nhập
claims.put("tenant", tenantId);
claims.put("authorities", perms.authoritiesOf(userId, tenantId));
// mỗi request: verify chữ ký, đọc claim; đổi tenant thì phải lấy token mới`,
              [
                ask("Số truy vấn DB cho quyền mỗi request", ok("Không có.")),
                ask("Admin thu hồi role của một user", bad("Token cũ vẫn mang quyền cũ tới khi hết hạn (đã chạy ở Phần 5).")),
                ask("User có 200 quyền", bad("Token phình to, header lớn.")),
              ],
              "Nhanh và stateless, đổi lại quyền bị đóng băng theo thời hạn token.",
            ),
            way(
              "Đọc DB (hoặc cache) mỗi request",
              `// JWT có sub (user id); tenant lấy từ ngữ cảnh đã xác thực
var authorities = permissionService.authoritiesOf(userId, tenantId); // DB hoặc cache khoá (userId, tenantId)`,
              [
                ask("Số truy vấn DB cho quyền mỗi request", bad("Một lần, trừ khi có cache.")),
                ask("Admin thu hồi role của một user", ok("Có hiệu lực ở request kế tiếp (đã chạy ở Phần 5), nếu cache được xoá khi đổi role.")),
                ask("User là TELLER ở tenant 10 và AUDITOR ở tenant 20", ok("Đúng, nếu khoá cache và câu truy vấn đều mang `tenantId`.")),
                ask("User có 200 quyền", ok("Token vẫn nhỏ.")),
              ],
              "Đúng và thu hồi tức thì, đổi lại tải DB hoặc độ phức tạp của cache.",
            ),
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: [
              "Quyền trong token → không cần DB nhưng bị đóng băng → thu hồi chậm. Quyền đọc từ DB hoặc cache → đúng ngay → phải trả bằng tải hoặc vô hiệu cache khi đổi role.",
              "Quyền tính theo tenant → khoá cache và câu truy vấn đều phải có `tenantId`, nếu không kết quả của tenant này lọt sang tenant kia.",
            ],
          },
          predict: {
            question: "Quyền của an tính theo tenant: tenant 10 có `order:update`, tenant 20 chỉ `order:read`. Cache khoá theo `userId`. An gọi tenant 10 trước, rồi tenant 20. Quyền ở tenant 20 là gì?",
            options: [
              "Chỉ `order:read`, vì cache tính lại theo tenant",
              "Cả `order:read` và `order:update`, lấy từ lần tính ở tenant 10",
              "Rỗng, vì cache từ chối tenant lạ",
              "Lỗi lúc chạy",
            ],
            answer: 1,
            explain: "Đã chạy (Java thuần, JDK 21, cache `Map` khoá theo `userId`): tenant 20 ra `[order:read, order:update]` và chỉ đọc DB một lần. Khoá `(userId, tenantId)` ra đúng `[order:read]` ở tenant 20, tốn 2 lần đọc DB.",
          },
          quiz: {
            question: "Vì sao cache quyền theo `userId` cần xoá khoá khi admin đổi role của người đó?",
            options: [
              "Để tiết kiệm bộ nhớ",
              "Nếu không, cache giữ quyền cũ tới khi hết TTL, giống như token đóng băng",
              "Vì Redis bắt buộc",
              "Không cần xoá",
            ],
            answer: 1,
            explain: "Cache chỉ là một bản sao của DB. Đổi role mà không vô hiệu cache thì phần tin cậy rơi về đúng chỗ đã bỏ token: quyền cũ tồn tại đến khi hết TTL.",
          },
        },
      ],
    },
    {
      id: "data-scope-idor",
      title: "Phần 5: Data scope, IDOR và quyền cũ sau khi thu hồi",
      senior: true,
      intro: [
        "**Data scope (phạm vi dữ liệu được phép thấy) giới hạn truy cập theo chi nhánh, tenant hoặc chính user, để permission hành động không mở quyền trên mọi bản ghi.**",
        "### Ví dụ: đọc đơn phải kèm chi nhánh",
        "```sql\n-- Chỉ tìm theo id: chưa giới hạn phạm vi\nSELECT * FROM orders WHERE id = ?;\n\n-- Tham số branch_id lấy từ ngữ cảnh đã xác thực\nSELECT * FROM orders WHERE id = ? AND branch_id = ?;",
        "Đây là hai mẫu truy vấn JDBC. Đơn của chi nhánh khác không khớp truy vấn có phạm vi, nên được xem như không tồn tại với caller.",
        "**IDOR** (Insecure Direct Object Reference, truy cập đối tượng qua id mà thiếu kiểm tra quyền trên đối tượng đó) đã được giới thiệu trong bài web-vulns. Ở đây, vấn đề là đặt chốt chặn ở đâu và tránh quyền cũ còn sót.",
        "### Kết quả đã kiểm chứng",
        "Đã chạy thử: `an` thuộc chi nhánh 10 và có `order:read`:",
        "| Request | Kiểm tra | Kết quả |\n|---|---|---|\n| `GET /orders/200` | Chỉ RBAC | `200`, lộ đơn của chi nhánh 20: IDOR |\n| `GET /my/orders/200` | Truy vấn có phạm vi | `404`, đơn không tồn tại với an |\n| `GET /my/orders/100` | Truy vấn có phạm vi | `200` |",
        "### Chốt chặn nằm ở đâu?",
        "| Nơi kiểm tra | Điều cần lưu ý |\n|---|---|\n| Chỉ controller | Endpoint mới, job nội bộ hoặc service gọi thẳng repository có thể bỏ qua kiểm tra |\n| Truy vấn hoặc tầng repository | Buộc các đường truy cập dùng truy vấn có phạm vi |\n| Row-level security của PostgreSQL (bảo mật theo từng dòng) | Đặt ràng buộc phạm vi ở DB để các đường truy cập chịu cùng chính sách |",
        "- Trả `404` thay vì `403` không lộ id có tồn tại hay không, nên người dò không đếm được số đơn qua sự khác biệt này.",
        "- Tenant lấy từ ngữ cảnh đã xác thực: tenant của phiên đăng nhập, hoặc tenant trong URL sau khi server kiểm tra user là thành viên.",
        "- Quyền phải được tính và tra theo cùng tenant dùng để lọc dữ liệu (Phần 5).",
        "### Bẫy hay gặp",
        "- **Tin tham số tenant do client tự điền.** Phải đối chiếu với quyền thành viên trước khi dùng làm phạm vi truy vấn.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> Có order:read chưa có nghĩa là được đọc mọi đơn, vì permission chỉ cho biết quyền hành động. Tôi đưa phạm vi chi nhánh hoặc tenant đã xác thực vào chính truy vấn để chặn IDOR trên từng bản ghi. Chỉ kiểm tra ở controller dễ bị đường gọi khác bỏ qua. Quyền cũng phải tính theo cùng tenant, và bản ghi ngoài phạm vi có thể trả 404 để không lộ sự tồn tại.",
      ],
      predict: {
        question: "Endpoint `GET /orders/{id}` chỉ có `@PreAuthorize(\"hasAuthority('order:read')\")`. An (chi nhánh 10) đọc đơn 200 của chi nhánh 20. Kết quả?",
        options: ["403", "404", "200, đọc được đơn của chi nhánh khác", "401"],
        answer: 2,
        explain: "Đã chạy: trả 200. Có `order:read` là đủ với RBAC, và không có điều kiện nào về chi nhánh, nên đây là IDOR. Chỉ khi thêm phạm vi vào truy vấn mới ra 404.",
      },
      widgetTitle: "Chặn ở controller hay ở truy vấn",
      compare: [
        way(
          "Chỉ chặn ở một tầng ngoài",
          `@GetMapping("/orders/{id}")
Map<String,Object> get(@PathVariable long id) {
  return orders.find(id);   // SELECT ... WHERE id = ?
}`,
          [
            ask("Id của chi nhánh khác", bad("Đọc được (200): thiếu điều kiện chi nhánh.")),
            ask("Thêm endpoint thứ hai gọi cùng `find`", bad("Phải nhớ kiểm tra lại, quên một chỗ là lỗ hổng.")),
          ],
          "Mọi đường đi phải tự nhớ kiểm tra: mong manh.",
        ),
        way(
          "Phạm vi nằm trong truy vấn",
          `Map<String,Object> findInMyBranch(long id, long branchId) {
  // SELECT ... WHERE id = ? AND branch_id = ?
  // không có dòng nào -> NoSuchElementException -> 404
}`,
          [
            ask("Id của chi nhánh khác", ok("404: với người gọi, đơn không tồn tại.")),
            ask("Thêm endpoint thứ hai gọi cùng method", ok("Tự được lọc, vì phạm vi nằm trong truy vấn.")),
          ],
          "Phạm vi đi theo dữ liệu, không phụ thuộc người viết endpoint nhớ hay quên.",
        ),
      ],
      takeaway: {
        lines: [
          "RBAC nói \"được đọc đơn\", data scope nói \"đơn nào\". Hai thứ phải có cả hai.",
          "Đặt phạm vi vào truy vấn để mọi đường vào đều bị ràng buộc, không chỉ controller.",
        ],
      },
      trap: {
        title: "Tin vào id khó đoán hoặc chỉ ẩn nút trên giao diện",
        text: "UUID khó đoán chỉ làm việc dò chậm hơn, không thay cho kiểm tra quyền. Ẩn nút ở frontend không ngăn ai gọi thẳng API. Quyền luôn phải được kiểm tra ở server, trên từng bản ghi.",
      },
      quiz: {
        question: "Vì sao đặt điều kiện chi nhánh vào chính câu truy vấn an toàn hơn kiểm tra ở controller?",
        options: [
          "Vì SQL luôn nhanh hơn Java",
          "Vì mọi đường gọi tới truy vấn đó (endpoint mới, job, service khác) đều tự bị ràng buộc",
          "Vì controller không kiểm tra quyền được",
          "Vì database tự biết chi nhánh",
        ],
        answer: 1,
        explain: "Kiểm tra rải ở nhiều nơi dễ bị quên ở một nơi. Phạm vi trong truy vấn đi theo dữ liệu nên không có đường vòng.",
      },
      parts: [
        {
          id: "stale-token",
          title: "Token vẫn mang quyền cũ sau khi thu hồi",
          senior: true,
          intro: [
            "**Quyền cũ trong token là tập quyền đã chụp lúc đăng nhập và không tự đổi theo DB, nên user có thể tiếp tục thao tác sau khi admin gỡ role.**",
            "### Ví dụ: gỡ role sau khi token đã được cấp",
            "```text\n9:00: binh có role TELLER, đăng nhập và nhận quyền order:update\n9:05: admin gỡ role TELLER của binh\nToken đã phát vẫn mang tập quyền cũ",
            "Đã chạy thử: với schema RBAC, test dựng `Authentication` từ DB lúc đăng nhập rồi giữ nguyên để mô phỏng JWT chứa quyền. Sau đó test xoá gán role của binh bằng `DELETE FROM user_roles` (Phần 2).",
            "| Nguồn quyền sau khi gỡ role | Authority | `PUT /orders/200/amount` |\n|---|---|---|\n| `Authentication` đã đóng băng | `[ROLE_TELLER, order:read, order:update]` | `200` |\n| Đọc lại DB bằng `perms.authoritiesOf(2)` | `[]` | `403` |",
            "Đây là rủi ro thật: nhân viên bị cho nghỉ việc nhưng token vẫn dùng được tới khi hết hạn.",
            "### Cách giảm thời gian quyền cũ còn hiệu lực",
            "- **Access token** (token dùng để gọi API) sống ngắn vài phút, đi cùng **refresh token** (token dùng để lấy access token mới). Lần làm mới tiếp theo đọc lại quyền từ DB.",
            "- **Kiểm tra phía server cho thao tác nhạy cảm:** tra lại quyền hoặc trạng thái tài khoản khi chuyển tiền, đổi mật khẩu, xuất dữ liệu.",
            "- **Danh sách thu hồi hoặc `authz_version`:** so phiên bản trong token với giá trị hiện tại trong cache để thu hồi ngay, đổi lại thêm một lần tra cứu nhỏ.",
            "Bài OAuth2 nói về xoay và thu hồi refresh token cho phiên đăng nhập. Ở đây là vấn đề tương tự, nhưng đối tượng cần cập nhật là quyền.",
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["Quyền nằm trong token → thu hồi ở DB không ảnh hưởng token đã phát → còn dùng được tới khi hết hạn → dùng token ngắn hạn, hoặc kiểm tra phía server cho thao tác nhạy cảm."],
          },
          quiz: {
            question: "Admin vừa gỡ role của một nhân viên. Hệ thống đặt quyền trong JWT sống 1 giờ. Điều gì đúng?",
            options: [
              "Nhân viên mất quyền ngay",
              "Token đã phát vẫn mang quyền cũ nên còn tác dụng tới khi hết hạn, trừ khi có cơ chế kiểm tra phía server",
              "Spring Security tự đọc lại DB",
              "Token tự bị thu hồi",
            ],
            answer: 1,
            explain: "Đã chạy: authentication đóng băng vẫn qua (200), còn quyền đọc lại từ DB là rỗng nên cùng request bị 403. Token tự mang quyền thì không biết DB đã đổi.",
          },
        },
        {
          id: "audit",
          title: "Audit: ghi lại ai đã làm gì và vì sao được cho phép",
          senior: true,
          intro: [
            "**Audit (ghi vết để kiểm toán) lưu ai đã làm gì, trên bản ghi nào, khi nào và vì sao được cho phép hoặc bị từ chối, để truy lại quyết định phân quyền.**",
            "### Ví dụ: nội dung một bản ghi audit",
            "```text\nuser id | hành động | id đối tượng | kết quả | thời điểm | lý do\nLý do: permission cho phép hoặc luật ABAC từ chối",
            "Hệ thống tài chính cần trả lời được các câu hỏi này sau khi sự việc đã xảy ra, không chỉ chặn hay cho qua request.",
            "### Hai loại audit khác nhau",
            "| Loại | Ghi gì? | Yêu cầu |\n|---|---|---|\n| Thay đổi quyền | Ai cấp hoặc gỡ role nào cho ai, khi nào | Ghi `role_audit` cùng thay đổi `user_roles` trong một transaction (giao dịch) |\n| Truy cập | Ai đọc hoặc sửa bản ghi nào, được phép hay bị `403` | Ghi cả lần bị từ chối để phát hiện dò quyền hoặc IDOR |",
            "- `role_audit` chỉ thêm, không sửa, không xoá.",
            "- Mỗi bản ghi nên có user id, hành động, id đối tượng, kết quả và thời điểm.",
            "- Nếu có thể, thêm lý do: permission nào cho phép hoặc luật ABAC nào từ chối.",
            "- RBAC có bảng rõ ràng nên câu hỏi ai có `order:update` trả lời được bằng một câu `SELECT`.",
            "- ABAC rải rác buộc người kiểm toán đọc code, nên cần log quyết định để truy lại nguyên nhân.",
            "### Bẫy hay gặp",
            "- **Ghi dữ liệu nhạy cảm vào audit.** Không ghi mật khẩu hay toàn bộ body request.",
          ],
          takeaway: {
            lines: ["Ghi lại cả thay đổi quyền lẫn truy cập, đặc biệt những lần bị từ chối. Bảng audit chỉ thêm, không sửa."],
          },
          quiz: {
            question: "Vì sao nên ghi cả những lần truy cập bị từ chối (403) vào audit?",
            options: [
              "Để tăng dung lượng log",
              "Chuỗi lần bị từ chối là dấu hiệu dò quyền hay khai thác IDOR, giúp phát hiện sớm",
              "Vì luật bắt buộc ghi mọi request",
              "Không cần ghi lần bị từ chối",
            ],
            answer: 1,
            explain: "Một user bị từ chối liên tiếp trên nhiều id khác nhau là mẫu hình của dò quyền. Chỉ ghi lần thành công thì sẽ bỏ sót tín hiệu này.",
          },
        },
        {
          id: "tenant-bound-permissions",
          title: "Quyền theo tenant: tính và tra cùng một tenant",
          senior: true,
          intro: [
            "**Quyền theo tenant là tập hành động được phép trong một tổ chức cụ thể, nên cả truy vấn quyền và khoá cache phải chứa tenant để không cấp nhầm quyền giữa các tổ chức.**",
            "### Ví dụ: cache chỉ có user id làm lẫn quyền",
            "```java\nSet<String> authoritiesOf(long userId, long tenantId) {\n    return cache.computeIfAbsent(userId,\n        id -> loadFromDb(id, tenantId));\n}",
            "Ví dụ dùng `Map<Long, Set<String>> cache`; `loadFromDb` đọc quyền theo cả user và tenant. Service cache kết quả để giảm đọc DB, nhưng khoá ở đây bỏ mất tenant.",
            "An là `TELLER` ở chi nhánh 10 với `order:read`, `order:update`, còn ở chi nhánh 20 chỉ là `AUDITOR` có `order:read`.",
            "| Bước | Điều xảy ra | Hậu quả |\n|---|---|---|\n| Gọi tenant 10 | Cache lưu `[order:read, order:update]` theo `userId` | Kết quả đúng cho tenant 10 |\n| Gọi tenant 20 | Trúng cùng khoá và nhận lại tập quyền tenant 10 | An được sửa ở nơi chỉ được đọc |",
            "Lỗi im lặng: không có exception, chỉ có quyền thừa.",
            "### Sửa: khoá gồm cả user và tenant",
            "```java\nrecord Key(long userId, long tenantId) {}\n\nSet<String> authoritiesOf(long userId, long tenantId) {\n    return cache.computeIfAbsent(new Key(userId, tenantId),\n        key -> loadFromDb(key.userId(), key.tenantId()));\n}",
            "Bản sửa dùng `Map<Key, Set<String>> cache`, giữ nguyên hàm đọc quyền từ DB.",
            "Đã chạy thử: Java thuần, JDK 21, hai `Map` làm cache; gọi tenant 10 rồi tenant 20:",
            "| Khoá | Tenant 10 | Tenant 20 | Số lần đọc DB |\n|---|---|---|---|\n| `userId` | `[order:read, order:update]` | `[order:read, order:update]`: sai | 1 |\n| `(userId, tenantId)` | `[order:read, order:update]` | `[order:read]`: đúng | 2 |",
            "- Giá phải trả là thêm một lần đọc cho mỗi tenant chưa được cache.",
            "- Mọi đầu vào làm đổi kết quả phải nằm trong cả khoá cache và câu truy vấn.",
            "### Tenant phải có ở ba chỗ",
            "```sql\n-- Khi tính quyền\nWHERE user_id = ? AND tenant_id = ?\n\n-- Khi lọc dữ liệu nghiệp vụ\nAND tenant_id = ?",
            "Đây là các điều kiện trong câu lệnh JDBC. Chỗ thứ ba là khoá tra cache `(userId, tenantId)`.",
            "| Lớp kiểm tra | Trả lời câu hỏi |\n|---|---|\n| Quyền theo tenant | Được làm hành động gì trong tenant này? |\n| Data scope | Bản ghi nào thuộc tenant này? |",
            "### Bẫy hay gặp",
            "- **Có một lớp rồi bỏ lớp còn lại.** Quyền đúng tenant nhưng không lọc bản ghi vẫn có thể gây IDOR; lọc đúng tenant nhưng không kiểm tra quyền hành động cũng không đủ.",
          ],
          widgetTitle: "Khoá cache thiếu tenant, và đủ tenant",
          compare: [
            way(
              "Khoá chỉ có userId",
              `Set<String> authoritiesOf(long userId, long tenantId) {
  return cache.computeIfAbsent(userId,                       // thiếu tenant
      id -> loadFromDb(id, tenantId));
}`,
              [
                ask("An gọi tenant 10 rồi tenant 20", bad("Đã chạy: tenant 20 ra `[order:read, order:update]`, 1 lần đọc DB. Quyền sửa lọt từ tenant 10 sang tenant 20.")),
                ask("Đổi thứ tự: tenant 20 trước", bad("Cùng lỗi theo chiều ngược lại: tenant 10 chỉ còn `order:read`, người dùng bị từ chối oan. Kết quả phụ thuộc thứ tự gọi (suy ra từ cùng cơ chế, chưa chạy riêng).")),
              ],
              "Cache trả lời cho câu hỏi khác với câu đang được hỏi.",
            ),
            way(
              "Khoá (userId, tenantId)",
              `record Key(long userId, long tenantId) {}

Set<String> authoritiesOf(long userId, long tenantId) {
  return cache.computeIfAbsent(new Key(userId, tenantId),
      k -> loadFromDb(k.userId(), k.tenantId()));
}`,
              [
                ask("An gọi tenant 10 rồi tenant 20", ok("Đã chạy: tenant 10 `[order:read, order:update]`, tenant 20 `[order:read]`, 2 lần đọc DB.")),
                ask("Admin đổi role của an ở tenant 20", ok("Xoá khoá `(an, 20)`; khoá `(an, 10)` giữ nguyên.")),
              ],
              "Mỗi câu trả lời gắn với đúng câu hỏi đã tính ra nó.",
            ),
          ],
          takeaway: {
            title: "Chuỗi nhân quả cần nhớ",
            lines: ["Quyền tính theo tenant → khoá cache thiếu tenant → quyền của tenant này lọt sang tenant kia, không có lỗi nào báo → đưa `tenantId` vào khoá cache, vào câu truy vấn quyền và vào lọc dữ liệu."],
          },
          trap: {
            title: "Tenant lấy từ header client gửi",
            text: "Nếu `tenantId` đến từ một header hay tham số mà server không đối chiếu với danh sách tenant của user, người dùng chọn tenant nào thì được quyền của tenant đó (nếu có quyền ở bất kỳ nơi nào). Lấy tenant từ ngữ cảnh đã xác thực, hoặc kiểm tra user là thành viên của tenant đó trước khi tính quyền.",
          },
          quiz: {
            question: "Service cache `authoritiesOf(userId, tenantId)` theo khoá `userId`. User có `order:update` ở tenant 10 và chỉ `order:read` ở tenant 20, gọi tenant 10 trước. Cách sửa đúng nhất?",
            options: [
              "Giảm TTL của cache xuống vài giây",
              "Đưa `tenantId` vào khoá cache và vào câu truy vấn quyền",
              "Chỉ kiểm tra thêm ở controller",
              "Bỏ cache và chỉ dựa vào quyền trong JWT",
            ],
            answer: 1,
            explain: "Lỗi nằm ở khoá thiếu một đầu vào làm đổi kết quả; TTL ngắn chỉ làm lỗi xuất hiện ít hơn, không hết. Quyền trong JWT cũng phải được cấp theo từng tenant, nên không tự giải quyết. Giả định: quyền thật sự khác nhau theo tenant như ở Phần 2.",
          },
        },
      ],
    },
    {
      id: "interview-drill",
      title: "Phần 6: Trả lời phỏng vấn và chọn mô hình",
      intro: [
        "**Trả lời phỏng vấn về phân quyền là nối mô hình, schema và nơi kiểm tra thành một cách thiết kế cụ thể, thay vì chỉ kể tên RBAC hay ABAC.**",
        "### Ví dụ: khung trả lời câu hỏi về RBAC và ABAC",
        "```text\nĐịnh nghĩa mô hình\nSchema lưu quyền\nGiới hạn theo bản ghi và nơi kiểm tra\nThu hồi quyền và audit",
        "### Bốn ý theo thứ tự",
        "- **Định nghĩa:** RBAC gán quyền qua role; ABAC xét thuộc tính user, bản ghi, hành động và ngữ cảnh.",
        "- **Schema:** dùng năm bảng `users`, `roles`, `permissions`, `user_roles`, `role_permissions`; code kiểm tra permission chứ không liệt kê tên role.",
        "- **Giới hạn của RBAC:** luật phụ thuộc chi nhánh hoặc trạng thái thì gom ABAC ở một chỗ, đồng thời đặt phạm vi dữ liệu trong truy vấn.",
        "- **Điểm senior:** quyền trong JWT bị đóng băng; thu hồi cần token ngắn hạn hoặc kiểm tra phía server. Audit phải có cả lần bị từ chối.",
        "### Bẫy hay gặp",
        "- **Đồng nhất phân quyền với đăng nhập.** Đăng nhập xác định danh tính, chưa quyết định được quyền hành động.",
        "- **Chỉ nói tên mô hình.** Cần nói rõ bảng nào lưu quyền và kiểm tra ở đâu.",
        "### Câu trả lời mẫu khi phỏng vấn",
        "> RBAC gán permission qua role, còn ABAC kiểm tra thêm thuộc tính user, bản ghi, hành động và ngữ cảnh. Tôi lưu RBAC bằng users, roles, permissions, user_roles và role_permissions, rồi để code kiểm tra permission. Với luật cùng chi nhánh hoặc còn DRAFT, tôi gom ABAC ở một chỗ và đưa phạm vi dữ liệu vào truy vấn. Quyền trong JWT không tự đổi sau khi gỡ role, nên cần token ngắn hạn hoặc kiểm tra phía server, đồng thời audit cả lần truy cập bị từ chối.",
      ],
      drill: {
        choices: ["Thêm permission mới", "Thêm điều kiện ABAC", "Đặt phạm vi vào truy vấn", "Rút ngắn token hoặc kiểm tra phía server"],
        items: [
          { q: "Cho phép role SUPERVISOR được duyệt đơn", a: "Thêm permission mới", why: "Thêm `order:approve` vào `permissions`, gán cho role trong `role_permissions`. Không đổi luật theo dữ liệu." },
          { q: "Chỉ cho sửa đơn còn DRAFT của chi nhánh mình", a: "Thêm điều kiện ABAC", why: "Luật phụ thuộc thuộc tính của bản ghi, gói vào bean hoặc PermissionEvaluator." },
          { q: "Teller chi nhánh 10 không được thấy đơn chi nhánh 20 qua endpoint đọc", a: "Đặt phạm vi vào truy vấn", why: "Đưa `branch_id` vào WHERE, đơn của chi nhánh khác khi đó không tồn tại với người gọi." },
          { q: "Nhân viên nghỉ việc nhưng token cũ còn hạn một giờ", a: "Rút ngắn token hoặc kiểm tra phía server", why: "Quyền trong token bị đóng băng; token ngắn hạn hoặc tra lại phía server cho thao tác nhạy cảm." },
        ],
        summary: "Thêm quyền thì sửa dữ liệu, luật theo bản ghi thì ABAC, chặn lộ dữ liệu thì phạm vi trong truy vấn, thu hồi tức thì thì kiểm tra phía server.",
      },
      takeaway: {
        lines: ["Trả lời theo thứ tự: định nghĩa, schema năm bảng, giới hạn của RBAC, điểm senior về thu hồi và audit."],
      },
      quiz: {
        question: "Nói gì thể hiện hiểu biết hơn khi được hỏi \"thiết kế bảng phân quyền\"?",
        options: [
          "\"Một bảng users có cột role\"",
          "Năm bảng nối nhiều-nhiều, code kiểm tra permission, và luật theo bản ghi xử lý bằng ABAC cùng phạm vi trong truy vấn",
          "\"Dùng JWT là đủ\"",
          "\"Hard-code trong controller\"",
        ],
        answer: 1,
        explain: "Một cột role chỉ cho một role cố định, không nhiều-nhiều. Câu trả lời tốt nêu schema, nơi kiểm tra, và cách xử lý luật phụ thuộc dữ liệu.",
      },
    },
  ],
  modelAnswer:
    "Em phân biệt authentication là xác định bạn là ai, còn authorization là bạn được làm gì trên cái gì. RBAC gán quyền cho role rồi gán role cho user, em thiết kế năm bảng: users, roles, permissions, user_roles và role_permissions, trong đó code chỉ kiểm tra permission như order:update chứ không kiểm tra tên role, nên thêm role mới chỉ là đổi dữ liệu. RBAC không đủ khi luật phụ thuộc vào bản ghi, ví dụ chỉ sửa đơn của chi nhánh mình khi còn DRAFT. Em thêm ABAC: một bean SpEL hay PermissionEvaluator so thuộc tính của user với của bản ghi, nối bằng and sau hasAuthority. Em có chạy thử trong Spring Boot: đúng quyền nhưng đơn của chi nhánh khác thì ra 403. Với đọc dữ liệu, em đặt điều kiện chi nhánh vào chính câu truy vấn để chặn IDOR ở mọi đường vào; với ghi, em đưa chi nhánh và trạng thái vào WHERE của UPDATE và coi 0 dòng là thất bại. Quyền tính theo tenant thì khoá cache và truy vấn đều có tenantId, vì khoá chỉ theo userId làm quyền tenant này lọt sang tenant kia. Về quyền trong JWT thì nó bị đóng băng: em đã thử xoá role mà token cũ vẫn qua, nên dùng access token ngắn hạn, hoặc đọc quyền từ cache có xoá khi đổi role, và ghi audit cả những lần bị từ chối.",
  cards: [
    { q: "Authentication khác authorization?", a: "Authentication là bạn là ai (sai thì 401). Authorization là bạn được làm gì trên cái gì (thiếu quyền thì 403)." },
    { q: "RBAC là gì?", a: "Gán quyền cho role, gán role cho user. Đổi quyền một nhóm chỉ cần sửa ở role." },
    { q: "ABAC là gì?", a: "Quyết định bằng policy trên thuộc tính của user, bản ghi, hành động và ngữ cảnh." },
    { q: "ReBAC là gì?", a: "Quyền suy ra từ quan hệ giữa các đối tượng (owner, thư mục cha, viewer), như chia sẻ kiểu Google Drive." },
    { q: "Schema RBAC chuẩn gồm những bảng nào?", a: "users, roles, permissions, user_roles, role_permissions. Hai bảng nối có khoá chính kép." },
    { q: "Vì sao code nên kiểm tra permission, không kiểm tra tên role?", a: "Thêm hay đổi role chỉ là sửa dữ liệu, không phải sửa code và deploy lại." },
    { q: "hasRole('ADMIN') khác hasAuthority('ADMIN')?", a: "hasRole tự thêm tiền tố ROLE_ nên tìm ROLE_ADMIN. hasAuthority so đúng chuỗi." },
    { q: "ABAC trong Spring cài bằng gì?", a: "Bean SpEL gọi bằng @tên trong @PreAuthorize, hoặc PermissionEvaluator cho hasPermission(...)." },
    { q: "Quyền trong JWT có nhược điểm gì?", a: "Bị đóng băng tới khi token hết hạn: thu hồi role không có hiệu lực ngay." },
    { q: "Chặn IDOR chắc nhất ở đâu?", a: "Đặt phạm vi dữ liệu (chi nhánh, owner) vào chính câu truy vấn để mọi đường vào đều bị ràng buộc." },
    { q: "Role có tên chứa giá trị dữ liệu như TELLER_BRANCH_10 cho thấy điều gì?", a: "Nên chuyển sang thuộc tính (ABAC), vì số role bùng nổ theo giá trị dữ liệu." },
    { q: "Quyền tính theo tenant thì cache khoá thế nào?", a: "Khoá (userId, tenantId) và truy vấn quyền cũng có tenantId. Khoá chỉ có userId thì quyền của tenant đầu tiên lọt sang tenant sau. Tenant lấy từ ngữ cảnh đã xác thực, không tin header client." },
    { q: "Ghi dữ liệu theo luật ABAC thì tránh kiểm tra lúc đọc rồi ghi lúc khác thế nào?", a: "Kiểm quyền hành động trước, rồi UPDATE ... WHERE id = ? AND branch_id = ? AND status = 'DRAFT' và coi 0 dòng cập nhật là thất bại." },
  ],
};
