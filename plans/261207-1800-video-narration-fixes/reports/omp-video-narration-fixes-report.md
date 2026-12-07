# Báo cáo sửa video narration

## Phạm vi

Sửa đủ 17 dòng drift trong 14 `scenes.py`, đối chiếu lesson hiện tại. Giữ scene ID và beat count. Không render, publish hay sửa lesson, timeline web, poster, public/videos, video-kit hoặc stick-video.

## Đối chiếu từng dòng

Text dưới đây là nguyên văn spoken cũ/mới của các beat đã đổi. Caption và chữ minh hoạ đổi cùng claim; recap webhook cũng được sửa.

### 1. `lld-1-video` / `rate-limiter`


Beat 6:
- Cũ: Còn nhiều thread thì sao? Lệnh count tăng một không nguyên tử: nó đọc, cộng một, rồi ghi lại. Hai thread cùng đọc bốn, cùng ghi năm, và cả hai yêu cầu đều lọt qua. Cách sửa là Synchronized, Atomic Long, hoặc để Redis đếm. Và hãy truyền đồng hồ vào, để test không phải chờ thật.
- Mới: Còn nhiều thread thì sao? Lệnh count tăng một không nguyên tử: nó đọc, cộng một, rồi ghi lại. Hai thread cùng đọc bốn, cùng ghi năm, và cả hai yêu cầu đều lọt qua. Synchronized phải khóa cả reset, kiểm tra và tăng. CAS phải thay toàn state. Atomic Long riêng count chưa đủ. Và hãy truyền đồng hồ vào, để test không phải chờ thật.
- Caption mới: Khóa cả reset, kiểm tra và tăng; CAS toàn state, không chỉ count.

- Check: đạt 0 lỗi sau build lần hai để fit_to_audio dùng thời lượng thật. Lần đầu có 4 lỗi overlap; lần hai không còn.
- qc-voice: mean 0,95; beat sửa đạt 0,97, không bị flag. Hai beat không sửa dưới 0,85; chưa kết luận ASR hay TTS. Browser tại 205s: cả ba tag đúng nội dung, hiện và không tràn ngang.


### 2. `lld-2-video` / `elevator`


Beat 4:
- Cũ: Scan thì đi hết một chiều rồi mới quay đầu. Dùng một tập sắp xếp sẵn, Tree Set, thì tầng gần nhất cùng chiều chỉ là một lệnh. Hết một chiều thì đổi hướng. Chạy thật: lên năm, bảy, chín, rồi xuống ba, một, đi mười ba tầng, thay vì hai mươi lăm.
- Mới: Look thì đi tới yêu cầu cuối cùng một chiều rồi mới quay đầu. Dùng một tập sắp xếp sẵn, Tree Set, thì tầng gần nhất cùng chiều chỉ là một lệnh. Hết một chiều thì đổi hướng. Chạy thật: lên năm, bảy, chín, rồi xuống ba, một, đi mười ba tầng, thay vì hai mươi lăm.
- Caption mới: LOOK với TreeSet: 5, 7, 9, 3, 1. Đi 13 tầng thay vì 25.

Beat 5:
- Cũ: Nói chính xác, code này quay đầu ngay ở yêu cầu cuối cùng, tầng chín, nên tên đúng là Look, một biến thể của Scan. Scan gốc đi tới tận đầu mút. Nói được điểm này trong phỏng vấn là cộng điểm.
- Mới: Code này quay đầu ở yêu cầu cuối cùng, tầng chín, nên tên đúng là Look. Scan gốc đi tới biên tầng hai mươi rồi quay xuống. Đoạn từ chín lên hai mươi rồi về chín thêm hai mươi hai tầng.
- Caption mới: LOOK quay ở tầng 9; SCAN tới biên 20, thêm 22 tầng.

- Check: build đạt; check thất bại hai lần, cùng 5 lỗi text_occluded ở hook tại 18,231s. Dừng theo brief, không sửa hook ngoài phạm vi drift.
- qc-voice: mean 0,96; elevator beat 4: 0,947; beat 5: 0,976, không beat sửa nào bị flag. Hook không sửa bị flag 0,78; chưa kết luận ASR hay TTS.


