"use client";
// Admin (laptop-first; works on a phone): loans, requests, notification log, failed runs,
// Neighbors and Admins. Emails appear only here (BR-49).
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { ConfirmDialog } from "../../../components/dialog";
import { Flash, ForRole, useFlash } from "../../../components/shell";
import { useToast } from "../../../components/toast";
import { Badge, Button, FailureAlert, LoanBadge, Panel, RowSkeletons, ShowMore, TextField, type BadgeKind } from "../../../components/ui";
import { fieldMap, toFailure, type Failure } from "../../../lib/errors";
import { useBatches } from "../../../lib/hooks";
import { fmtInstant, fmtRange, zoneLabel } from "../../../lib/time";

const SECTIONS = [
  { key: "loans", label: "Loans" },
  { key: "requests", label: "Requests" },
  { key: "log", label: "Notification log" },
  { key: "failed", label: "Failed runs" },
  { key: "neighbors", label: "Neighbors" },
  { key: "admins", label: "Admins" },
] as const;
type Section = (typeof SECTIONS)[number]["key"];
const SECTION_HINT: Record<Section, string> = {
  loans: "Every loan between Neighbors, newest first.",
  requests: "Every borrow request and what became of it.",
  log: "Each email n8n has sent.",
  failed: "Automation runs that ran out of retries.",
  neighbors: "Mark Trusted Lenders, block or unblock Neighbors.",
  admins: "Invite, deactivate and reactivate Admins.",
};

export default function AdminPage() {
  return <ForRole role="admin"><Suspense><Admin /></Suspense></ForRole>;
}

function Admin() {
  const params = useSearchParams();
  const router = useRouter();
  const s = (SECTIONS.find((x) => x.key === params.get("section"))?.key ?? "loans") as Section;
  const failedCount = useQuery(api.admin.failedRunCount, {});
  const [flash] = useFlash();
  return (
    <main id="main" className="wrap page">
      <div className="page-head"><div><h1>Admin</h1><p>Everything happening on LendLoop.</p></div></div>
      <Flash text={flash} />
      <div className="admin-layout">
        <div className="side-nav" role="tablist" aria-label="Admin sections" aria-orientation="vertical">
          <div className="side-label" aria-hidden="true">Sections</div>
          {SECTIONS.map((x) => (
            <button key={x.key} role="tab" className="tab" aria-selected={s === x.key} onClick={() => router.replace(`/admin?section=${x.key}`)}>
              {x.label}
              {x.key === "failed" && failedCount ? <span className="count">{failedCount}</span> : null}
            </button>
          ))}
        </div>
        <div role="tabpanel" aria-label={SECTIONS.find((x) => x.key === s)!.label}>
          <div className="section-head"><h2>{SECTIONS.find((x) => x.key === s)!.label}</h2><p>{SECTION_HINT[s]}</p></div>
          {s === "loans" ? <LoansTable /> : s === "requests" ? <RequestsTable /> : s === "log" ? <LogTable /> : s === "failed" ? <FailedRuns /> : s === "neighbors" ? <Neighbors /> : <Admins />}
        </div>
      </div>
    </main>
  );
}

type Person = { displayName: string | null; email: string } | null;
const Who = ({ p }: { p: Person }) =>
  p ? <div><div className="who">{p.displayName ?? "(no display name)"}</div><div className="sub">{p.email}</div></div> : <span className="muted">—</span>;

function Toolbar({ children }: { children?: React.ReactNode }) {
  return <div className="table-toolbar">{children ?? <span />}<span className="muted xsmall">Times in your local time ({zoneLabel()})</span></div>;
}

// ---- Loans ------------------------------------------------------------------------------------

