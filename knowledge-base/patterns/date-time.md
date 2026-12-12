<!--
OWNER: Knowledge Base Writer (only)
This file is a SINGLETON — this topic lives here and nowhere else. Feature
docs must link to specific sections here, never restate this content.
-->

# Pattern: Date and Time in Code

## When to use
Any code that reads the clock, compares days, stores or sends a date or time, or shows one. Rules: BR-16. Mechanics: `architecture/system-overview.md`, Time and timezone. Display formats: `patterns/ui-patterns.md` §4.

## Convention
- **One helper module per side**, used for every date operation: `convex/lib/time.ts` on the server, and `lib/time.ts` in the web app.
  - Server helpers: `utcToday(now)`, `utcDayStart(day)`, `addDays(day, n)`, `isOverdue(loan, today)`, `overlaps(a, b)`.
  - Days are `YYYY-MM-DD` strings, compared as strings. Instants are epoch ms.
- **The server clock** is read once per function, as `ctx.now` from the access builder, and passed down. Queries that depend on today also take nothing from the client about time.
- **Banned everywhere** (ESLint rule `no-restricted-syntax`):
  - local-time methods: `getDate`, `getDay`, `getMonth`, `getFullYear`, `getHours`, `setDate`, …;
  - `new Date(y, m, d)`;
  - parsing a date-only string with `new Date("YYYY-MM-DD")` outside the helper;
  - `toLocaleDateString` without an explicit `timeZone`.

  Only the `getUTC*` methods and `Date.UTC` are used.
- **Web display:**
  - Instants are formatted in client components only, never in server-rendered HTML, with the browser's zone.
  - Date-range days are formatted from the string with `timeZone: "UTC"`, so they never shift.
  - "Available from" moments come from the server as instants (`patterns/error-handling.md` §1; `patterns/api-conventions.md` §1).
- **Date inputs** send their `YYYY-MM-DD` value unchanged. Their `min` is `time.today`'s day.
- **Containers** run with `TZ=UTC`, but no code may rely on it. E2E runs in non-UTC zones to prove it (`patterns/testing.md`).

## Minimal example
```ts
export const utcToday = (now: number) => new Date(now).toISOString().slice(0, 10);
export const utcDayStart = (day: string) => Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10));
export const isOverdue = (loan: { status: string; endDate: string }, today: string) =>
  loan.status === "active" && loan.endDate < today;               // BR-32
```