### 3. `lld-2-video` / `outro`


Beat 2:
- Cũ: Thang máy: State cho trạng thái, Strategy cho lập lịch. Scan đi mười ba tầng so với hai mươi lăm của Fi fô, và không bỏ đói tầng xa. Connect Four: chỉ xét bốn hướng quanh quân vừa thả, và nhớ các trường hợp biên.
- Mới: Thang máy: State cho trạng thái, Strategy cho lập lịch. Look đi mười ba tầng so với hai mươi lăm của Fi fô, và không bỏ đói tầng xa. Connect Four: chỉ xét bốn hướng quanh quân vừa thả, và nhớ các trường hợp biên.
- Caption mới: Thang máy: LOOK 13 tầng, FIFO 25. Connect Four: xét 4 hướng.

- Check: build đạt; check thất bại hai lần, cùng 5 lỗi text_occluded ở hook tại 18,231s. Dừng theo brief, không sửa hook ngoài phạm vi drift.
- qc-voice: mean 0,96; outro beat 2: 0,899, không beat sửa nào bị flag. Hook không sửa bị flag 0,78; chưa kết luận ASR hay TTS.


### 4. `patterns-creational-video` / `factory-method`


Beat 3:
- Cũ: Theo định nghĩa gốc của GoF, method tạo object là abstract ở class cha Notifier. Class con Email Notifier và Sms Notifier override nó để tạo đúng loại.
- Mới: Theo GoF, method tạo object ở class cha Notifier có thể có implementation mặc định, không bắt buộc abstract. Class con Email Notifier và Sms Notifier override nó khi cần tạo loại khác.
- Caption mới: Creator có thể có implementation mặc định; class con override khi cần.

- Check: build đạt, check đạt 0 lỗi; qc-voice mặc định lỗi KeyError do remote_tts nhận sai định dạng. Đã chạy lại bằng interpreter ASR cục bộ thành công.
- qc-voice: mean 0,95; beat sửa đạt 0.941, không bị flag. Ba beat không sửa dưới 0,85; chưa kết luận ASR hay TTS.


### 5. `patterns-structural-video` / `proxy-dynamic`


Beat 3:
- Cũ: Handler là một lambda. Mỗi lần client gọi bất kỳ method nào, lambda chạy. Nếu user không phải admin thì ném lỗi, còn không thì invoke đúng method đó trên object thật.
- Mới: Handler là một lambda. Nếu user không phải admin thì ném lỗi, còn không thì invoke trên object thật. Bắt Invocation Target Exception rồi ném cause để giữ lỗi nghiệp vụ. Checked vẫn phải khai báo trên interface.
- Caption mới: Handler kiểm quyền; mở InvocationTargetException, giữ hợp đồng lỗi.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


### 6. `patterns-structural-video` / `flyweight`


Beat 5:
- Cũ: Trong JDK, Integer value Of một trăm hai mươi bảy hai lần cho true, còn một trăm hai mươi tám cho false, vì cache chỉ từ âm một trăm hai mươi tám đến một trăm hai mươi bảy. String pool cũng là một flyweight.
- Mới: Trong JDK, Integer value Of một trăm hai mươi bảy hai lần cho true, còn một trăm hai mươi tám cho false với cache mặc định. Cận trên cache có thể tăng, nên ngoài khoảng bảo đảm đừng dựa vào hai dấu bằng. String pool cũng là một flyweight.
- Caption mới: Integer: 128 == 128 false với cache mặc định; ngoài -128..127 đừng dựa vào ==.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


### 7. `equals-video` / `cache`


Beat 5:
- Cũ: Từ một trăm hai mươi tám trở đi, mỗi lần gọi tạo một object mới. Nên m hai dấu bằng n là false, dù equals vẫn true.
- Mới: Với cache mặc định, từ một trăm hai mươi tám trở đi không dùng chung object. Cận trên Integer có thể tăng bằng Auto Box Cache Max. Nên ngoài khoảng bảo đảm, đừng dựa vào hai dấu bằng; dùng equals.
- Caption mới: Cache mặc định: 128 không dùng chung. AutoBoxCacheMax có thể tăng cận trên; dùng equals.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


