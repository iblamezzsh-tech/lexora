import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse, spellingPattern } from "../lib/analytics";
import { blankWord, emptyState, saveWord, startSession, record } from "../lib/model";
test("spelling patterns identify repeated letters, swaps and ordinary omissions", () => {
  assert.equal(spellingPattern("acommodation", "accommodation"), "double letters");
  assert.equal(spellingPattern("reciept", "receipt"), "letter order");
  assert.equal(spellingPattern("goverment", "government"), "missing letter");
  assert.equal(spellingPattern("Hello", "hello"), "capitalisation or spacing");
});
test("analytics separates retry from first attempt and writing from reviewed words", () => {
  const now = 1700000000000;
  let s = saveWord(
    emptyState(),
    { ...blankWord, term: "receipt", meaning: "proof of payment" },
    "w",
    now,
  );
  s = startSession(s, "spelling", 1, now, "s");
  s = record(s, "s", 0, 1, "reciept", now, "a");
  s = record(s, "s", 1, 3, "receipt", now + 1000, "b");
  const a = analyse(s, now + 1000);
  assert.equal(a.modes.find((m) => m.mode === "spelling")?.total, 1);
  assert.equal(a.modes.find((m) => m.mode === "spelling")?.correct, 0);
  assert.equal(a.patterns[0][0], "letter order");
});
