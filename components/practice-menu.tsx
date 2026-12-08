"use client";
import { useState } from "react";
import { MODES, question, inCollection, type State, type Mode } from "../lib/model";
import { INFO } from "./study-shared";
import { Panel } from "./ui-common";
import ExamHub from "./exam-hub";
export default function PracticeMenu({
  data,
  busy,
  start,
  addPack,
}: {
  data: State;
  busy: boolean;
  addPack: (id: string) => Promise<boolean>;
  start: (m: Mode, n: number, due?: boolean, c?: string) => void;
}) {
  const [length, setLength] = useState(8),
    [collection, setCollection] = useState("");
  const pool = data.words.filter((w) => inCollection(w, collection));
  const symbols = ["Aa", "⇄", "abc", "≈", "…", "ƒ", "✎", "✳"];
  const skills = [
    "Recognition",
    "Production",
    "Listening + spelling",
    "Reading",
    "Context",
    "Grammar",
    "Writing",
    "Adaptive recall",
  ];
  return (
    <>
      <ExamHub data={data} busy={busy} add={addPack} start={start} />
      <div className="section-head practice-title">
        <div>
          <div className="eyebrow">YOUR OWN VOCABULARY</div>
          <h2>All practice modes</h2>
        </div>
      </div>
      <Panel className="practice-config">
        <label>
          Session length
          <select value={length} onChange={(e) => setLength(Number(e.target.value))}>
            <option value={4}>Quick · about 2 minutes</option>
            <option value={8}>Daily · about 5 minutes</option>
            <option value={20}>Deep · about 15 minutes</option>
          </select>
        </label>
        <label>
          Collection
          <select value={collection} onChange={(e) => setCollection(e.target.value)}>
            <option value="">All vocabulary</option>
            {data.collections.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </Panel>
      <div className="mode-grid practice-grid">
        {MODES.map((m, index) => {
          const eligible = m === "mixed" ? pool.length : pool.filter((w) => question(w, m)).length;
          return (
            <button
              className="mode-card"
              key={m}
              disabled={busy || !eligible}
              onClick={() => start(m, length, false, collection)}
            >
              <span className="mode-art" aria-hidden="true">
                {symbols[index]}
              </span>
              <span className="eyebrow">
                {INFO[m][2]} / {skills[index]}
              </span>
              <h3>{INFO[m][0]}</h3>
              <p>{INFO[m][1]}</p>
              <span className="mode-link">
                {eligible ? eligible + " eligible · Begin →" : "Add eligible vocabulary"}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
