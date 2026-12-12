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
- **BR-2 Rule:** When an account without a role signs in, the first matching case applies: (1) email is the seed admin email in configuration → Admin; (2) email has a Pending invitation → Admin, invitation becomes Accepted; (3) email is a lapsed invitee → no role, "no access" message (BR-12); (4) otherwise → Neighbor. Emails are compared case-insensitively. Once the role is given, an active Neighbor or active Admin with no display name sets one before anything else (BR-49). A lapsed invitee, Blocked Neighbor or deactivated Admin gets no display-name step and sees their message instead (BR-12, BR-45, BR-14).
  **Why:** Decision.
- **BR-3 Rule:** Every action is checked on the server for role, status (Admin active/deactivated, Neighbor active/blocked) and ownership. A failed check refuses the action and changes nothing, whatever the interface allowed.
  **Why:** Brief: access control enforced in backend functions, not only the UI.
- **BR-4 Rule:** Admins cannot create listings, request, approve, decline, cancel requests or loans, or mark loans returned.
  **Why:** Decision: Admins are moderation-only.
- **BR-5 Rule:** A Neighbor can create, edit and delete only their own listings, and act only on requests and loans where they are the lender or borrower.
  **Why:** Brief.
- **BR-6 Rule:** The public page shows every listing on the board, newest first, with name, category, photo (or placeholder) and availability status. It never shows owner details (including the lender's display name), the Trusted Lender badge or grouping, requests or loans.
  **Why:** Brief (owner privacy); decision (photos, all listings with status).
- **BR-49 Rule:** Every Neighbor and Admin has a display name.
  - Free text, 2 to 40 characters, counted after trimming leading and trailing spaces; a name of only spaces is refused. It does not need to be unique.
  - An active Neighbor or active Admin with no display name must set one before anything else, normally at the first sign-in that gave the role (BR-2). Until it is set, every other action is refused on the server. A Blocked Neighbor, deactivated Admin or lapsed invitee never gets this step.
  - Its owner can change it at any time from the account menu, under the same limits, while active. A Blocked Neighbor or deactivated Admin cannot change it (BR-14, BR-45).
  - Wherever the app or a notification names one person to another, it uses the display name. One exception: the notice that a request was cancelled because a Neighbor was blocked names no one (BR-34, BR-46).
  - Admins see both display name and account email, in Admin tables only. An account with no display name shows its account email only there. Neighbors never see another account's email, in the app or in notifications.
  - The display name never appears on the public page (BR-6).
  - A logged mock notification keeps the display name as it was when sent. App views show the current display name.
  **Why:** Decision (design stage): people need a readable name without exposing emails.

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
- **BR-14 Rule:** A deactivated Admin can sign in, sees a "no access" message, and every action, including changing their display name, is refused on the server. Their email cannot be invited and cannot become a Neighbor.
  **Why:** Decision.
- **BR-15 Rule:** Any active Admin can reactivate a deactivated Admin, restoring full Admin access.
  **Why:** Decision.

## Dates and times
- **BR-16 Rule:** All dates and times are stored and computed in UTC. "Today" is the current UTC day, and every day-based rule uses UTC days: the start-date check (BR-25), approving a Pending request (BR-27), marking returned (BR-31) and the overdue cut-off (BR-32). In the interface:
  - Times (e.g. notification log entries, invitation sent and expiry times) are shown in the viewer's local timezone.
  - Date ranges are calendar days and show the same dates to every viewer.
  - The date picker's earliest selectable start day is UTC today. For example, a GMT+5 viewer between 00:00 and 05:00 local time can still pick the previous local date, because it is still today in UTC.
  - Where a rule changes at the start of a UTC day, the interface shows that moment in the viewer's local time. This covers: when a loan can be marked returned, when it becomes overdue, and when a Pending request can no longer be approved. Example: for a GMT+5 viewer, a loan ending 12 Dec is shown as overdue from 13 Dec 05:00 local time.
  **Why:** Decision.

## Listings
- **BR-17 Rule:** A listing needs a name (required, at most 60 characters), a category and a condition (each required, from the lists in the glossary), and a short description (required, at most 280 characters). It has 0 to 3 tool photos; a fourth is refused. Each tool photo must be JPEG, PNG or WebP and at most 2 MB. A photo that breaks this is refused with a message naming the rule broken.
  **Why:** Brief (fields); decision (limits, lists, photos, photo formats and size).
- **BR-18 Rule:** A listing with no photos shows the placeholder image everywhere.
  **Why:** Decision.
- **BR-19 Rule:** Only the lender edits or deletes a listing, and only while the lender is not blocked. Editing is allowed at any time. Deleting is refused while the listing has an Active loan.
  **Why:** Brief; decision.
- **BR-20 Rule:** Any active Admin can remove any listing at any time, even with an Active loan. Whole listing only: no editing, no removing single photos.
  **Why:** Brief; decision.
- **BR-21 Rule:** When a listing is deleted or removed: it leaves the board and the public page; its Pending requests become Cancelled and each borrower is notified; an Active loan stays visible to its lender, borrower and Admins, can still be cancelled or marked returned under BR-30 and BR-31, and still gets its overdue reminder; all request, loan and automation history is kept. The lender is not notified of an Admin removal.
  **Why:** Decision.

## Browsing and availability
- **BR-22 Rule:** Signed-in browsing (Neighbors and Admins) shows every listing on the board with its availability status, filterable by category. Trusted Lenders' listings come first, then all others. Within each group, newest listing first. In signed-in views (browsing, request screens and the Loans view), each listing shows its lender's display name (BR-49). It never shows on the public page (BR-6).
  **Why:** Brief; decision (ordering, lender display name).
- **BR-23 Rule:** A listing is **On loan** when it has an Active loan whose date range includes today (UTC, BR-16), or an overdue loan; otherwise **Available**.
  **Why:** Decision.

## Trusted Lender
- **BR-24 Rule:** Only a Neighbor can be a Trusted Lender. Any active Admin can set or unset it. The badge and ordering change at once for all that Neighbor's listings. While the Neighbor is blocked, the status is kept but has no effect (BR-48).
  **Why:** Brief; decision.

## Borrow requests
- **BR-25 Rule:** A request is for one listing and one date range. When the request is created, the start date must be today (UTC, BR-16) or later and the end date on or after the start date. There is no maximum length. A request that breaks either check is refused with a message naming the rule broken.
  **Why:** Brief (date range); decision (date checks, no maximum length).
- **BR-26 Rule:** A Neighbor cannot request their own listing.
  **Why:** Decision.
- **BR-27 Rule:** Request transitions, all from Pending only: lender approves → Approved (a loan is created, BR-29); lender declines → Declined; auto-decline → Declined (BR-28); borrower cancels → Cancelled, with an optional cancellation reason (at most 280 characters, shown to the lender); listing deleted or removed → Cancelled (BR-21); lender or borrower blocked → Cancelled (BR-46). A Pending request whose start date is before today (UTC, BR-16) cannot be approved. Approved, Declined and Cancelled are final.
  **Why:** Brief; decision.
- **BR-28 Rule:** A listing can have several Pending requests, including ones that overlap each other. Creating a request that overlaps an Active loan on the same listing is refused with a message. Approving a request is refused if it overlaps an Active loan on the same listing; only dates count, so an overdue loan does not block a later, non-overlapping approval. When a request is approved, every other Pending request on that listing that overlaps it is auto-declined and its borrower notified.
  **Why:** Decision: no double-booking.

## Loans
- **BR-29 Rule:** Approving a request creates a loan with status Active. A loan ends as Returned or Cancelled; both are final.
  **Why:** Decision.
- **BR-30 Rule:** The lender or the borrower can cancel an Active loan at any time until it is returned, before or after the start date, and must give a cancellation reason (at most 280 characters). The other party is notified, with the reason.
  **Why:** Decision.
- **BR-31 Rule:** Only the lender can mark a loan returned, and only when today (UTC, BR-16) is on or after its start date. Admins and borrowers cannot.
  **Why:** Decision.
- **BR-32 Rule:** A loan is overdue when it is Active and its end date is before today (UTC, BR-16).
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
  | Request cancelled because lender or borrower was blocked | The other party, told only that "the other Neighbor is no longer available"; names no one |
  | Loan cancelled by lender | Borrower (with reason) |
  | Loan cancelled by borrower | Lender (with reason) |
  | Loan marked returned | Borrower |

  A request refused at creation (BR-25 date checks, BR-26 own listing, BR-28 overlap with an Active loan) is never created, so it sends no notification.
  **Why:** Brief; decision.
- **BR-35 Rule:** Every notification goes through both channels: an email and a logged mock notification. There is no opt-out. A logged mock notification is stored in LendLoop with recipient, event, time and message. Admins can see the whole notification log. Neighbors see entries only as automation activity on loans they are part of (BR-43).
  **Why:** Decision.
- **BR-36 Rule:** A notification carries only the fields its message needs. It may name the other party by display name (BR-49), except the block-cancellation notice, which names no one (BR-46). It never carries another account's email.
  **Why:** Brief (data minimisation); decision (display names; block privacy).
- **BR-37 Rule:** The daily overdue run happens once a day at 14:00 UTC. Each overdue loan gets exactly one overdue reminder, ever, sent to its borrower by the first daily overdue run at which the loan is overdue. A loan returned or cancelled before then gets none. The reminder status is written back to LendLoop.
  - Each daily overdue run belongs to its own UTC day. It sends reminders only for loans that were overdue as of that UTC day (BR-32).
  - If the daily run has not happened by 15:00 UTC, it is a failed run (BR-42), and its retries run it later. Every retry of that run, automatic or by an Admin, still checks which loans were overdue as of the run's own UTC day, even if the retry happens after 24:00 UTC.
  - Loans that become overdue after that day are picked up by the next day's 14:00 UTC run.
  - No loan ever gets a second overdue reminder, however many runs or retries there are (BR-40). The only possible repeat is the reminder's email, in the BR-40 exception.
  **Why:** Brief (daily run); decision (14:00 UTC, one reminder per loan, missed run is a failed run, missed run belongs to its own UTC day).

## Automation reliability
- **BR-38 Rule:** Every call between LendLoop and the automation, in either direction, is signed with a shared secret and checked by the receiver. An unsigned or wrongly signed call is rejected and changes nothing. The reply to a call, on the same connection, is not signed.
  **Why:** Brief (security); decision (replies not signed).
- **BR-39 Rule:** Secrets live only in environment variables and automation credentials, never in code or exported workflows.
  **Why:** Brief (security).
- **BR-40 Rule:** However many times it is retried, each notification produces at most one email, one logged mock notification and one write-back record, and each invitation produces at most one invitation email.
  - Exception: if the automation fails after sending an email (notification or invitation) but before recording that it was sent, a retry may send that email again.
  - The logged mock notification and the write-back record are never duplicated, even then.
  **Why:** Brief (idempotent write-backs); decision (no duplicate emails or log entries; the email exception accepted).
- **BR-41 Rule:** A notification is delivered only when its email is sent and its log entry is written; an invitation email is delivered when it is sent. Otherwise the run is a failed run, including a notification whose log was written but whose email was not sent. A daily overdue run that has not happened by 15:00 UTC is also a failed run (BR-37).
  **Why:** Decision.
- **BR-42 Rule:** A failed run is retried automatically up to 3 times with increasing delays. If all 3 fail, it is shown to active Admins in the app, and an Admin can retry it. A retry delivers only the missing part (apart from the BR-40 exception).
  **Why:** Brief (retries, no silent failures); decision (count, Admin retry).

## Automation activity (bonus)
- **BR-43 Rule:** A loan's automation activity is visible only to that loan's lender, its borrower and active Admins.
  **Why:** Decision.

## Neighbor blocking
- **BR-44 Rule:** Any active Admin can block an Active Neighbor, giving a required block reason (at most 280 characters) that only Admins can see. Any active Admin can unblock a Blocked Neighbor.
  **Why:** Decision.
- **BR-45 Rule:** A Blocked Neighbor can sign in and sees a "your account is blocked" message. They can still see their Active loans, in the Loans view and nowhere else, and finish them: as lender, mark returned (BR-31) or cancel (BR-30); as borrower, cancel (BR-30). Every other action, including changing their display name, is refused on the server.
  **Why:** Decision: loans in progress must still be able to end.
- **BR-46 Rule:** When a Neighbor is blocked: their listings become hidden listings (off the board and the public page); every Pending request they made or received becomes Cancelled, and the other party is notified that "the other Neighbor is no longer available". The notice names no one and does not mention the block, so it cannot hint at who was blocked. Their Active loans continue unchanged, including notifications and overdue reminders.
  **Why:** Decision (block privacy).
- **BR-47 Rule:** A Blocked Neighbor is not emailed about the block; they learn of it at sign-in. Their email cannot be invited (BR-8) and cannot get a new account.
  **Why:** Decision; BR-1.
- **BR-48 Rule:** Unblocking restores full Neighbor access. Their hidden listings return to the board, and their Trusted Lender status (kept while blocked) applies again. Requests cancelled by the block stay Cancelled.
  **Why:** Decision.
