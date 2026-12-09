import type { Flow } from "../../components/flow-sim";

// Every data/flows/<name>-flow.ts exports one Flow and becomes widget "flow-<name>"; lesson authors never edit this file.
const modules = import.meta.glob<Record<string, Flow>>("./*-flow.ts", { eager: true });

export const FLOWS: Record<string, Flow> = Object.fromEntries(
  Object.entries(modules).map(([path, mod]) => ["flow-" + path.replace("./", "").replace("-flow.ts", ""), Object.values(mod)[0]]),
);
