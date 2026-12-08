import {
  emptyState,
  restoreMemory,
  restoreSkills,
  seedCurriculum,
  memberships,
  DEFAULT_SETTINGS,
  CATEGORIES,
  blankWord,
  MODES,
  type State,
  type Word,
  type Review,
  type Attempt,
  type Settings,
  type Session,
} from "./model";
const DB = "lexora",
  LEGACY = "workspace",
  KEY = "state";
const STORES = ["meta", "words", "reviews", "attempts", "backups"] as const;
type Meta = Omit<State, "words" | "reviews" | "attempts"> & { backupDay?: string };
function split(state: State): Meta {
  const { words, reviews, attempts, ...meta } = state;
  void words;
  void reviews;
  void attempts;
  return meta;
}
const request = <T>(req: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
const open = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 2);
    req.onupgradeneeded = () => {
      const db = req.result,
        tx = req.transaction!;
      if (!db.objectStoreNames.contains(LEGACY)) db.createObjectStore(LEGACY);
      for (const name of STORES)
        if (!db.objectStoreNames.contains(name)) {
          const store = db.createObjectStore(name);
          if (name === "attempts") store.createIndex("wordId", "wordId");
          if (name === "words") store.createIndex("term", "term");
          if (name === "reviews") store.createIndex("due", "due");
        }
      const old = tx.objectStore(LEGACY).get(KEY);
      old.onsuccess = () => {
        const raw = old.result as State | undefined;
        if (!raw) return;
        let state: State;
        try {
          state = validateBackup(raw);
        } catch {
          return;
        }
        tx.objectStore("meta").put(split(state), KEY);
        for (const w of state.words) tx.objectStore("words").put(w, w.id);
        for (const [id, r] of Object.entries(state.reviews)) tx.objectStore("reviews").put(r, id);
        for (const a of state.attempts) tx.objectStore("attempts").put(a, a.id);
        tx.objectStore("backups").put(raw, "pre-migration");
      };
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(Error("Close other Lexora tabs to finish the database update."));
  });
