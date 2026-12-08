import {
  fsrs,
  createEmptyCard,
  Rating as FsrsRating,
  State as FsrsState,
  type Card,
} from "ts-fsrs";
export const MODES = [
  "flashcard",
  "reverse",
  "spelling",
  "paraphrase",
  "context",
  "family",
  "writing",
  "mixed",
] as const;
export type Mode = (typeof MODES)[number];
export type ExerciseMode = Exclude<Mode, "mixed">;
export type Rating = 1 | 2 | 3 | 4;
export type Theme = "light" | "dark" | "system";
export const CATEGORIES = [
  "General English",
  "IELTS Reading",
  "IELTS Writing",
  "IELTS Listening",
  "IELTS Speaking",
  "SAT Reading and Writing",
] as const;
export type Category = (typeof CATEGORIES)[number];
export interface ExamExercise {
  mode: "context" | "paraphrase";
  prompt: string;
  answer: string;
  distractors: string[];
  explanation: string;
}
export interface WordContent {
  term: string;
  meaning: string;
  definition: string;
  uzbek: string;
  russian: string;
  pos: string;
  ipa: string;
  example: string;
  synonyms: string;
  antonyms: string;
  collocations: string;
  family: string;
  source: string;
  notes: string;
  collection: string;
  memberships?: string[];
  variants?: string;
  exam?: ExamExercise;
  category: Category;
  favorite: boolean;
}
export interface Word extends WordContent {
  id: string;
  createdAt: number;
  updatedAt: number;
  memoryResetAt?: number;
}
export interface Review {
  due: number;
  interval: number;
  repetitions: number;
  lapses: number;
  stage: "new" | "learning" | "review";
  memory?: Memory;
  skills?: Partial<Record<ExerciseMode, Review>>;
  resetAt?: number;
}
export interface Memory {
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: 0 | 1 | 2 | 3;
  last_review?: number;
}
export interface Attempt {
  id: string;
  wordId: string;
  at: number;
  mode: ExerciseMode;
  rating: Rating;
  correct: boolean;
  answer: string;
  expected: string;
  selfAssessed: boolean;
  sessionId?: string;
  activeMs?: number;
}
export interface Question {
  wordId: string;
  mode: ExerciseMode;
  prompt: string;
  expected: string;
  options: string[];
  choices?: string[];
  explanation?: string;
}
export interface Session {
  id: string;
  mode: Mode;
  questions: Question[];
  index: number;
  startedAt: number;
  draft?: string;
  revealed?: boolean;
  targetMs?: number;
  elapsedMs?: number;
}
export interface Settings {
  theme: Theme;
  goal: number;
  newLimit: number;
  strict: boolean;
  pronunciation?: "en-US" | "en-GB";
  retention?: number;
}
export interface State {
  version: 1;
  revision: number;
  words: Word[];
  reviews: Record<string, Review>;
  attempts: Attempt[];
  collections: string[];
  settings: Settings;
  session: Session | null;
}
export const blankWord: WordContent = {
  term: "",
  meaning: "",
  definition: "",
  uzbek: "",
  russian: "",
  pos: "",
  ipa: "",
  example: "",
  synonyms: "",
  antonyms: "",
  collocations: "",
  family: "",
  source: "",
  notes: "",
  collection: "",
  category: "General English",
  favorite: false,
};
export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  goal: 10,
  newLimit: 10,
  strict: true,
  pronunciation: "en-US",
  retention: 0.9,
};
export function emptyState(): State {
  return {
    version: 1,
    revision: 0,
    words: [],
    reviews: {},
    attempts: [],
    collections: [],
    settings: { ...DEFAULT_SETTINGS },
    session: null,
  };
}
export const DAY = 86400000;
export const normalize = (s: string) =>
  s.normalize("NFKC").trim().toLocaleLowerCase("en-US").replace(/\s+/g, " ");
