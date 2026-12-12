---
name: LendLoop
description: "A plain, functional neighborhood tool-lending board: cool neutrals, one teal accent, hairline borders, status as word plus shape."
colors:
  surface: "#FFFFFF"
  surface-subtle: "#F6F8FA"
  surface-muted: "#EEF1F4"
  border: "#D8DEE4"
  border-strong: "#8C959F"
  ink: "#1F2328"
  ink-muted: "#59636E"
  ink-subtle: "#6E7781"
  loop-teal: "#0B6E63"
  loop-teal-hover: "#095A51"
  loop-teal-pressed: "#074A43"
  loop-teal-subtle: "#E6F4F1"
  loop-teal-ink: "#0B5E55"
  positive: "#1F7A3A"
  positive-tint: "#E8F5EC"
  caution: "#7A4F00"
  caution-tint: "#FFF4D6"
  caution-border: "#E8C268"
  danger: "#B42318"
  danger-hover: "#9A1D14"
  danger-tint: "#FDECEA"
  info: "#1F5FBF"
  info-tint: "#EAF1FC"
typography:
  display:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "\"tnum\" 1"
  body-small:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "\"tnum\" 1"
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.4
  data:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "\"tnum\" 1"
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  full: "999px"
spacing:
  s1: "4px"
  s2: "8px"
  s3: "12px"
  s4: "16px"
  s5: "24px"
  s6: "32px"
  s7: "48px"
  s8: "64px"
components:
  button-primary:
    backgroundColor: "{colors.loop-teal}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.loop-teal-hover}"
  button-primary-active:
    backgroundColor: "{colors.loop-teal-pressed}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "36px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-muted}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "36px"
  button-ghost-hover:
    backgroundColor: "{colors.surface-muted}"
  button-danger:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "36px"
  button-danger-hover:
    backgroundColor: "{colors.danger-tint}"
  button-danger-solid:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "36px"
  button-danger-solid-hover:
    backgroundColor: "{colors.danger-hover}"
  button-disabled:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.border-strong}"
  button-small:
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "28px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "36px"
  input-disabled:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.border-strong}"
  badge-positive:
    backgroundColor: "{colors.positive-tint}"
    textColor: "{colors.positive}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 8px"
    height: "22px"
  badge-caution:
    backgroundColor: "{colors.caution-tint}"
    textColor: "{colors.caution}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 8px"
    height: "22px"
  badge-danger:
    backgroundColor: "{colors.danger-tint}"
    textColor: "{colors.danger}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 8px"
    height: "22px"
  badge-info:
    backgroundColor: "{colors.info-tint}"
    textColor: "{colors.info}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 8px"
    height: "22px"
  badge-accent:
    backgroundColor: "{colors.loop-teal-subtle}"
    textColor: "{colors.loop-teal-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 8px"
    height: "22px"
  badge-neutral:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 8px"
    height: "22px"
  filter-chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 10px"
    height: "28px"
  filter-chip-selected:
    backgroundColor: "{colors.loop-teal-subtle}"
    textColor: "{colors.loop-teal-ink}"
  listing-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "12px"
  list-row:
    backgroundColor: "{colors.surface}"
    padding: "12px 16px"
  table-header:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    padding: "8px 12px"
  table-cell:
    padding: "10px 12px"
  alert:
    rounded: "{rounded.lg}"
    padding: "12px 16px"
  dialog:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    width: "440px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "10px 16px"
  top-bar:
    backgroundColor: "{colors.surface}"
    height: "56px"
  bottom-bar:
    backgroundColor: "{colors.surface}"
    height: "56px"
  avatar:
    backgroundColor: "{colors.loop-teal-subtle}"
    textColor: "{colors.loop-teal-ink}"
    rounded: "{rounded.full}"
    size: "28px"
---
<!--
OWNER: Knowledge Base Writer (only). Content from the /sdlc-kickoff design session
(impeccable), approved by a person.
SINGLETON — the product's visual design system in DESIGN.md format. The
frontmatter tokens are normative; the prose says how to apply them.
Supporting files in patterns/design-system/: design.json (token extensions:
ramps, shadows, motion, breakpoints, component HTML/CSS snippets),
style-guide.html and its desktop/mobile screenshots.
Interaction conventions (forms, feedback, navigation) live in ui-patterns.md.
DOD:
  - Tokens are the ones the product actually uses, or the approved direction for a new product
  - Sections in DESIGN.md's canonical order; irrelevant ones omitted, not invented
-->

# Design System: LendLoop

