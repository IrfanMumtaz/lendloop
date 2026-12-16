// Tool photo uploads (flow 10): Convex signs the upload, the browser uploads straight to
// Cloudinary, and the listing functions re-check each photo before accepting it (BR-17).
import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { neighborAction } from "./lib/access";
import { deletePhotos, signedUploadParams } from "./lib/cloudinary";

export const signUpload = neighborAction({
  args: {},
  handler: async (ctx) => await signedUploadParams(ctx.now),
});

export const deleteFiles = internalAction({
  args: { publicIds: v.array(v.string()) },
  handler: async (_ctx, { publicIds }) => {
    try {
      await deletePhotos(publicIds);
    } catch (e) {
      console.error("photos.deleteFiles failed", { count: publicIds.length, error: String(e) });
    }
  },
});
