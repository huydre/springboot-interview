# Báo cáo viết lại Patterns và LLD

## Phạm vi và kết quả

Đã sửa sáu lesson trong `interactive-lessons/web/src/data/lessons/` theo `../omp-brief.md`. Báo cáo tổng hợp output do các agent thực thi và packet xác minh cuối của parent, không coi source review là bằng chứng runtime.

- `patterns-creational.ts`: năm pattern trong backend bán hàng. Factory Method có default creator và subclass override, tách static factory/registry. Abstract Factory dùng họ payment charge/refund/verify; invariant thuộc concrete factory. Builder export có Map snapshot, Content-Type là hợp đồng API mẫu. Prototype tách copy list và deep copy phần tử mutable. Singleton phân biệt Holder và enum khi reflection/serialization; Spring prototype không đồng nghĩa copy instance.
- `patterns-structural.ts`: bảy pattern mở bằng tình huống backend, ví von, giới hạn và lúc không dùng. Hoàn chỉnh constructor/dependency; proxy unwrap lỗi nghiệp vụ, nêu giới hạn CGLIB và self-invocation. Flyweight tách số Glyph khỏi tổng object; không dựa identity Integer ngoài vùng cache bảo đảm. Cache mẫu nêu quyền, tenant, dữ liệu cũ và giới hạn một luồng. Đoạn nối proxy transaction khớp mapping clip tái sử dụng.
- `patterns-behavioral-1.ts`: Strategy tính phí giao hàng, Observer sự kiện thanh toán, Command ghi chú đơn hàng bản nháp, Template nhập sản phẩm, State vòng đời đơn hàng. Lambda chỉ khi SAM; thêm RETURNED phải sửa transition. Thêm part/quiz `observer-async`: thứ tự, cô lập lỗi, transaction; latch chứng minh publish trả về trước khi listener hoàn tất, không dựa timing. Queue là JDK demo, không nhận là Kafka integration.
- `patterns-behavioral-2.ts`: Chain kiểm tra đơn hàng theo thứ tự, Iterator duyệt/xoá có điều kiện, Mediator fulfillment, Memento snapshot, Visitor kiện hàng, Interpreter luật khuyến mãi. Hoàn chỉnh snippet, loại placeholder; context auth/count do server cung cấp; lỗi mediator truyền caller, không hứa rollback side effect; snapshot không alias list; escape JSON đúng; không chạy SpEL từ input không tin cậy.
- `lld-1.ts`: luồng requirements, entities, key classes, ca khó, trade-offs cho parking/rate limiter. Phí tối thiểu một giờ có biên 0/1/60/61 phút; tính phí trước khi nhả chỗ. Fixed/sliding/token bucket khoá toàn transition; đồng hồ đơn điệu, shared authority và TTL. TTL cleanup cùng khoá user, không reset bucket sớm tạo thêm token. Pattern ghi đúng mức đang dùng, không bịa interface chưa tồn tại.
- `lld-2.ts`: flow năm bước cho Movie Ticket, Elevator, Connect Four. Hold dùng UUID đầy đủ, kết quả chụp ngay trong compute; cùng user/cùng thời điểm không nhận lại hold cũ. Confirm đúng mã và hạn, retry idempotent. Đổi SCAN thành LOOK đúng thuật toán; SCAN qua tầng 20 thêm 22 tầng. `winsAny`/`wins` hoàn chỉnh, chặn winLength, kiểm tra thắng trước hoà. Factory Method drill có creator override. Movie Ticket/Connect Four giải thích enum/atomic transition, chưa ép GoF State.

## Đối chiếu mọi Wrong và Misleading

Nguồn: `../../261205-1804-full-lesson-review/reports/design-patterns-review.md`.

