import { useEffect, useState, type KeyboardEvent } from "react";
import { noteLessonMiss } from "../lib/srs-due";
import { FlowOrder } from "./flow-order";
import { RichText } from "./rich-text";
import { BRAND_ICONS, type BrandIcon } from "./brand-icons";

/** Generic line icons plus brand marks. external = a third party (bank, payment gateway), auth = an identity server, worker = a background consumer, lock = a lock service. */
export type FlowIcon = "client" | "admin" | "service" | "cache" | "db" | "queue" | "external" | "auth" | "worker" | "lock" | BrandIcon;

/** A box on the diagram, placed on a 1000 x 540 canvas. */
export type FlowNode = { id: string; label: string; sub?: string; icon: FlowIcon; x: number; y: number };

/** A guess the learner must make before the step is revealed (predict, then see). */
export type FlowGuess = { question: string; options: string[]; answer: number };

/** One message between two nodes; from === to marks work done inside one node. */
export type FlowStep = {
  from: string;
  to: string;
  label: string;
  note: string;
  tone?: "ok" | "bad" | "warn";
  guess?: FlowGuess;
};

/** One story on the same diagram: a happy path, a write path, or a failure branch. `pos` moves nodes for this story only. */
export type FlowScenario = {
  id: string;
  name: string;
  intro: string;
  nodes: string[];
  pos?: Record<string, [number, number]>;
  steps: FlowStep[];
  end: string;
  endTone?: "good" | "bad";
};

export type Flow = { nodes: FlowNode[]; scenarios: FlowScenario[] };

const WIDE: [number, number] = [1000, 540];
const BOX = 92;
const AUTO_MS = 1900;

/** Original line icons drawn in a 40 x 40 box centred on (0, 0). */
function Icon({ kind }: { kind: FlowIcon }) {
  if (kind in BRAND_ICONS) {
    const b = BRAND_ICONS[kind as BrandIcon];
    return <path d={b.d} fill={b.color} stroke="none" transform="translate(-17 -17) scale(1.42)" />;
  }
  switch (kind) {
    case "client":
      return <g><rect x={-17} y={-14} width={34} height={23} rx={3} /><path d="M-7 15 h14 M0 9 v6" /></g>;
    case "admin":
      return <g><circle cx={0} cy={-8} r={7} /><path d="M-14 15 a14 12 0 0 1 28 0" /><path d="M9 -2 l5 -5" /></g>;
    case "service":
      return <g><rect x={-16} y={-16} width={32} height={13} rx={3} /><rect x={-16} y={3} width={32} height={13} rx={3} /><path d="M-10 -9.5 h4 M-10 9.5 h4" /></g>;
    case "cache":
      return <path d="M4 -18 L-11 3 H0 L-4 18 L11 -3 H0 Z" />;
    case "db":
      return <g><ellipse cx={0} cy={-12} rx={14} ry={5} /><path d="M-14 -12 v24 a14 5 0 0 0 28 0 v-24 M-14 0 a14 5 0 0 0 28 0" /></g>;
    case "external":
      return <g><path d="M-17 -6 L0 -16 L17 -6 Z" /><path d="M-12 -4 v14 M-4 -4 v14 M4 -4 v14 M12 -4 v14 M-17 14 h34" /></g>;
    case "auth":
      return <g><path d="M0 -17 L14 -11 v9 c0 9 -6 15 -14 19 c-8 -4 -14 -10 -14 -19 v-9 Z" /><path d="M-5 1 l4 4 l7 -8" /></g>;
    case "worker":
      return <g><circle cx={0} cy={0} r={6} /><path d="M0 -16 v5 M0 11 v5 M-16 0 h5 M11 0 h5 M-11 -11 l3.5 3.5 M7.5 7.5 l3.5 3.5 M-11 11 l3.5 -3.5 M7.5 -7.5 l3.5 -3.5" /></g>;
    case "lock":
      return <g><rect x={-13} y={-3} width={26} height={19} rx={3} /><path d="M-8 -3 v-6 a8 8 0 0 1 16 0 v6 M0 5 v4" /></g>;
    case "queue":
      return <g><rect x={-17} y={-10} width={34} height={20} rx={3} /><path d="M-8 -10 v20 M1 -10 v20 M10 -10 v20" /></g>;
  }
}

