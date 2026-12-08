"use client";
import { useState } from "react";
import { type State, type Settings } from "../lib/model";
import { exportFile, validateBackup, csvCell, localBackup } from "../lib/storage";
import { Panel, type Mutate } from "./ui-common";
export default function SettingsPage({
  data,
  busy,
  mutate,
  notify,
}: {
  data: State;
  busy: boolean;
  mutate: Mutate;
  notify: (s: string) => void;
}) {
  const [goal, setGoal] = useState(String(data.settings.goal)),
    [newLimit, setNewLimit] = useState(String(data.settings.newLimit));
  const update = (settings: Partial<Settings>) =>
    void mutate((s) => ({ ...s, settings: { ...s.settings, ...settings } }));
  return (
    <div className="page">
      <div className="eyebrow">MAKE IT YOURS</div>
      <h1>
        Settings<span className="accent">.</span>
      </h1>
      <p className="lead">Your pace, your workspace, your data.</p>
      <Panel>
        <h3>Appearance & learning</h3>
        <div className="form">
          <label>
            Theme
            <select
              disabled={busy}
              value={data.settings.theme}
              onChange={(e) => update({ theme: e.target.value as Settings["theme"] })}
            >
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <form
            className="form"
            onSubmit={async (e) => {
              e.preventDefault();
              const g = Number(goal),
                n = Number(newLimit);
              if (
                Number.isInteger(g) &&
                g >= 1 &&
                g <= 200 &&
                Number.isInteger(n) &&
                n >= 0 &&
                n <= 100 &&
                (await mutate((s) => ({ ...s, settings: { ...s.settings, goal: g, newLimit: n } })))
              )
                notify("Study preferences saved");
            }}
          >
            <label>
              Daily distinct-word goal
              <input
                required
                type="number"
                min={1}
                max={200}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              />
            </label>
            <label>
              Daily new-word limit (scheduled sessions)
              <input
                required
                type="number"
                min={0}
                max={100}
                value={newLimit}
                onChange={(e) => setNewLimit(e.target.value)}
              />
            </label>
            <button className="primary" disabled={busy}>
              Save learning goals
            </button>
          </form>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={data.settings.strict}
              disabled={busy}
              onChange={(e) => update({ strict: e.target.checked })}
            />{" "}
            Strict spelling (case and accents)
          </label>
          <label>
            Target recall probability
            <select
              disabled={busy}
              value={data.settings.retention ?? 0.9}
              onChange={(e) => update({ retention: Number(e.target.value) })}
            >
              <option value={0.8}>80% · lighter workload</option>
              <option value={0.85}>85%</option>
              <option value={0.9}>90% · balanced</option>
              <option value={0.95}>95% · intensive</option>
            </select>
            <small>Applies to future FSRS scheduling, not a guaranteed recall rate.</small>
          </label>
          <label>
            Pronunciation accent
            <select
              value={data.settings.pronunciation ?? "en-US"}
              disabled={busy}
              onChange={(e) => update({ pronunciation: e.target.value as "en-US" | "en-GB" })}
            >
              <option value="en-US">American English</option>
              <option value="en-GB">British English</option>
            </select>
          </label>
        </div>
      </Panel>
      <Panel>
        <h3>Your data</h3>
        <p>
          Lexora stores your library and review history in IndexedDB on this browser. Back it up
          regularly; clearing browser data removes your local workspace.
        </p>
        <div className="actions">
          <button
            className="secondary"
            onClick={() =>
              exportFile("lexora-backup.json", JSON.stringify(data, null, 2), "application/json")
            }
          >
            Download full backup
          </button>
          <button
            className="secondary"
            onClick={() => {
              exportFile(
                "lexora-vocabulary.csv",
                "word,meaning\n" +
                  data.words.map((w) => csvCell(w.term) + "," + csvCell(w.meaning)).join("\n"),
                "text/csv;charset=utf-8",
              );
            }}
          >
            Export vocabulary CSV
          </button>
        </div>
        <div className="actions backup-actions">
          <button
            className="secondary"
            onClick={() =>
              void localBackup()
                .then((s) => {
                  if (!s) {
                    window.alert("No local recovery snapshot yet.");
                    return;
                  }
                  exportFile(
                    "lexora-local-recovery.json",
                    JSON.stringify(s, null, 2),
                    "application/json",
                  );
                })
                .catch(() => window.alert("Recovery snapshot unavailable."))
            }
          >
            Download last local recovery snapshot
          </button>
          <button
            className="secondary"
            disabled={busy}
            onClick={async () => {
              try {
                const snapshot = await localBackup();
                if (!snapshot) {
                  window.alert("No valid recovery snapshot yet.");
                  return;
                }
                if (
                  window.confirm(
                    "Restore local snapshot with " +
                      snapshot.words.length +
                      " words and " +
                      snapshot.attempts.length +
                      " reviews? Current data will be saved in a recovery snapshot first.",
                  )
                ) {
                  if (await mutate(() => snapshot, { backup: true }))
                    notify("Local snapshot restored");
                }
              } catch (e) {
                window.alert(e instanceof Error ? e.message : "Recovery failed.");
              }
            }}
          >
            Restore last local snapshot
          </button>
          <button
            className="secondary"
            onClick={() => {
              if (!navigator.storage?.persist) {
                window.alert("Persistent storage unavailable.");
                return;
              }
              void navigator.storage
                .persist()
                .then((ok) =>
                  window.alert(
                    ok
                      ? "Persistent storage enabled."
                      : "Browser did not grant persistent storage. Keep external backups.",
                  ),
                )
                .catch(() => window.alert("Persistent storage unavailable."));
            }}
          >
            Request persistent storage
          </button>
        </div>
        <label className="restore">
          Restore backup (replaces current workspace)
          <input
            disabled={busy}
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const input = e.currentTarget,
                f = input.files?.[0];
              input.value = "";
              if (!f) return;
              try {
                if (f.size > 20000000) throw Error("Backup exceeds 20 MB.");
                const restored = validateBackup(JSON.parse(await f.text()));
                if (
                  window.confirm(
                    "Replace current vocabulary, settings and review history with this backup?",
                  )
                ) {
                  if (await mutate(() => restored, { backup: true })) notify("Backup restored");
                }
              } catch (err) {
                window.alert(err instanceof Error ? err.message : "Invalid backup.");
              }
            }}
          />
        </label>
      </Panel>
      <Panel>
        <h3>About Lexora</h3>
        <p>Version 0.6 · Local-first. No account or paid API required.</p>
        <p className="muted">
          English dictionary lookup is optional; cloud sync is not enabled. Pronunciation uses your
          browser’s speech engine.
        </p>
      </Panel>
    </div>
  );
}