| Finding | Xử lý và bằng chứng |
|---|---|
| Wrong #1: gọi LOOK là SCAN | Đã sửa xuyên câu hỏi, code, thẻ, đáp án mẫu lld-2. LOOK `[5, 7, 9, 3, 1]` đi 13, FIFO 25; SCAN qua 20 đi 35, thêm 22. |
| Misleading #1: Factory Method bắt buộc abstract; lẫn static factory/registry | Đã sửa creational: default creator, subclass SMS/Zalo override; factory tĩnh và registry là cách tạo khác, không tự là GoF Factory Method. |
| Misleading #2: ceil chưa có sàn một giờ | Đã sửa lld-1: minimum một giờ, long arithmetic; 0/1/60 phút 20000, 61 phút 40000. |
| Misleading #3: Integer 128 và tổng object Flyweight | Đã sửa structural: ngoài -128..127 không dựa identity; default 128=false, cache256 128=true; vẫn 17 vị trí và 8 Glyph dùng chung. |
| Misleading #4: interface bảo đảm họ theme, POST luôn cần Content-Type | Đã sửa creational: concrete payment factory giữ invariant; header chỉ bắt buộc theo export API mẫu, không phải mọi HTTP POST. |
| Misleading #5: InvocationTargetException và CGLIB | Đã sửa structural: throw getCause giữ IllegalStateException; nêu final class/method và private/static limits. Java proxy đã chạy; không tuyên bố chạy Spring/CGLIB. |
| Misleading #6: AtomicLong, clock, Redis-only, TTL | Đã sửa lld-1: synchronized toàn transition hoặc CAS toàn state theo giải thích; nanoTime adapter; shared authority không bắt buộc Redis; TTL đủ refill và cleanup cùng khoá user. Concurrent fixture chỉ nhận 5. |
| Misleading #7: Connect Four chi phí phụ thuộc bàn | Đã sửa lld-2: mỗi phía chặn k, tổng n dừng khi đủ winLength. Exact method đã chạy, kiểm tra dọc/ngang/hai chéo, negative và biên. |
| Misleading #8: Strategy SAM, RETURNED, Iterator.remove | Đã sửa cả ba lesson liên quan: lambda cần SAM; thêm transition vào RETURNED; câu hỏi Iterator giới hạn ArrayList. List.of/CopyOnWriteArrayList ném UnsupportedOperationException, fail-fast không là bảo đảm. |

Không bỏ qua finding Wrong/Misleading nào. Interview gap Observer async đã có part/quiz riêng. Unclear mở bằng định nghĩa đã đổi thành tình huống backend trước ví von và pattern. Review bổ sung về exact snippets, duplicate hold cùng user, TTL race, baseline code, escaping Visitor, TTS và storyboard đã được xử lý trong các evidence dưới đây.

## Contract và phạm vi được giữ

Parent đối chiếu HEAD với working tree: mọi ID/scene cũ giữ thứ tự, không mất quiz cũ. `patterns-behavioral-1` thêm `observer-async` và một quiz, được brief cho phép. widgetTitle là nhãn hiển thị, không phải widget ID; nhãn đổi theo ví dụ mới. Không thay timeline, public videos/posters hoặc project video cũ. Có đúng năm folder draft mới, mỗi folder chỉ `script.json` và `storyboard.md`. Không tạo `proxy-transaction`. Không thêm dependency/config ESLint vào repository. Chưa commit ở thời điểm ghi báo cáo; parent xử lý bước commit riêng.

## Video draft và quyết định override

| Lesson | Candidate và mapping |
|---|---|
| creational | `interactive-lessons/stick-video/builder-export/`, section/scene `builder`; export thiếu header trước khi Builder xuất hiện. |
| structural | Tái sử dụng `transaction-proxy`, nguồn lesson `tx-pitfalls`, scene `self`; đích `patterns-structural`, section/scene `proxy`. Xem [storyboard tái sử dụng](structural-video-storyboard.md). |
| behavioral-1 | `interactive-lessons/stick-video/strategy-payment/`, section/scene `strategy`; folder giữ tên, nội dung thực tế là Strategy giao hàng. |
| behavioral-2 | `interactive-lessons/stick-video/chain-order-validation/`, section/scene `chain`; lỗi xuất hiện trước Chain, kết `runChain`. |
| lld-1 | `interactive-lessons/stick-video/token-bucket/`, section/scene `token-bucket`; burst/refill, kết `TokenBucket.allow()`. |
| lld-2 | `interactive-lessons/stick-video/booking-seat-hold/`, section/scene `movie-ticket`; giữ chỗ hết hạn, xác nhận mã cũ bị từ chối, kết `compute`. |

