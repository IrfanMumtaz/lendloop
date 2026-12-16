// The only place the web app reads environment variables (patterns/configuration-and-secrets.md).
// NEXT_PUBLIC_* values are inlined into the browser bundle at build time.
export const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? "http://localhost:3210";
export const clerkPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
export const clerkConfigured = clerkPublishableKey.startsWith("pk_");
