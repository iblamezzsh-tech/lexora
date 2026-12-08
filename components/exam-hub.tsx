"use client";
import { useState } from "react";
import { STUDY_PACKS } from "../lib/study-packs";
import { inCollection, type State, type Mode } from "../lib/model";
export default function ExamHub({
  data,
  busy,
  add,
  start,
}: {
  data: State;
  busy: boolean;
  add: (id: string) => Promise<boolean>;
  start: (mode: Mode, count: number, due?: boolean, collection?: string) => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <section className="exam-hub">
      <div className="section-head">
        <div>
          <div className="eyebrow">THE EXAM STUDIO</div>
          <h2>Train for the task, not just the word.</h2>
          <p className="muted">
            40 original entries in five optional collections. Not official exam questions or score
            predictions.
          </p>
        </div>
        <span className="exam-studio-mark" aria-hidden="true">
          ✳
        </span>
      </div>
      <div className="exam-grid">
        {STUDY_PACKS.map((pack, index) => {
          const count = data.words.filter((w) => inCollection(w, pack.name)).length;
          return (
            <article className="exam-pack" key={pack.id}>
              <div className="exam-pack-meta">
                <span>{pack.tag}</span>
                <span>0{index + 1}</span>
              </div>
              <h3>{pack.name}</h3>
              <p>{pack.description}</p>
              <div className="exam-pack-actions">
                <button
                  className="link"
                  aria-expanded={expanded === pack.id}
                  onClick={() => setExpanded(expanded === pack.id ? null : pack.id)}
                >
                  {expanded === pack.id ? "Hide preview" : "Preview words"}
                </button>
                {count ? (
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => start(pack.mode, 8, false, pack.name)}
                  >
                    Study {count} words →
                  </button>
                ) : (
                  <button className="secondary" disabled={busy} onClick={() => void add(pack.id)}>
                    Add {pack.words.length} words
                  </button>
                )}
              </div>
              {expanded === pack.id && (
                <div className="exam-preview">
                  {pack.words.map((w) => (
                    <div key={w.term}>
                      <b>{w.term}</b>
                      <small>
                        {w.uzbek} · {w.russian}
                      </small>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
