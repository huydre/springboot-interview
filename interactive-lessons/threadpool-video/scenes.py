"""ThreadPoolExecutor explainer, neon style: one pool diagram (caller, threads, queue, reject) stays on screen and changes
state while the narration walks through it; red light = the problem, blue/green = fixed. Tasks fly from the caller to
where the pool puts them. Narration is unchanged from the verified version, so the measured outputs below still hold.

Every output was run on JDK 21 (8 CPUs):
core 2, max 4, ArrayBlockingQueue(10), 20 tasks sleeping 1 s: 1-2 create core threads, 3-12 queue (1..10),
13-14 create threads (3, 4), 15-20 REJECTED; 14 completed, 6 rejected in 4.0 s; start order of 14 tasks:
[1, 2, 13, 14, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; pool 1 thread queue 2, 5 tasks: DiscardPolicy runs [1, 2, 3],
DiscardOldestPolicy runs [1, 4, 5]; CallerRunsPolicy (1 thread, queue 1, 3 tasks of 1 s): submit loop 1005 ms, ran on
main and pool-5-thread-1; newFixedThreadPool(10): queue remainingCapacity 2147483647, 100,000 slow tasks -> threads=10,
queue=99990, no exception; newCachedThreadPool: 2000 sleeping tasks -> 2000 threads, max 2147483647;
shutdownNow with 1 running + 4 queued -> returned 4, running task interrupted; execute after shutdownNow ->
RejectedExecutionException.
Theme: neon.
"""
from motion import *  # noqa: F401,F403  (shared helpers from video-kit/)
from illustrations import badge, server_rack, client, config_panel, glass_tile, job, queue_lane, title_word, worker

use_timing(__file__)

# ---------------------------------------------------------------- the pool diagram, shared by several scenes
CALLER = (150, 450)                                 # where submitted tasks fly from (centre of the caller icon)
TX = [470 + k * 212 for k in range(4)]              # thread seats: 2 core (green), 2 extra up to max (violet)
TY, TW, TH = 215, 180, 210
QX = [442 + k * 86 for k in range(10)]              # queue cells (illustrations.queue_lane at x 430, y 594)
QY = 606
RX = [1505 + c * 100 for c in range(3)]             # rejected tasks, 3 x 2
RY = [390, 490]
TS = 58                                             # task chip size


def seat_task(k):
    return TX[k] + (TW - TS) // 2, TY + TH - 50 - TS // 2


def queue_task(k):
    return QX[k] + 7, QY + 7


