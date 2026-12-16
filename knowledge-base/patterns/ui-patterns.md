<!--
OWNER: Knowledge Base Writer (only). Content from UI/UX.
This file is a SINGLETON — this topic lives here and nowhere else. Feature
docs must link to specific sections here, never restate this content.
Visual tokens and component styling live in design-system.md; this file
covers how the interface behaves.
-->

# Pattern: UI Patterns

## When to use
Any user-facing feature: screens, forms, messages, navigation.

## Convention
How things look (tokens, badges, buttons, dialogs, panels): `patterns/design-system.md` ("DS" below). Terms: `product/domain-glossary.md`. Rules: `product/business-rules.md`. Time handling: `architecture/system-overview.md`, Time and timezone.

### 1. Platforms and responsive behavior
- Web only (Next.js). No native apps. Phone and laptop are used equally: Neighbors mostly on a phone, Admins and reviewers on a laptop. Every Neighbor screen is designed for both; Admin screens are laptop-first and must still work on a phone.
- Two breakpoints. 900px: below it the Admin side navigation becomes a scrolling tab strip above the content (DS, Lists and Tables). 720px: below it, one column, bottom tab bar, list rows stack, tab strips scroll sideways, wide tables keep their columns and scroll sideways in their frame (DS, Layout). Never reflow a table into cards.
- Desktop top bar: as DS, Navigation. "List a tool" shows for active Neighbors only.
- Phone top bar (below 720px): slim; wordmark left; on the right, "List a tool" (small primary, active Neighbors only) and the avatar.
- The avatar (desktop and phone) opens the account menu:
  | Who | Menu items |
  |---|---|
  | Active Neighbor, active Admin | "Edit display name", "Sign out" |
  | Blocked Neighbor, Deactivated Admin, lapsed invitee | "Sign out" only |
- Nothing depends on hover: every hover-revealed thing is also reachable by tap and keyboard.
- The fixed bars never cover the focused element or the last row: reserve their height at the page edges and in scroll padding.

