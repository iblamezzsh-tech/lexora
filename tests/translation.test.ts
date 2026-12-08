import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTranslation } from "../lib/translation";
test("translation parses suggestions safely and rejects quota errors", () => {
  assert.equal(
    parseTranslation({
      responseStatus: 200,
      responseData: { translatedText: "kamaytirmoq &amp; yumshatmoq" },
    }),
    "kamaytirmoq & yumshatmoq",
  );
  assert.throws(() =>
    parseTranslation({ responseStatus: 429, responseData: { translatedText: "Quota exceeded" } }),
  );
  assert.throws(() =>
    parseTranslation({ responseStatus: 200, responseData: { translatedText: "" } }),
  );
});
