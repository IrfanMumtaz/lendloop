---
name: LendLoop
description: "A clean, professional neighborhood tool-lending board: white surfaces on a cool grey canvas, one teal accent, soft card shadows, status as word plus shape."
colors:
  canvas: "#F5F6F8"
  surface: "#FFFFFF"
  surface-subtle: "#F7F8FA"
  surface-muted: "#EDEFF2"
  border: "#DDE1E6"
  border-strong: "#8C959F"
  ink: "#111827"
  ink-muted: "#4B5563"
  ink-subtle: "#6B7280"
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
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  title:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "18px"
    fontWeight: 650
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: "\"tnum\" 1"
  body-small:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "\"tnum\" 1"
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.4
  table-label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 650
    lineHeight: 1.4
    letterSpacing: "0.04em"
    textTransform: "uppercase"
  data:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "15px"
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
  md: "8px"
  lg: "12px"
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
    padding: "0 18px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.loop-teal-hover}"
  button-primary-active:
    backgroundColor: "{colors.loop-teal-pressed}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-muted}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "40px"
  button-ghost-hover:
    backgroundColor: "{colors.surface-muted}"
  button-danger:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "40px"
  button-danger-hover:
    backgroundColor: "{colors.danger-tint}"
  button-danger-solid:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "40px"
  button-danger-solid-hover:
    backgroundColor: "{colors.danger-hover}"
  button-disabled:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.border-strong}"
  button-small:
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "32px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "42px"
  input-disabled:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.border-strong}"
  badge-positive:
    backgroundColor: "{colors.positive-tint}"
    textColor: "{colors.positive}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 9px"
    height: "24px"
  badge-caution:
    backgroundColor: "{colors.caution-tint}"
    textColor: "{colors.caution}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 9px"
    height: "24px"
  badge-danger:
    backgroundColor: "{colors.danger-tint}"
    textColor: "{colors.danger}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 9px"
    height: "24px"
  badge-info:
    backgroundColor: "{colors.info-tint}"
    textColor: "{colors.info}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 9px"
    height: "24px"
  badge-accent:
    backgroundColor: "{colors.loop-teal-subtle}"
    textColor: "{colors.loop-teal-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 9px"
    height: "24px"
  badge-neutral:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 9px"
    height: "24px"
  filter-chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 14px"
    height: "34px"
  filter-chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
  listing-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
  list-row:
    backgroundColor: "{colors.surface}"
    padding: "16px 24px"
  table-header:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.table-label}"
    padding: "11px 16px"
  table-cell:
    padding: "14px 16px"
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
    height: "60px"
  bottom-bar:
    backgroundColor: "{colors.surface}"
    height: "60px"
  avatar:
    backgroundColor: "{colors.loop-teal-subtle}"
    textColor: "{colors.loop-teal-ink}"
    rounded: "{rounded.full}"
    size: "34px"
  admin-side-nav:
    width: "220px"
  admin-side-nav-current:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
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

LendLoop looks like a well-made, professional work tool, not a marketplace. The reference craft is Linear, Stripe and GitHub: white surfaces sitting on a cool grey canvas, near-black ink, the system UI font, 1px hairline borders and a soft, shallow card shadow. There is no theme, no metaphor and no photography-led styling. The screen is ink on white panels, with one deep teal reserved for what a Neighbor can act on and what is currently selected. The North Star names the stance, not a motif: a ledger is plain, exact and legible, and every row in it can be trusted.

Density is comfortable (15px body, 40px buttons, 42px inputs, 4px spacing base). Rows are the default container for things a Neighbor acts on (borrow requests, loans, Admin tables); bordered cards are used only for browsing listings on the board. Every state of a listing, borrow request, loan or invitation is legible at a glance, and status is always a word with its own icon, with colour as reinforcement only (WCAG 2.2 AA, never colour alone).

The world explicitly rejects the marketplace photo-card grid with heavy, diffuse drop shadows, and any themed or metaphorical decoration.

