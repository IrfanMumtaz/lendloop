<!--
OWNER: Knowledge Base Writer (only)
This file is a SINGLETON — this topic lives here and nowhere else. Feature
docs must link to specific sections here, never restate this content.
-->

# Pattern: Automation Workflows (n8n)

## When to use
Any change to an n8n workflow, or to what Convex sends it or receives from it. Contracts: `patterns/api-conventions.md` §3 to §5. Failures: `patterns/error-handling.md` §4, §6.

## Convention
- **Files:** one exported JSON per workflow in `n8n/workflows/`:
  - `request-notification.json`
  - `overdue-reminder.json`
  - `invitation-email.json`
  - `error-reporter.json`

  The repo copy is the source. `n8n-setup` imports and activates it. Edits made in the n8n UI are exported back before commit.
- **Settings on every workflow:**
  - Timezone `UTC`.
  - Error workflow `error-reporter`.
  - Save failed executions.
  - "Retry On Fail" off on every node.
- **Webhook workflows**, in this order:
  1. Webhook node (POST, raw body on, respond with "Respond to Webhook").
  2. Code node: verify the signature (`patterns/api-conventions.md` §4) with `require('crypto')`, `crypto.timingSafeEqual`, and the secret from `$env.LENDLOOP_TO_N8N_SECRET`.
  3. If invalid: Respond `401` and stop.
  4. Respond `202 {"executionId": $execution.id}`.
  5. Build the message from the payload fields only (BR-36):
     - one template per event, in the voice of `patterns/ui-patterns.md` §3;
     - `requestCancelledPartyBlocked` says only "the other Neighbor is no longer available" (BR-46).
  6. For each part in `deliver`:
     - **email:** Send Email (SMTP credential `LendLoop SMTP`). Its error output feeds a failed write-back.
     - **log:** a signed `write-back` with `part: "log"` and the message.
  7. A signed `write-back` for `email` with `outcome: "sent"`.
- **Overdue reminder workflow:**
  - Schedule Trigger at 14:00 every day. This is UTC by the workflow setting.
  - The `overdue-reminder` webhook in `dailyRun` mode joins the same path with its `runDay`.
  - Path: signed POST `overdue-fetch` → for each returned reminder, the same steps 5 to 7.
  - `reminder` mode runs steps 5 to 7 for the one run it carries.
- **Error reporter:** Error Trigger → signed `POST /automation/failure` with the failed execution's ID, workflow and node, and a short error text.
- **Signing outbound:** a Code node builds the timestamp and `X-LendLoop-Signature` from `$env.N8N_TO_LENDLOOP_SECRET`. An HTTP Request node then sends the exact same string body.
- **Secrets (BR-39):**
  - Exported JSON contains only `$env` expressions and the credential name `LendLoop SMTP`, never a value.
  - `n8n-setup` creates the SMTP credential (Mailpit `mailpit:1025`, no auth) from env, through a generated, git-ignored credentials file.
- **Messages** never include another account's email or anything not in the payload.

## Minimal example
```
request-notification:
Webhook(raw) → Code "Verify signature" → IF valid
   ├─ no  → Respond 401
   └─ yes → Respond 202 {executionId} → Code "Compose message" →
            Send Email ──ok──→ HTTP "write-back email sent"
                       └─err─→ HTTP "write-back email failed"
            HTTP "write-back log written {message}"
Settings: timezone UTC · error workflow error-reporter · retry on fail off
```
