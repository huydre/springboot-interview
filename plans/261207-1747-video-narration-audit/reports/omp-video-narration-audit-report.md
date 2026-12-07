# Audit narration và chữ trên màn hình

## Kết quả

Rà nguồn 84 project HyperFrames khớp `video.json.name` với `videoDir` của lesson hiện tại. Inventory gồm 681 scene, bỏ qua đúng 11 clip stick-figure, còn 670 scene trong phạm vi. Ghi nhận **17 dòng drift: 7 Wrong, 10 Misleading**, thuộc 14 lesson và 17 scene. Một nguyên nhân có thể lặp ở nhiều scene, không coi 17 dòng là 17 lỗi độc lập.

Ưu tiên sửa `lld-1/rate-limiter`, `api-reliability/webhook-retry`, `patterns-structural/proxy-dynamic`, rồi các claim GoF, LOOK và Index Only Scan. Report chỉ đề xuất sửa; không thay narration, lesson, video, timeline hay poster.

## Phương pháp và giới hạn

- Chuẩn đối chiếu: `interactive-lessons/web/src/data/lessons/<slug>.ts` tại checkout hiện tại, không coi kết luận review cũ là bằng chứng lesson đã sửa.
- Trích tĩnh AST và đọc nguồn `scenes.py`: `B(spoken, caption, ...)`, tuple beat, narration constant, helper `beat(...)`, `scene(...)`, cùng chữ trong tag, cbox, titled, console và sơ đồ. `core-diagrams` có 5 scene tạo qua helper, không chỉ 2 scene `dict(...)` trực tiếp. Không import/chạy scenes vì có thể kích hoạt xử lý audio.
- Đã đối chiếu mục Wrong/Misleading của 20 report trong `plans/261205-1804-full-lesson-review/reports/`. Không tìm thấy file `interactive-lessons/web/plans/reports/*codex-review*`; glob toàn checkout cũng không có `*codex-review*`. Phần đối chiếu nguồn đó không thực hiện được.
- Chỉ ghi drift khi tìm được claim trái nội dung hiện tại hoặc số đo lesson. Ví dụ đúng nhưng khác cách kể, thay domain/theme, thiếu chi tiết không làm sai claim không thành finding.
- Không nghe MP4, không kiểm bản deploy, không render, build, publish hay tái chạy số đo Java/SQL/Docker. Mọi “đã chạy” trong quote là lời của nguồn, không phải output audit. Số dòng trỏ file nguồn, không phải timestamp video; không khẳng định MP4 hiện tại có nội dung khác hay giống tuyệt đối với script.
- Kiểm report bằng script trong bộ nhớ: mapping, scene ID, exclusion, quote đúng tại dòng nguồn, số lượng, footer và không có em dash. Không tạo test/build artifact.

### 11 clip bỏ qua

`sync/race`, `completablefuture/dash`, `deadlock/dl`, `threadpool/flow`, `tx-pitfalls/self`, `patterns-structural/proxy`, `patterns-creational/builder`, `patterns-behavioral-1/strategy`, `patterns-behavioral-2/chain`, `lld-1/token-bucket`, `lld-2/movie-ticket`.

## Bảng drift

Đường dẫn đầy đủ trong mỗi ô. Quote giữ nguyên chữ của nguồn; đề xuất là câu mới chưa thu âm. Wrong: claim/code trái bằng chứng nêu cụ thể. Misleading: thiếu điều kiện khiến quy tắc hoặc khuyến nghị bị hiểu sai trong trường hợp lesson đã phân biệt.

