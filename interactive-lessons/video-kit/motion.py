"""Shared vocabulary for lesson videos: motion actions and markup helpers used by every <topic>-video/scenes.py.

Every scene has a `.cam` world that the camera can push into or pan across, a HUD layer
that stays fixed, and beats. A beat = (spoken text, caption, [actions]). Actions are
small dicts produced by the helpers below and turned into GSAP calls by build.py.
"""
import html
import json
import math
import re
from pathlib import Path

# ---------------------------------------------------------------- motion helpers

def IN(sel, kind="up", d=0.0, dur=0.6, stagger=0.0):
    return dict(a="in", sel=sel, kind=kind, d=d, dur=dur, stagger=stagger)


def OUT(sel, kind="fade", d=0.0, dur=0.45):
    return dict(a="out", sel=sel, kind=kind, d=d, dur=dur)


def TYPE(sel, d=0.0, each=0.035):
    return dict(a="type", sel=sel, d=d, each=each)


def DRAW(sel, d=0.0, dur=0.8):
    return dict(a="draw", sel=sel, d=d, dur=dur)


def FOCUS(x, y, scale, d=0.0, dur=1.3):
    """Move the camera so world point (x, y) sits at screen centre, zoomed by `scale`."""
    return dict(a="cam", x=round((960 - x) * scale, 1), y=round((540 - y) * scale, 1), scale=scale, d=d, dur=dur)


def HOME(d=0.0, dur=1.1):
    return dict(a="cam", x=0, y=0, scale=1, d=d, dur=dur)


def DIM(sel, d=0.0, level=0.22, blur=0):
    return dict(a="dim", sel=sel, d=d, level=level, blur=blur)


def PULSE(sel, d=0.0):
    return dict(a="pulse", sel=sel, d=d)


def FLOW(sel, d=0.0):
    """A glowing dot that keeps travelling along a drawn wire until the scene ends."""
    return dict(a="flow", sel=sel, d=d)


def COMET(id_, d=0.0, dur=0.8):
    """Send one bright comet (white head, coloured tail) along a trace(), once, start to end."""
    return dict(a="comet", sel=f"#{id_}", d=d, dur=dur)


def FLY(sel, dx, dy, d=0.0, dur=0.7, stagger=0.0):
    """Element travels into its authored place from (dx, dy) px away, e.g. a task chip flying from the caller to a slot."""
    return dict(a="fly", sel=sel, dx=dx, dy=dy, d=d, dur=dur, stagger=stagger)


def TINT(sel, colour, d=0.0, dur=0.8):
    """Retint a toned element (card rim, icon, wire) by tweening its --tone, e.g. red problem -> blue fixed."""
    return dict(a="to", sel=sel, props={"--tone": colour}, d=d, dur=dur, ease="power2.inOut")


TONE_HEX = dict(cyan="#5b8cff", green="#3ee08f", red="#ff4f6d", amber="#ffb547", violet="#a879ff")


_TIMING = {}


def use_timing(scenes_file):
    """Load measured take lengths (<project>/.tts/beats.json) so cue() can place an action on a word."""
    beats = Path(scenes_file).parent / ".tts" / "beats.json"
    if beats.exists():
        for b in json.loads(beats.read_text(encoding="utf-8")):
            # beats.json holds the paced length when pacing is on; cue() works on the raw take, so prefer the raw file
            raw = Path(b["wav"].replace("-p1.wav", ".wav"))
            _TIMING[b["spoken"]] = _raw_len(raw) or b["d"]


def _raw_len(path):
    try:
        import wave
        with wave.open(str(path)) as w:
            return w.getnframes() / w.getframerate()
    except Exception:
        return None


def cue(spoken, phrase, lead=0.0):
    """Seconds into the raw take where `phrase` starts (character share of the measured length; 16.5 chars/s before
    the first build). The build moves the result onto the paced take, so authors only ever think in words."""
    i = spoken.find(phrase)
    if i < 0:
        raise ValueError(f"cue: {phrase!r} not in {spoken!r}")
    total = _TIMING.get(spoken, len(spoken) / 16.5)
    return round(max(0.0, i / len(spoken) * total + lead), 2)


def LIGHT(sel, d=0.0):
    """Light up gnode()s: the glow layer pops in, like a circuit node receiving the pulse."""
    return dict(a="light", sel=sel, d=d)


def SHAKE(sel, d=0.0):
    return dict(a="shake", sel=sel, d=d)


def TO(sel, props, d=0.0, dur=0.6, ease="power3.inOut"):
    return dict(a="to", sel=sel, props=props, d=d, dur=dur, ease=ease)