Năm draft mới có say/cap/gap và storyboard hành động/trigger theo từng dòng. Say phiên âm English và đọc số thành chữ; cap giữ spelling/code chuẩn. Structural dùng lại clip theo override của controller, không phải bỏ sót candidate thứ sáu. Mapping mới chỉ là đề xuất, chưa áp dụng timeline. Không tạo audio, web subproject hoặc render. Chưa tổng hợp/nghe TTS nên 40-55 giây là mục tiêu chưa đo, không là kết quả xác minh.

### Kiểm tra JSON cuối của parent

| Draft | Dòng | Đơn vị lời nói tách theo whitespace | Tổng gap |
|---|---:|---:|---:|
| builder-export | 11 | 119 | 7.7 giây |
| strategy-payment | 10 | 140 | 6.0 giây |
| chain-order-validation | 11 | 165 | 6.6 giây |
| token-bucket | 10 | 165 | 6.3 giây |
| booking-seat-hold | 12 | 199 | 7.7 giây |

Tất cả đúng keys say/cap/gap, gap 0.5-0.9, say không có chữ số. Đây là kiểm tra JSON, không đo TTS. Booking 199 đơn vị cần khoảng 4.2-6.2 đơn vị/giây để đạt 40-55 giây gồm gap; cần nghe thử trước khi chốt nhịp.

## Java: lệnh và output thực tế

JDK chung: `/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home`.
Scratch chung: `/private/tmp/claude-501/s/527320191793/scratchpad/omp-patterns-java/`.

Các lệnh dưới chạy trong thư mục bài tương ứng. Output trích nguyên văn từ evidence cuối, không từ harness cũ đã bị thay. Với creational/behavioral-1, evidence ghi thao tác compile từng file và chạy từng class; dạng vòng lặp bên dưới là lệnh tái lập tương đương, không khẳng định shell invocation gốc có cùng cú pháp.

### Creational

Thư mục `creational`; mười block hiển thị nguyên văn trong `exact/Snippet0.java` tới `Snippet9.java`, thêm imports/context/main. Các class có package snip0 tới snip9. Lệnh tái lập:

```sh
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/javac -d exact exact/Snippet*.java
for i in 0 1 2 3 4 5 6 7 8 9; do /Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/java -ea -cp exact snip$i.Snippet$i; done
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/javac SingletonReflect.java MutableCopy.java
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/java -ea SingletonReflect
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/java -ea MutableCopy
```

```text
LazyBad distinct=2 attempts=13
LazyBad reflection extra=true
Holder distinct=1
java.lang.IllegalArgumentException: Cannot reflectively create enum objects
Scattered new: both branches exercised
email: hi
sms: hi
zalo: hi
stripe charge + vnpay refund
stripe charge + stripe refund + stripe verify
vnpay charge + vnpay refund + vnpay verify
Constructor context: POST, null header, timeout=5
POST https://api.x.com/exports {Content-Type=application/json} timeout=5s
java.lang.IllegalStateException: POST needs Content-Type
shallow=[a, b]
copied list=[a, c] original=[a, b]
```

```text
enum ctor threw java.lang.IllegalArgumentException: Cannot reflectively create enum objects
HolderSer reflection: extra != get()? true
HolderSer deserialize: back == get()? false
Config deserialize: back == INSTANCE? true
```

```text
list copy=[A!] deep=[a]
```

Assertions kiểm tra builder boundary, Map snapshot, copy isolation và selected implementations. Race LazyBad không xác định; distinct=2 thuộc lượt thực tế trên, không bảo đảm mọi run. Không gọi payment/network thật.

### Structural

Thư mục `structural`.

```sh
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/javac Structural.java
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/java -ea Structural
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/java -ea -XX:AutoBoxCacheMax=256 Structural
```

