// UTC-only date helpers (patterns/date-time.md). Days are "YYYY-MM-DD" strings,
// instants are epoch milliseconds. Never use local-time Date methods here.

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export const utcToday = (now: number): string => new Date(now).toISOString().slice(0, 10);

export const utcDayStart = (day: string): number =>
  Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10));

export const addDays = (day: string, n: number): string =>
  new Date(utcDayStart(day) + n * DAY_MS).toISOString().slice(0, 10);

export const isValidDay = (day: string): boolean =>
  DAY_RE.test(day) && new Date(utcDayStart(day)).toISOString().slice(0, 10) === day;

export const daysBetween = (from: string, to: string): number =>
  Math.round((utcDayStart(to) - utcDayStart(from)) / DAY_MS);

export type DayRange = { startDate: string; endDate: string };

/** Two ranges overlap when they share at least one day (both ends included). */
export const overlaps = (a: DayRange, b: DayRange): boolean =>
  a.startDate <= b.endDate && b.startDate <= a.endDate;

/** BR-32: Active and end date before today (UTC). */
export const isOverdue = (loan: { status: string; endDate: string }, today: string): boolean =>
  loan.status === "active" && loan.endDate < today;

/** Days overdue: today minus end date (1 on the first overdue day). */
export const overdueDays = (endDate: string, today: string): number => daysBetween(endDate, today);

/** BR-23: on loan if an Active loan covers today, or an overdue loan exists. */
export const coversDay = (range: DayRange, day: string): boolean =>
  range.startDate <= day && day <= range.endDate;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "12 December" — a calendar day, same for every viewer (used in server messages). */
export const fmtDay = (day: string): string =>
  `${+day.slice(8, 10)} ${MONTHS_LONG[+day.slice(5, 7) - 1]}`;

/** "12 Dec 2026" */
export const fmtDayShort = (day: string): string =>
  `${+day.slice(8, 10)} ${MONTHS[+day.slice(5, 7) - 1]} ${day.slice(0, 4)}`;

/** "12 Dec → 15 Dec 2026" (ui-patterns §4). */
export const fmtRange = (start: string, end: string): string => {
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  const a = `${+start.slice(8, 10)} ${MONTHS[+start.slice(5, 7) - 1]}${sameYear ? "" : " " + start.slice(0, 4)}`;
  return `${a} → ${fmtDayShort(end)}`;
};