def fit_to_audio(scenes, scenes_file, rate=14.5):
    """Retime a scene list to the measured narration.

    Authors place reveals assuming `rate` spoken characters per second. After a first build the real take lengths are in
    <project>/.tts/beats.json, so every action delay in a beat is scaled by (measured seconds / authored estimate) and
    the reveals keep their place in the sentence. Call it as the last line of scenes.py: fit_to_audio(SCENES, __file__).
    """
    beats = Path(scenes_file).parent / ".tts" / "beats.json"
    if not beats.exists():
        return
    known = {b["spoken"]: b["d"] for b in json.loads(beats.read_text(encoding="utf-8"))}
    for sc in scenes:
        for spoken, _caption, actions in sc["beats"]:
            if spoken in known:
                f = known[spoken] / (len(spoken) / rate)
                for a in actions:
                    a["d"] = round(a.get("d", 0) * f, 2)


# ---------------------------------------------------------------- markup helpers

def esc(s):
    return html.escape(s, quote=False)


def letters(text):
    """Split text into masked words for TYPE reveals: each word rises from behind its own mask (.w clips, .ch moves).
    Every letter is also its own .l span so a theme can reveal and shimmer letter by letter."""
    def word(w):
        return "".join(f'<span class="l">{esc(c)}</span>' for c in w)
    return " ".join(f'<span class="w"><span class="ch">{word(w)}</span></span>' for w in text.split(" "))


def el(id_, x, y, w, h, inner, cls="", style="", attrs=""):
    size = f"left:{x}px;top:{y}px;" + (f"width:{w}px;" if w else "") + (f"height:{h}px;" if h else "")
    return f'<div id="{id_}" class="abs {cls}" style="{size}{style}"{attrs}>{inner}</div>'


def box(id_, x, y, w, h, inner, tone="cyan", extra=""):
    return el(id_, x, y, w, h, inner, f"gbox {tone} r {extra}")


def chip(id_, x, y, text, tone="cyan", w=None):
    return el(id_, x, y, w, None, esc(text), f"chip {tone} r")


def big_title(id_, title, sub):
    """Chapter title card: a silver headline that rises word by word while the camera slowly dollies in
    (see build.py TYPE on a -big id), with the subtitle underneath."""
    return (el(f"{id_}-big", 0, 0, 1920, 1080, f'<div class="kin">{letters(title)}</div>', "kin-stage r")
            + el(f"{id_}-bsub", 0, 600, 1920, None, esc(sub), "kin-sub r"))


def hud(id_, title, sub):
    return el(f"{id_}-hud", 120, 64, 1400, None, f"<b>{esc(title)}</b><span>{esc(sub)}</span>", "hud r")


def arrow(id_, pts, tone="cyan", dashed=False, head=True):
    """Polyline/curve arrow drawn with stroke-dash; the head pops in after the line finishes.

    pts: [(x1, y1), (x2, y2)] straight, or [(x1, y1), (c1x, c1y), (c2x, c2y), (x2, y2)] cubic.
    """
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    if len(pts) == 2:
        d, (px, py) = f"M{x1} {y1} L{x2} {y2}", (x1, y1)
    else:
        (c1x, c1y), (c2x, c2y) = pts[1], pts[2]
        d, (px, py) = f"M{x1} {y1} C{c1x} {c1y} {c2x} {c2y} {x2} {y2}", (c2x, c2y)
    ang = math.atan2(y2 - py, x2 - px)
    s = 13
    hx = [(x2, y2), (x2 - s * math.cos(ang - 0.45), y2 - s * math.sin(ang - 0.45)),
          (x2 - s * math.cos(ang + 0.45), y2 - s * math.sin(ang + 0.45))]
    head_svg = ""
    if head:
        pts_s = " ".join(f"{a:.1f},{b:.1f}" for a, b in hx)
        head_svg = f'<polygon id="{id_}-h" class="ahead {tone}" points="{pts_s}"/>'
    dash = " dashed" if dashed else ""
    flow = "" if dashed or tone == "muted" else f'<path id="{id_}-f" class="flow {tone}" pathLength="1" d="{d}"/>'
    return (f'<g id="{id_}"><path id="{id_}-p" class="wire {tone}{dash}" pathLength="1" stroke-dashoffset="1" d="{d}"/>'
            + head_svg + flow + '</g>')


def rounded(pts, r):
    """Orthogonal polyline with each inner corner replaced by a quarter curve of radius r (clamped to half a segment)."""
    if r <= 0 or len(pts) < 3:
        return "M" + " L".join(f"{x} {y}" for x, y in pts)
    out = [f"M{pts[0][0]} {pts[0][1]}"]
    for (ax, ay), (bx, by), (cx, cy) in zip(pts, pts[1:], pts[2:]):
        r1 = min(r, math.hypot(bx - ax, by - ay) / 2, math.hypot(cx - bx, cy - by) / 2)
        ux, uy = (bx - ax) / (math.hypot(bx - ax, by - ay) or 1), (by - ay) / (math.hypot(bx - ax, by - ay) or 1)
        vx, vy = (cx - bx) / (math.hypot(cx - bx, cy - by) or 1), (cy - by) / (math.hypot(cx - bx, cy - by) or 1)
        out.append(f"L{bx - ux * r1:.1f} {by - uy * r1:.1f} Q{bx} {by} {bx + vx * r1:.1f} {by + vy * r1:.1f}")
    out.append(f"L{pts[-1][0]} {pts[-1][1]}")
    return " ".join(out)


