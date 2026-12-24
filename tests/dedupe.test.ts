/**
 * F2 tests — duplicate & fraud sentinel.
 * Asserts the blended similarity separates real duplicates from noise and that
 * the recall stage never returns the target against itself.
 */

import { describe, expect, it } from "vitest";
import { findDuplicates, levenshteinRatio, normalize, pairScore } from "@/lib/dedupe";
import type { NeedRequest } from "@/lib/types";

const base: NeedRequest = {
  id: "a",
  rawText: "Orangi mein ration chahiye 6 logon ke liye foran",
  needType: "ration",
  locality: "Orangi",
  urgency: 5,
  household: 6,
  contact: "03001234567",
  lang: "roman-ur",
  branch: "Orangi",
  createdAt: "2024-01-01T00:00:00Z",
};

describe("dedupe / normalize + similarity primitives", () => {
  it("normalizes case and punctuation", () => {
    expect(normalize("  Orangi!!  ")).toBe("orangi");
  });

  it("scores identical strings as 1", () => {
    expect(levenshteinRatio("orangi", "orangi")).toBe(1);
  });

  it("tolerates a one-character typo", () => {
    expect(levenshteinRatio("orangi", "orangii")).toBeGreaterThan(0.8);
  });
});

describe("dedupe / pairScore", () => {
  it("returns 1 for an identical request", () => {
    expect(pairScore(base, { ...base, id: "b" }).score).toBeCloseTo(1, 5);
  });

  it("rates same household at another branch as a strong duplicate", () => {
    const otherBranch: NeedRequest = {
      ...base,
      id: "c",
      branch: "North Nazimabad",
      locality: "North Nazimabad",
    };
    // Same contact keeps it high even though locality shifted.
    expect(pairScore(base, otherBranch).score).toBeGreaterThanOrEqual(0.62);
  });

  it("rates an unrelated request below the duplicate threshold", () => {
    const unrelated: NeedRequest = {
      id: "d",
      rawText: "Clifton mein paani ka tanker chahiye",
      needType: "water",
      locality: "Clifton",
      urgency: 2,
      household: 1,
      contact: "03119999999",
      lang: "roman-ur",
      branch: "Clifton",
      createdAt: "2024-01-01T00:00:00Z",
    };
    expect(pairScore(base, unrelated).score).toBeLessThan(0.62);
  });
});

describe("dedupe / findDuplicates", () => {
  it("finds the planted duplicate and drops noise and the target itself", () => {
    const dup: NeedRequest = {
      ...base,
      id: "dup",
      rawText: "Orangi mein ration chahiye 6 afrad ke liye, foran",
    };
    const noise: NeedRequest = {
      id: "noise",
      rawText: "Gulshan mein khana chahiye",
      needType: "food",
      locality: "Gulshan",
      urgency: 3,
      household: 2,
      lang: "roman-ur",
      branch: "Gulshan",
      createdAt: "2024-01-01T00:00:00Z",
    };

    const hits = findDuplicates(base, [base, dup, noise]);
    const ids = hits.map((h) => h.request.id);

    expect(ids).toContain("dup");
    expect(ids).not.toContain("noise");
    expect(ids).not.toContain("a"); // never match the target against itself
    expect(hits[0].score).toBeGreaterThanOrEqual(hits[hits.length - 1].score);
  });
});
