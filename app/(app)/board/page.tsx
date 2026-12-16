"use client";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import { CATEGORIES, CATEGORY_LABELS, type Category } from "../../../convex/lib/constants";
import { ListingCard } from "../../../components/listing";
import { ForRole, useMe } from "../../../components/shell";
import { CardSkeletons, Panel, ShowMore } from "../../../components/ui";
import { useBatches } from "../../../lib/hooks";

export default function BoardPage() {
  return <ForRole role="member"><Board /></ForRole>;
}

function Board() {
  const me = useMe();
  const [category, setCategory] = useState<Category | null>(null);
  const { batches, more, reset } = useBatches();
  const data = useQuery(api.board.list, { batches, category: category ?? undefined });
  const pick = (c: Category | null) => { setCategory(c); reset(); };

  return (
    <main id="main" className="wrap page">
      <div className="page-head">
        <div>
          <h1>Board</h1>
          <p>Tools your Neighbors lend. Trusted Lenders&apos; tools come first.</p>
        </div>
      </div>
      <div className="filterbar" role="group" aria-label="Category" style={{ marginBottom: 16 }}>
        <button className="filter" aria-pressed={category === null} onClick={() => pick(null)}>All</button>
        {CATEGORIES.map((c) => (
          <button key={c} className="filter" aria-pressed={category === c} onClick={() => pick(c)}>{CATEGORY_LABELS[c]}</button>
        ))}
      </div>
      {data === undefined ? (
        <CardSkeletons />
      ) : data.items.length === 0 ? (
        category ? (
          <Panel title={`No ${CATEGORY_LABELS[category].toLowerCase()} on the board`} action={<button className="btn btn-secondary" onClick={() => pick(null)}>Show all</button>}>
            Nothing in this category right now.
          </Panel>
        ) : (
          <Panel title="The board is empty" action={me.state === "activeNeighbor" ? <Link className="btn btn-primary" href="/my-listings/new">List a tool</Link> : undefined}>
            No one has listed a tool yet.{me.state === "activeNeighbor" ? " Be the first." : ""}
          </Panel>
        )
      ) : (
        <>
          <div className="listing-grid">
            {data.items.map((l) => <ListingCard key={l._id} l={l} href={`/listings/${l._id}`} />)}
          </div>
          <ShowMore shown={data.items.length} hasMore={data.hasMore} onMore={more} noun="listings" />
        </>
      )}
    </main>
  );
}