def reject_task(k):
    return RX[k % 3], RY[k // 3]


def from_caller(x, y):
    """FLY offset that starts a task chip at the caller."""
    return CALLER[0] - (x + TS // 2), CALLER[1] - (y + TS // 2)


def fly_task(sel, x, y, d, dur=0.7):
    dx, dy = from_caller(x, y)
    return FLY(sel, dx, dy, d, dur)


def board(p, reject=True):
    """Caller, pool with 4 seats, queue with 10 cells, reject bin, and the wires between them. Ids start with p."""
    w = [arrow(f"{p}-w1", [(235, 420), (330, 420), (330, 320), (410, 320)], "cyan"),
         arrow(f"{p}-w2", [(235, 480), (330, 480), (330, 642), (410, 642)], "cyan")]
    if reject:
        w += [arrow(f"{p}-w3", [(1330, 642), (1400, 642), (1400, 520), (1452, 520)], "red", dashed=True),
              arrow(f"{p}-w4", [(1330, 320), (1400, 320), (1400, 420), (1452, 420)], "red", dashed=True)]
    out = [wires(*w), client(f"{p}-caller", 85, 385, "laptop", "caller · main", "cyan", 130),
           zone(f"{p}-pool", 430, 170, 880, 300, "THREAD POOL", "violet")]
    for k in range(4):
        tone = "green" if k < 2 else "violet"
        out.append(worker(f"{p}-s{k}", TX[k], TY, TW, TH, "core" if k < 2 else "thêm tới max", tone, dashed=True))
        out.append(worker(f"{p}-g{k}", TX[k], TY, TW, TH, "", tone))
    out.append(queue_lane(f"{p}-queue", 430, 594, 10, 72, 14, "queue · 10 chỗ", "cyan"))
    if reject:
        out.append(zone(f"{p}-rej", 1462, 320, 350, 280, "REJECT", "red", True))
    return "".join(out)


def board_in(p, d=0.0, reject=True, fast=False):
    """Reveal the empty diagram: caller, frames, seats, cells, then the wires draw."""
    s = 0.25 if fast else 1.0
    acts = [IN(f"#{p}-caller", "blur", d), IN(f"#{p}-pool", "fade", d + 0.2 * s, 0.6),
            IN(", ".join(f"#{p}-s{k}" for k in range(4)), "up", d + 0.4 * s, 0.5, 0.08),
            IN(f"#{p}-queue", "up", d + 0.6 * s, 0.6)]
    acts += ARROW(f"{p}-w1", d + 1.0 * s, 0.5) + ARROW(f"{p}-w2", d + 1.1 * s, 0.5)
    if reject:
        acts += [IN(f"#{p}-rej", "fade", d + 1.2 * s, 0.6), DRAW(f"#{p}-w3-p", d + 1.3 * s, 0.5), DRAW(f"#{p}-w4-p", d + 1.3 * s, 0.5),
                 IN(f"#{p}-w3-h, #{p}-w4-h", "fade", d + 1.7 * s, 0.2)]
    return acts


def gears_grid(p, x0, y0, cols, rows, gap, size, tone):
    return "".join(nicon(f"{p}{r * cols + c}", x0 + c * gap, y0 + r * gap, "gear", "", tone, size)
                   for r in range(rows) for c in range(cols))


# ---------------------------------------------------------------- narration (unchanged text = cached, verified takes)
H1 = "Pool có hai thread lõi, tối đa bốn, hàng đợi mười chỗ. Gửi liên tục hai mươi task chạy lâu thì sao?"
H2 = "Bốn task chạy, mười task chờ, và sáu task bị từ chối."
W2 = "Mỗi việc lại tạo một thread mới thì khi tải tăng, số thread tăng không giới hạn, và hệ thống sập trước."
W3 = ("Thread pool giống quầy ngân hàng: số giao dịch viên có hạn, khách mới thì xếp hàng, đông quá thì mở quầy phụ, "
      "vẫn đông nữa thì từ chối.")
F1 = "Phần hai: khi gọi execute, pool đi qua bốn bước. Bước một: chưa đủ thread lõi thì tạo thread mới."
F3 = "Hàng đợi đầy mà chưa tới max thì tạo thêm thread. Đã max thì áp dụng chính sách từ chối."
F4 = "Điểm phản trực giác: pool lấp đầy hàng đợi trước, rồi mới tăng thread lên max."
S1 = "Phần ba: mô phỏng đúng câu hỏi ban đầu. Task một và hai tạo hai thread lõi."
S3 = ("Hàng đợi đầy, task mười ba và mười bốn tạo thêm thread, đạt max bốn. "
      "Từ task mười lăm tới hai mươi đều bị từ chối.")
S4 = ("Chạy thật: mười bốn task xong sau bốn giây. Và task mười ba, mười bốn lại chạy trước task ba: "
      "đừng dựa vào pool để giữ thứ tự.")
P1 = ("Phần bốn: chính sách từ chối. Abort là mặc định, ném exception. Caller runs để thread gọi tự chạy task. "
      "Discard bỏ task mới, discard oldest bỏ task cũ nhất.")
P2 = "Thử pool một thread, hàng đợi hai chỗ, gửi năm task. Discard âm thầm làm mất task bốn và năm, không một dòng log."
P3 = ("Một lần chạy khác, pool một thread, hàng đợi một chỗ, ba task mỗi task một giây: caller runs làm vòng gửi chậm "
      "lại hơn một giây, vì chính thread main phải tự chạy task. Đó là back pressure.")
X1 = ("Phần năm: bẫy của các hàm tạo pool sẵn. New fixed thread pool dùng hàng đợi không giới hạn, "
      "nên không bao giờ từ chối.")
X2 = ("Mình gửi một trăm nghìn task chậm vào pool mười thread: không lỗi gì, "
      "chín mươi chín nghìn chín trăm chín mươi task nằm chờ trong bộ nhớ.")
X3 = "Còn new cached thread pool thì ngược lại: max là vô hạn, hai nghìn task chậm là hai nghìn thread."
Z1 = ("Phần sáu: chọn kích thước pool. Việc nặng CPU thì khoảng bằng số core. "
      "Việc chờ vào ra thì cần nhiều thread hơn.")
Z2 = ("Công thức ước lượng: số core nhân với một cộng tỉ lệ thời gian chờ trên thời gian xử lý. "
      "Tám core, chờ hai trăm mili giây, xử lý mười mili giây, ra một trăm sáu mươi tám thread.")
Z3 = ("Nhưng tài nguyên phía sau mới là giới hạn thật: pool lớn mà connection database chỉ có mười "
      "thì phần lớn thread đứng chờ.")
T1 = ("Phần bảy: tắt pool. Shutdown ngừng nhận việc mới nhưng vẫn chạy hết việc đang chờ. "
      "Shutdown now thì interrupt task đang chạy, và trả về các task chưa chạy.")
T2 = "Mình thử một thread, năm task: gọi shutdown now nhận về bốn task chưa chạy, và task đang chạy bị interrupt."
T3 = "Mẫu chuẩn: shutdown, chờ một khoảng, chưa xong mới shutdown now. Và nhớ nó chỉ gọi interrupt."
G3 = "Đặt tên thread để đọc log và thread dump. Và nhớ: gọi async từ chính class đó thì không chạy bất đồng bộ."
O1 = ("Tóm lại: pool đi theo thứ tự lõi, hàng đợi, max, rồi từ chối. Luôn dùng hàng đợi có giới hạn. "
      "Kích thước theo tỉ lệ chờ trên xử lý. Và tắt pool bằng shutdown rồi chờ.")

# where the 20 tasks of the simulation land
SIM = {1: seat_task(0), 2: seat_task(1), **{i: queue_task(i - 3) for i in range(3, 13)},
       13: seat_task(2), 14: seat_task(3), **{i: reject_task(i - 15) for i in range(15, 21)}}
SIM_TONE = {**{i: "green" for i in (1, 2)}, **{i: "cyan" for i in range(3, 13)}, 13: "violet", 14: "violet",
            **{i: "red" for i in range(15, 21)}}

SCENES = [
    # ------------------------------------------------------------ hook: the question, then the answer as three numbers
    dict(id="hook", world=(1920, 1080), hud=mood("hk-red", "red", 1440, -160, 1300), cam="".join([
        el("hk-eye", 0, 150, 1920, None, "Câu hỏi phỏng vấn Java", "eyebrow r"),
        config_panel("hk-code", 360, 230, 620, [("Core threads", (0.5, "2"), "slider"), ("Max threads", (1.0, "4"), "slider"),
                                                ("Queue", (1.0, "10 chỗ"), "slider")], "ThreadPoolExecutor", "cyan"),
        bignum("hk-20", 1090, 270, 520, "20 task", "submit liên tục · 1 giây mỗi task", "cyan"),
        el("hk-q", 860, 560, 200, None, "?", "glow r", "font-size:150px;--tone:var(--violet)"),
        bignum("hk-n1", 230, 330, 420, "4", "đang chạy", "green"),
        bignum("hk-n2", 750, 330, 420, "10", "chờ trong queue", "cyan"),
        bignum("hk-n3", 1270, 330, 420, "6", "bị reject", "red"),
        el("hk-title", 0, 0, 1920, 1080, f'<div class="kin">{letters("Thread Pool")}</div>', "kin-stage r"),
        el("hk-sub", 0, 610, 1920, None, "core → queue → max → reject · policy · bẫy Executors · shutdown", "kin-sub r"),
    ]), beats=[
        (H1, "Core 2, max 4, queue 10. Submit 20 task chạy lâu thì sao?",
         [IN("#hk-eye", "blur", 0.1), IN("#hk-code", "up", 0.4, 0.8),
          IN("#hk-20", "zoomin", cue(H1, "hai mươi task"), 0.8), IN("#hk-q", "blur", cue(H1, "thì sao"), 0.6)]),
        (H2, "4 task chạy, 10 task chờ, 6 task bị reject.",
         [OUT("#hk-eye, #hk-code, #hk-20, #hk-q", "blur", 0, 0.5),
          IN("#hk-n1", "zoomin", cue(H2, "Bốn"), 0.7), IN("#hk-n2", "zoomin", cue(H2, "mười"), 0.7),
          IN("#hk-n3", "zoomin", cue(H2, "sáu"), 0.7), IN("#hk-red", "fade", cue(H2, "sáu"), 1.2), SHAKE("#hk-n3", cue(H2, "từ chối"))]),
        ("Hôm nay ta học thread pool, và cách nó xử lý từng task.", "Hôm nay: ThreadPoolExecutor.",
         [OUT("#hk-n1, #hk-n2, #hk-n3", "blur", 0, 0.5), OUT("#hk-red", "fade", 0, 0.9),
          TYPE("#hk-title", 0.5, 0.05), IN("#hk-sub", "blur", 1.6)]),
    ]),
    # ------------------------------------------------------------ why: thread per task explodes, a pool caps it
    dict(id="why", world=(1920, 1080),
         hud=mood("wy-red", "red", 960, -200, 1600) + mood("wy-blue", "cyan", 960, -200, 1600)
         + hud("wy", "Vì sao cần thread pool", "Như quầy giao dịch ngân hàng"), cam="".join([
        big_title("wy", "Vì sao cần pool?", "Tạo thread mới cho mỗi việc thì sao"),
        "".join(nicon(f"wy-u{k}", 150, 230 + k * 130, "user", "", "cyan", 84) for k in range(5)),
        wires(*[arrow(f"wy-a{k}", [(250, 272 + k * 130), (560, 540)], "cyan") for k in range(5)]),
        server_rack("wy-srv", 560, 440, 150, 190, "server", "cyan", 4, "busy"),
        gears_grid("wy-t", 840, 230, 8, 5, 92, 64, "red"),
        bignum("wy-inf", 1570, 330, 300, "∞", "thread", "red"),
        el("wy-bad", 840, 720, 960, None, "new Thread() cho mỗi việc: tải tăng là số thread tăng không giới hạn", "err r"),
        card4("wy-c", 160, 250, 370, 300, 40, [("gear", "Giao dịch viên", "thread · có giới hạn"),
                                               ("queue", "Hàng chờ", "queue"),
                                               ("bank", "Quầy phụ", "max: mở khi quá đông"),
                                               ("xmark", "Từ chối", "rejection policy")]),
        config_panel("wy-code", 560, 200, 800, [("corePoolSize", (0.5, "4"), "slider"), ("maximumPoolSize", (1.0, "8"), "slider"),
                                                ("keepAliveTime", "60 giây", "pill"), ("workQueue", "ArrayBlockingQueue(100)", "pill"),
                                                ("threadFactory", "tên: report-", "pill"), ("handler", "CallerRunsPolicy", "pill")],
                     "new ThreadPoolExecutor(…)", "cyan"),
    ]), beats=[
        ("Phần một: vì sao cần thread pool.", "Phần 1: vì sao cần thread pool.",
         [TYPE("#wy-big", 0.1, 0.05), IN("#wy-bsub", "blur", 0.9)]),
        (W2, "new Thread() cho mỗi việc: tải tăng là số thread tăng không giới hạn, hệ thống sập trước.",
         [OUT("#wy-big, #wy-bsub", "zoom"), IN("#wy-hud", "left", 0.2),
          IN(", ".join(f"#wy-u{k}" for k in range(5)), "up", 0.3, 0.5, 0.08), IN("#wy-srv", "blur", 0.6),
          *[a for k in range(5) for a in ARROW(f"wy-a{k}", 0.9 + k * 0.08, 0.5)],
          IN(", ".join(f"#wy-t{k}" for k in range(40)), "pop", cue(W2, "số thread tăng"), 0.35, 0.045),
          IN("#wy-red", "fade", cue(W2, "số thread tăng"), 1.5), IN("#wy-inf", "zoomin", cue(W2, "không giới hạn"), 0.7),
          IN("#wy-bad", "up", cue(W2, "hệ thống sập")), SHAKE("#wy-srv, #wy-inf", cue(W2, "sập"))]),
        (W3, "Như quầy ngân hàng: giao dịch viên (thread), hàng chờ (queue), quầy phụ (max), từ chối (reject).",
         [OUT("#wy-u0, #wy-u1, #wy-u2, #wy-u3, #wy-u4, #wy-srv, #wy-inf, #wy-bad, #wy-a0, #wy-a1, #wy-a2, #wy-a3, #wy-a4", "blur", 0, 0.5),
          OUT(", ".join(f"#wy-t{k}" for k in range(40)), "fade", 0, 0.4), OUT("#wy-red", "fade", 0, 1.0), IN("#wy-blue", "fade", 0.3, 1.2),
          IN("#wy-c0", "up", cue(W3, "số giao dịch viên")), IN("#wy-c1", "up", cue(W3, "khách mới")),
          IN("#wy-c2", "up", cue(W3, "đông quá")), IN("#wy-c3", "up", cue(W3, "vẫn đông")), TINT("#wy-c3", TONE_HEX["red"], cue(W3, "từ chối"))]),
        ("Sáu tham số: core, max, thời gian giữ thread rảnh, hàng đợi, cách tạo thread, và chính sách từ chối.",
         "6 tham số: core, max, keepAlive, queue, threadFactory, rejection handler.",
         [OUT("#wy-c0, #wy-c1, #wy-c2, #wy-c3", "blur", 0, 0.5), IN("#wy-code", "up", 0.4, 0.8)]),
    ]),
    # ------------------------------------------------------------ flow: the four rules, shown on the diagram
    dict(id="flow", world=(1920, 1080), hud=hud("fl", "execute(task) đi qua 4 bước", "core → queue → max → reject")
         + mood("fl-red", "red", 1640, -100, 1100), cam="".join([
        board("fl"),
        job("fl-ka", *seat_task(0), "A", "green"),
        job("fl-kb", *queue_task(0), "B", "cyan"),
        job("fl-kc", *seat_task(2), "C", "violet"),
        job("fl-kd", *reject_task(0), "D", "red"),
        chip("fl-r1", 160, 770, "1 · chưa đủ core → tạo thread", "green"),
        chip("fl-r2", 1010, 770, "2 · đủ core → vào queue", "cyan"),
        chip("fl-r3", 160, 850, "3 · queue đầy → thêm thread tới max", "violet"),
        chip("fl-r4", 1010, 850, "4 · đã max → rejection policy", "red"),
        el("fl-o2", 820, 520, 120, None, "2", "glow r", "font-size:96px;--tone:var(--cyan)"),
        el("fl-o3", 1240, 105, 120, None, "3", "glow r", "font-size:96px;--tone:var(--violet)"),
    ]), beats=[
        (F1, "Phần 2: execute(task) đi qua 4 bước. Chưa đủ core thì tạo thread mới.",
         [IN("#fl-hud", "left", 0.1), *board_in("fl", 0.3),
          fly_task("#fl-ka", *seat_task(0), cue(F1, "Bước một") + 0.6), IN("#fl-g0", "zoomin", cue(F1, "tạo thread mới"), 0.6),
          FOCUS(700, 330, 1.3, cue(F1, "Bước một"), 1.6)]),
        ("Đủ thread lõi rồi thì đưa task vào hàng đợi.", "Đủ core thì đưa task vào queue.",
         [FOCUS(760, 500, 1.1, 0, 1.4), IN("#fl-g1", "zoomin", 0.1, 0.5), fly_task("#fl-kb", *queue_task(0), 0.9)]),
        (F3, "Queue đầy mà chưa tới max: tạo thêm thread. Đã max: rejection policy.",
         [PULSE("#fl-queue", 0.3),
          FOCUS(1180, 420, 1.15, 0, 1.6), fly_task("#fl-kc", *seat_task(2), cue(F3, "tạo thêm thread")), IN("#fl-g2", "zoomin", cue(F3, "tạo thêm thread") + 0.5, 0.6),
          fly_task("#fl-kd", *reject_task(0), cue(F3, "Đã max"), 0.9), IN("#fl-red", "fade", cue(F3, "Đã max") + 0.5, 1.0),
          SHAKE("#fl-kd", cue(F3, "từ chối"))]),
        (F4, "Phản trực giác: lấp đầy queue trước, rồi mới tăng thread lên max.",
         [HOME(0, 1.4), OUT("#fl-red", "fade", 0, 0.8), IN("#fl-r1, #fl-r2, #fl-r3, #fl-r4", "up", 0.9, 0.7, 0.15), DIM("#fl-pool, #fl-s0, #fl-s1, #fl-g0, #fl-g1, #fl-ka, #fl-rej, #fl-kd, #fl-caller", 0.2, 0.25),
          IN("#fl-o2", "zoomin", cue(F4, "lấp đầy hàng đợi"), 0.6), PULSE("#fl-queue", cue(F4, "lấp đầy hàng đợi") + 0.3),
          IN("#fl-o3", "zoomin", cue(F4, "rồi mới tăng"), 0.6), PULSE("#fl-s2, #fl-s3", cue(F4, "rồi mới tăng") + 0.3)]),
    ]),
    # ------------------------------------------------------------ sim: the 20 tasks of the opening question
    dict(id="sim", world=(1920, 1080), hud=hud("sm", "Mô phỏng: core 2, max 4, queue 10", "20 task, mỗi task chạy 1 giây")
         + mood("sm-red", "red", 1640, -100, 1100), cam="".join([
        board("sm"),
        "".join(job(f"sm-k{i}", *SIM[i], i, SIM_TONE[i]) for i in range(1, 21)),
        bignum("sm-n1", 200, 770, 330, "4", "đang chạy", "green sm"),
        bignum("sm-n2", 640, 770, 330, "10", "đang chờ", "cyan sm"),
        bignum("sm-n3", 1080, 770, 330, "6", "bị reject", "red sm"),
        chip("sm-sum", 1430, 800, "14 task xong sau 4,0 giây", "green"),
        el("sm-ord", 0, 930, 1920, None, "Thứ tự bắt đầu đo được: 1, 2, 13, 14, 3, 4, …, 12", "note r"),
    ]), beats=[
        (S1, "Phần 3: mô phỏng. Task 1, 2 tạo 2 thread core.",
         [IN("#sm-hud", "left", 0.1), *board_in("sm", 0.2, fast=True),
          FOCUS(700, 360, 1.2, cue(S1, "Task một") - 0.4, 1.4), fly_task("#sm-k1", *SIM[1], cue(S1, "Task một")), IN("#sm-g0", "zoomin", cue(S1, "Task một") + 0.5, 0.5),
          fly_task("#sm-k2", *SIM[2], cue(S1, "hai tạo")), IN("#sm-g1", "zoomin", cue(S1, "hai tạo") + 0.5, 0.5)]),
        ("Task ba tới mười hai vào hàng đợi, cho tới khi đầy mười chỗ.", "Task 3 → 12 vào queue, tới khi đầy 10 chỗ.",
         [FOCUS(800, 540, 1.1, 0, 1.4)] + [fly_task(f"#sm-k{i}", *SIM[i], 0.2 + (i - 3) * 0.26, 0.6) for i in range(3, 13)]
         + [PULSE("#sm-queue", 3.0)]),
        (S3, "Queue đầy: task 13, 14 tạo thêm thread, đạt max 4. Task 15 → 20 bị reject.",
         [FOCUS(1120, 440, 1.12, 0, 1.6), fly_task("#sm-k13", *SIM[13], cue(S3, "task mười ba")), IN("#sm-g2", "zoomin", cue(S3, "task mười ba") + 0.5, 0.5),
          fly_task("#sm-k14", *SIM[14], cue(S3, "mười bốn tạo")), IN("#sm-g3", "zoomin", cue(S3, "mười bốn tạo") + 0.5, 0.5),
          *[fly_task(f"#sm-k{i}", *SIM[i], cue(S3, "Từ task mười lăm") + (i - 15) * 0.22, 0.6) for i in range(15, 21)],
          IN("#sm-red", "fade", cue(S3, "Từ task mười lăm"), 1.2), SHAKE("#sm-rej", cue(S3, "từ chối"))]),
        (S4, "Chạy thật: 14 task xong sau 4.0 giây. Task 13, 14 chạy trước task 3: đừng dựa vào pool để giữ thứ tự.",
         [HOME(0, 1.4), OUT("#sm-red", "fade", 0, 1.0), IN("#sm-n1", "zoomin", 0.2, 0.6), IN("#sm-n2", "zoomin", 0.5, 0.6), IN("#sm-n3", "zoomin", 0.8, 0.6),
          IN("#sm-sum", "up", cue(S4, "mười bốn task xong")),
          PULSE("#sm-k13, #sm-k14", cue(S4, "task mười ba")), PULSE("#sm-k3", cue(S4, "trước task ba")),
          IN("#sm-ord", "up", cue(S4, "trước task ba"))]),
    ]),
    # ------------------------------------------------------------ policy: what happens to one more task when the pool is full
    dict(id="policy", world=(1920, 1080), hud=hud("pl", "Rejection policy", "Làm gì khi không nhận thêm được")
         + mood("pl-red", "red", 1640, -100, 1100), cam="".join([
        board("pl", reject=False),
        "".join(job(f"pl-k{i}", *SIM[i], i, SIM_TONE[i]) for i in range(1, 15)),
        "".join(box(f"pl-p{k}", 1430, 160 + k * 150, 400, 126, f'{icon(ico, 54)}<div><b>{t}</b><small>{s}</small></div>', tone, "pol")
                for k, (ico, t, s, tone) in enumerate([("xmark", "AbortPolicy", "mặc định · ném exception", "red"),
                                                       ("laptop", "CallerRunsPolicy", "thread gọi tự chạy", "amber"),
                                                       ("power", "DiscardPolicy", "lặng lẽ bỏ task mới", "violet"),
                                                       ("queue", "DiscardOldest", "bỏ task cũ nhất", "cyan")])),
        job("pl-a", 1340, 195, "21", "red"),
        job("pl-b", 1340, 345, "21", "amber"),
        job("pl-c", 1340, 495, "21", "violet"),
        job("pl-d", *queue_task(9), "21", "cyan"),
        chip("pl-d1", 160, 770, "DiscardPolicy chạy [1, 2, 3]: task 4, 5 biến mất, không log", "red"),
        chip("pl-d2", 160, 850, "DiscardOldestPolicy chạy [1, 4, 5]: task 2, 3 bị đẩy ra", "amber"),
        bignum("pl-ms", 220, 430, 620, "1005 ms", "vòng submit bị chậm lại", "amber"),
        console("pl-cr", 980, 400, 800, ["CallerRuns · 1 thread · queue 1 · 3 task × 1 s", "task chạy trên: main, pool-5-thread-1"]),
        el("pl-api", 980, 620, 800, None, "Job nền: CallerRuns. API: Abort rồi trả 503", "note green left r"),
    ]), beats=[
        (P1, "Phần 4: Abort (mặc định) ném exception · CallerRuns: thread gọi tự chạy · Discard bỏ task mới · DiscardOldest bỏ task cũ nhất.",
         [IN("#pl-hud", "left", 0.1), *board_in("pl", 0.1, reject=False, fast=True),
          IN(", ".join(f"#pl-g{k}" for k in range(4)), "fade", 0.3, 0.4),
          IN(", ".join(f"#pl-k{i}" for i in range(1, 15)), "fade", 0.4, 0.4, 0.02),
          FOCUS(1250, 440, 1.08, cue(P1, "Abort") - 0.3, 1.4), IN("#pl-p0", "left", cue(P1, "Abort")), fly_task("#pl-a", 1340, 195, cue(P1, "Abort") + 0.3, 0.8),
          IN("#pl-red", "fade", cue(P1, "ném exception"), 0.8), SHAKE("#pl-a", cue(P1, "ném exception") + 0.4),
          OUT("#pl-red", "fade", cue(P1, "Caller runs"), 0.8),
          HOME(cue(P1, "Caller runs") - 0.2, 1.2), IN("#pl-p1", "left", cue(P1, "Caller runs")), fly_task("#pl-b", 1340, 345, cue(P1, "Caller runs") + 0.2, 0.8),
          TO("#pl-b", {"x": -1190, "y": 70, "opacity": 0}, cue(P1, "tự chạy task"), 0.9), TINT("#pl-caller", TONE_HEX["amber"], cue(P1, "tự chạy task") + 0.6),
          IN("#pl-p2", "left", cue(P1, "Discard bỏ")), fly_task("#pl-c", 1340, 495, cue(P1, "Discard bỏ") + 0.2, 0.8),
          OUT("#pl-c", "blur", cue(P1, "task mới") + 0.6, 0.6),
          FOCUS(1000, 520, 1.08, cue(P1, "discard oldest") - 0.3, 1.3), IN("#pl-p3", "left", cue(P1, "discard oldest")),
          OUT("#pl-k3", "up", cue(P1, "task cũ nhất"), 0.5),
          TO(", ".join(f"#pl-k{i}" for i in range(4, 13)), {"x": -86}, cue(P1, "task cũ nhất") + 0.4, 0.6),
          fly_task("#pl-d", *queue_task(9), cue(P1, "task cũ nhất") + 0.6, 0.6)]),
        (P2, "Pool 1 thread, queue 2, 5 task: Discard âm thầm mất task 4, 5; DiscardOldest bỏ task 2, 3.",
         [HOME(0, 1.2), DIM("#pl-caller, #pl-pool, #pl-queue, " + ", ".join([f"#pl-s{k}" for k in range(4)] + [f"#pl-g{k}" for k in range(4)]
              + [f"#pl-k{i}" for i in range(1, 15) if i != 3] + ["#pl-a", "#pl-d", "#pl-w1", "#pl-w2"]), 0.1, 0.18),
          IN("#pl-d1", "left", cue(P2, "Discard âm thầm")), SHAKE("#pl-d1", cue(P2, "không một dòng log")),
          IN("#pl-d2", "left", cue(P2, "làm mất"))]),
        (P3, "CallerRuns (1 thread, queue 1, 3 task 1 s): vòng gửi chậm 1005 ms vì main tự chạy task. Đó là back-pressure.",
         [OUT("#pl-caller, #pl-pool, #pl-queue, #pl-d1, #pl-d2, #pl-a, #pl-d, #pl-w1, #pl-w2, "
              + ", ".join([f"#pl-s{k}" for k in range(4)] + [f"#pl-g{k}" for k in range(4)]
                          + [f"#pl-k{i}" for i in range(1, 15) if i != 3] + [f"#pl-p{k}" for k in (0, 2, 3)]), "blur", 0, 0.5),
          TO("#pl-p1", {"x": -1100, "y": -60}, 0.2, 0.9),
          IN("#pl-cr", "up", 0.6, 0.5), IN("#pl-cr-1", "type1", 1.0, 0.3),
          IN("#pl-ms", "zoomin", cue(P3, "chậm lại"), 0.7), IN("#pl-cr-2", "type1", cue(P3, "chính thread main"), 0.3),
          IN("#pl-api", "up", cue(P3, "back pressure"))]),
    ]),
    # ------------------------------------------------------------ factory traps: the queue that never ends, the threads that never stop
    dict(id="factory", world=(3840, 1080), hud=hud("fc", "Bẫy của các factory trong Executors", "Tiện, nhưng giấu cấu hình nguy hiểm")
         + mood("fc-red", "red", 960, -200, 1700) + mood("fc-blue", "cyan", 960, -200, 1700), cam="".join([
        config_panel("fc-fix", 160, 160, 820, [("core = max", "10 thread", "pill"),
                                               ("workQueue", "LinkedBlockingQueue · 2.147.483.647 chỗ", "pill")],
                     "Executors.newFixedThreadPool(10)", "red"),
        zone("fc-pool", 160, 400, 420, 300, "10 THREAD", "violet"),
        gears_grid("fc-g", 190, 440, 5, 2, 78, 60, "violet"),
        zone("fc-q", 640, 470, 3200, 140, "QUEUE · KHÔNG GIỚI HẠN", "red"),
        "".join(task(f"fc-t{k}", 670 + k * 76, 511, "", "red") for k in range(40)),
        bignum("fc-99", 2560, 660, 900, "99.990", "task nằm chờ trong RAM", "red"),
        chip("fc-ok", 2760, 900, "0 exception", "red"),
        config_panel("fc-cache", 160, 150, 820, [("core", "0", "pill"), ("max", "Integer.MAX_VALUE", "pill"),
                                                 ("workQueue", "SynchronousQueue · 0 chỗ", "pill")], "Executors.newCachedThreadPool()", "amber"),
        gears_grid("fc-cg", 160, 400, 16, 5, 72, 50, "red"),
        bignum("fc-2k", 1380, 760, 400, "2000", "thread hệ điều hành", "red"),
        config_panel("fc-good", 560, 230, 800, [("Core threads", (0.5, "4"), "slider"), ("Max threads", (1.0, "8"), "slider"),
                                                ("Queue", (0.4, "100 · có giới hạn"), "slider"), ("Rejection", "CallerRunsPolicy", "pill")],
                     "Tự cấu hình ThreadPoolExecutor", "green"),
        badge("fc-chk", 700, 600, "ok", "queue có giới hạn · reject có chủ đích"),
    ]), beats=[
        (X1, "Phần 5: newFixedThreadPool dùng LinkedBlockingQueue không giới hạn, nên không bao giờ reject.",
         [IN("#fc-hud", "left", 0.1), IN("#fc-fix", "up", cue(X1, "New fixed")), IN("#fc-pool", "fade", cue(X1, "New fixed") + 0.4),
          IN(", ".join(f"#fc-g{k}" for k in range(10)), "pop", cue(X1, "New fixed") + 0.6, 0.35, 0.04),
          IN("#fc-q", "fade", cue(X1, "hàng đợi không giới hạn"), 0.6), IN("#fc-red", "fade", cue(X1, "không bao giờ"), 1.2),
          IN(", ".join(f"#fc-t{k}" for k in range(40)), "pop", cue(X1, "hàng đợi không giới hạn") + 0.3, 0.3, 0.07)]),
        (X2, "Gửi 100.000 task chậm vào pool 10 thread: không lỗi, 99.990 task nằm chờ trong bộ nhớ.",
         [OUT("#fc-fix", "fade", 0.2, 0.5), FOCUS(2400, 600, 1.0, 0.4, 3.2), IN("#fc-99", "zoomin", cue(X2, "chín mươi chín"), 0.8),
          IN("#fc-ok", "up", cue(X2, "không lỗi gì") + 1.2)]),
        (X3, "newCachedThreadPool ngược lại: max vô hạn, 2000 task chậm là 2000 thread.",
         [HOME(0, 1.0), OUT("#fc-fix, #fc-pool, #fc-q, #fc-99, #fc-ok, " + ", ".join([f"#fc-g{k}" for k in range(10)] + [f"#fc-t{k}" for k in range(40)]), "blur", 0, 0.5),
          IN("#fc-cache", "up", 0.3), IN(", ".join(f"#fc-cg{k}" for k in range(80)), "pop", cue(X3, "max là vô hạn"), 0.3, 0.03),
          IN("#fc-2k", "zoomin", cue(X3, "hai nghìn thread"), 0.7)]),
        ("Ở production, hãy tự cấu hình hàng đợi có giới hạn, và chính sách từ chối rõ ràng.",
         "Production: tự cấu hình queue có giới hạn và rejection policy rõ ràng.",
         [OUT("#fc-cache, #fc-2k, " + ", ".join(f"#fc-cg{k}" for k in range(80)), "blur", 0, 0.5), OUT("#fc-red", "fade", 0, 1.0),
          IN("#fc-blue", "fade", 0.3, 1.2), IN("#fc-good", "up", 0.5), IN("#fc-chk", "zoomin", 2.2, 0.7)]),
    ]),
    # ------------------------------------------------------------ sizing: CPU vs I/O, the formula, then the real ceiling
    dict(id="size", world=(1920, 1080), hud=hud("sz", "Chọn kích thước pool", "CPU-bound hay I/O-bound")
         + mood("sz-red", "red", 960, -200, 1600) + mood("sz-blue", "cyan", 960, -200, 1600), cam="".join([
        box("sz-cpu", 160, 190, 760, 240, f'{icon("cpu", 76)}<div><b>CPU-bound</b><small>tính toán, nén, mã hoá</small><small>≈ số core (8 CPU → 8)</small></div>', "violet", "pol big"),
        box("sz-io", 1000, 190, 760, 240, f'{icon("clock", 76)}<div><b>I/O-bound</b><small>gọi API, query DB</small><small>nhiều hơn số core</small></div>', "cyan", "pol big"),
        el("sz-f", 0, 500, 1920, None, "threads ≈ core × (1 + chờ / CPU)", "glow r", "font-size:64px;--tone:var(--cyan)"),
        chip("sz-ex", 470, 610, "8 core · chờ API 200 ms · CPU 10 ms → 8 × (1 + 20)", "cyan"),
        bignum("sz-168", 700, 700, 520, "168", "thread", "cyan"),
        gears_grid("sz-g", 160, 200, 12, 5, 76, 54, "cyan"),
        wires(arrow("sz-w", [(1100, 390), (1380, 390)], "red")),
        nicon("sz-db", 1420, 280, "db", "Hikari · 10 connection", "red", 170),
        bignum("sz-158", 360, 640, 560, "158", "thread đứng chờ", "red"),
        zone("sz-pa", 160, 230, 760, 360, "POOL GỌI API CHẬM", "red"),
        gears_grid("sz-pg", 210, 290, 6, 3, 100, 70, "red"),
        zone("sz-pb", 1000, 230, 760, 360, "POOL VIỆC KHÁC", "green"),
        gears_grid("sz-qg", 1050, 290, 6, 3, 100, 70, "green"),
        el("sz-bh", 0, 650, 1920, None, "Tách pool theo loại việc (bulkhead): API chậm không kéo sập phần khác", "note green r"),
    ]), beats=[
        (Z1, "Phần 6: CPU-bound ≈ số core. I/O-bound cần nhiều thread hơn.",
         [IN("#sz-hud", "left", 0.1), IN("#sz-cpu", "left", cue(Z1, "Việc nặng CPU")), IN("#sz-io", "right", cue(Z1, "Việc chờ"))]),
        (Z2, "threads ≈ core × (1 + chờ / CPU). 8 core, chờ 200 ms, CPU 10 ms → 168.",
         [IN("#sz-f", "glowin", 0.3, 0.9), IN("#sz-ex", "up", cue(Z2, "Tám core")),
          IN("#sz-168", "zoomin", cue(Z2, "một trăm sáu mươi tám"), 0.7)]),
        (Z3, "Nhưng tài nguyên phía sau mới là giới hạn thật: Hikari 10 connection thì phần lớn thread đứng chờ.",
         [OUT("#sz-cpu, #sz-io, #sz-f, #sz-ex, #sz-168", "blur", 0, 0.5),
          IN(", ".join(f"#sz-g{k}" for k in range(60)), "pop", 0.4, 0.3, 0.02), IN("#sz-db", "blur", cue(Z3, "connection database")),
          *ARROW("sz-w", cue(Z3, "connection database") + 0.2, 0.6),
          TINT(", ".join(f"#sz-g{k}" for k in range(60) if k % 6), TONE_HEX["red"], cue(Z3, "phần lớn thread"), 0.8),
          IN("#sz-red", "fade", cue(Z3, "phần lớn thread"), 1.0), IN("#sz-158", "zoomin", cue(Z3, "đứng chờ"), 0.7)]),
        ("Và hãy tách pool theo loại việc, để một dịch vụ chậm không kéo sập phần khác.",
         "Tách pool theo loại việc (bulkhead), để một downstream chậm không kéo sập phần khác.",
         [OUT("#sz-db, #sz-158, #sz-w, " + ", ".join(f"#sz-g{k}" for k in range(60)), "blur", 0, 0.5), OUT("#sz-red", "fade", 0, 1.0),
          IN("#sz-blue", "fade", 0.3, 1.2), IN("#sz-pa", "fade", 0.4), IN(", ".join(f"#sz-pg{k}" for k in range(18)), "pop", 0.6, 0.3, 0.03),
          IN("#sz-pb", "fade", 1.0), IN(", ".join(f"#sz-qg{k}" for k in range(18)), "pop", 1.2, 0.3, 0.03), IN("#sz-bh", "up", 2.4)]),
    ]),
    # ------------------------------------------------------------ shutting down
    dict(id="stop", world=(1920, 1080), hud=hud("sp", "Tắt pool đúng cách", "shutdown, shutdownNow, awaitTermination")
         + mood("sp-red", "red", 960, -200, 1500), cam="".join([
        zone("sp-pool", 160, 200, 300, 280, "1 THREAD", "violet"),
        worker("sp-s0", 220, 250, 180, 210, "", "green"),
        job("sp-k1", 281, 380, 1, "green"),
        zone("sp-q", 540, 270, 420, 140, "QUEUE", "cyan"),
        zone("sp-list", 540, 520, 420, 140, "LIST<RUNNABLE> TRẢ VỀ", "amber"),
        "".join(job(f"sp-k{i}", 570 + (i - 2) * 96, 311, i, "cyan") for i in range(2, 6)),
        chip("sp-1", 1040, 200, "shutdown(): không nhận mới, chạy nốt queue", "green"),
        chip("sp-2", 1040, 290, "shutdownNow(): interrupt + trả về task chưa chạy", "amber"),
        chip("sp-3", 1040, 380, "awaitTermination(t): chờ tới khi tắt xong", "cyan"),
        job("sp-new", 600, 130, "6", "red"),
        nicon("sp-x", 680, 110, "xmark", "", "red", 70),
        nicon("sp-bolt", 345, 352, "bolt", "", "red", 64),
        bignum("sp-4", 1040, 500, 600, "4 task", "shutdownNow() trả về", "amber"),
        glass_tile("sp-t1", 330, 250, 150, "power", "shutdown()", "cyan"),
        glass_tile("sp-t2", 885, 250, 150, "hourglass", "awaitTermination(30s)", "violet"),
        glass_tile("sp-t3", 1440, 250, 150, "zap", "shutdownNow()", "amber"),
        wires(arrow("sp-a1", [(500, 325), (865, 325)], "cyan"), arrow("sp-a2", [(1055, 325), (1420, 325)], "amber")),
        chip("sp-if", 1110, 205, "hết giờ mà chưa xong", "amber"),
        el("sp-w", 360, 560, 1200, None, "shutdownNow() chỉ gọi interrupt(): task nuốt InterruptedException thì vẫn chạy tiếp", "warnbox r"),
    ]), beats=[
        (T1, "Phần 7: shutdown() chạy nốt việc đang chờ. shutdownNow() interrupt task đang chạy và trả về task chưa chạy.",
         [IN("#sp-hud", "left", 0.1), IN("#sp-pool, #sp-q", "fade", 0.3), IN("#sp-s0", "up", 0.4),
          IN("#sp-k1", "pop", 0.7), IN(", ".join(f"#sp-k{i}" for i in range(2, 6)), "pop", 0.9, 0.4, 0.08),
          IN("#sp-1", "left", cue(T1, "Shutdown ngừng")), FLY("#sp-new", -500, -60, cue(T1, "ngừng nhận") + 0.2, 0.6),
          IN("#sp-x", "pop", cue(T1, "ngừng nhận") + 0.8), OUT("#sp-new, #sp-x", "up", cue(T1, "vẫn chạy hết"), 0.5),
          PULSE(", ".join(f"#sp-k{i}" for i in range(2, 6)), cue(T1, "vẫn chạy hết") + 0.4),
          IN("#sp-2", "left", cue(T1, "Shutdown now")), IN("#sp-bolt", "zoomin", cue(T1, "interrupt task"), 0.5),
          IN("#sp-red", "fade", cue(T1, "interrupt task"), 1.0), SHAKE("#sp-k1", cue(T1, "interrupt task") + 0.4),
          IN("#sp-list", "fade", cue(T1, "trả về")),
          TO(", ".join(f"#sp-k{i}" for i in range(2, 6)), {"y": 250}, cue(T1, "trả về") + 0.3, 0.8)]),
        (T2, "Thử 1 thread, 5 task: shutdownNow() trả về 4 task, task đang chạy bị interrupt.",
         [IN("#sp-3", "left", 0.2), OUT("#sp-1, #sp-2, #sp-3", "fade", cue(T2, "gọi shutdown now"), 0.4),
          IN("#sp-4", "zoomin", cue(T2, "bốn task"), 0.7), PULSE("#sp-k1, #sp-bolt", cue(T2, "bị interrupt"))]),
        (T3, "Mẫu chuẩn: shutdown, awaitTermination, chưa xong mới shutdownNow. Nó chỉ gọi interrupt().",
         [OUT("#sp-pool, #sp-q, #sp-s0, #sp-bolt, #sp-list, #sp-4, " + ", ".join(f"#sp-k{i}" for i in range(1, 6)), "blur", 0, 0.5),
          OUT("#sp-red", "fade", 0, 0.8), IN("#sp-t1", "up", cue(T3, "shutdown,")), *ARROW("sp-a1", cue(T3, "chờ một khoảng") - 0.3, 0.6),
          IN("#sp-t2", "up", cue(T3, "chờ một khoảng")), IN("#sp-if", "up", cue(T3, "chưa xong")),
          *ARROW("sp-a2", cue(T3, "chưa xong"), 0.6), IN("#sp-t3", "up", cue(T3, "shutdown now")), IN("#sp-w", "up", cue(T3, "chỉ gọi interrupt"))]),
    ]),
    # ------------------------------------------------------------ Spring ThreadPoolTaskExecutor
    dict(id="spring", world=(1920, 1080), hud=hud("sg", "ThreadPoolTaskExecutor trong Spring", "Dùng cho @Async"), cam="".join([
        nicon("sg-leaf", 1560, 150, "leaf", "spring", "green", 110),
        config_panel("sg-code", 160, 180, 1060, [("corePoolSize", (0.5, "4"), "slider"), ("maxPoolSize", (1.0, "8"), "slider"),
                                                 ("queueCapacity", (0.4, "100"), "slider"), ("threadNamePrefix", "report-", "pill"),
                                                 ("rejectedExecutionHandler", "CallerRunsPolicy", "pill"),
                                                 ("waitForTasksToCompleteOnShutdown", True, "toggle")],
                     "@Bean ThreadPoolTaskExecutor reportExecutor", "cyan"),
        wires(arrow("sg-w1", [(1220, 368), (1320, 340)], "red"), arrow("sg-w2", [(1220, 422), (1320, 540)], "green")),
        el("sg-trap", 1330, 290, 460, None, "Mặc định queueCapacity = Integer.MAX_VALUE: đúng bẫy queue không giới hạn", "err r"),
        el("sg-name", 1330, 500, 460, None, "threadNamePrefix: đọc thread dump biết ngay pool nào", "note green left r"),
        el("sg-async", 160, 720, 1600, None, "@Async gọi từ chính class đó không chạy bất đồng bộ (self-invocation). ThreadLocal như MDC không tự sang thread của executor", "note left r"),
    ]), beats=[
        ("Phần tám: trong Spring, khai báo thread pool task executor làm bean, rồi dùng với async.",
         "Phần 8: khai báo ThreadPoolTaskExecutor làm bean, dùng với @Async.",
         [IN("#sg-hud", "left", 0.1), IN("#sg-leaf", "blur", 0.3), IN("#sg-code", "up", 0.5)]),
        ("Đừng để mặc định: dung lượng hàng đợi mặc định là vô hạn, mắc đúng cái bẫy vừa rồi.",
         "Đừng để mặc định: queueCapacity mặc định là Integer.MAX_VALUE.",
         [TO("#sg-code-r2", {"backgroundColor": "rgba(255, 79, 109, 0.16)"}, 0.3, 0.5), *ARROW("sg-w1", 0.5, 0.4), IN("#sg-trap", "up", 0.8), SHAKE("#sg-trap", 2.0)]),
        (G3, "Đặt threadNamePrefix để đọc log, thread dump. Gọi @Async từ chính class đó thì không chạy bất đồng bộ.",
         [TO("#sg-code-r2", {"backgroundColor": "rgba(62, 224, 143, 0.10)"}, 0.1, 0.5),
          TO("#sg-code-r3", {"backgroundColor": "rgba(62, 224, 143, 0.14)"}, 0.3, 0.5), *ARROW("sg-w2", 0.5, 0.4), IN("#sg-name", "up", 0.8), IN("#sg-async", "up", cue(G3, "Và nhớ"))]),
    ]),
    # ------------------------------------------------------------ outro
    dict(id="outro", world=(1920, 1080), hud="", cam="".join([
        el("ou-h", 0, 150, 1920, None, letters("Tóm tắt trong 4 dòng"), "h1 center r"),
        card4("ou-c", 230, 290, 340, 300, 30, [("queue", "core → queue", "→ max → reject"),
                                                ("shield", "Queue có giới hạn", "Executors.newFixed nguy hiểm"),
                                                ("cpu", "Kích thước", "core × (1 + chờ / CPU)"),
                                                ("power", "Tắt đúng cách", "shutdown + await")]),
        chip("ou-next", 760, 680, "Bài tiếp: CompletableFuture", "violet"),
        el("ou-cta", 0, 800, 1920, None, "Mở bài học tương tác để làm quiz và tự tay thử từng ví dụ", "cta r"),
    ]), beats=[
        (O1, "core → queue → max → reject · queue có giới hạn · kích thước theo chờ / CPU · shutdown rồi awaitTermination.",
         [TYPE("#ou-h", 0, 0.03), IN("#ou-c0", "up", cue(O1, "pool đi theo")), IN("#ou-c1", "up", cue(O1, "Luôn dùng")),
          IN("#ou-c2", "up", cue(O1, "Kích thước")), IN("#ou-c3", "up", cue(O1, "Và tắt pool"))]),
        ("Bài sau: Completable Future.", "Bài sau: CompletableFuture.", [IN("#ou-next", "pop", 0.3)]),
        ("Mở bài học tương tác để làm quiz, và tự tay thử từng ví dụ nhé.",
         "Mở bài học tương tác để làm quiz và tự tay thử từng ví dụ nhé.",
         [IN("#ou-cta", "blur", 0.2), PULSE("#ou-next", 1.4)]),
    ]),
]
