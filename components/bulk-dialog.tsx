"use client";
import { useState } from "react";
import { parseDelimited } from "../lib/storage";
import { Dialog } from "./ui-common";
export default function BulkDialog({
  busy,
  close,
  importRows,
}: {
  busy: boolean;
  close: () => void;
  importRows: (rows: [string, string][]) => Promise<boolean>;
}) {
  const [text, setText] = useState(""),
    [error, setError] = useState("");
  return (
    <Dialog title="Import vocabulary" close={close}>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            const rows = parseDelimited(text);
            if (!rows.length) throw Error("Add at least one row.");
            if (rows.length > 5000) throw Error("Import at most 5,000 rows at a time.");
            if (!(await importRows(rows)))
              setError("Import failed. No partial changes were saved.");
          } catch (e) {
            setError(e instanceof Error ? e.message : "Invalid import.");
          }
        }}
      >
        <p>
          Paste two-column CSV, TSV or one word — meaning per line. Duplicate senses are skipped.
        </p>
        <label>
          Choose a text file
          <input
            type="file"
            accept=".csv,.tsv,.txt"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) {
                if (f.size > 2000000) {
                  setError("File exceeds 2 MB.");
                  return;
                }
                try {
                  setText(await f.text());
                } catch {
                  setError("Cannot read file.");
                }
              }
            }}
          />
        </label>
        <label>
          Vocabulary
          <textarea
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"mitigate — kamaytirmoq\nsubstantial — sezilarli"}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy || !text.trim()}>
          Import words
        </button>
      </form>
    </Dialog>
  );
}