### 8. `exception-video` / `lambda`


Beat 1:
- Cũ: Lý do thứ nhất: checked không đi qua được lambda. Ví dụ ta muốn đọc nhiều file bằng stream.
- Mới: Lý do thứ nhất: Function apply không khai báo throws, nên lambda trong map phải bắt hoặc bọc IO Exception. Callable thì có thể ném checked.
- Caption mới: Function.apply không throws; Callable có thể ném checked.

Beat 7:
- Cũ: Nhớ: lambda không ném được checked. Phải bọc lại, và luôn giữ lỗi gốc.
- Mới: Nhớ: Function apply không khai báo throws. Phải bọc lại trong map, và luôn giữ lỗi gốc. Callable thì có thể ném checked.
- Caption mới: Trong map: bắt hoặc bọc IOException, giữ lỗi gốc; Callable có thể ném checked.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


### 9. `hashmap-video` / `treeify`


Beat 6:
- Cũ: Trên tám node mới thành cây, còn sáu node thì quay về list. Khoảng đệm này tránh chuyển qua lại liên tục.
- Mới: Trên tám node mới thành cây khi bảng đủ lớn. Khi resize tách bin, mỗi nhóm còn tối đa sáu node thì về list. Xoá khỏi cây thì xét hình dạng, không đếm đúng sáu node.
- Caption mới: Resize tách bin: nhóm ≤ 6 về list. Xoá khỏi cây xét hình dạng, không đếm đúng 6.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


### 10. `index-video` / `explain`


Beat 4:
- Cũ: Các loại scan hay gặp: sequential scan đọc cả bảng, index scan, bitmap scan, và tốt nhất là index only scan, không cần đụng tới bảng.
- Mới: Các loại scan hay gặp: sequential scan đọc cả bảng, index scan, bitmap scan, và index only scan. Index only scan vẫn có thể đọc bảng để kiểm tra visibility; hãy xem Heap Fetches.
- Caption mới: Index Only Scan vẫn có thể đọc heap để kiểm visibility; xem Heap Fetches.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


### 11. `index-video` / `covering`


Beat 1:
- Cũ: Phần năm: covering index. Nếu index chứa đủ mọi cột query cần, database không phải sang bảng nữa: index only scan, không có dòng nào phải đọc thêm.
- Mới: Phần năm: covering index. Index chứa đủ mọi cột query cần mới đủ điều kiện index only scan. Chỉ tránh đọc bảng với page đã được đánh dấu all visible.
- Caption mới: Đủ cột mới đủ điều kiện Index Only Scan; page all-visible mới tránh heap.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


### 12. `api-reliability-video` / `webhook-retry`


Beat 6:
- Cũ: Production lưu event id vào một bảng có unique key, ghi cùng transaction với thay đổi thanh toán. Sau nhiều lần thất bại thì đưa sự kiện vào dead letter để xem tay. Và trả hai trăm ngay rồi xử lý ở nền, vì xử lý nặng trong request làm bên gửi tưởng bạn lỗi rồi gửi lại.
- Mới: Production lưu event id cùng transaction với thay đổi thanh toán để chống trùng. Lưu payload và event id vào inbox bền, commit thành công rồi mới trả hai trăm. Worker đọc inbox để xử lý. Sau nhiều lần thất bại thì đưa sự kiện vào dead letter để xem tay.
- Caption mới: Commit inbox chứa payload và event id trước 2xx; worker xử lý, chống trùng.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


### 13. `docker-k8s-video` / `graceful-shutdown`