### 2. Navigation and page structure
| Persona | Sections (desktop top bar = phone bottom bar) | Lands on |
|---|---|---|
| Visitor | Public page only: name, tagline, read-only listings, "Sign in to lend or borrow" (BR-6) | Public page |
| Neighbor | Board · My listings · Requests (tabs: Incoming requests, My requests) · Loans (loans where they're lender or borrower) | Board |
| Admin | Board · Admin (a side navigation inside Admin: Loans, Requests, Notification log, Failed runs, Neighbors, Admins; each section opens with its heading and a one-line hint) | Admin |
| Blocked Neighbor | Restricted panel, plus Loans showing their Active loans only (BR-45) | Restricted panel |
| Deactivated Admin, lapsed invitee | "No access" restricted panel and Sign out only (BR-12, BR-14) | Restricted panel |
- The current section has `aria-current="page"` (DS, Navigation).
- Requests count pill = number of Pending incoming requests, supplied by the server. No other nav pills.
- A signed-out person opening a signed-in route is sent to sign-in.
- **First sign-in:** an active Neighbor or active Admin with no display name is asked for one (BR-49) before reaching their landing screen. Blocked Neighbors, Deactivated Admins and lapsed invitees aren't asked; they see their restricted message instead.
- One page title per screen, matching its nav label. Different views of the same things are tabs with count pills (DS, Lists and Tables).
- **Never shown:** actions a persona can never take, by role, status or ownership (no "List a tool" for Admins, no Approve on another lender's request, no "Edit display name" for a Blocked Neighbor). The server still checks everything (BR-3).
- **Shown disabled, with a reason:** actions the persona can take, but not now. The hint below or beside the control gives the reason and, where there is one, the local time it becomes possible. The reason and the moment come from the server; the web app never computes "today". Examples:
  - Mark returned before the start date: "You can mark this returned from 05:00 on 12 Dec (your time)."
  - Delete with an Active loan: "You can delete this listing once its loan ends."
  - Approve after the start date has passed: "The start date has passed, so this request can't be approved."
- If the server refuses anyway (the data changed in between), the named-rule refusal in §6 applies.

### 3. Voice and content
- Warm and plain-spoken, like a helpful neighbor; never corporate. Speak to the reader as "you"; contractions are fine ("You can't undo this.").
- Use glossary terms exactly: Neighbor, listing, borrow request, loan, lender, borrower, Admin. Never "user".
- Sentence case for titles, labels, buttons, tabs and badges. Status words exactly as in the glossary and DS badge vocabulary.
- Buttons are a verb plus an object ("Cancel loan", "Mark returned"). A confirm button repeats the verb ("Yes, cancel loan"); the dismiss button keeps the thing ("Keep loan") (DS).
- **Display names (BR-49):** people are named by their display name everywhere in the signed-in app and in messages.
  - Signed-in listings show the lender's display name: on the board, on request screens and in Loans.
  - Display names never appear on the public page (BR-6).
  - Neighbors never see another Neighbor's email.
  - Admin tables show the email next to the display name; nowhere else does.
  - Display names aren't unique. Where Admins must tell two people apart, the email does it.
- When an action sends a notification (BR-34), the success message or dialog says who is emailed ("We'll email Sam to let them know.").
- A cancellation caused by a block names no one and never mentions the block: the other party is told only that "the other Neighbor is no longer available" (BR-46).
- Sample content is labelled as sample. No invented testimonials, counts or claims.

### 4. Dates and times
Rules: BR-16; mechanics: `architecture/system-overview.md`, Time and timezone. Formats: DS, Typography (Data); a fixed format, not the browser's locale.
| Value | Shown as | Notes |
|---|---|---|
| Date range | Same calendar days for every viewer, no timezone conversion: "12 Dec → 15 Dec 2026" | Both days included |
| Instant in a list row | Relative: "sent 2 hours ago" | Computed from the UTC instant |
| Instant in a table, detail or log | Local time, 24-hour: "11 Dec, 09:30" | Toolbar names the zone: "Times in your local time (UTC+5)" |
| UTC day boundary (mark returned, overdue, approval cut-off) | Local moment: "from 05:00 on 12 Dec (your time)" | |
| Overdue | "Overdue · N days" badge on an Active loan; never a status | N comes from the server |
- Instants are converted in the browser, never in server-rendered HTML.
- The web app never computes "today": availability, overdue, day counts, "possible from" moments and the earliest pickable day come from the server.
- **Date picker:** two native browser date inputs, labelled "From" and "To", under one group label ("Dates you need it").
  - "From" minimum = UTC today, from the server. "To" minimum = the chosen "From" day.
  - The value is sent as `YYYY-MM-DD`, with no timezone conversion.
  - The hint says when the earliest day changes in local time: "The earliest day you can pick is today in UTC; it changes at 05:00 your time."
  - Rules: BR-25.

### 5. Forms
- One column; label above, control, hint below; fields at most 320px wide (DS, Layout and Inputs).
- Every field has a visible label. Optional fields add "(optional)" to the label; required fields have no marker.
- Fields with a length limit show a counter that updates live as you type ("14 / 60"):
  | Field | Limit | Rule |
  |---|---|---|
  | Display name | 40 (at least 2) | BR-49 |
  | Listing name | 60 | BR-17 |
  | Short description | 280 | BR-17 |
  | Cancellation reason | 280 | BR-27, BR-30 |
  | Block reason | 280 | BR-44 |
- **Validation timing:** nothing is flagged before the first submit. On submit, every field is checked. After that, each field in error is re-checked as it's edited, and its error clears as soon as it's fixed.
- **Field error:** shown on the field as in DS (Inputs, Error), naming the rule and the fix. Examples: "The name can be at most 60 characters. Shorten it by 4." and "Your display name needs at least 2 characters." The field gets `aria-invalid`, and the message is linked with `aria-describedby`. On a failed submit, focus moves to the first field in error.
- Browser checks are for convenience only; the server decides (BR-3). A server refusal is shown as in §6.
- **Submit:** the primary button shows its loading state (spinner, "Sending…") and can't be pressed again while in flight.
- **Photos:**
  - 0 to 3; type and size are checked in the browser first, then by the server (BR-17). A refused photo shows a message naming the rule, on that tile's slot.
  - "Add" is a button that opens the file picker; nothing needs dragging.
  - While uploading, the tile shows a grey skeleton and "Uploading…" (`aria-busy="true"`) until the photo appears. Saving the listing waits until every upload has finished.
- **Unsaved changes:** only the listing form (create and edit) warns on leaving with unsaved changes, using the browser's own "Leave site?" prompt. No other form warns.

### 6. Feedback
- **Refusals (every one):** plain words naming the rule that stopped the action and what to do next, followed by the rule number, small and muted (DS, The Named Refusal Rule). Example: "You can't request this drill for those dates. It's already on loan from 12 to 15 December. Pick dates after 15 December. (BR-28)". Shown as a danger alert with `role="alert"`:
  - from a dialog: inside the dialog, above its footer; the dialog stays open;
  - from a form: at the top of the form, with focus moved to it;
  - from a row action: directly above the list, with focus moved to it.
- **Success after a quick row action where you stay on the page** (approve, decline, mark returned, Admin toggles and retries): a toast with `role="status"`, saying what happened and who was emailed ("Approved. We've emailed Sam.").
- **Success after a form submit** (listing saved, borrow request sent, invitation sent, display name saved): an inline success alert at the top of the page you land on, saying who was emailed where someone was ("Request sent to Priya. We emailed her. You'll get an email when she approves or declines.").
- No toast offers Undo: approvals, declines, cancellations and returns are final (BR-27, BR-29).
- **Warnings:** caution alert, e.g. an overdue loan on the lender's or borrower's view.
- **Notifications:** Neighbors get notifications by email; there is no in-app inbox for Neighbors. In the app they see only automation activity on loans they're part of (BR-35, BR-43). Admins see the whole notification log.
- **Progress:** in-flight actions use the button spinner only; never a spinner in the content area (DS).
- **Live data:** views update in place as data changes (Convex queries are reactive). If an action is refused because things changed (e.g. the request was cancelled meanwhile), the refusal says so.
- **Unexpected error on an action** (lost connection, server fault): danger alert "Something went wrong on our side and your change wasn't saved. Try again in a moment.", with a Try again button that repeats the action.

### 7. Empty, loading, error, restricted
- **Empty:** DS panel saying what will appear here, plus one next step ("You haven't listed anything yet" → "List a tool"). An empty filter result says the filter found nothing and offers "Show all", distinct from a truly empty view.
- **Loading:** grey skeletons shaped like the content; the container has `aria-busy="true"` (DS).
- **Failed page or section load:** DS panel saying it didn't load, using the §6 wording, with a Try again button.
- **Restricted:** DS panel saying why, plainly, and what the person can still do. These people never see the display-name step and can't edit their display name.
  - Blocked Neighbor: "Your account is blocked", with a link to their Active loans (BR-45).
  - Deactivated Admin and lapsed invitee: "no access", with Sign out (BR-12, BR-14).
- **Wrong role for the page:** a panel naming who the page is for ("This page is for Admins", or the matching message for Neighbors), with a link to the person's home (Board or Admin).

### 8. Destructive and irreversible actions
- In a view, a destructive action is an outlined red button, never next to the primary action. The solid red button exists only inside a confirm dialog (DS, The One Primary Rule).
- A confirm dialog has a title that asks the question. Its body says what happens, who is told and, for final actions, "You can't undo this." Its footer has a ghost keep choice and a solid confirm (DS). Confirms that aren't destructive (Approve) use the primary button.
- Reasons are asked inside the same dialog: cancel loan (required), cancel request (optional), block a Neighbor (required; the dialog says only Admins will see it) (BR-27, BR-30, BR-44).
| Action | Confirm dialog |
|---|---|
| Delete listing (lender), Remove listing (Admin) | Yes (permanent, BR-21) |
| Cancel loan | Yes (final, reason required) |
| Cancel request | Yes (final, reason optional) |
| Block Neighbor | Yes (cancels Pending requests for good, BR-46, BR-48) |
| Cancel invitation | Yes (final, BR-10) |
| Release invitation | Yes |
| Deactivate Admin | Yes |
| Approve | Only when it will auto-decline overlapping Pending requests (BR-28); the dialog names whose requests will be declined |
| Decline, Mark returned, Unblock, Trusted Lender on/off, Reactivate Admin | No: act at once, then the §6 success toast |
- **Dialog keyboard:** focus moves into the dialog and stays there, starting on the keep choice. Esc keeps. On close, focus returns to the button that opened it (or to the row, if that button is gone).

### 9. Lists, tables, filters, search, pagination
- Things you approve, decline, cancel, return or retry are rows; the bordered card grid is only for browsing listings (DS, The Rows-For-Action Rule).
- List row: subject first, then a who-and-when line, then the status badge and actions at the row end (Decline, then Approve) (DS, Lists).
- **Order:**
  - Board: Trusted Lenders' listings first, then newest first (BR-22).
  - Public page: newest first, no grouping, no Trusted badge (BR-6).
  - Every other list and table: newest first.
- **Sorting:** none. No column is sortable.
- **Filters:**
  - Board: single-select category chips, with "All" selected by default.
  - Admin loan views: chips All, Active, Overdue, Returned, Cancelled; Overdue is a view onto Active loans (DS, Status Badges).
- **Tables:** dates right-aligned; timezone named in the toolbar when times are shown; sideways scroll on phones (DS, Lists and Tables).
- **Search:** none. No capability includes search; adding it needs the PO.
- **Pagination:**
  - Where: the board, My listings, the Neighbor list views (Requests tabs, Loans) and every Admin table.
  - How: they show the first batch, then a "Show more" button below the list that appends the next batch. Focus stays on the button, and the new count is announced.
  - Batch sizes: `patterns/api-conventions.md`, Pagination.

### 10. Status display
- Every status is a word plus its own icon; colour only reinforces it (DS, The Word-And-Shape Rule). Badge vocabulary and colours: DS, Status Badges.
- The badge word is the accessible name; icons are `aria-hidden`. The strike-through on Cancelled and Declined is visual only; the word is still read out.
- Trusted Lender, Blocked and Deactivated never appear on the public page (BR-6).

### 11. Accessibility baseline
Target: WCAG 2.2 AA.
- **Keyboard:** everything works by keyboard. Focus order follows reading order. A "Skip to content" link comes first. Focus is always visible (DS focus outline).
- **Focus not hidden:** focus never sits behind the top or bottom bar (2.4.11).
- **Target size:** targets are at least 24×24px, or spaced so a 24px circle around them doesn't overlap another target (2.5.8). The 22px photo remove button relies on that spacing, so photo tiles keep enough gap.
- **Names:** every input has a visible label. Icon-only buttons have a name that says which thing ("Remove photo 2"). The avatar button is named "Your account".
- **Errors and live regions:** errors and refusals say how to fix the problem. Refusals use `role="alert"`, toasts `role="status"`.
- **Colour:** never colour alone (DS). Text and control contrast use the DS tokens, already checked for AA.
- **Structure:** landmarks are header, labelled `nav` ("Main", "Main (phone)") and `main`. One `h1` per page, headings in order.
- **Input and motion:** nothing requires dragging (2.5.7). Motion is limited to colour changes (DS).

## Minimal example
```
Lender cancels an Active loan (phone or desktop)
1. Loans > loan row: "Cancel loan" outlined red, apart from "Mark returned".
2. Tap -> dialog "Cancel this loan?"
   Body: "Sam K. won't borrow your cordless drill from 12 to 15 December.
          We'll email Sam to let them know. You can't undo this."
   Field: "Why are you cancelling?" (required, counter 0 / 280)
   Footer: [Keep loan] [Yes, cancel loan]; focus starts on Keep loan.
3. Confirm with an empty reason -> field error, focus to the field:
   "Tell Sam why you're cancelling. A reason is needed to cancel a loan."
4. Success -> dialog closes, focus back on the row, badge "Cancelled" (struck),
   toast "Loan cancelled. We've emailed Sam."
5. Server refusal -> alert inside the dialog:
   "This loan was already marked returned, so it can't be cancelled. (BR-29)"
```
