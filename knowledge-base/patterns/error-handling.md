<!--
OWNER: Knowledge Base Writer (only)
This file is a SINGLETON — this topic lives here and nowhere else. Feature
docs must link to specific sections here, never restate this content.
-->

# Pattern: Error Handling

## When to use
Any feature that validates input, refuses an action, or can fail. This includes every automation run. How refusals look in the interface: `patterns/ui-patterns.md` §5, §6. HTTP reply codes: `patterns/api-conventions.md` §3.

## Convention

### 1. Refusals (rule broken)
- Convex throws a `ConvexError` whose `data` is a refusal:
  ```ts
  { kind: "refusal", rule: "BR-28", message: string, availableFrom?: number }
  ```
  - `message` is written on the server, in the voice of `patterns/ui-patterns.md` §3. It names the rule in plain words and says what to do next. It doesn't include the rule number; the web app appends "(BR-28)".
  - `availableFrom` is an epoch-ms instant. The web app adds "from 05:00 on 12 Dec (your time)" in local time. Messages never contain instants, because the server doesn't know the viewer's zone. Date-range days may appear as calendar days.
- Build refusals only with the helper `refusal(rule, message, extra?)`. Never throw a bare string or a plain `Error` for a rule.
- A refusal changes nothing: throwing aborts the whole mutation (BR-3).
- One refusal per call: the first check that fails, in the order of `patterns/auth-patterns.md` §4.
- **Changed meanwhile:** state checks run inside the mutation. A refusal caused by data that changed since the screen loaded says so ("This request was cancelled in the meantime, so it can't be approved. (BR-27)").

### 2. Field validation (forms)
- When submitted fields break limits, Convex throws one `ConvexError` listing every bad field:
  ```ts
  { kind: "invalid", fields: [{ field: "name", rule: "BR-17", message: string }] }
  ```
- `field` is the argument name. The web app shows each message on its field (`patterns/ui-patterns.md` §5).
- Browser checks use the same validator functions, shared from `convex/lib/validation`, so the counters and messages match the server exactly.

### 3. Free-text normalization and limits
- Every free-text input is trimmed of leading and trailing whitespace before it is checked and stored. Length is counted in Unicode code points (`[...s].length`), the same in browser and server.
- An optional field that is empty after trimming is stored as absent.

  | Field | Limits | Rule |
  |---|---|---|
  | Display name | 2 to 40, required | BR-49 |
  | Listing name | 1 to 60, required | BR-17 |
  | Short description | 1 to 280, required | BR-17 |
  | Cancellation reason (loan) | 1 to 280, required | BR-30 |
  | Cancellation reason (request) | 0 to 280, optional | BR-27 |
  | Block reason | 1 to 280, required | BR-44 |
- **Display-name messages (BR-49):**
  - Fewer than 2 characters, including only spaces: "Your display name needs at least 2 characters."
  - More than 40: "Your display name can be at most 40 characters. Shorten it by N."
  - Blocked Neighbor or deactivated Admin trying to change it: a refusal with BR-45 or BR-14.
- Other limit messages follow the same form: "The name can be at most 60 characters. Shorten it by 4."

### 4. Automation runs: failures and retries
Rules: BR-40 to BR-42, BR-37. Flows: `architecture/system-overview.md`, flows 5 to 9.
- **Run status:** `pending` → `dispatched` → `delivered`.
  - A failed attempt moves the run to `retryScheduled`, which returns to `dispatched`.
  - After the 4th failed attempt (the first attempt plus 3 automatic retries) the run is `failed` and appears in the Admin failed-runs table.
  - An Admin retry sets it to `dispatched` again. If that attempt fails, the run goes back to `failed`, with no new automatic retries.
- **Parts:** each notification run tracks `email` (`pending`, `sent`, `failed`) and `log` (`pending`, `written`). Invitation runs track `email` only.
  - The run is `delivered` when every part is done (BR-41).
  - Each dispatch sends `deliver` = only the missing parts (BR-42).
- **A failed attempt** is any of:
  1. n8n replies with anything but `202`, a network error, or no reply in 10 s;
  2. a write-back with `outcome: "failed"`;
  3. a failure report from the error workflow whose `executionId` matches the attempt;
  4. no write-back completes the run within `ATTEMPT_TIMEOUT_SECONDS` of dispatch. A scheduled check runs at dispatch + timeout.
  5. For a daily overdue run: no overdue fetch for that UTC day by 15:00 UTC (the cron). Its retries call the overdue webhook in `dailyRun` mode.
- **Retry delays:** `RETRY_DELAYS_SECONDS`, in order (60, 300, 900). Each retry is scheduled with `ctx.scheduler.runAt`, and `nextAttemptAt` is stored.
- **Late results:** a write-back that arrives after its attempt was counted failed is still recorded. If it completes the run, the run becomes `delivered` and any scheduled retry does nothing when it fires.
- **Recorded for Admins:** each run keeps `attempts`, `lastError` (short text, no secrets, no email bodies) and the n8n `executionId` of each attempt.
- **Failure reports** that match no run are logged in Convex (`console.error`) and ignored. The attempt timeout still catches the run.

### 5. Unexpected errors
- Anything that isn't a refusal or an invalid result (a bug, Cloudinary down, a network fault) reaches the web app as a plain error. The web app shows the generic message and Try again from `patterns/ui-patterns.md` §6.
- Convex logs it with `console.error`, including the function name and IDs. It never logs secrets, signatures, tokens, email bodies or full request payloads.
- Actions that call Cloudinary turn a Cloudinary "not found", or a format or size outside BR-17, into a refusal. Any other Cloudinary failure is unexpected.

### 6. n8n
- "Retry On Fail" is off on every node. Convex owns retries (§4).
- The email send node uses its error output to send `write-back` with `outcome: "failed"` right away. Unexpected crashes reach the error workflow (`patterns/automation-workflows.md`).

## Minimal example
```ts
// convex/requests.ts (inside a neighborMutation handler)
const clash = await activeLoanOverlapping(ctx, listingId, startDate, endDate);
if (clash)
  throw refusal("BR-28",
    `You can't request this tool for those dates. It's already on loan from ${fmtDay(clash.startDate)} to ${fmtDay(clash.endDate)}. Pick dates after ${fmtDay(clash.endDate)}.`);
// web app: catch (e) { if (isRefusal(e)) showRefusal(e.data) }  → "…Pick dates after 15 December. (BR-28)"
```
