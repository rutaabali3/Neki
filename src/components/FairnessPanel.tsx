"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ErrorBanner,
  PanelCard,
  RawJsonToggle,
  StatusBadge,
} from "@/components/ui";
import type { FairnessReport } from "@/lib/fairness";
import type { Allocation } from "@/lib/types";

interface FairnessResponse {
  allocations: Allocation[];
  report: FairnessReport;
  narrative?: string;
}

function formatPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function formatPerCapita(value: number): string {
  return value.toFixed(4);
}

function giniLabel(score: number): {
  label: string;
  tone: "emerald" | "amber" | "rose";
} {
  if (score <= 0.15) return { label: "Highly equitable", tone: "emerald" };
  if (score <= 0.3) return { label: "Moderate skew", tone: "amber" };
  return { label: "High inequality", tone: "rose" };
}

export function FairnessPanel() {
  const [data, setData] = useState<FairnessResponse | null>(null);
  const [toleranceRatio, setToleranceRatio] = useState<number>(0.25);
  const [loading, setLoading] = useState<boolean>(true);
  const [auditing, setAuditing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/fairness", { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`Failed to load fairness data (HTTP ${res.status})`);
        }
        const json = (await res.json()) as FairnessResponse;
        if (!cancelled) {
          setData(json);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load allocations",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAudit = useCallback(async () => {
    setAuditing(true);
    setError(null);
    try {
      const res = await fetch("/api/fairness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toleranceRatio }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(
          errBody.error ?? `Audit failed (HTTP ${res.status})`,
        );
      }
      const json = (await res.json()) as FairnessResponse;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audit request failed");
    } finally {
      setAuditing(false);
    }
  }, [toleranceRatio]);

  const derived = useMemo(() => {
    if (!data) {
      return { totalPop: 0, totalAlloc: 0, floor: 0, rows: [] };
    }
    const totalPop = data.allocations.reduce((s, a) => s + a.population, 0);
    const totalAlloc = data.allocations.reduce((s, a) => s + a.allocated, 0);
    const floor = data.report.meanPerCapita * (1 - toleranceRatio);
    const underservedSet = new Set(data.report.underserved);

    const rows = data.allocations
      .map((a) => {
        const popShare = totalPop > 0 ? a.population / totalPop : 0;
        const allocShare = totalAlloc > 0 ? a.allocated / totalAlloc : 0;
        const perCap = a.population > 0 ? a.allocated / a.population : 0;
        const gapRatio =
          data.report.meanPerCapita > 0
            ? (perCap - data.report.meanPerCapita) / data.report.meanPerCapita
            : 0;
        return {
          ...a,
          popShare,
          allocShare,
          perCap,
          gapRatio,
          isUnderserved: underservedSet.has(a.locality),
        };
      })
      .sort((a, b) => a.perCap - b.perCap);

    return { totalPop, totalAlloc, floor, rows };
  }, [data, toleranceRatio]);

  const report = data?.report ?? null;
  const giniPercent = report
    ? Math.max(0, Math.min(100, report.gini * 100))
    : 0;
  const giniMeta = report ? giniLabel(report.gini) : null;
  const maxShare = Math.max(
    0.01,
    ...derived.rows.flatMap((r) => [r.popShare, r.allocShare]),
  );

  return (
    <PanelCard
      id="fairness"
      title="F5 · Fairness Audit"
      subtitle="Per-capita equity analysis, Gini coefficient, and underserved locality detection across Karachi."
      badge={
        report ? (
          <StatusBadge tone={report.fair ? "emerald" : "rose"}>
            {report.fair
              ? "Fair Distribution"
              : `${report.underserved.length} Underserved`}
          </StatusBadge>
        ) : undefined
      }
    >
      <div className="space-y-5">
        {error ? <ErrorBanner message={error} /> : null}

        {/* Controls row */}
        <div className="flex flex-col gap-4 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 sm:flex-row sm:items-end sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="fairness-tolerance"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
              >
                Tolerance Band Below Mean
              </label>
              <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {Math.round(toleranceRatio * 100)}%
              </span>
            </div>
            <input
              id="fairness-tolerance"
              type="range"
              min={0.1}
              max={0.5}
              step={0.01}
              value={toleranceRatio}
              onChange={(e) => setToleranceRatio(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-zinc-200 accent-emerald-600 dark:bg-zinc-700"
            />
            <div className="flex justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>10% (strict)</span>
              <span>25% (default)</span>
              <span>50% (lenient)</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleAudit()}
            disabled={auditing || loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {auditing ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Auditing...
              </>
            ) : (
              "Audit allocation"
            )}
          </button>
        </div>

        {loading && !data ? (
          <div className="space-y-3 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
            <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-emerald-500/30 border-t-emerald-600" />
            Loading Karachi allocation equity metrics...
          </div>
        ) : null}

        {data && report ? (
          <>
            {/* Status banner + KPI grid */}
            <div
              className={`rounded-xl border p-4 transition-colors ${
                report.fair
                  ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30"
                  : "border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                      report.fair
                        ? "bg-emerald-600 text-white"
                        : "bg-rose-600 text-white"
                    }`}
                    aria-hidden="true"
                  >
                    {report.fair ? "✓" : "!"}
                  </span>
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        report.fair
                          ? "text-emerald-900 dark:text-emerald-200"
                          : "text-rose-900 dark:text-rose-200"
                      }`}
                    >
                      {report.fair
                        ? "Allocation is Fair (within tolerance band)"
                        : "Allocation is Skewed / Unfair"}
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      {report.fair
                        ? "Every locality sits above the minimum per-capita equity floor."
                        : `Flagged below floor: ${report.underserved.join(", ")}`}
                    </p>
                  </div>
                </div>
                {giniMeta ? (
                  <StatusBadge tone={giniMeta.tone}>
                    {giniMeta.label}
                  </StatusBadge>
                ) : null}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-white/70 bg-white/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Gini Coefficient
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {report.gini.toFixed(3)}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    0.000 ideal → 1.000 unequal
                  </p>
                </div>

                <div className="rounded-lg border border-white/70 bg-white/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Max Per-Capita Gap
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {formatPerCapita(report.maxGap)}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    units / person spread
                  </p>
                </div>

                <div className="rounded-lg border border-white/70 bg-white/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Mean Per-Capita
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {formatPerCapita(report.meanPerCapita)}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    floor: {formatPerCapita(derived.floor)}
                  </p>
                </div>
              </div>
            </div>

            {/* Gini equity gauge bar */}
            <div className="rounded-xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Gini Equity Gauge
                </span>
                <span className="font-mono text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  {report.gini.toFixed(3)} / 1.000
                </span>
              </div>

              <div className="relative pt-2 pb-1">
                <div className="h-3.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 shadow-inner" />
                <div
                  className="absolute top-0.5 -translate-x-1/2 transition-all duration-500"
                  style={{ left: `${giniPercent}%` }}
                >
                  <div className="h-6 w-1.5 rounded-full border border-white bg-zinc-900 shadow-md dark:border-zinc-900 dark:bg-white" />
                </div>
              </div>

              <div className="mt-1.5 flex justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                <span>0.0 · Ideal equality</span>
                <span>0.3 · Caution</span>
                <span>0.6 · Severe skew</span>
                <span>1.0 · Unequal</span>
              </div>
            </div>

            {/* Plain-language narrative callout */}
            {data.narrative ? (
              <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 p-4 dark:border-sky-900/60 dark:bg-sky-950/30">
                <div className="mb-1 flex items-center gap-2">
                  <StatusBadge tone="sky">Audit Narrative</StatusBadge>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Metric computed deterministically; explained in plain language
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                  {data.narrative}
                </p>
              </div>
            ) : null}

            {/* Per-locality Population Share vs Allocation Share chart */}
            <div className="rounded-xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Population Share vs. Allocation Share
                </h3>
                <div className="flex items-center gap-3 text-[11px] text-zinc-600 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-zinc-400 dark:bg-zinc-500" />
                    Population
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                    Allocated (Fair)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                    Underserved
                  </span>
                </div>
              </div>

              <div className="space-y-3.5">
                {derived.rows.map((row) => {
                  const popWidth = (row.popShare / maxShare) * 100;
                  const allocWidth = (row.allocShare / maxShare) * 100;
                  return (
                    <div
                      key={row.locality}
                      className={`rounded-lg border p-2.5 transition-colors ${
                        row.isUnderserved
                          ? "border-rose-200 bg-rose-50/50 dark:border-rose-900/50 dark:bg-rose-950/20"
                          : "border-zinc-100 bg-zinc-50/40 dark:border-zinc-800/80 dark:bg-zinc-900/30"
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            {row.locality}
                          </span>
                          {row.isUnderserved ? (
                            <StatusBadge tone="rose">Underserved</StatusBadge>
                          ) : (
                            <StatusBadge tone="emerald">Balanced</StatusBadge>
                          )}
                        </div>
                        <span
                          className={`font-mono text-xs font-medium ${
                            row.isUnderserved
                              ? "text-rose-700 dark:text-rose-300"
                              : "text-zinc-600 dark:text-zinc-400"
                          }`}
                        >
                          {row.gapRatio >= 0 ? "+" : ""}
                          {(row.gapRatio * 100).toFixed(0)}% vs mean
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-14 shrink-0 text-[11px] text-zinc-500 dark:text-zinc-400">
                            Pop.
                          </span>
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
                            <div
                              className="h-full rounded-full bg-zinc-400 transition-all duration-500 dark:bg-zinc-500"
                              style={{ width: `${popWidth}%` }}
                            />
                          </div>
                          <span className="w-12 shrink-0 text-right font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                            {formatPct(row.popShare)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="w-14 shrink-0 text-[11px] text-zinc-500 dark:text-zinc-400">
                            Alloc.
                          </span>
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                row.isUnderserved
                                  ? "bg-rose-500"
                                  : "bg-emerald-500"
                              }`}
                              style={{ width: `${allocWidth}%` }}
                            />
                          </div>
                          <span className="w-12 shrink-0 text-right font-mono text-[11px] font-medium text-zinc-800 dark:text-zinc-200">
                            {formatPct(row.allocShare)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Compact Allocation table */}
            <div className="overflow-x-auto rounded-xl border border-zinc-200/80 dark:border-zinc-800">
              <table className="w-full min-w-[460px] text-left text-xs">
                <thead className="bg-zinc-50 text-[11px] uppercase tracking-wider text-zinc-500 dark:bg-zinc-900/70 dark:text-zinc-400">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Locality</th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Population
                    </th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Allocated
                    </th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Per Capita
                    </th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/70 bg-white dark:divide-zinc-800 dark:bg-zinc-900/30">
                  {derived.rows.map((row) => (
                    <tr
                      key={row.locality}
                      className={
                        row.isUnderserved
                          ? "bg-rose-50/40 dark:bg-rose-950/15"
                          : undefined
                      }
                    >
                      <td className="px-3 py-2 font-medium text-zinc-900 dark:text-zinc-100">
                        {row.locality}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-zinc-600 dark:text-zinc-400">
                        {row.population.toLocaleString()}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-zinc-800 dark:text-zinc-200">
                        {row.allocated.toLocaleString()}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-zinc-800 dark:text-zinc-200">
                        {formatPerCapita(row.perCap)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <StatusBadge
                          tone={row.isUnderserved ? "rose" : "emerald"}
                        >
                          {row.isUnderserved ? "Flagged" : "OK"}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <RawJsonToggle data={data} />
          </>
        ) : null}
      </div>
    </PanelCard>
  );
}
