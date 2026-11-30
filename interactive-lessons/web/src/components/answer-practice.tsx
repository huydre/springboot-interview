import { useEffect, useMemo, useState } from "react";
import { markStudyDay } from "../lib/cloud-progress";
import { keyPoints, suggestCovered } from "../lib/answer-match";
import "../styles/practice.css";

type Lang = "vi" | "en";
type Saved = { text: string; ticks: number[]; lang: Lang };
const keyOf = (slug: string) => `interviewlab.${slug}.answer`;
const load = (slug: string): Saved | null => {
  try { return JSON.parse(localStorage.getItem(keyOf(slug)) || "null"); } catch { return null; }
};

const SPEAK_SECONDS = 60;
const RUBRIC = [
  "Cơ chế: nói được nó chạy thế nào, không chỉ tên gọi",
  "Ví dụ: có một ví dụ nhỏ, cụ thể",
  "Giới hạn hoặc đánh đổi: khi nào không dùng, cái giá phải trả",
  "Một câu hỏi xoáy: tự hỏi mình một câu người phỏng vấn có thể hỏi tiếp, và trả lời được",
];

/** 60-second speaking frame: a countdown from an absolute end time plus a four-point self-check. No recording, nothing leaves the browser. */
function SpeakFrame({ slug }: { slug: string }) {
  const key = `interviewlab.${slug}.speak`;
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [ticks, setTicks] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
  });
  const left = endsAt === null ? SPEAK_SECONDS : Math.max(0, Math.ceil((endsAt - now) / 1000));
  const running = endsAt !== null && left > 0;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [running]);
  const start = () => { setNow(Date.now()); setEndsAt(Date.now() + SPEAK_SECONDS * 1000); setTicks([]); localStorage.removeItem(key); void markStudyDay(); };
  const toggle = (i: number) => {
    const t = ticks.includes(i) ? ticks.filter((x) => x !== i) : [...ticks, i];
    setTicks(t);
    localStorage.setItem(key, JSON.stringify(t));
  };

  return (
    <div className="ap-speak">
      <div className="ap-speak-head">
        <b>Nói thành tiếng trong {SPEAK_SECONDS} giây</b>
        <span className={`ap-speak-time ${running && left <= 10 ? "low" : ""}`} aria-live="off">{running ? `${left}s` : endsAt === null ? `${SPEAK_SECONDS}s` : "Hết giờ"}</span>
        <button className="btn ghost" onClick={start}>{endsAt === null ? "Bắt đầu nói" : "Nói lại"}</button>
      </div>
      <p className="muted">Đóng bài mẫu lại, nói bằng lời của mình, rồi tự chấm. Không ghi âm, không gửi đi đâu.</p>
      {endsAt !== null && !running && (
        <ul className="ap-speak-rubric">
          {RUBRIC.map((r, i) => (
            <li key={i}><label className={ticks.includes(i) ? "hit" : ""}><input type="checkbox" checked={ticks.includes(i)} onChange={() => toggle(i)} /><span>{r}</span></label></li>
          ))}
        </ul>
      )}
      {endsAt !== null && !running && <p className="muted">{ticks.length}/{RUBRIC.length} ý. Ý chưa tick là chỗ nói lại lần sau.</p>}
    </div>
  );
}

/**
 * "Trả lời thử": the learner writes an answer first, then sees the model answer split into key points and ticks the ones
 * they covered. Ticks that share enough key words with the written answer are pre-selected as a suggestion.
 * The model answer comes in Vietnamese and, when available, English.
 */
export function AnswerPractice({ slug, vi, en }: { slug: string; vi: string; en?: string }) {
  const saved = useMemo(() => load(slug), [slug]);
  const [lang, setLang] = useState<Lang>(saved?.lang ?? "vi");
  const [text, setText] = useState(saved?.text ?? "");
  const [ticks, setTicks] = useState<number[] | null>(saved?.ticks ?? null);
  const [peek, setPeek] = useState(false);
  const model = lang === "en" && en ? en : vi;
  const points = useMemo(() => keyPoints(model), [model]);
  const checking = ticks !== null;

  const persist = (next: Saved) => localStorage.setItem(keyOf(slug), JSON.stringify(next));
  const check = () => {
    const t = suggestCovered(points, text);
    setTicks(t);
    persist({ text, ticks: t, lang });
    void markStudyDay();
  };
  const toggle = (i: number) => {
    const t = ticks!.includes(i) ? ticks!.filter((x) => x !== i) : [...ticks!, i];
    setTicks(t);
    persist({ text, ticks: t, lang });
  };
  const switchLang = (l: Lang) => { setLang(l); setTicks(null); };
  const score = checking ? Math.round((ticks!.length / points.length) * 100) : 0;

  return (
    <div className="answer-practice">
      <div className="ap-head">
        <p className="ap-lead">Tự trả lời trước như đang ngồi phỏng vấn, rồi đối chiếu với các ý chính của bài mẫu.</p>
        {en && (
          <div className="ap-lang" role="group" aria-label="Ngôn ngữ trả lời">
            <button className={lang === "vi" ? "on" : ""} onClick={() => switchLang("vi")}>Tiếng Việt</button>
            <button className={lang === "en" ? "on" : ""} onClick={() => switchLang("en")}>English</button>
          </div>
        )}
      </div>
      <textarea
        className="ap-input"
        rows={6}
        value={text}
        placeholder={lang === "en" ? "Type your answer in English, as you would say it out loud..." : "Gõ câu trả lời của bạn, như đang nói với người phỏng vấn..."}
        onChange={(e) => { setText(e.target.value); if (checking) setTicks(null); }}
      />
      <div className="ap-actions">
        <button className="btn primary" disabled={text.trim().length < 20} onClick={check}>Đối chiếu với bài mẫu</button>
        {!checking && <button className="btn ghost" onClick={() => setPeek(!peek)}>{peek ? "Ẩn bài mẫu" : "Xem bài mẫu luôn"}</button>}
        <small className="muted">{text.trim().split(/\s+/).filter(Boolean).length} từ</small>
      </div>
      {checking && (
        <div className="ap-check">
          <p className="ap-score"><strong>{ticks!.length}/{points.length}</strong> ý chính ({score}%). Máy đã tick sẵn các ý có nhiều từ khoá trùng với câu của bạn; hãy tự chỉnh lại cho đúng.</p>
          <ol className="ap-points">
            {points.map((p, i) => (
              <li key={i}>
                <label className={ticks!.includes(i) ? "hit" : ""}>
                  <input type="checkbox" checked={ticks!.includes(i)} onChange={() => toggle(i)} />
                  <span>{p}</span>
                </label>
              </li>
            ))}
          </ol>
          <p className="muted">{score >= 80 ? "Rất tốt. Thử nói lại thành tiếng trong 60 giây." : score >= 50 ? "Ổn. Các ý chưa tick là chỗ cần ôn lại trong bài." : "Còn thiếu nhiều ý. Đọc lại các phần ở trên rồi thử lần nữa."}</p>
        </div>
      )}
      {(peek || checking) && <blockquote lang={lang}>"{model}"</blockquote>}
      <SpeakFrame slug={slug} />
    </div>
  );
}
