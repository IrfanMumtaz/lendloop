<!--
OWNER: Knowledge Base Writer (only)
This file is a SINGLETON — this topic lives here and nowhere else. Feature
docs must link to specific sections here, never restate this content.
The Senior Developer, Automated QA and PO Tester run tests from what this file
says, and a person runs them by hand from "Run it yourself". Every test level
has a row, or N/A with the reason. With several repositories, give each
repository its own rows and name it.
-->

# Pattern: Testing

## When to use
Every change to the product's code. One repository: `/home/irfan/www/lendloop`.

Every command runs through Docker Compose, from the repository root. The npm scripts and Compose services named here are created at scaffold (the scaffold's checklist is this file). Two Compose projects:
- `lendloop`: the dev and demo stack (`.env`).
- `lendloop-test`: an isolated stack for system and end-to-end tests (`.env.test`), with its own volumes and host ports.

Tests never touch the `lendloop` stack's data.

## Test levels
Every test's name starts with its scenario ID (`FLD-03 refuses a display name of only spaces`).

| Level | Tool | Location | Needs running | Run the level | Run one scenario |
|---|---|---|---|---|---|
| Field-level (`FLD-`) | Vitest (project `field`) | `tests/field/` | Nothing (the `web` image only) | `docker compose run --rm web npm run test:field` | `docker compose run --rm web npm run test:field -- -t "FLD-03"` |
| Unit (`UNIT-`) | Vitest (project `unit`) | `tests/unit/` | Nothing | `docker compose run --rm web npm run test:unit` | `docker compose run --rm web npm run test:unit -- -t "UNIT-03"` |
| Integration (`INT-`) | Vitest + `convex-test` (project `integration`, edge-runtime environment) | `tests/integration/` | Nothing (in-memory Convex; `fetch` to n8n and Cloudinary stubbed) | `docker compose run --rm web npm run test:int` | `docker compose run --rm web npm run test:int -- -t "INT-03"` |
| System (`SYS-`) | Vitest (project `system`) calling the running services: signed calls to n8n and Convex HTTP, Mailpit API, Cloudinary test folder | `tests/system/` | `lendloop-test` stack up, functions pushed, workflows imported; Cloudinary credentials | `docker compose -p lendloop-test --env-file .env.test run --rm web npm run test:sys` | `docker compose -p lendloop-test --env-file .env.test run --rm web npm run test:sys -- -t "SYS-03"` |
| End-to-end (`E2E-`) | Playwright + `@clerk/testing` (Chromium; projects: desktop and phone viewport × timezones `Asia/Karachi` (UTC+5) and `America/New_York`) | `tests/e2e/` | `lendloop-test` stack up as for System; Clerk dev instance (internet) | `docker compose -p lendloop-test --env-file .env.test --profile test run --rm e2e npm run test:e2e` | `docker compose -p lendloop-test --env-file .env.test --profile test run --rm e2e npm run test:e2e -- --grep "E2E-03"` |
| UAT (`UAT-`) | Manual, by the PO Tester, in a browser, with Mailpit UI, Convex dashboard and n8n UI | Steps in each feature's `test-scenarios.md` | `lendloop` stack up (§Run it yourself) | Follow every `UAT-` scenario in order | Follow the one `UAT-` scenario |
| Lint and type check | ESLint (Next.js + typescript-eslint, plus the local-time ban in `patterns/date-time.md`), `tsc --noEmit` for the app and `convex/` | — | Nothing | `docker compose run --rm web npm run lint && docker compose run --rm web npm run typecheck` | — |

## What each change must include
| Change | Required tests |
|---|---|
| New or changed field limit or normalization | FLD for each limit edge (min − 1, min, max, max + 1, only spaces) |
| Pure helper (dates, signing, rule helpers, validators) | UNIT, including the UTC boundary cases |
| Public Convex function | INT: allowed caller succeeds; each refused caller state from `patterns/auth-patterns.md` §3 gets the right rule; each state rule refusal; nothing changes on refusal |
| Function that creates notifications | INT: one run per BR-34 recipient with the right key; no run on refusal |
| Paginated query | INT: order, batch size, no leaked fields (public: no display name; Neighbor: no emails) |
| Automation endpoint or workflow | INT for the Convex side (signature, idempotent repeat, unknown run); SYS for the round trip: exactly one email in Mailpit and one log entry, and a retry delivers only the missing part |
| Workflow export | SYS: no secret value from `.env.test` appears in `n8n/workflows/*.json` (BR-39) |
| Photo handling | SYS against the Cloudinary test folder: fourth photo, over 2 MB and wrong format refused and deleted |
| New screen or user flow | E2E for the main path and one refusal, in both timezones and both viewports |
| Feature acceptance | UAT scenarios from `test-scenarios.md` |

## Test data and outside services
- **Test data:**
  - Factories in `tests/factories/` build Accounts, listings, requests and loans.
  - INT inserts through `convex-test`'s `t.run`.
  - SYS and E2E seed through `internal` test functions in `convex/testing.ts`, run with `npx convex run` against the test stack only. They refuse to run unless the Convex env var `LENDLOOP_TEST_STACK=true`, which is set only in `.env.test`.
- **Accounts:**
  - Clerk dev-instance test emails (`<name>+clerk_test@example.com`, verification code `424242`).
  - E2E signs in with `@clerk/testing` testing tokens.
  - The test stack's `SEED_ADMIN_EMAIL` is a `+clerk_test` address.
- **Outside services:**

  | Level | n8n | Cloudinary | Email |
  |---|---|---|---|
  | INT | Stubbed `fetch` | Stubbed `fetch` | None |
  | SYS, E2E | Real (test stack) | Real, test folder (`CLOUDINARY_FOLDER` in `.env.test`) | Mailpit (test stack), read through its API (`/api/v1/messages`) |

  Tests delete the Cloudinary files they upload, and clear Mailpit before each test file.
- **Time:**
  - INT uses Vitest fake timers with `convex-test`'s scheduled-function helpers (retries, attempt timeout).
  - SYS and E2E never change the server clock. Seeds use dates relative to the real UTC today, through test functions that bypass BR-25.
  - SYS triggers the daily overdue run through the signed `overdue-reminder` webhook (`dailyRun` mode) instead of waiting for 14:00 UTC.
  - `.env.test` shortens `RETRY_DELAYS_SECONDS` (e.g. `2,4,6`) and `ATTEMPT_TIMEOUT_SECONDS` (e.g. `5`).
  - E2E runs each test in two browser timezones (UTC+5, UTC−5) to prove date ranges don't shift.

## Run it yourself
From the repository root. Set up once, run in order, then stop what you started.

```
# once
cp .env.example .env                                   # fill Clerk + Cloudinary keys, generate both signing secrets
cp .env.example .env.test                              # same, plus the test values in .env.example's comments
docker compose build
docker compose run --rm web npm ci
docker compose up -d convex-backend
docker compose exec convex-backend ./generate_admin_key.sh          # paste into .env as CONVEX_SELF_HOSTED_ADMIN_KEY
docker compose -p lendloop-test --env-file .env.test up -d convex-backend
docker compose -p lendloop-test --env-file .env.test exec convex-backend ./generate_admin_key.sh   # into .env.test

# levels that need nothing running
docker compose run --rm web npm run lint
docker compose run --rm web npm run typecheck
docker compose run --rm web npm run test:field
docker compose run --rm web npm run test:unit
docker compose run --rm web npm run test:int

# start the test stack
docker compose -p lendloop-test --env-file .env.test up -d
docker compose -p lendloop-test --env-file .env.test run --rm web npm run convex:push     # functions + Convex env vars
docker compose -p lendloop-test --env-file .env.test run --rm n8n-setup                   # import workflows + credentials, activate

# levels that need the stack
docker compose -p lendloop-test --env-file .env.test run --rm web npm run test:sys
docker compose -p lendloop-test --env-file .env.test --profile test run --rm e2e npm run test:e2e

# stop the test stack (volumes removed)
docker compose -p lendloop-test --env-file .env.test down -v

# UAT / demo: the dev stack
docker compose up -d
docker compose run --rm web npm run convex:push
docker compose run --rm n8n-setup
# open the app, Mailpit, Convex dashboard and n8n (ports: patterns/configuration-and-secrets.md)
docker compose down
```

Nothing runs on the host but Docker. Node, npm and Playwright live in the `web` and `e2e` images. The `e2e` service uses host networking, so the browser reaches the test stack at the same `localhost` URLs the app was built with.

## Minimal example
```ts
// tests/integration/requests.approve.test.ts
test("INT-07 refuses approval that overlaps an Active loan (BR-28)", async () => {
  const t = convexTest(schema);
  const { lender, request } = await seedOverlap(t);            // tests/factories
  await expect(t.withIdentity(lender.identity).mutation(api.requests.approve, { requestId: request._id }))
    .rejects.toMatchObject({ data: { kind: "refusal", rule: "BR-28" } });
  expect(await t.run(ctx => ctx.db.query("automationRuns").collect())).toHaveLength(0);
});
```