export async function load(): Promise<State> {
  const db = await open();
  try {
    const tx = db.transaction([...STORES, LEGACY], "readonly");
    const [meta, words, reviewKeys, reviewValues, attempts, legacy] = await Promise.all([
      request(tx.objectStore("meta").get(KEY)) as Promise<Meta | undefined>,
      request(tx.objectStore("words").getAll()) as Promise<Word[]>,
      request(tx.objectStore("reviews").getAllKeys()),
      request(tx.objectStore("reviews").getAll()),
      request(tx.objectStore("attempts").getAll()) as Promise<Attempt[]>,
      request(tx.objectStore(LEGACY).get(KEY)),
    ]);
    if (!meta) return legacy ? validateBackup(legacy) : emptyState();
    const reviews = Object.fromEntries(reviewKeys.map((id, i) => [String(id), reviewValues[i]]));
    return validateBackup({
      ...meta,
      words: words.sort((a, b) => b.createdAt - a.createdAt),
      reviews,
      attempts: attempts.sort((a, b) => a.at - b.at),
    });
  } finally {
    db.close();
  }
}
export async function persist(
  state: State,
  expected: number,
  previous?: State,
  forceBackup = false,
): Promise<State> {
  const next = { ...state, revision: expected + 1 };
  // Validate before opening a write transaction; retain object identities for incremental writes.
  const checked = validateBackup(next, false);
  if (next.session && !checked.session) throw Error("Session data is invalid.");
  const db = await open();
  try {
    return await new Promise<State>((resolve, reject) => {
      const tx = db.transaction([...STORES, LEGACY], "readwrite"),
        meta = tx.objectStore("meta");
      let reason: Error | undefined;
      const guard = meta.get(KEY);
      guard.onsuccess = () => {
        const old = guard.result as Meta | undefined;
        const commit = (revision: number) => {
          if (revision !== expected) {
            reason = Error("Another tab changed your data. Reload before continuing.");
            tx.abort();
            return;
          }
          try {
            const day = new Date().toISOString().slice(0, 10),
              backupDay = old?.backupDay,
              nextWordIds = new Set(next.words.map((w) => w.id));
            if (previous && previous.words.length && backupDay !== day)
              tx.objectStore("backups").put(previous, "daily");
            if (
              previous &&
              (forceBackup ||
                previous.words.some((w) => !nextWordIds.has(w.id)) ||
                previous.attempts.length > state.attempts.length)
            )
              tx.objectStore("backups").put(previous, "before-destructive");
            meta.put({ ...split(next), backupDay: previous?.words.length ? day : backupDay }, KEY);
            const words = tx.objectStore("words"),
              reviews = tx.objectStore("reviews"),
              attempts = tx.objectStore("attempts");
            if (!previous || !old) {
              words.clear();
              reviews.clear();
              attempts.clear();
            }
            const oldWords = new Map(previous?.words.map((w) => [w.id, w]));
            const oldAttempts = new Map(previous?.attempts.map((a) => [a.id, a]));
            const newIds = new Set(next.words.map((w) => w.id)),
              newAttempts = new Set(next.attempts.map((a) => a.id));
            if (previous && old) {
              for (const w of previous.words)
                if (!newIds.has(w.id)) {
                  words.delete(w.id);
                  reviews.delete(w.id);
                }
              for (const a of previous.attempts) if (!newAttempts.has(a.id)) attempts.delete(a.id);
            }
            for (const w of next.words) {
              if (!old || !previous || oldWords.get(w.id) !== w) words.put(w, w.id);
              if (!old || !previous || previous.reviews[w.id] !== next.reviews[w.id])
                reviews.put(next.reviews[w.id], w.id);
            }
            for (const a of next.attempts)
              if (!old || !previous || oldAttempts.get(a.id) !== a) attempts.put(a, a.id);
          } catch (e) {
            reason = e instanceof Error ? e : Error("Could not write vocabulary.");
            tx.abort();
          }
        };
        if (old) commit(old.revision);
        else {
          const legacy = tx.objectStore(LEGACY).get(KEY);
          legacy.onsuccess = () => commit(legacy.result?.revision ?? 0);
        }
      };
      tx.oncomplete = () => resolve(next);
      tx.onerror = () => reject(reason ?? tx.error);
      tx.onabort = () => reject(reason ?? tx.error ?? Error("Save aborted."));
    });
  } finally {
    db.close();
  }
}
export async function recoveryExport(): Promise<unknown> {
  const db = await open();
  try {
    const tx = db.transaction([...STORES, LEGACY], "readonly");
    const values = await Promise.all(
      [...STORES, LEGACY].map(async (name) => {
        const store = tx.objectStore(name);
        const [keys, values] = await Promise.all([
          request(store.getAllKeys()),
          request(store.getAll()),
        ]);
        return { keys, values };
      }),
    );
    return Object.fromEntries([...STORES, LEGACY].map((name, i) => [name, values[i]]));
  } finally {
    db.close();
  }
}
export async function localBackup(): Promise<State | null> {
  const db = await open();
  try {
    const tx = db.transaction("backups", "readonly");
    const store = tx.objectStore("backups");
    const candidates = await Promise.all([
      request(store.get("daily")),
      request(store.get("pre-migration")),
      request(store.get("before-destructive")),
    ]);
    const valid = candidates
      .flatMap((v) => {
        if (!v) return [];
        try {
          return [validateBackup(v)];
        } catch {
          return [];
        }
      })
      .sort((a, b) => b.revision - a.revision);
    return valid[0] ?? null;
  } finally {
    db.close();
  }
}
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const timestamp = (v: unknown): v is number => finite(v) && v <= 8640000000000000;
const validId = (v: unknown): v is string =>
  typeof v === "string" &&
  v.length > 0 &&
  v.length <= 180 &&
  !["__proto__", "constructor", "prototype"].includes(v);
