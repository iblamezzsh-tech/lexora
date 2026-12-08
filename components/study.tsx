"use client";
import { useState, useEffect, useRef } from "react";
import {
  isTyped,
  gradeAnswer,
  spellingDiff,
  type Session,
  type Rating,
  type Word,
} from "../lib/model";
import { INFO, ratingLabels, speak } from "./study-shared";
import { getDraft, setDraft } from "../lib/draft";
import { spellingPattern } from "../lib/analytics";
import { writingChecks, paraphraseMatches } from "../lib/feedback";
export default function Study({
  session,
  word,
  strict,
  pronunciation,
  busy,
  onRate,
  onPause,
  onDraft,
}: {
  session: Session;
  word: Word;
  strict: boolean;
  pronunciation?: "en-US" | "en-GB";
  busy: boolean;
  onRate: (rating: Rating, answer: string, activeMs: number) => void;
  onPause: () => void;
  onDraft: (draft: string, revealed: boolean) => void;
}) {
  const q = session.questions[session.index],
    typed = isTyped(q),
    flash = q.mode === "flashcard";
  const [initial] = useState(() => getDraft(session));
  const [shown, setShown] = useState(initial.shown),
    [answer, setAnswer] = useState(initial.answer);
  const [elapsed, setElapsed] = useState(initial.elapsed ?? 0);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setElapsed((v) => v + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const correct = typed && gradeAnswer(q, answer, strict);
  const submitRef = useRef(onRate),
    pauseRef = useRef(onPause),
    draftRef = useRef(onDraft);
  useEffect(() => {
    draftRef.current = onDraft;
  }, [onDraft]);
  useEffect(() => {
    if (setDraft(session, answer, shown, elapsed)) return;
    const timer = window.setTimeout(() => {
      if (answer !== (session.draft ?? "") || shown !== (session.revealed ?? false))
        draftRef.current(answer, shown);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [answer, shown, session, elapsed]);
  useEffect(() => {
    submitRef.current = onRate;
    pauseRef.current = onPause;
  }, [onRate, onPause]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        pauseRef.current();
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || busy)
        return;
      if (flash && e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        setShown((v) => !v);
      }
      if (shown && !typed && ["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        submitRef.current(Number(e.key) as Rating, answer, elapsed * 1000);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [shown, typed, flash, answer, busy, elapsed]);
  return (
    <div className="study">
      <div className="section-head">
        <button className="link" onClick={onPause}>
          ← Pause session
        </button>
        <span className="study-counter">
          <span data-testid="session-position">
            {session.index + 1} of {session.questions.length}
          </span>{" "}
          · {Math.floor(((session.elapsedMs ?? 0) / 1000 + elapsed) / 60)}:
          {String(Math.floor(((session.elapsedMs ?? 0) / 1000 + elapsed) % 60)).padStart(2, "0")}
          {session.targetMs ? " / " + session.targetMs / 60000 + " min" : ""}
        </span>
      </div>
      <progress
        aria-label="Session progress"
        value={session.index}
        max={session.questions.length}
      />
      <div className="eyebrow study-label">{INFO[q.mode][0].toUpperCase()}</div>
      {flash ? (
        <section
          className={"study-flipper " + (shown ? "is-flipped" : "")}
          aria-label="Flashcard"
          onTouchStart={(e) => {
            const p = e.touches[0];
            touchStart.current = { x: p.clientX, y: p.clientY };
          }}
          onTouchEnd={(e) => {
            const start = touchStart.current,
              p = e.changedTouches[0];
            touchStart.current = null;
            if (!start || !p) return;
            const dx = p.clientX - start.x,
              dy = p.clientY - start.y;
            if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) setShown(dx < 0);
          }}
        >
          <div className="flash-face front" aria-hidden={shown} inert={shown}>
            <div className="face-top">
              <span>LEXORA / ACTIVE RECALL</span>
              <span>01</span>
            </div>
            <div className="face-center">
              <div className="eyebrow">ENGLISH WORD</div>
              <h1>{word.term}</h1>
              <p className="muted">{[word.pos, word.ipa].filter(Boolean).join(" · ")}</p>
              <button className="secondary" onClick={() => speak(word.term, pronunciation)}>
                ▷ Pronunciation
              </button>
            </div>
            <button className="primary reveal" onClick={() => setShown(true)}>
              Reveal answer <kbd>Space</kbd>
            </button>
            <small>Think of the meaning before turning the card.</small>
          </div>
          <div className="flash-face back" aria-hidden={!shown} inert={!shown}>
            <div className="face-top">
              <span>LEXORA / MEANING</span>
              <button className="link" onClick={() => setShown(false)}>
                ↶ Front
              </button>
            </div>
            <div className="face-center">
              <div className="eyebrow">{word.term}</div>
              <h2>{q.expected}</h2>
              {word.definition && word.definition !== word.meaning && <p>{word.definition}</p>}
              {word.example && <blockquote>{word.example}</blockquote>}
              <div className="face-notes">
                {word.uzbek && (
                  <p>
                    <b>UZ</b> {word.uzbek}
                  </p>
                )}
                {word.russian && (
                  <p>
                    <b>RU</b> {word.russian}
                  </p>
                )}
                {word.synonyms && (
                  <p>
                    <b>Synonyms</b> {word.synonyms}
                  </p>
                )}
                {word.collocations && (
                  <p>
                    <b>Collocations</b> {word.collocations}
                  </p>
                )}
              </div>
            </div>
            <small>Rate how well you remembered the meaning.</small>
          </div>
        </section>
      ) : (
        <section className={"flash-card " + (shown ? "revealed" : "")}>
          <div className="eyebrow">
            {flash
              ? "ENGLISH"
              : q.mode === "context"
                ? "COMPLETE THE SENTENCE"
                : q.mode === "spelling"
                  ? "LISTEN & SPELL"
                  : "YOUR CHALLENGE"}
          </div>
          <h1>{q.prompt}</h1>
          {q.mode === "spelling" && (
            <button className="secondary" onClick={() => speak(word.term, pronunciation)}>
              ▷ Listen to the word
            </button>
          )}
          {flash && (
            <>
              <p className="muted">{[word.pos, word.ipa].filter(Boolean).join(" · ")}</p>
              <button className="secondary" onClick={() => speak(word.term, pronunciation)}>
                ▷ Pronunciation
              </button>
            </>
          )}
          {!flash && !shown && q.choices?.length ? (
            <div className="exam-choices" role="group" aria-label="Choose an answer">
              {q.choices.map((choice, i) => (
                <button
                  type="button"
                  key={choice}
                  className="exam-choice"
                  onClick={() => {
                    setAnswer(choice);
                    setShown(true);
                  }}
                >
                  <span>{String.fromCharCode(65 + i)}</span>
                  {choice}
                </button>
              ))}
            </div>
          ) : (
            !flash &&
            !shown && (
              <form
                className="form answer-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (answer.trim()) setShown(true);
                }}
              >
                <label>
                  Your answer
                  <textarea
                    autoFocus
                    autoCorrect={q.mode === "spelling" ? "off" : undefined}
                    autoCapitalize={q.mode === "spelling" ? "off" : undefined}
                    spellCheck={q.mode === "spelling" ? false : undefined}
                    rows={q.mode === "writing" ? 4 : 2}
                    maxLength={q.mode === "writing" ? 2000 : 180}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                  />
                </label>
                <button className="primary" disabled={!answer.trim()}>
                  Check / compare
                </button>
              </form>
            )
          )}
          {flash && !shown && (
            <button className="primary reveal" onClick={() => setShown(true)}>
              Reveal answer <kbd>Space</kbd>
            </button>
          )}
          {shown && (
            <div className="answer">
              <div className="eyebrow">
                {typed
                  ? correct
                    ? "CORRECT"
                    : "NOT QUITE"
                  : q.mode === "writing"
                    ? "REFERENCE — SELF-ASSESS YOUR SENTENCE"
                    : "ANSWER / REFERENCE"}
              </div>
              <h2>{q.expected}</h2>
              {!flash && <p>Your answer: {answer}</p>}
              {q.explanation && (
                <div className="exam-explanation">
                  <b>Why this answer fits</b>
                  <p>{q.explanation}</p>
                </div>
              )}
              {flash && (
                <>
                  {word.definition && word.definition !== word.meaning && <p>{word.definition}</p>}
                  {word.example && <blockquote>{word.example}</blockquote>}
                  {word.synonyms && <p>Synonyms: {word.synonyms}</p>}
                  {word.collocations && <p>Collocations: {word.collocations}</p>}
                  {word.uzbek && <p>Uzbek: {word.uzbek}</p>}
                  {word.russian && <p>Russian: {word.russian}</p>}
                </>
              )}
              {q.mode === "spelling" && !correct && (
                <>
                  <p className="muted">Pattern: {spellingPattern(answer, q.expected)}</p>
                  <div className="spelling" aria-label="Letter differences">
                    {spellingDiff(answer, q.expected).map((e, i) => (
                      <span key={i} className={e.kind} title={e.kind}>
                        {e.kind === "missing" ? "+" : e.kind === "extra" ? "−" : ""}
                        {e.text}
                      </span>
                    ))}
                  </div>
                </>
              )}
              {q.mode === "writing" && (
                <p className="muted">
                  Check meaning, grammar, collocation, naturalness and register yourself. The checks
                  below are surface-level hints only, not an IELTS score.
                </p>
              )}
              {q.mode === "writing" && (
                <div className="writing-checks">
                  {writingChecks(answer, word).map((v) => (
                    <div key={v.label}>
                      <b>
                        {v.passed ? "✓" : "○"} {v.label}
                      </b>
                      <small>{v.detail}</small>
                    </div>
                  ))}
                </div>
              )}
              {q.mode === "paraphrase" && (
                <p className="muted">
                  {paraphraseMatches(answer, q.expected)
                    ? "Matches a saved alternative."
                    : "Not an exact saved alternative."}{" "}
                  Compare within the original context; this is not semantic grading.
                </p>
              )}
            </div>
          )}
        </section>
      )}
      {shown &&
        (typed ? (
          <button
            className="primary next-button"
            disabled={busy}
            onClick={() => onRate(correct ? 3 : 1, answer, elapsed * 1000)}
          >
            Record & continue →
          </button>
        ) : (
          <div className="rating-grid">
            {ratingLabels.map((label, i) => (
              <button
                key={label}
                disabled={busy}
                className={"rating rating-" + i}
                onClick={() => onRate((i + 1) as Rating, answer, elapsed * 1000)}
              >
                <small>{i + 1}</small>
                <b>{label}</b>
                <span>{["Forgot", "Difficult", "Recalled", "Effortless"][i]}</span>
              </button>
            ))}
          </div>
        ))}
      <p className="study-footer">
        Reviews are saved after each answer. A timed session ends after the current answer when its
        limit is reached. You can pause anytime.
      </p>
    </div>
  );
}
