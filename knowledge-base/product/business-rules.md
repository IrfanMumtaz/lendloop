<!--
OWNER: Knowledge Base Writer (only). Content from BA, approved by a person in /sdlc-kickoff.
SINGLETON — rules that apply across features. Feature specs link here instead of restating them.
DOD:
  - Each rule is testable
  - Each rule says why it exists (regulation, contract, business decision)
-->

# Product: Business Rules

Terms as in `product/domain-glossary.md`. Personas as in `product/users-and-personas.md`. "Decision" = business decision made by the product owner at kickoff.

## Roles and access
- **BR-1 Rule:** An account has at most one role, Neighbor or Admin. Once given, it never changes: a Neighbor never becomes Admin, an Admin never becomes Neighbor.
  **Why:** Decision.
- **BR-2 Rule:** When an account without a role signs in, the first matching case applies: (1) email is the seed admin email in configuration → Admin; (2) email has a Pending invitation → Admin, invitation becomes Accepted; (3) email is a lapsed invitee → no role, "no access" message (BR-12); (4) otherwise → Neighbor. Emails are compared case-insensitively.
  **Why:** Decision.
- **BR-3 Rule:** Every action is checked on the server for role, status (Admin active/deactivated, Neighbor active/blocked) and ownership. A failed check refuses the action and changes nothing, whatever the interface allowed.
  **Why:** Brief: access control enforced in backend functions, not only the UI.
- **BR-4 Rule:** Admins cannot create listings, request, approve, decline, cancel requests or loans, or mark loans returned.
  **Why:** Decision: Admins are moderation-only.
- **BR-5 Rule:** A Neighbor can create, edit and delete only their own listings, and act only on requests and loans where they are the lender or borrower.
  **Why:** Brief.
- **BR-6 Rule:** The public page shows every listing on the board, newest first, with name, category, photo (or placeholder) and availability status. It never shows owner details, the Trusted Lender badge or grouping, requests or loans.
  **Why:** Brief (owner privacy); decision (photos, all listings with status).

## Admin invitations
- **BR-7 Rule:** Any active Admin can invite an email to become Admin. The invitation is sent as a real invitation email. If it fails to send, that is a failed run (BR-41, BR-42) and the invitation stays Pending.
  **Why:** Decision.
- **BR-8 Rule:** An invitation is refused, with a clear message, if the email belongs to a Neighbor (active or blocked), an active Admin or a deactivated Admin, or already has a Pending invitation (cancel it first). An email whose latest invitation is Expired or Cancelled can be invited again.
  **Why:** Decision; BR-1.
- **BR-9 Rule:** A Pending invitation expires 7 days after it was sent. The period is fixed in configuration and cannot be changed in the app.
  **Why:** Decision.
- **BR-10 Rule:** Any active Admin can cancel any Pending invitation. Accepted, Expired, Cancelled and Released invitations cannot be cancelled or used.
  **Why:** Decision.
- **BR-11 Rule:** An invitation stays valid if its sender is later deactivated, until it expires or is cancelled.
  **Why:** Decision.
- **BR-12 Rule:** A lapsed invitee can sign in but sees a "no access" message and every action is refused, until either (a) they are invited again (then BR-2 case 2 applies), or (b) any active Admin releases the invitation from the invitations list (status Released; they become a Neighbor at next sign-in).
  **Why:** Decision: an invitee who signs in late must not become a Neighbor by accident.

## Admin deactivation
- **BR-13 Rule:** Any active Admin can deactivate any other active Admin, including the seed admin, never themselves. So at least one active Admin always remains.
  **Why:** Decision.
- **BR-14 Rule:** A deactivated Admin can sign in, sees a "no access" message, and every action is refused on the server. Their email cannot be invited and cannot become a Neighbor.
  **Why:** Decision.
- **BR-15 Rule:** Any active Admin can reactivate a deactivated Admin, restoring full Admin access.
  **Why:** Decision.

## Dates
- **BR-16 Rule:** All dates, "today" and the overdue cut-off are UTC days. The Admin area states that dates use UTC.
  **Why:** Decision.

