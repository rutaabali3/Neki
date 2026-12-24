/**
 * F5 — Fairness engine.
 *
 * The LLM explains equity in plain language; the metric is computed here so the
 * claim is a number, not an opinion. We use per-capita aid plus the Gini
 * coefficient and flag communities below a tolerance band of the mean.
 */

import type { Allocation } from "./types";

/** Aid received per person. Zero-population localities score 0. */
export function perCapita(a: Allocation): number {
  return a.population > 0 ? a.allocated / a.population : 0;
}

/**
 * Gini coefficient of a value list, 0 = perfectly equal, 1 = fully concentrated.
 * Uses the standard sorted-rank formula.
 */
export function gini(values: number[]): number {
  const xs = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  const n = xs.length;
  if (n === 0) return 0;
  const sum = xs.reduce((s, v) => s + v, 0);
  if (sum === 0) return 0;
  let weighted = 0;
  for (let i = 0; i < n; i++) weighted += (i + 1) * xs[i];
  return (2 * weighted) / (n * sum) - (n + 1) / n;
}

/** Result of auditing a distribution for equity. */
export interface FairnessReport {
  fair: boolean;
  meanPerCapita: number;
  maxGap: number;
  gini: number;
  /** Localities receiving below the tolerance band of the mean. */
  underserved: string[];
}

/**
 * Audit an allocation set.
 *
 * @param allocations per-locality lines
 * @param toleranceRatio how far below the mean per-capita a locality may sit
 *                       before it is flagged (default 25%).
 */
export function auditFairness(
  allocations: Allocation[],
  toleranceRatio = 0.25,
): FairnessReport {
  const values = allocations.map(perCapita);
  const mean =
    values.length > 0 ? values.reduce((s, v) => s + v, 0) / values.length : 0;
  const maxGap = values.length > 0 ? Math.max(...values) - Math.min(...values) : 0;
  const floor = mean * (1 - toleranceRatio);

  const underserved = allocations
    .filter((a) => perCapita(a) < floor)
    .map((a) => a.locality);

  return {
    fair: underserved.length === 0,
    meanPerCapita: mean,
    maxGap,
    gini: gini(values),
    underserved,
  };
}