## Overview

**Creative North Star: "The Neighborhood Ledger"**

LendLoop looks like a well-made work tool, not a marketplace. The reference craft is Linear, Notion and GitHub: cool white and grey neutrals, near-black ink, the system UI font, 1px hairline borders and almost no depth. There is no theme, no metaphor and no photography-led styling. The screen is mostly ink on white, divided by hairlines, with one deep teal reserved for what a Neighbor can act on and what is currently selected. The North Star names the stance, not a motif: a ledger is plain, exact and legible, and every row in it can be trusted.

Density is moderate-to-compact (14px body, 36px controls, 4px spacing base). Rows are the default container for things a Neighbor acts on (borrow requests, loans, Admin tables); flat bordered cards are used only for browsing listings on the board. Every state of a listing, borrow request, loan or invitation is legible at a glance, and status is always a word with its own icon, with colour as reinforcement only (WCAG 2.2 AA, never colour alone).

The world explicitly rejects the marketplace photo-card grid with soft drop shadows, and any themed or metaphorical decoration.

**Key Characteristics:**
- Cool neutrals carry the screen; one teal accent marks actions, links, focus and selection.
- System UI sans for everything, tabular figures for every date, count and time.
- 1px hairline borders and tonal grey fills instead of shadows; shadow only on overlays.
- Two nested corner radii: 6px controls inside 8px containers.
- Status badges: pill, word plus outline icon, tinted background; Cancelled and Declined struck through in grey.
- One breakpoint (720px); below it, one column and a bottom tab bar.

## Colors

A restrained palette: cool GitHub-like greys do almost all of the work, one deep teal is the only brand colour, and four status hues appear only as text on their own pale tint.

### Primary
- **Loop Teal** (`loop-teal`, CSS `--accent`): primary buttons, links, the focus ring, the selected tab and nav underline, checked checkboxes, the text caret, and the wordmark tile. 6.1:1 on white.
- **Loop Teal Hover / Pressed** (`loop-teal-hover`, `loop-teal-pressed`): primary button hover and pressed states only.
- **Loop Teal Subtle** with **Loop Teal Ink** (`loop-teal-subtle`, `loop-teal-ink`): the selected filter chip, the Trusted Lender badge, and avatar initials. Ink on tint is 6.8:1.

### Neutral
- **Surface** (`surface`): page, card, input and dialog background.
- **Surface Subtle** (`surface-subtle`): table headers, dialog footers, row hover, image placeholders.
- **Surface Muted** (`surface-muted`): secondary and ghost button hover, disabled fills, neutral badges, count pills, loading skeletons, empty-state icon tiles.
- **Border** (`border`): hairlines between rows, card, table, list and alert edges, top bar divider. Decorative only.
- **Border Strong** (`border-strong`): edges of inputs, selects, checkboxes and secondary buttons (3.0:1, meets non-text contrast); also the disabled text colour.
- **Ink** (`ink`): body text and headings (15.8:1); also the toast background.
- **Ink Muted** (`ink-muted`): secondary text, metadata, table header labels, hints, inactive tabs and nav items (6.1:1).
- **Ink Subtle** (`ink-subtle`): placeholders and placeholder icons only (4.6:1).

### Status (text on its own tint)
- **Positive** (`positive` on `positive-tint`): Available, Approved, Returned, Accepted, Sent; success alerts.
- **Caution** (`caution` on `caution-tint`, edge `caution-border`): On loan, Pending; warning alerts.
- **Danger** (`danger` on `danger-tint`, hover `danger-hover`): Overdue, Failed, Blocked, refusals, field errors and destructive actions.
- **Info** (`info` on `info-tint`): Active loan and neutral notices.

### Named Rules
**The One Teal Rule.** Teal is for what you can act on and what is selected: primary actions, links, focus, the current tab or section, a checked box. It never fills a heading, a section background or a decorative shape. If a screen has teal on something you cannot click or that is not selected, remove it.

**The Tint-Plus-Ink Rule.** Status colours appear only as their dark text on their own pale tint (badges, alerts). No solid status fills, with one exception: the solid danger button inside a confirm dialog.

## Typography

