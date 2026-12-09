// Writes src/data/lesson-index.json: the small per-lesson summary every page needs (title, quiz unit ids, card count, video),
// so pages other than the lesson itself never download the full lesson content. Runs before `vite` and `vite build`.
import { writeFileSync } from "node:fs";
import { runnerImport } from "vite";

const { module } = await runnerImport("/src/data/lesson-content.ts", { logLevel: "error" });
const index = {};
for (const [slug, l] of Object.entries(module.lessons)) {
  const units = l.sections.flatMap((s) => [s, ...(s.parts ?? [])]).filter((u) => u.quiz).map((u) => u.id);
  index[slug] = { title: l.title, crumb: l.crumb, units, cards: (l.cards ?? []).length, video: l.scenes.length > 0 };
}
writeFileSync(new URL("../src/data/lesson-index.json", import.meta.url), JSON.stringify(index) + "\n");
console.log(`lesson-index.json: ${Object.keys(index).length} lessons`);
