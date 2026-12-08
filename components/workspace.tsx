"use client";
import { useEffect, useRef, useState, lazy, Suspense } from "react";
import {
  blankWord,
  bulkAdd,
  dueWords,
  record,
  saveWord,
  startSession,
  type Mode,
  type Rating,
  type State,
  type Word,
  type Session,
} from "../lib/model";
import {
  load,
  persist,
  exportFile,
  recoveryExport,
  recoverWorkspace,
  validateBackup,
} from "../lib/storage";
import Today from "./today";
import Study from "./study";
import { Panel, Activity, type Mutate } from "./ui-common";
import { importPack } from "../lib/starter";
import { importStudyPack } from "../lib/study-packs";
const WordEditor = lazy(() => import("./word-editor"));
const BulkDialog = lazy(() => import("./bulk-dialog"));
const Library = lazy(() => import("./library"));
const PracticeMenu = lazy(() => import("./practice-menu"));
const Collections = lazy(() => import("./collections"));
const Progress = lazy(() => import("./progress"));
const SettingsPage = lazy(() => import("./settings-page"));
const NAV = ["Today", "Vocabulary", "Practice", "Collections", "Progress", "Settings"] as const;
type Page = (typeof NAV)[number];
const ICON: Record<Page, string> = {
  Today: "M3 10 12 3l9 7v10H3z M9 20v-7h6v7",
  Vocabulary: "M4 4h6a2 2 0 0 1 2 2v15a3 3 0 0 0-3-3H4z M20 4h-6a2 2 0 0 0-2 2v15a3 3 0 0 1 3-3h5z",
  Practice: "M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h3",
  Collections: "M3 7h18v13H3z M3 7V4h7l2 3",
  Progress: "M4 20V11 M10 20V5 M16 20V8 M22 20H2",
  Settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2",
};
const uid = () => crypto.randomUUID();
function Glyph({ name }: { name: Page }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICON[name]} />
    </svg>
  );
}
function PageSkeleton({ page }: { page: Page }) {
  return (
    <div className="page-skeleton" aria-busy="true" aria-label={"Opening " + page}>
      <div className="skeleton-line short" />
      <div className="skeleton-line heading" />
      <div className="skeleton-line medium" />
      <div className="skeleton-panel" />
      <div className="skeleton-grid">
        <div className="skeleton-panel" />
        <div className="skeleton-panel" />
      </div>
    </div>
  );
}
export default function Workspace() {
  const [data, setData] = useState<State | null>(null);
  const current = useRef<State | null>(null),
    busyRef = useRef(false),
    channel = useRef<BroadcastChannel | null>(null),
    interacting = useRef(false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [page, setPage] = useState<Page>("Today"),
    [editor, setEditor] = useState<Word | "new" | null>(null),
    [bulk, setBulk] = useState(false),
    [studying, setStudying] = useState(false),
    [complete, setComplete] = useState(false);
  const [collectionFilter, setCollectionFilter] = useState("");
  const [completedSession, setCompletedSession] = useState<string | null>(null);
  const [bootError, setBootError] = useState("");
  const [searchRequest, setSearchRequest] = useState(0);
  const [clock, setClock] = useState(() => Date.now());
  const [updateReady, setUpdateReady] = useState(false);
  const waitingWorker = useRef<ServiceWorker | null>(null);
  useEffect(() => {
    const read = () => {
      const next = NAV.find((p) => p.toLowerCase() === window.location.hash.slice(1)) ?? "Today";
      setPage(next);
      setStudying(false);
      setComplete(false);
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (document.querySelector("dialog[open]")) return;
        e.preventDefault();
        setBulk(false);
        setStudying(false);
        setEditor("new");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    let active = true;
    load()
      .then((s) => {
        if (active) {
          current.current = s;
          setData(s);
        }
      })
      .catch((e) => {
        if (active) setBootError(e instanceof Error ? e.message : "Storage is unavailable.");
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!data) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme =
        data.settings.theme === "system" ? (mq.matches ? "dark" : "light") : data.settings.theme;
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [data]);
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    let active = true;
    let registration: ServiceWorkerRegistration | undefined;
    const watch = () => {
      const worker = registration?.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (active && worker.state === "installed" && navigator.serviceWorker.controller) {
          waitingWorker.current = worker;
          setUpdateReady(true);
        }
      });
    };
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        if (!active) return;
        registration = reg;
        if (reg.waiting && navigator.serviceWorker.controller) {
          waitingWorker.current = reg.waiting;
          setUpdateReady(true);
        }
        reg.addEventListener("updatefound", watch);
      })
      .catch(() => {});
    return () => {
      active = false;
      registration?.removeEventListener("updatefound", watch);
    };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(""), 3600);
    return () => window.clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    interacting.current = !!editor || bulk || studying;
  }, [editor, bulk, studying]);
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const bus = new BroadcastChannel("lexora-revision");
    channel.current = bus;
    let active = true;
    bus.onmessage = () => {
      if (busyRef.current) return;
      if (interacting.current) {
        setNotice("Another tab changed the workspace. Reload before saving to avoid conflicts.");
        return;
      }
      void load()
        .then((next) => {
          if (
            active &&
            !busyRef.current &&
            !interacting.current &&
            next.revision > (current.current?.revision ?? -1)
          ) {
            current.current = next;
            setData(next);
            setStudying(false);
            setComplete(false);
            setEditor(null);
            setBulk(false);
            setNotice("Workspace updated from another tab");
          }
        })
        .catch(() => {});
    };
    return () => {
      active = false;
      bus.close();
      channel.current = null;
    };
  }, []);
  const mutate: Mutate = async (fn, options) => {
    if (busyRef.current || !current.current) return false;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const next = await persist(
        fn(current.current),
        current.current.revision,
        current.current,
        options?.backup,
      );
      current.current = next;
      setData(next);
      setClock(Date.now());
      channel.current?.postMessage({ revision: next.revision });
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save. Your previous data is unchanged.");
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  function navigate(next: Page) {
    window.scrollTo({ top: 0, behavior: "auto" });
    if (window.location.hash !== "#" + next.toLowerCase())
      window.history.pushState(null, "", "#" + next.toLowerCase());
    setPage(next);
    setStudying(false);
    setComplete(false);
    setError("");
    if (next !== "Vocabulary") setCollectionFilter("");
  }
  async function begin(mode: Mode, count: number, due = false, collection = "") {
    if (
      data?.session &&
      !window.confirm("Replace your unfinished session? Recorded reviews will be kept.")
    )
      return;
    if (await mutate((s) => startSession(s, mode, count, Date.now(), uid(), due, collection))) {
      setStudying(true);
      setComplete(false);
    }
  }
  async function finishAnswer(session: Session, rating: Rating, answer: string, activeMs: number) {
    if (
      (await mutate((s) =>
        record(s, session.id, session.index, rating, answer, Date.now(), uid(), activeMs),
      )) &&
      !current.current?.session
    ) {
      setCompletedSession(session.id);
      setStudying(false);
      setComplete(true);
    }
  }
  async function recover(input?: State) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const restored = await recoverWorkspace(input);
      current.current = restored;
      setData(restored);
      setBootError("");
      setNotice("Workspace recovered");
      channel.current?.postMessage({ revision: restored.revision });
    } catch (e) {
      setBootError(e instanceof Error ? e.message : "Recovery failed.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  if (!data)
    return (
      <main className="boot">
        <div className="brand-mark">
          L<span>.</span>
        </div>
        <h1>Lexora</h1>
        <p>{bootError || "Opening your learning workspace…"}</p>
        {bootError && (
          <>
            <button className="primary" onClick={() => window.location.reload()}>
              Try again
            </button>
            <button
              className="secondary"
              onClick={() =>
                void recoveryExport()
                  .then((raw) =>
                    exportFile(
                      "lexora-recovery.json",
                      JSON.stringify(raw, null, 2),
                      "application/json",
                    ),
                  )
                  .catch(() => window.alert("Could not read recovery data."))
              }
            >
              Download recovery data
            </button>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    "Restore the last valid snapshot? The damaged records will be preserved in recovery data.",
                  )
                )
                  void recover();
              }}
            >
              Restore local snapshot
            </button>
            <label>
              Import a valid backup
              <input
                disabled={busy}
                type="file"
                accept=".json,application/json"
                onChange={async (e) => {
                  const f = e.currentTarget.files?.[0];
                  if (!f) return;
                  try {
                    if (f.size > 20000000) throw Error("Backup exceeds 20 MB.");
                    const snapshot = validateBackup(JSON.parse(await f.text()));
                    if (
                      window.confirm(
                        "Restore this backup? Existing damaged records will be preserved.",
                      )
                    )
                      void recover(snapshot);
                  } catch (err) {
                    setBootError(err instanceof Error ? err.message : "Invalid backup.");
                  }
                }}
              />
            </label>
          </>
        )}
      </main>
    );
  const now = clock,
    due = dueWords(data, now);
  const start = (mode: Mode, count: number, dueOnly = false, collection = "") =>
    void begin(mode, count, dueOnly, collection);
  return (
    <div className={"shell " + (studying && data.session ? "focus-shell" : "")}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Skip to content
      </a>
      <aside className="sidebar">
        <button className="brand" onClick={() => navigate("Today")} aria-label="Lexora home">
          <span className="brand-mark">
            L<span>.</span>
          </span>
          <span>
            lexora<span className="brand-dot">.</span>
            <small>THE WORD WORKSPACE</small>
          </span>
        </button>
        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {NAV.map((item) => (
            <button
              key={item}
              className={"nav-item " + (page === item ? "active" : "")}
              aria-current={page === item ? "page" : undefined}
              onClick={() => navigate(item)}
            >
              <Glyph name={item} />
              <span>{item}</span>
              {item === "Today" && due.length > 0 && <small>{due.length}</small>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="local-dot" />{" "}
          <div>
            Personal workspace<small>Stored on this device</small>
          </div>
        </div>
      </aside>
      <main className="main" id="main-content" tabIndex={-1}>
        <header className="topbar">
          <span className="breadcrumb">
            Workspace <span>/</span> {studying ? "Study session" : page}
          </span>
          <div className="top-actions">
            <button
              className="theme-toggle global-search"
              aria-label="Search vocabulary"
              title="Search vocabulary"
              onClick={() => {
                setCollectionFilter("");
                navigate("Vocabulary");
                setSearchRequest((v) => v + 1);
              }}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m16 16 4 4" />
              </svg>
            </button>
            <button
              className="theme-toggle"
              aria-label="Switch color theme"
              aria-pressed={data.settings.theme === "dark"}
              title="Switch color theme"
              disabled={busy}
              onClick={() =>
                void mutate((s) => ({
                  ...s,
                  settings: {
                    ...s.settings,
                    theme: document.documentElement.dataset.theme === "dark" ? "light" : "dark",
                  },
                }))
              }
            >
              {data.settings.theme === "dark" ? "☀" : "◐"}
            </button>
            <button
              className="primary compact"
              onClick={() => {
                setStudying(false);
                setEditor("new");
              }}
            >
              ＋ <span>Add word</span>
              <kbd>Ctrl K</kbd>
            </button>
          </div>
        </header>
        {updateReady && (
          <div className="update-banner">
            <span>New Lexora version is ready.</span>
            <button
              className="secondary"
              disabled={busy || studying || !!editor || bulk}
              onClick={() => {
                const worker = waitingWorker.current;
                if (!worker) return;
                navigator.serviceWorker.addEventListener(
                  "controllerchange",
                  () => window.location.reload(),
                  { once: true },
                );
                worker.postMessage({ type: "ACTIVATE_UPDATE" });
              }}
            >
              Update & reload
            </button>
          </div>
        )}
        {error && (
          <div className="alert" role="alert">
            {error}
            <button onClick={() => setError("")} aria-label="Dismiss error">
              ×
            </button>
          </div>
        )}
        {notice && (
          <div className="toast" role="status">
            {notice}
          </div>
        )}
        <Suspense fallback={<PageSkeleton page={page} />}>
          {studying && data.session ? (
            <Study
              key={data.session.id + ":" + data.session.index}
              session={data.session}
              word={
                data.words.find(
                  (w) => w.id === data.session!.questions[data.session!.index].wordId,
                )!
              }
              strict={data.settings.strict}
              pronunciation={data.settings.pronunciation}
              busy={busy}
              onRate={(r, a, ms) => void finishAnswer(data.session!, r, a, ms)}
              onPause={() => setStudying(false)}
              onDraft={(draft, revealed) => {
                const active = current.current?.session;
                if (
                  active &&
                  active.id === data.session?.id &&
                  active.index === data.session?.index
                )
                  void mutate((s) => ({
                    ...s,
                    session: s.session ? { ...s.session, draft, revealed } : null,
                  }));
              }}
            />
          ) : complete ? (
            <Panel className="completion">
              <div className="eyebrow" data-testid="session-complete">
                SESSION COMPLETE
              </div>
              <h1>
                Small steps.
                <br />
                Real progress.
              </h1>
              <p>Your review history and next review dates are saved.</p>
              {completedSession && (
                <div className="session-summary">
                  {(() => {
                    const attempts = data.attempts.filter((a) => a.sessionId === completedSession),
                      correct = attempts.filter((a) => a.correct).length,
                      seconds = Math.round(
                        attempts.reduce((n, a) => n + (a.activeMs ?? 0), 0) / 1000,
                      );
                    return (
                      <>
                        <div>
                          <strong>{new Set(attempts.map((a) => a.wordId)).size}</strong>
                          <small>Words trained</small>
                        </div>
                        <div>
                          <strong>
                            {attempts.length ? Math.round((correct / attempts.length) * 100) : 0}%
                          </strong>
                          <small>Recall · includes self-rating</small>
                        </div>
                        <div>
                          <strong>
                            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
                          </strong>
                          <small>Active study</small>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
              <button className="primary" onClick={() => navigate("Today")}>
                Back to Today →
              </button>
            </Panel>
          ) : page === "Today" ? (
            <Today
              data={data}
              now={now}
              due={due}
              busy={busy}
              resume={() => setStudying(true)}
              start={start}
              capture={async (w) => {
                const ok = await mutate((s) => saveWord(s, w, uid(), Date.now()));
                if (ok) setNotice("Word saved");
                return ok;
              }}
              addPack={async () => {
                const ok = await mutate((s) => importPack(s, Date.now(), uid));
                if (ok) setNotice("Academic essentials added");
                return ok;
              }}
              edit={setEditor}
              library={() => navigate("Vocabulary")}
              practice={() => navigate("Practice")}
              activity={<Activity data={data} />}
            />
          ) : page === "Vocabulary" ? (
            <Library
              key={collectionFilter + ":" + searchRequest}
              data={data}
              initialCollection={collectionFilter}
              searchRequest={searchRequest}
              busy={busy}
              onAdd={() => setEditor("new")}
              onBulk={() => setBulk(true)}
              onEdit={setEditor}
              mutate={mutate}
              notify={setNotice}
            />
          ) : page === "Practice" ? (
            <div className="page">
              <div className="eyebrow">ACTIVE RECALL</div>
              <h1>
                Train your memory<span className="accent">.</span>
              </h1>
              <p className="lead">
                Choose the kind of recall you need. All exercises use your own vocabulary.
              </p>
              {data.session && (
                <Panel className="resume">
                  <b>
                    Unfinished session · {data.session.index}/{data.session.questions.length}
                  </b>
                  <button className="primary" onClick={() => setStudying(true)}>
                    Resume
                  </button>
                </Panel>
              )}
              <PracticeMenu
                data={data}
                busy={busy}
                start={start}
                addPack={async (id) => {
                  const ok = await mutate((s) => importStudyPack(s, id, Date.now(), uid));
                  if (ok) setNotice("Study collection added");
                  return ok;
                }}
              />
            </div>
          ) : page === "Collections" ? (
            <Collections
              data={data}
              busy={busy}
              mutate={mutate}
              onOpen={(name) => {
                setCollectionFilter(name);
                navigate("Vocabulary");
              }}
              start={start}
            />
          ) : page === "Progress" ? (
            <Progress data={data} now={now} start={start} />
          ) : (
            <SettingsPage data={data} busy={busy} mutate={mutate} notify={setNotice} />
          )}
        </Suspense>
      </main>
      <Suspense
        fallback={
          <div className="dialog-loading" aria-label="Opening dialog">
            <div className="loading-pulse" />
          </div>
        }
      >
        {editor && (
          <WordEditor
            key={editor === "new" ? "new" : editor.id}
            initial={editor === "new" ? null : editor}
            data={data}
            busy={busy}
            close={() => setEditor(null)}
            save={async (input, again) => {
              const existing = editor !== "new" ? editor : null;
              const ok = await mutate((s) =>
                saveWord(s, input, existing?.id ?? uid(), Date.now(), !!existing),
              );
              if (ok) {
                setNotice(existing ? "Word updated" : "Word added to your library");
                if (!again) setEditor(null);
              }
              return ok;
            }}
          />
        )}
        {bulk && (
          <BulkDialog
            busy={busy}
            close={() => setBulk(false)}
            importRows={async (rows) => {
              let added = 0;
              let skipped = 0;
              const ok = await mutate((s) => {
                const result = bulkAdd(
                  s,
                  rows.map(([term, meaning]) => ({ ...blankWord, term, meaning })),
                  uid,
                  Date.now(),
                );
                added = result.added;
                skipped = result.skipped;
                return result.state;
              });
              if (ok) {
                setBulk(false);
                setNotice(added + " added · " + skipped + " duplicates skipped");
              }
              return ok;
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