**Display Font:** System UI sans (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`)
**Body Font:** the same system UI stack
**Label/Mono Font:** `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`, for code-like values only

**Character:** One family, the platform's own UI face, so LendLoop feels native on every phone and laptop and loads nothing. Hierarchy comes from size and weight (400 / 500 / 600), never from a second family. In the Next.js build, set the stack in CSS; do not load a web font through `next/font`.

### Hierarchy
- **Display** (600, 28px, 1.25, -0.01em; 24px below 720px): the page title, once per screen.
- **Headline** (600, 20px, 1.3): section headings such as "Incoming requests".
- **Title** (600, 16px, 1.4): dialog titles, empty-state titles, a listing name on its detail page.
- **Body** (400, 14px, 1.5): default text, table cells, list rows. Running prose capped at about 68ch.
- **Body Small** (400, 13px, 1.45): metadata lines, field labels (at 600), alert bodies, the tagline.
- **Label** (600, 12px, 1.4): table column headers, badge text, form-hint companions. Sentence case, never uppercase, no added tracking.
- **Data** (400, 14px, tabular figures): dates, times, counts and durations. Dates read "12 Dec 2026"; ranges use an arrow, "12 Dec → 15 Dec 2026".

Buttons, tabs and nav items set at 500. Weight 700 is used only for the wordmark and avatar initials.

### Named Rules
**The Tabular Figures Rule.** Tabular figures are on for the whole page (`font-variant-numeric: tabular-nums` on body), so every date, count and time lines up. In tables, date and time columns are right-aligned.

**The One Family Rule.** Never add a display face. If a heading needs more presence, it gets size or weight from the ramp above, not a new font.

## Layout

Content sits in a single left-aligned column with a maximum width of 1120px and 24px side padding (16px below 720px). Spacing follows a 4px base scale (`s1` 4 through `s8` 64): tight inside a group (4 to 12px), wider between groups (24 to 32px). Sections are separated by a 1px top hairline and about 28px of vertical padding (24px on phones).

Things a Neighbor acts on are rows: borrow-request lists and Admin tables put the subject on the left and dates and actions at the row's end. The board of listings is a responsive card grid (`auto-fill`, minimum 240px per card, 16px gap; two columns with a 12px gap on phones). Forms stack label, control and hint vertically, with fields capped at 320px wide.

**Breakpoint: 720px.** Below it, layouts collapse to one column, the top navigation moves to a bottom tab bar (56px, icon above a short label), and wide tables keep their columns and scroll sideways inside their bordered frame (minimum table width 720px) rather than reflowing into cards. Tab strips scroll horizontally with a fade at the trailing edge.

### Named Rules
**The Rows-For-Action Rule.** If the reader will approve, decline, cancel, return or retry it, show it as a row in a list or table, not as a card.

## Elevation & Depth

LendLoop is flat. Depth at rest comes from 1px hairlines and from tonal grey fills (`surface-subtle` headers and footers, `surface-muted` hover). Hover never lifts: cards darken their border to `border-strong`, rows and quiet buttons take a grey fill.

### Shadow Vocabulary
- **Overlay** (`box-shadow: 0 8px 24px rgba(31,35,40,.12), 0 2px 6px rgba(31,35,40,.08)`): dialogs, toasts and menus, which really do float above the page. Dialogs sit on a scrim of `rgba(31,35,40,.45)`.

### Named Rules
**The Overlays-Only Shadow Rule.** Only something that floats above the page (dialog, toast, menu, popover) casts a shadow, and always this one shadow. Cards, buttons, inputs and panels are flat with 1px borders.

## Shapes

Corners are gently rounded and nested: controls use 6px (`rounded.md`): buttons, inputs, selects, photo thumbnails in the uploader. Surfaces that hold controls use 8px (`rounded.lg`): cards, tables, lists, alerts, dialogs, toasts, the app shell, empty-state panels. Checkboxes use 4px (`rounded.sm`). Fully rounded (`rounded.full`) is reserved for badges, filter chips, count pills and avatars. Borders are always 1px; the only 2px lines are the focus outline and the selected-tab or current-nav underline. Dashed borders mark an empty drop target (the "Add photo" tile).

Icons are outline icons on a 24px grid with a 2px stroke and round caps, drawn in `currentColor` and shown at 12, 14, 16 or 20px. Inside 12px status badges the stroke is drawn at 2.4 to 2.6 so the shape survives at that size. The wordmark is a teal rounded-square tile (6px corner on a 24px grid) holding a white looping-arrow mark, beside "LendLoop" set at 700.

### Named Rules
**The Nested Corner Rule.** A control never has the same corner as the surface around it: 6px controls sit in 8px containers. Nothing else is a pill.

## Components

### Buttons
Quiet and solid: one filled teal button per view, everything else outlined or bare.
- **Shape:** gently curved (6px), 36px tall, 14px side padding, 500 weight at 14px; small variant 28px tall, 10px padding, 13px text. Icons sit 6px before the label.
- **Primary:** Loop Teal fill, white text. Hover darkens to Loop Teal Hover; pressed to Loop Teal Pressed. Loading keeps the button size, shows a 14px white ring spinner and an ellipsis verb ("Sending…").
- **Secondary:** white with a 1px Border Strong edge and ink text; hover fills Surface Muted.
- **Ghost:** no fill or edge; hover fills Surface Muted. Used for the dismissive choice in dialogs ("Keep loan").
- **Destructive:** in a view, white with a pale red edge and danger text, hover danger tint. The solid danger fill appears only on the confirming button of a dialog, and its label repeats the verb ("Yes, cancel loan").
- **Disabled:** Surface Muted fill, Border Strong text, not-allowed cursor.
- **Focus:** 2px solid Loop Teal outline at 2px offset; on destructive buttons the outline is danger red.
- **Motion:** 150ms ease-out on background and border colour only.

### Status Badges
The core of LendLoop's legibility.
- **Style:** pill, 22px tall, 8px side padding, 12px semibold text, 5px gap, a 12px outline icon (an 8px filled dot for Available) before the word. Background is the status tint, text and icon the status ink.
- **Vocabulary:** Available (positive, dot); On loan (caution, clock); Pending (caution, dashed circle); Approved, Accepted, Sent (positive, check); Declined (neutral, cross, struck); Cancelled (neutral, slashed circle, struck); Active (info, right arrow); Overdue · N days (danger, warning triangle); Returned (positive, return arrow); Expired (neutral, clock hand); Released (neutral, circle with dash); Failed (danger, warning triangle); Trusted Lender (teal subtle, shield with check; "Trusted" on a listing card); Blocked (danger, slashed circle); Deactivated (neutral, lock).
- **Overdue:** an Active loan whose return date has passed shows the Overdue badge with its day count in the badge slot. Overdue is not a loan status: the loan stays Active, and "Overdue" in filters is a view onto Active loans.
- **Visibility:** availability badges appear everywhere, including the public page; Trusted Lender, Blocked and Deactivated appear only on the signed-in board and in Admin, never on the public page.

### Chips (filters)
- **Style:** pill, 28px tall, 10px padding, 13px text, 1px Border edge, ink text.
- **State:** selected takes Loop Teal Subtle fill, a light teal edge (`#9FD3C9`), Loop Teal Ink text at 600. Used for listing categories and Admin loan views.

### Cards / Containers (listing card)
- **Corner Style:** 8px, content clipped.
- **Background:** Surface; the image area (3:2, 16:9 on phones) is Surface Subtle with a hairline below it, holding the Neighbor's photo or a centred outline placeholder icon in Ink Subtle when there is none.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 1px Border; hover darkens to Border Strong; focus is the 2px teal outline at 2px offset.
- **Internal Padding:** 12px; name (14px, 600), then category and condition in 12px Ink Muted separated by a 3px dot, then a footer with the availability badge and the Trusted badge. The whole card is one link. Trusted Lenders' listings come first.

### Lists and Tables
- **Lists:** a bordered 8px frame of rows, 12px by 16px padding, hairlines between rows; title at 600, a 13px Ink Muted line with who and when, status badge and small buttons at the row end (Decline secondary, then Approve primary). On phones the row stacks.
- **Tables:** bordered 8px frame; header row on Surface Subtle with 12px semibold Ink Muted labels; 10px by 12px cells, hairline rows, row hover Surface Subtle; dates right-aligned in tabular figures. A toolbar above holds filter chips and a note naming the viewer's timezone ("Times in your local time").
- **Tabs:** text tabs at 500 in Ink Muted with a count pill; the selected tab turns Ink with a 2px Loop Teal underline sitting on the strip's hairline.

### Inputs / Fields
- **Style:** 36px tall, 10px side padding, 1px Border Strong edge, 6px corner, white fill, 14px ink text, teal caret; placeholder in Ink Subtle. Textareas start at 84px and resize vertically. Selects carry a 14px chevron icon at the right.
- **Labels and hints:** label above (13px, 600), optional character counter right-aligned on the label line ("14 / 60"), hint below (12px Ink Muted).
- **Focus:** 2px Loop Teal outline at 2px offset and the border turns teal.
- **Error:** border turns danger; the hint is replaced by a danger line with a 14px alert icon that names the rule and what to do ("The name can be at most 60 characters. Shorten it by 4."); the counter turns danger. Focus on an errored field uses a danger outline.
- **Disabled:** Surface Muted fill, Border edge, Border Strong text, and a hint saying why.
- **Checkbox:** 16px box, 4px corner, Border Strong edge; checked fills Loop Teal with a white check.
- **Photo uploader:** 72px square tiles (6px corner, hairline, Surface Subtle) with a 22px round remove button on the corner, and a dashed "Add" tile; up to 3 photos.

### Alerts, Toasts and Dialogs
- **Alerts:** 8px corner, 1px tinted edge, status tint fill, 12px by 16px padding, a 16px status icon then a semibold title and a 13px body. A refusal names the rule that stopped it and what to do instead.
- **Toasts:** Ink fill, white 14px text, 8px corner, overlay shadow, an optional pale teal (`#9FE0D4`) link for "View" or "Undo" only where undo exists.
- **Confirm dialog:** only for actions that cannot be undone. White, 8px corner, overlay shadow, max 440px wide; the title asks the question, the body says what happens and who is told, the footer (Surface Subtle with a hairline above) right-aligns the ghost "keep" choice and the solid danger confirm.

### Empty, Loading and Restricted
- **Empty and restricted panels:** a bordered 8px panel, centred, 24px padding, a 40px Surface Muted icon tile, a 16px title, a short Ink Muted explanation (max 42ch) and one next step (a primary button or a link). Restricted screens (Blocked Neighbor, Deactivated Admin, lapsed invitee) say why plainly and what the person can still do.
- **Loading:** grey Surface Muted skeletons in the shape of the content. Never a spinner in the content area; the button spinner is for in-flight actions only.

### Navigation
- **Top bar (desktop):** 52 to 56px, white, hairline below; wordmark left, section links at 500 in Ink Muted (hover Ink), the current section in Ink with a 2px Loop Teal underline and `aria-current`; on the right a small primary "List a tool" button and a 28px teal-subtle avatar with initials. Admins get one extra "Admin" item.
- **Bottom bar (below 720px):** 56px, white, hairline above, four items (Board, Listings, Requests, Loans), each a 20px outline icon over an 11px label; the current item turns Loop Teal.

### Named Rules
**The Word-And-Shape Rule.** Every status is a word with its own icon; colour only reinforces it. A badge must still read correctly in greyscale.

**The Struck-Out Rule.** Cancelled and Declined are grey (neutral badge) with the word struck through by a 1px line; they are finished and inert, never red.

**The One Primary Rule.** One filled teal button per view. Destructive actions are outlined in red and sit apart from the primary action, never next to it; the solid red button exists only inside a confirm dialog.

**The Named Refusal Rule.** Every refusal or error says which rule stopped the action and what to do next, in plain words.

## Do's and Don'ts

### Do:
- **Do** keep teal to actions, links, focus and selection (The One Teal Rule); everything else is ink, grey and hairline.
- **Do** show every status as a word plus its icon on its own tint, and keep Overdue as a badge on an Active loan, with its day count ("Overdue · 2 days").
- **Do** strike through and grey out Cancelled and Declined.
- **Do** use 6px corners on controls and 8px on the surfaces that hold them; pills only for badges, filter chips, count pills and avatars.
- **Do** give every control and the listing card the 2px teal focus outline at 2px offset (danger red on destructive controls); inputs also turn their border teal.
- **Do** set dates, counts and times in tabular figures, right-aligned in table columns, and name the viewer's timezone where times are shown.
- **Do** use rows for borrow requests, loans and Admin records, and the bordered card grid only for browsing listings.
- **Do** limit motion to 150ms ease-out on colour and border.
- **Do** use the Neighbor-facing terms: Neighbor, listing, borrow request, loan, lender, borrower. Never "user".

### Don't:
- **Don't** build a marketplace photo-card grid with soft drop shadows, or add any theme, metaphor or decorative illustration.
- **Don't** put a shadow on anything that does not float; the overlay shadow is the only shadow.
- **Don't** signal status by colour alone, and don't use solid status fills outside the dialog's danger confirm.
- **Don't** add a second typeface or load a web font; the system UI stack is the identity.
- **Don't** add entrance animations, lifts on hover, or motion on layout properties.
- **Don't** place a destructive button next to the primary action, or use the solid red button outside a confirm dialog.
- **Don't** reflow wide tables into stacked cards on phones; let them scroll sideways inside their frame.
- **Don't** show Trusted Lender, Blocked, Deactivated or owner details on the public page.
- **Don't** use a spinner for loading content; use grey skeletons.