const bounded = (v: unknown, max = 2000): v is string => typeof v === "string" && v.length <= max;
const str = (v: unknown): v is string => typeof v === "string";
const rating = (v: unknown) => [1, 2, 3, 4].includes(v as number);
export function validateBackup(raw: unknown, hydrate = true): State {
  if (
    !object(raw) ||
    raw.version !== 1 ||
    !Array.isArray(raw.words) ||
    !object(raw.reviews) ||
    !Array.isArray(raw.attempts) ||
    !Array.isArray(raw.collections) ||
    !object(raw.settings)
  )
    throw Error("Unsupported or invalid Lexora backup.");
  const words: Word[] = raw.words.map((w) => {
    if (
      !object(w) ||
      !validId(w.id) ||
      !timestamp(w.createdAt) ||
      !timestamp(w.updatedAt) ||
      !str(w.term) ||
      !w.term.trim() ||
      w.term.length > 180 ||
      !str(w.meaning) ||
      !w.meaning.trim() ||
      w.meaning.length > 2000
    )
      throw Error("Invalid vocabulary entry.");
    for (const k of Object.keys(blankWord))
      if (k !== "favorite" && k !== "category" && !bounded(w[k]))
        throw Error("Invalid vocabulary field: " + k);
    if (typeof w.favorite !== "boolean" || !CATEGORIES.includes(w.category as Word["category"]))
      throw Error("Invalid word category.");
    if (w.memoryResetAt !== undefined && !timestamp(w.memoryResetAt))
      throw Error("Invalid memory reset timestamp.");
    if (
      w.memberships !== undefined &&
      (!Array.isArray(w.memberships) ||
        w.memberships.length > 100 ||
        !w.memberships.every((v) => bounded(v, 2000)))
    )
      throw Error("Invalid collection membership.");
    if (w.variants !== undefined && !bounded(w.variants, 1000))
      throw Error("Invalid spelling variants.");
    if (w.exam !== undefined) {
      const e = w.exam;
      if (
        !object(e) ||
        !["context", "paraphrase"].includes(String(e.mode)) ||
        !bounded(e.prompt, 5000) ||
        !bounded(e.answer, 2000) ||
        !e.answer.trim() ||
        !bounded(e.explanation, 2000) ||
        !Array.isArray(e.distractors) ||
        e.distractors.length !== 3 ||
        !e.distractors.every((v) => bounded(v, 2000) && v.trim()) ||
        new Set([e.answer, ...e.distractors].map((v) => String(v).trim().toLowerCase())).size !== 4
      )
        throw Error("Invalid exam exercise.");
    }
    return w as unknown as Word;
  });
  if (new Set(words.map((w) => w.id)).size !== words.length)
    throw Error("Duplicate word identifiers.");
  const reviews: Record<string, Review> = Object.create(null);
  for (const w of words) {
    if (!Object.hasOwn(raw.reviews, w.id)) throw Error("Missing review state.");
    const r = raw.reviews[w.id];
    if (
      !object(r) ||
      !timestamp(r.due) ||
      !finite(r.interval) ||
      r.interval > 366 ||
      !finite(r.repetitions) ||
      !Number.isSafeInteger(r.repetitions) ||
      !finite(r.lapses) ||
      !Number.isSafeInteger(r.lapses) ||
      !["new", "learning", "review"].includes(r.stage as string)
    )
      throw Error("Invalid review state.");
    if (r.resetAt !== undefined && !timestamp(r.resetAt)) throw Error("Invalid reset date.");
    const memory = r.memory;
    if (
      memory !== undefined &&
      (!object(memory) ||
        !finite(memory.stability) ||
        !finite(memory.difficulty) ||
        memory.difficulty > 10 ||
        !finite(memory.elapsed_days) ||
        !finite(memory.scheduled_days) ||
        !finite(memory.learning_steps) ||
        !finite(memory.reps) ||
        !finite(memory.lapses) ||
        ![0, 1, 2, 3].includes(memory.state as number) ||
        (memory.last_review !== undefined && !timestamp(memory.last_review)))
    )
      throw Error("Invalid memory state.");
    if (r.skills !== undefined) {
      if (!object(r.skills)) throw Error("Invalid skill memory.");
      for (const [mode, value] of Object.entries(r.skills)) {
        if (
          !MODES.slice(0, -1).includes(mode as Attempt["mode"]) ||
          !object(value) ||
          !timestamp(value.due) ||
          !finite(value.interval) ||
          value.interval > 366 ||
          !finite(value.repetitions) ||
          !finite(value.lapses) ||
          !["new", "learning", "review"].includes(value.stage as string)
        )
          throw Error("Invalid skill review.");
        if (value.resetAt !== undefined && !timestamp(value.resetAt))
          throw Error("Invalid skill reset date.");
        const mem = value.memory;
        if (
          mem !== undefined &&
          (!object(mem) ||
            !finite(mem.stability) ||
            !finite(mem.difficulty) ||
            mem.difficulty > 10 ||
            !finite(mem.elapsed_days) ||
            !finite(mem.scheduled_days) ||
            !finite(mem.learning_steps) ||
            !finite(mem.reps) ||
            !finite(mem.lapses) ||
            ![0, 1, 2, 3].includes(mem.state as number) ||
            (mem.last_review !== undefined && !timestamp(mem.last_review)))
        )
          throw Error("Invalid skill memory parameters.");
      }
    }
    reviews[w.id] = r as unknown as Review;
  }
  const attempts: Attempt[] = raw.attempts.map((a) => {
    if (
      !object(a) ||
      !validId(a.id) ||
      !validId(a.wordId) ||
      !timestamp(a.at) ||
      !MODES.slice(0, -1).includes(a.mode as Attempt["mode"]) ||
      !rating(a.rating) ||
      typeof a.correct !== "boolean" ||
      typeof a.selfAssessed !== "boolean" ||
      !bounded(a.answer) ||
      !bounded(a.expected, 4000)
    )
      throw Error("Invalid review history.");
    if (a.sessionId !== undefined && !bounded(a.sessionId, 180))
      throw Error("Invalid session identifier.");
    if (a.activeMs !== undefined && (!finite(a.activeMs) || a.activeMs > 3600000))
      throw Error("Invalid active study time.");
    return a as unknown as Attempt;
  });
  if (
    new Set(attempts.map((a) => a.id)).size !== attempts.length ||
    !raw.collections.every((c) => bounded(c, 2000))
  )
    throw Error("Invalid history or collections.");
  if (hydrate) {
    const history = new Map<string, Attempt[]>();
    for (const a of attempts) {
      const list = history.get(a.wordId) ?? [];
      list.push(a);
      history.set(a.wordId, list);
    }
    for (const w of words) {
      const entries = (history.get(w.id) ?? []).filter(
        (a) => a.at >= (w.memoryResetAt ?? w.createdAt),
      );
      reviews[w.id] = seedCurriculum(
        w,
        restoreSkills(restoreMemory(reviews[w.id], entries), entries),
        entries,
      );
    }
  }
  const s = raw.settings;
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    theme: ["light", "dark", "system"].includes(s.theme as string)
      ? (s.theme as Settings["theme"])
      : "system",
    goal: finite(s.goal) ? Math.max(1, Math.min(200, Math.round(s.goal))) : 10,
    newLimit: finite(s.newLimit) ? Math.min(100, Math.round(s.newLimit)) : 10,
    strict: typeof s.strict === "boolean" ? s.strict : true,
    pronunciation: s.pronunciation === "en-GB" ? "en-GB" : "en-US",
    retention:
      typeof s.retention === "number" && s.retention >= 0.8 && s.retention <= 0.95
        ? s.retention
        : 0.9,
  };
  let session: Session | null = null;
  const z = raw.session;
  if (
    object(z) &&
    validId(z.id) &&
    MODES.includes(z.mode as Session["mode"]) &&
    timestamp(z.startedAt) &&
    finite(z.index) &&
    Number.isInteger(z.index) &&
    Array.isArray(z.questions) &&
    z.questions.length <= 100 &&
    z.index < z.questions.length &&
    z.questions.every(
      (q) =>
        object(q) &&
        str(q.wordId) &&
        words.some((w) => w.id === q.wordId) &&
        MODES.slice(0, -1).includes(q.mode as Attempt["mode"]) &&
        bounded(q.prompt, 5000) &&
        bounded(q.expected, 4000) &&
        Array.isArray(q.options) &&
        q.options.length <= 24 &&
        q.options.every((v) => bounded(v, 2000)) &&
        (q.choices === undefined ||
          (Array.isArray(q.choices) &&
            q.choices.length === 4 &&
            q.choices.every((v) => bounded(v, 2000)) &&
            q.choices.includes(q.expected))) &&
        (q.explanation === undefined || bounded(q.explanation, 2000)),
    )
  )
    session = {
      ...z,
      draft: bounded(z.draft) ? z.draft : "",
      revealed: z.revealed === true,
      targetMs: finite(z.targetMs) && z.targetMs <= 3600000 ? z.targetMs : undefined,
      elapsedMs: finite(z.elapsedMs) && z.elapsedMs <= 86400000 ? z.elapsedMs : 0,
    } as unknown as Session;
  return {
    version: 1,
    revision: finite(raw.revision) && Number.isSafeInteger(raw.revision) ? raw.revision : 0,
    words,
    reviews,
    attempts,
    collections: [...new Set([...raw.collections, ...words.flatMap(memberships)])],
    settings,
    session,
  };
}
export function parseDelimited(input: string): [string, string][] {
  const text = input.replace(/^\uFEFF/, "").trim();
  if (!text) return [];
  if (!text.includes("\t") && text.split(/\r?\n/).every((line) => line.includes(" — ")))
    return text.split(/\r?\n/).map((line) => {
      const i = line.indexOf(" — ");
      if (i < 0) throw Error("Use word — meaning on each line.");
      return [line.slice(0, i).trim(), line.slice(i + 3).trim()];
    });
  const delimiter = text.includes("\t") ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && c === delimiter) {
      row.push(cell);
      cell = "";
    } else if (!quoted && (c === "\n" || c === "\r")) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (quoted) throw Error("Unclosed quote in import.");
  row.push(cell);
  rows.push(row);
  if (
    rows[0].length === 2 &&
    ["word", "term", "english"].includes(rows[0][0].trim().toLowerCase()) &&
    ["meaning", "translation", "definition"].includes(rows[0][1].trim().toLowerCase())
  )
    rows.shift();
  return rows
    .filter((r) => r.some((c) => c.trim()))
    .map((r) => {
      if (r.length !== 2 || !r[0].trim() || !r[1].trim())
        throw Error("Each row needs exactly two nonempty fields.");
      return [r[0].trim(), r[1].trim()];
    });
}
export function exportFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Protect exported cells from formula execution by spreadsheet software. JSON backups retain exact text. */
export function csvCell(value: string): string {
  const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}

