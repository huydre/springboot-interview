import type { Lesson } from "./types";

// Each lesson file is its own chunk; the lesson page downloads only the one named by `?bai=`.
const loaders = import.meta.glob<Record<string, unknown>>("./lessons/*.ts");

const isLesson = (v: unknown, slug: string): v is Lesson =>
  !!v && typeof v === "object" && (v as Lesson).slug === slug && Array.isArray((v as Lesson).sections);

async function load(slug: string): Promise<Lesson> {
  const loader = loaders[`./lessons/${slug}.ts`];
  if (!loader) return load("oop");
  const mod = await loader();
  const found = Object.values(mod).find((v) => isLesson(v, slug));
  if (!found) throw new Error(`lesson file ./lessons/${slug}.ts exports no lesson with slug "${slug}"`);
  return found as Lesson;
}

/** The lesson picked by `?bai=<slug>`, defaulting to OOP for an unknown slug. */
export const lesson: Lesson = await load(new URLSearchParams(location.search).get("bai") ?? "oop");
