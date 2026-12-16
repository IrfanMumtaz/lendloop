"use client";
// Signed-in shell: resolves the account once per session, routes on the caller's state
// (patterns/auth-patterns.md §2, ui-patterns §2 and §7), and draws the top and phone bars.
import { useAuth, useClerk } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { clerkConfigured } from "../lib/config";
import { fieldMap, toFailure, type Failure } from "../lib/errors";
import * as I from "./icons";
import { Alert, Button, FailureAlert, Initials, Panel, TextField } from "./ui";

export type Me = {
  state: "activeNeighbor" | "activeAdmin" | "blockedNeighbor";
  accountId: Id<"accounts">;
  displayName: string;
  incomingPendingCount: number;
};

const MeCtx = createContext<Me | null>(null);
export const useMe = (): Me => {
  const me = useContext(MeCtx);
  if (!me) throw new Error("useMe outside the signed-in shell");
  return me;
};

/** Pages say who they're for; others get the wrong-role panel (ui-patterns §7). */
export function ForRole({ role, children }: { role: "neighbor" | "admin" | "member"; children: ReactNode }) {
  const me = useMe();
  if (me.state === "blockedNeighbor") return <>{children}</>; // only /loans renders for them
  if (role === "admin" && me.state !== "activeAdmin")
    return (
      <main id="main" className="wrap page">
        <Panel icon={<I.Lock size={20} />} title="This page is for Admins" action={<Link className="btn btn-primary" href="/board">Go to the board</Link>}>
          You&apos;re signed in as a Neighbor. Admin pages are only for the people who run LendLoop.
        </Panel>
      </main>
    );
  if (role === "neighbor" && me.state !== "activeNeighbor")
    return (
      <main id="main" className="wrap page">
        <Panel icon={<I.Lock size={20} />} title="This page is for Neighbors" action={<Link className="btn btn-primary" href="/admin">Go to Admin</Link>}>
          Admins run LendLoop but don&apos;t lend or borrow, so they have no listings, requests or loans (BR-4).
        </Panel>
      </main>
    );
  return <>{children}</>;
}

export function AppShell({ children }: { children: ReactNode }) {
  if (!clerkConfigured)
    return (
      <main id="main" className="center-page">
        <Panel title="Sign-in isn't set up yet" action={<Link href="/">Back to the public page</Link>}>
          Add the Clerk keys to the env file, then restart the web app.
        </Panel>
      </main>
    );
  return <Gate>{children}</Gate>;
}

function Gate({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const resolve = useMutation(api.accounts.resolve);
  const [resolved, setResolved] = useState(false);
  const [resolveFailed, setResolveFailed] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const started = useRef(false);

  useEffect(() => {
    if (isLoaded && !isSignedIn) router.replace(`/sign-in?redirect_url=${encodeURIComponent(pathname)}`);
  }, [isLoaded, isSignedIn, router, pathname]);

  useEffect(() => {
    if (!isAuthenticated || started.current) return;
    started.current = true;
    resolve({})
      .then(() => setResolved(true))
      .catch(() => {
        setResolved(true); // `me` explains the state (e.g. an unverified email)
        setResolveFailed(true);
      });
  }, [isAuthenticated, resolve]);

  const me = useQuery(api.accounts.me, isAuthenticated && resolved ? {} : "skip");

  if (!isLoaded || isLoading || !isSignedIn || (isAuthenticated && !me)) return <ShellSkeleton />;
  if (!isAuthenticated)
    return <Restricted title="We couldn't sign you in" body="LendLoop couldn't confirm your sign-in. Sign out and sign in again." />;
  if (!me) return <ShellSkeleton />;

  switch (me.state) {
    case "unverified":
      return <Restricted title="Verify your email first" body="LendLoop needs a verified email address. Verify it with the link we sent when you signed up, then sign in again. (BR-3)" />;
    case "unresolved":
      return resolveFailed ? <Restricted title="We couldn't set up your account" body="Something went wrong on our side. Sign out and sign in again in a moment." /> : <ShellSkeleton />;
    case "noRole":
    case "lapsedInvitee":
      return <Restricted title="No access" body="This email doesn't have access to LendLoop. If you were invited to be an Admin, the invitation has expired or was cancelled; ask an Admin for a new one. (BR-12)" />;
    case "deactivatedAdmin":
      return <Restricted title="No access" body="Your Admin account has been deactivated. Another Admin can reactivate it. (BR-14)" />;
    case "visitor":
      return <ShellSkeleton />;
    case "needsDisplayName":
      return <DisplayNameStep isAdmin={me.account?.role === "admin"} />;
  }

  const value: Me = {
    state: me.state,
    accountId: me.account!._id,
    displayName: me.account!.displayName ?? "",
    incomingPendingCount: me.incomingPendingCount ?? 0,
  };

  if (me.state === "blockedNeighbor" && !pathname.startsWith("/loans"))
    return (
      <MeCtx.Provider value={value}>
        <TopBar me={value} />
        <main id="main" className="wrap page">
          <Panel icon={<I.Slashed size={20} />} title="Your account is blocked"
            action={<Link className="btn btn-primary" href="/loans">See your Active loans</Link>}>
            An Admin has blocked your account, so you can&apos;t list, request or borrow tools. You can still return or cancel the loans you&apos;re part of. (BR-45)
          </Panel>
        </main>
      </MeCtx.Provider>
    );

  return (
    <MeCtx.Provider value={value}>
      <TopBar me={value} />
      {children}
      <PhoneBar me={value} />
    </MeCtx.Provider>
  );
}

function ShellSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <header className="topbar"><div className="wrap"><span className="wordmark"><I.Wordmark />LendLoop</span></div></header>
      <main id="main" className="wrap page">
        <div className="sk" style={{ width: 200, height: 28, marginBottom: 24 }} />
        <div className="sk" style={{ width: "100%", height: 160 }} />
      </main>
    </div>
  );
}