/** Recover a damaged workspace without requiring a successful normal load. */
export async function recoverWorkspace(input?: State): Promise<State> {
  const snapshot = input ? validateBackup(input) : await localBackup();
  if (!snapshot)
    throw Error("No valid recovery snapshot. Import a previously exported Lexora backup.");
  const db = await open();
  try {
    return await new Promise<State>((resolve, reject) => {
      const tx = db.transaction([...STORES, LEGACY], "readwrite");
      let result: State | undefined, reason: unknown;
      const stores = [...STORES.filter((n) => n !== "backups"), LEGACY];
      const reads = stores.map((name) => {
        const store = tx.objectStore(name);
        return Promise.all([request(store.getAllKeys()), request(store.getAll())]);
      });
      Promise.all(reads)
        .then((raw) => {
          try {
            const meta = raw[0][1][0] as Meta | undefined;
            const legacy = raw[4][1][0] as State | undefined;
            const revision =
              Math.max(
                Number.isSafeInteger(meta?.revision) ? meta!.revision : 0,
                Number.isSafeInteger(legacy?.revision) ? legacy!.revision : 0,
                snapshot.revision,
              ) + 1;
            result = { ...snapshot, revision };
            tx.objectStore("backups").put(
              Object.fromEntries(stores.map((n, i) => [n, { keys: raw[i][0], values: raw[i][1] }])),
              "pre-recovery-raw",
            );
            for (const name of ["meta", "words", "reviews", "attempts"] as const)
              tx.objectStore(name).clear();
            tx.objectStore("meta").put(split(result), KEY);
            for (const word of result.words) tx.objectStore("words").put(word, word.id);
            for (const [id, review] of Object.entries(result.reviews))
              tx.objectStore("reviews").put(review, id);
            for (const attempt of result.attempts)
              tx.objectStore("attempts").put(attempt, attempt.id);
          } catch (e) {
            reason = e;
            tx.abort();
          }
        })
        .catch((e) => {
          reason = e;
          try {
            tx.abort();
          } catch {
            /* transaction already failed */
          }
        });
      tx.oncomplete = () =>
        result ? resolve(result) : reject(Error("Recovery did not complete."));
      tx.onerror = () => reject(reason ?? tx.error);
      tx.onabort = () => reject(reason ?? tx.error ?? Error("Recovery aborted."));
    });
  } finally {
    db.close();
  }
}
