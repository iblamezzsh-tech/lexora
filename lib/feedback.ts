import type { Word } from "./model";
export interface WritingCheck {
  label: string;
  passed: boolean;
  detail: string;
}
const escape = (s: string) => s.replace(/[.*+?^$(){ }|[\]\\]/g, "\\$&");
export function writingChecks(answer: string, word: Word): WritingCheck[] {
  const text = answer.trim(),
    forms = [
      word.term,
      ...(word.variants ?? "")
        .split(/[;\n]/)
        .map((x) => x.trim())
        .filter(Boolean),
    ];
  const target = forms.some((form) =>
    new RegExp("(?<![\\p{L}\\p{N}])" + escape(form) + "(?![\\p{L}\\p{N}])", "iu").test(text),
  );
  const tokens = text.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu) ?? [];
  const first = text.match(/\p{L}/u)?.[0];
  const collocations = word.collocations
    .split(/[;\n]/)
    .map((x) => x.trim())
    .filter(Boolean);
  const checks: WritingCheck[] = [
    {
      label: "Target word",
      passed: target,
      detail: target
        ? "A saved target form is present."
        : "No saved target form detected; an inflection may need manual review.",
    },
    {
      label: "Sentence length",
      passed: tokens.length >= 5,
      detail: tokens.length + " words; aim for a complete thought, not just a phrase.",
    },
    {
      label: "Ending punctuation",
      passed: /[.!?]["'”’)]?$/.test(text),
      detail: "Check whether the sentence has appropriate ending punctuation.",
    },
  ];
  if (first)
    checks.push({
      label: "Sentence opening",
      passed: first === first.toLocaleUpperCase("en-US"),
      detail: "Check capitalization at the start of the sentence.",
    });
  if (collocations.length)
    checks.push({
      label: "Saved collocation",
      passed: collocations.some((c) => text.toLowerCase().includes(c.toLowerCase())),
      detail:
        "Optional: compare the phrase with your saved collocations. Other correct phrases are possible.",
    });
  return checks;
}
export function paraphraseMatches(answer: string, synonyms: string): boolean {
  const norm = (v: string) => v.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
  return synonyms.split(/[,;\n]/).some((x) => norm(x) === norm(answer) && !!norm(x));
}