| Lesson slug | Scene id | Video says, quote + scenes.py line | Lesson now says, quote + .ts line | Severity | Fix suggestion |
|---|---|---|---|---|---|
| `lld-1` | `rate-limiter` | “Cách sửa là Synchronized, Atomic Long, hoặc để Redis đếm.” (`interactive-lessons/lld-1-video/scenes.py:292`) | “Lock phải che cả reset, kiểm tra và tăng.” (`interactive-lessons/web/src/data/lessons/lld-1.ts:291`) | Wrong | Thu lại: “Lock toàn bộ reset, kiểm tra và tăng. AtomicLong riêng count không đủ; CAS phải thay toàn state.” Đồng bộ tag Atomic Long ở dòng 259. |
| `lld-2` | `elevator` | “SCAN với TreeSet: 5, 7, 9, 3, 1. Đi 13 tầng thay vì 25.” (`interactive-lessons/lld-2-video/scenes.py:283`) | “Chọn thuật toán theo yêu cầu, không gọi LOOK là SCAN.” (`interactive-lessons/web/src/data/lessons/lld-2.ts:235`) | Wrong | Đổi nhãn, code title và beat số đo thành LOOK. Giữ 13 tầng cho LOOK, 25 cho FIFO; SCAN tới biên 20 thêm 22 tầng. Beat dòng 287-288 đã tự đính chính LOOK, nhưng caption trước vẫn sai; không tính đây là thiếu giải thích. |
| `lld-2` | `outro` | “Scan đi mười ba tầng so với hai mươi lăm của Fi fô” (`interactive-lessons/lld-2-video/scenes.py:407`) | “Đã chạy: FIFO đi 25 tầng, LOOK đi 13 tầng cho cùng bộ yêu cầu.” (`interactive-lessons/web/src/data/lessons/lld-2.ts:260`) | Wrong | Thu lại “LOOK đi 13 tầng, FIFO đi 25 tầng”; sửa bảng recap dòng 400 cùng lúc. |
| `patterns-creational` | `factory-method` | “Theo định nghĩa gốc của GoF, method tạo object là abstract ở class cha Notifier.” (`interactive-lessons/patterns-creational-video/scenes.py:224`) | “Method đó **không bắt buộc `abstract`**: GoF cho phép implementation mặc định” (`interactive-lessons/web/src/data/lessons/patterns-creational.ts:111`) | Wrong | Thu lại: creator có thể có implementation mặc định, subclass override khi cần. Đổi sơ đồ abstract Notifier dòng 200 sang creator mặc định như lesson. Abstract creator vẫn là biến thể hợp lệ; sai nằm ở claim bắt buộc theo GoF. |
| `patterns-structural` | `proxy-dynamic` | “return m.invoke(real, args);” (`interactive-lessons/patterns-structural-video/scenes.py:276`) | “Nếu không bắt và `throw e.getCause()`, client nhận `UndeclaredThrowableException` thay vì lỗi nghiệp vụ.” (`interactive-lessons/web/src/data/lessons/patterns-structural.ts:327`) | Misleading | Sửa code minh họa: try m.invoke, catch InvocationTargetException rồi throw getCause(). Thu thêm beat giải thích giữ hợp đồng lỗi. Không phải thiếu chi tiết vô hại: code handler hiện tại thay loại exception mà client nhận khi target lỗi. |
| `patterns-structural` | `flyweight` | “valueOf(128) == valueOf(128) → false” (`interactive-lessons/patterns-structural-video/scenes.py:460`) | “với `-XX:AutoBoxCacheMax=256` thì `true`” (`interactive-lessons/web/src/data/lessons/patterns-structural.ts:563`) | Misleading | Gắn điều kiện cache mặc định vào tag; nhấn mạnh không dựa vào identity ngoài -128..127. |
| `equals-hashcode` | `cache` | “Từ 128 trở đi, mỗi lần gọi tạo một object mới.” (`interactive-lessons/equals-video/scenes.py:135`) | “kết quả `==` ngoài khoảng đó phụ thuộc cấu hình” (`interactive-lessons/web/src/data/lessons/equals-hashcode.ts:57`) | Misleading | Thu lại “Với cache mặc định của JVM đang dùng, từ 128 trở đi không dùng chung. Cận trên Integer có thể tăng bằng AutoBoxCacheMax.” |
| `exception` | `lambda` | “Lambda không ném được checked: bọc lại, giữ lỗi gốc.” (`interactive-lessons/exception-video/scenes.py:266`) | “`Callable<String> task = () -> Files.readString(path);` hợp lệ” (`interactive-lessons/web/src/data/lessons/exception.ts:89`) | Wrong | Đổi takeaway và lời dẫn dòng 245 thành “Function.apply không khai báo throws nên lambda trong map phải bắt hoặc bọc IOException; Callable có thể ném checked.” |
| `hashmap` | `treeify` | “còn 6 thì quay về list.” (`interactive-lessons/hashmap-video/scenes.py:245`) | “OpenJDK xét hình dạng cây (cây quá nhỏ, thiếu nhánh) chứ không đếm đúng 6 node.” (`interactive-lessons/web/src/data/lessons/hashmap.ts:166`) | Misleading | Nêu ≤6 chỉ áp cho từng nhóm khi resize tách bin; xóa khỏi cây xét hình dạng. Không đổi mốc treeify node thứ 9. |
| `index` | `explain` | “Index Only Scan không đụng bảng.” (`interactive-lessons/index-video/scenes.py:89`) | “Heap Fetches: 30000” (`interactive-lessons/web/src/data/lessons/index.ts:232`) | Wrong | Thu lại “Index Only Scan vẫn có thể đọc heap để kiểm visibility; xem Heap Fetches.” Bỏ nhãn không đụng bảng ở dòng 75. |
| `index` | `covering` | “không có dòng nào phải đọc thêm.” (`interactive-lessons/index-video/scenes.py:160`) | “page chưa đánh dấu thì PostgreSQL vẫn mở bảng” (`interactive-lessons/web/src/data/lessons/index.ts:457`) | Misleading | Đổi thành điều kiện: đủ cột mới đủ điều kiện Index Only Scan; chỉ tránh heap với page all-visible. Giữ ví dụ VACUUM dòng 166-167. Ví dụ VACUUM có sẵn không sửa được định nghĩa tuyệt đối rằng mọi Index Only Scan đều không đọc heap. |
| `api-reliability` | `webhook-retry` | “Và trả hai trăm ngay rồi xử lý ở nền” (`interactive-lessons/api-reliability-video/scenes.py:273`) | “chỉ trả `2xx` **sau khi sự kiện đã nằm ở nơi không mất khi khởi động lại**” (`interactive-lessons/web/src/data/lessons/api-reliability.ts:243`) | Misleading | Thu lại “Lưu payload và event id vào durable inbox, commit thành công rồi trả 2xx. Worker đọc inbox để xử lý.” Sửa recap outro dòng 327. Bảng event id cùng transaction với thanh toán không đồng nghĩa đã lưu bền payload trước lúc ACK. Server chết sau ACK có thể mất sự kiện. |
| `docker-k8s` | `graceful-shutdown` | “Trong lúc ngủ, app vẫn phục vụ, mạng kịp rút Pod ra.” (`interactive-lessons/docker-k8s-video/scenes.py:475`) | “**Sleep mua thời gian, không phải bảo đảm.**” (`interactive-lessons/web/src/data/lessons/docker-k8s.ts:586`) | Misleading | Thu lại: 10 giây chỉ là ví dụ; đo độ trễ rút backend trong môi trường thật, cộng dư và đo toàn shutdown. Không hứa hết 503 chỉ vì 10 + 30 < 45. |
| `testing` | `hook` | “Mặc định thay DB bằng H2.” (`interactive-lessons/testing-video/scenes.py:27`) | “mặc định là **`NON_TEST`**” (`interactive-lessons/web/src/data/lessons/testing.ts:341`) | Misleading | Giới hạn claim: có H2 và DataSource không được nhận diện là DB test. Với Boot 3.5, @ServiceConnection giữ PostgreSQL; không nói mọi @DataJpaTest mặc định đều thay H2. |
| `patterns-behavioral-2` | `iterator` | “còn xoá khi duyệt thì luôn dùng iterator remove.” (`interactive-lessons/patterns-behavioral-2-video/scenes.py:215`) | “`remove()` là **optional operation**” (`interactive-lessons/web/src/data/lessons/patterns-behavioral-2.ts:197`) | Misleading | Thu lại “Với ArrayList, dùng iterator.remove() sau next(); List.of và CopyOnWriteArrayList không hỗ trợ.” |
| `sql-transform` | `coalesce-nullif` | “Mọi giá trị phải cùng kiểu.” (`interactive-lessons/sql-transform-video/scenes.py:178`) | “Các đối số không cần cùng kiểu từ đầu” (`interactive-lessons/web/src/data/lessons/sql-transform.ts:207`) | Misleading | Đổi narration, caption và tag dòng 162 thành “PostgreSQL phải suy được kiểu chung; khác kiểu ban đầu vẫn có thể hợp lệ.” Dùng phản ví dụ integer và numeric trong lesson. |
| `sql-optimize` | `index-cost` | “Delete phải gỡ khỏi Index.” (`interactive-lessons/sql-optimize-video/scenes.py:308`) | “Entry trong index còn nguyên cho tới khi `VACUUM`” (`interactive-lessons/web/src/data/lessons/sql-optimize.ts:1101`) | Wrong | Thu lại DELETE đánh dấu tuple chết, VACUUM dọn index sau; UPDATE có thể HOT nếu đủ điều kiện. Giữ cảnh báo chi phí ghi nhưng bỏ “UPDATE, DELETE cũng vậy” ở caption. |

