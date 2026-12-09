import { lessonIndex } from "../data/lesson-index";
import { LAST_KEY, quizKey } from "../progress";
import { supabase } from "./supabase";
import { ownsActiveScope } from "./storage-scope";
import { recordStudyDay, saveStudyDays, studyDays } from "./streak";

/** Signed-in user id, but only when localStorage currently holds that account's data (never mirror another scope's progress). */
async function activeUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id ?? null;
  return id && ownsActiveScope(id) ? id : null;
}

type Saved = Record<string, boolean>;
const readLocal = (slug: string): Saved => {
  try { return JSON.parse(localStorage.getItem(quizKey(slug)) || "{}"); } catch { return {}; }
};

/** Mirror one answered section to the account (no-op when signed out). */
export async function pushSection(slug: string, sectionId: string, solved: boolean) {
  const uid = await activeUserId();
  if (!supabase || !uid) return;
  await supabase.from("lesson_progress").upsert({ user_id: uid, lesson_slug: slug, section_id: sectionId, solved, updated_at: new Date().toISOString() });
}

/** Remember the lesson opened last, so "Học tiếp" follows the learner to other devices. */
export async function pushLastLesson(slug: string) {
  const uid = await activeUserId();
  if (!supabase || !uid) return;
  await supabase.from("user_state").upsert({ user_id: uid, last_lesson: slug, updated_at: new Date().toISOString() });
}

/** Mark today as studied; when it is a new day and the learner is signed in, store the day list on the account. */
export async function markStudyDay() {
  if (!recordStudyDay()) return;
  const uid = await activeUserId();
  if (!supabase || !uid) return;
  await supabase.from("user_state").upsert({ user_id: uid, study_days: studyDays(), updated_at: new Date().toISOString() });
}

/** After sign-in (localStorage already holds only this account's data): pull the account's progress, merge it into localStorage (a solved section is never un-solved) and upload anything only this device knows. Returns true when local data changed. */
export async function syncProgress(userId: string): Promise<boolean> {
  if (!supabase || !ownsActiveScope(userId)) return false;
  const [{ data: rows, error }, { data: state }] = await Promise.all([
    supabase.from("lesson_progress").select("lesson_slug, section_id, solved").eq("user_id", userId),
    supabase.from("user_state").select("last_lesson, study_days").eq("user_id", userId).maybeSingle(),
  ]);
  if (error) return false;
  const remote: Record<string, Saved> = {};
  for (const r of rows ?? []) (remote[r.lesson_slug] ??= {})[r.section_id] = r.solved;

  let changed = false;
  const upload: { user_id: string; lesson_slug: string; section_id: string; solved: boolean }[] = [];
  for (const slug of Object.keys(lessonIndex)) {
    const local = readLocal(slug);
    const merged: Saved = { ...local };
    for (const [sid, ok] of Object.entries(remote[slug] ?? {})) if (ok && !merged[sid]) { merged[sid] = true; changed = true; }
    for (const [sid, ok] of Object.entries(local)) if (ok && !remote[slug]?.[sid]) upload.push({ user_id: userId, lesson_slug: slug, section_id: sid, solved: true });
    if (Object.keys(merged).length) localStorage.setItem(quizKey(slug), JSON.stringify(merged));
  }
  if (upload.length) await supabase.from("lesson_progress").upsert(upload);

  const remoteDays = (state?.study_days as string[] | undefined) ?? [];
  const localDays = studyDays();
  const allDays = [...new Set([...localDays, ...remoteDays])].sort();
  if (allDays.length !== localDays.length) { saveStudyDays(allDays); changed = true; }
  if (allDays.length !== remoteDays.length) await supabase.from("user_state").upsert({ user_id: userId, study_days: allDays, updated_at: new Date().toISOString() });

  const remoteLast = state?.last_lesson as string | undefined;
  const localLast = localStorage.getItem(LAST_KEY);
  if (remoteLast && !localLast && lessonIndex[remoteLast]) { localStorage.setItem(LAST_KEY, remoteLast); changed = true; }
  else if (localLast) await supabase.from("user_state").upsert({ user_id: userId, last_lesson: localLast, updated_at: new Date().toISOString() });
  return changed;
}
