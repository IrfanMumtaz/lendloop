"use client";
import { useAction, useQuery } from "convex/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { ListingForm } from "../../../../../components/listing";
import { ForRole, useFlash } from "../../../../../components/shell";
import { Panel } from "../../../../../components/ui";
import { toFailure, type Failure } from "../../../../../lib/errors";

export default function EditListingPage() {
  return <ForRole role="neighbor"><EditListing /></ForRole>;
}

function EditListing() {
  const { id } = useParams<{ id: string }>();
  const listingId = id as Id<"listings">;
  const l = useQuery(api.listings.get, { listingId });
  const update = useAction(api.listings.update);
  const router = useRouter();
  const [, setFlash] = useFlash();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);

  if (l === undefined) return <main id="main" className="wrap page" aria-busy="true"><div className="sk" style={{ height: 320, maxWidth: 320 }} /></main>;
  if (l === null || !l.isOwner)
    return (
      <main id="main" className="wrap page">
        <Panel title="You can't edit this listing" action={<Link className="btn btn-primary" href="/my-listings">Go to My listings</Link>}>
          Only its lender can edit a listing, and only while it&apos;s on the board. (BR-19)
        </Panel>
      </main>
    );

  return (
    <main id="main" className="wrap page">
      <div className="page-head"><div><h1>Edit {l.name}</h1><p>Changes show on the board straight away.</p></div></div>
      <ListingForm
        initial={{ name: l.name, category: l.category, condition: l.condition, description: l.description, photoIds: l.photoIds }}
        initialPhotoUrls={l.photoUrls}
        submitLabel="Save changes"
        submitting={busy}
        failure={failure}
        onCancelHref="/my-listings"
        onSubmit={async (v) => {
          setBusy(true);
          setFailure(null);
          try {
            await update({ listingId, ...v });
            setFlash(`${v.name.trim()} saved`);
            router.push("/my-listings");
          } catch (e) {
            setFailure(toFailure(e));
            setBusy(false);
          }
        }}
      />
    </main>
  );
}