## Những điểm không gán nhầm thành drift

- `patterns-creational/factory-method`: abstract creator tự nó hợp lệ. Finding nhắm câu “Theo định nghĩa gốc ... là abstract”, không cấm biến thể abstract hay buộc mọi video dùng cùng class với lesson.
- `lld-2/elevator`: video tự nói tên đúng LOOK ở dòng 287-288, nhưng nhãn SCAN gắn số đo 13 vẫn xuất hiện trước đó và lặp trong outro. Phải sửa cả các vị trí sai, không chỉ thêm disclaimer cuối.
- `patterns-behavioral-1/state`: video không nói chỉ thêm enum value là đủ. Câu phải sửa nhiều method nằm ở ví dụ if/else trước khi đổi sang enum và lesson vẫn mô tả như vậy. Không flag vì video chưa kể thêm transition RETURNED.
- `lld-1/parking-lot`: video đã hiển thị “tối thiểu 1 giờ”; không suy việc thiếu test 0 phút thành claim trái lesson.
- `n-plus-one/traps`: video nói hai List, lesson hiện vẫn lặp wording này trong modelAnswer/thẻ, còn prose đã phân biệt bag là List không có cột thứ tự. Không tính ví dụ hai bag chưa khai báo thứ tự thành drift mới chỉ vì không nêu mọi biến thể List.
- `docker-k8s/jvm-in-container`: nhãn “137 là kernel” cần đọc cùng `OOMKilled=true` ở dòng 291 và ví dụ OOM đang trình bày. Không kết luận riêng mã 137 chứng minh OOM; lesson có phản ví dụ 137 do StopTimeout ở dòng 552. Không tăng finding vì ví dụ gốc đã có trạng thái OOMKilled, nhưng khi thu lại nên đổi takeaway thành “137 = SIGKILL; kiểm OOMKilled để chẩn đoán”.
- Nhiều lỗi review cũ vẫn tồn tại cả lesson lẫn video: `collections` về List.of, `collectors` về HashMap mặc định, `hashmap` về O(log n), `equals-hashcode` về hash mặc định duy nhất, `java21` về field record, `observability` về p99 histogram và tail sampling, `sql-filter` về ILIKE độc quyền PostgreSQL, `sql-window` về default của LAG. Không gọi chúng là video lệch lesson đã sửa.
- Riêng `sql-aggregate/having`, video vẫn hiện SUM 45.000.667 cho ngày có 4 lệnh ở `scenes.py:295-297`. Lesson bài tập hiện đã tránh cộng VND và USD (`sql-aggregate.ts:335`), nhưng prose vẫn giữ đúng tổng cũ (`:316`). Đây là mâu thuẫn nội bộ nguồn chuẩn đã được `sql-query-review.md` nêu, không phải số đo video khác lesson. Không đưa vào 17 dòng drift; cần chốt lesson trước khi đồng bộ clip.
- Tương tự `sql-optimize/index-cost`: phần tóm tắt lesson còn wording cũ, nhưng phần giải thích HOT/DELETE hiện có phản ví dụ trực tiếp (`:1100-1102`), nên finding bám cơ chế cụ thể ấy, không chép lại tổng kết cũ.

