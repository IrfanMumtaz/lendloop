# LendLoop

**Borrow what you need. Lend what you don't.**

LendLoop is a neighborhood tool-lending board. Neighbors list tools they're happy to lend, send
borrow requests for a date range, and approve or decline requests on their own tools. An approved
request becomes a loan. Automated workflows email both sides when something changes, and send one
reminder for each overdue loan. Admins moderate the board.

It was built as an assessment project; LendLoop is a fictional company.

| Public page | Board (signed in) |
|---|---|
| ![Public page](docs/screenshots/home.png) | ![Board](docs/screenshots/board.png) |
| **Listing and borrow request** | **Admin: every loan, with automation activity** |
| ![Listing](docs/screenshots/listing.png) | ![Admin](docs/screenshots/admin.png) |

<p align="center"><img src="docs/screenshots/phone-board.png" alt="Board on a phone" width="280"></p>

## Quick start (with the `.env` and database you were sent)

You need only Docker with Compose v2, e.g. Docker Desktop. Ports 3000, 3210, 3211, 5678, 6791 and
8025 must be free.

1. Clone the repository and put the two files you were sent in its root folder:
   ```
   git clone https://github.com/IrfanMumtaz/lendloop.git && cd lendloop
   # copy .env and lendloop-db.zip here
   ```
2. Run the setup. It builds, starts every service, loads the database and sets up n8n:
   ```
   sh scripts/setup.sh lendloop-db.zip
   ```
   The first run takes a few minutes. Later, start and stop with `docker compose up -d` and
   `docker compose down`.
3. Open http://localhost:3000 and sign in with one of these test accounts. They use Clerk's test
   emails, so no real inbox is needed: enter the address, click Continue, then enter the code **424242**.

   | Account | Email | What to try |
   |---|---|---|
   | Admin | `e2e-admin+clerk_test@example.com` | Admin area: loans, requests, notification log, failed runs, Trusted Lenders, blocking |
   | Neighbor | `e2e-lender+clerk_test@example.com` | List a tool with photos, approve requests, mark loans returned |
   | Neighbor | `e2e-borrower+clerk_test@example.com` | Request a tool, cancel a request |

   You can also sign up with your own email. You become a Neighbor.
4. Every email the app sends (requests, reminders, invitations) shows up in Mailpit at
   http://localhost:8025. The workflows are at http://localhost:5678.

The database comes with sample Neighbors and their tools, loans (one of them overdue) and pending
requests, so there's something to look at right away. Running the end-to-end tests resets the
three test accounts' own listings and loans.

## What it does

- **Visitors** see every tool on the board and its availability, but no owner details.
- **Neighbors:**
  - list, edit and delete tools, with up to 3 photos;
  - request a tool for a date range;
  - approve or decline requests for their own tools;
  - mark a loan returned;
  - cancel a request or loan;
  - see all their loans, as lender or borrower.
- **Admins:**
  - remove listings;
  - see every loan, request and notification;
  - mark Trusted Lenders, whose tools come first;
  - block and unblock Neighbors;
  - retry failed automation runs;
  - invite and deactivate other Admins.
- **Automation (n8n):**
  - Request notifications and a daily overdue reminder go out as emails and as a logged in-app notification.
  - Every call between the app and n8n is signed (HMAC) in both directions.
  - Failed runs are retried 3 times, then shown to Admins, so nothing fails silently.
  - Retries never create duplicate records or reminders.
- **Dates:**
  - Everything is stored in UTC, and times show in the viewer's timezone.
  - A loan's date range is the same calendar days for everyone.

## How it's built

| Part | Technology | Role |
|---|---|---|
| Web app | Next.js 16 (App Router), React 19, TypeScript | All screens. Holds no business rules. |
| Auth | Clerk | Email sign-in only. Roles and statuses live in Convex, not Clerk. |
| Backend | Convex (self-hosted) | Data and all business logic. Every function checks role, status and ownership on the server. Also owns scheduling, crons and automation retries. |
| Automation | n8n (self-hosted) | The notification, overdue-reminder and invitation workflows, plus an error workflow. |
| Email | Mailpit | Catches every email locally. |
| Photos | Cloudinary | Signed uploads only. The server re-checks each file. |

Everything except Clerk and Cloudinary runs in one Docker Compose stack.

