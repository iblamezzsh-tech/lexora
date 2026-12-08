import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  load,
  persist,
  localBackup,
  csvCell,
  validateBackup,
  recoverWorkspace,
} from "../lib/storage";
import { blankWord, emptyState, saveWord } from "../lib/model";
test("normalised storage writes changed records, rejects stale revisions, and retains recovery snapshot", async () => {
  const initial = await load();
  assert.equal(initial.words.length, 0);
  const a = saveWord(
    initial,
    { ...blankWord, term: "allocate", meaning: "assign" },
    "a",
    1700000000000,
  );
  const saved = await persist(a, initial.revision, initial);
  const b = saveWord(
    saved,
    { ...blankWord, term: "mitigate", meaning: "lessen" },
    "b",
    1700000000001,
  );
  const next = await persist(b, saved.revision, saved);
  assert.equal((await load()).words.length, 2);
  await assert.rejects(() => persist(a, initial.revision, initial));
  assert.equal((await load()).revision, next.revision);
  assert.ok(await localBackup());
});
test("backup rejects out-of-range review and spreadsheet exports neutralise formula cells", () => {
  const s = saveWord(emptyState(), { ...blankWord, term: "x", meaning: "y" }, "x", 1700000000000);
  assert.throws(() => validateBackup({ ...s, reviews: { x: { ...s.reviews.x, interval: 9999 } } }));
  assert.equal(csvCell("=1+1"), '"\'=1+1"');
});

test("legacy database migration preserves vocabulary, revision and history", async () => {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase("lexora");
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  const old = saveWord(
    emptyState(),
    { ...blankWord, term: "coherent", meaning: "logical" },
    "old",
    1700000000000,
  );
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.open("lexora", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("workspace");
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction("workspace", "readwrite");
      tx.objectStore("workspace").put({ ...old, revision: 7 }, "state");
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
    req.onerror = () => reject(req.error);
  });
  const migrated = await load();
  assert.equal(migrated.revision, 7);
  assert.equal(migrated.words[0].term, "coherent");
  assert.equal((await localBackup())?.words[0].id, "old");
});

test("explicit restore snapshots preserve the replaced workspace even when IDs are identical", async () => {
  const state = await load();
  const word = state.words[0];
  const edited = saveWord(
    state,
    { ...word, meaning: "updated meaning" },
    word.id,
    Date.now(),
    true,
  );
  const saved = await persist(edited, state.revision, state, true);
  assert.equal((await localBackup())?.words[0].meaning, word.meaning);
  assert.equal((await load()).words[0].meaning, "updated meaning");
  assert.equal(saved.revision, state.revision + 1);
});

test("corrupted current records can be restored from a valid local snapshot", async () => {
  const state = await load();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.open("lexora", 2);
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction("reviews", "readwrite");
      tx.objectStore("reviews").delete(state.words[0].id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
    req.onerror = () => reject(req.error);
  });
  await assert.rejects(() => load());
  const restored = await recoverWorkspace();
  assert.ok(restored.words.length);
  assert.equal((await load()).revision, restored.revision);
});
test("invalid data is rejected before committing", async () => {
  const state = await load();
  const bad = {
    ...state,
    words: state.words.map((w) => ({
      ...w,
      memberships: Array.from({ length: 101 }, (_, i) => String(i)),
    })),
  };
  await assert.rejects(() => persist(bad, state.revision, state));
  assert.equal((await load()).revision, state.revision);
});
