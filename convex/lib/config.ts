// The only place Convex code reads environment variables (patterns/configuration-and-secrets.md).
declare const process: { env: Record<string, string | undefined> };

// Getters are lazy so a missing value fails the function that needs it, with a clear message.

function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") throw new Error(`Missing Convex environment variable ${name}`);
  return value;
}

const optional = (name: string, fallback: string): string => {
  const value = process.env[name];
  return value === undefined || value === "" ? fallback : value;
};

export const config = {
  seedAdminEmail: () => required("SEED_ADMIN_EMAIL").trim().toLowerCase(),
  invitationExpiryDays: () => Number(optional("INVITATION_EXPIRY_DAYS", "7")),
  appBaseUrl: () => required("APP_BASE_URL").replace(/\/$/, ""),
  n8nWebhookBaseUrl: () => required("N8N_WEBHOOK_BASE_URL").replace(/\/$/, ""),
  lendloopToN8nSecret: () => required("LENDLOOP_TO_N8N_SECRET"),
  n8nToLendloopSecret: () => required("N8N_TO_LENDLOOP_SECRET"),
  retryDelaysMs: () =>
    optional("RETRY_DELAYS_SECONDS", "60,300,900")
      .split(",")
      .map((s) => Number(s.trim()) * 1000),
  attemptTimeoutMs: () => Number(optional("ATTEMPT_TIMEOUT_SECONDS", "120")) * 1000,
  cloudinary: () => ({
    cloudName: required("CLOUDINARY_CLOUD_NAME"),
    apiKey: required("CLOUDINARY_API_KEY"),
    apiSecret: required("CLOUDINARY_API_SECRET"),
    uploadPreset: required("CLOUDINARY_UPLOAD_PRESET"),
    folder: required("CLOUDINARY_FOLDER"),
  }),
  cloudinaryCloudName: () => optional("CLOUDINARY_CLOUD_NAME", ""),
  isTestStack: () => process.env.LENDLOOP_TEST_STACK === "true",
};