def trace(id_, pts, tone="cyan", dashed=False, r=0):
    """Circuit trace: an orthogonal polyline that DRAW reveals ("#id-p") and COMET runs along (tail + head).
    r > 0 rounds the corners."""
    d = rounded(pts, r)
    dash = " dashed" if dashed else ""
    return (f'<g id="{id_}"><path id="{id_}-p" class="wire {tone}{dash}" pathLength="1" stroke-dashoffset="1" d="{d}"/>'
            f'<path id="{id_}-t" class="comet-tail {tone}" pathLength="1" d="{d}"/>'
            f'<path id="{id_}-k" class="comet-head {tone}" pathLength="1" d="{d}"/></g>')


def gnode(id_, x, y, w, h, inner, tone="cyan"):
    """Glossy circuit node with a hidden glow layer that LIGHT turns on."""
    return el(id_, x, y, w, h, f'<span class="lit"></span><span class="gn-in">{inner}</span>', f"gnode {tone} r")


def console(id_, x, y, w, lines):
    """Terminal box whose lines (ids <id>-1..n) are revealed one by one with IN(..., "type1")."""
    rows = "".join(f'<i id="{id_}-{i}">{esc(l)}</i>' for i, l in enumerate(lines, 1))
    return el(id_, x, y, w, None, f"<span>console</span>{rows}", "console")


def tile(id_, x, y, size, glyph):
    """App-icon tile (styled by the mono theme): dark rounded square with a dot matrix and a glowing white glyph."""
    return el(id_, x, y, size, size, icon(glyph, int(size * 0.55)), "tile r")


def wires(*arrows, w=1920, h=1080):
    return f'<svg class="wires" viewBox="0 0 {w} {h}" style="width:{w}px;height:{h}px">{"".join(arrows)}</svg>'


def ARROW(id_, d=0.0, dur=0.7):
    """Draw an arrow, pop its head, then send a light pulse along it (if it has one)."""
    return [DRAW(f"#{id_}-p", d, dur), IN(f"#{id_}-h", "pop", d + dur - 0.05, 0.25), FLOW(f"#{id_}-f", d + dur)]


def nicon(id_, x, y, name, label="", tone="cyan", size=110):
    """Neon line icon with a small uppercase label under it (GATEWAY, SERVER...)."""
    lab = f'<div class="nl">{esc(label)}</div>' if label else ""
    return el(id_, x, y, size, None, icon(name, size) + lab, f"nico {tone} r")


def bignum(id_, x, y, w, value, label="", tone="cyan"):
    """Hero number with a pill label under it ("200,000,000 / MONTHLY USERS")."""
    lab = f'<div class="bl">{esc(label)}</div>' if label else ""
    return el(id_, x, y, w, None, f'<div class="bv">{esc(value)}</div>{lab}', f"bignum {tone} r")


def slot(id_, x, y, w, h, tone="cyan", label="", dashed=False):
    """Empty place holder (thread seat, queue cell) with an optional caption under it."""
    lab = f'<span class="sl">{esc(label)}</span>' if label else ""
    return el(id_, x, y, w, h, lab, f"slot {tone} r" + (" dash" if dashed else ""))


def task(id_, x, y, n, tone="cyan", size=58):
    return el(id_, x, y, size, size, esc(str(n)), f"task {tone} r")


def zone(id_, x, y, w, h, label, tone="cyan", dashed=False):
    """Labelled region (THREAD POOL, QUEUE, REJECT) drawn as a faint neon frame."""
    return el(id_, x, y, w, h, f'<span class="zl">{esc(label)}</span>', f"zone {tone} r" + (" dash" if dashed else ""))


