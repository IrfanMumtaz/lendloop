<!--
OWNER: Knowledge Base Writer (only). Content from BA, approved by a person in /sdlc-kickoff.
SINGLETON — the product's vocabulary. Agents use these terms exactly, in docs and in code names.
DOD:
  - Every domain term that appears in product docs is defined here
  - Terms that are easy to confuse are distinguished
-->

# Product: Domain Glossary

Personas (Visitor, Neighbor, Admin) and their access: `product/users-and-personas.md`. Rules: `product/business-rules.md`. This doc defines words only.

## People and accounts
| Term | Meaning in this product | Not to be confused with |
|---|---|---|
| LendLoop | The product: a fictional company's neighborhood tool-lending board. | Board |
| Account | One signed-in identity, identified by its account email. Has at most one role and, once it has a role, a display name. | User |
| Account email | The email address that identifies an account and receives its emails. Shown only to Admins, in Admin tables; Neighbors never see another account's email. | Display name, Email (the channel) |
| Display name | The name a Neighbor or Admin chooses (2 to 40 characters, need not be unique) and can change later while active. How people are named to each other in the app and in notifications, except the one notice that names no one (BR-46). Never on the public page. | Account email |
| User | Avoid as a domain term. The brief's "user" role is **Neighbor**; the identity is an **account**. | Neighbor, Account |
| Role | One of exactly two fixed roles, **Neighbor** or **Admin**. Once given, never changes. | Trusted Lender, Neighbor status (statuses, not roles) |
| Visitor | Someone using LendLoop without signing in. Not a role. | Neighbor |
| Neighbor | An account with the Neighbor role: lends and borrows tools. | Lender, Borrower |
| Neighbor status | **Active** (normal) or **Blocked** (set by an Admin). | Admin active/deactivated |
| Blocked Neighbor | A Neighbor an Admin has blocked. Can sign in, sees a "your account is blocked" message, and can only see (in the Loans view) and finish their Active loans. | Deactivated Admin, Lapsed invitee |
| Block / Unblock | An active Admin switches a Neighbor to Blocked (with a block reason), or back to Active. | Deactivate, Remove |
| Block reason | Required text (at most 280 characters) an Admin gives when blocking. Seen only by Admins. | Cancellation reason |
| Admin | An account with the Admin role: moderates the board and manages Admins. Never lends or borrows. | Seed admin |
| Active Admin | An Admin not currently deactivated. Only active Admins can do Admin actions. | Deactivated Admin |
| Deactivated Admin | An Admin switched off by another Admin. Can sign in, sees a "no access" message, can do nothing else. | Lapsed invitee, Blocked Neighbor |
| Deactivate / Reactivate | Switch an Admin from active to deactivated, or back. Done by another active Admin. | Block, Delete, Remove |
| Seed admin | The one email named in configuration whose account becomes Admin at its first sign-in. Afterwards an ordinary Admin. | Admin invitation |
| Admin invitation | An emailed offer from an Admin that makes the invited email's account an Admin when it signs in while the invitation is Pending. | Seed admin |
| Invitation email | The real email that delivers an Admin invitation. | Notification |
| Invitation status | **Pending** (sent, not used, under 7 days old), **Accepted** (used at sign-in), **Expired** (7 days passed while Pending), **Cancelled** (an Admin cancelled it while Pending), **Released** (an Admin released it after it Expired or was Cancelled). | Request status |
| Lapsed invitee | Someone whose email's latest invitation is Expired or Cancelled (not Released), who has no role yet. Can sign in, sees a "no access" message, can do nothing else. | Deactivated Admin, Blocked Neighbor |
| Release (an invitation) | An active Admin, from the invitations list, clears an Expired or Cancelled invitation so its email becomes a Neighbor at next sign-in. | Cancel (an invitation) |
| Lender | The Neighbor who owns a listing, in relation to that listing and its requests and loans. | Trusted Lender, Borrower |
| Borrower | The Neighbor who made a borrow request, in relation to that request and its loan. | Lender |
| Trusted Lender | A status on a Neighbor, set and unset by Admins. Shows a badge and puts that Neighbor's listings first in signed-in browsing. Not a role. Kept but without effect while the Neighbor is blocked. | Role, Lender |
| Trusted Lender badge | The mark shown on a Trusted Lender's listings in signed-in views. Never on the public page. | — |

