<!--
OWNER: Solution Architect (via Knowledge Base Writer)
SINGLETON — updated only when architecture actually changes, not per feature.
-->

# Architecture: Service Boundaries

Terms as in `product/domain-glossary.md`. Rules as in `product/business-rules.md`. Time handling: `architecture/system-overview.md`, Time and timezone.

## Web app (Next.js)
- **Owns:**
  - routes, layout, rendering and forms;
  - the display-name step shown before entering the app, and the form for changing it later;
  - client-side checks, for usability only (display name length, photo type and size, earliest start day from the server);
  - Clerk UI components, and the middleware that guards signed-in routes;
  - uploading photos to Cloudinary with the signed parameters Convex returns, and showing photos from CDN URLs;
  - converting instants to the viewer's local timezone, showing date ranges as calendar days, and showing UTC day boundaries in local time.
- **Must not:**
  - decide access or enforce any business rule (BR-3);
  - compute anything a rule depends on (e.g. "today");
  - decide whether a display name is valid or missing (Convex does);
  - convert date ranges through local time;
  - format instants in server-rendered HTML;
  - hold secrets other than Clerk's server key, or hold the Cloudinary API secret;
  - call n8n or Mailpit.
- **Integrates with:**
  - Clerk: sign-in and session;
  - Convex: all data, through the Convex React client with Clerk auth;
  - Cloudinary: signed upload and CDN reads.

## Clerk
- **Owns:** credentials, sign-in and sign-out, sessions and the verified email. Email sign-in only. Email changes and extra email addresses are switched off.
- **Must not:**
  - hold roles, statuses, Trusted Lender or the display name, since Convex is the authority. Clerk's first-name and last-name fields stay off.
  - send Admin invitations.
- **Integrates with:** the web app (components, middleware) and Convex (JWT verification). No Clerk webhook.

## Convex
- **Owns:**
  - all product data (`architecture/data-model.md`);
  - account resolution at sign-in (BR-2);
  - storing and validating the display name (BR-49). It also refuses every action except setting a display name to an active Neighbor or active Admin who has none.
  - who sees what personal data (BR-49, BR-6):
    - the lender's display name in signed-in results (board, request screens, Loans), read from the Account when the query runs;
    - email addresses only in results for active Admins (Admin tables) and in automation payloads;
    - neither in the public query.
  - every business rule, BR-1 to BR-49;
  - role, status and ownership checks in every public function (BR-3);
  - the public query that returns only public-page fields (BR-6);
  - UTC "today" and every date rule, including supplying UTC today to the date picker;
  - automation runs and their idempotency keys;
  - dispatching runs to n8n, the retry schedule (1, 5 and 15 minutes) and the 2-minute attempt timeout;
  - the 15:00 UTC missed-daily-run cron;
  - storing the notification log and reminder status from write-backs;
  - checking the signature on every request from n8n;
  - photo public IDs and upload signatures;
  - enforcing BR-17 by re-checking each photo through the Cloudinary Admin API, and deleting photos.
- **Must not:**
  - send email;
  - return email addresses in any result for Neighbors or Visitors, or display names in any result for Visitors;
  - trust any request from n8n without a valid signature;
  - put secrets in code or return the Cloudinary API secret to any client;
  - accept a photo it has not re-checked;
  - use local-time date APIs.
- **Integrates with:**
  - Clerk: JWT verification;
  - n8n, outbound: signed POSTs from internal actions to n8n webhooks;
  - n8n, inbound: signed HTTP endpoints;
  - Cloudinary: Admin API and Upload API from actions, to sign uploads, re-check files and delete them.

## n8n
- **Owns:**
  - the request notification workflow (webhook trigger);
  - the overdue reminder workflow: Schedule Trigger daily at 14:00 UTC, plus a signed webhook trigger that either retries one overdue reminder run or starts the daily overdue run now;
  - the invitation email workflow (webhook trigger);
  - an error workflow attached to all three;
  - writing each message from the minimal fields it receives, display names included where the message uses them (BR-49). The block-cancellation notice uses none (BR-34, BR-46).
  - sending email over SMTP;
  - writing results back to Convex;
  - the SMTP credential and both signing secrets, in its credentials or environment.
- **Must not:**
  - decide who is notified, which loans are overdue, or whether a reminder is due (Convex decides; n8n delivers);
  - keep product data, or read beyond what a payload carries (BR-36);
  - write to Convex except through the signed endpoints;
  - put secrets in exported workflow JSON (BR-39);
  - run schedules in any timezone other than UTC.
- **Integrates with:** Convex (both directions, signed) and Mailpit (SMTP).

## Mailpit
- **Owns:** receiving and showing every email in this build. Its API lets tests count the emails sent (BR-40).
- **Integrates with:** n8n only.

## Cloudinary
- **Owns:** storing tool photo files and serving the originals publicly from its CDN under random public IDs. Strict transformations are on, so no derived or resized copies can be requested.
- **Must not:**
  - accept uploads except through the signed upload preset with parameters Convex signed. Convex's own API calls are the only other access.
  - be relied on for BR-17 limits. The upload preset is only the signed-upload mechanism and the folder.
- **Integrates with:** Convex (Admin API, Upload API) and the browser (signed upload, CDN reads).

## Integration contracts (proposed; exact paths, headers and payloads go in `patterns/api-conventions.md`)
| Direction | Endpoint | Purpose | Idempotency |
|---|---|---|---|
| Convex → n8n | Request notification webhook | Deliver one request notification run (BR-34) | Run ID + parts still missing |
| Convex → n8n | Overdue reminder webhook | Retry one overdue reminder run, or start the daily overdue run now | Run ID; the fetch is idempotent per UTC day |
| Convex → n8n | Invitation email webhook | Deliver one invitation email run (BR-7) | Run ID |
| n8n → Convex | Overdue fetch | Mark the UTC day's daily overdue run delivered; create and return overdue reminder runs for loans overdue today (UTC) that have none (BR-37); a repeat fetch returns no duplicates; response not signed | One overdue reminder run per loan, ever; one daily overdue run per UTC day |
| n8n → Convex | Write-back | Record per-part results for a run: email sent or failed, logged mock notification written, reminder status | Upsert keyed by run ID + part |
| n8n → Convex | Failure report | The error workflow reports a failed execution against its run | Keyed by run ID + n8n execution ID |
| Convex → browser → Cloudinary | Signed upload | Convex returns signed parameters (upload preset, folder, public ID). The browser uploads the file with them. | Public ID |
| Convex → Cloudinary | Admin API re-check, delete | Enforce BR-17 (format, size; count is checked in Convex), delete refused photos and photos of deleted or removed listings | Public ID |

**Signing (BR-38):**
- HMAC-SHA256 over a timestamp plus the raw body, with a separate shared secret for each direction.
- The receiver checks the signature in constant time and rejects stale timestamps, compared as UTC instants.
- Anything unsigned or wrongly signed gets a 401 and changes nothing.
- Responses are not signed.

**Known remaining risk (BR-40):** SMTP has no idempotency key. If n8n crashes after sending an email but before its write-back, the retry can send that email a second time.
