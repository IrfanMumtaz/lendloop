<!--
OWNER: Knowledge Base Writer (only)
This file is a SINGLETON — this topic lives here and nowhere else. Feature
docs must link to specific sections here, never restate this content.
-->

# Pattern: DB Schema Conventions

## When to use
Any feature that adds or changes Convex tables, fields, indexes or the data they hold. Entities and relationships: `architecture/data-model.md`.

## Convention

### 1. Schema and naming
- One schema in `convex/schema.ts`, with schema validation on. Every field has a validator.
- **Tables** are plural camelCase glossary terms: `accounts`, `adminInvitations`, `listings`, `borrowRequests`, `loans`, `automationRuns`, `loggedMockNotifications`.
- **Fields** are camelCase. References end in `Id` (`lenderId`, `borrowerId`, `requestId`). Instants end in `At` (`decidedAt`, `returnedAt`, `expiresAt`).
- **Status and enum values** are camelCase string literals of the glossary words:
  - request status: `pending`, `approved`, `declined`, `cancelled`;
  - loan status: `active`, `returned`, `cancelled`;
  - categories: `powerTools`, `handTools`, `garden`, `kitchen`, `camping`, `cleaning`, `other`.

  The web app maps them to the glossary labels.

### 2. Stored formats
Rules: `architecture/system-overview.md`, Time and timezone.

| Value | Stored as |
|---|---|
| Date-range day | `"YYYY-MM-DD"` string (UTC day; sorts correctly as text) |
| Instant | `number`, epoch milliseconds UTC |
| "Newest first" | `_creationTime` (Convex appends it to every index) |
| Email | Lower-cased |
| Free text (display name, listing name, description, reasons) | Trimmed (`patterns/error-handling.md` §3) |
| Tool photos | Array of up to 3 Cloudinary public IDs, `<CLOUDINARY_FOLDER>/<crypto.randomUUID()>` |

### 3. Copied index fields on listings (decided)
Board pagination with Trusted Lenders first needs an index that already gives that order. So two derived values are copied onto each listing:
- `onBoard: boolean`: true when the listing is current (not deleted or removed) and its lender isn't Blocked (BR-46, BR-48).
- `trustRank: 0 | 1`: 1 when the lender is a Trusted Lender (BR-22, BR-24).

The rules:
- These are copies. The source of truth stays the listing state and the lender's Account.
- Every mutation that changes a source updates all of that lender's listings in the same transaction. That covers create, delete, remove, block, unblock, set or unset Trusted Lender. This is how BR-24 "at once" holds.
- The lender's display name is **never** copied. It is read from the Account at query time (BR-49).

### 4. Indexes
Name: `by_<field>_<field>`. Every list query and every uniqueness check reads through an index, never a table scan with `.filter()`.

| Table | Index | Serves |
|---|---|---|
| accounts | `by_clerkUserId`, `by_email` | Caller lookup, BR-2/BR-8 checks |
| adminInvitations | `by_email` | Latest invitation per email |
| listings | `by_onBoard` | Public page, newest first |
| listings | `by_onBoard_trustRank`, `by_onBoard_category_trustRank` | Board (desc → Trusted first, then newest), with or without category filter |
| listings | `by_lenderId` | My listings; updating copied fields |
| borrowRequests | `by_listingId_status`, `by_borrowerId`, `by_lenderId_status` | Overlap and auto-decline, My requests, Incoming requests and pill count |
| loans | `by_listingId_status` | Overlap and availability |
| loans | `by_lenderId_status`, `by_borrowerId_status` | Loans view, including Blocked Neighbor (Active only) |
| loans | `by_status_endDate` | Overdue fetch |
| automationRuns | `by_idempotencyKey`, `by_status_nextAttemptAt`, `by_executionId`, `by_loanId`, `by_kind_status` | Uniqueness, retry scheduling, failure reports, loan activity, failed runs table |
| loggedMockNotifications | `by_runId`, `by_loanId`, `by_recipientId` | Uniqueness, automation activity, log |

### 5. Uniqueness
Convex has no unique constraints. Every "one per" fact is enforced in the mutation that inserts it, by an index lookup first, through one helper `insertUnique(ctx, table, index, key, doc)`. It covers:
- one Account per Clerk user ID;
- one run per idempotency key;
- one logged mock notification per run.

Convex mutations are serializable, so this is safe.

### 6. Idempotency keys and event names
| Run | Key | Event names |
|---|---|---|
| Request notification | `request:<requestId>:<event>` | `requestCreated`, `requestApproved`, `requestDeclined`, `requestAutoDeclined`, `requestCancelledByBorrower`, `requestCancelledListingGone`, `requestCancelledPartyBlocked` |
| Request notification (loan events) | `loan:<loanId>:<event>` | `loanCancelledByLender`, `loanCancelledByBorrower`, `loanReturned` |
| Overdue reminder | `overdue:<loanId>` | `overdueReminder` |
| Daily overdue run | `daily:<YYYY-MM-DD>` | — |
| Invitation email | `invitation:<invitationId>` | — |

Each event happens at most once per request or loan, because the statuses are final (BR-27, BR-29). That makes these keys unique per notification (BR-34, BR-40).

### 7. Deleting and changing data
- Business records are never physically deleted. Listings change `state` to deleted or removed (BR-21). Accounts, requests, loans, runs and logged mock notifications stay.
- The only deletion is Cloudinary photo files, through the Cloudinary API (`architecture/system-overview.md`, flow 10).
- **Schema changes:**
  1. add new fields as optional;
  2. backfill with an `internalMutation` run once from the CLI;
  3. make them required in a later change.

  Never rename a field in place.

## Minimal example
```ts
listings: defineTable({
  lenderId: v.id("accounts"),
  name: v.string(), category: category, condition: condition,
  description: v.string(), photoIds: v.array(v.string()),
  state: v.union(v.literal("current"), v.literal("deleted"), v.literal("removed")),
  onBoard: v.boolean(), trustRank: v.union(v.literal(0), v.literal(1)),
})
  .index("by_onBoard", ["onBoard"])
  .index("by_onBoard_trustRank", ["onBoard", "trustRank"])
  .index("by_onBoard_category_trustRank", ["onBoard", "category", "trustRank"])
  .index("by_lenderId", ["lenderId"]),
```