/**
 * Topology simulator: boxes with icons, one numbered badge travelling along the
 * edge of the current step, a step list, autoplay and a request log.
 * Steps with a guess stay hidden until the learner picks an answer.
 */
export function FlowSim({ flow, name }: { flow: Flow; name?: string }) {
  const [sid, setSid] = useState(flow.scenarios[0].id);
  // "watch" steps through the diagram; "order" asks the learner to rebuild the step order from shuffled cards.
  const [mode, setMode] = useState<"watch" | "order">("watch");
  const [shown, setShown] = useState(0);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [playing, setPlaying] = useState(false);
  // Narrow screens get the same diagram transposed (x and y swapped) so it fits a portrait column.
  const [tall, setTall] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 640px)");
    const on = () => setTall(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  const [W0, H0] = tall ? [WIDE[1], WIDE[0]] : WIDE;
  const sc = flow.scenarios.find((s) => s.id === sid)!;
  const total = sc.steps.length;
  const next = sc.steps[shown];
  const waiting = !!next?.guess && picked[shown] === undefined;
  const cur = sc.steps[shown - 1];
  const curPick = picked[shown - 1];
  const done = shown === total;

  const node = (id: string) => {
    const n = flow.nodes.find((x) => x.id === id)!;
    const p = sc.pos?.[id];
    const [x, y] = p ?? [n.x, n.y];
    return tall ? { ...n, x: y, y: x - 40 } : { ...n, x, y };
  };
  const nodes = sc.nodes.map(node);
  // Grow the canvas when a node (with its two label lines) would fall outside it.
  const W = Math.max(W0, ...nodes.map((n) => n.x + 90));
  const H = Math.max(H0, ...nodes.map((n) => n.y + BOX / 2 + 66));

  const forward = () => { if (!waiting && !done) setShown((n) => n + 1); };
  const back = () => { setPlaying(false); setShown((n) => Math.max(0, n - 1)); };
  const reset = (to = sid) => { setSid(to); setShown(0); setPicked({}); setPlaying(false); };
  const answer = (i: number) => { setPicked((p) => ({ ...p, [shown]: i })); setShown((n) => n + 1); };

  // Autoplay advances one step at a time; it pauses at a guess and resumes once the learner answers.
  const running = playing && !waiting && !done;
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 300 : AUTO_MS);
    return () => clearTimeout(t);
  }, [running, shown]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); forward(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); back(); }
  };

  // Edges: one per pair of nodes that talk, labelled with every step number that uses it.
  const edges = new Map<string, { a: string; b: string; nums: number[] }>();
  sc.steps.forEach((s, i) => {
    if (s.from === s.to) return;
    const [a, b] = [s.from, s.to].sort();
    const k = `${a}|${b}`;
    if (!edges.has(k)) edges.set(k, { a, b, nums: [] });
    edges.get(k)!.nums.push(i + 1);
  });

  /** End points of an edge, trimmed to the boxes and shifted sideways so request and reply do not overlap. */
  const seg = (from: string, to: string, side: number) => {
    const p = node(from), q = node(to);
    const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len, nx = -uy * side, ny = ux * side;
    // Labels sit under each box, so an edge leaving downward (or arriving from below) starts further out.
    const t1 = BOX / 2 + 16 + (uy > 0.4 ? 60 * uy : 0);
    const t2 = BOX / 2 + 16 + (uy < -0.4 ? -60 * uy : 0);
    return { x1: p.x + ux * t1 + nx, y1: p.y + uy * t1 + ny, x2: q.x - ux * t2 + nx, y2: q.y - uy * t2 + ny, nx: -uy, ny: ux };
  };

  const active = cur && cur.from !== cur.to ? cur : undefined;
  const tone = cur?.tone ?? "base";
  const sideOf = (from: string, to: string) => ([from, to].sort()[0] === from ? -9 : 9);

  return (
    <div className="widget flow-sim" tabIndex={0} onKeyDown={onKey}>
      <div className="flow-mode" role="tablist" aria-label="Cách học luồng này">
        <button role="tab" aria-selected={mode === "watch"} className={mode === "watch" ? "on" : ""} onClick={() => setMode("watch")}>Xem từng bước</button>
        <button role="tab" aria-selected={mode === "order"} className={mode === "order" ? "on" : ""} onClick={() => { reset(); setMode("order"); }}>Tự xếp lại</button>
      </div>
      <div className="seg small">
        {flow.scenarios.map((s) => <button key={s.id} className={s.id === sid ? "on" : ""} onClick={() => reset(s.id)}>{s.name}</button>)}
      </div>
      {mode === "order" ? (
        <FlowOrder key={sid} flow={flow} scenarioId={sid} onResult={(ok) => { if (!ok && name) noteLessonMiss(flowReviewId(name, sid)); }} />
      ) : (<>
      <p className="muted flow-intro"><RichText text={sc.intro} /></p>

      <div className="flow-grid">
        <div className="flow-stage">
          <div className="flow-count">Bước {shown}/{total}</div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Sơ đồ luồng: ${sc.name}`}>
            <defs>
              {(["base", "ok", "bad", "warn", "idle"] as const).map((t) => (
                <marker key={t} id={`fs-head-${t}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M0,0 L10,5 L0,10 z" className={`fs-fill-${t}`} />
                </marker>
              ))}
            </defs>

            {[...edges.values()].map((e) => {
              const s = seg(e.a, e.b, 0);
              const mx = (s.x1 + s.x2) / 2 - s.nx * 46, my = (s.y1 + s.y2) / 2 - s.ny * 46;
              const text = e.nums.join(", ");
              const bw = 16 + text.length * 10;
              return (
                <g key={`${e.a}|${e.b}`}>
                  <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} className="fs-edge" />
                  <rect x={mx - bw / 2} y={my - 15} width={bw} height={30} rx={6} className="fs-tag" />
                  <text x={mx} y={my + 6} className="fs-tag-text">{text}</text>
                </g>
              );
            })}

            {active && (() => {
              const s = seg(active.from, active.to, sideOf(active.from, active.to));
              const mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2;
              return (
                <g key={`${sid}-${shown}`} className="fs-active">
                  <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} pathLength={1} className={`fs-run fs-stroke-${tone}`} markerEnd={`url(#fs-head-${tone})`} />
                  <g className="fs-badge">
                    <circle r={19} className={`fs-badge-bg-${tone}`} />
                    <text y={7} className="fs-badge-text">{shown}</text>
                    <animateMotion dur="0.7s" fill="freeze" path={`M${s.x1},${s.y1} L${mx},${my}`} />
                  </g>
                </g>
              );
            })()}

            {nodes.map((n) => {
              const on = cur && (cur.from === n.id || cur.to === n.id);
              const self = cur && cur.from === n.id && cur.to === n.id;
              return (
                <g key={n.id} transform={`translate(${n.x},${n.y})`} className={on ? "fs-node on" : "fs-node"}>
                  {self && <rect key={`ring-${shown}`} x={-BOX / 2 - 10} y={-BOX / 2 - 10} width={BOX + 20} height={BOX + 20} rx={20} className={`fs-ring fs-stroke-${tone}`} />}
                  <rect x={-BOX / 2} y={-BOX / 2} width={BOX} height={BOX} rx={14} className="fs-box" />
                  <g className={`fs-icon fs-icon-${n.icon}`}><Icon kind={n.icon} /></g>
                  <text y={BOX / 2 + 28} className="fs-name">{n.label}</text>
                  {n.sub && <text y={BOX / 2 + 52} className="fs-sub">{n.sub}</text>}
                  {self && (
                    <g transform={`translate(${BOX / 2 + 4},${-BOX / 2 - 4})`}>
                      <circle r={19} className={`fs-badge-bg-${tone}`} />
                      <text y={7} className="fs-badge-text">{shown}</text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          <div className="flow-controls">
            <button className="flow-btn" onClick={back} disabled={shown === 0} aria-label="Lùi">‹</button>
            <button className="flow-btn primary" onClick={() => { setPlaying(false); forward(); }} disabled={waiting || done}>{shown === 0 ? "Bắt đầu ›" : "Tiếp ›"}</button>
            <button className="flow-btn" onClick={() => setPlaying(!running)} disabled={waiting || done}>{running ? "❚❚ Dừng" : "▶ Tự chạy"}</button>
            <button className="flow-btn ghost" onClick={() => reset()} disabled={shown === 0} aria-label="Làm lại">↺</button>
            <span className="flow-legend">
              <i className="lg-ok" />thành công <i className="lg-warn" />miss / cảnh báo <i className="lg-bad" />lỗi
            </span>
          </div>
        </div>

        <div className="flow-side">
          <b>Các bước</b>
          <ol className="flow-steps">
            {sc.steps.map((s, i) => {
              const hidden = s.guess && picked[i] === undefined;
              const state = i === shown - 1 ? "cur" : i < shown ? "past" : "";
              return (
                <li key={i} className={state}>
                  <span className="n">{i + 1}</span>
                  <span>{hidden ? <em className="muted">? đoán trước khi xem</em> : s.label}</span>
                </li>
              );
            })}
          </ol>
          <small className="muted">Bấm vào khung rồi dùng phím ← → để lùi, tiến.</small>
        </div>
      </div>

      {waiting && next.guess && (
        <div className="flow-guess">
          <b>Đoán trước bước {shown + 1}: {next.guess.question}</b>
          <div className="flow-options">
            {next.guess.options.map((o, i) => <button key={o} onClick={() => answer(i)}><RichText text={o} /></button>)}
          </div>
        </div>
      )}

      {cur && (
        <div className={`result ${cur.tone === "bad" ? "bad" : cur.tone === "warn" ? "warn" : cur.tone === "ok" ? "good" : ""}`}>
          <span>{`${shown}. ${cur.label}`}</span>
          {cur.guess && curPick !== undefined && (
            <small className={curPick === cur.guess.answer ? "flow-right" : "flow-wrong"}>
              {curPick === cur.guess.answer ? "Bạn đoán đúng." : `Chưa đúng. Đáp án: ${cur.guess.options[cur.guess.answer].replace(/`/g, "")}`}
            </small>
          )}
          <small><RichText text={cur.note} /></small>
        </div>
      )}
      {done && <div className={`result ${sc.endTone === "bad" ? "bad" : "good"}`}><small><RichText text={sc.end} /></small></div>}

      <div className="flow-log">
        <div className="flow-log-title">Log request</div>
        {shown === 0 && <div className="muted">Bấm Bắt đầu hoặc Tự chạy.</div>}
        {sc.steps.slice(0, shown).map((s, i) => (
          <div key={i} className={`flow-log-row fs-text-${s.tone ?? "base"}`}>
            <span className="muted">{String(i + 1).padStart(2, "0")}</span>
            <span>
              {s.from === s.to ? node(s.from).label : `${node(s.from).label} → ${node(s.to).label}`}
              <br /><span className="flow-log-msg">{s.label}</span>
            </span>
          </div>
        ))}
      </div>
      </>)}
    </div>
  );
}

/** Spaced-review id of "rebuild the order of this scenario"; the lesson index lists the same ids. */
export const flowReviewId = (name: string, scenarioId: string) => `flow:${name}:${scenarioId}`;
