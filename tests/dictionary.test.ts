import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDictionary } from "../lib/dictionary";
test("dictionary parses real-shaped data, preserves attribution, ignores invalid responses", () => {
  const data = [
    {
      phonetic: "/test/",
      sourceUrls: ["https://en.wiktionary.org/wiki/test"],
      license: { name: "CC BY-SA", url: "https://creativecommons.org/licenses/by-sa/3.0/" },
      meanings: [
        {
          partOfSpeech: "noun",
          definitions: [{ definition: "An examination", example: "A test.", synonyms: ["exam"] }],
        },
      ],
    },
  ];
  const result = parseDictionary(data);
  assert.equal(result.length, 1);
  assert.equal(result[0].meaning, "An examination");
  assert.equal(result[0].synonyms, "exam");
  assert.match(result[0].source, /wiktionary/);
  assert.deepEqual(parseDictionary({ title: "No Definitions Found" }), []);
});
