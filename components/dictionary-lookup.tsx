"use client";
import { useEffect, useRef, useState } from "react";
import { lookupWord, type DictionarySense } from "../lib/dictionary";
export default function DictionaryLookup({
  term,
  onSelect,
}: {
  term: string;
  onSelect: (sense: DictionarySense) => void;
}) {
  const [result, setResult] = useState<{
      term: string;
      senses: DictionarySense[];
      status: string;
    } | null>(null),
    [pending, setPending] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
    },
    [term],
  );
  async function find() {
    active.current?.abort();
    const ctrl = new AbortController();
    active.current = ctrl;
    setPending(true);
    setResult(null);
    try {
      const senses = await lookupWord(term, ctrl.signal);
      if (!ctrl.signal.aborted)
        setResult({
          term,
          senses,
          status: senses.length
            ? "Choose the intended meaning"
            : "No match. Enter the meaning manually.",
        });
    } catch {
      if (!ctrl.signal.aborted)
        setResult({
          term,
          senses: [],
          status: "Dictionary unavailable. Manual entry still works.",
        });
    } finally {
      if (active.current === ctrl) setPending(false);
    }
  }
  return (
    <div className="dictionary-lookup">
      <button
        type="button"
        className="link"
        disabled={!term.trim() || pending}
        onClick={() => void find()}
      >
        {pending ? "Looking up…" : "Look up English definition ↗"}
      </button>
      <small>Optional · sends only the entered term to Free Dictionary API.</small>
      {result?.term === term && (
        <div className="dictionary-results">
          <p role="status">{result.status}</p>
          {result.senses.map((sense, i) => (
            <button
              key={i}
              type="button"
              className="dictionary-option"
              onClick={() => {
                onSelect(sense);
                setResult(null);
              }}
            >
              <small>
                {sense.pos} {sense.ipa}
              </small>
              <b>{sense.definition}</b>
              {sense.example && <span>{sense.example}</span>}
            </button>
          ))}
          {result.senses.length > 0 && (
            <button type="button" className="link" onClick={() => setResult(null)}>
              Close results
            </button>
          )}
        </div>
      )}
    </div>
  );
}
