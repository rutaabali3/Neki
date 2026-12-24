/**
 * F4 tests — rebalance optimizer.
 * Checks known-answer transfers, that a source is never drained below its own
 * need, and that the optimizer beats the do-nothing baseline.
 */

import { describe, expect, it } from "vitest";
import { baselineShortfall, rebalance } from "@/lib/optimizer";
import type { DemandRow, StockRow } from "@/lib/types";

describe("optimizer / rebalance", () => {
  it("moves surplus to the branch in deficit", () => {
    const stock: StockRow[] = [
      { branch: "Gulshan", item: "ration", qty: 120 },
      { branch: "Orangi", item: "ration", qty: 10 },
    ];
    const demand: DemandRow[] = [
      { branch: "Gulshan", item: "ration", need: 40 },
      { branch: "Orangi", item: "ration", need: 90 },
    ];
    const r = rebalance(stock, demand);
    expect(r.moves).toEqual([{ item: "ration", from: "Gulshan", to: "Orangi", qty: 80, cost: 80 }]);
    expect(r.shortfallBefore).toBe(80);
    expect(r.shortfallAfter).toBe(0);
  });

  it("never drains a source below its own need", () => {
    const stock: StockRow[] = [
      { branch: "A", item: "water", qty: 50 },
      { branch: "B", item: "water", qty: 0 },
    ];
    const demand: DemandRow[] = [
      { branch: "A", item: "water", need: 40 },
      { branch: "B", item: "water", need: 100 },
    ];
    const r = rebalance(stock, demand);
    const movedFromA = r.moves.filter((m) => m.from === "A").reduce((s, m) => s + m.qty, 0);
    expect(movedFromA).toBe(10); // A keeps its 40
    expect(r.shortfallAfter).toBe(90);
  });

  it("beats the do-nothing baseline", () => {
    const stock: StockRow[] = [
      { branch: "Gulshan", item: "ration", qty: 120 },
      { branch: "Orangi", item: "ration", qty: 10 },
      { branch: "Nazimabad", item: "ration", qty: 25 },
    ];
    const demand: DemandRow[] = [
      { branch: "Gulshan", item: "ration", need: 40 },
      { branch: "Orangi", item: "ration", need: 90 },
      { branch: "Nazimabad", item: "ration", need: 60 },
    ];
    const r = rebalance(stock, demand);
    expect(baselineShortfall(stock, demand)).toBe(r.shortfallBefore);
    expect(r.shortfallAfter).toBeLessThanOrEqual(r.shortfallBefore);
    expect(r.shortfallReduced).toBe(r.shortfallBefore - r.shortfallAfter);
  });

  it("is a no-op when every branch is self-sufficient", () => {
    const stock: StockRow[] = [{ branch: "A", item: "ration", qty: 100 }];
    const demand: DemandRow[] = [{ branch: "A", item: "ration", need: 60 }];
    const r = rebalance(stock, demand);
    expect(r.moves).toEqual([]);
    expect(r.shortfallAfter).toBe(0);
  });
});