function Restricted({ title, body }: { title: string; body: string }) {
  const { signOut } = useClerk();
  return (
    <>
      <header className="topbar"><div className="wrap"><span className="wordmark"><I.Wordmark />LendLoop</span></div></header>
      <main id="main" className="wrap page">
        <Panel icon={<I.Lock size={20} />} title={title} action={<Button variant="primary" onClick={() => signOut({ redirectUrl: "/" })}>Sign out</Button>}>
          {body}
        </Panel>
      </main>
    </>
  );
}

function navFor(me: Me) {
  if (me.state === "activeAdmin")
    return [
      { href: "/board", label: "Board", icon: <I.Grid size={20} /> },
      { href: "/admin", label: "Admin", icon: <I.Gear size={20} /> },
    ];
  if (me.state === "blockedNeighbor") return [{ href: "/loans", label: "Loans", icon: <I.Arrow size={20} /> }];
  return [
    { href: "/board", label: "Board", icon: <I.Grid size={20} /> },
    { href: "/my-listings", label: "My listings", short: "Listings", icon: <I.ListIcon size={20} /> },
    { href: "/requests", label: "Requests", icon: <I.Chat size={20} />, count: me.incomingPendingCount },
    { href: "/loans", label: "Loans", icon: <I.Arrow size={20} /> },
  ];
}

const isCurrent = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(href + "/") || (href === "/board" && pathname.startsWith("/listings/"));

