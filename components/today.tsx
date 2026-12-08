"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  blankWord,
  dayKey,
  streak,
  normalize,
  nextDue,
  type State,
  type Word,
  type WordContent,
  type Mode,
} from "../lib/model";
import { ACADEMIC_PACK, packSuggestion } from "../lib/starter";
import DictionaryLookup from "./dictionary-lookup";
import TranslationLookup from "./translation-lookup";
import type { TranslationLanguage } from "../lib/translation";
import type { DictionarySense } from "../lib/dictionary";
type Props = {
  data: State;
  now: number;
  due: Word[];
  busy: boolean;
  resume: () => void;
  start: (m: Mode, n: number, due?: boolean) => void;
  capture: (w: WordContent) => Promise<boolean>;
  addPack: () => Promise<boolean>;
  edit: (w: Word) => void;
  library: () => void;
  practice: () => void;
  activity: ReactNode;
};
export default function Today({
  data,
  now,
  due,
  busy,
  resume,
  start,
  capture,
  addPack,
  edit,
  library,
  practice,
  activity,
}: Props) {
  const [draft] = useState(() => {
    try {
      const value = JSON.parse(sessionStorage.getItem("lexora.capture") ?? "{}");
      return {
        term: typeof value.term === "string" ? value.term.slice(0, 180) : "",
        meaning: typeof value.meaning === "string" ? value.meaning.slice(0, 2000) : "",
      };
    } catch {
      return { term: "", meaning: "" };
    }
  });
  const [term, setTerm] = useState(draft.term),
    [meaning, setMeaning] = useState(draft.meaning),
    [enriched, setEnriched] = useState(false),
    [showPack, setShowPack] = useState(false),
    [length, setLength] = useState(8);
  useEffect(() => {
    try {
      sessionStorage.setItem("lexora.capture", JSON.stringify({ term, meaning }));
    } catch {
      /* capture remains usable */
    }
  }, [term, meaning]);
  const hint = packSuggestion(term);
  const [external, setExternal] = useState<DictionarySense | null>(null);
  const [translations, setTranslations] = useState<Partial<Record<TranslationLanguage, string>>>(
    {},
  );
  const attempts = data.attempts.filter((a) => dayKey(a.at) === dayKey(now));
  const done = new Set(attempts.filter((a) => a.mode !== "writing").map((a) => a.wordId)).size,
    goal = data.settings.goal;
  const held = data.words.filter((w) => nextDue(data.reviews[w.id]) <= now).length - due.length;
  const active = !!data.session,
    newCount = due.filter((w) => data.reviews[w.id].stage === "new").length;
  const difficult = data.words
    .filter((w) => data.reviews[w.id].lapses > 0)
    .sort((a, b) => data.reviews[b.id].lapses - data.reviews[a.id].lapses)
    .slice(0, 4);
  const recent = [...data.words].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
  const packRemaining = ACADEMIC_PACK.filter(
    (w) => !data.words.some((x) => normalize(x.term) === normalize(w.term)),
  ).length;
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (
      await capture({
        ...blankWord,
        ...(enriched && hint ? hint : {}),
        ...(external ?? {}),
        ...translations,
        source: [
          (external ?? (enriched ? hint : undefined))?.source,
          Object.keys(translations).length ? "MyMemory translation suggestion (user-selected)" : "",
        ]
          .filter(Boolean)
          .join(" | "),
        term,
        meaning,
      })
    ) {
      setTerm("");
      setMeaning("");
      setEnriched(false);
      setExternal(null);
      setTranslations({});
    }
  }
  const launch = () =>
    active
      ? resume()
      : data.words.length
        ? start("mixed", length, !!due.length)
        : document.getElementById("quick-capture")?.focus();
  return (
    <div className="today-page">
      <div className="today-intro">
        <div>
          <div className="eyebrow">
            <i className="status-dot" />{" "}
            {new Intl.DateTimeFormat("en", {
              weekday: "long",
              month: "long",
              day: "numeric",
            }).format(now)}
          </div>
          <h1>
            Make words <em>yours.</em>
          </h1>
          <p>Capture. Recall. Retain. A little better every day.</p>
        </div>
        <div className="day-streak">
          <span aria-hidden="true">✳</span>
          <div>
            <strong>{streak(data.attempts, now)} day streak</strong>
            <small>Keep showing up.</small>
          </div>
        </div>
      </div>
      <div className="today-grid">
        <section className="ritual">
          <div className="ritual-content">
            <div className="ritual-label">
              <span className="status-dot" /> THE DAILY RITUAL <span>01 / LEARN</span>
            </div>
            <h2>
              {active
                ? "Pick up where you left off."
                : due.length
                  ? "Your next words await."
                  : held > 0
                    ? "Daily new-word limit reached."
                    : data.words.length
                      ? "You’re caught up for now."
                      : "Start with one word."}
            </h2>
            <p>
              {active
                ? "Your session is saved. Continue whenever you’re ready."
                : due.length
                  ? due.length + " words ready for review, including " + newCount + " new."
                  : held > 0
                    ? held +
                      " new words held for later. Optional extra practice is still available."
                    : data.words.length
                      ? "Keep recall sharp with a quick practice session."
                      : "Build your personal dictionary, then turn new words into lasting knowledge."}
            </p>
            {!active && data.words.length > 0 && (
              <div className="session-lengths" role="group" aria-label="Choose session length">
                {[
                  [4, "2 min"],
                  [8, "5 min"],
                  [20, "15 min"],
                ].map(([n, label]) => (
                  <button key={n} aria-pressed={length === n} onClick={() => setLength(Number(n))}>
                    {label}
                  </button>
                ))}
              </div>
            )}
            <div className="ritual-actions">
              <button className="ritual-cta" disabled={busy} onClick={launch}>
                {active
                  ? "Continue session"
                  : data.words.length
                    ? due.length
                      ? "Start learning"
                      : "Extra practice"
                    : "Capture first word"}{" "}
                <span>↗</span>
              </button>
              <button className="ritual-quiet" onClick={practice}>
                All practice modes →
              </button>
            </div>
          </div>
          <div className="ritual-art" aria-hidden="true">
            <div className="orbit o1" />
            <div className="orbit o2" />
            <div className="orbit o3" />
            <div className="paper p1" />
            <div className="paper p2" />
            <div className="paper p3">
              <span>LEXORA / RECALL</span>
              <strong>
                Aa<span>.</span>
              </strong>
              <i>Language is a habit.</i>
              <small>01 — ∞</small>
            </div>
          </div>
        </section>
        <section className="goal-panel">
          <div className="section-kicker">
            TODAY’S GOAL <span>✳</span>
          </div>
          <div
            className="goal-ring"
            style={
              { "--progress": Math.min(100, (done / goal) * 100) + "%" } as React.CSSProperties
            }
          >
            <div>
              <strong>
                {done}
                <small>/{goal}</small>
              </strong>
              <span>words reviewed</span>
            </div>
          </div>
          <p>
            {done >= goal
              ? "Daily goal reached. Nicely done."
              : Math.max(0, goal - done) + " more to reach your goal."}
          </p>
          <div className="goal-meta">
            <span>
              <b>{newCount}</b> New
            </span>
            <span>
              <b>{due.length - newCount}</b> Review
            </span>
          </div>
        </section>
      </div>
      <section className="capture-panel">
        <div className="capture-heading">
          <div>
            <div className="section-kicker">02 / CAPTURE</div>
            <h3>What word did you meet today?</h3>
            <p>Two fields. A few seconds. Save it to your library.</p>
          </div>
          <span className="capture-symbol" aria-hidden="true">
            ＋
          </span>
        </div>
        <form className="capture-form" onSubmit={(e) => void submit(e)}>
          <label>
            English word or phrase
            <input
              id="quick-capture"
              required
              value={term}
              maxLength={180}
              onChange={(e) => {
                setTerm(e.target.value);
                if (
                  (enriched || external || Object.keys(translations).length) &&
                  normalize(e.target.value) !== normalize(term)
                ) {
                  setMeaning("");
                  setTranslations({});
                }
                setEnriched(false);
                setExternal(null);
              }}
              placeholder="e.g. mitigate"
            />
          </label>
          <label>
            Translation or meaning
            <input
              required
              value={meaning}
              maxLength={2000}
              onChange={(e) => setMeaning(e.target.value)}
              placeholder="e.g. kamaytirmoq"
            />
          </label>
          <button
            type="submit"
            className="primary"
            disabled={busy || !term.trim() || !meaning.trim()}
          >
            Save word <span>↵</span>
          </button>
        </form>
        {hint && !enriched && (
          <div className="capture-suggestion">
            <span>Curated suggestion: {hint.meaning}</span>
            <button
              className="link"
              onClick={() => {
                setMeaning(hint.meaning);
                setEnriched(true);
                setExternal(null);
              }}
            >
              Use + add context
            </button>
          </div>
        )}
        <DictionaryLookup
          term={term}
          onSelect={(sense) => {
            setExternal(sense);
            setEnriched(false);
            setMeaning(sense.meaning);
          }}
        />
        {external && (
          <small>Selected {external.pos} definition · source retained with saved word.</small>
        )}
        <TranslationLookup
          term={term}
          onSelect={(language, value) => {
            setTranslations((old) => ({ ...old, [language]: value }));
            if (!meaning.trim()) setMeaning(value);
          }}
        />
        {Object.entries(translations).map(([language, value]) => (
          <div key={language} className="translation-chip">
            <b>{language === "uzbek" ? "UZ" : "RU"}</b> {value}
          </div>
        ))}
      </section>
      <div className="today-lower">
        <section className="journal-panel">
          <div className="section-head">
            <div>
              <div className="section-kicker">03 / YOUR LEXICON</div>
              <h3>Recently added</h3>
            </div>
            <button className="link" onClick={library}>
              Open library ↗
            </button>
          </div>
          {recent.length ? (
            recent.map((w) => (
              <button className="journal-row" key={w.id} onClick={() => edit(w)}>
                <span className="word-initial">{w.term.slice(0, 1).toUpperCase()}</span>
                <span>
                  <strong>{w.term}</strong>
                  <small>{w.meaning}</small>
                </span>
                <span className="journal-arrow">↗</span>
              </button>
            ))
          ) : (
            <div className="journal-empty">
              <span>Aa</span>
              <p>
                Your vocabulary will grow here.
                <br />
                Add your first word above.
              </p>
            </div>
          )}
        </section>
        <section className="journal-panel">
          <div className="section-kicker">04 / MOMENTUM</div>
          <h3>Weekly rhythm</h3>
          {activity}
          <div className="section-head">
            <h3>Needs attention</h3>
            <span className="muted">{difficult.length ? difficult.length + " shown" : ""}</span>
          </div>
          {difficult.length ? (
            difficult.map((w) => (
              <button className="word-row" key={w.id} onClick={() => edit(w)}>
                <b>{w.term}</b>
                <small>{data.reviews[w.id].lapses} lapses</small>
              </button>
            ))
          ) : (
            <p className="muted">Your difficult words will appear after practice.</p>
          )}
        </section>
      </div>
      {packRemaining > 0 && (
        <section className="starter-banner">
          <div>
            <div className="section-kicker">CURATED STARTER COLLECTION</div>
            <h3>Academic essentials.</h3>
            <p>
              20 useful words with definitions, Uzbek meanings, examples and collocations. Not an
              official exam list.
            </p>
          </div>
          <div className="starter-actions">
            <button
              className="secondary"
              onClick={() => setShowPack(!showPack)}
              aria-expanded={showPack}
            >
              {showPack ? "Hide" : "Preview"} words
            </button>
            <button className="primary" disabled={busy} onClick={() => void addPack()}>
              Add {packRemaining} words →
            </button>
          </div>
          {showPack && (
            <div className="starter-list">
              {ACADEMIC_PACK.map((w) => (
                <div key={w.term}>
                  <b>{w.term}</b>
                  <small>{w.meaning}</small>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