## Scene nên chuyển stick-figure, xếp hạng

Không bao gồm 11 clip đã thay. Đây là đề xuất kể chuyện, không phải finding bổ sung hay yêu cầu render trong lượt audit.

| Hạng | Lesson/scene | Chuyện đời thực | Cơ chế cần giữ chính xác |
|---|---|---|---|
| 1 | `api-reliability/webhook-retry` | Lễ tân nhận kiện hàng, ghi sổ bàn giao rồi mới ký nhận; đổi ca vẫn giao tiếp được. | Durable inbox commit trước 2xx; worker xử lý sau; event id chống trùng. Căn cứ `scenes.py:269-274`, lesson `api-reliability.ts:243-244`. |
| 2 | `lld-1/rate-limiter` | Hai bảo vệ cùng thấy còn một vé, cùng cho khách qua; một người phải giữ cả sổ reset và lượt cấp vé. | Reset, check và increment phải thành một transition nguyên tử, không chỉ tăng count. Căn cứ `scenes.py:292-293`, lesson `lld-1.ts:291-302`. |
| 3 | `propagation/pool` | Mỗi nhân viên giữ một chìa khóa phòng ngoài, đồng thời chờ chìa khóa thứ hai cho phòng audit; cả tủ hết chìa. | Outer giữ connection khi REQUIRES_NEW cần connection mới; pool thiếu gây chờ tới timeout. Căn cứ `propagation-video/scenes.py:262-276`. |
| 4 | `lld-2/elevator` | Thang đi từ tầng 4, đón 5, 7, 9 rồi quay; đặt cạnh thang SCAN tiếp tục tới biên 20. | LOOK 13 tầng, FIFO 25; SCAN đi thêm 22 tầng với biên 20. Căn cứ `scenes.py:282-288`, lesson `lld-2.ts:235`. |
| 5 | `distributed-tx/outbox` | Thu ngân ghi đơn và phiếu giao cùng một sổ; người chuyển phiếu có thể giao lại sau khi mất xác nhận. | Order/outbox chung transaction; relay có thể gửi trùng; inbox và tác động nghiệp vụ chung transaction. Căn cứ `distributed-tx-video/scenes.py:197-213`. |
| 6 | `redis/invalid` | Bảng giá treo tường bị hai người cập nhật trái thứ tự; khách đọc giá cũ rồi treo lại sau lúc bảng vừa bị xóa. | Commit DB trước invalidation; after-commit vẫn còn race của reader đọc cũ từ trước. Căn cứ lesson `redis.ts:335-338,361-412`; scene `invalid`. |
| 7 | `docker-k8s/graceful-shutdown` | Quán chuẩn bị đóng, người giao khách chưa cập nhật địa chỉ; nhân viên phải tiếp khách tới muộn trước khi khóa cửa. | Rút endpoint và shutdown là luồng song song; sleep chỉ mua thời gian, không bảo đảm. Căn cứ `scenes.py:468-476`, lesson `docker-k8s.ts:580-586`. |
| 8 | `patterns-structural/proxy-dynamic` | Người gác cổng nhận thư lỗi đóng thêm phong bì, khách không nhận ra lỗi gốc; mở đúng phong bì trước khi chuyển. | InvocationTargetException phải unwrap; checked exception vẫn theo interface. Căn cứ `scenes.py:272-277`, lesson `patterns-structural.ts:327`. |
| 9 | `tx-template/aftercommit` | Nhân viên ghi thêm hóa đơn sau khi sổ ngày đã chốt; cần mở sổ giao dịch mới thay vì tiếp tục ghi vào sổ đã chốt. | Ghi DB từ AFTER_COMMIT cần transaction mới khi có thay đổi cần commit. Căn cứ hook `tx-template-video/scenes.py:42-45`, scene `aftercommit`. |
| 10 | `index/covering` | Mục lục có đủ thông tin nhưng dấu xác nhận chưa có, thủ thư vẫn phải ra kệ kiểm. | Covering columns không đủ bảo đảm Heap Fetches 0; còn visibility map. Căn cứ `scenes.py:160-167`, lesson `index.ts:457`. |

