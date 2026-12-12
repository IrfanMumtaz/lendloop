<!--
OWNER: Knowledge Base Writer (only)
This file is a SINGLETON — this topic lives here and nowhere else. Feature
docs must link to specific sections here, never restate this content.
-->

# Pattern: API Conventions

## When to use
Any feature that adds or changes a Convex function the web app calls, a Convex HTTP endpoint, or an n8n webhook. Who may call what: `patterns/auth-patterns.md`. Error shapes: `patterns/error-handling.md`. Components and contracts: `architecture/service-boundaries.md`.

## Convention

### 1. Convex functions (web app ↔ Convex)
- One module per domain area in `convex/`: `accounts`, `listings`, `photos`, `requests`, `loans`, `board`, `publicPage`, `admin`, `automation`, `time`. The web app calls `api.<module>.<function>`.
- Function names are a verb plus an object in camelCase, using glossary terms: `requests.approve`, `loans.markReturned`, `admin.blockNeighbor`.
- Every public function is built with one of the access builders in `patterns/auth-patterns.md` and declares `args` with Convex validators. No public function without both.
- Functions called only by the scheduler, crons, HTTP actions or the CLI are `internal*` functions. They are never public.
- **Arguments:**
  - IDs are `Id<"table">`.
  - Date-range days are `YYYY-MM-DD` strings.
  - Instants are epoch milliseconds (UTC).
  - Formats: `patterns/date-time.md`.
- **Results are view models, never raw documents.** Each query returns only the fields its caller may see:
  - Public page: name, category, photo URLs, availability status. Nothing else (BR-6).
  - Signed-in listing, request and loan results include the lender's display name, read at query time (BR-22, BR-49).
  - Account emails appear only in results of `admin.*` queries (BR-49).
- **Action state comes from the server.** List and detail results carry `actions`, a map of what the caller can do with each row:
  - An action the caller can never take is left out.
  - An action they can take, but not now, comes back `disabled` with its rule, its message and, where there is one, the instant it becomes possible. The web app renders the hint per `patterns/ui-patterns.md` §2 and never computes it.
- **Server-supplied time facts:** `time.today` returns the current UTC day and the instant the next UTC day starts. This feeds the date picker minimum and its hint (`patterns/ui-patterns.md` §4).
- **Counts:** the Requests pill count comes from `requests.incomingPendingCount`.

### 2. Pagination
- "Show more" lists use Convex cursor pagination (`paginate` on the server, `usePaginatedQuery` in the web app). The first batch and each "Show more" use the same size.

  | List | Batch size |
  |---|---|
  | Board, My listings | 24 |
  | My requests, Incoming requests, Loans, every Admin table (loans, requests, notification log, failed runs, Neighbors, Admins) | 25 |
- The server enforces the size: it clamps any requested `numItems` to the list's batch size. The sizes live in one constants module shared by the server and the web app.
- Order is fixed per list (`patterns/ui-patterns.md` §9). Every paginated query reads through an index that already gives that order (`patterns/db-schema-conventions.md`, Indexes). Paginated results are never sorted in memory.
- The public page is not paginated.

### 3. HTTP endpoints and webhooks (Convex ↔ n8n)
All bodies are JSON. Every call is signed (§4). Replies are not signed (BR-38).

| Direction | Method + path | Body | Success reply |
|---|---|---|---|
| Convex → n8n | `POST {N8N_WEBHOOK_BASE_URL}/request-notification` | Notification payload (§5) | `202 {"executionId"}` |
| Convex → n8n | `POST {N8N_WEBHOOK_BASE_URL}/overdue-reminder` | `{"mode":"reminder", ...notification payload}` or `{"mode":"dailyRun","runId","runDay"}` | `202 {"executionId"}` |
| Convex → n8n | `POST {N8N_WEBHOOK_BASE_URL}/invitation-email` | Invitation payload (§5) | `202 {"executionId"}` |
| n8n → Convex | `POST {CONVEX_HTTP_BASE_URL}/automation/overdue-fetch` | `{"runDay":"YYYY-MM-DD","executionId"}` | `200 {"runDay","reminders":[notification payload…]}` |
| n8n → Convex | `POST {CONVEX_HTTP_BASE_URL}/automation/write-back` | `{"runId","part":"email"\|"log","outcome":"sent"\|"failed"\|"written","message"?,"error"?,"executionId"}` | `200 {"result":"recorded"\|"duplicate"}` |
| n8n → Convex | `POST {CONVEX_HTTP_BASE_URL}/automation/failure` | `{"executionId","workflow","node","error"}` | `200 {"result":"recorded"\|"unknownExecution"}` |

