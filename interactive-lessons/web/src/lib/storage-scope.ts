/**
 * Storage isolation per account. Every learning key lives under `interviewlab.` in localStorage and the rest of the app reads it directly.
 * To keep two people on one browser apart, the whole namespace is swapped when the scope changes:
 * the old scope's keys are saved into a vault blob, the namespace is cleared, and the new scope's vault is restored.
 * Scope is "guest" when signed out, otherwise the Supabase user id. This module has no imports on purpose: it runs
 * synchronously before any app module reads storage (see main.tsx) and must not pull in the Supabase client.
 */
export const GUEST = "guest";
const SCOPE_KEY = "interviewlab-scope";
const VAULT_PREFIX = "interviewlab-vault:";
const NS = "interviewlab.";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
/** Where supabase-js keeps the session; supabase.ts passes it explicitly so both sides always agree. */
export const authStorageKey = (() => {
  try { return url ? `sb-${new URL(url).hostname.split(".")[0]}-auth-token` : undefined; } catch { return undefined; }
})();

type Vault = Record<string, string>;

/** User id of the session stored in this browser, read synchronously; null when signed out or unreadable. */
export function storedUserId(): string | null {
  if (!authStorageKey) return null;
  try {
    const id = JSON.parse(localStorage.getItem(authStorageKey) || "null")?.user?.id;
    return typeof id === "string" && id ? id : null;
  } catch { return null; }
}

export const activeScope = (): string => localStorage.getItem(SCOPE_KEY) || GUEST;

const nsKeys = () => Object.keys(localStorage).filter((k) => k.startsWith(NS));
const readVault = (scope: string): Vault => {
  try {
    const v = JSON.parse(localStorage.getItem(VAULT_PREFIX + scope) || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch { return {}; }
};

function swapScope(from: string, to: string) {
  const snapshot: Vault = {};
  for (const k of nsKeys()) snapshot[k] = localStorage.getItem(k) ?? "";
  if (Object.keys(snapshot).length) localStorage.setItem(VAULT_PREFIX + from, JSON.stringify(snapshot));
  else localStorage.removeItem(VAULT_PREFIX + from);
  for (const k of nsKeys()) localStorage.removeItem(k);
  const next = readVault(to);
  for (const [k, v] of Object.entries(next)) if (k.startsWith(NS) && typeof v === "string") localStorage.setItem(k, v);
  localStorage.removeItem(VAULT_PREFIX + to);
  localStorage.setItem(SCOPE_KEY, to);
}

/** Runs once at load. Returns true when the scope changed and the page is reloading (callers must not render). */
function bootScope(): boolean {
  try {
    const want = storedUserId() ?? GUEST;
    const have = localStorage.getItem(SCOPE_KEY);
    // First load with scoping: data already in this browser belongs to whoever is current, so nobody loses progress.
    if (!have) { localStorage.setItem(SCOPE_KEY, want); return false; }
    if (have === want) return false;
    swapScope(have, want);
    location.reload();
    return true;
  } catch { return false; }
}
export const scopeReloading = bootScope();

/** True when the signed-in user (or guest, for null) owns the data currently in localStorage. */
export const ownsActiveScope = (userId: string | null) => activeScope() === (userId ?? GUEST);

/** Guest progress left in the vault (a guest session that ended in a sign-in), as keys under the namespace. */
export function guestVault(): Vault { return readVault(GUEST); }
export const hasGuestProgress = () =>
  Object.entries(guestVault()).some(([k, v]) => k.startsWith(NS) && k !== "interviewlab.last" && typeof v === "string" && v.length > 2);

const parse = (s: string | null): unknown => { try { return s === null ? undefined : JSON.parse(s); } catch { return undefined; } };
function mergeValue(mine: unknown, theirs: unknown): unknown {
  if (mine === undefined) return theirs;
  if (theirs === undefined) return mine;
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    const seen = new Set(mine.map((x) => JSON.stringify(x)));
    return [...mine, ...theirs.filter((x) => !seen.has(JSON.stringify(x)))].sort((a, b) => (typeof a === "string" && typeof b === "string" ? a.localeCompare(b) : 0));
  }
  if (mine && theirs && typeof mine === "object" && typeof theirs === "object" && !Array.isArray(mine) && !Array.isArray(theirs)) {
    const out: Record<string, unknown> = { ...(mine as object) };
    for (const [k, v] of Object.entries(theirs as object)) out[k] = k in out ? (v === true ? true : mergeValue(out[k], v)) : v;
    return out;
  }
  return mine;
}

/** Merge the guest vault into the current account's data (solved stays solved, lists are unioned, existing account values win), then drop the vault. */
export function importGuestProgress(): void {
  for (const [k, raw] of Object.entries(guestVault())) {
    if (!k.startsWith(NS)) continue;
    const mine = parse(localStorage.getItem(k));
    const theirs = parse(raw);
    if (theirs === undefined) continue;
    localStorage.setItem(k, JSON.stringify(mergeValue(mine, theirs)));
  }
  localStorage.removeItem(VAULT_PREFIX + GUEST);
}

export const discardGuestProgress = () => localStorage.removeItem(VAULT_PREFIX + GUEST);
