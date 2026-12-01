"""Static, retintable lesson art. Coordinates mark the top left of the body.

Each wrapper has the given id and class ``r``. Docstrings list child id suffixes
(all prefixed with the wrapper id). Child elements reveal with their wrapper.
"""

from html import escape

from motion import el, lucide

_TONE = "var(--tone,#5b8cff)"
_BODY = "#0b0f2a"
_SURFACE = "#141a3d"
_RIM = "rgba(150,170,255,.35)"
_INK = "#f2f4ff"
_LABEL = "font:600 18px/1.3 var(--font,'Be Vietnam Pro',sans-serif);letter-spacing:.12em;text-transform:uppercase;color:#9aa3d6;"


def _mix(percent, base="transparent"):
    return f"color-mix(in srgb,{_TONE} {percent}%,{base})"


def _wrap(id_, x, y, w, h, inner, tone, style=""):
    return el(escape(id_), x, y, w, h, inner, f"r {escape(tone)}", style)


def _label(id_, text, below=True):
    if not text:
        return ""
    pos = "position:absolute;top:calc(100% + 14px);left:50%;transform:translateX(-50%);white-space:nowrap;" if below else ""
    return f'<div id="{id_}-label" style="{_LABEL}{pos}">{escape(text)}</div>'


def _svg(w, h, inner):
    return (f'<svg aria-hidden="true" width="{w}" height="{h}" viewBox="0 0 {w} {h}" '
            f'style="display:block;overflow:visible" stroke-linecap="round" stroke-linejoin="round">{inner}</svg>')


def _glyph(id_, name, size, stroke=_INK):
    inner = lucide(name)
    if inner is None:
        raise KeyError(f"No bundled Lucide icon: {name!r}")
    return (f'<svg id="{id_}-glyph" aria-hidden="true" viewBox="0 0 24 24" width="{size}" height="{size}" '
            f'style="display:block" fill="none" stroke="{stroke}" stroke-width="{2.2 * 24 / size:.3f}" '
            f'stroke-linecap="round" stroke-linejoin="round">{inner}</svg>')


def _frame(fill=_BODY, rim=_RIM, radius=16, dashed=False):
    return f'background:{fill};border:1.5px {"dashed" if dashed else "solid"} {rim};border-radius:{radius}px;'


def glass_tile(id_, x, y, size, icon_name, label="", tone="cyan"):
    """Glass app tile. Child IDs: -body, -glyph, optional -label."""
    i = escape(id_)
    fill = f'linear-gradient(180deg,{_mix(69, _SURFACE)},{_mix(24, _BODY)})'
    body = (f'<div id="{i}-body" style="position:absolute;inset:0;display:grid;place-items:center;'
            f'{_frame(fill, _mix(64, _RIM), round(size * .21))}box-shadow:inset 0 2px 0 rgba(255,255,255,.17);">'
            f'{_glyph(i, icon_name, round(size * .47))}</div>')
    return _wrap(id_, x, y, size, size, body + _label(i, label), tone)


def server_rack(id_, x, y, w=150, h=190, label="", tone="cyan", rows=4, state="idle"):
    """Rack with idle or busy LEDs. IDs: -body, -header, -status, -dots,
    -row0…, -led0…, -vents0… (zero-based), optional -label.
    """
    i = escape(id_)
    step = (h - 50) / max(1, rows)
    bays = []
    for n in range(rows):
        top = 39 + n * step
        mid = top + (step - 5) / 2
        bays.append(
            f'<g id="{i}-row{n}"><rect x="11" y="{top:g}" width="{w-22}" height="{step-5:g}" rx="5" '
            f'fill="{_SURFACE}" stroke="{_mix(22, _RIM)}" stroke-width="1.5"/>'
            f'<circle id="{i}-led{n}" cx="23" cy="{mid:g}" r="3" fill="{_TONE}" '
            f'opacity="{1 if state == "busy" else .36}"/>'
            f'<path id="{i}-vents{n}" d="M{w-58} {mid-2.5:g}h34m-34 5h23" fill="none" '
            f'stroke="{_RIM}" stroke-width="1.5"/></g>'
        )
    dots = ''.join(f'<circle cx="{w-offset}" cy="20" r="2.2"/>' for offset in (19, 27, 35))
    body = (f'<rect id="{i}-body" x="1" y="1" width="{w-2}" height="{h-2}" rx="14" '
            f'fill="{_BODY}" stroke="{_mix(36, _RIM)}" stroke-width="1.5"/>'
            f'<g id="{i}-header"><path d="M12 32H{w-12}" stroke="{_RIM}" stroke-width="1.5"/>'
            f'<circle id="{i}-status" cx="23" cy="20" r="3.5" fill="{_TONE}"/>'
            f'<g id="{i}-dots" fill="#9aa3d6">{dots}</g></g>{"".join(bays)}')
    return _wrap(id_, x, y, w, h, _svg(w, h, body) + _label(i, label), tone)


