import { useRef, useState } from "react";
import type { Flow } from "./flow-sim";
import { RichText } from "./rich-text";

/** Same step (same arrow, same message) counts as the same card, so two identical steps can swap places. */
const sig = (s: { from: string; to: string; label: string }) => `${s.from}|${s.to}|${s.label}`;

/** A shuffled copy of 0..n-1 that is never already in order (when n > 1). */
function shuffled(n: number): number[] {
  const a = [...Array(n).keys()];
  if (n < 2) return a;
  do {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
  } while (a.every((v, i) => v === i));
  return a;
}

/**
 * "Tự vẽ lại luồng": the steps of one scenario come shuffled and the learner taps them into order, the way the flow
 * would be drawn on a whiteboard. Only the first check counts for `onResult` (right only if every position is right).
 */
export function FlowOrder({ flow, scenarioId, onResult, locked = false }: {
  flow: Flow;
  scenarioId: string;
  onResult?: (ok: boolean) => void;
  locked?: boolean;
}) {
  const sc = flow.scenarios.find((s) => s.id === scenarioId)!;
  const [bank, setBank] = useState(() => shuffled(sc.steps.length));
  const [placed, setPlaced] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [reveal, setReveal] = useState(false);
  const fired = useRef(false);

  const name = (id: string) => flow.nodes.find((n) => n.id === id)?.label ?? id;
  const arrow = (i: number) => {
    const s = sc.steps[i];
    return s.from === s.to ? `tại ${name(s.from)}` : `${name(s.from)} → ${name(s.to)}`;
  };
  const rightAt = (pos: number) => sig(sc.steps[placed[pos]]) === sig(sc.steps[pos]);
  const score = placed.filter((_, pos) => rightAt(pos)).length;
  const total = sc.steps.length;
  const frozen = checked || locked;

  const put = (i: number) => { if (frozen) return; setPlaced((p) => [...p, i]); setBank((b) => b.filter((x) => x !== i)); };
  const take = (i: number) => { if (frozen) return; setPlaced((p) => p.filter((x) => x !== i)); setBank((b) => [...b, i]); };
  const check = () => {
    setChecked(true);
    if (!fired.current) { fired.current = true; onResult?.(score === total); }
  };
  const again = () => { setBank(shuffled(total)); setPlaced([]); setChecked(false); setReveal(false); };

  return (
    <div className="flow-order">
      <p className="muted flow-intro"><RichText text={sc.intro} /></p>
      <p className="fo-hint">Bấm các bước theo đúng thứ tự xảy ra. Bấm lại một bước đã xếp để bỏ ra.</p>

      <ol className="fo-placed">
        {Array.from({ length: total }, (_, pos) => {
          const i = placed[pos];
          if (i === undefined) return <li key={`empty-${pos}`} className="fo-slot"><span className="n">{pos + 1}</span></li>;
          const state = checked ? (rightAt(pos) ? "ok" : "bad") : "";
          return (
            <li key={`step-${i}`}>
              <button className={`fo-card ${state}`} onClick={() => take(i)} disabled={frozen}>
                <span className="n">{pos + 1}</span>
                <span><b>{sc.steps[i].label}</b><small>{arrow(i)}</small></span>
              </button>
            </li>
          );
        })}
      </ol>

      {bank.length > 0 && (
        <div className="fo-bank">
          {bank.map((i) => (
            <button key={i} className="fo-card" onClick={() => put(i)} disabled={frozen}>
              <span><b>{sc.steps[i].label}</b><small>{arrow(i)}</small></span>
            </button>
          ))}
        </div>
      )}

      <div className="flow-controls">
        {!checked ? (
          <button className="flow-btn primary" onClick={check} disabled={locked || placed.length < total}>Kiểm tra</button>
        ) : (
          <>
            <button className="flow-btn" onClick={again}>Xếp lại</button>
            <button className="flow-btn" onClick={() => setReveal(!reveal)}>{reveal ? "Ẩn đáp án" : "Xem đáp án"}</button>
          </>
        )}
        {checked && (
          <span className={`fo-score ${score === total ? "ok" : "bad"}`}>
            {score === total ? `Đúng cả ${total} bước` : `Đúng ${score}/${total} vị trí`}
          </span>
        )}
      </div>

      {reveal && (
        <ol className="fo-answer">
          {sc.steps.map((s, i) => (
            <li key={i}>
              <b>{s.label}</b> <small className="muted">{arrow(i)}</small>
              <br /><small><RichText text={s.note} /></small>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
