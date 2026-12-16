"use client";
// Listing detail: photos, details, booked dates and the borrow request form (BR-25, BR-28).
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { ConfirmDialog } from "../../../../components/dialog";
import * as I from "../../../../components/icons";
import { categoryLabel, conditionLabel } from "../../../../components/listing";
import { ForRole, useFlash } from "../../../../components/shell";
import { Badge, Button, FailureAlert, Field, Panel } from "../../../../components/ui";
import { fieldMap, toFailure, type Failure } from "../../../../lib/errors";
import { fmtMoment, fmtRange } from "../../../../lib/time";

export default function ListingPage() {
  return <ForRole role="member"><Listing /></ForRole>;
}

function Listing() {
  const { id } = useParams<{ id: string }>();
  const listingId = id as Id<"listings">;
  const l = useQuery(api.listings.get, { listingId });
  const router = useRouter();
  const [, setFlash] = useFlash();
  const remove = useMutation(api.listings.remove);
  const adminRemove = useMutation(api.admin.removeListing);
  const [confirm, setConfirm] = useState<null | "delete" | "remove">(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);

  if (l === undefined) return <main id="main" className="wrap page" aria-busy="true"><div className="sk" style={{ height: 320, maxWidth: 720 }} /></main>;
  if (l === null)
    return (
      <main id="main" className="wrap page">
        <Panel title="This listing isn't on the board" action={<Link className="btn btn-primary" href="/board">Back to the board</Link>}>
          It may have been deleted by its lender or removed by an Admin.
        </Panel>
      </main>
    );

  const takeDown = async () => {
    setBusy(true);
    setFailure(null);
    try {
      if (confirm === "delete") {
        const r = await remove({ listingId });
        setFlash(`${l.name} deleted` + (r.cancelledRequests ? `\nWe cancelled ${r.cancelledRequests} pending request${r.cancelledRequests === 1 ? "" : "s"} and emailed the borrowers.` : ""));
        router.push("/my-listings");
      } else {
        await adminRemove({ listingId });
        setFlash(`${l.name} removed from the board\nAny borrowers with pending requests were emailed. The lender isn't notified.`);
        router.push("/board");
      }
    } catch (e) {
      setFailure(toFailure(e));
      setBusy(false);
    }
  };

  return (
    <main id="main" className="wrap page">
      <p className="small" style={{ marginBottom: 16 }}><Link href={l.isOwner ? "/my-listings" : "/board"}>← {l.isOwner ? "My listings" : "Board"}</Link></p>
      <div className="detail">
        <div className="stack">
          <div className="gallery">
            <div className="main">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {l.photoUrls[0] ? <img src={l.photoUrls[0]} alt={`${l.name}, photo 1`} /> : <I.Tool size={48} weight={1.4} />}
            </div>
            {l.photoUrls.length > 1 ? (
              <div className="side">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {l.photoUrls.slice(1).map((u, i) => <img key={u} src={u} alt={`${l.name}, photo ${i + 2}`} />)}
              </div>
            ) : null}
          </div>
          <div className="stack-sm">
            <h1 style={{ fontSize: 28, lineHeight: 1.25 }}>{l.name}</h1>
            <div className="badges">
              <Badge kind={l.availability} />
              {l.trusted ? <Badge kind="trusted" /> : null}
            </div>
            <dl className="dl" style={{ marginTop: 8 }}>
              <dt>Lender</dt><dd>{l.isOwner ? "You" : l.lenderName}</dd>
              <dt>Category</dt><dd>{categoryLabel(l.category)}</dd>
              <dt>Condition</dt><dd>{conditionLabel(l.condition)}</dd>
            </dl>
            <p className="prose" style={{ marginTop: 8, whiteSpace: "pre-wrap" }}>{l.description}</p>
          </div>
          <div>
            <h2 className="h2" style={{ fontSize: 16 }}>Booked dates</h2>
            {l.bookedRanges.length === 0 ? <p className="muted">Not booked. Any dates from today are free.</p> : (
              <ul className="muted" style={{ margin: 0, paddingLeft: 18 }}>
                {l.bookedRanges.map((r) => <li key={r.start}>{fmtRange(r.start, r.end)}</li>)}
              </ul>
            )}
          </div>
        </div>
        <aside className="stack">
          {l.actions.request ? <RequestForm listingId={listingId} name={l.name} lenderName={l.lenderName} /> : null}
          {l.isOwner ? (
            <div className="card-box stack-sm">
              <h2 style={{ fontSize: 16 }}>Your listing</h2>
              <p className="muted small">You can&apos;t request your own tool (BR-26).</p>
              <div className="row" style={{ marginTop: 8 }}>
                <Link className="btn btn-secondary" href={`/my-listings/${listingId}/edit`}>Edit listing</Link>
                <span className="spacer" />
                <Button variant="danger" disabled={!l.actions.delete?.enabled} onClick={() => setConfirm("delete")}
                  aria-describedby={l.actions.delete?.enabled ? undefined : "del-why"}>Delete listing</Button>
              </div>
              {l.actions.delete && !l.actions.delete.enabled ? <p id="del-why" className="muted xsmall">{l.actions.delete.message} <span className="rule">({l.actions.delete.rule})</span></p> : null}
            </div>
          ) : null}
          {l.actions.remove ? (
            <div className="card-box stack-sm">
              <h2 style={{ fontSize: 16 }}>Moderation</h2>
              <p className="muted small">Removing takes the listing off the board for good. Pending requests are cancelled and their borrowers emailed; the lender isn&apos;t notified.</p>
              <div><Button variant="danger" onClick={() => setConfirm("remove")}>Remove listing</Button></div>
            </div>
          ) : null}
        </aside>
      </div>
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === "delete" ? `Delete ${l.name}?` : `Remove ${l.name}?`}
        keepLabel="Keep listing"
        confirmLabel={confirm === "delete" ? "Yes, delete listing" : "Yes, remove listing"}
        confirmLoadingLabel={confirm === "delete" ? "Deleting…" : "Removing…"}
        busy={busy}
        onConfirm={() => void takeDown()}
        onClose={() => { setConfirm(null); setFailure(null); }}
        error={<FailureAlert failure={failure} />}
      >
        <p>It comes off the board and its photos are deleted. Pending requests for it are cancelled, and we&apos;ll email those borrowers. You can&apos;t undo this.</p>
      </ConfirmDialog>
    </main>
  );
}

