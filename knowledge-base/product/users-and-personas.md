<!--
OWNER: Knowledge Base Writer (only). Content from PO, approved by a person in /sdlc-kickoff.
SINGLETON — who uses the product. Feature specs name a persona from here instead of describing users again.
DOD:
  - Every user type that features are built for is listed
  - Access described in business terms (what they can see and do), not implementation
-->

# Product: Users and Personas

Terms as defined in `product/domain-glossary.md`. Rules referenced by number are in `product/business-rules.md`.

## Visitor
- **Who:** Anyone who opens LendLoop without signing in, typically a neighbor curious about what can be borrowed.
- **Goals:** See what tools are on the board and decide whether to sign in.
- **Access:**
  - Sees the public page: tagline and a read-only list of every listing on the board (not hidden, deleted or removed), newest first.
  - Each listing shows name, category, photo (or placeholder image) and availability status (BR-6).
  - Sees no owner details (including display names), Trusted Lender badge or grouping, requests or loans.
  - Can start sign-in. Can do nothing else.

## Neighbor
- **Who:** A signed-in member of the neighborhood. The brief calls this role "user".
  - When an account without a role signs in, it becomes a Neighbor unless it is the seed admin, has a Pending invitation, or is a lapsed invitee (BR-2).
  - The same person is a **lender** for their own listings and a **borrower** for requests they make.
  - A Neighbor never becomes an Admin (BR-1).
- **Goals:** Lend tools they aren't using; borrow tools they need for a set period; keep track of their listings, requests and loans; be told by email when something changes and when a loan is overdue.
- **Access:**
  - Sets a display name at first sign-in, before anything else, and can change it later. Other people see them by this name. They never see another account's email (BR-49).
  - Browses every listing on the board with its availability status and its lender's display name, filterable by category. Trusted Lenders' listings come first, newest first within each group (BR-22, BR-49).
  - Creates, edits and deletes only their own listings, each with 0 to 3 tool photos (BR-17). Cannot delete a listing that has an Active loan (BR-19).
  - Sends a borrow request for a date range. Cannot request their own listing, or dates that overlap an Active loan on that listing (BR-26, BR-28).
  - As borrower:
    - cancels their own Pending request (reason optional);
    - cancels an Active loan at any time until it is returned (reason required) (BR-27, BR-30).
  - As lender:
    - approves or declines Pending requests on their own listings;
    - cancels an Active loan (reason required);
    - is the only person who can mark a loan returned, and only from its start date (BR-30, BR-31).
  - Sees "My listings", "My requests", "Incoming requests" and "Loans". "Loans" lists every loan where they are the lender or the borrower, in every status, with Mark returned and Cancel loan where allowed. Request screens and Loans name the other party by display name (BR-49).
  - Receives notifications, by email and as a logged mock notification, for requests and loans they are part of (BR-34).
    - Notifications name the other party by display name, never by email. The block-cancellation notice stays generic (BR-49).
    - The borrower of an overdue loan gets one overdue reminder per loan, from the daily overdue run (BR-37).
    - There is no opt-out (BR-35).
  - Sees automation activity, drawn from the stored notification log, on loans they are the lender or borrower of (bonus, BR-43).
  - Cannot act on listings, requests or loans that don't involve them (BR-5).
  - Can be marked **Trusted Lender** by an Admin, and unmarked again. This is a status, not a role: a badge, plus their listings come first in signed-in browsing (BR-24).

### Blocked Neighbor
- Can sign in and sees a "your account is blocked" message instead of the display-name step (BR-45, BR-49).
- Can only see and finish their Active loans, in the Loans view: as lender, mark returned or cancel; as borrower, cancel. Everything else is refused, including changing their display name.
- Their listings are hidden. Their Pending requests, sent or received, are cancelled (BR-46).
- Is not emailed about the block (BR-47).
- Trusted Lender status is kept but has no effect while blocked.
- Unblocking restores everything except the requests that were cancelled by the block (BR-48).

### Lapsed invitee (note)
Neither a Neighbor nor an Admin: someone whose latest Admin invitation Expired or was Cancelled. Can sign in and sees a "no access" message. Sets no display name. Can do nothing until invited again or until an Admin releases the invitation (BR-12, BR-49). Not a persona that features are built for.

## Admin
- **Who:** A moderator of the board. An account becomes Admin only as the seed admin at its first sign-in, or by signing in while its email has a Pending invitation (BR-2). An Admin never becomes a Neighbor (BR-1).
- **Goals:** Keep the board trustworthy, keep the automation healthy, and manage who is an Admin.
- **Access:** Every active Admin can do all of the following. Admins have no permission levels.
  - Set a display name at first sign-in, before anything else, and change it later (BR-49).
  - See account emails next to display names, in Admin tables only (BR-49).
  - Browse the board like a Neighbor, with Trusted Lender ordering and lenders' display names (BR-22).
  - Remove any listing, whole listing only (BR-20).
  - View all loans and all requests, in every status, with automation activity on each loan (BR-33). Admins have no Neighbor "Loans" view.
  - View the full notification log (BR-35).
  - Mark or unmark a Neighbor as Trusted Lender (BR-24).
  - Block a Neighbor, with a required block reason that only Admins see, and unblock them (BR-44).
  - View failed runs, including failed invitation emails and missed daily overdue runs, and retry them (BR-42).
  - Invite a new Admin by email. The invitation is refused for the email of an active or deactivated Admin, a Neighbor (active or blocked), or an email that already has a Pending invitation (BR-8).
  - Cancel any Pending invitation, and release Expired or Cancelled invitations (BR-10, BR-12).
  - Deactivate another Admin, including the seed admin, but never themselves. Reactivate a deactivated Admin (BR-13, BR-15).
  - Cannot create listings, request, approve, decline, cancel requests or loans, or mark loans returned (BR-4).

### Deactivated Admin
- Can sign in and sees a "no access" message instead of the display-name step. Can do nothing else, including changing their display name, until an active Admin reactivates them (BR-14, BR-49).
- Their email can't be invited again and can't become a Neighbor.
- Invitations they sent stay valid until they expire or are cancelled (BR-11).
