"use client";
// Requests: Incoming requests (approve, decline) and My requests (cancel). ui-patterns §2, §8.
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { ConfirmDialog } from "../../../components/dialog";
import * as I from "../../../components/icons";
import { Flash, ForRole, useFlash, useMe } from "../../../components/shell";
import { useToast } from "../../../components/toast";
import { Badge, Button, FailureAlert, Panel, RowSkeletons, ShowMore, TextField } from "../../../components/ui";
import { fieldMap, toFailure, type Failure } from "../../../lib/errors";
import { useBatches } from "../../../lib/hooks";
import { fmtAgo, fmtMoment, fmtRange } from "../../../lib/time";

export default function RequestsPage() {
  return <ForRole role="neighbor"><Suspense><Requests /></Suspense></ForRole>;
}

function Requests() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") === "mine" ? "mine" : "incoming";
  const me = useMe();
  const [flash] = useFlash();
  return (
    <main id="main" className="wrap page">
      <div className="page-head"><div><h1>Requests</h1><p>Borrow requests for your tools, and the ones you&apos;ve sent.</p></div></div>
      <Flash text={flash} />
      <div className="tabs" role="tablist" aria-label="Requests">
        <button role="tab" className="tab" aria-selected={tab === "incoming"} onClick={() => router.replace("/requests")}>
          Incoming requests{me.incomingPendingCount ? <span className="count">{me.incomingPendingCount}</span> : null}
        </button>
        <button role="tab" className="tab" aria-selected={tab === "mine"} onClick={() => router.replace("/requests?tab=mine")}>My requests</button>
      </div>
      <div role="tabpanel">{tab === "incoming" ? <Incoming /> : <Mine />}</div>
    </main>
  );
}

function RequestBadge({ status }: { status: "pending" | "approved" | "declined" | "cancelled" }) {
  return <Badge kind={status} />;
}

function cancelNote(r: { status: string; cancelCause: string | null; cancelReason: string | null }, who: "lender" | "borrower") {
  if (r.status !== "cancelled") return null;
  if (r.cancelCause === "listingGone") return "Cancelled because the listing was taken down.";
  if (r.cancelCause === "partyBlocked") return "Cancelled because the other Neighbor is no longer available.";
  if (r.cancelReason) return who === "lender" ? `Their reason: “${r.cancelReason}”` : `Your reason: “${r.cancelReason}”`;
  return null;
}

