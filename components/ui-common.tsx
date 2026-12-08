"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { dayKey, type State } from "../lib/model";
export const dateText = (time: number) =>
  new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(time);
export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={"panel " + className}>{children}</section>;
}
export function Empty({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty-mark" aria-hidden="true">
        ✳
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export type Mutate = (
  fn: (state: State) => State,
  options?: { backup?: boolean },
) => Promise<boolean>;

export function Activity({ data }: { data: State }) {
  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    return d;
  });
  const counts = dates.map(
    (d) => data.attempts.filter((a) => dayKey(a.at) === dayKey(d.getTime())).length,
  );
  const max = Math.max(1, ...counts);
  return (
    <div
      className="activity"
      role="img"
      aria-label={dates
        .map((d, i) => dateText(d.getTime()) + ": " + counts[i] + " reviews")
        .join(", ")}
    >
      {dates.map((d, i) => (
        <div key={dayKey(d.getTime())}>
          <span>{counts[i]}</span>
          <div className="bar-track">
            <i
              style={{ height: Math.max(3, (counts[i] / max) * 100) + "%" }}
              className={counts[i] ? "" : "zero"}
            />
          </div>
          <small>{d.toLocaleDateString("en", { weekday: "short" })}</small>
        </div>
      ))}
    </div>
  );
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="dialog-head">
        <h2>{title}</h2>
        <button className="icon-button" onClick={close} aria-label="Close dialog">
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
