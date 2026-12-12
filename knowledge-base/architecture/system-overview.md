<!--
OWNER: Solution Architect (via Knowledge Base Writer)
SINGLETON — updated only when architecture actually changes, not per feature.
-->

# Architecture: System Overview

Greenfield: nothing is built yet. Terms as in `product/domain-glossary.md`. Rules as in `product/business-rules.md`. Stack and environment: `architecture/tech-stack.md`. What each component owns: `architecture/service-boundaries.md`. Entities: `architecture/data-model.md`. Everything runs locally in one Docker Compose stack. The cloud services are Clerk and Cloudinary.

## Components
| Component | What it is |
|---|---|
| Web app | Next.js (App Router, TypeScript). All screens: public page, signed-in views, Admin area. Holds no business rules. Reads and writes only through Convex functions. |
| Clerk (cloud) | Sign-in, sign-out and session, email sign-in only. Gives the JWT that Convex verifies. Holds identity (Clerk user ID, verified email) only. Never holds roles, statuses or the display name. |
| Convex (self-hosted) | The system of record and all business logic: data, queries, mutations, actions, HTTP endpoints for n8n, scheduler, crons. Checks role, status and ownership on every function (BR-3). Owns automation runs and their retries. Signs photo uploads, enforces the photo limits (BR-17) by re-checking each file, and deletes photo files. |
| n8n (self-hosted) | Runs the automation workflows: request notification, overdue reminder, invitation email. Writes each message, sends the email over SMTP, and writes results back to Convex. An error workflow is attached to each. |
| Mailpit | SMTP server and inbox. In this build every email n8n sends lands here. |
| Cloudinary (cloud) | Stores tool photo files and serves them publicly from its CDN under random public IDs. Strict transformations are on. |

## How requests and data move
```
Browser ──> Web app (Next.js) ── Clerk components / middleware ──> Clerk (cloud)
   │
   ├─ Convex client (WebSocket, Clerk JWT) ──> Convex queries / mutations / actions
   │                                              │ schedules / crons (UTC)
   │                                              v
   │                                    Convex dispatch action ──signed POST──> n8n webhooks
   │                                                                              │
   ├─ signed upload ──────> Cloudinary          n8n Schedule Trigger 14:00 UTC    │
   └─ photo URLs (CDN) <── Cloudinary                                             v
                                          n8n ──signed POST──> Convex HTTP     n8n ──SMTP──> Mailpit
                                          (overdue fetch, write-back, failure report)
Convex actions ──Cloudinary Admin / Upload API──> Cloudinary (re-check, delete)
```

## Main flows
1. **Public page.** The web app renders the page from a public Convex query. The query returns only the fields BR-6 allows, including the photo CDN URLs. It never returns a display name or an email. No sign-in is needed.
2. **Sign-in, account resolution and display name.**
   - The person signs in with Clerk, and the Convex client sends the Clerk JWT.
   - The web app calls the idempotent account-resolution mutation. It applies BR-2 and stores the role and status on the Account.
   - **Display name step.** An active Neighbor or active Admin whose Account has no display name gets this step before entering the app.
     - Convex validates the name against BR-49 and stores it on the Account.
     - Until a name is set, Convex refuses every action for that Account except setting it.
     - A lapsed invitee, a deactivated Admin and a Blocked Neighbor don't get the step. They see their "no access" or "blocked" message instead.
   - From then on, every Convex function finds the caller's Account by Clerk user ID and checks role, status and display name first.
3. **Signed-in browsing.** Board, request-screen and Loans queries return the lender's display name with each listing, request or loan (BR-49). Convex reads it from the lender's Account when the query runs, so a name change shows everywhere at once. These queries check the caller's role and status first (BR-3).
4. **Signed-in action** (e.g. approve a borrow request). Browser → Convex mutation → role, status and ownership checks (BR-3). One transaction does three things:
   - makes the state change and its side effects (e.g. auto-declines, BR-28);
   - creates one automation run for each notification due under BR-34;
   - schedules a dispatch action.
5. **Request notification.** The dispatch action sends a signed POST to the n8n request notification webhook.
   - The payload carries only the fields the message needs (BR-36). That includes display names where the message uses them (BR-49) and the recipient's email address.
   - n8n checks the signature, writes the message and sends the email over SMTP.
   - It then writes back to Convex: the email result, plus the logged mock notification with that message.
   - Convex marks the run delivered (BR-41) or counts a failed attempt.