## Listings
- **BR-17 Rule:** A listing needs a name (required, at most 60 characters), a category and a condition (each required, from the lists in the glossary), and a short description (required, at most 280 characters). It has 0 to 3 tool photos; a fourth is refused. Photo file size and format limits: TBD (Solution Architect).
  **Why:** Brief (fields); decision (limits, lists, photos).
- **BR-18 Rule:** A listing with no photos shows the placeholder image everywhere.
  **Why:** Decision.
- **BR-19 Rule:** Only the lender edits or deletes a listing, and only while the lender is not blocked. Editing is allowed at any time. Deleting is refused while the listing has an Active loan.
  **Why:** Brief; decision.
- **BR-20 Rule:** Any active Admin can remove any listing at any time, even with an Active loan. Whole listing only: no editing, no removing single photos.
  **Why:** Brief; decision.
- **BR-21 Rule:** When a listing is deleted or removed: it leaves the board and the public page; its Pending requests become Cancelled and each borrower is notified; an Active loan stays visible to its lender, borrower and Admins, can still be cancelled or marked returned under BR-30 and BR-31, and still gets its overdue reminder; all request, loan and automation history is kept. The lender is not notified of an Admin removal.
  **Why:** Decision.

## Browsing and availability
- **BR-22 Rule:** Signed-in browsing (Neighbors and Admins) shows every listing on the board with its availability status, filterable by category. Trusted Lenders' listings come first, then all others. Within each group, newest listing first.
  **Why:** Brief; decision (ordering).
- **BR-23 Rule:** A listing is **On loan** when it has an Active loan whose date range includes today, or an overdue loan; otherwise **Available**.
  **Why:** Decision.

## Trusted Lender
- **BR-24 Rule:** Only a Neighbor can be a Trusted Lender. Any active Admin can set or unset it. The badge and ordering change at once for all that Neighbor's listings. While the Neighbor is blocked, the status is kept but has no effect (BR-48).
  **Why:** Brief; decision.

## Borrow requests
- **BR-25 Rule:** A request is for one listing and one date range. When the request is created, the start date must be today (UTC) or later and the end date on or after the start date. There is no maximum length. A request that breaks either check is refused with a message naming the rule broken.
  **Why:** Brief (date range); decision (date checks, no maximum length).
- **BR-26 Rule:** A Neighbor cannot request their own listing.
  **Why:** Decision.
- **BR-27 Rule:** Request transitions, all from Pending only: lender approves → Approved (a loan is created, BR-29); lender declines → Declined; auto-decline → Declined (BR-28); borrower cancels → Cancelled, with an optional cancellation reason (at most 280 characters, shown to the lender); listing deleted or removed → Cancelled (BR-21); lender or borrower blocked → Cancelled (BR-46). A Pending request whose start date has passed cannot be approved. Approved, Declined and Cancelled are final.
  **Why:** Brief; decision.
- **BR-28 Rule:** A listing can have several Pending requests, including ones that overlap each other. Creating a request that overlaps an Active loan on the same listing is refused with a message. Approving a request is refused if it overlaps an Active loan on the same listing; only dates count, so an overdue loan does not block a later, non-overlapping approval. When a request is approved, every other Pending request on that listing that overlaps it is auto-declined and its borrower notified.
  **Why:** Decision: no double-booking.

## Loans
- **BR-29 Rule:** Approving a request creates a loan with status Active. A loan ends as Returned or Cancelled; both are final.
  **Why:** Decision.
- **BR-30 Rule:** The lender or the borrower can cancel an Active loan at any time until it is returned, before or after the start date, and must give a cancellation reason (at most 280 characters). The other party is notified, with the reason.
  **Why:** Decision.
- **BR-31 Rule:** Only the lender can mark a loan returned, and only on or after its start date. Admins and borrowers cannot.
  **Why:** Decision.
- **BR-32 Rule:** A loan is overdue when it is Active and its end date is before today (UTC).
  **Why:** Brief; decision (cut-off, UTC).
- **BR-33 Rule:** Active Admins can view every loan in every status, with its automation activity, and every request in every status.
  **Why:** Brief; decision (requests added).

