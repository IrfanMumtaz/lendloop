<!--
OWNER: Knowledge Base Writer (only). Content from PO, approved by a person in /sdlc-kickoff.
SINGLETON — what the product is. Every agent reads this before anything else.
DOD:
  - Someone who has never heard of the product can say what it does and for whom
  - Goals and non-goals stated explicitly
  - Unknowns marked TBD, never guessed
-->

# Product: Overview

## What it is
LendLoop is a neighborhood tool-lending board, built as a demo/assessment project (LendLoop is a fictional company). Neighbors create listings for tools they are willing to lend, with up to 3 optional tool photos. They send borrow requests for a date range, and approve or decline requests on their own listings. An approved request becomes a loan, which ends when the lender marks it returned or either party cancels it. Automated workflows send a request notification when a request is created or a request or loan changes status. They also send one overdue reminder for each overdue loan. Every notification goes out as an email and as a logged mock notification stored in LendLoop. Admins moderate the board. There is one shared board. Tagline: "Borrow what you need. Lend what you don't."

## Goals
- Let Visitors see every listing on the board with its availability status (name, category, photo; no owner details) and invite them to sign in. Showing every listing, not only available ones, goes beyond the brief at the user's request (BR-6).
- Let Neighbors:
  - set a display name at first sign-in, and change it later;
  - create, edit and delete their own listings;
  - send borrow requests for a date range;
  - approve or decline requests on their own listings;
  - see all their loans, as lender or borrower, in a Loans view;
  - cancel a Pending request they sent (reason optional);
  - cancel an Active loan as lender or borrower at any time until it is returned (reason required);
  - mark a loan of their own listing returned, from the loan's start date.
- Keep lenders and borrowers informed automatically. Every notification goes out by email and as a logged mock notification (a log stored in LendLoop that Admins can see):
  - a request notification for request and loan events, to the recipients in BR-34;
  - one overdue reminder to the borrower of each overdue loan, sent by the daily overdue run (BR-37).
- Let Admins moderate the board:
  - remove any listing;
  - see all loans and all requests;
  - see the full notification log;
  - mark and unmark Trusted Lenders, whose listings come first in signed-in browsing;
  - block and unblock Neighbors;
  - see and retry failed runs.
- Let Admins manage the Admin team: invite new Admins by email, cancel or release invitations, and deactivate or reactivate other Admins.
- Enforce the two roles (Admin and Neighbor), their statuses and ownership on the server, not only in the interface (BR-3).
- Keep every date and time in UTC, show times in each viewer's local timezone, and show date ranges as the same calendar days to everyone (BR-16).
- Make the automation secure and reliable:
  - every call signed and checked in both directions; replies are not signed (BR-38);
  - no secrets in code or exported workflows;
  - no duplicate records, reminders or log entries on retry; an email is resent only in the rare case in BR-40;
  - failed runs, including failed invitation emails and a missed daily overdue run (BR-37), are retried automatically up to 3 times and then shown to Admins, so nothing fails silently.
- (Bonus) Show recent automation activity on each loan, e.g. "Reminder sent 2 days ago".

## Non-goals
- Payments, deposits, rental fees or insurance.
- Owner details on the public page.
- Multiple neighborhoods or communities. There is one board.
- Notification channels other than email and the logged mock notification (e.g. Slack, Discord, SMS, push).
- Opting out of notification emails.
- Roles beyond Admin and Neighbor, custom roles, or editable permissions.
- Admins lending or borrowing. Admin accounts are for moderation only.
- Turning a Neighbor account into an Admin, or an Admin account into a Neighbor.
- Changing the invitation expiry in the app.
- Neighbors deleting their own account.
- In-app chat or messaging.
- Ratings or reviews.
- Native mobile apps.

## Success measures
- Every requirement in the project brief works and can be shown in a demo:
  - public page;
  - signed-in listing and borrowing flows;
  - the three personal views;
  - role rules enforced on the server;
  - both automation workflows, each sending an email and writing a logged mock notification;
  - signed integration in both directions;
  - idempotent write-backs;
  - failures that are visible, not silent.
- These additions also work and can be shown in a demo:
  - tool photos;
  - display names;
  - the Loans view;
  - Trusted Lender ordering;
  - Admin invitations by email, with cancel and release;
  - Admin deactivation and reactivation;
  - Neighbor blocking and unblocking;
  - request and loan cancellation;
  - the notification log;
  - retrying failed runs.
- (Bonus) Recent automation activity is visible on each loan.

## Current state
Greenfield. No product code yet. Web app. Stage: demo/assessment build. Technology choices are recorded in `architecture/tech-stack.md`.