The project was written spec-first. `knowledge-base/` holds:
- the product docs, including 49 numbered business rules (`product/business-rules.md`, referenced in the code as `BR-n`);
- the architecture and data model;
- the conventions for API, errors, auth, dates and testing;
- the design system and UI patterns.

Start with `knowledge-base/product/overview.md` and `knowledge-base/architecture/system-overview.md`.

## Tests

| Level | Where | What it covers |
|---|---|---|
| Field | `tests/field` | Validation of every input |
| Unit | `tests/unit` | Request signing, UTC date maths |
| Integration | `tests/integration` | Convex functions: listings, requests, loans, admin, automation and retries |
| System | `tests/system` | The real n8n workflows against Convex and Mailpit |
| End-to-end | `tests/e2e` | Playwright in Chromium, desktop and phone, in two timezones (Asia/Karachi and America/New_York) |

Latest run:
- lint, type checks and production build pass;
- 39 of 39 Vitest tests pass;
- 41 Playwright tests pass. 3 are skipped by design, because the photo upload test runs in only one browser setup.

## Known limitations

- **Duplicate accounts:**
  - An account is matched by its Clerk user ID only.
  - So someone who deletes their Clerk login and signs up again with the same email gets a new account.
  - A blocked Neighbor could come back this way, against BR-47.
  - The fix: link the existing account by verified email when the Clerk ID is new.
- **Rules without a named test:** some business rules are implemented but have no test that names them, for example BR-19 and BR-21 to BR-24.
- **Email:** it is caught by Mailpit and never reaches real inboxes. Real delivery needs SMTP credentials in n8n.
- **End-to-end test stack:**
  - The end-to-end tests run against the dev stack, with `LENDLOOP_TEST_STACK=true`.
  - The separate `.env.test` stack described in `knowledge-base/patterns/testing.md` isn't set up yet.

## First run (from scratch, with your own keys)

The steps below are what `scripts/setup.sh` does. To set up by hand:

1. `cp .env.example .env` and fill it in. The comments say where each value comes from.
   - **Clerk:** create an application, add a JWT template named `convex` with the `email` and
     `email_verified` claims, then set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` and
     `CLERK_JWT_ISSUER_DOMAIN`.
   - **Cloudinary:** create a signed upload preset, then set the `CLOUDINARY_*` values.
   - `SEED_ADMIN_EMAIL`: the email that becomes the first Admin on first sign-in.
   - Generate the secrets (`openssl rand -hex 24`): `INSTANCE_SECRET`, `N8N_ENCRYPTION_KEY`,
     `LENDLOOP_TO_N8N_SECRET`, `N8N_TO_LENDLOOP_SECRET`.
2. Start Convex and get its admin key:
   ```
   docker compose up -d convex-backend convex-dashboard
   docker compose exec convex-backend ./generate_admin_key.sh
   ```
   Put the key in `.env` as `CONVEX_SELF_HOSTED_ADMIN_KEY`.
3. Push the functions and their environment: `docker compose run --rm web npm run convex:push`
4. Set up n8n. It must start once to create its key, then stop while the workflows are imported:
   ```
   docker compose up -d n8n && sleep 20 && docker compose stop n8n
   docker compose --profile setup run --rm n8n-setup
   docker compose up -d
   ```
5. Open http://localhost:3000. Emails land in Mailpit at http://localhost:8025.

## Checks

```
docker compose run --rm web npm run lint
docker compose run --rm web npm run typecheck
docker compose run --rm web npm run test:field
docker compose run --rm web npm run test:unit
docker compose run --rm web npm run test:int
docker compose run --rm web npm run test:sys     # needs the stack up and n8n set up
```

End-to-end tests run in Chromium against the running dev stack (`docker compose up -d` first):

```
docker compose --profile test run --rm e2e npx playwright test
```

Signed-in specs sign in as three Clerk test users (`e2e-*+clerk_test@example.com`), which global
setup creates in the Clerk development instance. Each spec file resets their listings and loans
through `convex/testing.ts`, which runs only when `LENDLOOP_TEST_STACK=true` (set in `.env`, then
`npm run convex:push`). It touches only those three accounts. Without Clerk keys, only the
signed-out specs run.

To add sample Neighbors, listings and loans to look around:
`docker compose run --rm web npx convex run testing:seedSample` (runs once; it only adds rows).

If Docker reports "all predefined address pools have been fully subnetted", set
`NETWORK_SUBNET` in the env file to a free /24.
