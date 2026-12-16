"use client";
// Listing card (DS, Cards) and the listing form with the photo uploader (ui-patterns §5).
import { useAction } from "convex/react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../convex/_generated/api";
import {
  CATEGORIES, CATEGORY_LABELS, CONDITIONS, CONDITION_LABELS, MAX_PHOTOS, MAX_PHOTO_BYTES, PHOTO_MIME_TYPES,
  type Category, type Condition,
} from "../convex/lib/constants";
import { checkText } from "../convex/lib/validation";
import { fieldMap, toFailure, type Failure } from "../lib/errors";
import * as I from "./icons";
import { Badge, Button, FailureAlert, SelectField, TextField } from "./ui";

export const categoryLabel = (c: string) => CATEGORY_LABELS[c as Category] ?? c;
export const conditionLabel = (c: string) => CONDITION_LABELS[c as Condition] ?? c;

export type CardListing = {
  _id: string;
  name: string;
  category: string;
  condition?: string;
  photoUrl: string | null;
  availability: "available" | "onLoan";
  trusted?: boolean;
  lenderName?: string;
};

export function ListingCard({ l, href }: { l: CardListing; href?: string }) {
  const body = (
    <>
      <div className="thumb">
        {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary URL, no optimizer (next.config) */}
        {l.photoUrl ? <img src={l.photoUrl} alt="" loading="lazy" /> : <I.Tool size={40} weight={1.4} />}
      </div>
      <div className="body">
        <div className="name">{l.name}</div>
        <div className="meta">
          <span>{categoryLabel(l.category)}</span>
          {l.condition ? <><span className="dot-sep" aria-hidden="true" /><span>{conditionLabel(l.condition)}</span></> : null}
        </div>
        {l.lenderName ? <div className="meta">Lent by {l.lenderName}</div> : null}
        <div className="foot">
          <Badge kind={l.availability} />
          {l.trusted ? <Badge kind="trustedShort" /> : null}
        </div>
      </div>
    </>
  );
  return href ? <Link className="listing" href={href}>{body}</Link> : <div className="listing">{body}</div>;
}

// ---- Listing form ------------------------------------------------------------------------------

type Photo =
  | { key: string; status: "ready"; publicId: string; url: string }
  | { key: string; status: "uploading"; preview: string }
  | { key: string; status: "bad"; message: string; preview?: string };

export type ListingValues = { name: string; category: Category | ""; condition: Condition | ""; description: string; photoIds: string[] };

