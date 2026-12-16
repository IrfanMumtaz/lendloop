import { describe, expect, it } from "vitest";
import { addDays, daysBetween, fmtRange, isOverdue, isValidDay, overdueDays, overlaps, utcDayStart, utcToday } from "../../convex/lib/time";

describe("UTC day arithmetic", () => {
  it("UNIT-01 today is the UTC calendar day, whatever the local zone", () => {
    expect(utcToday(Date.UTC(2026, 11, 12, 23, 59))).toBe("2026-12-12");
    expect(utcToday(Date.UTC(2026, 11, 13, 0, 0))).toBe("2026-12-13");
  });

  it("UNIT-02 day helpers cross month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
    expect(utcDayStart("2026-12-12")).toBe(Date.UTC(2026, 11, 12));
  });

  it("UNIT-03 only real YYYY-MM-DD days are valid", () => {
    expect(isValidDay("2026-02-29")).toBe(false);
    expect(isValidDay("2028-02-29")).toBe(true);
    expect(isValidDay("2026-1-01")).toBe(false);
  });

  it("UNIT-04 ranges overlap when they share any day, ends included (BR-28)", () => {
    const a = { startDate: "2026-12-10", endDate: "2026-12-12" };
    expect(overlaps(a, { startDate: "2026-12-12", endDate: "2026-12-14" })).toBe(true);
    expect(overlaps(a, { startDate: "2026-12-13", endDate: "2026-12-14" })).toBe(false);
  });

  it("UNIT-05 an Active loan is overdue the day after its end date (BR-36)", () => {
    const loan = { status: "active", endDate: "2026-12-11" };
    expect(isOverdue(loan, "2026-12-11")).toBe(false);
    expect(isOverdue(loan, "2026-12-12")).toBe(true);
    expect(isOverdue({ ...loan, status: "returned" }, "2026-12-20")).toBe(false);
    expect(overdueDays("2026-12-11", "2026-12-14")).toBe(3);
  });

  it("UNIT-06 date ranges read as day and month, year once", () => {
    expect(fmtRange("2026-12-12", "2026-12-15")).toMatch(/12 Dec.*15 Dec 2026/);
  });
});
