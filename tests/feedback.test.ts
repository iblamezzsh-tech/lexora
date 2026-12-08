import { test } from "node:test";
import assert from "node:assert/strict";
import { writingChecks, paraphraseMatches } from "../lib/feedback";
import { blankWord, emptyState, saveWord } from "../lib/model";
const w = saveWord(emptyState(), { ...blankWord, term: "mitigate", meaning: "reduce" }, "w", 1)
  .words[0];
test("writing checks are transparent and detect word boundaries", () => {
  assert.equal(
    writingChecks("We should mitigate those risks.", w).every((x) => x.passed),
    true,
  );
  assert.equal(writingChecks("unmitigated", w)[0].passed, false);
  assert.equal(paraphraseMatches(" LessEN ", "reduce, lessen"), true);
  assert.equal(paraphraseMatches("not reduce", "reduce"), false);
});