def database(id_, x, y, w=130, label="", tone="cyan"):
    """Stack of three discs. IDs: -disc0…2 and -led0…2 (top down), optional -label."""
    i = escape(id_)
    r = w / 2 - 1
    ry, step = w * .135, w * .265
    h = 1 + 2 * ry + 3 * step
    discs = []
    for n in reversed(range(3)):
        top = 1 + ry + n * step
        bottom = top + step
        discs.append(
            f'<g id="{i}-disc{n}" stroke="{_mix(34, _RIM)}" stroke-width="1.5">'
            f'<path d="M1 {top:g}V{bottom:g}a{r:g} {ry:g} 0 0 0 {2*r:g} 0V{top:g}Z" fill="{_BODY}"/>'
            f'<ellipse cx="{w/2:g}" cy="{top:g}" rx="{r:g}" ry="{ry:g}" fill="{_mix(18, _SURFACE)}"/>'
            f'<g id="{i}-led{n}" fill="var(--amber,#ffb547)" stroke="none">'
            f'<circle cx="{w*.72:g}" cy="{bottom+ry*.45:g}" r="2.5"/>'
            f'<circle cx="{w*.78:g}" cy="{bottom+ry*.34:g}" r="2.5" opacity=".45"/></g></g>'
        )
    return _wrap(id_, x, y, w, h, _svg(w, h, ''.join(discs)) + _label(i, label), tone)


def worker(id_, x, y, w=180, h=210, label="", tone="green", dashed=False):
    """Thread card; dashed means not created. IDs: -body, -glyph, -track,
    -bar (CSS width, initially 44% or 0% when dashed), -slot, optional -label.
    Center a job at local (w/2, h-50); slot is 68px high.
    """
    i = escape(id_)
    body = (f'<div id="{i}-body" style="position:absolute;inset:0;'
            f'{_frame(_BODY, _mix(43, _RIM), dashed=dashed)}opacity:{.55 if dashed else 1};">'
            f'<div style="position:absolute;inset:0 0 108px;display:grid;place-items:center;">{_glyph(i, "cog", 44)}</div>'
            f'<div id="{i}-track" style="position:absolute;left:18px;right:18px;bottom:98px;height:4px;'
            f'border-radius:4px;background:{_mix(17, _SURFACE)};overflow:hidden;">'
            f'<div id="{i}-bar" style="height:100%;width:{0 if dashed else 44}%;background:{_TONE};border-radius:4px;"></div></div>'
            f'<div id="{i}-slot" style="position:absolute;left:12px;right:12px;bottom:14.5px;height:68px;'
            f'{_frame(_SURFACE, _RIM, 9, dashed)}"></div></div>')
    return _wrap(id_, x, y, w, h, body + _label(i, label), tone)


def queue_lane(id_, x, y, cells=10, cell=72, gap=14, label="", tone="cyan", unbounded=False):
    """Queue outline. IDs: -body, -c0… (zero-based), optional -label.
    Cell n starts at local (12 + n * (cell + gap), 12). Unbounded masks
    the last two cell widths of the body; sibling job chips are not masked.
    """
    i = escape(id_)
    h = cell + 24
    w = 24 + cells * cell + max(0, cells - 1) * gap
    fade = max(0, w - 2 * (cell + gap))
    mask = f'mask-image:linear-gradient(to right,#000 {fade}px,transparent);' if unbounded else ''
    slots = ''.join(
        f'<div id="{i}-c{n}" style="position:absolute;left:{12+n*(cell+gap)}px;top:12px;'
        f'width:{cell}px;height:{cell}px;{_frame(_SURFACE, _RIM, 9)}"></div>' for n in range(cells)
    )
    body = (f'<div id="{i}-body" style="position:absolute;inset:0;{mask}">'
            f'<div style="position:absolute;inset:0;{_frame(_BODY, _mix(34, _RIM))}"></div>{slots}</div>')
    return _wrap(id_, x, y, w, h, body + _label(i, label), tone)


