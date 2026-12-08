import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blankWord,
  emptyState,
  saveWord,
  startSession,
  record,
  dueWords,
  DAY,
  withMemberships,
} from "../lib/model";
import { validateBackup } from "../lib/storage";
const now = 1700000000000;
const sample = () =>
  saveWord(
    emptyState(),
    {
      ...blankWord,
      term: "mitigate",
      meaning: "reduce",
      example: "We mitigate risks.",
      synonyms: "lessen",
      family: "mitigation (noun)",
    },
    "w",
    now,
  );
test("curriculum unlocks production after recognition and contextual skills after production", () => {
  let s = sample();
  s = startSession(s, "mixed", 4, now, "first", true);
  assert.equal(s.session?.questions[0].mode, "flashcard");
  s = record(s, "first", 0, 4, "", now, "a");
  assert.equal(s.reviews.w.skills?.reverse?.due, now + DAY);
  assert.equal(s.reviews.w.skills?.spelling?.due, now + 2 * DAY);
  const date = now + DAY;
  assert.equal(dueWords(s, date).length, 1);
  s = startSession(s, "mixed", 4, date, "second", true);
  assert.equal(s.session?.questions[0].mode, "reverse");
  s = record(s, "second", 0, 3, "mitigate", date, "b");
  assert.ok(s.reviews.w.skills?.context);
  assert.ok(s.reviews.w.skills?.paraphrase);
  assert.ok(s.reviews.w.skills?.family);
  assert.ok(validateBackup(s).reviews.w.skills?.family);
});
test("metadata edits keep session and changed context invalidates only the affected skill", () => {
  let s = sample();
  s = startSession(s, "context", 1, now, "ctx");
  s = record(s, "ctx", 0, 3, "mitigate", now, "a");
  s = startSession(s, "flashcard", 1, now + 1000, "flash");
  s = saveWord(s, { ...s.words[0], notes: "personal note" }, "w", now + 2000, true);
  assert.equal(s.session?.id, "flash");
  s = saveWord(s, { ...s.words[0], example: "They mitigate losses." }, "w", now + 3000, true);
  assert.equal(s.session?.id, "flash");
  assert.equal(s.reviews.w.skills?.context?.stage, "new");
  assert.equal(s.reviews.w.skills?.context?.resetAt, now + 3000);
});
test("membership and session limits reject invalid writes", () => {
  assert.throws(() =>
    withMemberships(
      blankWord,
      Array.from({ length: 101 }, (_, i) => String(i)),
    ),
  );
  assert.throws(() => startSession(sample(), "mixed", 101, now, "x"));
});