function TopBar({ me }: { me: Me }) {
  const pathname = usePathname();
  return (
    <header className="topbar">
      <div className="wrap">
        <Link href={me.state === "activeAdmin" ? "/admin" : "/board"} className="wordmark"><I.Wordmark />LendLoop</Link>
        <nav className="nav" aria-label="Main">
          {navFor(me).map((n) => (
            <Link key={n.href} href={n.href} aria-current={isCurrent(pathname, n.href) ? "page" : undefined}>
              {n.label}
              {n.count ? <span className="count" aria-label={`${n.count} pending`}>{n.count}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="right">
          {me.state === "activeNeighbor" ? <Link className="btn btn-primary btn-sm" href="/my-listings/new">List a tool</Link> : null}
          <AccountMenu me={me} />
        </div>
      </div>
    </header>
  );
}

function PhoneBar({ me }: { me: Me }) {
  const pathname = usePathname();
  return (
    <nav className="phone-bar" aria-label="Main (phone)">
      {navFor(me).map((n) => (
        <Link key={n.href} href={n.href} aria-current={isCurrent(pathname, n.href) ? "page" : undefined}>
          {n.icon}
          {n.short ?? n.label}
          {n.count ? <span className="count" aria-label={`${n.count} pending`}>{n.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

function AccountMenu({ me }: { me: Me }) {
  const { signOut } = useClerk();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div ref={box} style={{ position: "relative" }}>
      <button ref={btn} className="avatar" aria-label="Your account" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((o) => !o)}>
        <Initials name={me.displayName} />
      </button>
      {open ? (
        <div className="menu" role="menu">
          <div className="menu-head">{me.displayName}</div>
          {me.state !== "blockedNeighbor" ? (
            <button role="menuitem" onClick={() => { setOpen(false); setEditing(true); }}>Edit display name</button>
          ) : null}
          <button role="menuitem" onClick={() => signOut({ redirectUrl: "/" })}>Sign out</button>
        </div>
      ) : null}
      {editing ? <EditNameDialog current={me.displayName} onClose={() => { setEditing(false); btn.current?.focus(); }} /> : null}
    </div>
  );
}

function EditNameDialog({ current, onClose }: { current: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const setName = useMutation(api.accounts.setDisplayName);
  const [name, setNameValue] = useState(current);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const errors = failure?.kind === "invalid" ? fieldMap(failure.fields) : {};
  const save = async () => {
    setBusy(true);
    try {
      await setName({ displayName: name });
      ref.current?.close();
      onClose();
    } catch (e) {
      setFailure(toFailure(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <dialog ref={ref} className="dialog" aria-labelledby="name-title" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void save(); }} noValidate>
        <div className="d-head"><h2 id="name-title">Edit display name</h2></div>
        <div className="d-body">
          <p>Neighbors see this name on your listings, requests and loans.</p>
          <TextField spec="displayName" label="Display name" value={name} onChange={setNameValue} error={errors.displayName} autoComplete="nickname" />
          <FailureAlert failure={failure} />
        </div>
        <div className="d-foot">
          <Button variant="ghost" onClick={() => { ref.current?.close(); }}>Keep name</Button>
          <Button type="submit" variant="primary" loading={busy} loadingText="Saving…">Save name</Button>
        </div>
      </form>
    </dialog>
  );
}

function DisplayNameStep({ isAdmin }: { isAdmin: boolean }) {
  const setName = useMutation(api.accounts.setDisplayName);
  const [name, setNameValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const errors = failure?.kind === "invalid" ? fieldMap(failure.fields) : {};

  const submit = async () => {
    setSubmitted(true);
    setBusy(true);
    setFailure(null);
    try {
      await setName({ displayName: name });
    } catch (e) {
      const f = toFailure(e);
      setFailure(f);
      if (f.kind === "invalid") inputRef.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <header className="topbar"><div className="wrap"><span className="wordmark"><I.Wordmark />LendLoop</span></div></header>
      <main id="main" className="wrap page">
        <div className="page-head">
          <div>
            <h1>Choose your display name</h1>
            <p>{isAdmin ? "Neighbors and other Admins see this name." : "Neighbors see this name on your listings, requests and loans. Your email stays private."}</p>
          </div>
        </div>
        <form className="form" onSubmit={(e) => { e.preventDefault(); void submit(); }} noValidate>
          <FailureAlert failure={failure} />
          <TextField spec="displayName" label="Display name" value={name} onChange={setNameValue}
            error={submitted ? errors.displayName : undefined} hint="2 to 40 characters, like “Sam K.”" autoComplete="nickname" inputRef={inputRef} />
          <div><Button type="submit" variant="primary" loading={busy} loadingText="Saving…">Continue</Button></div>
        </form>
      </main>
    </>
  );
}

/** One-off success message carried to the next page (ui-patterns §6, form submits). */
const FLASH_KEY = "lendloop:flash";
export function useFlash(): [string | null, (text: string) => void] {
  const [msg] = useState<string | null>(() => (typeof window === "undefined" ? null : sessionStorage.getItem(FLASH_KEY)));
  useEffect(() => {
    if (msg) sessionStorage.removeItem(FLASH_KEY);
  }, [msg]);
  return [msg, (text: string) => sessionStorage.setItem(FLASH_KEY, text)];
}

export function Flash({ text }: { text: string | null }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (text) ref.current?.focus(); }, [text]);
  if (!text) return null;
  const [title, ...rest] = text.split("\n");
  return <div style={{ marginBottom: 24 }}><Alert ref={ref} tone="success" role="status" title={title}>{rest.join(" ") || undefined}</Alert></div>;
}
