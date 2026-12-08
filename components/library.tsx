"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES,
  normalize,
  removeWord,
  nextDue,
  memberships,
  inCollection,
  withMemberships,
  type State,
  type Word,
} from "../lib/model";
import { Panel, Empty, type Mutate } from "./ui-common";
import ConfirmDialog from "./confirm-dialog";
export default function Library({
  data,
  initialCollection,
  searchRequest,
  busy,
  onAdd,
  onBulk,
  onEdit,
  mutate,
  notify,
}: {
  data: State;
  initialCollection: string;
  searchRequest: number;
  busy: boolean;
  onAdd: () => void;
  onBulk: () => void;
  onEdit: (w: Word) => void;
  mutate: Mutate;
  notify: (s: string) => void;
}) {
  const [search, setSearch] = useState(""),
    [collection, setCollection] = useState(initialCollection),
    [category, setCategory] = useState(""),
    [status, setStatus] = useState(""),
    [sort, setSort] = useState("recent"),
    [view, setView] = useState("list"),
    [selected, setSelected] = useState<string[]>([]),
    [page, setPage] = useState(0),
    [target, setTarget] = useState(""),
    [undo, setUndo] = useState<{ words: Word[]; reviews: State["reviews"] } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string[] | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (searchRequest > 0) searchRef.current?.focus();
  }, [searchRequest]);
  const query = normalize(search);
  const words = useMemo(
    () =>
      data.words
        .filter(
          (w) =>
            (!query ||
              normalize(
                [
                  w.term,
                  w.meaning,
                  w.definition,
                  w.uzbek,
                  w.russian,
                  w.notes,
                  w.synonyms,
                  w.collocations,
                ].join(" "),
              ).includes(query)) &&
            inCollection(w, collection) &&
            (!category || w.category === category) &&
            (!status ||
              (status === "favorite"
                ? w.favorite
                : status === "due"
                  ? nextDue(data.reviews[w.id]) <= now
                  : status === "difficult"
                    ? data.reviews[w.id].lapses > 0
                    : data.reviews[w.id].stage === status)),
        )
        .sort((a, b) =>
          sort === "az"
            ? a.term.localeCompare(b.term)
            : sort === "difficulty"
              ? data.reviews[b.id].lapses - data.reviews[a.id].lapses
              : b.createdAt - a.createdAt,
        ),
    [data, query, collection, category, status, sort, now],
  );
  const totalPages = Math.max(1, Math.ceil(words.length / 60)),
    currentPage = Math.min(page, totalPages - 1);
  async function del(ids: string[]) {
    const removed = data.words.filter((w) => ids.includes(w.id));
    const reviews = Object.fromEntries(removed.map((w) => [w.id, data.reviews[w.id]]));
    if (await mutate((s) => ids.reduce(removeWord, s))) {
      setUndo({ words: removed, reviews });
      setSelected([]);
      setPendingDelete(null);
      notify("Vocabulary removed");
    }
  }
  return (
    <div className="page">
      <div className="eyebrow">YOUR PERSONAL DICTIONARY</div>
      <div className="title-row">
        <div>
          <h1>
            Vocabulary<span className="accent">.</span>
          </h1>
          <p className="lead">{data.words.length} words, phrases and meanings in your library.</p>
        </div>
        <button className="secondary" onClick={onBulk}>
          Import / bulk add
        </button>
      </div>
      {undo && (
        <div className="undo-banner">
          <span>{undo.words.length} item(s) removed.</span>
          <button
            className="link"
            disabled={busy}
            onClick={async () => {
              if (
                await mutate((s) => {
                  const existing = new Set(s.words.map((w) => w.id));
                  const senses = new Set(
                    s.words.map((w) => JSON.stringify([normalize(w.term), normalize(w.meaning)])),
                  );
                  const restored = undo.words.filter(
                    (w) =>
                      !existing.has(w.id) &&
                      !senses.has(JSON.stringify([normalize(w.term), normalize(w.meaning)])),
                  );
                  return {
                    ...s,
                    words: [...restored, ...s.words],
                    reviews: {
                      ...s.reviews,
                      ...Object.fromEntries(restored.map((w) => [w.id, undo.reviews[w.id]])),
                    },
                    collections: [...new Set([...s.collections, ...restored.flatMap(memberships)])],
                  };
                })
              ) {
                setUndo(null);
                notify("Vocabulary restored");
              }
            }}
          >
            Undo deletion
          </button>
          <button className="icon-button" onClick={() => setUndo(null)} aria-label="Dismiss undo">
            ×
          </button>
        </div>
      )}
      <Panel>
        <div className="filters">
          <input
            ref={searchRef}
            aria-label="Search vocabulary"
            placeholder="Search words and meanings…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
              setSelected([]);
            }}
          />
          <select
            aria-label="Collection"
            value={collection}
            onChange={(e) => {
              setCollection(e.target.value);
              setPage(0);
              setSelected([]);
            }}
          >
            <option value="">All collections</option>
            {data.collections.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setSelected([]);
              setPage(0);
            }}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setSelected([]);
              setPage(0);
            }}
          >
            <option value="">All statuses</option>
            <option value="due">Due</option>
            <option value="new">New</option>
            <option value="learning">Learning</option>
            <option value="review">Review</option>
            <option value="difficult">Difficult</option>
            <option value="favorite">Favorites</option>
          </select>
          <select
            aria-label="Sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(0);
              setSelected([]);
            }}
          >
            <option value="recent">Recent</option>
            <option value="az">A–Z</option>
            <option value="difficulty">Difficulty</option>
          </select>
        </div>
        <div className="section-head library-tools">
          <span>{words.length} results</span>
          <div className="actions">
            <button className="link" onClick={() => setView(view === "list" ? "cards" : "list")}>
              {view === "list" ? "Card view" : "List view"}
            </button>
            {selected.length > 0 && (
              <>
                <select
                  aria-label="Add selected words to collection"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                >
                  <option value="">Add to collection…</option>
                  {data.collections.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <button
                  className="secondary"
                  disabled={!target || busy}
                  onClick={async () => {
                    if (
                      await mutate((s) => ({
                        ...s,
                        words: s.words.map((w) =>
                          selected.includes(w.id)
                            ? withMemberships(w, [...memberships(w), target])
                            : w,
                        ),
                      }))
                    ) {
                      setSelected([]);
                      setTarget("");
                      notify("Collection updated");
                    }
                  }}
                >
                  Apply
                </button>
              </>
            )}
            {selected.length > 0 && (
              <button className="danger" disabled={busy} onClick={() => setPendingDelete(selected)}>
                Delete {selected.length}
              </button>
            )}
          </div>
        </div>
        {words.length ? (
          <div className={view === "cards" ? "word-cards" : "word-list"}>
            {words.slice(currentPage * 60, (currentPage + 1) * 60).map((w) => (
              <article className="library-item" key={w.id}>
                <input
                  type="checkbox"
                  aria-label={"Select " + w.term}
                  checked={selected.includes(w.id)}
                  onChange={(e) =>
                    setSelected((old) =>
                      e.target.checked ? [...old, w.id] : old.filter((id) => id !== w.id),
                    )
                  }
                />
                <button className="library-word" onClick={() => onEdit(w)}>
                  <b>{w.term}</b>
                  <span>{w.meaning}</span>
                  <small>
                    {w.category} · {data.reviews[w.id].stage}
                  </small>
                </button>
                <button
                  className={"icon-button " + (w.favorite ? "accent" : "")}
                  aria-label={w.favorite ? "Remove favorite" : "Favorite"}
                  aria-pressed={w.favorite}
                  disabled={busy}
                  onClick={() =>
                    void mutate((s) => ({
                      ...s,
                      words: s.words.map((v) =>
                        v.id === w.id ? { ...v, favorite: !v.favorite, updatedAt: Date.now() } : v,
                      ),
                    }))
                  }
                >
                  {w.favorite ? "★" : "☆"}
                </button>
                <button
                  className="icon-button"
                  aria-label={"Delete " + w.term}
                  disabled={busy}
                  onClick={() => setPendingDelete([w.id])}
                >
                  ×
                </button>
              </article>
            ))}
          </div>
        ) : (
          <Empty
            title={data.words.length ? "No matching vocabulary" : "Your dictionary is empty"}
            description={
              data.words.length
                ? "Try a different search or filter."
                : "Add a word you encountered today."
            }
            action={
              !data.words.length && (
                <button className="primary" onClick={onAdd}>
                  Add word
                </button>
              )
            }
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button
              className="secondary"
              disabled={currentPage === 0}
              onClick={() => {
                setPage(currentPage - 1);
                setSelected([]);
              }}
            >
              ← Previous
            </button>
            <span>
              Page {currentPage + 1} of {totalPages}
            </span>
            <button
              className="secondary"
              disabled={currentPage >= totalPages - 1}
              onClick={() => {
                setPage(currentPage + 1);
                setSelected([]);
              }}
            >
              Next →
            </button>
          </div>
        )}
      </Panel>
      {pendingDelete && (
        <ConfirmDialog
          title="Remove vocabulary?"
          description={
            pendingDelete.length +
            " selected item(s) will be removed. Review history is retained and you can undo the deletion."
          }
          action="Remove words"
          destructive
          busy={busy}
          close={() => setPendingDelete(null)}
          onConfirm={() => del(pendingDelete)}
        />
      )}
    </div>
  );
}