```text
adapter: legacy x1: report
decorator sugar(milk(espresso)): Espresso + Milk + Sugar = 4.5
decorator caramel(milk(espresso)): Espresso + Milk + Caramel = 5.5
bufferedreader lines: 3
proxy: real calls after load(1),load(1),load(2) = 2
direct: real calls = 3
self-invocation: loadTwice(5) added real calls = 2
dynproxy admin load(7) = row-7
dynproxy binh: java.lang.SecurityException: binh cannot call load
isProxyClass = true
secureproxy admin load(8) = row-8
secureproxy binh: java.lang.SecurityException: binh denied
unwrapped cause chain: java.lang.IllegalStateException <- none
naive: java.lang.reflect.UndeclaredThrowableException cause=java.lang.reflect.InvocationTargetException
facade: [lights dimmed, projector on, surround sound on]
composite root.size() = 35
bridge: vector circle r=5
bridge: pixels circle r=5
bridge: vector square s=4
bridge: pixels square 4
bridge triangle svg: <line 0,0 4,0/> <line 4,0 2,3/> <line 2,3 0,0/>
bridge triangle raster: pixels 0,0-4,0 pixels 4,0-2,3 pixels 2,3-0,0
flyweight: positions=17 glyphs=8
flyweight h@0==h@12 same object: true
naive glyphs = 17
Integer 127==127: true
Integer 128==128: false
Integer 300==300: false
```

Lượt cache mở rộng giống output trên trừ `Integer 128==128: true`. Cả hai exit 0; không chạy Spring/CGLIB runtime.

### Behavioral 1

Thư mục `behavioral-1`.

```sh
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/javac *.java
for c in Behavioral1 AsyncObserver Snippet{0..15}; do /Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/java -ea -cp . "$c"; done
```

```text
STANDARD = 15000
EXPRESS = 50000
PICKUP = 0
SAME_DAY = 90000
email: order-1 paid
publish threw: sms gateway down
sms: order-2 paid
audit: order-2 paid
audit: order-3 paid
email: isolated paid
listener lỗi: sms gateway down
audit: isolated paid
text = Hello, world
after 2 undo = Hello
[open, read csv, validate, save]
[open, read json, save]
final = SHIPPED
PENDING.ship -> cannot ship in PENDING
SHIPPED.pay -> cannot pay in SHIPPED
```

```text
publish returned while listeners blocked = true
listener lỗi: sms gateway down
email xong: order-1 paid
audit xong: order-1 paid
```

```text
Snippet 0 PASS
```

```text
Snippet 1 PASS
```

```text
Snippet 2 PASS
```

```text
Snippet 3 PASS
```

```text
Snippet 4 PASS
```

```text
Snippet 5 PASS
```

```text
Snippet 6 PASS
```

```text
queue = order-1 paid
Snippet 7 PASS
```

```text
Snippet 8 PASS
```

```text
Snippet 9 PASS
```

```text
Snippet 10 PASS
```

```text
Snippet 11 PASS
```

```text
Snippet 12 PASS
```

```text
Snippet 13 PASS
```

```text
Snippet 14 PASS
```

```text
Snippet 15 PASS
```

16 snippet nguyên văn đều PASS. Async dùng latch, không dùng số ms cũ làm kết quả cuối. Không chạy Kafka/Spring runtime.

### Behavioral 2

Thư mục `behavioral-2`.

```sh
python3 /private/tmp/claude-501/s/527320191793/scratchpad/omp-patterns-java/behavioral-2/run-exact.py
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/javac IteratorSafety.java
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/java -ea IteratorSafety
```

```text
chain short-circuit verified
200 accepted
401 no customer
400 empty order
429 too many requests
sum 1..4 = 10
Range next() past end -> NoSuchElementException
inventory:o1
shipping:o1
email:o1
mediator failure propagates; email skipped
items=[sku-1], note=
snapshot immutable
area=9.14
{"w":2.0,"h":3.0}
classic area=9.14
classic single=3.141592653589793
sealed area=9.14
fixed rule boundaries verified
rule(coupon,150)=true
rule(null,150)=false
rule(null,250)=true
rule(coupon,50)=false
rule(coupon,100)=true
rule(null,200)=true
rule( ,199)=false
```

