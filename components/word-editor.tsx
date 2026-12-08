"use client";
import { useState } from "react";
import {
  blankWord,
  CATEGORIES,
  nextDue,
  normalize,
  memberships,
  withMemberships,
  type WordContent,
  type Word,
  type State,
} from "../lib/model";
import { packSuggestion } from "../lib/starter";
import { INFO } from "./study-shared";
import DictionaryLookup from "./dictionary-lookup";
import TranslationLookup from "./translation-lookup";
import { Dialog, dateText } from "./ui-common";
const extraFields: [keyof WordContent, string][] = [
  ["definition", "English definition"],
  ["uzbek", "Uzbek translation"],
  ["russian", "Russian translation"],
  ["pos", "Part of speech"],
  ["ipa", "Pronunciation / IPA"],
  ["example", "Example sentence (include the exact word)"],
  ["synonyms", "Contextual synonyms"],
  ["antonyms", "Antonyms"],
  ["collocations", "Collocations"],
  ["family", "Word family"],
  ["source", "Source"],
  ["notes", "Personal notes"],
];
export default function WordEditor({
  initial,
  data,
  busy,
  close,
  save,
}: {
  initial: Word | null;
  data: State;
  busy: boolean;
  close: () => void;
  save: (w: WordContent, again: boolean) => Promise<boolean>;
}) {
  const [form, setForm] = useState<WordContent>(initial ? { ...initial } : { ...blankWord });
  const [more, setMore] = useState(!!initial),
    [message, setMessage] = useState("");
  const update = (key: keyof WordContent, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));
  const suggestion = packSuggestion(form.term);
  const [enrichedTerm, setEnrichedTerm] = useState("");
  function changeTerm(value: string) {
    if (enrichedTerm && normalize(value) !== enrichedTerm && initial) {
      setEnrichedTerm("");
      setMessage("Word changed. Review the existing translations and details before saving.");
      update("term", value);
    } else if (enrichedTerm && normalize(value) !== enrichedTerm) {
      setForm((f) => ({
        ...f,
        ...Object.fromEntries(
          [
            "definition",
            "ipa",
            "pos",
            "example",
            "synonyms",
            "antonyms",
            "collocations",
            "family",
            "uzbek",
            "russian",
            "source",
          ].map((k) => [k, ""]),
        ),
        meaning: "",
        exam: undefined,
        term: value,
      }));
      setEnrichedTerm("");
      setMessage("Previous dictionary details cleared for the new word.");
    } else update("term", value);
  }
  async function submit(e: { preventDefault: () => void }, again = false) {
    e.preventDefault();
    if (!form.term.trim() || !form.meaning.trim()) {
      setMessage("Both fields are required.");
      return;
    }
    const ok = await save(form, again);
    if (ok && again) {
      setEnrichedTerm("");
      setForm({
        ...blankWord,
        collection: form.collection,
        memberships: form.memberships,
        category: form.category,
      });
      setMessage("Saved. Add another word.");
    } else if (!ok) setMessage("Could not save. Check the fields or duplicate entry.");
  }
  return (
    <Dialog title={initial ? "Edit vocabulary" : "Capture a word"} close={close}>
      <form className="form" onSubmit={(e) => void submit(e)}>
        <p className="muted">Two fields are enough. Add context whenever you need it.</p>
        <label>
          English word or phrase
          <input
            autoFocus
            required
            maxLength={180}
            value={form.term}
            onChange={(e) => changeTerm(e.target.value)}
            placeholder="e.g. mitigate"
          />
        </label>
        <label>
          Translation or definition
          <textarea
            required
            maxLength={2000}
            rows={2}
            value={form.meaning}
            onChange={(e) => update("meaning", e.target.value)}
            placeholder="e.g. to make something less severe"
          />
        </label>
        {!initial && (
          <DictionaryLookup
            term={form.term}
            onSelect={(sense) => {
              setEnrichedTerm(normalize(form.term));
              setForm((f) => ({ ...f, ...sense, meaning: f.meaning || sense.meaning }));
              setMore(true);
            }}
          />
        )}
        <TranslationLookup
          term={form.term}
          onSelect={(language, value) => {
            setEnrichedTerm(normalize(form.term));
            setForm((f) => ({
              ...f,
              [language]: value,
              meaning: f.meaning || value,
              source: [f.source, "MyMemory translation suggestion (user-selected)"]
                .filter(Boolean)
                .filter((v, i, a) => a.indexOf(v) === i)
                .join(" | ")
                .slice(0, 2000),
            }));
            setMore(true);
          }}
        />
        {!initial && suggestion && (
          <div className="capture-suggestion">
            <span>Curated entry available</span>
            <button
              type="button"
              className="link"
              onClick={() => {
                setEnrichedTerm(normalize(form.term));
                setForm((f) =>
                  withMemberships(
                    { ...f, ...suggestion, term: f.term, meaning: f.meaning || suggestion.meaning },
                    [...memberships(f), ...memberships(suggestion)],
                  ),
                );
                setMore(true);
              }}
            >
              Fill details
            </button>
          </div>
        )}
        <button
          type="button"
          className="link more"
          onClick={() => setMore(!more)}
          aria-expanded={more}
        >
          {more ? "− Hide" : "＋ Add"} more context
        </button>
        {more && (
          <div className="details-fields">
            <label>
              Learning category
              <select value={form.category} onChange={(e) => update("category", e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <fieldset className="membership-picker">
              <legend>Collections</legend>
              {data.collections.length ? (
                data.collections.map((c) => (
                  <label className="checkbox-label" key={c}>
                    <input
                      type="checkbox"
                      checked={memberships(form).includes(c)}
                      disabled={!memberships(form).includes(c) && memberships(form).length >= 100}
                      onChange={(e) =>
                        setForm((f) =>
                          withMemberships(
                            f,
                            e.target.checked
                              ? [...memberships(f), c]
                              : memberships(f).filter((x) => x !== c),
                          ),
                        )
                      }
                    />
                    {c}
                  </label>
                ))
              ) : (
                <small>Create collections from the Collections page.</small>
              )}
            </fieldset>
            <label>
              Accepted word forms / spelling variants
              <textarea
                aria-label="Accepted word forms"
                maxLength={1000}
                rows={2}
                value={form.variants ?? ""}
                onChange={(e) => update("variants", e.target.value)}
                placeholder="organize; organise"
              />
              <small>
                Separate alternatives with semicolons. Only add forms you want to accept.
              </small>
            </label>
            {extraFields.map(([key, label]) => (
              <label key={key}>
                {label}
                <textarea
                  aria-label={label}
                  data-field={key}
                  rows={key === "example" || key === "notes" ? 2 : 1}
                  maxLength={2000}
                  value={String(form[key])}
                  onChange={(e) => update(key, e.target.value)}
                />
              </label>
            ))}
          </div>
        )}
        {initial && (
          <div className="history">
            <h3>Review history</h3>
            <p>Next review: {dateText(nextDue(data.reviews[initial.id]))}</p>
            {data.attempts
              .filter((a) => a.wordId === initial.id)
              .slice(-5)
              .reverse()
              .map((a) => (
                <div key={a.id}>
                  {dateText(a.at)} · {INFO[a.mode][0]} · {a.correct ? "Recalled" : "Needs practice"}
                </div>
              ))}
          </div>
        )}
        {message && <p role="status">{message}</p>}
        <div className="actions">
          <button disabled={busy} className="primary" type="submit">
            {initial ? "Save changes" : "Save word"}
          </button>
          {!initial && (
            <button
              type="button"
              disabled={busy}
              className="secondary"
              onClick={(e) => void submit(e, true)}
            >
              Save & add another
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
