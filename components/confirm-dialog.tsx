"use client";
import { Dialog } from "./ui-common";
export default function ConfirmDialog({
  title,
  description,
  action,
  close,
  onConfirm,
  busy,
  destructive = false,
}: {
  title: string;
  description: string;
  action: string;
  close: () => void;
  onConfirm: () => void | Promise<void>;
  busy: boolean;
  destructive?: boolean;
}) {
  return (
    <Dialog title={title} close={close}>
      <div className="confirm-content">
        <p>{description}</p>
        <div className="actions">
          <button className="secondary" autoFocus onClick={close}>
            Cancel
          </button>
          <button
            className={destructive ? "danger" : "primary"}
            disabled={busy}
            onClick={() => void onConfirm()}
          >
            {action}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