```text
iterator.remove -> [1, 3, 4]
ListN iterator.remove -> UnsupportedOperationException
CopyOnWriteArrayList iterator.remove -> UnsupportedOperationException
list.remove in for-each -> ConcurrentModificationException
remove near end -> no error, [1, 3]
```

run-exact.py chạy javac --release 21 và java -ea cho 15 snippet, tất cả PASS. IteratorSafety chứng minh cả optional remove lẫn trường hợp fail-fast không báo lỗi.

### LLD 1

Thư mục `lld-1`.

```sh
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/javac Lld1.java BadParking.java
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/java -ea Lld1
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/java -ea BadParking
```

```text
motorcycle -> S1
car1 -> M1
car2 -> M2
car3 -> L1
car after full -> lot full for CAR
car1 fee 150min -> 60000
car2 fee 90min -> 40000
unknown ticket -> unknown ticket T999
car3 fee 0min -> 20000
car again -> M1
ev -> M1
ev fee 90min -> 40000
fee 0min -> 20000
fee 1min -> 20000
fee 60min -> 20000
fee 61min -> 40000
findFirst [L1, M1] -> L1
min [L1, M1] -> M1
invalid fee preserves spot -> 20000
fixed window: accepted at 59s=5, at 60s=5
sliding log: accepted at 59s=5, at 60s=0
token bucket: accepted at 0s=5/6, at 2s=2/3, total=7
sliding comparison: at 0s=5, at 2s=0
token bucket concurrent: accepted=5 (capacity 5, frozen clock)
users after 2 requests: 2
users after an returns + cleanup: 1
TTL shorter than full refill
TTL boundary: retained at 4999ms, removed at 5000ms
concurrent allow + cleanup: accepted=5, users=1
paused lookup across expiry + cleanup: accepted=5
nanoTime adapter: initial request accepted
```

```text
car -> M1
typo 'Car' -> L1 (got a LARGE spot, silently wrong)
fee for EV 90min -> 0
```

8 block hiển thị khớp đoạn liên tiếp trong Lld1/BadParking sau chuẩn hoá whitespace. TTL tests dùng fake clock và latch; finite probes không chứng minh mọi lịch chạy. Không chạy distributed limiter.

### LLD 2

Thư mục `lld-2`.

```sh
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/javac Lld2.java
/Users/hnam/Library/Java/JavaVirtualMachines/ms-21.0.12.1/Contents/Home/bin/java -ea Lld2
```

```text
[A] check-then-act winners = 2 (booked={A1=user2})
[B] t=0 A hold -> 6035e9b9-821d-473d-8d4d-032d88b8f52a
[B] t=100 B hold -> null
[B] t=301 B hold -> 9ba37d3d-9a51-4c33-b66c-5f989bf7d065
[B] t=302 A confirm -> REJECTED
[B] t=303 B confirm -> SOLD
[B] t=304 B confirm again -> ALREADY_SOLD
[B4] same-user same-time duplicate=null; full UUID; sold seat rejected
[B2] 16-thread hold winners = 1
[B3] 16-thread confirm tally = {SOLD=1, ALREADY_SOLD=15}
[C] FIFO order=[7, 3, 9, 1, 5] travel=25
[C] LOOK order=[5, 7, 9, 3, 1] travel=13
[D] vertical win after 7 moves, wins=true
[D] horizontal win = true
[D] diagonal / win = true
[D] diagonal \ win = true
[D] edge: column out of range: 9
[D] edge: column 0 is full
[D] winLength=5 vertical = true
[F] winsAny/wins agree; boundary and winLength=5 negatives pass; final full-board win is not draw; LOOK empty/current floor pass; SCAN travel=35 extra=22
[E] putIfAbsent first=null second=An
```

Exit 0. So khớp exact displayed methods book/hold/confirm/fifo/look/winsAny/wins với harness sau bỏ whitespace/comments. H1/H2 trong lesson là nhãn cho UUID đầy đủ. Same-user concurrent fixture chỉ một winner.

