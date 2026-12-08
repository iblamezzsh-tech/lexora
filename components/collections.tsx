"use client";
import { useState, type FormEvent } from "react";
import {
  normalize,
  memberships,
  inCollection,
  withMemberships,
  type State,
  type Mode,
} from "../lib/model";
import { Panel, Empty, Dialog, type Mutate } from "./ui-common";
import ConfirmDialog from "./confirm-dialog";
export default function Collections({
  data,
  busy,
  mutate,
  onOpen,
  start,
}: {
  data: State;
  busy: boolean;
  mutate: Mutate;
  onOpen: (name: string) => void;
  start: (mode: Mode, n: number, due?: boolean, c?: string) => void;
}) {
  const [name, setName] = useState("");
  const [rename, setRename] = useState<{ old: string; value: string } | null>(null),
    [remove, setRemove] = useState<string | null>(null);
  async function renameCollection(e: FormEvent) {
    e.preventDefault();
    if (!rename) return;
    const value = rename.value.trim(),
      c = rename.old;
    if (!value || value.length > 80) return;
    if (
      await mutate((s) => {
        if (s.collections.some((x) => normalize(x) === normalize(value) && x !== c))
          throw Error("Collection already exists.");
        return {
          ...s,
          collections: s.collections.map((x) => (x === c ? value : x)),
          words: s.words.map((w) =>
            inCollection(w, c)
              ? withMemberships(
                  { ...w, updatedAt: Date.now() },
                  memberships(w).map((x) => (x === c ? value : x)),
                )
              : w,
          ),
        };
      })
    )
      setRename(null);
  }
  async function removeCollection() {
    if (!remove) return;
    const c = remove;
    if (
      await mutate((s) => ({
        ...s,
        collections: s.collections.filter((x) => x !== c),
        words: s.words.map((w) =>
          inCollection(w, c)
            ? withMemberships(
                { ...w, updatedAt: Date.now() },
                memberships(w).filter((x) => x !== c),
              )
            : w,
        ),
      }))
    )
      setRemove(null);
  }
  async function add(e: FormEvent) {
    e.preventDefault();
    const value = name.trim();
    if (!value) return;
    if (
      await mutate((s) => {
        if (s.collections.some((c) => normalize(c) === normalize(value)))
          throw Error("Collection already exists.");
        return { ...s, collections: [...s.collections, value] };
      })
    )
      setName("");
  }
  return (
    <div className="page">
      <div className="eyebrow">ORGANISE YOUR KNOWLEDGE</div>
      <h1>
        Collections<span className="accent">.</span>
      </h1>
      <p className="lead">Group words by exam, subject, or the books you read.</p>
      <Panel>
        <form className="collection-form" onSubmit={(e) => void add(e)}>
          <label>
            New collection
            <input
              required
              maxLength={80}
              placeholder="e.g. IELTS Reading paraphrases"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy || !name.trim()}>
            Create collection
          </button>
        </form>
      </Panel>
      <div className="mode-grid">
        {data.collections.map((c) => {
          const n = data.words.filter((w) => inCollection(w, c)).length;
          return (
            <Panel key={c}>
              <div className="eyebrow">{n} WORDS</div>
              <h3>{c}</h3>
              <div className="actions">
                <button className="secondary" onClick={() => onOpen(c)}>
                  Open
                </button>
                <button
                  className="link"
                  disabled={!n || busy}
                  onClick={() => start("flashcard", 10, false, c)}
                >
                  Study →
                </button>
                <button
                  className="link"
                  disabled={busy}
                  onClick={() => setRename({ old: c, value: c })}
                >
                  Rename
                </button>
                <button className="link danger-text" disabled={busy} onClick={() => setRemove(c)}>
                  Remove
                </button>
              </div>
            </Panel>
          );
        })}
      </div>
      {!data.collections.length && (
        <Empty
          title="Build your own collections"
          description="Try Academic vocabulary, Economics, or Difficult spelling."
        />
      )}
      {rename && (
        <Dialog title="Rename collection" close={() => setRename(null)}>
          <form className="form" onSubmit={(e) => void renameCollection(e)}>
            <label>
              Collection name
              <input
                autoFocus
                required
                maxLength={80}
                value={rename.value}
                onChange={(e) => setRename({ ...rename, value: e.target.value })}
              />
            </label>
            <div className="actions">
              <button className="secondary" type="button" onClick={() => setRename(null)}>
                Cancel
              </button>
              <button className="primary" disabled={busy || !rename.value.trim()}>
                Save name
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {remove && (
        <ConfirmDialog
          title="Remove collection?"
          description={
            "“" + remove + "” will be removed, but all its words stay in your vocabulary."
          }
          action="Remove collection"
          destructive
          busy={busy}
          close={() => setRemove(null)}
          onConfirm={removeCollection}
        />
      )}
    </div>
  );
}
