// Cloudinary calls from Convex actions (architecture/system-overview.md, flow 10).
// The API secret lives only here, in the Convex environment (BR-39).
import { config } from "./config";
import { MAX_PHOTO_BYTES, PHOTO_FORMATS } from "./constants";

const enc = new TextEncoder();

async function sha1Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-1", enc.encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Cloudinary's request signature: sorted params joined with &, then the API secret, SHA-1. */
export async function cloudinarySignature(params: Record<string, string | number>, apiSecret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return await sha1Hex(toSign + apiSecret);
}

export async function signedUploadParams(nowMs: number) {
  const c = config.cloudinary();
  const publicId = `${c.folder}/${crypto.randomUUID()}`;
  const timestamp = Math.floor(nowMs / 1000);
  const params = { public_id: publicId, timestamp, upload_preset: c.uploadPreset };
  const signature = await cloudinarySignature(params, c.apiSecret);
  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${c.cloudName}/image/upload`,
    fields: {
      api_key: c.apiKey,
      public_id: publicId,
      timestamp: String(timestamp),
      upload_preset: c.uploadPreset,
      signature,
    },
    publicId,
  };
}

const basicAuth = () => {
  const c = config.cloudinary();
  return "Basic " + btoa(`${c.apiKey}:${c.apiSecret}`);
};

export type PhotoCheck =
  | { ok: true }
  | { ok: false; reason: "notFound" | "format" | "size" | "folder"; detail?: string };

/** Re-checks one uploaded photo through the Admin API: the only enforcement of BR-17. */
export async function checkPhoto(publicId: string): Promise<PhotoCheck> {
  const c = config.cloudinary();
  if (!publicId.startsWith(`${c.folder}/`)) return { ok: false, reason: "folder" };
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${c.cloudName}/resources/image/upload/${encodeURIComponent(publicId).replace(/%2F/g, "/")}`,
    { headers: { Authorization: basicAuth() } },
  );
  if (res.status === 404) return { ok: false, reason: "notFound" };
  if (!res.ok) throw new Error(`Cloudinary Admin API returned ${res.status}`);
  const info = (await res.json()) as { format?: string; bytes?: number };
  const format = (info.format ?? "").toLowerCase();
  if (!(PHOTO_FORMATS as readonly string[]).includes(format)) return { ok: false, reason: "format", detail: format };
  if ((info.bytes ?? Infinity) > MAX_PHOTO_BYTES) return { ok: false, reason: "size" };
  return { ok: true };
}

/** Deletes photo files (refused uploads, and photos of deleted or removed listings). */
export async function deletePhotos(publicIds: string[]): Promise<void> {
  if (publicIds.length === 0) return;
  const c = config.cloudinary();
  const qs = publicIds.map((id) => `public_ids[]=${encodeURIComponent(id)}`).join("&");
  const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloudName}/resources/image/upload?${qs}`, {
    method: "DELETE",
    headers: { Authorization: basicAuth() },
  });
  if (!res.ok) throw new Error(`Cloudinary delete returned ${res.status}`);
}
