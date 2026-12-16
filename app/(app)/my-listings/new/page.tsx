"use client";
import { useAction } from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";
import { ListingForm } from "../../../../components/listing";
import { ForRole, useFlash } from "../../../../components/shell";
import { toFailure, type Failure } from "../../../../lib/errors";

export default function NewListingPage() {
  return <ForRole role="neighbor"><NewListing /></ForRole>;
}

function NewListing() {
  const create = useAction(api.listings.create);
  const router = useRouter();
  const [, setFlash] = useFlash();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  return (
    <main id="main" className="wrap page">
      <div className="page-head"><div><h1>List a tool</h1><p>Neighbors will see it on the board and can ask to borrow it.</p></div></div>
      <ListingForm
        initial={{ name: "", category: "", condition: "", description: "", photoIds: [] }}
        initialPhotoUrls={[]}
        submitLabel="List tool"
        submitting={busy}
        failure={failure}
        onCancelHref="/my-listings"
        onSubmit={async (v) => {
          setBusy(true);
          setFailure(null);
          try {
            await create(v);
            setFlash(`${v.name.trim()} is on the board\nNeighbors can now ask to borrow it.`);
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