## Xác minh project cuối của parent

Cwd: `interactive-lessons/web`. Chạy sau khi các edits hoàn tất, mỗi lệnh một lần.

```sh
npx tsc --noEmit -p .
/Users/hnam/orca/spa-crm-landing/node_modules/.bin/eslint --no-config-lookup -c /tmp/eslint-probe/eslint.config.strict.mjs src/data/lessons/patterns-creational.ts src/data/lessons/patterns-structural.ts src/data/lessons/patterns-behavioral-1.ts src/data/lessons/patterns-behavioral-2.ts src/data/lessons/lld-1.ts src/data/lessons/lld-2.ts
npx vite build
```

- TypeScript exit 0, không output.
- ESLint thật với strict external config exit 0, không output. Literal `npx eslint` theo brief không khả dụng trong repository, nên dùng binary/config ngoài như lệnh trên. Không thêm dependency hoặc config vào repo. Không mô tả đây là đã chạy nguyên lệnh ESLint trong brief.
- Vite 8.3.8 exit 0, `529 modules transformed`, `built in 1.73s`. Có warnings PGlite import `node:module` bị externalize cho browser, direct eval trong dependency PGlite và chunks lớn hơn 500 kB. Không sửa dependency/bundle ngoài scope, không gọi build hoàn toàn không warning.

## Smoke trên ứng dụng thật

Preview: `npm run dev -- --host 127.0.0.1 --port 5176`. Parent mở đủ sáu route `?bai=<slug>`, thấy headings/sections/code; chuyển mọi compare sang variant thứ hai: creational 5, structural 8, behavioral-1 7, behavioral-2 7, lld-1 3, lld-2 3. Chọn và submit quiz ở mỗi lesson, feedback xuất hiện cả sáu. LOOK hiển thị method hoàn chỉnh và kết quả 13 tầng.

Tab sạch sau edits: sáu route không runtime errors; viewport mobile 390x844 và desktop 1365x768 không document horizontal overflow. Screenshots đã chụp ngoài repo nhưng chưa kiểm tra trực quan nội dung ảnh do model không có image input. Đây là proof DOM/interaction/layout, không phải visual screenshot review. HMR errors cũ lúc lưu file chưa hoàn chỉnh không xuất hiện trong smoke cuối. Không phát video, không thay media. Tabs đã đóng.

## Giới hạn và câu hỏi mở

- Cần đo/nghe TTS trước quyết định thời lượng 40-55 giây; không có audio/render mới để xác nhận.
- Clip transaction-proxy chưa playback và chưa visual review; mapping là đề xuất có chủ đích, không là cutover timeline.
- Chưa review trực quan screenshot; không suy từ no-overflow thành mọi typography/spacing đều đúng.
- ESLint dùng toolchain ngoài repo, không tái lập bằng literal npx eslint hiện tại nếu thiếu prerequisites đó.
- Build warnings PGlite/direct eval/chunk size còn nguyên; packet không chứng minh chúng mới hay cũ.
- Java chỉ xác minh thuật toán và fixtures được nêu, không là integration test Spring, Kafka, Redis, DB, payment hoặc concurrency proof cho mọi lịch chạy.
- Không còn Wrong/Misleading bị bỏ qua. Không render, push, merge hoặc deploy. Commit chưa thực hiện ở thời điểm chốt báo cáo.

## Nguồn bằng chứng phiên làm việc

`local://creational-evidence.md`, `local://structural-evidence.md`, `local://behavioral-1-evidence.md`, `local://behavioral-2-evidence.md`, `local://lld-1-evidence.md`, `local://lld-2-evidence.md`, `local://final-verification.md`, `local://contract-verification.md`, `local://browser-smoke.md`. Các local URL là artifact phiên làm việc; report này giữ commands và output cần thiết trong repo.

Status: DONE_WITH_CONCERNS
Sáu lesson và năm draft mới hoàn tất, structural tái dùng clip; Java, TypeScript, ESLint ngoài repo, build và browser smoke có bằng chứng, còn giới hạn TTS, playback và visual review đã nêu.
