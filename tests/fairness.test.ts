/**
 * F5 tests — fairness engine.
 * Verifies the Gini coefficient and that skewed distributions actually trip the
 * underserved flag while equal ones do not.
 */

import { describe, expect, it } from "vitest";
import { auditFairness, gini, perCapita } from "@/lib/fairness";
import type { Allocation } from "@/lib/types";

describe("fairness / primitives", () => {
  it("computes per-capita aid", () => {
    expect(perCapita({ locality: "A", population: 1000, allocated: 100 })).toBeCloseTo(0.1, 8);
  });

  it("returns 0 Gini for a perfectly equal distribution", () => {
    expect(gini([5, 5, 5])).toBeCloseTo(0, 8);
  });

  it("returns a high Gini for a concentrated distribution", () => {
    expect(gini([0, 0, 10])).toBeGreaterThan(0.5);
  });
});

describe("fairness / auditFairness", () => {
  it("passes an equal allocation", () => {
    const allocations: Allocation[] = [
      { locality: "A", population: 1000, allocated: 100 },
      { locality: "B", population: 1000, allocated: 100 },
    ];
    const report = auditFairness(allocations);
    expect(report.fair).toBe(true);
    expect(report.underserved).toEqual([]);
  });

  it("flags neglected communities in a skewed allocation", () => {
    const allocations: Allocation[] = [
      { locality: "Orangi", population: 900_000, allocated: 400 },
      { locality: "Gulshan", population: 600_000, allocated: 900 },
      { locality: "DHA", population: 100_000, allocated: 500 },
    ];
    const report = auditFairness(allocations);
    expect(report.fair).toBe(false);
    expect(report.underserved).toContain("Orangi");
    expect(report.gini).toBeGreaterThan(0);
  });
});