6. **Overdue reminder.** The n8n schedule fires daily at 14:00 UTC (BR-37) and sends a signed POST to the Convex overdue endpoint. Convex then:
   - marks that UTC day's daily overdue run delivered;
   - creates one overdue reminder run for each loan that is overdue and has never had one;
   - returns only the fields each reminder needs. The response is not signed.

   n8n sends each email and writes back the reminder status.
7. **Missed daily run.** At 15:00 UTC a Convex cron checks whether that UTC day's daily overdue run has had its overdue fetch. If not, the cron marks it a failed run. Retries call the overdue reminder workflow's signed "run now" trigger (flow 9).
8. **Invitation email.** An Admin invites an email. Convex creates the Admin invitation and its automation run, then dispatches to the n8n invitation email webhook. n8n sends the email and writes back the result (BR-7).
9. **Failure and retry.** An attempt fails in any of these cases:
   - n8n answers with an error;
   - n8n's error workflow reports a failure;
   - a write-back reports failure;
   - no write-back or fetch arrives within 2 minutes.

   Convex retries after 1, 5 and 15 minutes (BR-42). If all three retries fail, the run is a failed run shown to active Admins, who can retry it. Every retry delivers only the missing parts (BR-40, BR-41).
10. **Tool photo upload.**
    1. A Convex action generates a random public ID. It returns the signed upload parameters: the signed upload preset, the photos folder (or the test folder in pipeline tests) and that public ID.
    2. The browser checks type and size first, for usability only. It then uploads the file straight to Cloudinary and calls the listing mutation with the public ID.
    3. Convex re-checks the file through the Cloudinary Admin API: format JPEG, PNG or WebP, at most 2 MB, and 0 to 3 photos per listing (BR-17). This re-check is the only enforcement of BR-17. A file that fails is deleted through the API and refused.
    4. Browsers load the original photo from Cloudinary's CDN. Strict transformations block derived or resized copies.
    5. When a listing is deleted or removed, Convex deletes its photos through the API.

## Time and timezone
This section is the single source for time handling. Other docs link here.

**Storage and server logic: UTC (GMT+0) only.**
- Date ranges are stored as UTC days: calendar-day values, not timestamps.
- Timestamps are stored as UTC instants. Nothing is stored in local time.
- "Today", the start-date check (BR-25), marking returned from the start date (BR-31), the overdue cut-off (BR-32), availability (BR-23) and invitation expiry (BR-9) are all computed on the server in UTC, using UTC date APIs only.
- Convex crons are defined in UTC (the 15:00 check).
- n8n runs with `GENERIC_TIMEZONE=UTC`, and each workflow's timezone setting is UTC, so 14:00 means 14:00 UTC.
- Every Compose service sets `TZ=UTC` as a safety net. Nothing may depend on the host's or a container's timezone. The developer's GMT+5 zone never reaches data or logic.

**Browser display.**
- **Instants** (created at, sent at, reminder sent, notification log time) are converted to the viewer's local timezone in the browser. Relative times ("Reminder sent 2 days ago") are computed from UTC instants. Server-rendered HTML never formats instants.
- **Date ranges** are calendar days and show the same dates to every viewer, with no timezone conversion.
- **Picking dates:** the date picker is a calendar-day picker. The chosen day is sent as `YYYY-MM-DD` and stored as that UTC day. The earliest start day it offers is UTC today, supplied by the server, so the picker never offers a day the server would refuse.
- **UTC day boundaries:** where a rule turns on at the start of a UTC day, the interface shows that moment in the viewer's local time. Examples: "You can mark this returned from 05:00 on 12 Dec (your time)", when a loan becomes overdue, and the overdue reminder time.

## Cross-cutting
- **Security:**
  - Clerk JWT for people.
  - Requests in both directions between Convex and n8n are signed with HMAC and a shared secret (BR-38). The overdue fetch response is not signed.
  - Secrets live only in environment variables and n8n credentials (BR-39). The Cloudinary API secret lives only in Convex.
- **Personal data (BR-49, BR-6):**
  - Display names appear only in signed-in views and in notification emails.
  - The block-cancellation notice carries no display name (BR-34, BR-46).
  - Email addresses appear only in Admin tables and in the payloads n8n needs to send email.
  - Neither appears on the public page.
- **Idempotency:** every automation run has a unique idempotency key. Write-backs are upserts on that run, so a repeated write-back changes nothing (BR-40).
- **Live updates:** Convex queries are reactive.
- **Visibility:**
  - Failed runs, including missed daily runs, are kept in Convex and shown to Admins.
  - n8n's execution log and error workflow are the operator-side record.
  - Mailpit shows every email sent.
