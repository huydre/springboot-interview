import { useMemo, useState } from "react";
import { FlowSim } from "../components/flow-sim";
import { courses } from "../data/course";
import { lessons } from "../data/lesson-content";
import { FLOWS } from "../data/flows/registry";
import type { Section } from "../data/types";

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

type Entry = { widget: string; title: string; lessonTitle: string; href: string; group: string; scenarios: number; steps: number };

/** Every flow simulator placed in a lesson, found by walking sections and parts for widgets named "flow-*". */
function entries(): Entry[] {
  const out: Entry[] = [];
  const seen = new Set<string>();
  for (const c of courses) {
    for (const { slug, title } of c.lessons) {
      const l = lessons[slug];
      if (!l) continue;
      const units: Omit<Section, "parts">[] = l.sections.flatMap((s) => [s, ...(s.parts ?? [])]);
      for (const u of units) {
        const w = u.widget;
        if (!w || !w.startsWith("flow-") || !FLOWS[w] || seen.has(w)) continue;
        seen.add(w);
        const f = FLOWS[w];
        out.push({
          widget: w,
          title: cap(u.title.replace(/^Mô phỏng:\s*/, "")),
          lessonTitle: title,
          href: `?bai=${slug}#${u.id}`,
          group: c.title,
          scenarios: f.scenarios.length,
          steps: f.scenarios.reduce((n, s) => n + s.steps.length, 0),
        });
      }
    }
  }
  return out;
}

/** "Mô phỏng luồng": all flow simulators in one place; picking one opens it here, with a link back to its lesson. */
export function FlowGallery() {
  const all = useMemo(() => entries(), []);
  const [pick, setPick] = useState(() => new URLSearchParams(location.search).get("luong") ?? "");
  const cur = all.find((e) => e.widget === `flow-${pick}`);
  const open = (e?: Entry) => {
    const name = e ? e.widget.replace(/^flow-/, "") : "";
    setPick(name);
    history.replaceState(null, "", name ? `?luyen=mo-phong&luong=${name}` : "?luyen=mo-phong");
    scrollTo({ top: 0 });
  };

  if (cur) {
    return (
      <div className="fg-one">
        <div className="fg-head">
          <button className="flow-btn" onClick={() => open()}>‹ Tất cả luồng</button>
          <h2>{cur.title}</h2>
          <a href={cur.href}>Đọc lý thuyết trong bài {cur.lessonTitle} →</a>
        </div>
        <div className="widget-wrap"><FlowSim key={cur.widget} flow={FLOWS[cur.widget]} name={pick} /></div>
      </div>
    );
  }

  return (
    <div className="fg">
      <p className="muted">{all.length} luồng. Ở mỗi bước có dấu hỏi, tự trả lời trước khi xem: đó là đúng việc bạn phải làm khi vẽ lên bảng trong buổi phỏng vấn.</p>
      {[...new Set(all.map((e) => e.group))].map((g) => (
        <section key={g}>
          <h3>{g}</h3>
          <div className="pr-grid">
            {all.filter((e) => e.group === g).map((e) => (
              <button key={e.widget} className="rm-card fg-card" onClick={() => open(e)}>
                <b>{e.title}</b>
                <small className="muted">{e.lessonTitle} · {e.scenarios} tình huống · {e.steps} bước</small>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
