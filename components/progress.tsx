"use client";
import { useMemo } from "react";
import { analyse } from "../lib/analytics";
import { dayKey, dueWords, type State, type Mode } from "../lib/model";
import { INFO } from "./study-shared";
import { Panel } from "./ui-common";
const percent = (n: number, d: number) => (d ? Math.round((n / d) * 100) + "%" : "—");
export default function Progress({
  data,
  now,
  start,
}: {
  data: State;
  now: number;
  start: (mode: Mode, n: number, due?: boolean) => void;
}) {
  const day = dayKey(now);
  const stats = useMemo(() => analyse(data, Date.parse(day + "T23:59:59")), [data, day]);
  const due = dueWords(data, now).length,
    max = Math.max(1, ...stats.week.map((x) => x.count));
  return (
    <div className="page progress-page">
      <div className="eyebrow">YOUR LEARNING JOURNAL</div>
      <h1>
        Evidence of progress<span className="accent">.</span>
      </h1>
      <p className="lead">
        Understand what you remember, what you miss, and what to practise next.
      </p>
      <div className="progress-hero">
        <div>
          <div className="eyebrow">NEXT BEST ACTION</div>
          <h2>{stats.weak ? INFO[stats.weak.mode][0] : "Build a review habit"}</h2>
          <p>
            {stats.weak
              ? percent(stats.weak.correct, stats.weak.total) +
                " first-attempt recall across " +
                stats.weak.total +
                " recent attempts. Train this skill next."
              : "Personal recommendations appear after at least three recent first attempts in a skill."}
          </p>
          <button
            className="secondary"
            disabled={!data.words.length}
            onClick={() => start(stats.weak?.mode ?? "mixed", 8, !stats.weak && due > 0)}
          >
            Start focused practice →
          </button>
        </div>
        <div className="progress-hero-count">
          <strong>{due}</strong>
          <span>words due today</span>
        </div>
      </div>
      <div className="metric-grid">
        <Panel>
          <span className="eyebrow">SAVED WORDS</span>
          <strong className="metric">{data.words.length}</strong>
        </Panel>
        <Panel>
          <span className="eyebrow">DISTINCT REVIEWED</span>
          <strong className="metric">{stats.reviewed}</strong>
        </Panel>
        <Panel>
          <span className="eyebrow">SUSTAINED RECALL</span>
          <strong className="metric">{stats.sustained}</strong>
          <p>3+ successful reviews, 7+ day interval · heuristic</p>
        </Panel>
      </div>
      <div className="split">
        <Panel>
          <h3>Weekly rhythm</h3>
          <div
            className="activity"
            role="img"
            aria-label={stats.week.map((d) => d.label + ": " + d.count + " attempts").join(", ")}
          >
            {stats.week.map((d) => (
              <div key={d.day}>
                <span>{d.count}</span>
                <div className="bar-track">
                  <i
                    style={{ height: Math.max(3, (d.count / max) * 100) + "%" }}
                    className={d.count ? "" : "zero"}
                  />
                </div>
                <small>{d.label}</small>
              </div>
            ))}
          </div>
        </Panel>
        <Panel>
          <h3>Recall by skill</h3>
          <p className="muted">
            First attempt per session, last 30 days. Self-rated and checked answers are separated.
          </p>
          {stats.modes.map((m) => (
            <div key={m.mode} className="mode-stat">
              <div>
                <span>{INFO[m.mode][0]}</span>
                <b>{percent(m.correct, m.total)}</b>
              </div>
              <progress
                aria-label={INFO[m.mode][0] + " recall"}
                value={m.correct}
                max={m.total || 1}
              />
              <small>
                {m.total} attempts ·{" "}
                {m.objective ? percent(m.objectiveCorrect, m.objective) + " checked" : ""}
                {m.objective && m.self ? " / " : ""}
                {m.self ? percent(m.selfCorrect, m.self) + " self-rated" : ""}
              </small>
            </div>
          ))}
        </Panel>
      </div>
      <div className="split">
        <Panel>
          <h3>Words to revisit</h3>
          {stats.misses.length ? (
            stats.misses.map((w) => (
              <div className="word-row" key={w.id}>
                <b>{w.term}</b>
                <span>{w.count} misses</span>
              </div>
            ))
          ) : (
            <p className="muted">No recent missed first attempts.</p>
          )}
        </Panel>
        <Panel>
          <h3>Spelling patterns</h3>
          {stats.patterns.length ? (
            stats.patterns.map(([p, n]) => (
              <div className="word-row" key={p}>
                <b>{p}</b>
                <span>{n}</span>
              </div>
            ))
          ) : (
            <p className="muted">Spelling mistakes will be grouped by pattern after practice.</p>
          )}
        </Panel>
      </div>
      <Panel>
        <h3>Memory by skill</h3>
        <p className="muted">
          Unlocked skills are not counted as trained until an attempt is recorded.
        </p>
        {stats.modes
          .filter((m) => m.mode !== "writing")
          .map((m) => {
            const states = data.words
              .map((w) => data.reviews[w.id].skills?.[m.mode])
              .filter(Boolean);
            return (
              <div className="word-row" key={m.mode}>
                <b>{INFO[m.mode][0]}</b>
                <span>
                  {states.filter((r) => r!.stage !== "new").length} trained ·{" "}
                  {states.filter((r) => r!.stage === "new").length} ready to learn
                </span>
              </div>
            );
          })}
      </Panel>
      <Panel>
        <h3>Recent sessions</h3>
        {stats.sessions.length ? (
          stats.sessions.map((a) => (
            <div className="word-row" key={a[0].sessionId}>
              <b>
                {new Date(a[0].at).toLocaleDateString()} · {new Set(a.map((v) => v.wordId)).size}{" "}
                words
              </b>
              <span>
                {a.filter((v) => v.correct).length}/{a.length} recalled ·{" "}
                {Math.round(a.reduce((n, v) => n + (v.activeMs ?? 0), 0) / 1000)}s active
              </span>
            </div>
          ))
        ) : (
          <p className="muted">Session history appears after practice.</p>
        )}
      </Panel>
      <Panel>
        <h3>Collection performance</h3>
        {data.collections.length ? (
          data.collections.map((c) => {
            const a = stats.collectionStats.get(c);
            return (
              <div className="word-row" key={c}>
                <b>{c}</b>
                <span>
                  {a
                    ? percent(a.correct, a.total) + " · " + a.total + " first attempts"
                    : "No recent reviews"}
                </span>
              </div>
            );
          })
        ) : (
          <p className="muted">Create collections to compare learning activity.</p>
        )}
      </Panel>
    </div>
  );
}