const VIEWS = ["all", "active", "overdue", "returned", "cancelled"] as const;
function LoansTable() {
  const [view, setView] = useState<(typeof VIEWS)[number]>("all");
  const { batches, more, reset } = useBatches();
  const data = useQuery(api.admin.loans, { batches, view });
  return (
    <div className="stack">
      <Toolbar>
        <div className="filterbar" role="group" aria-label="Loan view">
          {VIEWS.map((v) => (
            <button key={v} className="filter" aria-pressed={view === v} onClick={() => { setView(v); reset(); }}>{v[0]!.toUpperCase() + v.slice(1)}</button>
          ))}
        </div>
      </Toolbar>
      {data === undefined ? <RowSkeletons /> : data.items.length === 0 ? (
        view === "all" ? <Panel title="No loans yet">Loans appear here once a lender approves a request.</Panel>
          : <Panel title={`No ${view} loans`} action={<Button onClick={() => setView("all")}>Show all</Button>}>This view found nothing.</Panel>
      ) : (
        <>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Listing</th><th>Lender</th><th>Borrower</th><th className="num">Dates</th><th>Status</th><th>Activity</th></tr></thead>
              <tbody>
                {data.items.map((l) => (
                  <tr key={l._id}>
                    <td>{l.listingName}{l.listingGone ? <div className="sub">Taken down</div> : null}</td>
                    <td><Who p={l.lender} /></td>
                    <td><Who p={l.borrower} /></td>
                    <td className="num">{fmtRange(l.startDate, l.endDate)}</td>
                    <td><LoanBadge status={l.status} overdue={l.overdue} />{l.cancelReason ? <div className="sub" title={l.cancelReason}>“{l.cancelReason.slice(0, 40)}{l.cancelReason.length > 40 ? "…" : ""}”</div> : null}</td>
                    <td className="sub">
                      {l.activity.entries.length ? `${l.activity.entries.length} email${l.activity.entries.length === 1 ? "" : "s"} logged` : "—"}
                      {l.activity.reminder ? <div>Reminder: {l.activity.reminder.status}</div> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ShowMore shown={data.items.length} hasMore={data.hasMore} onMore={more} noun="loans" />
        </>
      )}
    </div>
  );
}

// ---- Requests -----------------------------------------------------------------------------------

function RequestsTable() {
  const { batches, more } = useBatches();
  const data = useQuery(api.admin.requests, { batches });
  return (
    <div className="stack">
      <Toolbar />
      {data === undefined ? <RowSkeletons /> : data.items.length === 0 ? <Panel title="No borrow requests yet" /> : (
        <>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Listing</th><th>Borrower</th><th>Lender</th><th className="num">Dates</th><th>Status</th><th className="num">Sent</th></tr></thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r._id}>
                    <td>{r.listingName}</td>
                    <td><Who p={r.borrower} /></td>
                    <td><Who p={r.lender} /></td>
                    <td className="num">{fmtRange(r.startDate, r.endDate)}</td>
                    <td>
                      <Badge kind={r.status} />
                      {r.cancelCause && r.cancelCause !== "borrower" ? <div className="sub">{r.cancelCause === "listingGone" ? "Listing taken down" : "A party was blocked"}</div> : null}
                    </td>
                    <td className="num">{fmtInstant(r._creationTime)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ShowMore shown={data.items.length} hasMore={data.hasMore} onMore={more} noun="requests" />
        </>
      )}
    </div>
  );
}

// ---- Notification log --------------------------------------------------------------------------

function LogTable() {
  const { batches, more } = useBatches();
  const data = useQuery(api.admin.notificationLog, { batches });
  return (
    <div className="stack">
      <Toolbar />
      {data === undefined ? <RowSkeletons /> : data.items.length === 0 ? <Panel title="No notifications yet">Each email n8n sends is logged here.</Panel> : (
        <>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th className="num">Sent</th><th>To</th><th>Event</th><th>Message</th></tr></thead>
              <tbody>
                {data.items.map((e) => (
                  <tr key={e._id}>
                    <td className="num">{fmtInstant(e.sentAt)}</td>
                    <td><Who p={e.recipient} /></td>
                    <td><code className="rule">{e.event}</code></td>
                    <td className="wrapcell">{e.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ShowMore shown={data.items.length} hasMore={data.hasMore} onMore={more} noun="entries" />
        </>
      )}
    </div>
  );
}

// ---- Failed runs ------------------------------------------------------------------------------

const KIND_TEXT: Record<string, string> = {
  requestNotification: "Request notification",
  overdueReminder: "Overdue reminder",
  invitationEmail: "Invitation email",
  dailyOverdue: "Daily overdue run",
};

function FailedRuns() {
  const { batches, more } = useBatches();
  const data = useQuery(api.admin.failedRuns, { batches });
  const retry = useMutation(api.admin.retryRun);
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const doRetry = async (id: Id<"automationRuns">) => {
    setBusy(id);
    setFailure(null);
    try {
      await retry({ runId: id });
      toast("Retrying. It sends only what's missing.");
    } catch (e) {
      setFailure(toFailure(e));
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="stack">
      <FailureAlert failure={failure} />
      <Toolbar />
      {data === undefined ? <RowSkeletons /> : data.items.length === 0 ? <Panel title="No failed runs">Every automation run has been delivered or is still being retried.</Panel> : (
        <>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Run</th><th>For</th><th className="num">Attempts</th><th className="num">Last attempt</th><th>Error</th><th></th></tr></thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r._id}>
                    <td><Badge kind="failed" /> {KIND_TEXT[r.kind]}{r.event ? <div className="sub">{r.event}</div> : r.runDay ? <div className="sub">{r.runDay}</div> : null}</td>
                    <td><Who p={r.recipient} />{r.missing.length ? <div className="sub">Missing: {r.missing.join(", ")}</div> : null}</td>
                    <td className="num">{r.attempts}</td>
                    <td className="num">{r.lastAttemptAt ? fmtInstant(r.lastAttemptAt) : "—"}</td>
                    <td className="wrapcell sub">{r.lastError ?? "—"}</td>
                    <td><Button small loading={busy === r._id} onClick={() => void doRetry(r._id)}>Retry</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ShowMore shown={data.items.length} hasMore={data.hasMore} onMore={more} noun="runs" />
        </>
      )}
    </div>
  );
}

// ---- Neighbors ------------------------------------------------------------------------------

function Neighbors() {
  const { batches, more } = useBatches();
  const data = useQuery(api.admin.neighbors, { batches });
  const setTrusted = useMutation(api.admin.setTrustedLender);
  const block = useMutation(api.admin.blockNeighbor);
  const unblock = useMutation(api.admin.unblockNeighbor);
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [target, setTarget] = useState<{ id: Id<"accounts">; name: string } | null>(null);
  const [reason, setReason] = useState("");
  const [dialogFailure, setDialogFailure] = useState<Failure | null>(null);

  const run = async (id: string, fn: () => Promise<string>) => {
    setBusy(id);
    setFailure(null);
    try {
      toast(await fn());
    } catch (e) {
      setFailure(toFailure(e));
    } finally {
      setBusy(null);
    }
  };
  const doBlock = async () => {
    if (!target) return;
    setBusy(target.id);
    setDialogFailure(null);
    try {
      const r = await block({ accountId: target.id, reason });
      toast(`${r.displayName} is blocked. Their listings are off the board and their pending requests were cancelled.`);
      setTarget(null);
      setReason("");
    } catch (e) {
      setDialogFailure(toFailure(e));
    } finally {
      setBusy(null);
    }
  };

  const errors = dialogFailure?.kind === "invalid" ? fieldMap(dialogFailure.fields) : {};
  return (
    <div className="stack">
      <FailureAlert failure={failure} />
      <Toolbar />
      {data === undefined ? <RowSkeletons /> : data.items.length === 0 ? <Panel title="No Neighbors yet">Neighbors appear here after they first sign in.</Panel> : (
        <>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Neighbor</th><th>Status</th><th>Trusted Lender</th><th className="num">Joined</th><th></th></tr></thead>
              <tbody>
                {data.items.map((n) => (
                  <tr key={n._id}>
                    <td><Who p={n} /></td>
                    <td>
                      {n.status === "blocked" ? <Badge kind="blocked" /> : <span className="muted">Active</span>}
                      {n.blockReason ? <div className="sub" title={n.blockReason}>“{n.blockReason.slice(0, 40)}{n.blockReason.length > 40 ? "…" : ""}”</div> : null}
                    </td>
                    <td>
                      <label className="check">
                        <input type="checkbox" checked={n.trustedLender} disabled={busy === n._id}
                          onChange={(e) => {
                            // Read the choice now: the controlled box snaps back until the server answers.
                            const trusted = e.target.checked;
                            void run(n._id, async () => {
                              const r = await setTrusted({ accountId: n._id, trusted });
                              return trusted ? `${r.displayName} is now a Trusted Lender.` : `${r.displayName} is no longer a Trusted Lender.`;
                            });
                          }} />
                        <span className="visually-hidden">Trusted Lender: {n.displayName ?? n.email}</span>
                        {n.trustedLender ? <Badge kind="trusted" /> : <span className="muted small">No</span>}
                      </label>
                    </td>
                    <td className="num">{fmtInstant(n._creationTime)}</td>
                    <td>
                      {n.status === "blocked" ? (
                        <Button small loading={busy === n._id} onClick={() => void run(n._id, async () => `${(await unblock({ accountId: n._id })).displayName} is unblocked.`)}>Unblock</Button>
                      ) : (
                        <Button small variant="danger" onClick={() => setTarget({ id: n._id, name: n.displayName ?? n.email })}>Block</Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ShowMore shown={data.items.length} hasMore={data.hasMore} onMore={more} noun="Neighbors" />
        </>
      )}
      <ConfirmDialog
        open={target !== null}
        title={`Block ${target?.name}?`}
        keepLabel="Don't block"
        confirmLabel="Yes, block Neighbor"
        confirmLoadingLabel="Blocking…"
        busy={busy === target?.id}
        onConfirm={() => void doBlock()}
        onClose={() => { setTarget(null); setReason(""); setDialogFailure(null); }}
        error={<FailureAlert failure={dialogFailure} />}
      >
        <p>Their listings come off the board, and every Pending request they sent or received is cancelled for good. The other Neighbors are emailed without naming anyone. They keep their Active loans.</p>
        <TextField spec="blockReason" label="Block reason" hint="Only Admins will see it." value={reason} onChange={setReason} multiline error={errors.reason} />
      </ConfirmDialog>
    </div>
  );
}

// ---- Admins and invitations -------------------------------------------------------------------

const INV_BADGE: Record<string, BadgeKind> = { pending: "pending", accepted: "accepted", expired: "expired", cancelled: "cancelled", released: "released" };

function Admins() {
  const admins = useQuery(api.admin.admins, {});
  const { batches, more } = useBatches();
  const invitations = useQuery(api.admin.invitations, { batches });
  const deactivate = useMutation(api.admin.deactivateAdmin);
  const reactivate = useMutation(api.admin.reactivateAdmin);
  const cancelInv = useMutation(api.admin.cancelInvitation);
  const releaseInv = useMutation(api.admin.releaseInvitation);
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [confirm, setConfirm] = useState<null | { kind: "deactivate" | "cancel" | "release"; id: string; label: string }>(null);
  const [dialogFailure, setDialogFailure] = useState<Failure | null>(null);

  const doConfirm = async () => {
    if (!confirm) return;
    setBusy(confirm.id);
    setDialogFailure(null);
    try {
      if (confirm.kind === "deactivate") await deactivate({ accountId: confirm.id as Id<"accounts"> });
      if (confirm.kind === "cancel") await cancelInv({ invitationId: confirm.id as Id<"adminInvitations"> });
      if (confirm.kind === "release") await releaseInv({ invitationId: confirm.id as Id<"adminInvitations"> });
      toast(confirm.kind === "deactivate" ? `${confirm.label} is deactivated.` : confirm.kind === "cancel" ? `Invitation to ${confirm.label} cancelled.` : `${confirm.label} released. They can be invited again or sign in as a Neighbor.`);
      setConfirm(null);
    } catch (e) {
      setDialogFailure(toFailure(e));
    } finally {
      setBusy(null);
    }
  };

  const doReactivate = async (id: Id<"accounts">) => {
    setBusy(id);
    setFailure(null);
    try {
      toast(`${(await reactivate({ accountId: id })).displayName} is active again.`);
    } catch (e) {
      setFailure(toFailure(e));
    } finally {
      setBusy(null);
    }
  };

  const DIALOG: Record<"deactivate" | "cancel" | "release", { title: string; body: string; yes: string; keep: string }> = {
    deactivate: { title: `Deactivate ${confirm?.label}?`, body: "They lose access to LendLoop straight away. Another Admin can reactivate them later.", yes: "Yes, deactivate Admin", keep: "Keep Admin" },
    cancel: { title: `Cancel the invitation to ${confirm?.label}?`, body: "They won't be able to accept it. You can't undo this, but you can release the email and invite them again.", yes: "Yes, cancel invitation", keep: "Keep invitation" },
    release: { title: `Release ${confirm?.label}?`, body: "The email is free again: it can be invited, or it signs in as a Neighbor next time.", yes: "Yes, release", keep: "Don't release" },
  };

  return (
    <div className="stack">
      <FailureAlert failure={failure} />
      <InviteForm />
      <section aria-labelledby="admins-h" className="stack-sm">
        <h2 id="admins-h" className="h2">Admins</h2>
        {admins === undefined ? <RowSkeletons n={2} /> : (
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Admin</th><th>Status</th><th className="num">Since</th><th></th></tr></thead>
              <tbody>
                {admins.items.map((a) => (
                  <tr key={a._id}>
                    <td><Who p={a} />{a.isYou ? <div className="sub">You</div> : null}</td>
                    <td>{a.status === "deactivated" ? <Badge kind="deactivated" /> : <span className="muted">Active</span>}</td>
                    <td className="num">{fmtInstant(a._creationTime)}</td>
                    <td>
                      {a.isYou ? null : a.status === "deactivated" ? (
                        <Button small loading={busy === a._id} onClick={() => void doReactivate(a._id)}>Reactivate</Button>
                      ) : (
                        <Button small variant="danger" onClick={() => setConfirm({ kind: "deactivate", id: a._id, label: a.displayName ?? a.email })}>Deactivate</Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section aria-labelledby="inv-h" className="stack-sm">
        <h2 id="inv-h" className="h2">Invitations</h2>
        {invitations === undefined ? <RowSkeletons n={2} /> : invitations.items.length === 0 ? <Panel title="No invitations yet">Invite someone above to make them an Admin.</Panel> : (
          <>
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>Email</th><th>Status</th><th>Email sent</th><th className="num">Sent</th><th className="num">Expires</th><th></th></tr></thead>
                <tbody>
                  {invitations.items.map((i) => (
                    <tr key={i._id}>
                      <td className="who">{i.email}<div className="sub">by {i.sentBy?.displayName ?? "an Admin"}</div></td>
                      <td><Badge kind={INV_BADGE[i.status] ?? "pending"} /></td>
                      <td>{i.emailStatus === "sent" ? <Badge kind="sent" /> : i.emailStatus === "failed" ? <Badge kind="failed" /> : i.emailStatus === "sending" ? <Badge kind="sending" /> : "—"}</td>
                      <td className="num">{fmtInstant(i.sentAt)}</td>
                      <td className="num">{fmtInstant(i.expiresAt)}</td>
                      <td>
                        {i.actions.cancel ? <Button small variant="danger" onClick={() => setConfirm({ kind: "cancel", id: i._id, label: i.email })}>Cancel invitation</Button> : null}
                        {i.actions.release ? <Button small onClick={() => setConfirm({ kind: "release", id: i._id, label: i.email })}>Release</Button> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ShowMore shown={invitations.items.length} hasMore={invitations.hasMore} onMore={more} noun="invitations" />
          </>
        )}
      </section>
      <ConfirmDialog
        open={confirm !== null}
        title={confirm ? DIALOG[confirm.kind].title : ""}
        keepLabel={confirm ? DIALOG[confirm.kind].keep : "Keep"}
        confirmLabel={confirm ? DIALOG[confirm.kind].yes : "Yes"}
        danger={confirm?.kind !== "release"}
        busy={busy === confirm?.id}
        onConfirm={() => void doConfirm()}
        onClose={() => { setConfirm(null); setDialogFailure(null); }}
        error={<FailureAlert failure={dialogFailure} />}
      >
        <p>{confirm ? DIALOG[confirm.kind].body : null}</p>
      </ConfirmDialog>
    </div>
  );
}

function InviteForm() {
  const invite = useMutation(api.admin.invite);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFailure(null);
    setSent(null);
    try {
      const r = await invite({ email });
      setSent(`Invitation sent to ${r.email}\nWe're emailing them a sign-in link. It expires in 7 days.`);
      setEmail("");
    } catch (err) {
      setFailure(toFailure(err));
    } finally {
      setBusy(false);
    }
  };
  const errors = failure?.kind === "invalid" ? fieldMap(failure.fields) : {};
  return (
    <form className="card-box form" onSubmit={(e) => void submit(e)} noValidate aria-labelledby="invite-h">
      <h2 id="invite-h" className="h2">Invite an Admin</h2>
      <FailureAlert failure={failure} />
      <Flash text={sent} />
      <TextField label="Email" type="email" autoComplete="off" value={email} onChange={setEmail} error={errors.email}
        hint="They become an Admin the first time they sign in with this email, within 7 days." />
      <div><Button type="submit" variant="primary" loading={busy} loadingText="Sending…">Send invitation</Button></div>
      <p className="muted xsmall">A Neighbor&apos;s email can&apos;t be invited. <Link href="/admin?section=neighbors">See Neighbors</Link></p>
    </form>
  );
}
