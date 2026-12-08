import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blankWord,
  emptyState,
  saveWord,
  withMemberships,
  memberships,
  startSession,
  record,
  question,
  gradeAnswer,
  isTyped,
} from "../lib/model";
import { validateBackup } from "../lib/storage";
const now = 1700000000000;
const sample = () =>
  saveWord(
    emptyState(),
    withMemberships(
      {
        ...blankWord,
        term: "organise",
        meaning: "arrange",
        variants: "organize",
        family: "organisation (noun); organised (adjective)",
        example: "They organize meetings.",
      },
      ["IELTS", "SAT"],
    ),
    "w",
    now,
  );
test("multiple collections and explicitly accepted variants survive backups", () => {
  const s = sample();
  assert.deepEqual(memberships(validateBackup(s).words[0]), ["IELTS", "SAT"]);
  assert.equal(
    startSession(s, "flashcard", 1, now, "s", false, "SAT").session?.questions.length,
    1,
  );
  assert.equal(gradeAnswer(question(s.words[0], "spelling")!, "organize", true), true);
  assert.equal(gradeAnswer(question(s.words[0], "spelling")!, "orgnize", true), false);
});
test("each recall skill has independent FSRS memory", () => {
  let s = sample();
  s = startSession(s, "flashcard", 1, now, "f");
  s = record(s, "f", 0, 3, "", now, "a");
  const flash = s.reviews.w.skills?.flashcard;
  assert.ok(flash?.memory);
  s = startSession(s, "spelling", 1, now + 60000, "s");
  s = record(s, "s", 0, 1, "orgnise", now + 60000, "b");
  assert.deepEqual(s.reviews.w.skills?.flashcard, flash);
  assert.ok(s.reviews.w.skills?.spelling?.memory);
  assert.ok(validateBackup(s).reviews.w.skills?.spelling);
});
test("structured family exercise grades requested grammatical form", () => {
  const q = question(sample().words[0], "family")!;
  assert.ok(isTyped(q));
  assert.equal(q.expected, "organisation");
  assert.equal(gradeAnswer(q, "organised", true), false);
  assert.equal(gradeAnswer(q, "organisation", true), true);
});

test("timed practice ends after the answer crossing the selected duration", () => {
  let s = sample();
  s = startSession(s, "flashcard", 4, now, "timer");
  assert.equal(s.session?.targetMs, 120000);
  s = record(s, "timer", 0, 1, "", now + 120000, "timed", 120000);
  assert.equal(s.session, null);
  assert.equal(s.attempts.length, 1);
});

test("scheduled mixed review includes overdue skill even when aggregate is not due", () => {
  let s = sample();
  s = startSession(s, "flashcard", 1, now, "f");
  s = record(s, "f", 0, 4, "", now, "a");
  s = startSession(s, "spelling", 1, now + 1000, "s");
  s = record(s, "s", 0, 3, "organise", now + 1000, "b");
  const r = s.reviews.w;
  const at = r.skills!.spelling!.due;
  s = {
    ...s,
    session: null,
    reviews: {
      w: {
        ...r,
        due: at + 86400000,
        skills: { ...r.skills, flashcard: { ...r.skills!.flashcard!, due: at + 86400000 } },
      },
    },
  };
  s = startSession(s, "mixed", 4, at, "review", true);
  assert.equal(s.session?.questions[0].mode, "spelling");
});
test("attempts retain session identity and active time", () => {
  let s = sample();
  s = startSession(s, "flashcard", 1, now, "session");
  s = record(s, "session", 0, 3, "", now + 2500, "attempt", 2500);
  assert.equal(s.attempts[0].sessionId, "session");
  assert.equal(s.attempts[0].activeMs, 2500);
});
