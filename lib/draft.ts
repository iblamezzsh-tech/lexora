import type { Session } from "./model";
const KEY = "lexora.study-draft";
type Draft = { id: string; index: number; answer: string; shown: boolean; elapsed?: number };
export function getDraft(session: Session): { answer: string; shown: boolean; elapsed?: number } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const value = JSON.parse(raw) as Draft;
      if (
        value.id === session.id &&
        value.index === session.index &&
        typeof value.answer === "string" &&
        typeof value.shown === "boolean"
      )
        return {
          answer: value.answer.slice(0, 2000),
          shown: value.shown,
          elapsed:
            typeof value.elapsed === "number" && Number.isFinite(value.elapsed)
              ? Math.max(0, Math.min(3600, value.elapsed))
              : 0,
        };
    }
  } catch {
    /* IndexedDB session remains the fallback. */
  }
  return { answer: session.draft ?? "", shown: session.revealed ?? false };
}
export function setDraft(session: Session, answer: string, shown: boolean, elapsed = 0): boolean {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        id: session.id,
        index: session.index,
        answer: answer.slice(0, 2000),
        shown,
        elapsed,
      } satisfies Draft),
    );
    return true;
  } catch {
    return false;
  }
}