## Notifications
- **BR-34 Rule:** Request notification recipients:

  | Event | Recipient |
  |---|---|
  | Request created | Lender |
  | Request approved | Borrower |
  | Request declined by lender | Borrower |
  | Request auto-declined | Borrower |
  | Request cancelled by borrower | Lender (with reason, if given) |
  | Request cancelled because listing deleted or removed | Borrower |
  | Request cancelled because lender or borrower was blocked | The other party, told only that "the other Neighbor is no longer available" |
  | Loan cancelled by lender | Borrower (with reason) |
  | Loan cancelled by borrower | Lender (with reason) |
  | Loan marked returned | Borrower |

  A request refused at creation (BR-25 date checks, BR-26 own listing, BR-28 overlap with an Active loan) is never created, so it sends no notification.
  **Why:** Brief; decision.
- **BR-35 Rule:** Every notification goes through both channels: an email and a logged mock notification. There is no opt-out. A logged mock notification is stored in LendLoop with recipient, event, time and message. Admins can see the whole notification log. Neighbors see entries only as automation activity on loans they are part of (BR-43).
  **Why:** Decision.
- **BR-36 Rule:** A notification carries only the fields its message needs.
  **Why:** Brief (data minimisation).
- **BR-37 Rule:** The overdue reminder run happens once a day at 14:00 UTC. Each overdue loan gets exactly one overdue reminder, ever, sent to its borrower by the first run at which the loan is overdue. A loan returned or cancelled before then gets none. The reminder status is written back to LendLoop.
  **Why:** Brief (daily run); decision (14:00 UTC, one reminder per loan).

## Automation reliability
- **BR-38 Rule:** All data between LendLoop and the automation is signed with a shared secret and verified by the receiver, in both directions. Unsigned or wrongly signed data is rejected and changes nothing.
  **Why:** Brief (security).
- **BR-39 Rule:** Secrets live only in environment variables and automation credentials, never in code or exported workflows.
  **Why:** Brief (security).
- **BR-40 Rule:** Each notification produces at most one email, one logged mock notification and one write-back record; each invitation produces at most one invitation email; however many times they are retried.
  **Why:** Brief (idempotent write-backs); decision (no duplicate emails or log entries).
- **BR-41 Rule:** A notification is delivered only when its email is sent and its log entry is written; an invitation email is delivered when it is sent. Otherwise the run is a failed run, including a notification whose log was written but whose email was not sent.
  **Why:** Decision.
- **BR-42 Rule:** A failed run is retried automatically up to 3 times with increasing delays. If all 3 fail, it is shown to active Admins in the app, and an Admin can retry it. A retry delivers only the missing part.
  **Why:** Brief (retries, no silent failures); decision (count, Admin retry).

## Automation activity (bonus)
- **BR-43 Rule:** A loan's automation activity is visible only to that loan's lender, its borrower and active Admins.
  **Why:** Decision.

## Neighbor blocking
- **BR-44 Rule:** Any active Admin can block an Active Neighbor, giving a required block reason (at most 280 characters) that only Admins can see. Any active Admin can unblock a Blocked Neighbor.
  **Why:** Decision.
- **BR-45 Rule:** A Blocked Neighbor can sign in and sees a "your account is blocked" message. They can still see their Active loans and finish them: as lender, mark returned (BR-31) or cancel (BR-30); as borrower, cancel (BR-30). Every other action is refused on the server.
  **Why:** Decision: loans in progress must still be able to end.
- **BR-46 Rule:** When a Neighbor is blocked: their listings become hidden listings (off the board and the public page); every Pending request they made or received becomes Cancelled, and the other party is notified that "the other Neighbor is no longer available", without mention of the block. Their Active loans continue unchanged, including notifications and overdue reminders.
  **Why:** Decision.
- **BR-47 Rule:** A Blocked Neighbor is not emailed about the block; they learn of it at sign-in. Their email cannot be invited (BR-8) and cannot get a new account.
  **Why:** Decision; BR-1.
- **BR-48 Rule:** Unblocking restores full Neighbor access. Their hidden listings return to the board, and their Trusted Lender status (kept while blocked) applies again. Requests cancelled by the block stay Cancelled.
  **Why:** Decision.
