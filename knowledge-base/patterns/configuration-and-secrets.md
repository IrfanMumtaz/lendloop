<!--
OWNER: Knowledge Base Writer (only)
This file is a SINGLETON — this topic lives here and nowhere else. Feature
docs must link to specific sections here, never restate this content.
-->

# Pattern: Configuration and Secrets

## When to use
Any change that adds or reads a setting, secret, port or env file. Rule: BR-39. Where each value lives: `architecture/tech-stack.md`, Configuration and secrets.

## Convention
- **Env files:**
  - `.env` (dev and demo stack) and `.env.test` (test stack) are git-ignored.
  - `.env.example` is committed, with every name below, no values, and a comment per name.
  - Compose passes each service only the variables it needs.
- Code reads settings through one module per side: `convex/lib/config.ts` and the web app's `lib/config.ts`. Each fails fast on a missing value. Nothing reads `process.env` elsewhere.
- Convex env vars are set from the env file by `npm run convex:push`. n8n gets its variables from Compose and its SMTP credential from `n8n-setup` (`patterns/automation-workflows.md`).
- Secrets never appear in code, logs, error messages, exported workflows or test snapshots.

| Name | Where | Value / meaning |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | web | Clerk dev instance keys |
| `NEXT_PUBLIC_CONVEX_URL` | web | Browser-facing Convex URL, e.g. `http://localhost:3210` |
| `CONVEX_SELF_HOSTED_URL`, `CONVEX_SELF_HOSTED_ADMIN_KEY` | web (CLI) | Self-hosted backend URL and admin key, for `convex:push` and `convex run` |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex | Clerk issuer for `auth.config.ts` |
| `SEED_ADMIN_EMAIL` | Convex | BR-2 |
| `INVITATION_EXPIRY_DAYS` | Convex | `7` (BR-9) |
| `APP_BASE_URL` | Convex | Browser-facing app URL, for invitation links |
| `N8N_WEBHOOK_BASE_URL` | Convex | `http://n8n:5678/webhook` |
| `LENDLOOP_TO_N8N_SECRET` | Convex, n8n | Signs Convex → n8n (32+ random bytes, hex) |
| `N8N_TO_LENDLOOP_SECRET` | Convex, n8n | Signs n8n → Convex (32+ random bytes, hex) |
| `RETRY_DELAYS_SECONDS` | Convex | `60,300,900` (`.env.test`: shorter) |
| `ATTEMPT_TIMEOUT_SECONDS` | Convex | `120` (`.env.test`: shorter) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_PRESET` | Convex | Cloudinary account and signed preset |
| `CLOUDINARY_FOLDER` | Convex | Photos folder (`.env.test`: test folder) |
| `LENDLOOP_TEST_STACK` | Convex | `true` only in `.env.test`; enables `convex/testing.ts` |
| `CONVEX_HTTP_BASE_URL` | n8n | `http://convex-backend:3211` |
| `MAIL_FROM` | n8n | Sender address |
| `GENERIC_TIMEZONE`, `TZ` | n8n (`TZ` on every service) | `UTC` |
| `N8N_BLOCK_ENV_ACCESS_IN_NODE` | n8n | `false`, so workflows can read the two secrets as `$env` expressions |
| `NODE_FUNCTION_ALLOW_BUILTIN` | n8n | `crypto`, for signing in Code nodes |
| `INSTANCE_SECRET` | convex-backend | Self-hosted Convex instance secret |
| Host ports (`WEB_PORT`, `CONVEX_PORT`, `CONVEX_SITE_PORT`, `CONVEX_DASHBOARD_PORT`, `N8N_PORT`, `MAILPIT_UI_PORT`) | Compose | Dev defaults 3000, 3210, 3211, 6791, 5678, 8025. `.env.test` uses different ones so both stacks can run. |

## Minimal example
```ts
// convex/lib/config.ts
export const config = {
  retryDelaysMs: required("RETRY_DELAYS_SECONDS").split(",").map(s => Number(s) * 1000),
  seedAdminEmail: required("SEED_ADMIN_EMAIL").toLowerCase(),
};
```
