import {
  DAY,
  MODES,
  dayKey,
  memberships,
  normalize,
  spellingDiff,
  type State,
  type Attempt,
  type ExerciseMode,
} from "./model";
export type SpellingPattern =
  | "double letters"
  | "letter order"
  | "missing letter"
  | "extra letter"
  | "wrong letter"
  | "capitalisation or spacing"
  | "other";
export function spellingPattern(actual: string, expected: string): SpellingPattern {
  const a = normalize(actual),
    b = normalize(expected);
  if (a === b) return "capitalisation or spacing";
  if (a.length === b.length) {
    const mismatches = Array.from(a)
      .map((c, i) => (c !== b[i] ? i : -1))
      .filter((i) => i >= 0);
    if (
      mismatches.length === 2 &&
      mismatches[1] === mismatches[0] + 1 &&
      a[mismatches[0]] === b[mismatches[1]] &&
      a[mismatches[1]] === b[mismatches[0]]
    )
      return "letter order";
  }
  const edits = spellingDiff(a, b).filter((e) => e.kind !== "same");
  if (edits.length === 1) {
    const e = edits[0];
    if (e.kind === "missing" || e.kind === "extra") {
      const longer = e.kind === "missing" ? b : a,
        shorter = e.kind === "missing" ? a : b;
      for (let i = 0; i < longer.length; i++)
        if (
          longer.slice(0, i) + longer.slice(i + 1) === shorter &&
          (longer[i] === longer[i - 1] || longer[i] === longer[i + 1])
        )
          return "double letters";
      return e.kind === "missing" ? "missing letter" : "extra letter";
    }
    if (e.kind === "replace") return "wrong letter";
  }
  return "other";
}
export function analyse(state: State, now: number) {
  const words = new Map(state.words.map((w) => [w.id, w]));
  const active = state.attempts.filter((a) => {
    const w = words.get(a.wordId);
    return (
      w &&
      a.at >=
        Math.max(
          w.memoryResetAt ?? w.createdAt,
          state.reviews[a.wordId]?.skills?.[a.mode]?.resetAt ?? 0,
        )
    );
  });
  const recent = active.filter((a) => a.at >= now - 30 * DAY && a.at <= now);
  const seen = new Set<string>(),
    first: Attempt[] = [];
  for (const a of recent) {
    const key = a.sessionId ? JSON.stringify([a.sessionId, a.wordId, a.mode]) : a.id;
    if (!seen.has(key)) {
      seen.add(key);
      first.push(a);
    }
  }
  const modes = MODES.filter((m): m is ExerciseMode => m !== "mixed").map((mode) => {
    const list = first.filter((a) => a.mode === mode),
      objective = list.filter((a) => !a.selfAssessed),
      self = list.filter((a) => a.selfAssessed);
    return {
      mode,
      total: list.length,
      correct: list.filter((a) => a.correct).length,
      objective: objective.length,
      objectiveCorrect: objective.filter((a) => a.correct).length,
      self: self.length,
      selfCorrect: self.filter((a) => a.correct).length,
    };
  });
  const weak = modes
    .filter((m) => m.mode !== "writing" && m.total >= 3)
    .sort((a, b) => a.correct / a.total - b.correct / b.total)[0];
  const misses = new Map<string, number>(),
    patterns = new Map<SpellingPattern, number>(),
    collectionStats = new Map<string, { total: number; correct: number }>();
  for (const a of first) {
    if (!a.correct) {
      misses.set(a.wordId, (misses.get(a.wordId) ?? 0) + 1);
      if (a.mode === "spelling") {
        const p = spellingPattern(a.answer, a.expected);
        patterns.set(p, (patterns.get(p) ?? 0) + 1);
      }
    }
    for (const c of memberships(words.get(a.wordId)!)) {
      const v = collectionStats.get(c) ?? { total: 0, correct: 0 };
      v.total++;
      if (a.correct) v.correct++;
      collectionStats.set(c, v);
    }
  }
  const sessions = new Map<string, Attempt[]>();
  for (const a of state.attempts) {
    if (!a.sessionId) continue;
    const list = sessions.get(a.sessionId) ?? [];
    list.push(a);
    sessions.set(a.sessionId, list);
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - 6 + i);
    const day = dayKey(d.getTime());
    return { day, label: d.toLocaleDateString("en", { weekday: "short" }), count: 0 };
  });
  const days = new Map(week.map((d) => [d.day, d]));
  for (const a of state.attempts) {
    const d = days.get(dayKey(a.at));
    if (d) d.count++;
  }
  return {
    reviewed: new Set(active.filter((a) => a.mode !== "writing").map((a) => a.wordId)).size,
    sustained: state.words.filter(
      (w) => state.reviews[w.id].repetitions >= 3 && state.reviews[w.id].interval >= 7,
    ).length,
    first,
    modes,
    weak: weak && weak.correct / weak.total < 0.8 ? weak : undefined,
    misses: [...misses.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, count]) => ({ id, term: words.get(id)!.term, count })),
    patterns: [...patterns.entries()].sort((a, b) => b[1] - a[1]),
    collectionStats,
    sessions: [...sessions.values()]
      .sort((a, b) => b[b.length - 1].at - a[a.length - 1].at)
      .slice(0, 7),
    week,
  };
}
