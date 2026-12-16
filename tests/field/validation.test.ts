import { describe, expect, it } from "vitest";
import { checkText, textLength } from "../../convex/lib/validation";

describe("free-text fields", () => {
  it("FLD-01 display name needs 2 to 40 characters after trimming (BR-49)", () => {
    expect(checkText("displayName", "  A ")?.rule).toBe("BR-49");
    expect(checkText("displayName", "Al")).toBeNull();
    expect(checkText("displayName", "x".repeat(40))).toBeNull();
    expect(checkText("displayName", "x".repeat(42))?.message).toBe(
      "Your display name can be at most 40 characters. Shorten it by 2.",
    );
  });

  it("FLD-02 lengths count Unicode code points, not UTF-16 units", () => {
    expect(textLength("🔧🔧")).toBe(2);
    expect(checkText("listingName", "🔧".repeat(60))).toBeNull();
  });

  it("FLD-03 listing name and description are required (BR-17)", () => {
    expect(checkText("listingName", "   ")).toMatchObject({ field: "name", rule: "BR-17" });
    expect(checkText("description", "")).toMatchObject({ field: "description", rule: "BR-17" });
    expect(checkText("description", "y".repeat(281))?.message).toContain("Shorten it by 1");
  });

  it("FLD-04 a loan cancel reason is required, a request cancel reason is optional", () => {
    expect(checkText("loanCancelReason", "")?.rule).toBe("BR-30");
    expect(checkText("requestCancelReason", "")).toBeNull();
    expect(checkText("blockReason", " ")?.rule).toBe("BR-44");
  });
});
