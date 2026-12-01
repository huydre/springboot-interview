"""CompletableFuture explainer, neon style: one running example. A dashboard needs a profile (about 300 ms) and the
user's orders (about 500 ms). The same timeline diagram goes through three states: both calls start in parallel; the
orders branch overruns a 1 s deadline while its I/O keeps going; the page is assembled from the good profile plus a
fallback for the slow branch. Bars are drawn on a shared time axis (PX pixels per millisecond).

Measured on JDK 21 (8 CPUs), times vary by a few ms between runs (scratch programs CfCheck, PoolCheck, TimeoutCheck):
sequential profile + orders 809 ms, parallel thenCombine 511 ms -> "user-1 has 2 orders"; supplyAsync without executor
runs on ForkJoinPool.commonPool-worker-1, parallelism 7; 14 tasks x 1 s: commonPool 2007 ms, own pool of 20 threads
1007 ms; allOf 200/400/600 ms -> [s200, s400, s600] in 606 ms; anyOf -> fast in 206 ms; orders taking 3 s with a 1 s
deadline: orTimeout -> TimeoutException at 1007 ms, completeOnTimeout -> [] at 1006 ms, both return the same future, and
in both cases the orders call still finished at 3001 / 3007 ms on its pool thread (not interrupted); cancel(true) ->
true, join -> CancellationException, the task was not interrupted and finished at 807 ms; join -> CompletionException,
get -> ExecutionException (cause IllegalStateException); dashboard with completeOnTimeout(1 s) + exceptionally:
orders 3 s -> "user-1 []" in 1014 ms, orders failing -> "user-1 []" in 505 ms.
Theme: neon.
"""
from motion import *  # noqa: F401,F403  (shared helpers from video-kit/)
from illustrations import badge, config_panel, glass_tile, job, server_rack, worker

use_timing(__file__)

# ---------------------------------------------------------------- the dashboard timeline, shared by several scenes
X0, PX = 470, 0.8                     # x of t = 0 ms, pixels per millisecond
LP, LO = 335, 595                     # lane centre y: profile, orders
AXIS_Y = 760
DEADLINE = 1000                        # ms


def tx(ms):
    return round(X0 + ms * PX)


def bar(id_, start, end, y, tone, dashed=False):
    """A call on the time axis: revealed left to right by GROW() (a clip-path wipe, no transform)."""
    fill = (f"repeating-linear-gradient(90deg, var(--tone) 0 14px, transparent 14px 24px)" if dashed
            else "linear-gradient(90deg, color-mix(in srgb, var(--tone) 55%, transparent), var(--tone))")
    return el(id_, tx(start), y - 7, round((end - start) * PX), 14, "", f"{tone} r",
              f"border-radius:7px;background:{fill};clip-path:inset(0% 100% 0% 0%);"
              "box-shadow:0 0 10px color-mix(in srgb, var(--tone) 30%, transparent)")


def mood_under(*args):
    """motion.mood, painted under the diagram (negative z-index inside the scene) so its tint never covers text."""
    return mood(*args).replace('style="', 'style="z-index:-1;', 1)


def GROW(sel, d=0.0, dur=1.2):
    return TO(sel, {"opacity": 1, "clipPath": "inset(0% 0% 0% 0%)"}, d, dur, "power1.inOut")


def token(id_, ms, y, text, tone="cyan"):
    """The future of a call, sitting where the call completes."""
    return el(id_, tx(ms) + 12, y - 22, None, None, esc(text), f"chip {tone} r", "font-size:20px;padding:6px 14px")


def axis(p, upto=3000):
    ticks = [0, 300, 500, 1000, 2000, 3000]
    marks = "".join(
        el(f"{p}-tk{t}", tx(t) - 60, AXIS_Y + 14, 120, None, f"{t} ms", "lbl", "font-size:17px") for t in ticks if t <= upto)
    line = el(f"{p}-axl", X0, AXIS_Y, round(upto * PX), 1, "", "", "background:rgba(150,170,255,.28)")
    return el(f"{p}-axis", 0, 0, 1, 1, line + marks, "r", "overflow:visible")


def deadline(p, ms=DEADLINE, label="hạn 1 giây"):
    return el(f"{p}-dl", tx(ms) - 1, 250, 2, AXIS_Y - 250, f'<span style="position:absolute;top:-34px;left:-80px;width:160px;'
              f'text-align:center;font:600 17px var(--font);letter-spacing:.12em;text-transform:uppercase;color:#ffb547">{esc(label)}</span>',
              "amber r", "background:repeating-linear-gradient(180deg,#ffb547 0 8px,transparent 8px 16px)")


def board(p, deadline_on=False, combine=False, o_end=DEADLINE):
    """Dashboard -> two APIs -> their calls on a shared time axis (-> thenCombine -> response)."""
    out = [wires(arrow(f"{p}-w1", [(200, 440), (250, 440), (250, LP), (296, LP)], "cyan"),
                 arrow(f"{p}-w2", [(200, 480), (250, 480), (250, LO), (296, LO)], "cyan")),
           glass_tile(f"{p}-dash", 70, 395, 130, "monitor", "dashboard", "cyan"),
           server_rack(f"{p}-rp", 300, LP - 75, 120, 150, "profile api", "cyan", 3, "busy"),
           server_rack(f"{p}-ro", 300, LO - 75, 120, 150, "orders api", "violet", 3, "busy"),
           el(f"{p}-tp", X0, LP - 1, 1450, 1, "", "r", "background:rgba(150,170,255,.10)"),
           el(f"{p}-to", X0, LO - 1, 1450, 1, "", "r", "background:rgba(150,170,255,.10)"),
           axis(p)]
    if deadline_on:
        out.append(deadline(p))
    if combine:
        # both results enter thenCombine from the left, so no wire crosses its label
        out += [wires(arrow(f"{p}-c1", [(tx(300) + 150, LP), (1296, LP), (1296, 430), (1324, 430)], "cyan"),
                      arrow(f"{p}-c2", [(tx(o_end) + (130 if o_end < DEADLINE else 0), LO), (1296, LO), (1296, 490), (1324, 490)], "amber"),
                      arrow(f"{p}-c3", [(1458, 465), (1530, 465)], "green")),
                glass_tile(f"{p}-cmb", 1330, 400, 120, "merge", "thenCombine", "violet")]
    return "".join(out)


