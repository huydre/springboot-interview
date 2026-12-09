// Writes src/data/lesson-index.json: the small per-lesson summary every page needs (title, quiz unit ids, card count, video),
// so pages other than the lesson itself never download the full lesson content. Runs before `vite` and `vite build`.
import { writeFileSync } from "node:fs";
import { runnerImport } from "vite";

const { module } = await runnerImport("/src/data/lesson-content.ts", { logLevel: "error" });
const { module: reg } = await runnerImport("/src/data/flows/registry.ts", { logLevel: "error" });
const index = {};
for (const [slug, l] of Object.entries(module.lessons)) {
  const all = l.sections.flatMap((s) => [s, ...(s.parts ?? [])]);
  const units = all.filter((u) => u.quiz).map((u) => u.id);
  // "Tự xếp lại" review items: one per scenario of every flow simulator placed in the lesson (id flow:<name>:<scenario>).
  const flows = all.filter((u) => u.widget?.startsWith("flow-") && reg.FLOWS[u.widget])
    .flatMap((u) => reg.FLOWS[u.widget].scenarios.map((s) => `flow:${u.widget.slice(5)}:${s.id}`));
  index[slug] = { title: l.title, crumb: l.crumb, units, cards: (l.cards ?? []).length, video: l.scenes.length > 0, flows };
}
writeFileSync(new URL("../src/data/lesson-index.json", import.meta.url), JSON.stringify(index) + "\n");
console.log(`lesson-index.json: ${Object.keys(index).length} lessons`);
