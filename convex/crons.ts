// Crons are defined in UTC (architecture/system-overview.md, Time and timezone).
import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// BR-37: a daily overdue run with no fetch by 15:00 UTC is a failed run.
crons.daily("missed daily overdue run", { hourUTC: 15, minuteUTC: 0 }, internal.automation.checkDailyRun, {});

export default crons;
