import type { WordContent } from "./model";
export type DictionarySense = Pick<
  WordContent,
  "definition" | "meaning" | "ipa" | "pos" | "example" | "synonyms" | "antonyms" | "source"
>;
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 2000) : "");
function join(v: unknown) {
  return arr(v).map(str).filter(Boolean).slice(0, 8).join(", ").slice(0, 2000);
}
export function parseDictionary(raw: unknown): DictionarySense[] {
  const result: DictionarySense[] = [];
  for (const value of arr(raw).slice(0, 8)) {
    const entry = obj(value),
      license = obj(entry.license),
      source = arr(entry.sourceUrls)
        .map(str)
        .filter((v) => v.startsWith("https://"))
        .slice(0, 2)
        .join(" ");
    const attribution = ["Free Dictionary API", source, str(license.name), str(license.url)]
      .filter(Boolean)
      .join(" | ")
      .slice(0, 2000);
    const ipa =
      str(entry.phonetic) ||
      arr(entry.phonetics)
        .map((x) => str(obj(x).text))
        .find(Boolean) ||
      "";
    for (const value of arr(entry.meanings).slice(0, 12)) {
      const m = obj(value);
      for (const value of arr(m.definitions).slice(0, 8)) {
        const d = obj(value),
          definition = str(d.definition);
        if (
          !definition ||
          result.some((x) => x.definition === definition && x.pos === str(m.partOfSpeech))
        )
          continue;
        result.push({
          definition,
          meaning: definition,
          ipa,
          pos: str(m.partOfSpeech),
          example: str(d.example),
          synonyms: join(d.synonyms) || join(m.synonyms),
          antonyms: join(d.antonyms) || join(m.antonyms),
          source: attribution,
        });
        if (result.length >= 16) return result;
      }
    }
  }
  return result;
}
const cache = new Map<string, DictionarySense[]>();
export async function lookupWord(term: string, signal?: AbortSignal): Promise<DictionarySense[]> {
  const key = term.trim().toLowerCase();
  if (!/^[a-z][a-z' -]{0,79}$/i.test(key)) throw Error("Enter an English word or short phrase.");
  if (cache.has(key)) return cache.get(key)!;
  const ctrl = new AbortController();
  const abort = () => ctrl.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) ctrl.abort();
  const timer = setTimeout(abort, 8000);
  try {
    const response = await fetch(
      "https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(key),
      { signal: ctrl.signal, credentials: "omit", referrerPolicy: "no-referrer" },
    );
    if (response.status === 404) return [];
    if (!response.ok) throw Error("Dictionary unavailable. You can still save the word manually.");
    const senses = parseDictionary(await response.json());
    if (cache.size >= 150) cache.delete(cache.keys().next().value!);
    if (senses.length) cache.set(key, senses);
    return senses;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
