import { useEffect, useMemo, useRef, useState } from "react";
import { markStudyDay } from "../lib/cloud-progress";
import { practicePool, seeded, shuffle, stageCourses, type PoolItem } from "../lib/practice-pool";
import { noteLessonMiss } from "../lib/review-deck";
import { ItemView } from "./item-view";

const SIZE = 5;
/** Seconds allowed per question: a multiple-choice question is quicker than one answered in words. */
const LIMIT = { quiz: 60, card: 120, flow: 120 } as const;
const HISTORY_KEY = "interviewlab.mock.history";
const RUN_KEY = "interviewlab.mock.run";

/** right and wrong are graded by the app for multiple choice and by the learner for open cards; skipped and timeout never count as right. */
type Outcome = "right" | "wrong" | "skipped" | "timeout";
type Result = { id: string; outcome: Outcome; seconds: number };
/** `items` is absent on entries written before per-question results were stored. */
type History = { date: string; stage: string; score: number; items?: { id: string; outcome: Outcome }[] }[];
/** The run in progress. `deadline` is an absolute timestamp (ms) set when the question opened, so it survives tab switches and reloads. */
type Run = { stage: string; ids: string[]; idx: number; deadline: number; results: Result[] };

const readHistory = (): History => { try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch { return []; } };
const OUTCOME_LABEL: Record<Outcome, string> = { right: "đúng", wrong: "sai", skipped: "bỏ qua", timeout: "hết giờ" };

function readRun(): Run | null {
  try {
    const r = JSON.parse(localStorage.getItem(RUN_KEY) || "null") as Run | null;
    if (!r || !Array.isArray(r.ids) || !Array.isArray(r.results) || typeof r.deadline !== "number" || r.ids.length === 0) return null;
    return r;
  } catch { return null; }
}
const saveRun = (r: Run | null) => { if (r) localStorage.setItem(RUN_KEY, JSON.stringify(r)); else localStorage.removeItem(RUN_KEY); };

/** Five questions from one stage (or all stages), mixing open questions and multiple choice when both exist. */
function pickSet(stage: string, seed: string): PoolItem[] {
  const pool = practicePool().filter((p) => stage === "all" || p.courseId === stage);
  const rnd = seeded(seed);
  const cards = shuffle(pool.filter((p) => p.kind === "card"), rnd);
  const quizzes = shuffle(pool.filter((p) => p.kind === "quiz"), rnd);
  const set = [...cards.slice(0, 2), ...quizzes.slice(0, SIZE - Math.min(2, cards.length))];
  return shuffle(set.length < SIZE ? [...set, ...cards.slice(2, 2 + SIZE - set.length)] : set, rnd).slice(0, SIZE);
}