**Key Characteristics:**
- Cool neutrals carry the screen; one teal accent marks actions, links, focus and selection.
- System UI sans for everything, tabular figures for every date, count and time.
- White surfaces (cards, tables, lists, panels) on a grey canvas, each with a 1px hairline and one soft card shadow; a deeper overlay shadow for what floats.
- Two nested corner radii: 8px controls inside 12px containers.
- Status badges: pill, word plus outline icon, tinted background; Cancelled and Declined struck through in grey.
- Two breakpoints: 900px (Admin side navigation becomes tabs) and 720px (one column and a bottom tab bar).

## Colors

A restrained palette: cool greys do almost all of the work, one deep teal is the only brand colour, and four status hues appear only as text on their own pale tint.

### Primary
- **Loop Teal** (`loop-teal`, CSS `--accent`): primary buttons, links, the focus ring, the selected tab underline, the Admin side-nav marker, checked checkboxes, the text caret, and the wordmark tile. 6.1:1 on white.
- **Loop Teal Hover / Pressed** (`loop-teal-hover`, `loop-teal-pressed`): primary button hover and pressed states only.
- **Loop Teal Subtle** with **Loop Teal Ink** (`loop-teal-subtle`, `loop-teal-ink`): the current top-bar section, the Trusted Lender badge, avatar initials, and the empty-state icon tile (with a Loop Teal icon). Ink on tint is 6.8:1.

### Neutral
- **Canvas** (`canvas`): the page background behind every signed-in and public screen.
- **Surface** (`surface`): cards, tables, lists, panels, inputs, dialogs, the top and bottom bars, and the current Admin side-nav item.
- **Surface Subtle** (`surface-subtle`): table headers, dialog footers, row hover, image placeholders.
- **Surface Muted** (`surface-muted`): nav and ghost button hover, disabled fills, neutral badges, count pills, loading skeletons.
- **Border** (`border`): hairlines between rows, card, table, list and alert edges, top bar divider. Decorative only.
- **Border Strong** (`border-strong`): edges of inputs, selects and checkboxes (3.0:1, meets non-text contrast), the hover edge of secondary buttons and cards, and the dashed edge of empty panels; also the disabled text colour.
- **Ink** (`ink`): body text and headings (17.7:1); also the toast background and the selected filter chip fill.
- **Ink Muted** (`ink-muted`): secondary text, metadata, table header labels, hints, inactive tabs and nav items (7.6:1).
- **Ink Subtle** (`ink-subtle`): placeholders, placeholder icons and the Admin side-nav label (4.8:1).

### Status (text on its own tint)
- **Positive** (`positive` on `positive-tint`): Available, Approved, Returned, Accepted, Sent; success alerts.
- **Caution** (`caution` on `caution-tint`, edge `caution-border`): On loan, Pending; warning alerts.
- **Danger** (`danger` on `danger-tint`, hover `danger-hover`): Overdue, Failed, Blocked, refusals, field errors, destructive actions, and the failed-run count pill in the Admin side nav.
- **Info** (`info` on `info-tint`): Active loan and neutral notices.

### Named Rules
**The One Teal Rule.** Teal is for what you can act on and what is selected: primary actions, links, focus, the current tab or section, a checked box. The one quiet exception is the empty-state icon tile, which points at the next step. It never fills a heading, a section background or a decorative shape. If a screen has teal on something you cannot click or that is not selected, remove it.

**The Tint-Plus-Ink Rule.** Status colours appear only as their dark text on their own pale tint (badges, alerts). No solid status fills, with one exception: the solid danger button inside a confirm dialog.

## Typography