export function ListingForm({
  initial, initialPhotoUrls, submitLabel, submitting, onSubmit, failure, onCancelHref,
}: {
  initial: ListingValues;
  initialPhotoUrls: string[];
  submitLabel: string;
  submitting: boolean;
  onSubmit: (v: ListingValues & { category: Category; condition: Condition }) => void;
  failure: Failure | null;
  onCancelHref: string;
}) {
  const [name, setName] = useState(initial.name);
  const [category, setCategory] = useState<Category | "">(initial.category);
  const [condition, setCondition] = useState<Condition | "">(initial.condition);
  const [description, setDescription] = useState(initial.description);
  const [photos, setPhotos] = useState<Photo[]>(
    initial.photoIds.map((id, i) => ({ key: id, status: "ready", publicId: id, url: initialPhotoUrls[i] ?? "" })),
  );
  const [submitted, setSubmitted] = useState(false);
  const [dirty, setDirty] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const signUpload = useAction(api.photos.signUpload);
  const formRef = useRef<HTMLFormElement>(null);

  // Warn on leaving with unsaved changes (ui-patterns §5): browser's own prompt.
  useEffect(() => {
    if (!dirty || submitting) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty, submitting]);

  const touch = <T,>(set: (v: T) => void) => (v: T) => { setDirty(true); set(v); };

  // Browser checks for convenience; the server decides (BR-3, BR-17).
  const local: Record<string, string> = {};
  for (const e of [checkText("listingName", name), checkText("description", description)]) if (e) local[e.field] = e.message;
  if (!category) local.category = "Choose a category.";
  if (!condition) local.condition = "Choose the tool's condition.";
  const server = failure?.kind === "invalid" ? fieldMap(failure.fields) : {};
  const errors = submitted ? { ...server, ...local } : {};

  const uploading = photos.some((p) => p.status === "uploading");

  async function addFiles(files: FileList | null) {
    if (!files) return;
    setDirty(true);
    const room = MAX_PHOTOS - photos.filter((p) => p.status !== "bad").length;
    for (const file of Array.from(files).slice(0, Math.max(0, room))) {
      const key = crypto.randomUUID();
      const preview = URL.createObjectURL(file);
      if (!(PHOTO_MIME_TYPES as readonly string[]).includes(file.type)) {
        setPhotos((p) => [...p, { key, status: "bad", preview, message: "Use a JPG, PNG or WebP photo. (BR-17)" }]);
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setPhotos((p) => [...p, { key, status: "bad", preview, message: "This photo is over 2 MB. Pick a smaller one. (BR-17)" }]);
        continue;
      }
      setPhotos((p) => [...p, { key, status: "uploading", preview }]);
      try {
        const signed = await signUpload({});
        const body = new FormData();
        for (const [k, v] of Object.entries(signed.fields)) body.append(k, v);
        body.append("file", file);
        const res = await fetch(signed.uploadUrl, { method: "POST", body });
        if (!res.ok) throw new Error(`upload ${res.status}`);
        const json = (await res.json()) as { secure_url: string };
        setPhotos((p) => p.map((x) => (x.key === key ? { key, status: "ready", publicId: signed.publicId, url: json.secure_url } : x)));
      } catch (e) {
        const f = toFailure(e);
        const message = f.kind === "refusal" ? `${f.message} (${f.rule})` : "This photo didn't upload. Remove it and try again.";
        setPhotos((p) => p.map((x) => (x.key === key ? { key, status: "bad", preview, message } : x)));
      }
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(local).length > 0 || uploading) {
      requestAnimationFrame(() => (formRef.current?.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus());
      return;
    }
    onSubmit({
      name, category: category as Category, condition: condition as Condition, description,
      photoIds: photos.flatMap((p) => (p.status === "ready" ? [p.publicId] : [])),
    });
  }

  const usable = photos.filter((p) => p.status !== "bad").length;

  return (
    <form ref={formRef} className="form" onSubmit={submit} noValidate>
      <FailureAlert failure={failure} />
      <TextField spec="listingName" label="Tool name" value={name} onChange={touch(setName)} error={errors.name} hint="What Neighbors will search the board for, like “Cordless drill”." />
      <SelectField label="Category" value={category} onChange={touch(setCategory)} placeholder="Choose a category"
        options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))} error={errors.category} />
      <SelectField label="Condition" value={condition} onChange={touch(setCondition)} placeholder="Choose a condition"
        options={CONDITIONS.map((c) => ({ value: c, label: CONDITION_LABELS[c] }))} error={errors.condition} />
      <TextField spec="description" label="Short description" value={description} onChange={touch(setDescription)} multiline error={errors.description} hint="What's included, and anything a borrower should know." />
      <fieldset className="field" style={{ maxWidth: "none" }}>
        <legend>Photos (optional)</legend>
        <div className="hint" id="photos-hint">Up to 3 photos, JPG, PNG or WebP, 2 MB each.</div>
        <div className="photos" style={{ marginTop: 8 }}>
          {photos.map((p, i) => (
            <div key={p.key} className="stack-sm" style={{ maxWidth: 150 }}>
              <div className={`photo${p.status === "uploading" ? " busy" : ""}${p.status === "bad" ? " bad" : ""}`} aria-busy={p.status === "uploading" || undefined}>
                {p.status === "ready" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.url} alt={`Photo ${i + 1}`} />
                ) : p.status === "uploading" ? "Uploading…" : <I.Photo size={22} weight={1.6} />}
                {p.status !== "uploading" ? (
                  <button type="button" className="remove" aria-label={`Remove photo ${i + 1}`}
                    onClick={() => { setDirty(true); setPhotos((ps) => ps.filter((x) => x.key !== p.key)); }}>
                    <I.Cross size={10} weight={3} />
                  </button>
                ) : null}
              </div>
              {p.status === "bad" ? <div className="error-text"><I.AlertCircle size={14} /><span>{p.message}</span></div> : null}
            </div>
          ))}
          {usable < MAX_PHOTOS ? (
            <button type="button" className="photo add" onClick={() => fileRef.current?.click()} aria-describedby="photos-hint">
              <I.Plus size={18} />Add
            </button>
          ) : null}
          <input ref={fileRef} type="file" accept={PHOTO_MIME_TYPES.join(",")} multiple hidden onChange={(e) => void addFiles(e.target.files)} />
        </div>
      </fieldset>
      <div className="row">
        <Button type="submit" variant="primary" loading={submitting || (submitted && uploading)} loadingText={uploading ? "Waiting for photos…" : "Saving…"}>
          {submitLabel}
        </Button>
        <Link className="btn btn-ghost" href={onCancelHref}>Cancel</Link>
      </div>
    </form>
  );
}
