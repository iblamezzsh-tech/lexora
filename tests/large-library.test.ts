import { test } from "node:test";
import assert from "node:assert/strict";
import { bulkAdd, blankWord, emptyState, dueWords, startSession } from "../lib/model";
import { validateBackup } from "../lib/storage";
test("5,000-word import, validation and scheduled queue remain bounded", () => {
  const now = 1700000000000;
  let id = 0;
  const entries = Array.from({ length: 5000 }, (_, i) => ({
    ...blankWord,
    term: "term " + i,
    meaning: "definition " + i,
  }));
  const start = performance.now();
  const result = bulkAdd(emptyState(), entries, () => String(++id), now);
  assert.equal(result.added, 5000);
  assert.equal(bulkAdd(result.state, entries, () => String(++id), now).skipped, 5000);
  const state = validateBackup(result.state);
  assert.equal(state.words.length, 5000);
  assert.equal(dueWords(state, now).length, 10);
  assert.equal(startSession(state, "mixed", 8, now, "daily", true).session?.questions.length, 8);
  const elapsed = performance.now() - start;
  console.log("5,000 word regression:", Math.round(elapsed), "ms");
  assert.ok(elapsed < 10000, "large library operation exceeded 10s");
});