export const dayKey = (t: number) => {
  const d = new Date(t);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
export function memberships(w: Pick<WordContent, "collection" | "memberships">): string[] {
  return [...new Set((w.memberships ?? [w.collection]).map((x) => x.trim()).filter(Boolean))];
}
export function inCollection(w: WordContent, c: string) {
  return !c || memberships(w).includes(c);
}
export function withMemberships<T extends WordContent>(w: T, names: string[]): T {
  const list = [...new Set(names.map((x) => x.trim()).filter(Boolean))];
  if (list.length > 100 || list.some((x) => x.length > 2000))
    throw Error("A word supports at most 100 valid collection memberships.");
  return { ...w, collection: list[0] ?? "", memberships: list };
}
export function newReview(now: number): Review {
  return { due: now, interval: 0, repetitions: 0, lapses: 0, stage: "new" };
}
const schedulers = new Map<number, ReturnType<typeof fsrs>>();
function schedulerFor(retention: number) {
  const key = Math.max(0.8, Math.min(0.95, Math.round(retention * 100) / 100));
  let scheduler = schedulers.get(key);
  if (!scheduler) {
    scheduler = fsrs({ request_retention: key, maximum_interval: 365, enable_fuzz: false });
    schedulers.set(key, scheduler);
  }
  return scheduler;
}
export function schedule(previous: Review, rating: Rating, now: number, retention = 0.9): Review {
  const card: Card = previous.memory
    ? {
        ...previous.memory,
        due: new Date(previous.due),
        last_review:
          previous.memory.last_review === undefined
            ? undefined
            : new Date(previous.memory.last_review),
      }
    : createEmptyCard(new Date(now));
  const grade = [FsrsRating.Again, FsrsRating.Hard, FsrsRating.Good, FsrsRating.Easy][
    rating - 1
  ] as 1 | 2 | 3 | 4;
  const next = schedulerFor(retention).next(
    card,
    new Date(Math.max(now, previous.memory?.last_review ?? 0)),
    grade,
  ).card;
  const { due, last_review, ...memory } = next;
  return {
    due: due.getTime(),
    interval: Math.max(0, (due.getTime() - now) / DAY),
    repetitions: rating === 1 ? 0 : previous.repetitions + 1,
    lapses: previous.lapses + (rating === 1 ? 1 : 0),
    stage: next.state === FsrsState.Review ? "review" : "learning",
    memory: { ...memory, last_review: last_review?.getTime() },
    ...(previous.resetAt === undefined ? {} : { resetAt: previous.resetAt }),
  };
}
export function restoreMemory(review: Review, attempts: Attempt[]): Review {
  if (review.memory || !attempts.length) return review;
  const eligible = attempts.filter((a) => a.mode !== "writing").sort((a, b) => a.at - b.at);
  if (!eligible.length) return review;
  let reconstructed = newReview(eligible[0].at);
  for (const attempt of eligible)
    reconstructed = schedule(reconstructed, attempt.correct ? attempt.rating : 1, attempt.at);
  // Preserve the user's existing due date and counts during migration.
  return { ...review, memory: reconstructed.memory };
}
export function saveWord(
  s: State,
  input: WordContent,
  id: string,
  now: number,
  editing = false,
): State {
  const term = input.term.trim(),
    meaning = input.meaning.trim();
  if (!term || !meaning) throw Error("Enter both an English word and its meaning.");
  if (term.length > 180 || meaning.length > 2000) throw Error("Word or meaning is too long.");
  if (
    s.words.some(
      (w) =>
        w.id !== id &&
        normalize(w.term) === normalize(term) &&
        normalize(w.meaning) === normalize(meaning),
    )
  )
    throw Error("This word and meaning are already saved.");
  const old = s.words.find((w) => w.id === id);
  if (editing && !old) throw Error("This word no longer exists.");
  if (!editing && old) throw Error("Duplicate identifier.");
  const item: Word = withMemberships(
    { ...input, term, meaning, id, createdAt: old?.createdAt ?? now, updatedAt: now },
    memberships(input),
  );
  const changed =
    old &&
    (normalize(old.term) !== normalize(term) || normalize(old.meaning) !== normalize(meaning));
  const invalidSkills: ExerciseMode[] = old
    ? (["reverse", "spelling", "context", "paraphrase", "family"] as ExerciseMode[]).filter(
        (mode) =>
          mode === "reverse" || mode === "spelling"
            ? (old.variants ?? "") !== (item.variants ?? "")
            : mode === "context"
              ? old.example !== item.example || (old.variants ?? "") !== (item.variants ?? "")
              : mode === "paraphrase"
                ? old.example !== item.example || old.synonyms !== item.synonyms
                : old.family !== item.family,
      )
    : [];
  if (changed) {
    item.memoryResetAt = now;
    delete item.exam;
  } else if (
    old &&
    ((item.exam?.mode === "context" && old.example !== item.example) ||
      (item.exam?.mode === "paraphrase" &&
        (old.example !== item.example || old.synonyms !== item.synonyms)))
  )
    delete item.exam;
  else if (old?.memoryResetAt !== undefined) item.memoryResetAt = old.memoryResetAt;
  const invalidSession =
    old &&
    s.session?.questions
      .slice(s.session.index)
      .some(
        (q) =>
          q.wordId === id &&
          (changed ||
            invalidSkills.includes(q.mode) ||
            (q.mode === "writing" && old.example !== item.example)),
      );
  const collections = [...new Set([...s.collections, ...memberships(item)])];
  const previous = s.reviews[id];
  const skills = previous?.skills ? { ...previous.skills } : undefined;
  if (skills)
    for (const mode of invalidSkills) {
      if (skills[mode] && question(item, mode)) skills[mode] = { ...newReview(now), resetAt: now };
      else delete skills[mode];
    }
  return {
    ...s,
    collections,
    words: old ? s.words.map((w) => (w.id === id ? item : w)) : [item, ...s.words],
    reviews: {
      ...s.reviews,
      [id]:
        changed || !old
          ? newReview(now)
          : invalidSkills.length
            ? { ...previous, skills: skills ?? {} }
            : previous,
    },
    session: invalidSession ? null : s.session,
  };
}
export function removeWord(s: State, id: string): State {
  const reviews = { ...s.reviews };
  delete reviews[id];
  return {
    ...s,
    words: s.words.filter((w) => w.id !== id),
    reviews,
    session: s.session?.questions.some((q) => q.wordId === id) ? null : s.session,
  };
}
export function nextDue(review: Review): number {
  return Math.min(review.due, ...Object.values(review.skills ?? {}).map((r) => r.due));
}
export function dueWords(s: State, now: number): Word[] {
  const today = dayKey(now),
    seenToday = new Set<string>(),
    seenEarlier = new Set<string>();
  for (const a of s.attempts) {
    if (a.mode === "writing") continue;
    const day = dayKey(a.at);
    if (day === today) seenToday.add(a.wordId);
    else if (day < today) seenEarlier.add(a.wordId);
  }
  const introducedToday = s.words.filter(
    (w) => seenToday.has(w.id) && !seenEarlier.has(w.id),
  ).length;
  const limit = Math.max(0, s.settings.newLimit - introducedToday);
  const due = s.words.filter((w) => s.reviews[w.id] && nextDue(s.reviews[w.id]) <= now);
  const compare = (a: Word, b: Word) =>
    nextDue(s.reviews[a.id]) - nextDue(s.reviews[b.id]) ||
    s.reviews[b.id].lapses - s.reviews[a.id].lapses ||
    a.id.localeCompare(b.id);
  return [
    ...due.filter((w) => s.reviews[w.id].stage !== "new").sort(compare),
    ...due
      .filter((w) => s.reviews[w.id].stage === "new")
      .sort(compare)
      .slice(0, limit),
  ];
}
const escapeRegex = (s: string) => s.replace(/[.*+?^$${}()|[\]\\]/g, "\\$&");
export function question(w: Word, mode: ExerciseMode, variant = 0): Question | null {
  const base = { wordId: w.id, mode, options: [] as string[] };
  if (w.exam?.mode === mode) {
    const choices = [w.exam.answer, ...w.exam.distractors],
      offset =
        (variant + Array.from(w.term).reduce((n, c) => n + c.charCodeAt(0), 0)) % choices.length;
    return {
      ...base,
      prompt: w.exam.prompt,
      expected: w.exam.answer,
      choices: [...choices.slice(offset), ...choices.slice(0, offset)],
      explanation: w.exam.explanation,
    };
  }
  if (mode === "flashcard") return { ...base, prompt: w.term, expected: w.meaning };
  if (mode === "reverse" || mode === "spelling")
    return {
      ...base,
      prompt: w.meaning,
      expected: w.term,
      options: (w.variants ?? "")
        .split(/[;\n]/)
        .map((x) => x.trim())
        .filter((x) => x.length > 0 && x.length <= 180)
        .slice(0, 12),
    };
  if (mode === "paraphrase") {
    // User-curated equivalents are self-checked against the example, not assumed universally interchangeable.
    if (!w.synonyms.trim() || !w.example.trim()) return null;
    return {
      ...base,
      prompt: w.example + " — paraphrase “" + w.term + "” in this context.",
      expected: w.synonyms,
    };
  }
  if (mode === "context") {
    if (!w.example.trim()) return null;
    const forms = [
      w.term,
      ...(w.variants ?? "")
        .split(/[;\n]/)
        .map((x) => x.trim())
        .filter(Boolean),
    ].sort((a, b) => b.length - a.length);
    const pattern = new RegExp(
      "(?<![\\p{L}\\p{N}])(?:" + forms.map(escapeRegex).join("|") + ")(?![\\p{L}\\p{N}])",
      "giu",
    );
    const match = w.example.match(new RegExp(pattern.source, "iu"));
    if (!match) return null;
    return {
      ...base,
      prompt: w.example.replace(new RegExp(pattern.source, "iu"), "______"),
      expected: match[0],
    };
  }
  if (mode === "family") {
    if (!w.family.trim()) return null;
    const forms = w.family
      .split(/[;\n]/)
      .map((x) => x.trim().match(/^(.+?)\s*\((noun|verb|adjective|adverb|gerund|plural)\)$/i))
      .filter((x): x is RegExpMatchArray => !!x && x[1].length <= 180)
      .slice(0, 24);
    if (forms.length) {
      const selected = forms[variant % forms.length];
      return {
        ...base,
        prompt: "Give the " + selected[2].toLowerCase() + " form of “" + w.term + "”.",
        expected: selected[1],
        options: forms
          .filter((x) => x[2].toLowerCase() === selected[2].toLowerCase())
          .map((x) => x[1]),
      };
    }
    return {
      ...base,
      prompt: "Recall the related grammatical forms of " + w.term,
      expected: w.family,
    };
  }
  return {
    ...base,
    prompt: "Write a natural sentence using “" + w.term + "”.",
    expected: w.example || w.meaning,
  };
}
export function seedCurriculum(word: Word, review: Review, attempts: Attempt[]): Review {
  const skills = { ...review.skills };
  let changed = false;
  const success = (m: ExerciseMode) =>
    attempts
      .filter((a) => a.mode === m && a.correct && a.rating >= 3)
      .sort((a, b) => a.at - b.at)[0]?.at;
  const unlock = (mode: ExerciseMode, at: number | undefined, delay: number) => {
    if (at !== undefined && !skills[mode] && question(word, mode)) {
      skills[mode] = newReview(at + delay * DAY);
      changed = true;
    }
  };
  const recognition = success("flashcard");
  unlock("reverse", recognition, 1);
  unlock("spelling", recognition, 2);
  const production = [success("reverse"), success("spelling")]
    .filter((x): x is number => x !== undefined)
    .sort((a, b) => a - b)[0];
  unlock("context", production, 1);
  unlock("paraphrase", production, 2);
  unlock("family", production, 3);
  return changed ? { ...review, skills } : review;
}
export function startSession(
  s: State,
  mode: Mode,
  count: number,
  now: number,
  id: string,
  reviewOnly = false,
  collection = "",
): State {
  if (!Number.isInteger(count) || count < 1 || count > 100)
    throw Error("Choose between 1 and 100 questions.");
  const modes: ExerciseMode[] = [
    "flashcard",
    "reverse",
    "spelling",
    "context",
    "paraphrase",
    "family",
    "writing",
  ];
  const stats = new Map<string, { tries: number; weight: number; misses: number; last: number }>();
  const wordsById = new Map(s.words.map((w) => [w.id, w]));
  for (const a of s.attempts) {
    const w = wordsById.get(a.wordId);
    if (
      !w ||
      a.at <
        Math.max(
          w.memoryResetAt ?? w.createdAt,
          s.reviews[a.wordId]?.skills?.[a.mode]?.resetAt ?? 0,
        )
    )
      continue;
    const key = a.wordId + ":" + a.mode;
    const v = stats.get(key) ?? { tries: 0, weight: 0, misses: 0, last: 0 };
    const weight = Math.exp(-Math.max(0, now - a.at) / (30 * DAY));
    v.tries++;
    v.weight += weight;
    if (!a.correct) v.misses += weight;
    v.last = Math.max(v.last, a.at);
    stats.set(key, v);
  }
  const score = (wordId: string, m: ExerciseMode) => {
    const v = stats.get(wordId + ":" + m),
      skill = s.reviews[wordId]?.skills?.[m];
    const urgency = skill
      ? Math.max(0, Math.min(0.6, ((now - skill.due) / DAY) * 0.15 + 0.25))
      : 0.3;
    return (v ? (v.misses + 1) / (v.weight + 3) : 0.4) + urgency;
  };
  const skillDue = (w: Word) =>
    mode === "mixed"
      ? Math.min(
          s.reviews[w.id].due,
          ...Object.values(s.reviews[w.id].skills ?? {}).map((r) => r.due),
        )
      : (s.reviews[w.id].skills?.[mode]?.due ?? s.reviews[w.id].due);
  const pool = (
    reviewOnly
      ? dueWords(s, now)
      : [...s.words].sort(
          (a, b) =>
            Number(skillDue(b) <= now) - Number(skillDue(a) <= now) ||
            (mode !== "mixed" && mode !== "writing" ? score(b.id, mode) - score(a.id, mode) : 0) ||
            skillDue(a) - skillDue(b) ||
            s.reviews[b.id].lapses - s.reviews[a.id].lapses,
        )
  ).filter((w) => inCollection(w, collection));
  const questions: Question[] = [];
  for (const w of pool) {
    let q: Question | null;
    if (mode === "mixed") {
      const review = s.reviews[w.id];
      const eligible = reviewOnly
        ? modes.filter(
            (m) =>
              m !== "writing" &&
              (review.stage === "new"
                ? m === "flashcard"
                : (review.skills?.[m]?.due ?? Infinity) <= now ||
                  (m === "flashcard" && review.due <= now)),
          )
        : modes;
      const candidates = eligible
        .map((m) => question(w, m, stats.get(w.id + ":" + m)?.tries ?? 0))
        .filter((v): v is Question => v !== null);
      candidates.sort((a, b) => {
        const ra = review.skills?.[a.mode],
          rb = review.skills?.[b.mode];
        const overdueA = !!ra && ra.stage !== "new" && ra.due <= now,
          overdueB = !!rb && rb.stage !== "new" && rb.due <= now;
        return reviewOnly && overdueA !== overdueB
          ? Number(overdueB) - Number(overdueA)
          : score(w.id, b.mode) - score(w.id, a.mode);
      });
      q = candidates[0] ?? (reviewOnly ? question(w, "flashcard") : null);
    } else q = question(w, mode, stats.get(w.id + ":" + mode)?.tries ?? 0);
    if (q) questions.push(q);
    if (questions.length >= count) break;
  }
  if (!questions.length)
    throw Error(
      "No eligible words. Add vocabulary or the required example, synonyms, or word-family details.",
    );
  return {
    ...s,
    session: {
      id,
      mode,
      questions,
      index: 0,
      startedAt: now,
      targetMs: count === 4 ? 120000 : count === 8 ? 300000 : count === 20 ? 900000 : undefined,
      elapsedMs: 0,
    },
  };
}
export function record(
  s: State,
  sessionId: string,
  index: number,
  rating: Rating,
  answer: string,
  now: number,
  id: string,
  activeMs = 0,
): State {
  if (![1, 2, 3, 4].includes(rating)) throw Error("Invalid rating.");
  const session = s.session;
  if (s.attempts.some((a) => a.id === id)) throw Error("Duplicate attempt identifier.");
  if (answer.length > 2000) throw Error("Answer is too long.");
  if (!session || session.id !== sessionId || session.index !== index)
    throw Error("This answer was already recorded or the session changed.");
  const q = session.questions[index],
    review = s.reviews[q.wordId];
  if (!review) throw Error("This word was removed.");
  const selfAssessed = !isTyped(q);
  const correct = selfAssessed ? rating >= 2 : gradeAnswer(q, answer, s.settings.strict);
  const duration = Math.max(0, Math.min(Number.isFinite(activeMs) ? activeMs : 0, 3600000));
  const attempt: Attempt = {
    id,
    wordId: q.wordId,
    at: now,
    mode: q.mode,
    rating: selfAssessed ? rating : correct ? 3 : 1,
    correct,
    answer,
    expected: q.expected,
    selfAssessed,
    sessionId,
    activeMs: duration,
  };
  // Writing self-assessment is tracked but does not alter the memorisation schedule.
  const effective = attempt.rating;
  const scheduled =
    q.mode === "writing" ? review : schedule(review, effective, now, s.settings.retention ?? 0.9);
  const aggregate =
    q.mode === "writing" || (correct && review.due > now && review.stage === "review")
      ? review
      : scheduled;
  const priorSkill = review.skills?.[q.mode] ?? newReview(now);
  const skill =
    q.mode === "writing"
      ? undefined
      : correct && priorSkill.stage === "review" && priorSkill.due > now
        ? priorSkill
        : schedule(priorSkill, effective, now, s.settings.retention ?? 0.9);
  const word = s.words.find((w) => w.id === q.wordId)!;
  const skills = skill ? { ...review.skills, [q.mode]: skill } : review.skills;
  // Curriculum: begin with recognition, introduce production and spelling, then contextual skills.
  if (skill && skills && correct && rating >= 3) {
    const unlock = (mode: ExerciseMode, delay: number) => {
      if (!skills[mode] && question(word, mode)) skills[mode] = newReview(now + delay * DAY);
    };
    if (q.mode === "flashcard") {
      unlock("reverse", 1);
      unlock("spelling", 2);
    }
    if (q.mode === "reverse" || q.mode === "spelling") {
      unlock("context", 1);
      unlock("paraphrase", 2);
      unlock("family", 3);
    }
  }
  const nextReviews = skill ? { ...s.reviews, [q.wordId]: { ...aggregate, skills } } : s.reviews;
  const elapsedMs = (session.elapsedMs ?? 0) + duration;
  const timeUp = !!session.targetMs && elapsedMs >= session.targetMs;
  const nextIndex = index + 1;
  // At most one extra retry per word/mode in a session. No endless failure loop.
  const prior = session.questions
    .slice(0, index)
    .some((v) => v.wordId === q.wordId && v.mode === q.mode);
  const questions =
    !correct && !prior && session.questions.length < 100
      ? [...session.questions, q]
      : session.questions;
  return {
    ...s,
    reviews: nextReviews,
    attempts: [...s.attempts, attempt],
    session:
      timeUp || nextIndex >= questions.length
        ? null
        : { ...session, questions, index: nextIndex, draft: "", revealed: false, elapsedMs },
  };
}
export function isTyped(q: Question) {
  return (
    !!q.choices?.length ||
    ["reverse", "spelling", "context"].includes(q.mode) ||
    (q.mode === "family" && q.options.length > 0)
  );
}
export function gradeAnswer(q: Question, answer: string, strict: boolean) {
  const exact = strict && q.mode === "spelling";
  return [q.expected, ...q.options].some((v) => checkAnswer(answer, v, exact));
}
export function restoreSkills(review: Review, attempts: Attempt[]): Review {
  if (review.skills) return review;
  const skills: Partial<Record<ExerciseMode, Review>> = {};
  for (const a of attempts.filter((x) => x.mode !== "writing").sort((a, b) => a.at - b.at))
    skills[a.mode] = schedule(skills[a.mode] ?? newReview(a.at), a.correct ? a.rating : 1, a.at);
  return Object.keys(skills).length ? { ...review, skills } : review;
}
export function checkAnswer(answer: string, expected: string, strict: boolean) {
  return strict
    ? answer.trim().normalize("NFC") === expected.trim().normalize("NFC")
    : normalize(answer) === normalize(expected);
}
export function spellingDiff(
  actual: string,
  expected: string,
): { kind: "same" | "missing" | "extra" | "replace"; text: string }[] {
  const a = Array.from(actual.normalize("NFC")).slice(0, 300),
    b = Array.from(expected.normalize("NFC")).slice(0, 300);
  const dp = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
  const edits: ReturnType<typeof spellingDiff> = [];
  let i = a.length,
    j = b.length;
  while (i || j) {
    if (i && j && a[i - 1] === b[j - 1]) {
      edits.push({ kind: "same", text: a[--i] });
      j--;
    } else if (i && j && dp[i][j] === dp[i - 1][j - 1] + 1) {
      edits.push({ kind: "replace", text: a[i - 1] + " → " + b[j - 1] });
      i--;
      j--;
    } else if (j && dp[i][j] === dp[i][j - 1] + 1) edits.push({ kind: "missing", text: b[--j] });
    else edits.push({ kind: "extra", text: a[--i] });
  }
  return edits.reverse();
}
export function streak(attempts: Attempt[], now: number): number {
  const dates = new Set(attempts.map((a) => dayKey(a.at)));
  const d = new Date(now);
  if (!dates.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (dates.has(dayKey(d.getTime()))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Import once, with constant-time duplicate checks and atomic validation. */
export function bulkAdd(
  s: State,
  inputs: WordContent[],
  makeId: () => string,
  now: number,
): { state: State; added: number; skipped: number } {
  const seen = new Set(
    s.words.map((w) => JSON.stringify([normalize(w.term), normalize(w.meaning)])),
  );
  const ids = new Set(s.words.map((w) => w.id)),
    words: Word[] = [],
    reviews = { ...s.reviews },
    collections = new Set(s.collections);
  let skipped = 0;
  for (const input of inputs) {
    const term = input.term.trim(),
      meaning = input.meaning.trim(),
      key = JSON.stringify([normalize(term), normalize(meaning)]);
    if (!term || !meaning || term.length > 180 || meaning.length > 2000)
      throw Error("Each imported item needs a valid word and meaning.");
    if (seen.has(key)) {
      skipped++;
      continue;
    }
    const id = makeId();
    if (ids.has(id)) throw Error("Duplicate identifier.");
    seen.add(key);
    ids.add(id);
    words.push({ ...input, term, meaning, id, createdAt: now, updatedAt: now });
    reviews[id] = newReview(now);
    for (const c of memberships(input)) collections.add(c);
  }
  return {
    state: {
      ...s,
      words: [...words.reverse(), ...s.words],
      reviews,
      collections: [...collections],
    },
    added: words.length,
    skipped,
  };
}