/** Timed mock interview: pick a stage, answer 5 random questions against an absolute per-question deadline, then get a per-question report. */
export function MockInterview() {
  const stages = useMemo(() => stageCourses(), []);
  const byId = useMemo(() => new Map(practicePool().map((p) => [p.id, p])), []);
  const [run, setRun] = useState<Run | null>(() => {
    const r = readRun();
    return r && r.ids.every((id) => byId.has(id)) ? r : null;
  });
  const [now, setNow] = useState(() => Date.now());
  const [liveIdx, setLiveIdx] = useState(-1);
  const [history, setHistory] = useState<History>(readHistory);
  const stage = run?.stage ?? null;
  const set = useMemo(() => (run?.ids ?? []).map((id) => byId.get(id)!), [run?.ids, byId]);
  const idx = run?.idx ?? 0;
  const results = run?.results ?? [];
  const current = set[idx];
  const answered = results.length > idx;
  const left = run ? Math.max(0, Math.ceil((run.deadline - now) / 1000)) : 0;
  const expired = !!run && !answered && !!current && now >= run.deadline;

  const update = (r: Run | null) => { setRun(r); saveRun(r); };
  const start = (id: string) => {
    const s = pickSet(id, `${id}-${Date.now()}`);
    if (s.length === 0) return;
    update({ stage: id, ids: s.map((x) => x.id), idx: 0, deadline: Date.now() + LIMIT[s[0].kind] * 1000, results: [] });
    setLiveIdx(-1);
  };

  /** Record the outcome of the open question. A first outcome is final: nothing can change it afterwards, and an answer arriving after the deadline counts as timeout. */
  function finish(outcome: Outcome) {
    if (!run || !current || answered) return;
    const late = Date.now() >= run.deadline;
    const final: Outcome = late && outcome !== "skipped" ? "timeout" : outcome;
    const limit = LIMIT[current.kind];
    const seconds = final === "timeout" ? limit : Math.min(limit, Math.max(0, Math.round(limit - (run.deadline - Date.now()) / 1000)));
    const next = [...run.results, { id: current.id, outcome: final, seconds }];
    update({ ...run, results: next });
    setLiveIdx(run.idx);
    if (final !== "right") noteLessonMiss(current.id);
    void markStudyDay();
    if (next.length === set.length) {
      const entry = { date: new Date().toLocaleDateString("vi-VN"), stage: run.stage, score: next.filter((x) => x.outcome === "right").length, items: next.map((x) => ({ id: x.id, outcome: x.outcome })) };
      const h = [entry, ...readHistory()].slice(0, 20);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(h));
      setHistory(h);
    }
  }

  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; });
  // Wall-clock tick: the remaining time is always derived from the stored deadline, so a background tab cannot stretch it.
  useEffect(() => {
    if (!run || answered) return;
    const t = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= run.deadline) finishRef.current("timeout");
    }, 250);
    return () => clearInterval(t);
  }, [run, answered]);

  const next = () => {
    if (!run) return;
    if (idx + 1 >= set.length) { update({ ...run, idx: idx + 1 }); return; }
    const n = set[idx + 1];
    setNow(Date.now());
    update({ ...run, idx: idx + 1, deadline: Date.now() + LIMIT[n.kind] * 1000 });
  };
  const quit = () => { update(null); setLiveIdx(-1); };
  const nameOf = (id: string) => (id === "all" ? "Tất cả các chặng" : stages.find((c) => c.id === id)?.title ?? id);

  if (!stage) {
    return (
      <div className="pr-pick">
        <p className="lead">Chọn một chặng. Hệ thống hỏi ngẫu nhiên {SIZE} câu, trộn câu hỏi mở và trắc nghiệm. Mỗi câu có hạn chót thật: {LIMIT.quiz} giây cho trắc nghiệm, {LIMIT.card} giây cho câu hỏi mở. Đổi tab hoặc tải lại trang không làm đồng hồ dừng; hết giờ thì không sửa được đáp án. Câu hỏi mở do bạn tự chấm.</p>
        <div className="pr-grid">
          {[{ id: "all", title: "Tất cả các chặng" }, ...stages].map((c) => (
            <button key={c.id} className="pr-stage-btn" onClick={() => start(c.id)}>{c.title}</button>
          ))}
        </div>
        {history.length > 0 && (
          <>
            <h3>Lần làm gần đây</h3>
            <ul className="pr-history">{history.slice(0, 6).map((h, i) => <li key={i}>{h.date} · {nameOf(h.stage)} · <b>{h.score}/{SIZE}</b>{h.items && h.items.some((x) => x.outcome === "timeout" || x.outcome === "skipped") ? ` · ${h.items.filter((x) => x.outcome === "timeout").length} hết giờ, ${h.items.filter((x) => x.outcome === "skipped").length} bỏ qua` : ""}</li>)}</ul>
          </>
        )}
      </div>
    );
  }

  if (idx >= set.length) {
    const right = results.filter((r) => r.outcome === "right").length;
    const weak = results.filter((r) => r.outcome !== "right");
    const total = results.reduce((n, r) => n + r.seconds, 0);
    return (
      <div className="pr-done">
        <h2>Kết quả: {right}/{set.length} · {nameOf(stage)}</h2>
        <p className="lead">Tổng thời gian {Math.floor(total / 60)} phút {total % 60} giây. {right === set.length ? "Trả lời trọn vẹn, thử một chặng khó hơn." : right >= 3 ? "Khá ổn. Ôn lại các chỗ yếu bên dưới." : "Nên quay lại học các phần bên dưới trước khi phỏng vấn."}</p>
        <ul className="pr-report">
          {set.map((it, i) => (
            <li key={it.id} className={results[i].outcome === "right" ? "ok" : "no"}>
              <span>{results[i].outcome === "right" ? "✓" : results[i].outcome === "wrong" ? "✕" : "–"}</span> <b className={`pr-outcome ${results[i].outcome}`}>{OUTCOME_LABEL[results[i].outcome]}</b> · {it.kind === "card" ? "Câu mở (tự chấm)" : "Trắc nghiệm"} · {results[i].outcome === "timeout" ? `quá ${LIMIT[it.kind]}s` : `${results[i].seconds}s`} · <a href={it.href}>{it.where}</a>
            </li>
          ))}
        </ul>
        {weak.length > 0 && <p className="muted">Các câu chưa đúng (sai, bỏ qua, hết giờ) đã được thêm vào phần ôn tập mỗi ngày. Câu mở do bạn tự chấm nên điểm chỉ mang tính tham khảo.</p>}
        <div className="pr-grade">
          <button className="btn primary" onClick={() => start(stage)}>Làm đề khác cùng chặng</button>
          <button className="btn ghost" onClick={quit}>Chọn chặng khác</button>
        </div>
      </div>
    );
  }

  const here = results[idx];
  return (
    <div className="pr-session">
      <div className="pr-mock-bar">
        <span>{nameOf(stage)} · Câu {idx + 1}/{set.length}</span>
        <b className={`pr-timer ${!answered && left <= 10 ? "low" : ""}`} aria-live="off">{answered ? OUTCOME_LABEL[here.outcome] : `${left}s`}</b>
      </div>
      {answered && here.outcome !== "right" && here.outcome !== "wrong" && (
        <p className={`pr-outcome-banner ${here.outcome}`}>{here.outcome === "timeout" ? "Hết giờ: câu này tính là chưa đúng, không thể sửa đáp án nữa." : "Đã bỏ qua: câu này tính là chưa đúng."}</p>
      )}
      {answered && liveIdx !== idx ? (
        <p className="lead">Câu này bạn đã trả lời: <b>{OUTCOME_LABEL[here.outcome]}</b>. <a href={current.href}>{current.where}</a></p>
      ) : (
        <ItemView key={current.id + idx} item={current} onDone={(ok) => finish(ok ? "right" : "wrong")} locked={answered || expired} />
      )}
      <div className="pr-grade">
        {answered ? (
          <button className="btn primary pr-next" onClick={next}>{idx + 1 === set.length ? "Xem báo cáo" : "Câu tiếp theo →"}</button>
        ) : (
          <>
            <button className="btn ghost" onClick={() => finish("skipped")}>Bỏ qua câu này</button>
            <button className="btn ghost" onClick={quit}>Bỏ đề</button>
          </>
        )}
      </div>
    </div>
  );
}
