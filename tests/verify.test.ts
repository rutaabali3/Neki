/**
 * F6 tests — delivery verification verdicts.
 * Ensures the accept rule requires goods + place + quantity, and that reasons
 * explain every rejection.
 */

import { describe, expect, it } from "vitest";
import { decideVerification } from "@/lib/verify";

describe("verify / decideVerification", () => {
  it("verifies a fully matching delivery", () => {
    const d = decideVerification({ itemMatched: true, quantityRatio: 1, locationMatched: true });
    expect(d.verified).toBe(true);
    expect(d.confidence).toBeCloseTo(1, 5);
  });

  it("rejects when the claimed goods are not visible", () => {
    const d = decideVerification({ itemMatched: false, quantityRatio: 1, locationMatched: true });
    expect(d.verified).toBe(false);
    expect(d.reasons.join(" ")).toMatch(/goods/i);
  });

  it("rejects when quantity is short of the threshold", () => {
    const d = decideVerification({ itemMatched: true, quantityRatio: 0.5, locationMatched: true });
    expect(d.verified).toBe(false);
    expect(d.reasons.join(" ")).toMatch(/quantity/i);
  });

  it("surfaces the model note to the reviewer", () => {
    const d = decideVerification({
      itemMatched: true,
      quantityRatio: 0.9,
      locationMatched: true,
      notes: "bags partly out of frame",
    });
    expect(d.reasons).toContain("bags partly out of frame");
  });
});
