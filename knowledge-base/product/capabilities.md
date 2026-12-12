<!--
OWNER: Knowledge Base Writer (only). Content from PO, approved by a person in /sdlc-kickoff.
SINGLETON — what the product already does or is committed to doing. Lets PO tell a new feature from a change to an existing one.
DOD:
  - Grouped by product area
  - Status is live or planned; nothing speculative
-->

# Product: Capabilities

Rules referenced by number are in `product/business-rules.md`.

| Area | Capability | Status | Personas |
|---|---|---|---|
| Public page | Show LendLoop name and tagline | planned | Visitor |
| Public page | Read-only list of all listings on the board: name, category, photo (placeholder if none) and availability status, newest first; no owner details, no Trusted Lender badge (BR-6) | planned | Visitor |
| Public page | "Sign in to lend or borrow" entry point | planned | Visitor |
| Accounts & access | Sign in / sign out | planned | Visitor, Neighbor, Admin |
| Accounts & access | Role given at first sign-in: seed admin, Pending invitation, lapsed invitee or Neighbor (BR-2) | planned | Neighbor, Admin |
| Accounts & access | Set display name at first sign-in, before anything else; active Neighbors and Admins only (BR-49) | planned | Neighbor, Admin |
| Accounts & access | Edit own display name; refused for Blocked Neighbors and Deactivated Admins (BR-49) | planned | Neighbor, Admin |
| Accounts & access | Two fixed roles plus statuses and ownership enforced on the server for every action (BR-3) | planned | N/A: system |
| Accounts & access | Invite a new Admin by real invitation email | planned | Admin |
| Accounts & access | Invitation refused, with a clear message, for an email of an active or deactivated Admin, a Neighbor (active or blocked), or one with a Pending invitation (BR-8) | planned | Admin |
| Accounts & access | Cancel a Pending invitation | planned | Admin |
| Accounts & access | Invitations expire after a fixed period set in configuration (7 days) (BR-9) | planned | Admin |
| Accounts & access | Failed invitation email is a failed run; the invitation stays Pending (BR-7) | planned | Admin |
| Accounts & access | Lapsed invitee sees a "no access" message until invited again or released (BR-12) | planned | N/A: no role |
| Accounts & access | Release an Expired or Cancelled invitation (BR-12) | planned | Admin |
| Accounts & access | Deactivate another Admin, including the seed admin (never yourself) | planned | Admin |
| Accounts & access | Reactivate a deactivated Admin | planned | Admin |
| Accounts & access | Deactivated Admin sees a "no access" message and can do nothing else (BR-14) | planned | Admin |
| Accounts & access | Blocked Neighbor sees a "your account is blocked" message and can only finish their Active loans, in the Loans view (BR-45) | planned | Neighbor |
| Accounts & access | Dates and times kept in UTC; times shown in the viewer's local timezone; date ranges show the same calendar days to everyone; the earliest selectable start day is UTC today; moments when a rule changes at a UTC day boundary (mark returned, overdue, approval cut-off) are shown in local time (BR-16) | planned | Visitor, Neighbor, Admin |
| Listings | Create a listing: name, category, condition, short description, 0 to 3 tool photos (BR-17) | planned | Neighbor |
| Listings | Edit own listings, including photos | planned | Neighbor |
| Listings | Delete own listing; refused while it has an Active loan (BR-19) | planned | Neighbor |
| Listings | On delete or removal, Pending requests are cancelled and their borrowers notified (BR-21) | planned | Neighbor |
| Listings | An Active loan on a deleted or removed listing stays and can still be cancelled, marked returned and reminded (BR-21) | planned | Neighbor, Admin |
| Listings | Placeholder image for listings with no photo | planned | Visitor, Neighbor, Admin |
| Listings | Browse all listings on the board with availability status, filterable by category | planned | Neighbor, Admin |
| Listings | Lender's display name shown on listings in signed-in views (browsing, request screens, Loans); never on the public page (BR-49) | planned | Neighbor, Admin |
| Listings | Trusted Lenders' listings first, newest first within each group (BR-22) | planned | Neighbor, Admin |
| Listings | Trusted Lender badge on Trusted Lenders' listings in signed-in views | planned | Neighbor, Admin |
| Listings | "My listings" view | planned | Neighbor |
| Borrowing | Send a borrow request for a date range | planned | Neighbor |
| Borrowing | Request refused if it is for the Neighbor's own listing or its dates overlap an Active loan (BR-26, BR-28) | planned | Neighbor |
| Borrowing | Approve or decline Pending requests on own listings | planned | Neighbor |
| Borrowing | Overlapping Pending requests are auto-declined when one is approved (BR-28) | planned | Neighbor |
| Borrowing | Borrower cancels own Pending request, reason optional (BR-27) | planned | Neighbor |
| Borrowing | Lender or borrower cancels an Active loan at any time until it is returned, reason required; the other party is notified (BR-30) | planned | Neighbor |
| Borrowing | Mark a loan returned: lender only, from the loan's start date (BR-31) | planned | Neighbor |
| Borrowing | "My requests" view | planned | Neighbor |
| Borrowing | "Incoming requests" view | planned | Neighbor |
| Borrowing | "Loans" view: the Neighbor's loans as lender or borrower, in every status, with Mark returned and Cancel loan where allowed; a Blocked Neighbor sees only their Active loans (BR-45) | planned | Neighbor |
| Administration | Remove any listing (whole listing only) (BR-20) | planned | Admin |
| Administration | View all loans in every status, with automation activity (BR-33) | planned | Admin |
| Administration | View all requests in every status (BR-33) | planned | Admin |
| Administration | Admin tables show each account's email next to its display name; Neighbors never see another account's email (BR-49) | planned | Admin |
| Administration | View the full notification log (BR-35) | planned | Admin |
| Administration | Mark or unmark a Neighbor as Trusted Lender (BR-24) | planned | Admin |
| Administration | Block a Neighbor (block reason required, seen only by Admins) and unblock them. Blocking hides their listings and cancels their Pending requests; the other parties are notified without mention of the block (BR-44 to BR-48) | planned | Admin |
| Administration | View failed runs, including invitation emails and missed daily overdue runs | planned | Admin |
| Administration | Retry a failed run from the app | planned | Admin |
| Notifications & automation | Request notification for request and loan events (including loan cancellations, returns and block cancellations), recipients per BR-34, always by both email and logged mock notification; names the other party by display name, never by email; the block-cancellation notice stays generic (BR-34, BR-49) | planned | Neighbor |
| Notifications & automation | Overdue reminder: one reminder per overdue loan, sent to its borrower by the daily overdue run, by both email and logged mock notification, with reminder status written back (BR-37) | planned | Neighbor |
| Notifications & automation | Logged mock notifications stored in LendLoop as the notification log (BR-35) | planned | Admin |
| Notifications & automation | A notification whose email fails is a failed run even if its log entry was written; a retry delivers only the missing part (BR-41, BR-42) | planned | N/A: system, Admin |
| Notifications & automation | Every call between LendLoop and the automation signed and checked in both directions, replies not signed; secrets kept out of code and exported workflows (BR-38, BR-39) | planned | N/A: system |
| Notifications & automation | Retries never create duplicate records, reminders or log entries; an email may be resent only if the automation failed after sending it but before recording it (BR-40) | planned | N/A: system |
| Notifications & automation | Failed runs, including invitation emails and a missed daily overdue run, are retried automatically up to 3 times with increasing delays, then shown to Admins (BR-37, BR-42) | planned | Admin |
| Notifications & automation | (Bonus) Recent automation activity on each loan, e.g. "Reminder sent 2 days ago" (BR-43) | planned (bonus) | Neighbor (own loans as lender or borrower), Admin |
