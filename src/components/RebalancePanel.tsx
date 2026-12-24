"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ErrorBanner,
  PanelCard,
  RawJsonToggle,
  StatusBadge,
} from "@/components/ui";
import type { Move, RebalanceResult } from "@/lib/optimizer";
import type { DemandRow, StockRow } from "@/lib/types";

interface RebalanceGetResponse {
  stock: StockRow[];
  demand: DemandRow[];
  result: RebalanceResult;
  baselineShortfall: number;
}

interface RebalancePostResponse {
  result: RebalanceResult;
  baselineShortfall: number;
  narrative: string;
}

interface BranchItemComparison {
  key: string;
  branch: string;
  item: string;
  qty: number;
  need: number;
  balance: number;
}

function buildComparisons(
  stock: StockRow[],
  demand: DemandRow[],
): BranchItemComparison[] {
  const map = new Map<string, BranchItemComparison>();
  for (const s of stock) {
    const key = `${s.branch}|${s.item}`;
    const existing = map.get(key);
    if (existing) {
      existing.qty += s.qty;
      existing.balance = existing.qty - existing.need;
    } else {
      map.set(key, {
        key,
        branch: s.branch,
        item: s.item,
        qty: s.qty,
        need: 0,
        balance: s.qty,
      });
    }
  }
  for (const d of demand) {
    const key = `${d.branch}|${d.item}`;
    const existing = map.get(key);
    if (existing) {
      existing.need += d.need;
      existing.balance = existing.qty - existing.need;
    } else {
      map.set(key, {
        key,
        branch: d.branch,
        item: d.item,
        qty: 0,
        need: d.need,
        balance: -d.need,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.item !== b.item) return a.item.localeCompare(b.item);
    return a.branch.localeCompare(b.branch);
  });
}

function reductionPct(before: number, reduced: number): number {
  if (before <= 0) return 0;
  return Math.round((reduced / before) * 100);
}

export function RebalancePanel() {
  const [stock, setStock] = useState<StockRow[]>([]);
  const [demand, setDemand] = useState<DemandRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runData, setRunData] = useState<RebalancePostResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchInitial() {
      try {
        const res = await fetch("/api/rebalance");
        if (!res.ok) throw new Error(`Failed to load branch inventory (${res.status})`);
        const data = (await res.json()) as RebalanceGetResponse;
        if (!cancelled) {
          setStock(data.stock ?? []);
          setDemand(data.demand ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load inventory");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void fetchInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleRunOptimizer() {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch("/api/rebalance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const payload = (await res.json().catch(() => ({}))) as Partial<RebalancePostResponse> & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(payload.error ?? `Optimizer failed (${res.status})`);
      }
      setRunData(payload as RebalancePostResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Optimizer failed");
    } finally {
      setRunning(false);
    }
  }

  const comparisons = useMemo(() => buildComparisons(stock, demand), [stock, demand]);
  const maxVal = useMemo(() => {
    let m = 1;
    for (const row of comparisons) {
      if (row.qty > m) m = row.qty;
      if (row.need > m) m = row.need;
    }
    return m;
  }, [comparisons]);

  const result = runData?.result ?? null;
  const pctReduced = result
    ? reductionPct(result.shortfallBefore, result.shortfallReduced)
    : 0;

  return (
    <PanelCard
      id="rebalance"
      title="F4 · Demand Forecast & Rebalance"
      subtitle="Deterministic min-move allocator shifts surplus stock to deficit branches."
      badge={
        result ? (
          <StatusBadge tone="emerald">
            -{pctReduced}% shortfall
          </StatusBadge>
        ) : (
          <StatusBadge tone="zinc">{comparisons.length} branch lines</StatusBadge>
        )
      }
    >
      <div className="space-y-5">
        {/* Current branch stock vs demand */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
              Current Stock vs Demand
            </h3>
            <div className="flex items-center gap-3 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                Surplus
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full bg-rose-500" />
                Deficit
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full bg-zinc-400" />
                Demand
              </span>
            </div>
          </div>

          {loading ? (
            <div className="rounded-xl border border-dashed border-[#dce4df] px-3 py-5 text-center text-xs text-zinc-500 dark:border-[#1f2e28] dark:text-zinc-400">
              Loading branch stock and demand...
            </div>
          ) : comparisons.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#dce4df] px-3 py-5 text-center text-xs text-zinc-500 dark:border-[#1f2e28] dark:text-zinc-400">
              No branch inventory data available.
            </div>
          ) : (
            <div className="space-y-2.5 rounded-xl border border-[#e5ebe7] bg-[#f8faf9] p-3.5 dark:border-[#1f2e28] dark:bg-[#0d1411]">
              {comparisons.map((row) => {
                const isSurplus = row.balance > 0;
                const isDeficit = row.balance < 0;
                const stockPct = Math.round((row.qty / maxVal) * 100);
                const needPct = Math.round((row.need / maxVal) * 100);
                return (
                  <div key={row.key} className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {row.branch}
                        </span>
                        <span className="rounded-md bg-zinc-200/70 px-1.5 py-0.5 text-[11px] font-medium capitalize text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {row.item}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                        <span className="text-zinc-600 dark:text-zinc-400">
                          {row.qty} / {row.need}
                        </span>
                        <span
                          className={
                            isSurplus
                              ? "font-semibold text-emerald-700 dark:text-emerald-400"
                              : isDeficit
                                ? "font-semibold text-rose-700 dark:text-rose-400"
                                : "text-zinc-500 dark:text-zinc-400"
                          }
                        >
                          {row.balance > 0 ? `+${row.balance}` : row.balance}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isDeficit
                              ? "bg-rose-500"
                              : isSurplus
                                ? "bg-emerald-500"
                                : "bg-sky-500"
                          }`}
                          style={{ width: `${stockPct}%` }}
                        />
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/60 dark:bg-zinc-800/70">
                        <div
                          className="h-full rounded-full bg-zinc-400 transition-all duration-500 dark:bg-zinc-500"
                          style={{ width: `${needPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Action button */}
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Compares greedy rebalance moves against the do-nothing baseline.
          </p>
          <button
            type="button"
            onClick={() => void handleRunOptimizer()}
            disabled={running || loading}
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {running ? "Optimizing..." : "Run optimizer"}
          </button>
        </div>

        {error && <ErrorBanner message={error} />}

        {runData && result && (
          <div className="space-y-4 rounded-xl border border-[#dce4df] bg-white p-4 shadow-sm dark:border-[#1f2e28] dark:bg-[#0f1714]">
            {/* 3 KPI metric cards */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-[#e5ebe7] bg-[#f8faf9] p-3 dark:border-[#1f2e28] dark:bg-[#141f1b]">
                <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Shortfall Before
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                  {result.shortfallBefore}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Baseline: {runData.baselineShortfall}
                </div>
              </div>

              <div className="rounded-lg border border-[#e5ebe7] bg-[#f8faf9] p-3 dark:border-[#1f2e28] dark:bg-[#141f1b]">
                <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Shortfall After
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                  {result.shortfallAfter}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {result.shortfallAfter === 0 ? "All demand covered" : "Residual unmet units"}
                </div>
              </div>

              <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <div className="text-[11px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                  Unmet Demand Rescued
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {result.shortfallReduced}
                  </span>
                  <StatusBadge tone="emerald">-{pctReduced}%</StatusBadge>
                </div>
                <div className="mt-0.5 text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                  Across {result.moves.length} transfer{result.moves.length === 1 ? "" : "s"}
                </div>
              </div>
            </div>

            {/* Visual before/after shortfall bar chart */}
            <div className="space-y-2 rounded-lg border border-[#e5ebe7] bg-[#f8faf9] p-3 dark:border-[#1f2e28] dark:bg-[#141f1b]">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                Before vs After Shortfall
              </div>
              <div className="space-y-2">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-600 dark:text-zinc-400">Before (No Transfers)</span>
                    <span className="font-mono font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                      {result.shortfallBefore}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-rose-500 transition-all duration-500"
                      style={{
                        width: result.shortfallBefore > 0 ? "100%" : "0%",
                      }}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-600 dark:text-zinc-400">After (Optimized)</span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {result.shortfallAfter}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{
                        width: `${
                          result.shortfallBefore > 0
                            ? Math.round((result.shortfallAfter / result.shortfallBefore) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Plain-language narrative */}
            <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/50 px-3.5 py-2.5 text-sm leading-relaxed text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/25 dark:text-emerald-100">
              {runData.narrative}
            </div>

            {/* Transfer moves */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                Recommended Transfers ({result.moves.length})
              </h4>
              {result.moves.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#dce4df] px-3 py-3 text-center text-xs text-zinc-500 dark:border-[#1f2e28] dark:text-zinc-400">
                  No transfers needed — stock is already balanced against demand.
                </p>
              ) : (
                <ul className="space-y-2">
                  {result.moves.map((move: Move, idx: number) => (
                    <li
                      key={`${move.item}-${move.from}-${move.to}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5ebe7] bg-[#f8faf9] px-3.5 py-2.5 dark:border-[#1f2e28] dark:bg-[#0d1411]"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {move.from}
                        </span>
                        <span
                          aria-hidden="true"
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300"
                        >
                          →
                        </span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {move.to}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge tone="sky">{move.item}</StatusBadge>
                        <span className="rounded-lg bg-emerald-600 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-white">
                          {move.qty} units
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <RawJsonToggle data={runData} />
          </div>
        )}
      </div>
    </PanelCard>
  );
}
