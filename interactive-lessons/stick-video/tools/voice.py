"""Narration for one stick-figure video: script.json -> audio/vo.wav -> Whisper word times -> web/words.js.

    RENDER_HOST=user@host RENDER_KEY=~/.ssh/key ../.tts-env/bin/python tools/voice.py <topic>

script.json is a list of lines: {"say": text the voice reads (English terms respelled), "cap": caption text,
"gap": optional pause after the line in seconds}. TTS runs on the render box through video-kit/remote_tts.py;
each line's WAV is cached by a hash of its text, so editing one line re-synthesises only that line.
words.js holds WORDS (caption words with times), SENT (start time of every spoken word, per line) and VO_END.
"""
import difflib
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]
KIT = ROOT.parent / "video-kit"
SR = 44100
LEAD, TEMPO, DEFAULT_GAP = 0.3, 0.93, 0.6
NUM = {"không": "0", "một": "1", "hai": "2", "ba": "3", "bốn": "4", "năm": "5", "sáu": "6", "bảy": "7", "tám": "8", "chín": "9", "mười": "10"}
norm = lambda w: re.sub(r"[^\w]", "", w.lower())


def synth(topic, lines):
    audio = topic / "audio"
    audio.mkdir(exist_ok=True)
    outs = [audio / f"tts-{hashlib.sha1(l['say'].encode()).hexdigest()[:10]}.wav" for l in lines]
    jobs = [dict(text=l["say"], out=str(o)) for l, o in zip(lines, outs) if not o.exists()]
    if jobs:
        spec = audio / "jobs.json"
        spec.write_text(json.dumps(dict(voice="Hải Đăng", jobs=jobs), ensure_ascii=False), encoding="utf-8")
        subprocess.run([sys.executable, str(KIT / "remote_tts.py"), str(KIT / "vieneu_synth.py"), str(spec)], check=True)
    return outs


def load(path):
    """Decode, resample to SR mono and slow down slightly (the voice reads fast for a cartoon)."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-af", f"atempo={TEMPO}", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32)


def assemble(topic, lines, outs):
    parts, t = [np.zeros(int(LEAD * SR), np.float32)], LEAD
    for i, (l, o) in enumerate(zip(lines, outs)):
        x = load(o)
        parts.append(x); t += len(x) / SR
        if i < len(lines) - 1:
            g = l.get("gap", DEFAULT_GAP); parts.append(np.zeros(int(g * SR), np.float32)); t += g
    vo = np.concatenate(parts)
    sf.write(topic / "audio" / "vo.wav", vo, SR)
    return vo


def whisper(topic, vo, prompt):
    from faster_whisper import WhisperModel
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(topic / "audio" / "vo.wav"), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                         check=True, capture_output=True).stdout
    m = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
    segs, _ = m.transcribe(np.frombuffer(pcm, np.float32), language="vi", beam_size=5, word_timestamps=True, initial_prompt=prompt)
    return [dict(w=w.word.strip(), s=round(w.start, 3), e=round(w.end, 3)) for s in segs for w in s.words]


def align(said, heard):
    """Time for every script word: matched words take Whisper's time, the rest are interpolated between neighbours."""
    a, b = [norm(w) for w in said], [norm(h["w"]) for h in heard]
    times = [None] * len(said)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = (heard[blk.b + k]["s"], heard[blk.b + k]["e"])
    known = [i for i, t in enumerate(times) if t]
    print(f"aligned {len(known)}/{len(said)} script words to Whisper")
    for i, t in enumerate(times):
        if t:
            continue
        lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
        s0 = times[lo][1] if lo is not None else 0.0
        s1 = times[hi][0] if hi is not None else heard[-1]["e"]
        n0 = lo if lo is not None else -1; n1 = hi if hi is not None else len(said)
        f = (i - n0) / (n1 - n0); s = s0 + (s1 - s0) * f
        times[i] = (round(s, 3), round(s + (s1 - s0) / (n1 - n0), 3))
    return times


def words_js(topic, lines, times, end):
    words, starts, i = [], [], 0
    for si, l in enumerate(lines):
        sp = l["say"].split(); tm = times[i:i + len(sp)]; i += len(sp)
        starts.append([t[0] for t in tm])
        cap = l["cap"].split()
        k = 0  # common prefix, numbers spoken as words may be digits in the caption
        while k < min(len(cap), len(sp)) and norm(cap[k]) in (norm(sp[k]), NUM.get(norm(sp[k]), "#")):
            k += 1
        for j, c in enumerate(cap):
            src = j if j < k else k + int((j - k) * (len(sp) - k) / max(1, len(cap) - k))
            nxt = tm[src + 1][0] if src + 1 < len(tm) else tm[-1][1]
            words.append(dict(w=c, s=tm[src][0], e=round(min(nxt, tm[src][0] + 1.2), 3), line=si))
        words[-1]["e"] = tm[-1][1]
    with open(topic / "web" / "words.js", "w", encoding="utf-8") as f:
        f.write("const WORDS=" + json.dumps(words, ensure_ascii=False) + ";\n")
        f.write("const SENT=" + json.dumps(starts) + ";\n")
        f.write("const VO_END=" + str(end) + ";\n")
    for si, st in enumerate(starts):  # handy when timing shots
        print(si, " ".join(f"{w}@{t:.2f}" for w, t in zip(lines[si]["say"].split(), st)))


def main(name, *flags):
    topic = ROOT / name
    lines = json.loads((topic / "script.json").read_text(encoding="utf-8"))
    vo = assemble(topic, lines, synth(topic, lines))
    # Whisper is slow on CPU: reuse its words while the narration audio is byte-identical.
    wj, key = topic / "audio" / "whisper.json", hashlib.sha1(vo.tobytes()).hexdigest()[:12]
    cached = json.loads(wj.read_text(encoding="utf-8")) if wj.exists() else {}
    if isinstance(cached, dict) and cached.get("vo") == key and "--rewhisper" not in flags:
        heard = cached["words"]
    else:
        heard = whisper(topic, vo, " ".join(l["say"] for l in lines))
        wj.write_text(json.dumps(dict(vo=key, words=heard), ensure_ascii=False), encoding="utf-8")
    said = [w for l in lines for w in l["say"].split()]
    words_js(topic, lines, align(said, heard), round(len(vo) / SR, 3))
    print(f"vo {len(vo) / SR:.2f}s")


if __name__ == "__main__":
    main(*sys.argv[1:])