## Tools and listings
| Term | Meaning in this product | Not to be confused with |
|---|---|---|
| Tool | The physical item a Neighbor is willing to lend. | Listing |
| Listing | A tool's entry on the board, owned by one lender: name, category, condition, short description, 0 to 3 tool photos. In signed-in views it also shows the lender's display name. "List a tool" = create a listing. | Tool |
| Board | The single shared set of all current listings: not deleted, not removed, not hidden. There is exactly one. | Public page |
| Hidden listing | A listing whose lender is a Blocked Neighbor. Off the board and the public page; returns when the lender is unblocked. | Removed listing |
| Public page | The signed-out page: LendLoop name, tagline, read-only list of every listing on the board (name, category, photo, availability status), and the sign-in entry point. | Board |
| Category | The kind of tool, one of: Power tools, Hand tools, Garden, Kitchen, Camping, Cleaning, Other. | Condition |
| Condition | The tool's state as stated by its lender, one of: New, Like new, Good, Fair, Worn. | Availability status |
| Tool photo | An optional image on a listing. 0 to 3 per listing. | Placeholder image |
| Placeholder image | The standard image shown for a listing with no tool photos. | Tool photo |
| Availability status | **On loan**: the listing has an Active loan whose date range includes today, or an overdue loan. **Available**: otherwise. | Request status, Loan status, Condition |
| Delete (a listing) | The lender takes down their own listing. Permanent. | Remove, Hidden listing |
| Remove (a listing) | An Admin takes down any listing, as moderation. Whole listing only. Permanent. | Delete, Hidden listing |
| My listings | The Neighbor's view of the listings they own. | Incoming requests |
| My requests | The Neighbor's view of borrow requests they made, as borrower. | Incoming requests |
| Incoming requests | The Neighbor's view of borrow requests for their listings, as lender. | My requests |
| Loans (view) | The Neighbor's view of loans where they are the lender or the borrower, in every loan status, with Mark returned and Cancel (a loan) where allowed. A Blocked Neighbor sees only their Active loans there. | All loans (view), My requests |
| All loans (view) | The Admin view of every loan in every status, with automation activity. | Loans (view) |

## Borrowing
| Term | Meaning in this product | Not to be confused with |
|---|---|---|
| UTC day | A calendar day in UTC, from 00:00 to 24:00 UTC. LendLoop's "today" and every rule that depends on the day use UTC days. Where such a rule changes at the start of a UTC day, the interface shows that moment in the viewer's local time. | Viewer's local day |
| Borrow request (request) | A borrower's ask to borrow one listing's tool for a date range. Has a request status. Once approved, it continues as a loan. | Loan, Signed payload |
| Date range | The first and last calendar day the borrower wants the tool, both included. Shown as the same dates to every viewer, whatever their timezone. Rules compare it with UTC days. | — |
| Overlap | Two date ranges on the same listing that share at least one day. | — |
| Request status | **Pending** (awaiting the lender), **Approved** (lender said yes; a loan now exists), **Declined** (lender said no, or auto-declined), **Cancelled** (withdrawn by the borrower, or closed by LendLoop because the listing was deleted or removed or a party was blocked). Approved, Declined and Cancelled are final. | Loan status |
| Approve / Decline | The lender's yes or no to a Pending request. | Cancel |
| Auto-decline | LendLoop declining a Pending request automatically because the lender approved an overlapping request on the same listing. | Decline |
| Cancel (a request) | The borrower withdraws their own Pending request, optionally with a cancellation reason. | Cancel (a loan), Decline |
| Loan | The lending of a tool that starts when a request is approved, for that request's date range. Has a loan status. | Borrow request |
| Loan status | **Active** (approved, not yet returned or cancelled), **Returned** (lender marked it returned), **Cancelled** (lender or borrower cancelled it, with a reason). Returned and Cancelled are final. | Request status |
| Cancel (a loan) | The lender or the borrower ends an Active loan at any time before it is returned, giving a cancellation reason. | Mark returned |
| Cancellation reason | Text (at most 280 characters) the person cancelling gives; shown to the other party. Required to cancel a loan, optional to cancel a Pending request. | Block reason |
| Mark returned | The lender records that the tool came back. Only the lender, only from the start of the loan's start date (UTC day). Ends the loan. | Cancel (a loan) |
| Overdue loan | An Active loan whose end date is before today (UTC), i.e. overdue from the start of the UTC day after its end date. Not a separate status. | — |

## Notifications and automation
| Term | Meaning in this product | Not to be confused with |
|---|---|---|
| Notification | A message LendLoop sends a Neighbor about a request or loan. Always delivered through both channels: email and logged mock notification. | Invitation email, Overdue reminder |
| Request notification | A notification sent when a request is created, or a request or loan status changes. | Overdue reminder |
| Overdue reminder | The one notification sent to the borrower of an overdue loan by the daily overdue run (14:00 UTC). | Request notification |
| Email | A real email to the account email. One of the two channels. | Logged mock notification, Account email |
| Logged mock notification | A record stored in LendLoop for each notification: recipient, event, time, message. The other of the two channels. | Email, Automation activity |
| Notification log | All logged mock notifications. Admins can see all of it. | Automation activity |
| Reminder status | The result of an overdue reminder (sent or failed), recorded back in LendLoop. | Loan status |
| Automation workflow | One automated process. Two required: the request notification workflow and the overdue reminder workflow. | Automation run |
| Automation run | One attempt to deliver one notification or one invitation email, or the daily overdue run (the overdue reminder workflow's run for one UTC day). | Automation workflow |
| Failed run | An automation run where something it had to deliver did not succeed, including a notification whose log was written but whose email was not sent, or a daily overdue run that has not happened by 15:00 UTC. | — |
| Retry | Running a failed run again, automatically or by an Admin. Delivers only what is missing; never duplicates, except the rare repeated email in BR-40. | — |
| Write-back | The automation recording a result (e.g. reminder status) back into LendLoop. | — |
| Signed payload | The data of a call between LendLoop and the automation, in either direction, with a signature the receiver checks. Replies on the same connection are not signed. | Borrow request |
| Automation activity | Recent automation events on a loan, from its notification log entries, e.g. "Reminder sent 2 days ago" (bonus). | Notification log |