Beat 7:
- Cũ: Cách sửa: preStop hook ngủ mười giây. Trong lúc ngủ, app vẫn phục vụ, mạng kịp rút Pod ra. Ngủ xong mới SIGTERM. Termination grace period phải lớn hơn tổng: mười cộng ba mươi là bốn mươi, nhỏ hơn bốn mươi lăm.
- Mới: Cách giảm lỗi: preStop hook ngủ mười giây chỉ là ví dụ, không bảo đảm mạng đã rút Pod. Ngủ xong mới SIGTERM. Phải đo độ trễ rút backend trong môi trường thật và cộng dư. Termination grace period phải chứa toàn shutdown. Ví dụ mười cộng ba mươi nhỏ hơn bốn mươi lăm chưa bảo đảm hết lỗi.
- Caption mới: Sleep 10s chỉ là ví dụ; đo rút backend và toàn shutdown, cộng dư.

Beat 9:
- Cũ: Nhớ: graceful lo request đã vào, preStop lo request còn đang trên đường tới.
- Mới: Nhớ: graceful lo request đã vào, preStop lo thêm thời gian cho request tới muộn, không bảo đảm mạng đã cập nhật.
- Caption mới: Graceful lo request đã vào; preStop mua thời gian, không bảo đảm.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


### 14. `testing-video` / `hook`


Beat 1:
- Cũ: Một câu native query dùng on conflict do nothing. Chạy trong data jpa test mặc định thì báo lỗi cú pháp.
- Mới: Một câu native query dùng on conflict do nothing. Trong data jpa test dùng h hai, câu này báo lỗi cú pháp.
- Caption mới: Native query ON CONFLICT DO NOTHING lỗi khi @DataJpaTest dùng H2.

Beat 2:
- Cũ: Vì mặc định nó thay database của bạn bằng h hai. Chạy trên postgres thật qua testcontainers thì đúng ý: lần một trả một, lần hai trả không.
- Mới: Với Boot ba chấm năm, mặc định là Non Test. Có h hai và database không được nhận diện là database test thì bị thay. Service Connection giữ Postgres qua Testcontainers: lần một trả một, lần hai trả không.
- Caption mới: Boot 3.5: NON_TEST, có H2 và DB không được nhận diện test thì thay; @ServiceConnection giữ PostgreSQL.

Recap cùng claim trong scene `datajpa`, beat 1:
- Cũ: Phần bốn: Data J P A Test và bẫy H hai. Nó chỉ load J P A, thay data source bằng H hai, và mỗi test chạy trong transaction rồi rollback.
- Mới: Phần bốn: Data J P A Test và bẫy H hai. Nó chỉ load J P A. Ví dụ này có H hai và data source không được nhận diện là database test, nên bị thay. Mỗi test chạy trong transaction rồi rollback.
- Caption mới: @DataJpaTest: ví dụ có H2, DataSource không được nhận diện test nên bị thay; test transaction rồi rollback.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


### 15. `patterns-behavioral-2-video` / `iterator`


Beat 5:
- Cũ: Muốn xoá lúc duyệt thì dùng iterator remove. Chạy thật: xoá số hai khỏi một, hai, ba, bốn, còn một, ba, bốn.
- Mới: Với ArrayList, gọi next rồi iterator remove. Chạy thật: xoá số hai khỏi một, hai, ba, bốn, còn một, ba, bốn.
- Caption mới: ArrayList: next() rồi iterator.remove(), còn [1, 3, 4].

Beat 6:
- Cũ: Nơi dùng chỉ biết Iterable, còn xoá khi duyệt thì luôn dùng iterator remove.
- Mới: Nơi dùng chỉ biết Iterable, còn xoá khi duyệt phải xem iterator có hỗ trợ remove không. List of và Copy On Write ArrayList không hỗ trợ.
- Caption mới: remove() là optional; List.of và CopyOnWriteArrayList không hỗ trợ.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


### 16. `sql-transform-video` / `coalesce-nullif`


Beat 3:
- Cũ: Có khách không có số nên ra email, có khách không có cả hai nên ra chữ không có. Mọi giá trị phải cùng kiểu.
- Mới: Có khách không có số nên ra email, có khách thiếu cả hai nên ra chữ không có. Postgres phải suy được kiểu chung. Integer và numeric vẫn hợp lệ, như NULL kiểu integer với hai phẩy năm kiểu numeric.
- Caption mới: PostgreSQL phải suy được kiểu chung: COALESCE(NULL::integer, 2.5::numeric) = 2.5.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


