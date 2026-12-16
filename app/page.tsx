"use client";
// Public page (BR-6): name, tagline, read-only listings, and sign-in. No display names, no Trusted
// badge, nothing about owners.
import { useQuery } from "convex/react";
import Link from "next/link";
import { api } from "../convex/_generated/api";
import { Wordmark } from "../components/icons";
import { ListingCard } from "../components/listing";
import { CardSkeletons, Panel } from "../components/ui";

export default function PublicPage() {
  const listings = useQuery(api.publicPage.listings, {});
  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <span className="wordmark"><Wordmark />LendLoop</span>
          <div className="right"><Link className="btn btn-primary btn-sm" href="/sign-in">Sign in</Link></div>
        </div>
      </header>
      <main id="main" className="wrap">
        <div className="public-hero">
          <h1>Borrow tools from your neighbors</h1>
          <p>LendLoop is a shared board of tools Neighbors are happy to lend. See what&apos;s here, then sign in to borrow one or list your own.</p>
          <Link className="btn btn-primary" href="/sign-in">Sign in to lend or borrow</Link>
        </div>
        <section className="block" aria-labelledby="on-board">
          <h2 id="on-board" className="h2">On the board</h2>
          {listings === undefined ? (
            <CardSkeletons />
          ) : listings.length === 0 ? (
            <Panel title="Nothing listed yet">When Neighbors list tools, they&apos;ll appear here.</Panel>
          ) : (
            <div className="listing-grid">{listings.map((l) => <ListingCard key={l._id} l={l} />)}</div>
          )}
        </section>
      </main>
      <footer className="footer"><div className="wrap">LendLoop · a neighborhood tool library</div></footer>
    </>
  );
}
