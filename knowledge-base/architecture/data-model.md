<!--
OWNER: Solution Architect (via Knowledge Base Writer)
SINGLETON — updated only when architecture actually changes, not per feature.
-->

# Architecture: Core Data Model

All entities live in Convex, and Convex functions are their only writers. The exception is photo files, which live in Cloudinary and are managed only by Convex. Terms as in `product/domain-glossary.md`. Rules as in `product/business-rules.md`. Dates and timestamps follow `architecture/system-overview.md`, Time and timezone. Field names, indexes and the schema format go in `patterns/db-schema-conventions.md`.

## Entities
| Entity | Represents | Key contents | Notes |
|---|---|---|---|
| Account | One signed-in identity | Clerk user ID (key); email (lower-cased for comparison, BR-2); display name (BR-49; empty until first set); role: Neighbor, Admin or none; Neighbor status (Active/Blocked) with block reason; Admin active/deactivated; Trusted Lender flag | Role is set once and never changes (BR-1). "None" covers a lapsed invitee; resolution runs again at each sign-in until a role is given (BR-2, BR-12). Convex validates the display name against BR-49. An active Neighbor or active Admin without one can do nothing else (`architecture/system-overview.md`, flow 2). |
| Admin invitation | An emailed offer to become Admin | Invited email (lower-cased), invitation status, sender, sent at, expires at (sent + 7 days from configuration, BR-9), who accepted, cancelled or released it | An email can have several over time. The latest one decides lapsed-invitee status. |
| Listing | A tool's entry on the board | Lender (Neighbor account), name, category, condition, short description, 0 to 3 tool photos (Cloudinary public IDs), created at, state (current / deleted / removed, with who and when) | The record is never physically deleted (BR-21). Its photos are deleted from Cloudinary when the listing is deleted or removed. Signed-in results include the lender's display name, read from the lender's Account and not copied onto the listing (BR-49). The public query never returns it (BR-6). |
| Borrow request | A borrower's ask for one listing and date range | Listing, borrower, lender, date range (UTC days), request status, cancellation reason, cancellation cause (borrower / listing deleted or removed / party blocked), decided at | Status moves only from Pending (BR-27). |
| Loan | The lending that follows an approved request | The request it came from (one to one), listing, lender, borrower, date range (UTC days), loan status, who cancelled it and why, returned at | Created only when a request is approved (BR-29). Read by lender or by borrower for the Neighbor's Loans view. |
| Automation run | One attempt to deliver one notification or one invitation email, or the daily overdue run for one UTC day | Kind (request notification / overdue reminder / invitation email / daily overdue run); event (BR-34 events, or overdue reminder); unique idempotency key; recipient (not for the daily overdue run); related request, loan, invitation or UTC day; per-part status (email; logged mock notification, for notifications only); overall status; attempt count; next attempt at; last error | An overdue reminder run's outcome is its reminder status. A daily overdue run is delivered when the overdue fetch happens. It is a failed run if no fetch has happened by 15:00 UTC. |
| Logged mock notification | One entry in the notification log | Recipient, event, time, message (as n8n wrote it), related request and loan, run | At most one per run (BR-40). Automation activity on a loan is read from these entries (BR-43). The message is kept as sent: a later display name change does not rewrite it. |

## Relationships
- Account (Neighbor) 1 → * Listing, as lender.
- Account (Neighbor) 1 → * Borrow request, as borrower.
- Listing 1 → * Borrow request; Borrow request 1 → 0..1 Loan.
- Listing 1 → * Loan. At most one Active loan covers any given UTC day (BR-28).
- Account (Neighbor) 1 → * Loan, as lender and as borrower.
- Listing 1 → 0..3 Cloudinary photos (BR-17).
- Account (Admin) 1 → * Admin invitation, as sender.
- Borrow request / Loan / Admin invitation 1 → * Automation run.
- Loan 1 → 0..1 overdue reminder run, ever (BR-37).
- UTC day 1 → 0..1 daily overdue run.
- Automation run 1 → 0..1 Logged mock notification.

## Derived, not stored
| Value | Derived from | Rule |
|---|---|---|
| Availability status | The listing's Active loans and today (UTC) | BR-23 |
| Overdue loan | Loan status Active and end date before today (UTC) | BR-32 |
| Hidden listing | The lender's Neighbor status is Blocked | BR-46, BR-48 |
| Invitation Expired | Status Pending and expires-at (UTC instant) has passed | BR-9 |
| Lapsed invitee | Account with no role whose email's latest invitation is Expired or Cancelled | BR-12 |
| Photo URL | Cloudinary cloud name + public ID (original-image CDN URL) | BR-6, BR-18 |
| Lender's display name in results | The lender's Account, read when the query runs | BR-49 |

Hidden listing and the Trusted Lender ordering may also be copied onto listings, so they can be indexed for board ordering (BR-22, BR-24). That is decided in `patterns/db-schema-conventions.md`.

## Invariants
- Convex has no unique constraints. Uniqueness is enforced inside mutations by an index lookup before insert. It covers: one Account per Clerk user ID, one overdue reminder run per loan, one daily overdue run per UTC day, and one logged mock notification per run. Convex mutations are serializable transactions, so this is safe. Display names are not unique (BR-49).
- A state change and the automation runs it causes are written in the same mutation.
- Date ranges are UTC days and timestamps are UTC instants. Nothing is stored in local time.
- A listing refers only to Cloudinary photos that Convex has re-checked through the Admin API: JPEG, PNG or WebP, at most 2 MB (BR-17).
