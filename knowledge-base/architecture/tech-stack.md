<!--
OWNER: Solution Architect (via Knowledge Base Writer)
SINGLETON — updated only when the stack actually changes, not per feature.
-->

# Architecture: Tech Stack

The stack is binding, from the project brief: Next.js (App Router), Clerk, Convex, n8n, TypeScript.

## Languages and frameworks
- Language: TypeScript, strict mode, for the web app and Convex functions.
- Web: Next.js, App Router, with React.
- Auth: Clerk (`@clerk/nextjs`), email sign-in only. Convex is connected through Convex's Clerk integration.
- Backend: Convex (`convex` package): queries, mutations, actions, HTTP actions, scheduler, crons (defined in UTC).
  - HMAC signing and the Cloudinary upload signature use Web Crypto in the default Convex runtime.
  - Convex actions call Cloudinary's APIs over HTTPS.
- Automation: n8n workflows, exported as JSON without secrets, in `n8n/workflows/`.
- Testing:
  - Vitest with `convex-test` for the field, unit, integration and system levels.
  - Playwright with `@clerk/testing` for end-to-end tests, on Chromium only.
  - ESLint and `tsc` for lint and type checks.
  - How to run each level: `patterns/testing.md`.
- Runtime: Node.js 24 LTS. Package manager: npm (`package-lock.json`).
- Versions: latest stable at scaffold, pinned by the lockfile. They are recorded here after scaffolding (TBD).

## Data stores
- Convex database (self-hosted backend): all product data (`architecture/data-model.md`). All dates and timestamps are UTC (`architecture/system-overview.md`, Time and timezone).
- Cloudinary: tool photo files, 0 to 3 per listing, JPEG/PNG/WebP, at most 2 MB each (BR-17, enforced by Convex's Admin API re-check). Original images are served from the public CDN under random public IDs.
- n8n's own database: workflow definitions, credentials and execution history only.
- Mailpit: captured emails only.

## Infrastructure and environments
- **Local Docker Compose only.** There is no hosted environment. Two Compose projects run from the same Compose file:

  | Project | Env file | Used for |
  |---|---|---|
  | `lendloop` | `.env` | Development, the demo, UAT, and the pipeline's build stage |
  | `lendloop-test` | `.env.test` | Automated system and end-to-end tests (pipeline QA). Has its own volumes and host ports, so it never touches `lendloop` data and both can run at once. |

- **Compose services:**
  - Long-running: Next.js dev server (`web`), self-hosted Convex backend (`convex-backend`), Convex dashboard, n8n, Mailpit.
  - `n8n-setup`: a one-off that imports the workflows from `n8n/workflows/` and creates the SMTP credential from env, then activates the workflows.
  - `e2e`: Compose profile `test`. Playwright in a pinned container, using host networking so the browser reaches the stack at the same `localhost` URLs.
  - Commands: `patterns/testing.md`. Ports: `patterns/configuration-and-secrets.md`.
- **Timezone:**
  - Every Compose service sets `TZ=UTC`.
  - n8n also sets `GENERIC_TIMEZONE=UTC`.
  - These are a safety net only. The rules are in `architecture/system-overview.md`, Time and timezone.
- **Cloud dependencies:** Clerk and Cloudinary. Neither account exists yet. Both are created at scaffold time: a Clerk application with a development instance, and a Cloudinary account on the free plan. Both Compose projects use them, so the stack needs internet access.
- **Cloudinary setup:**
  - a signed upload preset, used only as the signed-upload mechanism and for the target folder. It has no format or size limits; BR-17 is enforced by Convex.
  - a photos folder, and a test folder for pipeline tests;
  - strict transformations turned on.
- **Tests:**
  - Photo features and their tests need real Cloudinary credentials. Tests upload into the test folder and delete what they uploaded.
  - The `lendloop-test` stack sets the test-only values: shorter retry delays and attempt timeout, the test Cloudinary folder, a `+clerk_test` seed admin, and the flag that enables test seed functions.
- **Deploy:** start the `lendloop` Compose stack, push the Convex functions to the local backend, and run `n8n-setup`.
- **Email:** in this build every email lands in Mailpit. There is no sending domain or real provider.
- **CI/CD:** none yet. A git remote will be added later.

## Configuration and secrets (BR-39)
Variable names, env files and ports: `patterns/configuration-and-secrets.md`. Values live in git-ignored env files (`.env`, `.env.test`) or n8n credentials, never in the repo or in exported workflows. `.env.example`, committed, lists the names without values.

| Where | Holds |
|---|---|
| Web app environment | Clerk publishable key, Clerk secret key, browser-facing Convex URL; for the Convex CLI, the self-hosted backend URL and admin key |
| Convex environment | Clerk JWT issuer domain; seed admin email (BR-2); invitation expiry of 7 days (BR-9); n8n webhook base URL; signing secret for Convex → n8n; signing secret for n8n → Convex; retry delays (1, 5, 15 minutes); attempt timeout (2 minutes); app base URL (for invitation email links); Cloudinary cloud name, API key, API secret, upload preset name, and folder; the test-stack flag (`.env.test` only) |
| n8n environment / credentials | Both signing secrets, Convex HTTP base URL, sender address, `GENERIC_TIMEZONE=UTC`, the settings that let workflows read env secrets and use `crypto`; SMTP credential (Mailpit) created by `n8n-setup` |
| Compose | `TZ=UTC` on every service; self-hosted Convex instance secret; host ports for each project |

## Repositories
- One repository: the project folder `/home/irfan/www/lendloop`. It holds the code (not yet written) and `knowledge-base/`.
- Layout: a single package at the repo root.
  - `app/`: Next.js routes;
  - `convex/`: Convex functions and schema;
  - `n8n/workflows/`: exported workflows;
  - `tests/`: field, unit, integration, system and end-to-end tests, plus factories;
  - the Docker Compose file, `.env.example` and the git-ignored `.env` and `.env.test`, all at the root.
- Git: local repository. Development branch: `main`. No remote yet; one will be added later.

## External services and integrations
| Service | Used for |
|---|---|
| Clerk (cloud; created at scaffold) | Sign-in, sessions, verified email, JWT for Convex; test sign-in through `@clerk/testing` |
| Convex (self-hosted, in Compose) | Database, backend functions, HTTP endpoints for n8n, scheduler, crons |
| n8n (self-hosted, in Compose) | Request notification, overdue reminder and invitation email workflows; error workflow |
| Mailpit (in Compose) | Catching every email in this build; read by system tests through its API |
| Cloudinary (cloud, free plan; created at scaffold) | Tool photo signed upload, storage, public CDN delivery of originals, deletion |