def job(id_, x, y, n, tone="cyan", size=58):
    """Numbered ticket. IDs: -body, -number."""
    i = escape(id_)
    edge, right, mid = size - 1, size - 8, size / 2
    d = (f'M8 1H{right}Q{edge} 1 {edge} 8V{mid-5:g}q-9 5 0 10V{right}'
         f'Q{edge} {edge} {right} {edge}H8Q1 {edge} 1 {right}V{mid+5:g}q9 -5 0 -10V8Q1 1 8 1Z')
    body = _svg(size, size, f'<path id="{i}-body" d="{d}" fill="{_mix(25, _SURFACE)}" '
                           f'stroke="{_mix(78, _RIM)}" stroke-width="1.5"/>')
    number = (f'<div id="{i}-number" style="position:absolute;inset:0;display:grid;place-items:center;'
              f'font:700 {size*.40:g}px/1 var(--mono,monospace);color:{_INK};">{escape(str(n))}</div>')
    return _wrap(id_, x, y, size, size, body + number, tone)


def config_panel(id_, x, y, w, rows, title="", tone="cyan"):
    """Settings panel. Slider value: fraction or (fraction, display value).
    Toggle value: bool. Pill value: display text. IDs: -body, optional -title,
    -rN, -nameN, -vN (display value), -tN and -kN (slider/toggle track and knob).
    Knob CSS left is relative to its track. Indices start at zero.
    """
    i = escape(id_)
    content = []
    if title:
        content.append(f'<div id="{i}-title" style="{_LABEL}padding:18px 20px 12px;">{escape(title)}</div>')
    pill = f'{_frame(_mix(13, _SURFACE), _mix(34, _RIM), 8)}padding:5px 10px;'
    for n, (label, value, kind) in enumerate(rows):
        control = ""
        if kind in ("slider", "toggle"):
            if kind == "slider":
                fraction, display = value if isinstance(value, (tuple, list)) else (value, f'{float(value):.0%}')
                fraction = float(fraction)
                if not 0 <= fraction <= 1:
                    raise ValueError("slider fraction must be between 0 and 1")
                width, height, knob = 118, 5, 13
                fill = f'linear-gradient(to right,{_TONE} {fraction:.2%},{_SURFACE} {fraction:.2%})'
            else:
                if not isinstance(value, bool):
                    raise ValueError("toggle value must be a bool")
                fraction, display = int(value), "On" if value else "Off"
                width, height, knob = 40, 20, 12
                fill = _mix(45, _SURFACE) if value else _SURFACE
            offset = 3 + knob / 2 + fraction * (width - 6 - knob)
            control = (f'<div id="{i}-t{n}" style="position:relative;flex:none;width:{width}px;height:{height}px;'
                       f'background:{fill};border-radius:999px;box-shadow:inset 0 0 0 1px {_RIM};">'
                       f'<div id="{i}-k{n}" style="position:absolute;left:{offset:g}px;top:50%;transform:translate(-50%,-50%);'
                       f'width:{knob}px;height:{knob}px;background:{_INK};border-radius:50%;"></div></div>')
        elif kind == "pill":
            display = value
        else:
            raise ValueError(f"unknown config row kind: {kind!r}")
        border = f'border-top:1px solid {_mix(18, _RIM)};' if content else ''
        content.append(
            f'<div id="{i}-r{n}" style="display:flex;align-items:center;gap:12px;min-height:54px;'
            f'padding:8px 20px;{border}"><span id="{i}-name{n}" style="margin-right:auto;'
            f'font:600 19px var(--font,sans-serif);">{escape(label)}</span>{control}'
            f'<span id="{i}-v{n}" style="white-space:nowrap;{pill if kind == "pill" else ""}">{escape(str(display))}</span></div>'
        )
    body = (f'<div id="{i}-body" style="{_frame(_BODY, _mix(42, _RIM))}color:{_INK};'
            f'font:600 17px var(--mono,monospace);">{"".join(content)}</div>')
    return _wrap(id_, x, y, w, None, body, tone)


