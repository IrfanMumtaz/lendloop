"use client";
// Loans: loans where the Neighbor is lender or borrower (BR-29 to BR-32), with automation activity
// (BR-43). A Blocked Neighbor sees Active loans only and can still return or cancel them (BR-45).
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { ConfirmDialog } from "../../../components/dialog";
import * as I from "../../../components/icons";
import { ForRole } from "../../../components/shell";
import { useToast } from "../../../components/toast";
import { Alert, Button, FailureAlert, LoanBadge, Panel, RowSkeletons, ShowMore, TextField } from "../../../components/ui";
import { fieldMap, toFailure, type Failure } from "../../../lib/errors";
import { useBatches } from "../../../lib/hooks";
import { fmtAgo, fmtDay, fmtMoment, fmtRange } from "../../../lib/time";

const EVENT_TEXT: Record<string, string> = {
  requestApproved: "Approval email sent",
  loanReturned: "Returned email sent",
  loanCancelledByLender: "Cancellation email sent",
  loanCancelledByBorrower: "Cancellation email sent",
  overdueReminder: "Overdue reminder sent",
};

export default function LoansPage() {
  return <ForRole role="neighbor"><Loans /></ForRole>;
}

function Loans() {
  const { batches, more } = useBatches();
  const data = useQuery(api.loans.listMine, { batches });
  const markReturned = useMutation(api.loans.markReturned);
  const cancel = useMutation(api.loans.cancel);
  const toast = useToast();
  const [rowFailure, setRowFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [target, setTarget] = useState<{ id: Id<"loans">; tool: string; other: string; range: string; role: "lender" | "borrower" } | null>(null);
  const [reason, setReason] = useState("");
  const [failure, setFailure] = useState<Failure | null>(null);

  const doReturn = async (id: Id<"loans">) => {
    setBusy(id);
    setRowFailure(null);
    try {
      const r = await markReturned({ loanId: id });
      toast(`Marked returned. We've emailed ${r.borrowerName}.`);
    } catch (e) {
      setRowFailure(toFailure(e));
    } finally {
      setBusy(null);
    }
  };

  const doCancel = async () => {
    if (!target) return;
    setBusy(target.id);
    setFailure(null);
    try {
      const r = await cancel({ loanId: target.id, reason });
      toast(`Loan cancelled. We've emailed ${r.otherName}.`);
      setTarget(null);
      setReason("");
    } catch (e) {
      setFailure(toFailure(e));
    } finally {
      setBusy(null);
    }
  };

  const reasonError = failure?.kind === "invalid" ? fieldMap(failure.fields).reason : undefined;

  return (
    <main id="main" className="wrap page">
      <div className="page-head">
        <div><h1>Loans</h1><p>Tools you&apos;ve lent and borrowed. Dates are calendar days, the same for everyone.</p></div>
      </div>
      {data?.blocked ? <div style={{ marginBottom: 16 }}><Alert tone="warning" title="Your account is blocked">You can still return or cancel these Active loans. (BR-45)</Alert></div> : null}
      {data === undefined ? <RowSkeletons /> : data.items.length === 0 ? (
        <Panel icon={<I.Arrow size={20} />} title="No loans yet" action={data.blocked ? undefined : <Link className="btn btn-primary" href="/board">Browse the board</Link>}>
          When a request you sent or received is approved, the loan shows up here.
        </Panel>
      ) : (
        <div className="stack">
          <FailureAlert failure={rowFailure} />
          <ul className="list">
            {data.items.map((l) => {
              const mr = l.actions.markReturned;
              const lastSent = l.activity.entries[0];
              return (
                <li className="list-item" key={l._id}>
                  <div className="lead">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {l.listing.photoUrl ? <img className="thumb-sm" src={l.listing.photoUrl} alt="" /> : <span className="thumb-sm"><I.Tool size={20} weight={1.6} /></span>}
                    <div>
                      <div className="title">{l.listing.name}</div>
                      <div className="sub">
                        {l.role === "lender" ? `Lent to ${l.otherName}` : `Borrowed from ${l.otherName}`} · {fmtRange(l.startDate, l.endDate)}
                      </div>
                      {l.overdue ? (
                        <div className="sub" style={{ color: "var(--danger)" }}>
                          {l.role === "borrower" ? `Due back on ${fmtDay(l.endDate)}. Please return it and let ${l.otherName} know.` : `Was due back on ${fmtDay(l.endDate)}.`}
                        </div>
                      ) : null}
                      {l.status === "cancelled" ? (
                        <div className="sub">Cancelled by {l.cancelledBy === "you" ? "you" : l.otherName}{l.cancelReason ? `: “${l.cancelReason}”` : ""}</div>
                      ) : null}
                      {mr && !mr.enabled && mr.availableFrom ? (
                        <div className="activity">You can mark it returned from {fmtMoment(mr.availableFrom)} (your time). <span className="rule">({mr.rule})</span></div>
                      ) : null}
                      {lastSent ? (
                        <div className="activity">{EVENT_TEXT[lastSent.event] ?? "Email sent"} {fmtAgo(lastSent.sentAt)}</div>
                      ) : null}
                      {l.activity.reminder?.status === "sent" && lastSent?.event !== "overdueReminder" ? <div className="activity">Overdue reminder sent</div> : null}
                    </div>
                  </div>
                  <div className="actions">
                    <LoanBadge status={l.status} overdue={l.overdue} />
                    {mr ? (
                      <Button small variant="primary" disabled={!mr.enabled} loading={busy === l._id && !target} onClick={() => void doReturn(l._id)}>Mark returned</Button>
                    ) : null}
                    {l.actions.cancel ? (
                      <Button small variant="danger" style={{ marginLeft: 8 }}
                        onClick={() => setTarget({ id: l._id, tool: l.listing.name, other: l.otherName, range: fmtRange(l.startDate, l.endDate), role: l.role })}>
                        Cancel loan
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
          <ShowMore shown={data.items.length} hasMore={data.hasMore} onMore={more} noun="loans" />
        </div>
      )}
      <ConfirmDialog
        open={target !== null}
        title="Cancel this loan?"
        keepLabel="Keep loan"
        confirmLabel="Yes, cancel loan"
        confirmLoadingLabel="Cancelling…"
        busy={busy === target?.id}
        onConfirm={() => void doCancel()}
        onClose={() => { setTarget(null); setFailure(null); setReason(""); }}
        error={<FailureAlert failure={failure} />}
      >
        <p>
          {target?.role === "lender" ? `${target?.other} won't borrow your ${target?.tool}` : `You won't borrow ${target?.other}'s ${target?.tool}`} ({target?.range}).
          {" "}We&apos;ll email {target?.other} to let them know. You can&apos;t undo this.
        </p>
        <TextField spec="loanCancelReason" label="Why are you cancelling?" value={reason} onChange={setReason} multiline error={reasonError} />
      </ConfirmDialog>
    </main>
  );
}
