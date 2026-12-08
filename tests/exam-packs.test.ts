import { test } from "node:test";
import assert from "node:assert/strict";
import { STUDY_PACKS, importStudyPack } from "../lib/study-packs";
import {
  emptyState,
  question,
  gradeAnswer,
  isTyped,
  inCollection,
  startSession,
  record,
} from "../lib/model";
import { validateBackup } from "../lib/storage";
test("five original study packs are idempotent and exercise choices are gradeable", () => {
  let s = emptyState(),
    i = 0;
  const id = () => String(++i);
  for (const p of STUDY_PACKS) {
    s = importStudyPack(s, p.id, 1, id);
    s = importStudyPack(s, p.id, 1, id);
    assert.equal(s.words.filter((w) => inCollection(w, p.name)).length, p.words.length);
    for (const w of s.words.filter((w) => inCollection(w, p.name))) {
      const q = question(w, p.mode === "mixed" ? "flashcard" : p.mode);
      assert.ok(q);
      if (w.exam) {
        assert.ok(isTyped(q));
        assert.equal(q.choices?.length, 4);
        assert.equal(gradeAnswer(q, w.exam.answer, true), true);
        assert.equal(gradeAnswer(q, w.exam.distractors[0], true), false);
      }
    }
  }
  assert.equal(s.words.length, 40);
  assert.equal(validateBackup(s).words.length, 40);
  s = startSession(s, "context", 4, 1, "exam", false, "Words in context");
  const q = s.session!.questions[0];
  s = record(s, "exam", 0, 3, q.expected, 1, "attempt");
  assert.equal(s.attempts[0].correct, true);
});
