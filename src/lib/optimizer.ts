/**
 * F4 — Demand forecast + inventory rebalance optimizer.
 *
 * Gemini orchestrates and narrates; this module does the maths. It is a
 * deterministic greedy min-move allocator: for each item it moves stock from
 * branches in surplus to branches in deficit until demand is met or surplus is
 * exhausted. A production build would swap the greedy pass for a min-cost-flow
 * solver behind the same interface.
 */

import type { DemandRow, StockRow } from "./types";

/** A single suggested transfer. */
export interface Move {
  item: string;
  from: string;
  to: string;
  qty: number;
  cost: number;
}

/** Optimizer output: the moves plus the shortfall before/after. */
export interface RebalanceResult {
  moves: Move[];
  shortfallBefore: number;
  shortfallAfter: number;
  /** shortfallBefore - shortfallAfter, i.e. units of need rescued. */
  shortfallReduced: number;
}

/** Unique, stable list of keys across two collections. */
function unionKeys(a: string[], b: string[]): string[] {
  return Array.from(new Set([...a, ...b])).sort();
}

/**
 * Rebalance stock against demand.
 *
 * @param stock  branch inventory rows
 * @param demand branch need rows
 * @param unitCost cost of moving one unit one hop (placeholder for real
 *                 distance-based cost; kept linear so the maths is explainable)
 */
export function rebalance(
  stock: StockRow[],
  demand: DemandRow[],
  unitCost = 1,
): RebalanceResult {
  const items = unionKeys(
    stock.map((s) => s.item),
    demand.map((d) => d.item),
  );

  const moves: Move[] = [];
  let shortfallBefore = 0;
  let shortfallAfter = 0;

  for (const item of items) {
    const branches = unionKeys(
      stock.filter((s) => s.item === item).map((s) => s.branch),
      demand.filter((d) => d.item === item).map((d) => d.branch),
    );

    // Working copy of qty/need so moves mutate local state only.
    const qty = new Map<string, number>();
    const need = new Map<string, number>();
    for (const b of branches) {
      qty.set(b, 0);
      need.set(b, 0);
    }
    for (const s of stock) if (s.item === item) qty.set(s.branch, s.qty);
    for (const d of demand) if (d.item === item) need.set(d.branch, d.need);

    // Surplus = stock above local need; deficit = need above local stock.
    const surplus: Array<{ b: string; v: number }> = [];
    const deficit: Array<{ b: string; v: number }> = [];
    for (const b of branches) {
      const q = qty.get(b) ?? 0;
      const n = need.get(b) ?? 0;
      if (q > n) surplus.push({ b, v: q - n });
      else if (n > q) deficit.push({ b, v: n - q });
      shortfallBefore += Math.max(0, n - q);
    }

    // Largest surplus first, largest deficit first: fastest way to clear need.
    surplus.sort((x, y) => y.v - x.v);
    deficit.sort((x, y) => y.v - x.v);

    let si = 0;
    let di = 0;
    while (si < surplus.length && di < deficit.length) {
      const s = surplus[si];
      const d = deficit[di];
      const moved = Math.min(s.v, d.v);
      if (moved > 0) {
        moves.push({
          item,
          from: s.b,
          to: d.b,
          qty: moved,
          cost: moved * unitCost,
        });
        s.v -= moved;
        d.v -= moved;
        qty.set(s.b, (qty.get(s.b) ?? 0) - moved);
        qty.set(d.b, (qty.get(d.b) ?? 0) + moved);
      }
      if (s.v === 0) si++;
      if (d.v === 0) di++;
    }

    // Whatever need remains after moves is the residual shortfall.
    for (const d of deficit) shortfallAfter += d.v;
  }

  return {
    moves,
    shortfallBefore,
    shortfallAfter,
    shortfallReduced: shortfallBefore - shortfallAfter,
  };
}

/**
 * Naive baseline: no transfers at all. Used to show the optimizer beats doing
 * nothing on the same inputs (mirrors the "fixed route vs optimized" demo).
 */
export function baselineShortfall(
  stock: StockRow[],
  demand: DemandRow[],
): number {
  const qty = new Map<string, number>();
  const need = new Map<string, number>();
  for (const s of stock) qty.set(`${s.branch}|${s.item}`, s.qty);
  for (const d of demand) need.set(`${d.branch}|${d.item}`, d.need);
  let total = 0;
  for (const [key, n] of need) {
    total += Math.max(0, n - (qty.get(key) ?? 0));
  }
  return total;
}