function RequestForm({ listingId, name, lenderName }: { listingId: Id<"listings">; name: string; lenderName: string }) {
  const time = useQuery(api.time.today, {});
  const create = useMutation(api.requests.create);
  const router = useRouter();
  const [, setFlash] = useFlash();
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const startRef = useRef<HTMLInputElement>(null);

  const local: Record<string, string> = {};
  if (!start) local.startDate = "Pick the first day you need it.";
  if (!end) local.endDate = "Pick the last day you need it.";
  else if (start && end < start) local.endDate = "The last day can't be before the first day.";
  const server = failure?.kind === "invalid" ? fieldMap(failure.fields) : {};
  const errors = submitted ? { ...server, ...local } : {};

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setFailure(null);
    if (Object.keys(local).length) { startRef.current?.focus(); return; }
    setBusy(true);
    try {
      await create({ listingId, startDate: start, endDate: end });
      setFlash(`Request sent to ${lenderName}\nWe emailed them. You'll get an email when they approve or decline.`);
      router.push("/requests?tab=mine");
    } catch (err) {
      setFailure(toFailure(err));
      setBusy(false);
    }
  };

  return (
    <form className="card-box form" onSubmit={(e) => void submit(e)} noValidate aria-labelledby="req-title">
      <h2 id="req-title" style={{ fontSize: 16 }}>Request to borrow</h2>
      <FailureAlert failure={failure} />
      <fieldset className="field" style={{ maxWidth: "none" }} aria-describedby="dates-hint">
        <legend>Dates you need it</legend>
        <div className="date-range">
          <Field id="start" label="From" error={errors.startDate}>
            <input ref={startRef} id="start" className="input" type="date" value={start} min={time?.today}
              onChange={(e) => { setStart(e.target.value); if (end && e.target.value > end) setEnd(""); }}
              aria-invalid={errors.startDate ? true : undefined} aria-describedby={errors.startDate ? "start-err" : undefined} />
          </Field>
          <Field id="end" label="To" error={errors.endDate}>
            <input id="end" className="input" type="date" value={end} min={start || time?.today}
              onChange={(e) => setEnd(e.target.value)}
              aria-invalid={errors.endDate ? true : undefined} aria-describedby={errors.endDate ? "end-err" : undefined} />
          </Field>
        </div>
        <div className="hint" id="dates-hint">
          Both days included. The earliest day you can pick is today in UTC
          {time ? <>; it changes at {fmtMoment(time.nextDayStartsAt).split(" on ")[0]} your time</> : null}.
        </div>
      </fieldset>
      <p className="muted small">We&apos;ll email {lenderName} about your request for the {name}.</p>
      <div><Button type="submit" variant="primary" loading={busy} loadingText="Sending…">Send request</Button></div>
    </form>
  );
}
