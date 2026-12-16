"use client";
import { useQuery } from "convex/react";
import Link from "next/link";
import { api } from "../../../convex/_generated/api";
import * as I from "../../../components/icons";
import { categoryLabel, conditionLabel } from "../../../components/listing";
import { Flash, ForRole, useFlash } from "../../../components/shell";
import { Badge, Panel, RowSkeletons, ShowMore } from "../../../components/ui";
import { useBatches } from "../../../lib/hooks";

export default function MyListingsPage() {
  return <ForRole role="neighbor"><MyListings /></ForRole>;
}

function MyListings() {
  const { batches, more } = useBatches();
  const data = useQuery(api.listings.mine, { batches });
  const [flash] = useFlash();
  return (
    <main id="main" className="wrap page">
      <div className="page-head">
        <div><h1>My listings</h1><p>The tools you lend. Neighbors see them on the board.</p></div>
        <Link className="btn btn-primary hide-phone" href="/my-listings/new">List a tool</Link>
      </div>
      <Flash text={flash} />
      {data === undefined ? <RowSkeletons /> : data.items.length === 0 ? (
        <Panel icon={<I.Tool size={20} />} title="You haven't listed anything yet" action={<Link className="btn btn-primary" href="/my-listings/new">List a tool</Link>}>
          List a tool you&apos;re happy to lend, and Neighbors can ask to borrow it.
        </Panel>
      ) : (
        <>
          <ul className="list">
            {data.items.map((l) => (
              <li className="list-item" key={l._id}>
                <div className="lead">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {l.photoUrl ? <img className="thumb-sm" src={l.photoUrl} alt="" /> : <span className="thumb-sm"><I.Tool size={20} weight={1.6} /></span>}
                  <div>
                    <Link className="title" href={`/listings/${l._id}`} style={{ color: "inherit" }}>{l.name}</Link>
                    <div className="sub">
                      {categoryLabel(l.category)} · {conditionLabel(l.condition)}
                      {l.pendingRequests ? <> · <Link href="/requests">{l.pendingRequests} pending request{l.pendingRequests === 1 ? "" : "s"}</Link></> : null}
                    </div>
                  </div>
                </div>
                <div className="actions">
                  <Badge kind={l.availability} />
                  <Link className="btn btn-secondary btn-sm" href={`/my-listings/${l._id}/edit`}>Edit</Link>
                </div>
              </li>
            ))}
          </ul>
          <ShowMore shown={data.items.length} hasMore={data.hasMore} onMore={more} noun="listings" />
        </>
      )}
    </main>
  );
}