### 17. `sql-optimize-video` / `index-cost`


Beat 3:
- Cũ: Cái giá thứ hai là tốc độ ghi. Mỗi Insert phải thêm giá trị vào mọi Index. Update cột có Index phải sửa Index, Delete phải gỡ khỏi Index.
- Mới: Cái giá thứ hai là tốc độ ghi. Mỗi Insert thêm vào mọi Index. Update có thể HOT nếu không đổi cột có Index và page còn chỗ, khi đó không sửa Index. Delete chỉ đánh dấu dòng chết, Vacuum mới dọn Index sau.
- Caption mới: INSERT ghi mọi index; UPDATE có thể HOT; DELETE đánh dấu chết, VACUUM dọn sau.

- Check: chưa chạy, dừng theo điều kiện hai lần thất bại của brief.
- qc-voice: chưa chạy, dừng theo brief.


## Bằng chứng hiện có

- Smoke nạp thật `scenes.py` qua `runpy` và shared motion helpers: 14/14 thành công.
- AST so với HEAD: scene ID và beat count giữ nguyên ở 14/14 project, 24 beat spoken/caption đổi.
- Phrase anchor `w(...)` của các beat đã đổi đều có trong spoken mới.
- Reviewer độc lập phát hiện claim H2 lặp trong datajpa; đã sửa cùng điều kiện H2 và DataSource không nhận diện test. Review lại: không còn finding trong phạm vi 17 dòng. Tester riêng không khởi chạy được do dịch vụ hết quota.

## Project đã đạt build + check và mức sẵn sàng render

`lld-1-video`: build + check đạt 0 lỗi, beat sửa qc-voice 0,97. Hai beat không sửa vẫn bị ASR flag; cần nghe trước render.

`patterns-creational-video`: build + check đạt 0 lỗi, beat sửa qc-voice 0.941; ba beat không sửa vẫn bị flag, cần nghe trước render.

`equals-video`: build đã hoàn tất, chưa check/qc-voice. Các project còn lại chưa có đủ bằng chứng, không tuyên bố sẵn sàng render.

## Lỗi dừng và giới hạn

`lld-2-video` check hai lần đều báo 5 `text_occluded` trong `#hk-t1` ở 18,231s. Report check: `.hyperframes/artifacts/checks/1a982aad-49c7-47e2-b328-147541291a28.json` và lần retry tương ứng trong thư mục checks. Chưa chứng minh lỗi có từ trước; hook không đổi trong diff. Không sửa ngoài 17 drift.

Dừng các batch build/check đang chạy sau lần check thứ hai thất bại. Một số TTS đã sinh cache trước lúc dừng, không coi cache là build đạt. Không có project nào được tuyên bố đã qua toàn bộ QA video; không render/publish.

## Check chạy lại sau commit

Từ repo root, đối chiếu parent commit để bảo đảm scene ID và beat count giữ nguyên:

```bash
python3 - <<'PY'
import ast, pathlib, subprocess
projects = 'lld-1 lld-2 patterns-creational patterns-structural equals exception hashmap index api-reliability docker-k8s testing patterns-behavioral-2 sql-transform sql-optimize'.split()
def shape(text):
    result = {}
    for n in ast.walk(ast.parse(text)):
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == 'dict':
            fields = {k.arg: k.value for k in n.keywords}
            if 'id' in fields and 'beats' in fields:
                result[ast.literal_eval(fields['id'])] = len(fields['beats'].elts)
    return result
for p in projects:
    path = f'interactive-lessons/{p}-video/scenes.py'
    current = pathlib.Path(path).read_text()
    assert shape(current) == shape(subprocess.check_output(['git', 'show', 'HEAD^:' + path], text=True)), p
print('PASS: syntax, scene IDs and beat counts for 14 projects')
PY
```

Status: BLOCKED
Summary: Script đã sửa đủ 17 drift và review nguồn không còn finding; giữ scene ID và beat count. Xác minh dừng vì lld-2-video check thất bại hai lần với 5 lỗi text_occluded trong hook; không render hay publish.
