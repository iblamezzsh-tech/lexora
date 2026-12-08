"use client";
import { useEffect } from "react";
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Lexora workspace error", error);
  }, [error]);
  return (
    <main className="boot">
      <div className="brand-mark">
        L<span>.</span>
      </div>
      <h1>Something went wrong.</h1>
      <p>Your stored vocabulary has not been intentionally deleted. Try reopening the workspace.</p>
      <button className="primary" onClick={reset}>
        Reopen workspace
      </button>
      <button className="secondary" onClick={() => window.location.reload()}>
        Reload page
      </button>
    </main>
  );
}