_DEVICES = {
    "laptop": ('M16 75V24q0-6 6-6h66q6 0 6 6v51Z M16 75H94l13 12q-2 5-7 5H10q-5 0-7-5Z',
               '<rect x="23" y="25" width="64" height="43" rx="3"/>', 'M47 82h16'),
    "phone": ('M38 9h34q9 0 9 9v74q0 9-9 9H38q-9 0-9-9V18q0-9 9-9Z',
              '<rect x="35" y="23" width="40" height="64" rx="4"/>', 'M51 17h8m-9 77h10'),
    "monitor": ('M48 73h14v16h14v8H34v-8h14Z M12 15h86q6 0 6 6v48q0 6-6 6H12q-6 0-6-6V21q0-6 6-6Z',
                '<rect x="13" y="22" width="84" height="41" rx="3"/>', 'M52 69h6'),
}


def client(id_, x, y, kind="laptop", label="", tone="cyan", size=110):
    """Client device or user group. IDs: -body, -screen and -detail (devices),
    -glyph (users), optional -label.
    """
    i = escape(id_)
    if kind == "users":
        body = (f'<div id="{i}-body" style="position:absolute;inset:10%;display:grid;place-items:center;'
                f'{_frame(_mix(16, _BODY), _mix(44, _RIM), 20)}">{_glyph(i, "users", round(size*.48))}</div>')
    else:
        outline, screen, detail = _DEVICES[kind]
        body = (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 110 110" '
                f'style="display:block" stroke-linecap="round" stroke-linejoin="round">'
                f'<path id="{i}-body" d="{outline}" fill="{_BODY}" stroke="{_mix(51, _RIM)}" '
                f'stroke-width="2" vector-effect="non-scaling-stroke"/>'
                f'<g id="{i}-screen" fill="{_mix(26, _SURFACE)}">{screen}</g>'
                f'<path id="{i}-detail" d="{detail}" fill="none" stroke="{_INK}" stroke-width="1.5" '
                f'vector-effect="non-scaling-stroke"/></svg>')
    return _wrap(id_, x, y, size, size, body + _label(i, label), tone)


def badge(id_, x, y, kind="clock", text="", tone=None):
    """Status pill. IDs: -glyph, optional -text. With no text, kind names it."""
    name, default = {"clock": ("clock", "cyan"), "error": ("circle-x", "red"),
                     "ok": ("circle-check", "green"), "warn": ("triangle-alert", "amber")}[kind]
    i = escape(id_)
    label = f'<span id="{i}-text">{escape(text)}</span>' if text else ''
    style = (f'display:inline-flex;align-items:center;gap:9px;padding:8px 12px;white-space:nowrap;'
             f'{_frame(_mix(14, _BODY), _mix(48, _RIM), 999)}font:600 18px var(--font,sans-serif);color:{_INK};')
    attrs = f' role="img" aria-label="{kind}"' if not text else ''
    return el(i, x, y, None, None, _glyph(i, name, 20, _TONE) + label, f'r {escape(tone or default)}', style, attrs)


def burst(id_, x, y, tone="red"):
    """Static impact mark. IDs: -ring, -rays."""
    i = escape(id_)
    shape = (f'<g fill="none" stroke="{_TONE}" stroke-width="2">'
             f'<circle id="{i}-ring" cx="36" cy="36" r="15"/>'
             f'<path id="{i}-rays" d="M36 4v12m0 40v12M4 36h12m40 0h12M13 13l9 9m28 28 9 9M59 13l-9 9M22 50l-9 9"/></g>')
    return _wrap(id_, x, y, 72, 72, _svg(72, 72, shape), tone)


def title_word(id_, text, y=120, accent=None, tone="cyan"):
    """Top-centered concept title. ID -accent wraps the first matching substring."""
    i = escape(id_)
    if accent and accent in text:
        before, match, after = text.partition(accent)
        inner = f'{escape(before)}<span id="{i}-accent" style="color:{_TONE};">{escape(match)}</span>{escape(after)}'
    else:
        inner = escape(text)
    return _wrap(id_, 0, y, 1920, None, inner, tone,
                 f'text-align:center;font:800 82px/1.08 var(--font,sans-serif);letter-spacing:-.045em;color:{_INK};')
