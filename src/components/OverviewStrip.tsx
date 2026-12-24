"use client";

import React, { useEffect, useState } from "react";
import { StatusBadge, type StatusTone } from "@/components/ui";
import type { FairnessReport } from "@/lib/fairness";
import type { RebalanceResult } from "@/lib/optimizer";
import type { DonorOffer, NeedRequest } from "@/lib/types";

interface IntakeSummary {
  requests: NeedRequest[];
}

interface DispatchSummary {
  ambientTempC: number;
  offers: DonorOffer[];
}

interface RebalanceSummary {
  result: RebalanceResult;
  baselineShortfall: number;
}

interface FairnessSummary {
  report: FairnessReport;
}

interface OverviewData {
  activeRequests: number;
  highUrgencyCount: number;
  donorOffers: number;
  ambientTempC: number;
  shortfallBefore: number;
  shortfallAfter: number;
  shortfallReduced: number;
  gini: number;
  fair: boolean;
  underservedCount: number;
}

function getTempMeta(tempC: number): { label: string; tone: StatusTone } {
  if (tempC >= 38) return { label: "Extreme heat", tone: "rose" };
  if (tempC >= 32) return { label: "Warm", tone: "amber" };
  return { label: "Mild", tone: "emerald" };
}

export function OverviewStrip({ refreshKey = 0 }: { refreshKey?: number }) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [intakeRes, dispatchRes, rebalanceRes, fairnessRes] = await Promise.all([
          fetch("/api/intake", { cache: "no-store" }),
          fetch("/api/dispatch", { cache: "no-store" }),
          fetch("/api/rebalance", { cache: "no-store" }),
          fetch("/api/fairness", { cache: "no-store" }),
        ]);

        if (!intakeRes.ok || !dispatchRes.ok || !rebalanceRes.ok || !fairnessRes.ok) {
          throw new Error("Unable to refresh live KPI metrics");
        }

        const [intake, dispatch, rebalance, fairness] = (await Promise.all([
          intakeRes.json(),
          dispatchRes.json(),
          rebalanceRes.json(),
          fairnessRes.json(),
        ])) as [IntakeSummary, DispatchSummary, RebalanceSummary, FairnessSummary];

        if (cancelled) return;

        const requests = intake.requests ?? [];
        const highUrgencyCount = requests.filter((r) => r.urgency >= 4).length;

        setData({
          activeRequests: requests.length,
          highUrgencyCount,
          donorOffers: (dispatch.offers ?? []).length,
          ambientTempC: dispatch.ambientTempC ?? 32,
          shortfallBefore: rebalance.result.shortfallBefore,
          shortfallAfter: rebalance.result.shortfallAfter,
          shortfallReduced: rebalance.result.shortfallReduced,
          gini: fairness.report.gini,
          fair: fairness.report.fair,
          underservedCount: fairness.report.underserved.length,
        });
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load overview");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const reductionPct =
    data && data.shortfallBefore > 0
      ? Math.round((data.shortfallReduced / data.shortfallBefore) * 100)
      : 0;
  const tempMeta = data ? getTempMeta(data.ambientTempC) : null;

  return (
    <section aria-label="Operational KPIs" className="mb-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Active Requests */}
        <div className="group rounded-2xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(12,26,20,0.04)] transition-all hover:border-border-strong dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Active Requests
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                {data ? (
                  <span className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-foreground">
                    {data.activeRequests}
                  </span>
                ) : (
                  <span className="inline-block h-7 w-12 animate-pulse rounded-md bg-card-muted" />
                )}
              </div>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15 dark:bg-emerald-500/12 dark:text-emerald-300 dark:ring-emerald-400/20">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            {data ? (
              <>
                <StatusBadge tone={data.highUrgencyCount > 0 ? "amber" : "emerald"}>
                  {data.highUrgencyCount} high urgency
                </StatusBadge>
                <span className="text-[11px] text-muted">urgency ≥ 4</span>
              </>
            ) : (
              <span className="inline-block h-5 w-24 animate-pulse rounded-full bg-card-muted" />
            )}
          </div>
        </div>

        {/* Card 2: Donor Offers */}
        <div className="group rounded-2xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(12,26,20,0.04)] transition-all hover:border-border-strong dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Donor Offers
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                {data ? (
                  <span className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-foreground">
                    {data.donorOffers}
                  </span>
                ) : (
                  <span className="inline-block h-7 w-12 animate-pulse rounded-md bg-card-muted" />
                )}
              </div>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/15 dark:bg-amber-500/12 dark:text-amber-300 dark:ring-amber-400/20">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
              </svg>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            {data && tempMeta ? (
              <>
                <StatusBadge tone={tempMeta.tone}>
                  {data.ambientTempC}°C ambient
                </StatusBadge>
                <span className="text-[11px] text-muted">{tempMeta.label}</span>
              </>
            ) : (
              <span className="inline-block h-5 w-24 animate-pulse rounded-full bg-card-muted" />
            )}
          </div>
        </div>

        {/* Card 3: Stock Shortfall */}
        <div className="group rounded-2xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(12,26,20,0.04)] transition-all hover:border-border-strong dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Stock Shortfall
              </p>
              <div className="mt-2 flex items-baseline gap-1.5">
                {data ? (
                  <>
                    <span className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-muted line-through decoration-muted/60">
                      {data.shortfallBefore}
                    </span>
                    <span className="text-sm text-muted" aria-hidden="true">
                      →
                    </span>
                    <span className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-emerald-700 dark:text-emerald-400">
                      {data.shortfallAfter}
                    </span>
                  </>
                ) : (
                  <span className="inline-block h-7 w-24 animate-pulse rounded-md bg-card-muted" />
                )}
              </div>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-600/15 dark:bg-teal-500/12 dark:text-teal-300 dark:ring-teal-400/20">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m16 3 4 4-4 4" />
                <path d="M20 7H4" />
                <path d="m8 21-4-4 4-4" />
                <path d="M4 17h16" />
              </svg>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            {data ? (
              <>
                <StatusBadge tone={data.shortfallReduced > 0 ? "emerald" : "zinc"}>
                  {reductionPct > 0 ? `-${reductionPct}% shortfall` : "Balanced"}
                </StatusBadge>
                <span className="text-[11px] text-muted">
                  {data.shortfallReduced} units rescued
                </span>
              </>
            ) : (
              <span className="inline-block h-5 w-24 animate-pulse rounded-full bg-card-muted" />
            )}
          </div>
        </div>

        {/* Card 4: Equity Gini */}
        <div className="group rounded-2xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(12,26,20,0.04)] transition-all hover:border-border-strong dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Equity Gini
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                {data ? (
                  <span className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-foreground">
                    {data.gini.toFixed(3)}
                  </span>
                ) : (
                  <span className="inline-block h-7 w-16 animate-pulse rounded-md bg-card-muted" />
                )}
              </div>
            </div>
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
                data && !data.fair
                  ? "bg-rose-50 text-rose-700 ring-rose-600/15 dark:bg-rose-500/12 dark:text-rose-300 dark:ring-rose-400/20"
                  : "bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-500/12 dark:text-emerald-300 dark:ring-emerald-400/20"
              }`}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="12" x2="12" y1="3" y2="21" />
                <path d="m5 8 7-2 7 2" />
                <path d="m3 14 2-6 2 6a2.5 2.5 0 0 1-4 0Z" />
                <path d="m17 14 2-6 2 6a2.5 2.5 0 0 1-4 0Z" />
                <line x1="8" x2="16" y1="21" y2="21" />
              </svg>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            {data ? (
              <>
                <StatusBadge tone={data.fair ? "emerald" : "rose"}>
                  {data.fair ? "Fair" : "Skewed"}
                </StatusBadge>
                <span className="text-[11px] text-muted">
                  {data.fair
                    ? "Within band"
                    : `${data.underservedCount} underserved`}
                </span>
              </>
            ) : (
              <span className="inline-block h-5 w-20 animate-pulse rounded-full bg-card-muted" />
            )}
          </div>
        </div>
      </div>

      {error ? (
        <p className="mt-2 text-xs text-rose-700 dark:text-rose-300">{error}</p>
      ) : null}
    </section>
  );
}
