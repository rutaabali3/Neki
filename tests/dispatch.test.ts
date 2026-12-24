/**
 * F3 tests — expiry-aware dispatch.
 * Asserts the temperature model shortens windows and that an offer is strictly
 * non-dispatchable at and after expiry.
 */

import { describe, expect, it } from "vitest";
import { assessOffer, baseSafeHours, effectiveSafeHours, temperatureFactor } from "@/lib/dispatch";

describe("dispatch / temperature model", () => {
  it("shortens the safe window as temperature rises", () => {
    expect(temperatureFactor(35)).toBeLessThan(temperatureFactor(25));
    expect(temperatureFactor(40)).toBeLessThan(temperatureFactor(35));
  });

  it("classifies cooked food as perishable and ration as shelf-stable", () => {
    expect(baseSafeHours("chicken biryani")).toBe(4);
    expect(baseSafeHours("dry ration bags")).toBe(720);
  });

  it("applies the factor to the effective window", () => {
    expect(effectiveSafeHours("biryani", 35)).toBeCloseTo(4 * 0.4, 5);
  });
});

describe("dispatch / assessOffer", () => {
  it("marks a fresh cooked meal dispatchable", () => {
    const now = new Date("2024-06-01T12:00:00Z");
    const a = assessOffer(now, "biryani", 25, now);
    expect(a.dispatchable).toBe(true);
    expect(a.minutesLeft).toBe(240);
  });

  it("refuses an expired offer", () => {
    const now = new Date("2024-06-01T12:00:00Z");
    const readyAt = new Date(now.getTime() - 5 * 3600_000); // 5h ago, 4h window
    const a = assessOffer(readyAt, "biryani", 25, now);
    expect(a.dispatchable).toBe(false);
    expect(a.minutesLeft).toBeLessThan(0);
  });

  it("treats exactly-at-expiry as NOT dispatchable (fail safe)", () => {
    const now = new Date("2024-06-01T12:00:00Z");
    const readyAt = new Date(now.getTime() - 4 * 3600_000); // window exactly elapsed
    const a = assessOffer(readyAt, "biryani", 25, now);
    expect(a.minutesLeft).toBe(0);
    expect(a.dispatchable).toBe(false);
  });

  it("keeps shelf-stable stock dispatchable in the heat", () => {
    const now = new Date("2024-06-01T12:00:00Z");
    const readyAt = new Date(now.getTime() - 24 * 3600_000);
    const a = assessOffer(readyAt, "dry ration bags", 38, now);
    expect(a.dispatchable).toBe(true);
  });
});
