"use client";
import { useEffect, useRef, useState } from "react";
import { translateTerm, type TranslationLanguage } from "../lib/translation";
const languages: TranslationLanguage[] = ["uzbek", "russian"];
const labels = { uzbek: "Uzbek", russian: "Russian" };
export default function TranslationLookup({
  term,
  onSelect,
}: {
  term: string;
  onSelect: (language: TranslationLanguage, value: string) => void;
}) {
  const [open, setOpen] = useState(false),
    [pending, setPending] = useState<TranslationLanguage | null>(null),
    [result, setResult] = useState<{
      term: string;
      language: TranslationLanguage;
      value: string;
    } | null>(null),
    [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), [term]);
  async function lookup(language: TranslationLanguage) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setPending(language);
    setResult(null);
    setError("");
    try {
      const value = await translateTerm(term, language, controller.signal);
      if (!controller.signal.aborted) setResult({ term, language, value });
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : "Translation unavailable.");
    } finally {
      if (active.current === controller) setPending(null);
    }
  }
  return (
    <div className="translation-lookup">
      <button
        type="button"
        className="link"
        aria-expanded={open}
        disabled={!term.trim()}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Hide translations" : "Find Uzbek / Russian translation"}
      </button>
      {open && (
        <div className="translation-box">
          <small>
            Optional lookup sends only the entered English term to MyMemory. Do not send personal
            information. Suggestions may be ambiguous; review them before saving.{" "}
            <a
              href="https://mymemory.translated.net/terms-and-conditions"
              target="_blank"
              rel="noreferrer"
            >
              Terms
            </a>
          </small>
          <div className="actions">
            {languages.map((language) => (
              <button
                type="button"
                key={language}
                className="secondary"
                disabled={!!pending || !term.trim()}
                onClick={() => void lookup(language)}
              >
                {pending === language ? "Looking up…" : labels[language]}
              </button>
            ))}
          </div>
          {error && <p role="alert">{error}</p>}
          {result?.term === term && (
            <div className="translation-result">
              <b>{labels[result.language]} suggestion</b>
              <span>{result.value}</span>
              <button
                type="button"
                className="primary"
                onClick={() => {
                  onSelect(result.language, result.value);
                  setResult(null);
                }}
              >
                Use translation
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