def mood(id_, tone, x=960, y=-120, size=1500):
    """Overhead light that colours the whole frame (put it in the scene's hud so the camera does not move it).
    Fade one in over another to say "problem" (red) or "fixed" (blue/green)."""
    return el(id_, x - size // 2, y - size // 2, size, size, "", f"mood {tone} r")


ICONS = {
    "lock": '<rect x="14" y="28" width="36" height="28" rx="5"/><path d="M21 28v-8a11 11 0 0 1 22 0v8"/><circle cx="32" cy="42" r="3"/>',
    "tree": '<rect x="24" y="6" width="16" height="12" rx="3"/><rect x="6" y="44" width="16" height="12" rx="3"/><rect x="42" y="44" width="16" height="12" rx="3"/><path d="M32 18v12M14 44V30h36v14"/>',
    "shapes": '<circle cx="20" cy="20" r="11"/><rect x="36" y="9" width="21" height="21" rx="3"/><path d="M8 56l12-20 12 20z"/><path d="M38 46h20M48 36v20"/>',
    "plug": '<path d="M24 6v12M40 6v12"/><rect x="16" y="18" width="32" height="16" rx="5"/><path d="M32 34v8a10 10 0 0 1-10 10h-8"/>',
    "eq": '<path d="M14 24h36M14 40h36"/>',
    "grid": '<rect x="8" y="12" width="48" height="40" rx="5"/><path d="M8 25h48M8 38h48M24 12v40M40 12v40"/>',
    "hash": '<path d="M26 8l-6 48M44 8l-6 48M12 23h42M10 41h42"/>',
    "quote": '<path d="M12 20h16v14q0 10-12 14M36 20h16v14q0 10-12 14"/>',
    "shield": '<path d="M32 6l22 8v16c0 14-10 24-22 28C20 54 10 44 10 30V14z"/>',
    "box": '<path d="M8 22l24-12 24 12-24 12z"/><path d="M8 22v22l24 12 24-12V22"/><path d="M32 34v22"/>',
    "split": '<circle cx="12" cy="32" r="5"/><path d="M17 32h10c6 0 8-16 16-16h6M27 32c6 0 8 16 16 16h6"/><circle cx="54" cy="16" r="4"/><circle cx="54" cy="48" r="4"/>',
    "share": '<circle cx="16" cy="32" r="7"/><circle cx="48" cy="14" r="7"/><circle cx="48" cy="50" r="7"/><path d="M22 28l20-10M22 36l20 10"/>',
}


# Lucide icons (ISC, video-kit/lucide/LICENSE): consistent 24-grid line icons. Short aliases keep scenes readable.
LUCIDE_DIR = Path(__file__).resolve().parent / "lucide"
LUCIDE_ALIAS = dict(gear="cog", db="database", bolt="zap", xmark="circle-x", check="circle-check", bank="landmark",
                    queue="list-ordered", thread="cog", phone="smartphone", panel="sliders-horizontal")


def lucide(name):
    """Inner markup of a Lucide icon (its <path>/<circle>/... children), or None when there is no such file."""
    f = LUCIDE_DIR / f"{LUCIDE_ALIAS.get(name, name)}.svg"
    if not f.exists():
        return None
    body = f.read_text(encoding="utf-8")
    return body[body.index(">", body.index("<svg")) + 1:body.rindex("</svg>")].strip()


def icon(name, size=64):
    """Hand-drawn 64-grid icons (older videos) win by name; anything else is looked up in Lucide."""
    if name in ICONS:
        return f'<svg class="ico" viewBox="0 0 64 64" width="{size}" height="{size}">{ICONS[name]}</svg>'
    inner = lucide(name)
    if inner is None:
        raise KeyError(f"icon {name!r}: not a built-in icon and no video-kit/lucide/{name}.svg")
    return f'<svg class="ico lu" viewBox="0 0 24 24" width="{size}" height="{size}">{inner}</svg>'


def win(title):
    """Title bar with three dots, the reference's "app window" look."""
    return f'<div class="win-h"><i></i><i></i><i></i><span>{esc(title)}</span></div>'


def card4(prefix, x0, y, w, h, gap, items, tone="cyan"):
    """A row of icon cards (any count, despite the name): items = [(icon, title, subtitle)]."""
    out = []
    for i, (ico, title, sub) in enumerate(items):
        out.append(box(f"{prefix}{i}", x0 + i * (w + gap), y, w, h,
                       f'{icon(ico)}<b>{esc(title)}</b><small>{esc(sub)}</small>', tone, "card"))
    return "".join(out)


JAVA_KW = ("public|private|protected|class|interface|extends|implements|return|new|void|if|throw|static|"
           "final|long|int|boolean|default|abstract|var|for")
TOKEN = re.compile(r'(?P<c>//[^\n]*)|(?P<s>"[^"]*")|(?P<k>\b(?:' + JAVA_KW + r')\b)'
                   r'|(?P<t>\b[A-Z][A-Za-z]+\b)|(?P<f>\b[a-z][A-Za-z]*(?=\())|(?P<x>.)', re.S)


def code(src):
    """Single-pass Java highlighter (inserted spans are never re-matched)."""
    out = []
    for m in TOKEN.finditer(src.strip("\n")):
        kind, text = m.lastgroup, esc(m.group())
        out.append(text if kind == "x" else f'<span class="{kind}">{text}</span>')
    return "<pre>" + "".join(out) + "</pre>"
