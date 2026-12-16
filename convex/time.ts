// Server-supplied time facts (patterns/api-conventions.md §1): the web app never computes "today".
import { publicQuery } from "./lib/access";
import { addDays, utcDayStart, utcToday } from "./lib/time";

export const today = publicQuery({
  args: {},
  handler: async (ctx) => {
    const day = utcToday(ctx.now);
    return { today: day, nextDayStartsAt: utcDayStart(addDays(day, 1)) };
  },
});