def board_in(p, d=0.0):
    return [IN(f"#{p}-dash", "blur", d, 0.7), IN(f"#{p}-rp", "up", d + 0.3), IN(f"#{p}-ro", "up", d + 0.45),
            *ARROW(f"{p}-w1", d + 0.6, 0.5), *ARROW(f"{p}-w2", d + 0.7, 0.5),
            IN(f"#{p}-tp, #{p}-to", "fade", d + 0.8, 0.6), IN(f"#{p}-axis", "fade", d + 0.9, 0.6)]


# ---------------------------------------------------------------- narration
H1 = ("Màn hình dashboard cần hai thứ: hồ sơ người dùng mất khoảng ba trăm mili giây, danh sách đơn hàng mất khoảng "
      "năm trăm. Gọi thế nào cho nhanh, và nếu đơn hàng bị treo thì sao?")
H2 = ("Gọi lần lượt thì phải chờ tổng hai việc, khoảng tám trăm mili giây. Gọi song song chỉ chờ việc chậm nhất, "
      "khoảng năm trăm.")
W2 = "Future chỉ cho ta chờ kết quả bằng hàm get, và get chặn thread. Không gộp được, không xử lý lỗi theo chuỗi."
W3 = ("Completable Future là một dây chuyền: mỗi bước khai báo, khi bước trước xong thì làm gì. "
      "Then apply giống map, then compose giống flat map.")
P1 = "Phần hai: supply async không truyền executor thì chạy trên fork join pool chung, máy tám CPU có bảy thread."
P2 = ("Mười bốn task, mỗi task chờ một giây. Trên pool chung mất hai giây, vì chỉ bảy thread nên chạy hai đợt. "
      "Pool riêng hai mươi thread chỉ mất một giây.")
P3 = ("Quy tắc: tác vụ vào ra luôn truyền executor riêng. Và các hàm không có chữ async chạy trên thread vừa hoàn thành "
      "bước trước.")
C1 = ("Phần ba: then compose dùng khi bước sau là một việc bất đồng bộ, cần kết quả của bước trước. "
      "Nó làm phẳng, thay vì cho ra future lồng nhau.")
C2 = ("Quay lại dashboard: hai việc độc lập, nên khởi chạy cả hai cùng lúc, rồi then combine gộp kết quả. "
      "Thời gian chỉ bằng việc chậm nhất, khoảng năm trăm mili giây.")
C3 = ("Hai bẫy: then apply với hàm trả future sẽ ra future lồng nhau. Còn then compose cho hai việc độc lập "
      "biến chúng thành tuần tự.")
A1 = ("Phần bốn: all of chờ tất cả xong. Ba việc hai trăm, bốn trăm, sáu trăm mili giây: xong sau khoảng sáu trăm, "
      "bằng việc lâu nhất.")
A3 = "Any of lấy kết quả đầu tiên: việc nhanh xong sau khoảng hai trăm mili giây. Lưu ý, một việc lỗi là all of lỗi."
E1 = "Phần năm: một bước ném lỗi thì các bước sau bị bỏ qua, lỗi trôi xuống tới bước xử lý lỗi đầu tiên."
E2 = ("Exceptionally chỉ chạy khi lỗi, trả giá trị dự phòng. Handle luôn chạy và đổi được kết quả. "
      "When complete cũng luôn chạy, nhưng chỉ quan sát, lỗi vẫn trôi tiếp.")
T1 = "Phần sáu: timeout. Quay lại dashboard, lần này đơn hàng bị treo ba giây. Ta đặt hạn một giây."
T2 = ("Or timeout làm future lỗi đúng lúc hết hạn, với timeout exception. Complete on timeout thì hoàn tất future "
      "bằng một giá trị mặc định, ở đây là danh sách rỗng.")
T3 = ("Nhưng cả hai chỉ hoàn tất cái future. Lời gọi bên dưới vẫn chạy đủ ba giây, vẫn giữ một thread của pool. "
      "Mặc định không có gì bị huỷ.")
J1 = ("Phần bảy: join ném completion exception không bắt buộc bắt. Get ném execution exception bắt buộc bắt, "
      "và có bản có timeout.")
D2 = ("Phần đơn hàng có complete on timeout một giây và exceptionally, nên lỗi hay chậm đều trả danh sách rỗng. "
      "Rồi then combine gộp lại.")
D3 = ("Kết quả đo: song song khoảng năm trăm mili giây. Đơn hàng lỗi, màn hình vẫn trả về sau khoảng năm trăm. "
      "Đơn hàng treo ba giây, màn hình trả về sau khoảng một giây, với danh sách rỗng.")
O1 = ("Tóm lại: tác vụ vào ra luôn dùng executor riêng. Then combine cho thời gian bằng việc chậm nhất. "
      "Gắn exceptionally cho từng nguồn. Và timeout không dừng task bên dưới.")

