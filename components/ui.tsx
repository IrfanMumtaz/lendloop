"use client";
// Shared components following patterns/design-system.md and patterns/ui-patterns.md.
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import * as I from "./icons";
import { TEXT_SPECS, textLength, type TextSpecName } from "../convex/lib/validation";
import { UNEXPECTED, type Failure } from "../lib/errors";
import { fmtMoment } from "../lib/time";

// ---- Buttons ------------------------------------------------------------------------------

type Variant = "primary" | "secondary" | "ghost" | "danger" | "danger-solid";
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  small?: boolean;
  loading?: boolean;
  loadingText?: string;
};

export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button(
  { variant = "secondary", small, loading, loadingText, children, className, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`btn btn-${variant}${small ? " btn-sm" : ""}${className ? " " + className : ""}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className="spinner" aria-hidden="true" /> : null}
      {loading && loadingText ? loadingText : children}
    </button>
  );
});

// ---- Badges (DS, Status Badges) ----------------------------------------------------------------

export type BadgeKind =
  | "available" | "onLoan" | "pending" | "approved" | "accepted" | "sent" | "declined" | "cancelled"
  | "active" | "overdue" | "returned" | "expired" | "released" | "failed" | "trusted" | "trustedShort"
  | "blocked" | "deactivated" | "delivered" | "sending";

const BADGES: Record<BadgeKind, { cls: string; icon: ReactNode; word: string; struck?: boolean }> = {
  available: { cls: "b-positive", icon: <I.Dot />, word: "Available" },
  onLoan: { cls: "b-warning", icon: <I.Clock size={12} weight={2.4} />, word: "On loan" },
  pending: { cls: "b-warning", icon: <I.Dashed size={12} weight={2.4} />, word: "Pending" },
  approved: { cls: "b-positive", icon: <I.Check size={12} weight={2.6} />, word: "Approved" },
  accepted: { cls: "b-positive", icon: <I.Check size={12} weight={2.6} />, word: "Accepted" },
  sent: { cls: "b-positive", icon: <I.Check size={12} weight={2.6} />, word: "Sent" },
  delivered: { cls: "b-positive", icon: <I.Check size={12} weight={2.6} />, word: "Sent" },
  sending: { cls: "b-warning", icon: <I.Dashed size={12} weight={2.4} />, word: "Sending" },
  declined: { cls: "b-neutral b-struck", icon: <I.Cross size={12} weight={2.6} />, word: "Declined", struck: true },
  cancelled: { cls: "b-neutral b-struck", icon: <I.Slashed size={12} weight={2.4} />, word: "Cancelled", struck: true },
  active: { cls: "b-info", icon: <I.Arrow size={12} weight={2.4} />, word: "Active" },
  overdue: { cls: "b-danger", icon: <I.Warning size={12} weight={2.4} />, word: "Overdue" },
  returned: { cls: "b-positive", icon: <I.Returned size={12} weight={2.4} />, word: "Returned" },
  expired: { cls: "b-neutral", icon: <I.ClockHand size={12} weight={2.4} />, word: "Expired" },
  released: { cls: "b-neutral", icon: <I.Dash size={12} weight={2.4} />, word: "Released" },
  failed: { cls: "b-danger", icon: <I.Warning size={12} weight={2.4} />, word: "Failed" },
  trusted: { cls: "b-accent", icon: <I.Shield size={12} weight={2.4} />, word: "Trusted Lender" },
  trustedShort: { cls: "b-accent", icon: <I.Shield size={12} weight={2.4} />, word: "Trusted" },
  blocked: { cls: "b-danger", icon: <I.Slashed size={12} weight={2.4} />, word: "Blocked" },
  deactivated: { cls: "b-neutral", icon: <I.Lock size={12} weight={2.4} />, word: "Deactivated" },
};

export function Badge({ kind, days }: { kind: BadgeKind; days?: number }) {
  const b = BADGES[kind];
  const word = kind === "overdue" && days !== undefined ? `Overdue · ${days} day${days === 1 ? "" : "s"}` : b.word;
  return (
    <span className={`badge ${b.cls}`}>
      {b.icon}
      {b.struck ? <span>{word}</span> : word}
    </span>
  );
}

/** The badge for a loan: Active loans past their end date show Overdue with its day count. */
export function LoanBadge({ status, overdue }: { status: "active" | "returned" | "cancelled"; overdue: { days: number } | null }) {
  if (status === "active" && overdue) return <Badge kind="overdue" days={overdue.days} />;
  return <Badge kind={status} />;
}

// ---- Alerts ----------------------------------------------------------------------------------

type Tone = "info" | "success" | "warning" | "error";
const ALERT_ICON: Record<Tone, ReactNode> = {
  info: <I.Info />,
  success: <I.Check weight={2.2} />,
  warning: <I.Warning />,
  error: <I.AlertCircle />,
};

export const Alert = forwardRef<HTMLDivElement, { tone: Tone; title?: ReactNode; children?: ReactNode; role?: string; actions?: ReactNode }>(
  function Alert({ tone, title, children, role, actions }, ref) {
    return (
      <div ref={ref} className={`alert al-${tone}`} role={role} tabIndex={-1}>
        {ALERT_ICON[tone]}
        <div>
          {title ? <div className="a-title">{title}</div> : null}
          {children ? <div className="a-body">{children}</div> : null}
          {actions ? <div className="a-actions">{actions}</div> : null}
        </div>
      </div>
    );
  },
);

/** A refusal or unexpected error, as ui-patterns §6. Moves focus to itself when shown. */
export function FailureAlert({ failure, onRetry, focus = true }: { failure: Failure | null; onRetry?: () => void; focus?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (failure && focus) ref.current?.focus();
  }, [failure, focus]);
  if (!failure || failure.kind === "invalid") return null;
  if (failure.kind === "unexpected")
    return (
      <Alert ref={ref} tone="error" role="alert" actions={onRetry ? <Button small onClick={onRetry}>Try again</Button> : undefined}>
        {UNEXPECTED}
      </Alert>
    );
  return (
    <Alert ref={ref} tone="error" role="alert">
      {failure.message}
      {failure.availableFrom ? <> You can do it from {fmtMoment(failure.availableFrom)} (your time).</> : null}{" "}
      <span className="rule">({failure.rule})</span>
    </Alert>
  );
}

// ---- Form fields -------------------------------------------------------------------------------

type FieldShell = { id: string; label: ReactNode; hint?: ReactNode; error?: string; counter?: ReactNode; children: ReactNode };

export function Field({ id, label, hint, error, counter, children }: FieldShell) {
  return (
    <div className="field">
      <div className="row-between">
        <label htmlFor={id}>{label}</label>
        {counter}
      </div>
      {children}
      {error ? (
        <div className="error-text" id={`${id}-err`}>
          <I.AlertCircle size={14} />
          <span>{error}</span>
        </div>
      ) : hint ? (
        <div className="hint" id={`${id}-hint`}>{hint}</div>
      ) : null}
    </div>
  );
}

function describedBy(id: string, error?: string, hint?: ReactNode) {
  return error ? `${id}-err` : hint ? `${id}-hint` : undefined;
}

export function Counter({ value, max }: { value: string; max: number }) {
  const n = textLength(value.trim());
  return <span className={`counter${n > max ? " over" : ""}`} aria-hidden="true">{n} / {max}</span>;
}

type TextProps = {
  spec?: TextSpecName;
  label: ReactNode;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint?: ReactNode;
  multiline?: boolean;
  type?: string;
  autoComplete?: string;
  id?: string;
  disabled?: boolean;
  inputRef?: React.Ref<HTMLInputElement & HTMLTextAreaElement>;
};

export function TextField({ spec, label, value, onChange, error, hint, multiline, type = "text", autoComplete, id: given, disabled, inputRef }: TextProps) {
  const auto = useId();
  const id = given ?? auto;
  const max = spec ? TEXT_SPECS[spec].max : undefined;
  const common = {
    id,
    name: spec ? TEXT_SPECS[spec].field : undefined,
    value,
    disabled,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": describedBy(id, error, hint),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
  };
  return (
    <Field id={id} label={label} hint={hint} error={error} counter={max ? <Counter value={value} max={max} /> : undefined}>
      {multiline ? (
        <textarea className="textarea" ref={inputRef} {...common} />
      ) : (
        <input className="input" ref={inputRef} type={type} autoComplete={autoComplete} {...common} />
      )}
    </Field>
  );
}

export function SelectField<T extends string>({
  label, value, onChange, options, error, placeholder, id: given,
}: {
  label: ReactNode; value: T | ""; onChange: (v: T) => void; options: { value: T; label: string }[];
  error?: string; placeholder: string; id?: string;
}) {
  const auto = useId();
  const id = given ?? auto;
  return (
    <Field id={id} label={label} error={error}>
      <div className="select-wrap">
        <select className="select" id={id} value={value} onChange={(e) => onChange(e.target.value as T)}
          aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, error)}>
          <option value="" disabled>{placeholder}</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <I.Chevron size={14} />
      </div>
    </Field>
  );
}

// ---- Panels, skeletons, show more ------------------------------------------------------------

export function Panel({ icon, title, children, action }: { icon?: ReactNode; title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel">
      <div className="icon">{icon ?? <I.Inbox size={20} />}</div>
      <h2>{title}</h2>
      {children ? <p>{children}</p> : null}
      {action ? <div className="panel-actions">{action}</div> : null}
    </div>
  );
}

export function LoadFailed({ onRetry }: { onRetry?: () => void }) {
  return (
    <Panel icon={<I.AlertCircle size={20} />} title="This didn't load"
      action={<Button onClick={onRetry ?? (() => window.location.reload())}>Try again</Button>}>
      Something went wrong on our side. Try again in a moment.
    </Panel>
  );
}

export function CardSkeletons({ n = 8 }: { n?: number }) {
  return (
    <div className="listing-grid" aria-busy="true" aria-label="Loading">
      {Array.from({ length: n }, (_, i) => (
        <div className="sk-card" key={i}>
          <div className="sk-img" />
          <div className="sk sk-line" style={{ width: "70%" }} />
          <div className="sk sk-line" style={{ width: "40%" }} />
        </div>
      ))}
    </div>
  );
}

export function RowSkeletons({ n = 4 }: { n?: number }) {
  return (
    <div className="list" aria-busy="true" aria-label="Loading">
      {Array.from({ length: n }, (_, i) => (
        <div className="sk-row" key={i}>
          <div className="sk" style={{ width: 48, height: 48 }} />
          <div style={{ flex: 1 }}>
            <div className="sk" style={{ width: "40%", height: 12, marginBottom: 8 }} />
            <div className="sk" style={{ width: "60%", height: 10 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ShowMore({ shown, hasMore, onMore, noun }: { shown: number; hasMore: boolean; onMore: () => void; noun: string }) {
  if (!hasMore) return <p className="visually-hidden" aria-live="polite">Showing {shown} {noun}.</p>;
  return (
    <div className="show-more">
      <Button onClick={onMore}>Show more</Button>
      <span className="visually-hidden" aria-live="polite">Showing {shown} {noun}.</span>
    </div>
  );
}

export function Initials({ name }: { name: string | null | undefined }) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  const s = parts.length === 0 ? "?" : parts.length === 1 ? parts[0]!.slice(0, 2) : parts[0]![0]! + parts[parts.length - 1]![0]!;
  return <>{s.toUpperCase()}</>;
}