**Display Font:** System UI sans (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`)
**Body Font:** the same system UI stack
**Label/Mono Font:** `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`, for code-like values only

**Character:** One family, the platform's own UI face, so LendLoop feels native on every phone and laptop and loads nothing. Hierarchy comes from size and weight (400 / 500 / 600 / 700), never from a second family. In the Next.js build, set the stack in CSS; do not load a web font through `next/font`.

### Hierarchy
- **Hero** (700, 44px, 1.1, -0.03em; 32px below 720px): the public page headline only, max about 18ch.
- **Display** (700, 32px, 1.2, -0.025em; 26px below 720px): the page title, once per screen, with a 16px Ink Muted line below it.
- **Headline** (700, 22px, 1.3, -0.02em): Admin section headings, with a 14px Ink Muted one-line hint below. Other section headings (such as "Incoming requests", "On the board") use 650 at 18px.
- **Title** (650, 18px, 1.35): dialog titles, empty-state titles, a listing name on its detail page.
- **Body** (400, 15px, 1.55): default text, table cells, list rows. Running prose capped at about 68ch.
- **Body Small** (400, 14px, 1.45): metadata lines, field labels (at 600), alert bodies, the tagline.
- **Label** (600, 13px, 1.4): badge text (12px), form hints, the timezone note. Sentence case.
- **Table Label** (650, 12px, uppercase, +0.04em tracking): table column headers and the Admin side-nav "Sections" label only.
- **Data** (400, 15px, tabular figures): dates, times, counts and durations. Dates read "12 Dec 2026"; ranges use an arrow, "12 Dec → 15 Dec 2026".

Buttons set at 600; tabs and nav items at 550. Weight 700 is for the wordmark, avatar initials, the hero, page titles and Admin section headings.

### Named Rules
**The Tabular Figures Rule.** Tabular figures are on for the whole page (`font-variant-numeric: tabular-nums` on body), so every date, count and time lines up. In tables, date and time columns are right-aligned.

**The One Family Rule.** Never add a display face. If a heading needs more presence, it gets size or weight from the ramp above, not a new font.

## Layout

Content sits on the grey canvas in a single left-aligned column with a maximum width of 1240px and 24px side padding (16px below 720px); pages start 40px below the top bar. Spacing follows a 4px base scale (`s1` 4 through `s8` 64): tight inside a group (4 to 12px), wider between groups (24 to 32px). Sections are separated by a 1px top hairline and about 28px of vertical padding (24px on phones).

Things a Neighbor acts on are rows: borrow-request lists and Admin tables put the subject on the left and dates and actions at the row's end. The board of listings is a responsive card grid (`auto-fill`, minimum 260px per card, 24px gap; two columns with a 12px gap on phones). Forms stack label, control and hint vertically, with fields capped at 400px wide; forms on their own sit in a white card.

**Admin layout.** Admin is a two-column layout: a 220px sticky side navigation (an uppercase "Sections" label, then one item per section) and the section content beside it, 32px apart. Each section opens with its Headline and a one-line hint.

**Breakpoint: 900px.** Below it, the Admin side navigation becomes a horizontally scrolling tab strip above the content, with the selected section underlined in Loop Teal.

**Breakpoint: 720px.** Below it, layouts collapse to one column, the top navigation moves to a bottom tab bar (60px plus the safe-area inset, icon above a short label), and wide tables keep their columns and scroll sideways inside their bordered frame (minimum table width 720px) rather than reflowing into cards. Tab strips scroll horizontally with a fade at the trailing edge.

### Named Rules
**The Rows-For-Action Rule.** If the reader will approve, decline, cancel, return or retry it, show it as a row in a list or table, not as a card.

## Elevation & Depth

LendLoop is shallow. White surfaces separate from the grey canvas by a 1px hairline plus one soft card shadow; tonal fills (`surface-subtle` headers and footers, `surface-muted` hover) do the rest. Only listing cards respond to hover with depth: they lift 1px, darken their border and take a slightly larger shadow. Rows and quiet buttons take a grey fill.

### Shadow Vocabulary
- **Card** (`box-shadow: 0 1px 2px rgba(17,24,39,.05), 0 1px 3px rgba(17,24,39,.04)`): cards, tables, lists, form cards, secondary buttons and the current Admin side-nav item.
- **Card hover** (`box-shadow: 0 6px 16px rgba(17,24,39,.08)`, with `translateY(-1px)`): listing cards only.
- **Primary button** (`0 1px 2px rgba(11,110,99,.25)` plus a 1px white inner highlight at 12%).
- **Overlay** (`box-shadow: 0 12px 32px rgba(17,24,39,.14), 0 2px 6px rgba(17,24,39,.08)`): dialogs, toasts and menus, which really do float above the page. Dialogs sit on a scrim of `rgba(31,35,40,.45)`.
- **Top bar:** white at 92% opacity with a background blur, hairline below; no shadow.

### Named Rules
**The Two-Shadows Rule.** There are exactly two depths: the soft card shadow for white surfaces at rest, and the overlay shadow for what floats (dialog, toast, menu). Inputs, badges, chips and empty panels have no shadow. Never invent a third.

## Shapes

Corners are gently rounded and nested: controls use 8px (`rounded.md`): buttons, inputs, selects, top-bar nav items, Admin side-nav items, photo thumbnails in the uploader. Surfaces that hold controls use 12px (`rounded.lg`): cards, tables, lists, alerts, dialogs, toasts, empty-state panels. Checkboxes use 4px (`rounded.sm`). Fully rounded (`rounded.full`) is reserved for badges, filter chips, count pills and avatars. Borders are always 1px; the only heavier lines are the 2px focus outline, the 2px selected-tab underline and the 3px teal inset bar on the current Admin side-nav item. Dashed borders mark an empty drop target (the "Add photo" tile) and empty-state panels.

Icons are outline icons on a 24px grid with a 2px stroke and round caps, drawn in `currentColor` and shown at 12, 14, 16 or 20px. Inside 12px status badges the stroke is drawn at 2.4 to 2.6 so the shape survives at that size. The wordmark is a teal rounded-square tile (6px corner on a 24px grid) holding a white looping-arrow mark, beside "LendLoop" set at 700.

### Named Rules
**The Nested Corner Rule.** A control never has the same corner as the surface around it: 8px controls sit in 12px containers. Nothing else is a pill.

## Components

### Buttons
Quiet and solid: one filled teal button per view, everything else outlined or bare.
- **Shape:** gently curved (8px), 40px tall, 18px side padding, 600 weight at 15px; small variant 32px tall, 12px padding, 14px text. Icons sit 8px before the label.
- **Primary:** Loop Teal fill, white text, the primary button shadow. Hover darkens to Loop Teal Hover; pressed to Loop Teal Pressed. Loading keeps the button size, shows a 14px white ring spinner and an ellipsis verb ("Sending…").
- **Secondary:** white with a 1px Border edge, ink text and the card shadow; hover fills Surface Subtle and darkens the edge to Border Strong.
- **Ghost:** no fill or edge; hover fills Surface Muted. Used for the dismissive choice in dialogs ("Keep loan").
- **Destructive:** in a view, white with a pale red edge and danger text, hover danger tint. The solid danger fill appears only on the confirming button of a dialog, and its label repeats the verb ("Yes, cancel loan").
- **Disabled:** Surface Muted fill, Border Strong text, not-allowed cursor.
- **Focus:** 2px solid Loop Teal outline at 2px offset; on destructive buttons the outline is danger red.
- **Motion:** 150ms ease-out on background, border colour and shadow.

### Status Badges
The core of LendLoop's legibility.
- **Style:** pill, 24px tall, 9px side padding, 12px semibold text, 5px gap, a 12px outline icon (an 8px filled dot for Available) before the word. Background is the status tint, text and icon the status ink.
- **Vocabulary:** Available (positive, dot); On loan (caution, clock); Pending (caution, dashed circle); Approved, Accepted, Sent (positive, check); Declined (neutral, cross, struck); Cancelled (neutral, slashed circle, struck); Active (info, right arrow); Overdue · N days (danger, warning triangle); Returned (positive, return arrow); Expired (neutral, clock hand); Released (neutral, circle with dash); Failed (danger, warning triangle); Trusted Lender (teal subtle, shield with check; "Trusted" on a listing card); Blocked (danger, slashed circle); Deactivated (neutral, lock).
- **Overdue:** an Active loan whose return date has passed shows the Overdue badge with its day count in the badge slot. Overdue is not a loan status: the loan stays Active, and "Overdue" in filters is a view onto Active loans.
- **Visibility:** availability badges appear everywhere, including the public page; Trusted Lender, Blocked and Deactivated appear only on the signed-in board and in Admin, never on the public page.

### Chips (filters)
- **Style:** pill, 34px tall, 14px padding, 14px text at 500, white with a 1px Border edge, ink text; hover darkens the edge to Border Strong.
- **State:** selected is a solid Ink fill with white text at 600 (a selection, not an action, so it is not teal). Used for listing categories and Admin loan views.

### Cards / Containers (listing card)
- **Corner Style:** 12px, content clipped.
- **Background:** Surface; the image area (3:2, 16:9 on phones) is Surface Subtle with a hairline below it, holding the Neighbor's photo or a centred outline placeholder icon in Ink Subtle when there is none.
- **Shadow Strategy:** the card shadow at rest; on hover the card lifts 1px with the card-hover shadow (see Elevation & Depth).
- **Border:** 1px Border; hover darkens to Border Strong; focus is the 2px teal outline at 2px offset.
- **Internal Padding:** 16px; name (16px, 650), then category and condition in 13px Ink Muted separated by a 3px dot, then a footer with the availability badge and the Trusted badge. The whole card is one link. Trusted Lenders' listings come first.

### Lists and Tables
- **Lists:** a white 12px frame with a hairline and the card shadow, rows 16px by 24px, hairlines between rows, 56px thumbnails; title at 600, a 14px Ink Muted line with who and when, status badge and small buttons at the row end (Decline secondary, then Approve primary). On phones the row stacks.
- **Tables:** a white 12px frame with a hairline and the card shadow; header row on Surface Subtle with Table Label headers in Ink Muted (11px by 16px); 14px by 16px cells, names at 600 with the email below in 13px Ink Muted, hairline rows, row hover Surface Subtle; dates right-aligned in tabular figures. A toolbar above holds filter chips and a note naming the viewer's timezone ("Times in your local time").
- **Tabs:** text tabs at 550, 15px, in Ink Muted with a count pill; the selected tab turns Ink with a 2px Loop Teal underline sitting on the strip's hairline.
- **Admin side navigation:** 220px column, sticky below the top bar. An uppercase Table Label "Sections" in Ink Subtle, then full-width items (8px corner, 9px by 12px, 15px at 550 in Ink Muted; hover Surface Muted). The current item is a white surface with the card shadow, Ink text and a 3px Loop Teal inset bar on its left edge, with `aria-selected`. The Failed runs count pill uses the danger tint.

### Inputs / Fields
- **Style:** 42px tall, 12px side padding, 1px Border Strong edge, 8px corner, white fill with a faint inner top shadow, 15px ink text, teal caret; placeholder in Ink Subtle. Textareas start at 96px and resize vertically. Date fields are 180px wide. Selects carry a 14px chevron icon at the right.
- **Labels and hints:** label above (14px, 600), optional character counter right-aligned on the label line ("14 / 60"), hint below (13px Ink Muted).
- **Focus:** 2px Loop Teal outline at 2px offset and the border turns teal.
- **Error:** border turns danger; the hint is replaced by a danger line with a 14px alert icon that names the rule and what to do ("The name can be at most 60 characters. Shorten it by 4."); the counter turns danger. Focus on an errored field uses a danger outline.
- **Disabled:** Surface Muted fill, Border edge, Border Strong text, and a hint saying why.
- **Checkbox:** 16px box, 4px corner, Border Strong edge; checked fills Loop Teal with a white check.
- **Photo uploader:** 72px square tiles (8px corner, hairline, Surface Subtle) with a 22px round remove button on the corner, and a dashed "Add" tile; up to 3 photos.

### Alerts, Toasts and Dialogs
- **Alerts:** 12px corner, 1px tinted edge, status tint fill, 12px by 16px padding, a 16px status icon then a semibold title and a 13px body. A refusal names the rule that stopped it and what to do instead.
- **Toasts:** Ink fill, white 14px text, 12px corner, overlay shadow, an optional pale teal (`#9FE0D4`) link for "View" or "Undo" only where undo exists.
- **Confirm dialog:** only for actions that cannot be undone. White, 12px corner, overlay shadow, max 440px wide; the title asks the question, the body says what happens and who is told, the footer (Surface Subtle with a hairline above) right-aligns the ghost "keep" choice and the solid danger confirm.

### Empty, Loading and Restricted
- **Empty and restricted panels:** a white 12px panel with a 1px dashed Border Strong edge and no shadow, centred, 48px by 24px padding, a 48px Loop Teal Subtle icon tile holding a Loop Teal icon, an 18px title at 650, a short Ink Muted explanation (max 42ch) and one next step (a primary button or a link). Restricted screens (Blocked Neighbor, Deactivated Admin, lapsed invitee) say why plainly and what the person can still do.
- **Loading:** grey Surface Muted skeletons in the shape of the content. Never a spinner in the content area; the button spinner is for in-flight actions only.

### Navigation
- **Top bar (desktop):** 60px, sticky, white at 92% with a background blur, hairline below; wordmark left (17px, 700); section links as 36px tall, 8px-cornered items at 550 in Ink Muted (hover Ink on Surface Muted), the current section in Loop Teal Ink on Loop Teal Subtle with `aria-current`; on the right a small primary "List a tool" button and a 34px teal-subtle avatar with initials. Admins get one extra "Admin" item.
- **Bottom bar (below 720px):** 60px plus the safe-area inset, white, hairline above, four items (Board, Listings, Requests, Loans), each a 20px outline icon over a 12px label; the current item turns Loop Teal.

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
- **Do** use 8px corners on controls and 12px on the surfaces that hold them; pills only for badges, filter chips, count pills and avatars.
- **Do** give every control and the listing card the 2px teal focus outline at 2px offset (danger red on destructive controls); inputs also turn their border teal.
- **Do** set dates, counts and times in tabular figures, right-aligned in table columns, and name the viewer's timezone where times are shown.
- **Do** use rows for borrow requests, loans and Admin records, and the bordered card grid only for browsing listings.
- **Do** limit motion to 150ms ease-out on colour, border and shadow, plus the 1px lift on listing cards.
- **Do** use the Neighbor-facing terms: Neighbor, listing, borrow request, loan, lender, borrower. Never "user".

### Don't:
- **Don't** build a marketplace photo-card grid with heavy, diffuse drop shadows, or add any theme, metaphor or decorative illustration.
- **Don't** use any shadow other than the card shadow and the overlay shadow (and the primary button's own), and never put one on inputs, badges, chips or empty panels.
- **Don't** signal status by colour alone, and don't use solid status fills outside the dialog's danger confirm.
- **Don't** add a second typeface or load a web font; the system UI stack is the identity.
- **Don't** add entrance animations, lifts on hover (except listing cards), or motion on layout properties.
- **Don't** place a destructive button next to the primary action, or use the solid red button outside a confirm dialog.
- **Don't** reflow wide tables into stacked cards on phones; let them scroll sideways inside their frame.
- **Don't** show Trusted Lender, Blocked, Deactivated or owner details on the public page.
- **Don't** use a spinner for loading content; use grey skeletons.
