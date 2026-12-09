import { courses } from "../data/course";
import { lessons } from "../data/lesson-content";
import { FLOWS } from "../data/flows/registry";
import { programs } from "../data/programs";
import { sdProblems } from "../data/sd-problems";
import type { Section } from "../data/types";

export type Hit = { kind: string; title: string; sub: string; href: string; title_: string; hay: string };

// Search keeps every word (unlike answer grading, which drops function words such as "so"): "hồ sơ" must find "Hồ sơ học tập".
const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").split(/[^a-z0-9@_]+/).filter(Boolean).join(" ");
const strip = (s: string) => s.replace(/[*`]/g, "").replace(/\{\{[^|}]+\|?([^}]*)\}\}/g, "$1");

/** Everything searchable across the site: lessons, sections and parts (with their quizzes and flow simulators), flashcard questions, practice modes, pages and design problems. */
function build(): Hit[] {
  const out: Hit[] = [];
  const add = (kind: string, title: string, sub: string, href: string, extra = "") => {
    const t = strip(title);
    out.push({ kind, title: t, sub: strip(sub), href, title_: fold(t), hay: fold(`${t} ${sub} ${extra}`) });
  };
  for (const c of courses) {
    for (const { slug, title } of c.lessons) {
      const l = lessons[slug];
      if (!l) continue;
      add("Bài học", title, `${c.title} · ${l.subtitle}`, `?bai=${slug}`);
      // A section is found by its title, its opening lines and its takeaway; its quiz is a hit of its own.
      const unit = (u: Omit<Section, "parts">, sub: string) => {
        add("Phần", u.title, sub, `?bai=${slug}#${u.id}`, [...u.intro.slice(0, 2), ...(u.takeaway?.lines ?? [])].join(" "));
        if (u.quiz) add("Trắc nghiệm", u.quiz.question, `${title} · ${u.title}`, `?bai=${slug}#${u.id}`, u.quiz.explain);
        if (u.widget?.startsWith("flow-") && FLOWS[u.widget]) {
          const f = FLOWS[u.widget];
          add("Mô phỏng", u.title.replace(/^Mô phỏng:\s*(.)/, (_, c: string) => c.toUpperCase()), `${title} · ${f.scenarios.map((x) => x.name).join(", ")}`,
            `?luyen=mo-phong&luong=${u.widget.slice(5)}`, f.nodes.map((n) => `${n.label} ${n.sub ?? ""}`).join(" "));
        }
      };
      for (const s of l.sections) {
        unit(s, title);
        for (const p of s.parts ?? []) unit(p, `${title} · ${s.title}`);
      }
      for (const card of l.cards ?? []) add("Câu hỏi", card.q, title, `?luyen=cau-hoi&q=${encodeURIComponent(strip(card.q).slice(0, 40))}`, card.a);
    }
  }
  add("Luyện tập", "Ôn tập mỗi ngày", "10 câu theo lịch giãn cách", "?luyen=on-tap", "spaced repetition review streak");
  add("Luyện tập", "Mock interview bấm giờ", "5 câu ngẫu nhiên theo chặng", "?luyen=mock", "phong van thu");
  add("Luyện tập", "Câu hỏi hay gặp", "Ngân hàng câu hỏi theo chặng", "?luyen=cau-hoi", "faq");
  add("Luyện tập", "System design từng bước", "5 đề kinh điển", "?luyen=sd");
  add("Luyện tập", "Mô phỏng luồng", `${Object.keys(FLOWS).length} luồng request bấm từng bước, tự xếp lại thứ tự`, "?luyen=mo-phong", "flow simulator so do");
  add("Trang", "Hồ sơ học tập", "Tiến độ, chuỗi ngày học, câu hay sai", "?ho-so", "profile thong ke");
  for (const p of programs.filter((x) => x.status === "ready")) add("Trang", `Lộ trình ${p.title}`, "Các chặng và bài học theo thứ tự", `?khoa=${p.id}`, "roadmap");
  for (const p of sdProblems) add("Đề system design", p.title, p.brief, `?luyen=sd&de=${p.id}`);
  return out;
}

let index: Hit[] | null = null;

/** Hits whose text contains every query word; title matches rank first, then lessons before sections before questions. */
export function search(query: string, limit = 30): Hit[] {
  index ??= build();
  const phrase = fold(query);
  const words = phrase.split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const rank = { "Bài học": 0, "Luyện tập": 1, "Trang": 1, "Đề system design": 1, "Mô phỏng": 1, "Phần": 2, "Câu hỏi": 3, "Trắc nghiệm": 3 } as Record<string, number>;
  return index
    // Match at the start of a word ("ho" finds "hồ sơ", not the middle of "không"), so half-typed words still work.
    .filter((h) => words.every((w) => ` ${h.hay}`.includes(` ${w}`)))
    .map((h) => ({ h, s: words.filter((w) => ` ${h.title_}`.includes(` ${w}`)).length * 10 + (` ${h.title_}`.includes(` ${phrase}`) ? 15 : 0) - (rank[h.kind] ?? 4) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.h);
}