## Inventory đối chiếu

Mỗi hàng là một project có tên khớp `videoDir`, không dựa tên thư mục để đoán slug. Số scene là toàn bộ scene trong nguồn trước khi trừ clip bỏ qua. “Không ghi nhận drift” chỉ có nghĩa không chốt mâu thuẫn đủ bằng chứng theo tiêu chí brief, không chứng nhận mọi nội dung kỹ thuật đều đúng.

| Lesson slug | Project | Scene nguồn | Bỏ qua | Kết quả |
|---|---|---:|---|---|
| `advice-aop` | `interactive-lessons/advice-video/` | 7 | 0 | Không ghi nhận drift |
| `api-reliability` | `interactive-lessons/api-reliability-video/` | 6 | 0 | 1 dòng drift |
| `auto-config` | `interactive-lessons/autoconfig-video/` | 8 | 0 | Không ghi nhận drift |
| `bean-lifecycle` | `interactive-lessons/bean-video/` | 8 | 0 | Không ghi nhận drift |
| `behavioral` | `interactive-lessons/behavioral-video/` | 8 | 0 | Không ghi nhận drift |
| `completablefuture` | `interactive-lessons/cf-video/` | 10 | `dash` | Không ghi nhận drift |
| `collections` | `interactive-lessons/collections-video/` | 8 | 0 | Không ghi nhận drift |
| `collectors` | `interactive-lessons/collectors-video/` | 9 | 0 | Không ghi nhận drift |
| `core-diagrams` | `interactive-lessons/core-diagrams-video/` | 7 | 0 | Không ghi nhận drift |
| `db-design` | `interactive-lessons/db-design-video/` | 8 | 0 | Không ghi nhận drift |
| `deadlock` | `interactive-lessons/deadlock-video/` | 9 | `dl` | Không ghi nhận drift |
| `distributed-tx` | `interactive-lessons/distributed-tx-video/` | 8 | 0 | Không ghi nhận drift |
| `docker-k8s` | `interactive-lessons/docker-k8s-video/` | 8 | 0 | 1 dòng drift |
| `elasticsearch` | `interactive-lessons/elasticsearch-video/` | 8 | 0 | Không ghi nhận drift |
| `entity-lifecycle` | `interactive-lessons/entity-lifecycle-video/` | 8 | 0 | Không ghi nhận drift |
| `equals-hashcode` | `interactive-lessons/equals-video/` | 8 | 0 | 1 dòng drift |
| `exception` | `interactive-lessons/exception-video/` | 9 | 0 | 1 dòng drift |
| `hashmap` | `interactive-lessons/hashmap-video/` | 8 | 0 | 1 dòng drift |
| `index` | `interactive-lessons/index-video/` | 8 | 0 | 2 dòng drift |
| `ioc` | `interactive-lessons/ioc-video/` | 8 | 0 | Không ghi nhận drift |
| `isolation` | `interactive-lessons/isolation-video/` | 8 | 0 | Không ghi nhận drift |
| `java-io` | `interactive-lessons/java-io-video/` | 8 | 0 | Không ghi nhận drift |
| `java-runtime` | `interactive-lessons/java-runtime-video/` | 7 | 0 | Không ghi nhận drift |
| `java-time` | `interactive-lessons/java-time-video/` | 9 | 0 | Không ghi nhận drift |
| `java21` | `interactive-lessons/java21-video/` | 10 | 0 | Không ghi nhận drift |
| `jvm` | `interactive-lessons/jvm-video/` | 11 | 0 | Không ghi nhận drift |
| `kafka` | `interactive-lessons/kafka-video/` | 9 | 0 | Không ghi nhận drift |
| `lab-collections` | `interactive-lessons/lab-collections-video/` | 7 | 0 | Không ghi nhận drift |
| `lab-concurrency` | `interactive-lessons/lab-concurrency-video/` | 6 | 0 | Không ghi nhận drift |
| `lab-jpa-perf` | `interactive-lessons/lab-jpa-perf-video/` | 6 | 0 | Không ghi nhận drift |
| `lab-jwt-cache-tests` | `interactive-lessons/lab-jwt-cache-tests-video/` | 6 | 0 | Không ghi nhận drift |
| `lab-order-setup` | `interactive-lessons/lab-order-setup-video/` | 6 | 0 | Không ghi nhận drift |
| `lab-streams` | `interactive-lessons/lab-streams-video/` | 6 | 0 | Không ghi nhận drift |
| `lab-tx-bugs` | `interactive-lessons/lab-tx-bugs-video/` | 7 | 0 | Không ghi nhận drift |
| `stream` | `interactive-lessons/lambda-video/` | 8 | 0 | Không ghi nhận drift |
| `lld-1` | `interactive-lessons/lld-1-video/` | 6 | `token-bucket` | 1 dòng drift |
| `lld-2` | `interactive-lessons/lld-2-video/` | 6 | `movie-ticket` | 2 dòng drift |
| `locking` | `interactive-lessons/locking-video/` | 10 | 0 | Không ghi nhận drift |
| `microservices` | `interactive-lessons/microservices-video/` | 8 | 0 | Không ghi nhận drift |
| `mvc-flow` | `interactive-lessons/mvc-video/` | 7 | 0 | Không ghi nhận drift |
| `n-plus-one` | `interactive-lessons/n-plus-one-video/` | 6 | 0 | Không ghi nhận drift |
| `oauth2-oidc` | `interactive-lessons/oauth2-oidc-video/` | 9 | 0 | Không ghi nhận drift |
| `observability` | `interactive-lessons/observability-video/` | 7 | 0 | Không ghi nhận drift |
| `oop` | `interactive-lessons/oop-video/` | 14 | 0 | Không ghi nhận drift |
| `optional` | `interactive-lessons/optional-video/` | 9 | 0 | Không ghi nhận drift |
| `patterns-behavioral-1` | `interactive-lessons/patterns-behavioral-1-video/` | 8 | `strategy` | Không ghi nhận drift |
| `patterns-behavioral-2` | `interactive-lessons/patterns-behavioral-2-video/` | 10 | `chain` | 1 dòng drift |
| `patterns-creational` | `interactive-lessons/patterns-creational-video/` | 8 | `builder` | 1 dòng drift |
| `patterns-structural` | `interactive-lessons/patterns-structural-video/` | 11 | `proxy` | 2 dòng drift |
| `propagation` | `interactive-lessons/propagation-video/` | 8 | 0 | Không ghi nhận drift |
| `redis-patterns` | `interactive-lessons/redis-patterns-video/` | 7 | 0 | Không ghi nhận drift |
| `redis-structures` | `interactive-lessons/redis-structures-video/` | 8 | 0 | Không ghi nhận drift |
| `redis` | `interactive-lessons/redis-video/` | 8 | 0 | Không ghi nhận drift |
| `rest` | `interactive-lessons/rest-video/` | 9 | 0 | Không ghi nhận drift |
| `sd-concepts` | `interactive-lessons/sd-concepts-video/` | 8 | 0 | Không ghi nhận drift |
| `sd-foundations` | `interactive-lessons/sd-foundations-video/` | 9 | 0 | Không ghi nhận drift |
| `sd-practice` | `interactive-lessons/sd-practice-video/` | 6 | 0 | Không ghi nhận drift |
| `security` | `interactive-lessons/security-video/` | 9 | 0 | Không ghi nhận drift |
| `solid` | `interactive-lessons/solid-video/` | 12 | 0 | Không ghi nhận drift |
| `sql-aggregate` | `interactive-lessons/sql-aggregate-video/` | 8 | 0 | Không ghi nhận drift |
| `sql-capstone` | `interactive-lessons/sql-capstone-video/` | 7 | 0 | Không ghi nhận drift |
| `sql-dml` | `interactive-lessons/sql-dml-video/` | 8 | 0 | Không ghi nhận drift |
| `sql-erd` | `interactive-lessons/sql-erd-video/` | 8 | 0 | Không ghi nhận drift |
| `sql-filter` | `interactive-lessons/sql-filter-video/` | 8 | 0 | Không ghi nhận drift |
| `sql-foundation` | `interactive-lessons/sql-foundation-video/` | 8 | 0 | Không ghi nhận drift |
| `sql-join` | `interactive-lessons/sql-join-video/` | 8 | 0 | Không ghi nhận drift |
| `sql-optimize` | `interactive-lessons/sql-optimize-video/` | 9 | 0 | 1 dòng drift |
| `sql-select` | `interactive-lessons/sql-select-video/` | 8 | 0 | Không ghi nhận drift |
| `sql-set` | `interactive-lessons/sql-set-video/` | 8 | 0 | Không ghi nhận drift |
| `sql-subquery` | `interactive-lessons/sql-subquery-video/` | 9 | 0 | Không ghi nhận drift |
| `sql-transform` | `interactive-lessons/sql-transform-video/` | 8 | 0 | 1 dòng drift |
| `sql` | `interactive-lessons/sql-video/` | 9 | 0 | Không ghi nhận drift |
| `sql-window` | `interactive-lessons/sql-window-video/` | 8 | 0 | Không ghi nhận drift |
| `star-story` | `interactive-lessons/star-story-video/` | 7 | 0 | Không ghi nhận drift |
| `sync` | `interactive-lessons/sync-video/` | 10 | `race` | Không ghi nhận drift |
| `testing` | `interactive-lessons/testing-video/` | 8 | 0 | 1 dòng drift |
| `thread` | `interactive-lessons/thread-video/` | 9 | 0 | Không ghi nhận drift |
| `threadpool` | `interactive-lessons/threadpool-video/` | 10 | `flow` | Không ghi nhận drift |
| `tx-pitfalls` | `interactive-lessons/tx-pitfalls-video/` | 7 | `self` | Không ghi nhận drift |
| `tx-proxy` | `interactive-lessons/tx-proxy-video/` | 8 | 0 | Không ghi nhận drift |
| `tx-template` | `interactive-lessons/tx-template-video/` | 7 | 0 | Không ghi nhận drift |
| `web-vulns` | `interactive-lessons/web-vulns-video/` | 10 | 0 | Không ghi nhận drift |
| `webflux` | `interactive-lessons/webflux-video/` | 8 | 0 | Không ghi nhận drift |
| `weekly-quiz` | `interactive-lessons/weekly-quiz-video/` | 5 | 0 | Không ghi nhận drift |

## Giới hạn cần giữ khi xử lý tiếp

Nguồn chuẩn vẫn có vài đoạn trái nhau như đã nêu; report không tự quyết thay lesson. Bộ codex review không có trong checkout. Do không kiểm audio/render, báo cáo này xác nhận drift của script, không phải QA nội dung phát ra từ MP4. Chỉ report được ghi và commit; không push.

Status: DONE_WITH_CONCERNS
Summary: Đối chiếu 84 project, 670 scene sau 11 clip bỏ qua; chốt 17 dòng drift gồm 7 Wrong và 10 Misleading, kèm 10 đề xuất stick-figure. Không có bộ codex review trong checkout và một số lesson vẫn giữ mâu thuẫn nội bộ; không render hay sửa tài sản video.