CHAIN_X = [160, 560, 960, 1360]       # four glass tiles in a row (why)
ER_X = [260, 630, 1000, 1370]          # error chain tiles (140 px); wire midpoints carry the error ticket
ER_MID = [(ER_X[k] + 140 + ER_X[k + 1]) // 2 for k in range(3)]


def chain(p, items, y=380, size=140):
    tiles = "".join(glass_tile(f"{p}-t{k}", CHAIN_X[k] + 60, y, size, ico, lab, tone)
                    for k, (ico, lab, tone) in enumerate(items))
    links = wires(*[arrow(f"{p}-a{k}", [(CHAIN_X[k] + 60 + size + 14, y + size // 2), (CHAIN_X[k + 1] + 46, y + size // 2)], "cyan")
                    for k in range(len(items) - 1)])
    return links + tiles


SCENES = [
    # ------------------------------------------------------------ hook: the dashboard and its two calls
    dict(id="hook", world=(1920, 1080), hud="", cam="".join([
        board("hk"),
        bar("hk-bp", 0, 300, LP, "cyan"), bar("hk-bo", 0, 500, LO, "violet"),
        el("hk-q", 0, 140, 1920, None, "Gọi 2 API thế nào cho nhanh?", "eyebrow r", "font-size:34px;color:#dfe3ff"),
        bignum("hk-seq", 1180, 300, 520, "809 ms", "lần lượt · tổng hai việc", "red"),
        bignum("hk-par", 1180, 520, 520, "511 ms", "song song · việc chậm nhất", "green"),
        el("hk-run", 1180, 760, 520, None, "một lần chạy trên JDK 21", "lbl r", "font-size:18px"),
        el("hk-title", 0, 0, 1920, 1080, f'<div class="kin">{letters("CompletableFuture")}</div>', "kin-stage r"),
        el("hk-sub", 0, 610, 1920, None, "song song · timeout · fallback, trên một màn hình", "kin-sub r"),
    ]), beats=[
        (H1, "Dashboard cần profile (~300 ms) và orders (~500 ms). Gọi thế nào cho nhanh, và nếu orders bị treo?",
         [IN("#hk-q", "blur", 0.1), *board_in("hk", 0.4),
          PULSE("#hk-rp", cue(H1, "hồ sơ")),
          PULSE("#hk-ro", cue(H1, "danh sách đơn hàng"))]),
        (H2, "Lần lượt: chờ tổng ≈ 800 ms. Song song: chờ việc chậm nhất ≈ 500 ms.",
         [TO("#hk-bo", {"x": round(300 * PX)}, 0, 0.01), GROW("#hk-bp", 0.2, 0.8), GROW("#hk-bo", 1.0, 1.2),
          IN("#hk-seq", "zoomin", cue(H2, "khoảng tám trăm"), 0.7),
          TO("#hk-bo", {"x": 0}, cue(H2, "Gọi song song"), 1.0), IN("#hk-par", "zoomin", cue(H2, "việc chậm nhất"), 0.7),
          IN("#hk-run", "fade", cue(H2, "việc chậm nhất") + 0.6, 0.6)]),
        ("Hôm nay ta học Completable Future, qua đúng một màn hình này.", "Hôm nay: CompletableFuture, qua đúng một màn hình.",
         [OUT("#hk-q, #hk-seq, #hk-par, #hk-run, #hk-bp, #hk-bo, #hk-dash, #hk-rp, #hk-ro, #hk-w1, #hk-w2, #hk-tp, #hk-to, #hk-axis", "blur", 0, 0.6),
          TYPE("#hk-title", 0.5, 0.04), IN("#hk-sub", "blur", 1.6)]),
    ]),
    # ------------------------------------------------------------ why: get() blocks; a pipeline declares the next step
    dict(id="why", world=(1920, 1080), hud=hud("wy", "Vì sao cần CompletableFuture", "Future.get() chặn thread")
         + mood("wy-red", "red", 960, -200, 1500), cam="".join([
        big_title("wy", "Vì sao không dùng Future?", "Future cũ chỉ có get()"),
        worker("wy-thr", 520, 300, 220, 250, "thread của request", "red"),
        badge("wy-blk", 800, 360, "clock", "get() đứng chờ kết quả"),
        badge("wy-no1", 800, 430, "error", "không gộp được hai kết quả"),
        badge("wy-no2", 800, 500, "error", "không xử lý lỗi theo chuỗi"),
        chain("wy", [("play", "supplyAsync", "cyan"), ("arrow-right", "thenApply · map", "cyan"),
                     ("layers", "thenCompose · flatMap", "violet"), ("merge", "thenCombine", "green")]),
    ]), beats=[
        ("Phần một: vì sao cần Completable Future?", "Phần 1: vì sao cần CompletableFuture?",
         [TYPE("#wy-big", 0.1, 0.05), IN("#wy-bsub", "blur", 0.9)]),
        (W2, "Future chỉ có get(), và get() chặn thread. Không gộp được, không xử lý lỗi theo chuỗi.",
         [OUT("#wy-big, #wy-bsub", "zoom"), IN("#wy-hud", "left", 0.2), IN("#wy-thr", "up", 0.4),
          IN("#wy-blk", "left", cue(W2, "get chặn")), IN("#wy-red", "fade", cue(W2, "get chặn"), 1.0),
          IN("#wy-no1", "left", cue(W2, "Không gộp")), IN("#wy-no2", "left", cue(W2, "không xử lý lỗi"))]),
        (W3, "CompletableFuture là dây chuyền: khai báo bước sau. thenApply ≈ map, thenCompose ≈ flatMap.",
         [OUT("#wy-thr, #wy-blk, #wy-no1, #wy-no2", "blur", 0, 0.5), OUT("#wy-red", "fade", 0, 0.9),
          IN("#wy-t0", "up", cue(W3, "dây chuyền")), *ARROW("wy-a0", cue(W3, "mỗi bước") , 0.5),
          IN("#wy-t1", "up", cue(W3, "Then apply")), *ARROW("wy-a1", cue(W3, "then compose") - 0.4, 0.5),
          IN("#wy-t2", "up", cue(W3, "then compose")), *ARROW("wy-a2", cue(W3, "flat map"), 0.5),
          IN("#wy-t3", "up", cue(W3, "flat map") + 0.5)]),
    ]),
    # ------------------------------------------------------------ pool: commonPool vs own executor
    dict(id="pool", world=(1920, 1080), hud=mood_under("po-red", "red", 960, -200, 1500) + hud("po", "supplyAsync và executor riêng", "commonPool chỉ có 7 thread trên máy 8 CPU"), cam="".join([
        el("po-l1", 160, 200, 800, None, "ForkJoinPool.commonPool · 7 thread", "lbl r", "text-align:left;font-size:20px;letter-spacing:.1em"),
        "".join(worker(f"po-w{k}", 160 + k * 118, 240, 100, 130, "", "red") for k in range(7)),
        "".join(job(f"po-j{k}", 181 + (k % 7) * 118, 410 + (k // 7) * 80, k + 1, "red") for k in range(14)),
        bignum("po-t1", 1160, 260, 560, "2007 ms", "14 task × 1 giây · 2 đợt", "red"),
        el("po-l2", 160, 620, 800, None, "Executor riêng · 20 thread", "lbl r", "text-align:left;font-size:20px;letter-spacing:.1em"),
        "".join(job(f"po-k{k}", 160 + k * 66, 670, k + 1, "green", 52) for k in range(14)),
        bignum("po-t2", 1160, 620, 560, "1007 ms", "14 task × 1 giây · 1 đợt", "green"),
        chip("po-r1", 160, 820, "I/O: luôn truyền executor riêng", "green"),
        chip("po-r2", 760, 820, "thenApply không có Async: chạy trên thread vừa xong bước trước", "cyan"),
    ]), beats=[
        (P1, "Phần 2: supplyAsync không truyền executor chạy trên ForkJoinPool.commonPool: 8 CPU → 7 thread.",
         [IN("#po-hud", "left", 0.1), IN("#po-l1", "fade", cue(P1, "fork join pool")),
          IN(", ".join(f"#po-w{k}" for k in range(7)), "up", cue(P1, "fork join pool") + 0.2, 0.6, 0.08)]),
        (P2, "14 task × 1 s: commonPool 2007 ms (2 đợt), pool riêng 20 thread 1007 ms.",
         [IN(", ".join(f"#po-j{k}" for k in range(7)), "pop", cue(P2, "Mười bốn task"), 0.5, 0.05),
          IN(", ".join(f"#po-j{k}" for k in range(7, 14)), "pop", cue(P2, "chạy hai đợt") - 0.6, 0.5, 0.05),
          IN("#po-red", "fade", cue(P2, "Trên pool chung"), 1.0), IN("#po-t1", "zoomin", cue(P2, "mất hai giây"), 0.7),
          OUT("#po-red", "fade", cue(P2, "Pool riêng"), 0.8), IN("#po-l2", "fade", cue(P2, "Pool riêng")),
          IN(", ".join(f"#po-k{k}" for k in range(14)), "pop", cue(P2, "Pool riêng") + 0.3, 0.5, 0.03),
          IN("#po-t2", "zoomin", cue(P2, "chỉ mất một giây"), 0.7)]),
        (P3, "Quy tắc: I/O luôn truyền executor riêng. Hàm không có Async chạy trên thread vừa hoàn thành bước trước.",
         [IN("#po-r1", "up", cue(P3, "luôn truyền")), IN("#po-r2", "up", cue(P3, "các hàm không"))]),
    ]),
    # ------------------------------------------------------------ chain: thenCompose, then state 1 of the dashboard
    dict(id="chain", world=(1920, 1080), hud=mood_under("ch-red", "red", 1300, -150, 1200) + hud("ch", "thenApply, thenCompose, thenCombine", "nối tiếp hay song song"), cam="".join([
        glass_tile("ch-u", 420, 330, 150, "user", "getUser()", "cyan"),
        glass_tile("ch-o", 1000, 330, 150, "list", "getOrders(userId)", "violet"),
        wires(arrow("ch-uo", [(590, 405), (980, 405)], "cyan")),
        el("ch-uo-l", 640, 350, 300, None, "cần userId", "lbl r", "font-size:18px"),
        chip("ch-ok", 420, 600, "thenCompose → CompletableFuture<List<Order>>", "green"),
        chip("ch-bad", 420, 680, "thenApply → CompletableFuture<CompletableFuture<…>>", "red"),
        board("cb", combine=True, o_end=500),
        bar("cb-bp", 0, 300, LP, "cyan"), bar("cb-bo", 0, 500, LO, "violet"),
        token("cb-fp", 300, LP, "user-1", "cyan"), token("cb-fo", 500, LO, "2 đơn", "violet"),
        config_panel("cb-resp", 1530, 380, 330, [("profile", "user-1", "pill"), ("orders", "2 đơn", "pill")], "response", "green"),
        bignum("cb-t", 1530, 610, 330, "511 ms", "song song", "green"),
        bignum("cb-t2", 1180, 420, 640, "≈ 800 ms", "thành tuần tự", "red"),
    ]), beats=[
        (C1, "Phần 3: thenCompose khi bước sau là việc async cần kết quả bước trước. Làm phẳng, không lồng future.",
         [IN("#ch-hud", "left", 0.1), IN("#ch-u", "up", cue(C1, "bước sau")), *ARROW("ch-uo", cue(C1, "cần kết quả") - 0.3, 0.6),
          IN("#ch-uo-l", "fade", cue(C1, "cần kết quả")), IN("#ch-o", "up", cue(C1, "cần kết quả") + 0.4),
          IN("#ch-ok", "up", cue(C1, "làm phẳng")), IN("#ch-bad", "up", cue(C1, "future lồng nhau"))]),
        (C2, "Dashboard: 2 việc độc lập → khởi chạy cùng lúc, thenCombine gộp. Thời gian ≈ việc chậm nhất (~500 ms).",
         [OUT("#ch-u, #ch-o, #ch-uo, #ch-uo-l, #ch-ok, #ch-bad", "blur", 0, 0.5), *board_in("cb", 0.4),
          GROW("#cb-bp", cue(C2, "khởi chạy cả hai"), 0.8), GROW("#cb-bo", cue(C2, "khởi chạy cả hai"), 1.3),
          IN("#cb-fp", "pop", cue(C2, "khởi chạy cả hai") + 0.8), IN("#cb-fo", "pop", cue(C2, "khởi chạy cả hai") + 1.3),
          IN("#cb-cmb", "up", cue(C2, "then combine")), *ARROW("cb-c1", cue(C2, "then combine") + 0.2, 0.6),
          DRAW("#cb-c2-p", cue(C2, "then combine") + 0.2, 0.6), IN("#cb-c2-h", "fade", cue(C2, "then combine") + 0.8, 0.2),
          *ARROW("cb-c3", cue(C2, "gộp kết quả"), 0.5), IN("#cb-resp", "up", cue(C2, "gộp kết quả") + 0.4),
          IN("#cb-t", "zoomin", cue(C2, "việc chậm nhất"), 0.7)]),
        (C3, "Bẫy: thenApply với hàm trả CF → CF lồng nhau. thenCompose cho 2 việc độc lập → thành tuần tự.",
         [OUT("#cb-t, #cb-resp, #cb-cmb, #cb-c1, #cb-c2, #cb-c3, #cb-fo", "fade", 0, 0.4),
          IN("#ch-red", "fade", cue(C3, "then compose cho"), 1.0),
          TO("#cb-bo", {"x": round(300 * PX)}, cue(C3, "biến chúng"), 1.0), TINT("#cb-bo", TONE_HEX["red"], cue(C3, "biến chúng"), 0.8),
          IN("#cb-t2", "zoomin", cue(C3, "tuần tự"), 0.7)]),
    ]),
    # ------------------------------------------------------------ allOf / anyOf on the same time axis
    dict(id="allany", world=(1920, 1080), hud=hud("aa", "allOf và anyOf", "chờ tất cả, hay lấy cái đầu tiên"), cam="".join([
        axis("aa", 1000),
        "".join(el(f"aa-n{k}", X0 - 170, y - 16, 150, None, f"s{ms}", "lbl r", "text-align:right;font-size:20px")
                for k, (ms, y) in enumerate([(200, 330), (400, 460), (600, 590)])),
        bar("aa-b0", 0, 200, 330, "cyan"), bar("aa-b1", 0, 400, 460, "cyan"), bar("aa-b2", 0, 600, 590, "cyan"),
        el("aa-fin", tx(606) - 1, 280, 2, 360, "", "green r", "background:var(--tone)"),
        bignum("aa-all", 1100, 300, 600, "606 ms", "allOf · [s200, s400, s600]", "green"),
        el("aa-any", tx(206) - 1, 280, 2, 360, "", "amber r", "background:var(--tone)"),
        bignum("aa-anyn", 1100, 300, 600, "206 ms", "anyOf · fast", "amber"),
        chip("aa-void", 160, 830, "allOf trả CompletableFuture<Void> → join() từng CF để gom kết quả", "cyan"),
        chip("aa-err", 160, 900, "một việc lỗi → allOf lỗi", "red"),
    ]), beats=[
        (A1, "Phần 4: allOf chờ tất cả. 200 / 400 / 600 ms → xong sau ≈ 600 ms (đo: 606 ms).",
         [IN("#aa-hud", "left", 0.1), IN("#aa-axis", "fade", 0.3), IN("#aa-n0, #aa-n1, #aa-n2", "fade", 0.5, 0.5, 0.1),
          GROW("#aa-b0", cue(A1, "Ba việc"), 0.6), GROW("#aa-b1", cue(A1, "Ba việc"), 1.0), GROW("#aa-b2", cue(A1, "Ba việc"), 1.4),
          IN("#aa-fin", "fade", cue(A1, "xong sau"), 0.5), IN("#aa-all", "zoomin", cue(A1, "xong sau"), 0.7)]),
        ("All of trả về future rỗng, nên gom kết quả bằng cách join từng cái sau đó.", "allOf trả CompletableFuture<Void>: join từng CF để gom kết quả.",
         [IN("#aa-void", "up", 0.3)]),
        (A3, "anyOf lấy kết quả đầu tiên: ≈ 200 ms (đo: 206 ms). Một việc lỗi là allOf lỗi.",
         [OUT("#aa-all, #aa-fin", "fade", 0, 0.5), IN("#aa-any", "fade", cue(A3, "kết quả đầu tiên"), 0.5),
          IN("#aa-anyn", "zoomin", cue(A3, "việc nhanh"), 0.7), IN("#aa-err", "up", cue(A3, "Lưu ý")), TINT("#aa-b2", TONE_HEX["red"], cue(A3, "một việc lỗi"))]),
    ]),
    # ------------------------------------------------------------ errors travel down the chain
    dict(id="errors", world=(1920, 1080), hud=mood_under("er-red", "red", 960, -200, 1500) + hud("er", "Xử lý lỗi", "lỗi trôi tới bước xử lý lỗi đầu tiên"), cam="".join([
        # four steps, the error ticket rides the wires between them; exceptionally turns it into a fallback value
        wires(*[arrow(f"er-a{k}", [(ER_X[k] + 154, 370), (ER_X[k + 1] - 14, 370)], "cyan") for k in range(3)],
              arrow("er-a3", [(ER_X[3] + 154, 370), (ER_X[3] + 240, 370)], "green")),
        "".join(glass_tile(f"er-t{k}", ER_X[k], 300, 140, ico, lab, tone) for k, (ico, lab, tone) in
                enumerate([("play", "supplyAsync", "cyan"), ("arrow-right", "thenApply", "cyan"),
                           ("arrow-right", "thenApply", "cyan"), ("shield", "exceptionally", "green")])),
        badge("er-x", ER_X[0] - 6, 236, "error", "ném lỗi"),
        job("er-e", ER_MID[0] - 29, 341, "!", "red"),
        job("er-g", ER_MID[2] - 29, 341, "!", "red"),
        job("er-ok", ER_X[3] + 252, 341, "-1", "green"),
        chip("er-skip1", ER_X[1] + 8, 500, "bỏ qua", "red"), chip("er-skip2", ER_X[2] + 8, 500, "bỏ qua", "red"),
        chip("er-fb", ER_X[3] - 40, 500, "trả giá trị dự phòng", "green"),
        config_panel("er-tbl", 360, 610, 1200, [("exceptionally", "chỉ chạy khi lỗi · trả fallback", "pill"),
                                                ("handle", "luôn chạy · đổi được kết quả", "pill"),
                                                ("whenComplete", "luôn chạy · chỉ quan sát, lỗi vẫn trôi", "pill")], "ba cách bắt lỗi", "cyan"),
    ]), beats=[
        (E1, "Phần 5: một bước ném lỗi → các bước sau bị bỏ qua, lỗi trôi tới bước xử lý lỗi đầu tiên.",
         [IN("#er-hud", "left", 0.1), IN("#er-t0, #er-t1, #er-t2, #er-t3", "up", 0.3, 0.6, 0.12),
          *[a for k in range(3) for a in ARROW(f"er-a{k}", 0.8 + k * 0.1, 0.5)],
          IN("#er-x", "up", cue(E1, "ném lỗi")), IN("#er-red", "fade", cue(E1, "ném lỗi"), 1.0), IN("#er-e", "pop", cue(E1, "ném lỗi") + 0.2),
          TINT("#er-t1", TONE_HEX["red"], cue(E1, "bị bỏ qua"), 0.5), TO("#er-e", {"x": ER_MID[1] - ER_MID[0]}, cue(E1, "bị bỏ qua"), 0.8),
          IN("#er-skip1", "up", cue(E1, "bị bỏ qua")),
          TINT("#er-t2", TONE_HEX["red"], cue(E1, "bị bỏ qua") + 0.9, 0.5), TO("#er-e", {"x": ER_MID[2] - ER_MID[0]}, cue(E1, "bị bỏ qua") + 0.9, 0.8),
          IN("#er-skip2", "up", cue(E1, "bị bỏ qua") + 0.9),
          TO("#er-e", {"x": ER_X[3] + 41 - ER_MID[0], "opacity": 0}, cue(E1, "trôi xuống"), 0.8),
          OUT("#er-red", "fade", cue(E1, "xử lý lỗi đầu tiên"), 0.8), PULSE("#er-t3", cue(E1, "xử lý lỗi đầu tiên")),
          *ARROW("er-a3", cue(E1, "xử lý lỗi đầu tiên") + 0.2, 0.4), IN("#er-ok", "up", cue(E1, "xử lý lỗi đầu tiên") + 0.5),
          IN("#er-fb", "up", cue(E1, "xử lý lỗi đầu tiên") + 0.5)]),
        (E2, "exceptionally: chỉ khi lỗi, trả fallback. handle: luôn chạy, đổi kết quả. whenComplete: luôn chạy, chỉ quan sát.",
         [IN("#er-tbl", "up", 0.2), PULSE("#er-tbl-r0", cue(E2, "Exceptionally")), PULSE("#er-tbl-r1", cue(E2, "Handle")),
          PULSE("#er-tbl-r2", cue(E2, "When complete"))]),
        ("Không gắn xử lý lỗi, và không ai gọi join, thì lỗi biến mất không dấu vết.", "Không xử lý lỗi và không ai join(): lỗi biến mất không dấu vết.",
         [OUT("#er-tbl, #er-fb, #er-ok, #er-a3", "fade", 0, 0.4), OUT("#er-t3", "blur", 0.3, 0.6),
          IN("#er-g", "pop", 0.9), TO("#er-g", {"x": 260, "opacity": 0}, 1.8, 1.6)]),
    ]),
    # ------------------------------------------------------------ timeout: state 2, the orders branch overruns the deadline
    dict(id="timeout", world=(3000, 1080), hud=mood_under("tm-red", "red", 960, -200, 1500) + hud("tm", "Timeout", "hoàn tất future, không huỷ I/O"), cam="".join([
        board("tm", deadline_on=True),
        bar("tm-bp", 0, 300, LP, "cyan"), token("tm-fp", 300, LP, "user-1", "cyan"),
        bar("tm-bo", 0, DEADLINE, LO, "violet"),
        bar("tm-bx", DEADLINE, 3000, LO, "red", dashed=True),
        badge("tm-or", tx(DEADLINE) + 16, LO - 92, "error", "orTimeout → TimeoutException · 1007 ms"),
        badge("tm-co", tx(DEADLINE) + 16, LO + 32, "ok", "completeOnTimeout → [] · 1006 ms"),
        badge("tm-run", tx(3000) - 380, LO - 92, "clock", "lời gọi vẫn xong ở 3001 ms"),
        el("tm-thr", tx(3000) - 380, LO + 34, 420, None, "vẫn giữ 1 thread của pool suốt 3 giây", "lbl r",
           "text-align:left;font-size:19px;letter-spacing:.08em"),
        chip("tm-cancel", 470, 840, "cancel(true) → true, nhưng task không bị interrupt (đo: vẫn chạy xong ở 807 ms)", "amber"),
        config_panel("tm-fix", 1340, 120, 460, [("HTTP client", "connect / read timeout", "pill"),
                                                ("JDBC", "queryTimeout", "pill")], "đặt timeout ở tầng I/O", "green"),
    ]), beats=[
        (T1, "Phần 6: timeout. Dashboard, lần này orders treo 3 giây. Hạn: 1 giây.",
         [IN("#tm-hud", "left", 0.1), *board_in("tm", 0.3), GROW("#tm-bp", 1.2, 0.6), IN("#tm-fp", "pop", 1.8),
          IN("#tm-dl", "fade", cue(T1, "hạn một giây"), 0.6), GROW("#tm-bo", cue(T1, "treo ba giây"), 1.8)]),
        (T2, "orTimeout: future lỗi TimeoutException đúng lúc hết hạn. completeOnTimeout: hoàn tất bằng giá trị mặc định ([]).",
         [FOCUS(1250, 560, 1.12, 0, 1.4), IN("#tm-red", "fade", cue(T2, "Or timeout"), 1.0),
          IN("#tm-or", "left", cue(T2, "làm future lỗi")), OUT("#tm-red", "fade", cue(T2, "Complete on timeout"), 0.8),
          IN("#tm-co", "left", cue(T2, "Complete on timeout") + 0.3)]),
        (T3, "Nhưng cả hai chỉ hoàn tất future. Lời gọi bên dưới vẫn chạy đủ 3 giây, giữ 1 thread. Mặc định không có gì bị huỷ.",
         [GROW("#tm-bx", cue(T3, "Lời gọi bên dưới"), 3.0), FOCUS(2150, 560, 1.0, cue(T3, "Lời gọi bên dưới"), 3.0),
          IN("#tm-run", "left", cue(T3, "ba giây")), IN("#tm-thr", "fade", cue(T3, "giữ một thread")),
          IN("#tm-red", "fade", cue(T3, "không có gì bị huỷ"), 1.0)]),
        ("Cancel cũng không interrupt task. Hãy đặt timeout ở tầng HTTP client và JDBC.",
         "cancel(true) cũng không interrupt task. Đặt timeout ở tầng HTTP client và JDBC.",
         [HOME(0, 1.6), OUT("#tm-red", "fade", 0, 0.8), OUT("#tm-or, #tm-co", "fade", 0.2, 0.4),
          IN("#tm-cancel", "up", 0.8), IN("#tm-fix", "up", 2.4)]),
    ]),
    # ------------------------------------------------------------ join vs get
    dict(id="joinget", world=(1920, 1080), hud=hud("jg", "join() và get()", "cùng chặn, khác cách báo lỗi"), cam="".join([
        glass_tile("jg-j", 360, 260, 150, "package", "join()", "cyan"),
        glass_tile("jg-g", 1410, 260, 150, "hourglass", "get()", "violet"),
        config_panel("jg-jt", 200, 500, 470, [("ném", "CompletionException", "pill"), ("bắt buộc catch", "không", "pill"),
                                              ("bản có timeout", "không", "pill")], "join()", "cyan"),
        config_panel("jg-gt", 1250, 500, 470, [("ném", "ExecutionException", "pill"), ("bắt buộc catch", "có", "pill"),
                                               ("bản có timeout", "get(1, SECONDS)", "pill")], "get()", "violet"),
        badge("jg-cause", 760, 360, "error", "đã chạy: cả hai bọc IllegalStateException"),
        worker("jg-w", 840, 560, 220, 230, "thread gọi join/get", "amber"),
        badge("jg-blk", 790, 840, "clock", "chặn tới khi có kết quả"),
    ]), beats=[
        (J1, "Phần 7: join() ném CompletionException (không bắt buộc catch). get() ném ExecutionException (bắt buộc), có bản timeout.",
         [IN("#jg-hud", "left", 0.1), IN("#jg-j", "up", cue(J1, "join")), IN("#jg-jt", "up", cue(J1, "completion exception")),
          IN("#jg-g", "up", cue(J1, "Get ném")), IN("#jg-gt", "up", cue(J1, "execution exception"))]),
        ("Đã chạy với task lỗi: cả hai đều bọc lỗi gốc là illegal state exception.", "Đã chạy: cả hai bọc lỗi gốc IllegalStateException.",
         [IN("#jg-cause", "up", 0.3)]),
        ("Cả hai đều chặn thread, nên chỉ gọi ở cuối, sau khi đã khởi chạy hết các việc song song.", "Cả hai đều chặn: chỉ gọi ở cuối, sau khi đã khởi chạy hết việc song song.",
         [IN("#jg-w", "up", 0.3), IN("#jg-blk", "up", 1.2)]),
    ]),
    # ------------------------------------------------------------ dashboard: state 3, good result + fallback for the slow branch
    dict(id="dash", world=(3000, 1080), hud=mood_under("ds-red", "red", 960, -200, 1500) + hud("ds", "Ghép lại: dashboard", "kết quả tốt + fallback cho nhánh chậm"), cam="".join([
        board("ds", deadline_on=True, combine=True),
        bar("ds-bp", 0, 300, LP, "cyan"), token("ds-fp", 300, LP, "user-1", "cyan"),
        bar("ds-bo", 0, DEADLINE, LO, "violet"), bar("ds-bx", DEADLINE, 3000, LO, "red", dashed=True),
        token("ds-fo", DEADLINE - 70, LO + 50, "[] fallback", "amber"),
        config_panel("ds-resp", 1530, 380, 330, [("profile", "user-1", "pill"), ("orders", "[] tạm trống", "pill")], "response", "green"),
        badge("ds-cfg", 470, 200, "clock", "orders: completeOnTimeout([], 1 s) + exceptionally(→ [])"),
        bignum("ds-n1", 260, 800, 440, "511 ms", "song song, đủ dữ liệu", "green sm"),
        bignum("ds-n2", 740, 800, 440, "505 ms", "orders lỗi → []", "amber sm"),
        bignum("ds-n3", 1220, 800, 440, "1014 ms", "orders treo 3 s → []", "amber sm"),
        badge("ds-hold", tx(3000) - 400, LO - 92, "warn", "thread vẫn bị giữ tới 3 giây"),
        el("ds-fix", tx(3000) - 400, LO + 34, 440, None, "→ timeout ở HTTP client + circuit breaker", "lbl r",
           "text-align:left;font-size:19px;letter-spacing:.06em"),
    ]), beats=[
        ("Phần tám: ví dụ thực tế. Controller khởi chạy hai việc song song trên executor riêng.",
         "Phần 8: controller khởi chạy 2 việc song song trên executor riêng.",
         [IN("#ds-hud", "left", 0.1), *board_in("ds", 0.3), GROW("#ds-bp", 1.6, 0.6), IN("#ds-fp", "pop", 2.2),
          GROW("#ds-bo", 1.6, 2.2), IN("#ds-dl", "fade", 2.0, 0.6)]),
        (D2, "orders: completeOnTimeout 1 s + exceptionally → lỗi hay chậm đều trả []. thenCombine gộp lại.",
         [IN("#ds-cfg", "down", 0.2), IN("#ds-fo", "pop", cue(D2, "danh sách rỗng") - 0.4),
          IN("#ds-cmb", "up", cue(D2, "then combine")), *ARROW("ds-c1", cue(D2, "then combine") + 0.1, 0.6),
          DRAW("#ds-c2-p", cue(D2, "then combine") + 0.1, 0.6), IN("#ds-c2-h", "fade", cue(D2, "then combine") + 0.7, 0.2),
          *ARROW("ds-c3", cue(D2, "gộp lại"), 0.5), IN("#ds-resp", "up", cue(D2, "gộp lại") + 0.3)]),
        (D3, "Đã đo: song song 511 ms · orders lỗi → 505 ms · orders treo 3 s → 1014 ms, trả [].",
         [IN("#ds-n1", "zoomin", cue(D3, "song song"), 0.7), IN("#ds-n2", "zoomin", cue(D3, "Đơn hàng lỗi"), 0.7),
          IN("#ds-n3", "zoomin", cue(D3, "Đơn hàng treo"), 0.7)]),
        ("Nhưng thread vẫn bị giữ thêm hai giây, nên cần timeout ở HTTP client và circuit breaker.",
         "Nhưng thread vẫn bị giữ thêm 2 giây: cần timeout ở HTTP client và circuit breaker.",
         [OUT("#ds-n1, #ds-n2, #ds-n3", "fade", 0, 0.4), GROW("#ds-bx", 0.2, 2.6), FOCUS(2150, 560, 1.0, 0.2, 2.6),
          IN("#ds-red", "fade", 1.0, 1.0), IN("#ds-hold", "left", 2.2), IN("#ds-fix", "fade", 3.0)]),
    ]),
    # ------------------------------------------------------------ outro
    dict(id="outro", world=(1920, 1080), hud="", cam="".join([
        el("ou-h", 0, 150, 1920, None, letters("Tóm tắt trong 4 dòng"), "h1 center r"),
        card4("ou-c", 230, 290, 340, 300, 30, [("server", "Executor riêng", "đừng dùng commonPool cho I/O"),
                                                ("merge", "thenCombine", "song song ≈ việc chậm nhất"),
                                                ("shield", "exceptionally", "fallback cho từng nguồn"),
                                                ("hourglass", "Timeout", "không dừng task bên dưới")]),
        chip("ou-next", 650, 680, "Bài tiếp: synchronized, volatile, Atomic", "violet"),
        el("ou-cta", 0, 800, 1920, None, "Mở bài học tương tác để làm quiz và tự tay thử từng ví dụ", "cta r"),
    ]), beats=[
        (O1, "Executor riêng cho I/O · thenCombine ≈ việc chậm nhất · exceptionally cho từng nguồn · timeout không dừng task bên dưới.",
         [TYPE("#ou-h", 0, 0.03), IN("#ou-c0", "up", cue(O1, "tác vụ vào ra")), IN("#ou-c1", "up", cue(O1, "Then combine")),
          IN("#ou-c2", "up", cue(O1, "Gắn exceptionally")), IN("#ou-c3", "up", cue(O1, "Và timeout"))]),
        ("Bài sau: synchronized, volatile, và atomic.", "Bài sau: synchronized, volatile, Atomic & ConcurrentHashMap.", [IN("#ou-next", "pop", 0.3)]),
        ("Mở bài học tương tác để làm quiz, và tự tay thử từng ví dụ nhé.",
         "Mở bài học tương tác để làm quiz và tự tay thử từng ví dụ nhé.",
         [IN("#ou-cta", "blur", 0.2), PULSE("#ou-next", 1.4)]),
    ]),
]
