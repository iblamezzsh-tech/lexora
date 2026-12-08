import { normalize } from "./model";
export type TranslationLanguage = "uzbek" | "russian";
const languageCodes: Record<TranslationLanguage, string> = { uzbek: "uz", russian: "ru" };
export function parseTranslation(raw: unknown): string {
  if (!raw || typeof raw !== "object") throw Error("Invalid translation response.");
  const r = raw as { responseStatus?: unknown; responseData?: { translatedText?: unknown } };
  if (Number(r.responseStatus) !== 200)
    throw Error("Translation is unavailable or the service limit has been reached.");
  const value = r.responseData?.translatedText;
  if (typeof value !== "string" || !value.trim() || value.length > 2000)
    throw Error("No translation suggestion was returned.");
  // React renders this as text; do not use HTML parsing or innerHTML.
  return value
    .replace(
      /&(?:amp|quot|apos|lt|gt|#39|#34);/g,
      (x) =>
        ({
          "&amp;": "&",
          "&quot;": '"',
          "&apos;": "'",
          "&lt;": "<",
          "&gt;": ">",
          "&#39;": "'",
          "&#34;": '"',
        })[x] ?? x,
    )
    .trim();
}
const cache = new Map<string, string>();
export async function translateTerm(
  term: string,
  language: TranslationLanguage,
  signal?: AbortSignal,
): Promise<string> {
  const value = term.trim();
  if (!value || new TextEncoder().encode(value).length > 500)
    throw Error("Enter a short English word or phrase.");
  const key = language + ":" + normalize(value);
  if (signal?.aborted) throw Error("Cancelled.");
  const cached = cache.get(key);
  if (cached) return cached;
  const url = new URL("https://api.mymemory.translated.net/get");
  url.searchParams.set("q", value);
  url.searchParams.set("langpair", "en|" + languageCodes[language]);
  const controller = new AbortController(),
    abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();
  const timer = setTimeout(abort, 8000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) throw Error("Translation service unavailable. Manual entry still works.");
    const body = await response.text();
    if (body.length > 1000000) throw Error("Translation response is too large.");
    const result = parseTranslation(JSON.parse(body));
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(key, result);
    return result;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
