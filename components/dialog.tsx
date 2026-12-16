"use client";
// Confirm dialog (DS, Alerts, Toasts and Dialogs; ui-patterns §8). Uses the native <dialog>: the
// browser keeps focus inside and Esc closes it. Focus starts on the keep choice and returns to the
// opener on close.
import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { Button } from "./ui";

export function ConfirmDialog({
  open, title, children, keepLabel, confirmLabel, confirmLoadingLabel, danger = true, busy, onConfirm, onClose, error,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  keepLabel: string;
  confirmLabel: string;
  confirmLoadingLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  error?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      opener.current = document.activeElement;
      d.showModal();
      keepRef.current?.focus();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const onDialogClose = () => {
      const o = opener.current as HTMLElement | null;
      if (o && document.contains(o)) o.focus();
      if (open) onClose();
    };
    d.addEventListener("close", onDialogClose);
    return () => d.removeEventListener("close", onDialogClose);
  }, [open, onClose]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!busy) onConfirm();
  };

  return (
    <dialog ref={ref} className="dialog" aria-labelledby="dialog-title" onCancel={(e) => { if (busy) e.preventDefault(); }}>
      {open ? (
        <form onSubmit={submit} noValidate>
          <div className="d-head"><h2 id="dialog-title">{title}</h2></div>
          <div className="d-body">
            {children}
            {error}
          </div>
          <div className="d-foot">
            <Button ref={keepRef} variant="ghost" onClick={onClose} disabled={busy}>{keepLabel}</Button>
            <Button type="submit" variant={danger ? "danger-solid" : "primary"} loading={busy} loadingText={confirmLoadingLabel}>
              {confirmLabel}
            </Button>
          </div>
        </form>
      ) : null}
    </dialog>
  );
}