function Incoming() {
  const { batches, more } = useBatches();
  const data = useQuery(api.requests.incoming, { batches });
  const approve = useMutation(api.requests.approve);
  const decline = useMutation(api.requests.decline);
  const toast = useToast();
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ id: Id<"borrowRequests">; name: string; tool: string; autoDeclines: string[] } | null>(null);
  const [dialogFailure, setDialogFailure] = useState<Failure | null>(null);

  const doApprove = async (id: Id<"borrowRequests">, inDialog: boolean) => {
    setBusy(id);
    setFailure(null);
    setDialogFailure(null);
    try {
      const r = await approve({ requestId: id });
      setConfirm(null);
      toast(`Approved. We've emailed ${r.borrowerName}.` + (r.autoDeclined.length ? ` ${r.autoDeclined.length} overlapping request${r.autoDeclined.length === 1 ? " was" : "s were"} declined.` : ""));
    } catch (e) {
      (inDialog ? setDialogFailure : setFailure)(toFailure(e));
    } finally {
      setBusy(null);
    }
  };
  const doDecline = async (id: Id<"borrowRequests">, name: string) => {
    setBusy(id);
    setFailure(null);
    try {
      await decline({ requestId: id });
      toast(`Declined. We've emailed ${name}.`);
    } catch (e) {
      setFailure(toFailure(e));
    } finally {
      setBusy(null);
    }
  };

  if (data === undefined) return <RowSkeletons />;
  if (data.items.length === 0)
    return (
      <Panel icon={<I.Chat size={20} />} title="No requests for your tools yet" action={<Link className="btn btn-primary" href="/my-listings/new">List a tool</Link>}>
        When a Neighbor asks to borrow one of your tools, it shows up here.
      </Panel>
    );
  return (
    <div className="stack">
      <FailureAlert failure={failure} />
      <ul className="list">
        {data.items.map((r) => {
          const ap = r.actions.approve;
          const name = r.borrowerName ?? "A Neighbor";
          return (
            <li className="list-item" key={r._id}>
              <div>
                <div className="title">{r.listing.name}{r.listing.gone ? <span className="muted"> (taken down)</span> : null}</div>
                <div className="sub">{name} · {fmtRange(r.startDate, r.endDate)} · sent {fmtAgo(r._creationTime)}</div>
                {cancelNote(r, "lender") ? <div className="sub">{cancelNote(r, "lender")}</div> : null}
                {ap && !ap.enabled ? <div className="sub" style={{ color: "var(--danger)" }}>{ap.message} <span className="rule">({ap.rule})</span></div> : null}
                {ap?.enabled && ap.until ? <div className="activity">Approve by {fmtMoment(ap.until)} (your time), when the start day ends in UTC.</div> : null}
              </div>
              <div className="actions">
                <RequestBadge status={r.status} />
                {r.actions.decline ? (
                  <Button small loading={busy === r._id} onClick={() => void doDecline(r._id, name)}>Decline</Button>
                ) : null}
                {ap ? (
                  <Button small variant="primary" disabled={!ap.enabled || busy === r._id}
                    onClick={() => ap.autoDeclines && ap.autoDeclines.length > 0
                      ? setConfirm({ id: r._id, name, tool: r.listing.name, autoDeclines: ap.autoDeclines })
                      : void doApprove(r._id, false)}>
                    Approve
                  </Button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      <ShowMore shown={data.items.length} hasMore={data.hasMore} onMore={more} noun="requests" />
      <ConfirmDialog
        open={confirm !== null}
        title={`Approve ${confirm?.name}'s request?`}
        keepLabel="Not yet"
        confirmLabel="Yes, approve"
        confirmLoadingLabel="Approving…"
        danger={false}
        busy={busy === confirm?.id}
        onConfirm={() => confirm && void doApprove(confirm.id, true)}
        onClose={() => { setConfirm(null); setDialogFailure(null); }}
        error={<FailureAlert failure={dialogFailure} />}
      >
        <p>{confirm?.name} gets the {confirm?.tool}. These overlapping requests will be declined: {confirm?.autoDeclines.join(", ")}.</p>
        <p>We&apos;ll email everyone to let them know. You can&apos;t undo this.</p>
      </ConfirmDialog>
    </div>
  );
}

function Mine() {
  const { batches, more } = useBatches();
  const data = useQuery(api.requests.mine, { batches });
  const cancel = useMutation(api.requests.cancel);
  const toast = useToast();
  const [target, setTarget] = useState<{ id: Id<"borrowRequests">; tool: string; lender: string } | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);

  const doCancel = async () => {
    if (!target) return;
    setBusy(true);
    setFailure(null);
    try {
      await cancel({ requestId: target.id, reason: reason || undefined });
      toast(`Request cancelled. We've emailed ${target.lender}.`);
      setTarget(null);
      setReason("");
    } catch (e) {
      setFailure(toFailure(e));
    } finally {
      setBusy(false);
    }
  };

  if (data === undefined) return <RowSkeletons />;
  if (data.items.length === 0)
    return (
      <Panel icon={<I.Chat size={20} />} title="You haven't asked to borrow anything" action={<Link className="btn btn-primary" href="/board">Browse the board</Link>}>
        Find a tool on the board and send a borrow request.
      </Panel>
    );
  const errors = failure?.kind === "invalid" ? fieldMap(failure.fields) : {};
  return (
    <div className="stack">
      <ul className="list">
        {data.items.map((r) => (
          <li className="list-item" key={r._id}>
            <div>
              <div className="title">{r.listing.name}</div>
              <div className="sub">{r.lenderName ? `From ${r.lenderName} · ` : ""}{fmtRange(r.startDate, r.endDate)} · sent {fmtAgo(r._creationTime)}</div>
              {cancelNote(r, "borrower") ? <div className="sub">{cancelNote(r, "borrower")}</div> : null}
              {r.status === "approved" ? <div className="sub"><Link href="/loans">See the loan</Link></div> : null}
            </div>
            <div className="actions">
              <RequestBadge status={r.status} />
              {r.actions.cancel ? (
                <Button small variant="danger" onClick={() => setTarget({ id: r._id, tool: r.listing.name, lender: r.lenderName ?? "the lender" })}>Cancel request</Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      <ShowMore shown={data.items.length} hasMore={data.hasMore} onMore={more} noun="requests" />
      <ConfirmDialog
        open={target !== null}
        title="Cancel this request?"
        keepLabel="Keep request"
        confirmLabel="Yes, cancel request"
        confirmLoadingLabel="Cancelling…"
        busy={busy}
        onConfirm={() => void doCancel()}
        onClose={() => { setTarget(null); setFailure(null); setReason(""); }}
        error={<FailureAlert failure={failure} />}
      >
        <p>You won&apos;t borrow the {target?.tool}. We&apos;ll email {target?.lender} to let them know. You can&apos;t undo this.</p>
        <TextField spec="requestCancelReason" label="Why are you cancelling? (optional)" value={reason} onChange={setReason} multiline error={errors.reason} />
      </ConfirmDialog>
    </div>
  );
}
