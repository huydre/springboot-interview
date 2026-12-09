import type { Flow } from "../../components/flow-sim";

/**
 * A call into a @Transactional method, hop by hop. Facts match the tx-proxy lesson:
 * injected class OrderService$$SpringCGLIB$$1, advice TransactionInterceptor, JpaTransactionManager,
 * REQUIRED opens a new transaction when the thread has none, RuntimeException/Error roll back,
 * checked exceptions commit by default, this.importOne(row) bypasses the proxy (active=false).
 */
export const TX_PROXY_FLOW: Flow = {
  nodes: [
    { id: "caller", label: "OrderController", sub: "giữ tham chiếu proxy", icon: "service", x: 130, y: 250 },
    { id: "proxy", label: "Proxy CGLIB", sub: "OrderService$$SpringCGLIB$$1", icon: "spring", x: 380, y: 95 },
    { id: "tx", label: "TransactionInterceptor", sub: "advice trong proxy", icon: "worker", x: 660, y: 95 },
    { id: "target", label: "OrderService", sub: "object thật", icon: "service", x: 380, y: 400 },
    { id: "db", label: "Database", sub: "qua JpaTransactionManager", icon: "db", x: 870, y: 300 },
  ],
  scenarios: [
    {
      id: "commit",
      name: "Commit",
      intro: "Controller gọi `orderService.place(order)`. Method có `@Transactional` (mặc định `REQUIRED`) và bên trong chỉ có `repo.save(order)`.",
      nodes: ["caller", "proxy", "tx", "target", "db"],
      steps: [
        { from: "caller", to: "proxy", label: "place(order)", note: "Thứ được inject vào controller là proxy `OrderService$$SpringCGLIB$$1`, không phải object thật. Lời gọi rơi vào proxy trước." },
        { from: "proxy", to: "tx", label: "invoke()", note: "Proxy chuyển lời gọi cho advice `TransactionInterceptor`." },
        { from: "tx", to: "tx", label: "đọc @Transactional", note: "Annotation chỉ là metadata. Interceptor đọc nó thành `TransactionAttribute`: `PROPAGATION_REQUIRED, ISOLATION_DEFAULT`." },
        {
          from: "tx", to: "db", label: "getTransaction: autocommit=false",
          guess: { question: "Thread chưa có transaction nào. Với `REQUIRED`, `getTransaction()` làm gì?", options: ["Ném lỗi vì chưa có transaction", "Mở transaction mới", "Chạy không transaction"], answer: 1 },
          note: "`JpaTransactionManager` mượn connection, tắt autocommit và bind vào ThreadLocal. Log DEBUG ghi `Creating new transaction with name [...place]`.",
        },
        { from: "tx", to: "target", label: "gọi place() thật", note: "Giờ method thật mới chạy." },
        { from: "target", to: "db", label: "INSERT orders", note: "`repo.save` lấy đúng connection trong ThreadLocal, nên nằm trong transaction vừa mở (log: `Participating in existing transaction`)." },
        { from: "target", to: "tx", label: "return bình thường", note: "Method trả về, không có exception." },
        {
          from: "tx", to: "db", label: "COMMIT", tone: "ok",
          guess: { question: "Method trả về bình thường. Interceptor làm gì?", options: ["COMMIT", "ROLLBACK", "Để DB tự commit khi đóng connection"], answer: 0 },
          note: "Log ghi `Initiating transaction commit`. Sau đó interceptor dọn ThreadLocal và trả connection về pool.",
        },
        { from: "proxy", to: "caller", label: "return", tone: "ok", note: "Controller nhận kết quả, không biết gì về transaction đã mở và đóng quanh method." },
      ],
      end: "`@Transactional` tự nó không làm gì: **proxy** gọi `TransactionInterceptor` mở và đóng transaction quanh method thật.",
      endTone: "good",
    },
    {
      id: "runtime",
      name: "RuntimeException",
      intro: "Cùng `place(order)`, nhưng sau khi lưu đơn thì kho báo hết hàng: method ném `OutOfStockException extends RuntimeException`.",
      nodes: ["caller", "proxy", "tx", "target", "db"],
      steps: [
        { from: "caller", to: "proxy", label: "place(order)", note: "Đi qua proxy như lần commit." },
        { from: "proxy", to: "tx", label: "invoke()", note: "Advice nhận lời gọi." },
        { from: "tx", to: "db", label: "getTransaction: autocommit=false", note: "Mở transaction mới, bind connection vào ThreadLocal." },
        { from: "tx", to: "target", label: "gọi place() thật", note: "Method thật chạy." },
        { from: "target", to: "db", label: "INSERT orders", note: "Dòng đơn đã vào DB nhưng chưa commit." },
        { from: "target", to: "tx", label: "throw OutOfStockException", tone: "bad", note: "Exception bay ra khỏi method thật, quay về interceptor." },
        {
          from: "tx", to: "db", label: "ROLLBACK", tone: "warn",
          guess: { question: "Exception là `RuntimeException`. Interceptor làm gì?", options: ["COMMIT phần đã chạy", "ROLLBACK", "Nuốt exception rồi COMMIT"], answer: 1 },
          note: "`RuntimeException` và `Error` làm rollback: Spring coi đó là sự cố bất ngờ nên huỷ hết.",
        },
        { from: "proxy", to: "caller", label: "OutOfStockException", tone: "warn", note: "Sau khi rollback, interceptor ném lại đúng exception đó cho caller. Bảng `orders` không có dòng nào." },
      ],
      end: "Unchecked thì rollback, và exception vẫn tới tay caller. Bấm **Checked exception** để xem trường hợp hay bị hỏi mẹo.",
      endTone: "good",
    },
    {
      id: "checked",
      name: "Checked exception",
      intro: "Lần này `place(order)` lưu đơn rồi ném `IOException` (checked) khi ghi file hoá đơn. Annotation vẫn là `@Transactional` trơn.",
      nodes: ["caller", "proxy", "tx", "target", "db"],
      steps: [
        { from: "caller", to: "proxy", label: "place(order)", note: "Đi qua proxy." },
        { from: "proxy", to: "tx", label: "invoke()", note: "Advice nhận lời gọi." },
        { from: "tx", to: "db", label: "getTransaction: autocommit=false", note: "Mở transaction mới." },
        { from: "tx", to: "target", label: "gọi place() thật", note: "Method thật chạy." },
        { from: "target", to: "db", label: "INSERT orders", note: "Dòng đơn đã vào DB, chưa commit." },
        { from: "target", to: "tx", label: "throw IOException", tone: "bad", note: "Exception checked bay ra." },
        {
          from: "tx", to: "db", label: "COMMIT", tone: "bad",
          guess: { question: "Exception là `IOException` (checked). Mặc định interceptor làm gì?", options: ["ROLLBACK, vì có exception", "COMMIT", "Treo transaction tới khi timeout"], answer: 1 },
          note: "Mặc định chỉ `RuntimeException` và `Error` làm rollback. Spring giữ quy ước của EJB: checked là kết quả nghiệp vụ đã báo trước, caller tự xử lý.",
        },
        { from: "proxy", to: "caller", label: "IOException", tone: "bad", note: "Caller nhận exception và tưởng mọi thứ đã huỷ, nhưng dòng đơn vẫn nằm trong DB." },
      ],
      end: "Đơn được lưu dù method báo lỗi. Bấm **rollbackFor** để xem cách sửa.",
      endTone: "bad",
    },
    {
      id: "rollback-for",
      name: "rollbackFor",
      intro: "Sửa thành `@Transactional(rollbackFor = Exception.class)`. Cùng `IOException` như trước.",
      nodes: ["caller", "proxy", "tx", "target", "db"],
      steps: [
        { from: "caller", to: "proxy", label: "place(order)", note: "Đi qua proxy." },
        { from: "tx", to: "tx", label: "rollbackFor = Exception", note: "`TransactionAttribute` giờ ghi rõ: mọi `Exception` đều làm rollback." },
        { from: "tx", to: "db", label: "getTransaction: autocommit=false", note: "Mở transaction mới." },
        { from: "tx", to: "target", label: "gọi place() thật", note: "Method thật chạy." },
        { from: "target", to: "db", label: "INSERT orders", note: "Chưa commit." },
        { from: "target", to: "tx", label: "throw IOException", tone: "bad", note: "Cùng exception checked." },
        {
          from: "tx", to: "db", label: "ROLLBACK", tone: "ok",
          guess: { question: "Có `rollbackFor = Exception.class`. Lần này interceptor làm gì?", options: ["Vẫn COMMIT vì là checked", "ROLLBACK"], answer: 1 },
          note: "Luật rollback khớp `IOException`, nên huỷ hết. Cách khác: cho business exception kế thừa `RuntimeException`.",
        },
        { from: "proxy", to: "caller", label: "IOException", tone: "ok", note: "Caller nhận exception, và DB không còn dòng đơn nào." },
      ],
      end: "Muốn checked exception cũng rollback thì phải khai báo rõ `rollbackFor`.",
      endTone: "good",
    },
    {
      id: "self",
      name: "this.method()",
      intro: "`importOrders(rows)` **không** có `@Transactional`, gọi `this.importOne(row)` có `@Transactional`. `importOne` lưu đơn rồi lưu các dòng hàng, và dòng hàng bị lỗi.",
      nodes: ["caller", "proxy", "tx", "target", "db"],
      steps: [
        { from: "caller", to: "proxy", label: "importOrders(rows)", note: "Lời gọi từ ngoài vẫn qua proxy." },
        { from: "proxy", to: "target", label: "importOrders(rows)", note: "Method này không có `@Transactional`, nên proxy chuyển thẳng sang object thật, không mở transaction." },
        {
          from: "target", to: "target", label: "this.importOne(row)", tone: "bad",
          guess: { question: "`this.importOne(row)` có đi qua proxy không?", options: ["Có, Spring chặn mọi lời gọi tới method có annotation", "Không: `this` là object thật, lời gọi không đi qua proxy", "Chỉ khi method là public"], answer: 1 },
          note: "`this` trỏ tới object thật, không phải proxy. `TransactionInterceptor` không hề biết lời gọi này: đo được `active=false`.",
        },
        { from: "target", to: "db", label: "save(order): tx riêng", tone: "warn", note: "`save` của `SimpleJpaRepository` có `@Transactional` riêng, nên tự mở và commit ngay. Dòng đơn đã commit." },
        { from: "target", to: "db", label: "save(items): lỗi", tone: "bad", note: "Lưu dòng hàng thất bại. Không có transaction bao ngoài để huỷ dòng đơn vừa lưu." },
        {
          from: "proxy", to: "caller", label: "RuntimeException", tone: "bad",
          guess: { question: "Dòng đơn của row này còn trong DB không?", options: ["Không, `@Transactional` của `importOne` đã rollback", "Còn: không có transaction nào bao `importOne`, nên không có gì để rollback"], answer: 1 },
          note: "Đơn có mà không có dòng hàng: dữ liệu nửa vời, giống autocommit ở Phần 1.",
        },
      ],
      end: "Cột `TransactionInterceptor` không có mũi tên nào. Cách sửa: tách `importOne` sang một bean khác (gọi qua proxy của bean đó), hoặc dùng `TransactionTemplate`.",
      endTone: "bad",
    },
  ],
};