- **Overdue fetch:** `runDay` is the UTC day of the daily overdue run.
  - The 14:00 UTC schedule sends today. A retry sends the run's own day (BR-37).
  - Convex refuses a `runDay` later than today with `400`.
  - A repeat fetch for the same day returns no reminder it already returned (BR-40).
- **Write-back:** a repeated `(runId, part)` changes nothing and replies `duplicate` (BR-40). A write-back that arrives after its attempt timed out is still recorded: parts are facts.
- **Execution IDs:** n8n's `202` reply carries its execution ID, and Convex stores it on the attempt. This lets a failure report from the error workflow, which knows only the execution ID, be matched to its run.
- **Reply codes from Convex:**

  | Code | Meaning |
  |---|---|
  | `200` | Done, including idempotent repeats |
  | `400` | Body fails validation |
  | `401` | Missing, stale or wrong signature; nothing changed |
  | `404` | Unknown `runId` |

  n8n replies `401` to a bad signature.
- **Attempt outcome:** Convex counts any reply other than `202`, a network error, or no reply within 10 seconds as a failed attempt (`patterns/error-handling.md` §4).

### 4. Signing (BR-38)
- **Headers:**
  - `X-LendLoop-Timestamp`: Unix seconds, UTC.
  - `X-LendLoop-Signature`: `sha256=<hex>`, the HMAC-SHA256 of `<timestamp>.<raw body>`.
- **Secrets:** `LENDLOOP_TO_N8N_SECRET` signs Convex → n8n calls; `N8N_TO_LENDLOOP_SECRET` signs n8n → Convex calls (`patterns/configuration-and-secrets.md`).
- **The receiver:**
  1. reads the raw body before parsing;
  2. rejects a timestamp more than 300 seconds from its own clock;
  3. recomputes the signature;
  4. compares in constant time;
  5. replies `401` with no detail, before touching any data.
- **Code:**
  - Convex signs and verifies with Web Crypto, through one shared helper module.
  - n8n does it as described in `patterns/automation-workflows.md`.

### 5. Automation payloads (BR-36)
Only the fields the message needs. Never another account's email.
- **Notification payload:**
  `runId`, `event` (names: `patterns/db-schema-conventions.md`, Event names), `deliver` (the missing parts, `["email","log"]` or one of them), `recipient` (`email`, `displayName`), plus as the event needs:
  - `otherParty.displayName`. Absent for `requestCancelledPartyBlocked`, which names no one (BR-46).
  - `listing.name`
  - `dateRange` (`start`, `end`)
  - `reason`
- **Invitation payload:**
  `runId`, `deliver: ["email"]`, `recipient.email`, `invitedBy.displayName`, `signInUrl` (`APP_BASE_URL` sign-in page), `expiresAt` (epoch ms).

## Minimal example
```
Convex → n8n, request approved, first attempt
POST http://n8n:5678/webhook/request-notification
X-LendLoop-Timestamp: 1765454400
X-LendLoop-Signature: sha256=3f1c…
{"runId":"k17…","event":"requestApproved","deliver":["email","log"],
 "recipient":{"email":"sam+clerk_test@example.com","displayName":"Sam K."},
 "otherParty":{"displayName":"Priya"},"listing":{"name":"Cordless drill"},
 "dateRange":{"start":"2026-12-12","end":"2026-12-15"}}
→ 202 {"executionId":"812"}
```
