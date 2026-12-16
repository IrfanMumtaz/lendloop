// Browser-side time display (patterns/date-time.md, ui-patterns §4). The app never computes "today":
// days come from the server. Instants are shown in the viewer's local time, 24-hour.
export { fmtDay, fmtDayShort, fmtRange } from "../convex/lib/time";

const pad = (n: number) => String(n).padStart(2, "0");

// Local-time parts through Intl, never the banned local getters (patterns/date-time.md).
const localFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
function parts(ms: number) {
  const out: Record<string, string> = {};
  for (const p of localFmt.formatToParts(ms)) out[p.type] = p.value;
  return { day: out.day ?? "", month: out.month ?? "", hour: out.hour ?? "", minute: out.minute ?? "" };
}

/** "11 Dec, 09:30" in local time. */
export function fmtInstant(ms: number): string {
  const p = parts(ms);
  return `${p.day} ${p.month}, ${p.hour}:${p.minute}`;
}

/** "05:00 on 12 Dec" in local time. */
export function fmtMoment(ms: number): string {
  const p = parts(ms);
  return `${p.hour}:${p.minute} on ${p.day} ${p.month}`;
}

/** "UTC+5", "UTC−4:30", "UTC". */
export function zoneLabel(at: number = Date.now()): string {
  const off = -new Date(at).getTimezoneOffset();
  if (off === 0) return "UTC";
  const sign = off > 0 ? "+" : "−";
  const h = Math.floor(Math.abs(off) / 60);
  const m = Math.abs(off) % 60;
  return `UTC${sign}${h}${m ? ":" + pad(m) : ""}`;
}

/** "2 hours ago", "just now", "3 days ago". */
export function fmtAgo(ms: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return "just now";
  const units: [number, string][] = [[86400, "day"], [3600, "hour"], [60, "minute"]];
  for (const [size, name] of units) {
    const n = Math.floor(s / size);
    if (n >= 1) return `${n} ${name}${n === 1 ? "" : "s"} ago`;
  }
  return "just now";
}
