"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ErrorBanner,
  PanelCard,
  RawJsonToggle,
  SourceBadge,
  StatusBadge,
} from "@/components/ui";
import type { OfferAssessment } from "@/lib/dispatch";
import type { DonorOffer } from "@/lib/types";

interface ActiveOffer extends DonorOffer {
  assessment: OfferAssessment;
}

interface DispatchGetResponse {
  ambientTempC: number;
  offers: ActiveOffer[];
}

interface DispatchPostResponse {
  source: "gemini" | "offline";
  ambientTempC: number;
  offer: DonorOffer;
  effectiveSafeHours: number;
  assessment: OfferAssessment;
}

const SAMPLE_OFFERS = [
  "40 plate biryani DHA, 2 ghante mein ready",
  "100 milk packs Clifton, ready now",
  "25 kg ration bags Saddar, 3 hours",
];

type HeatRisk = {
  label: string;
  tone: "sky" | "emerald" | "amber" | "rose";
  factor: string;
};

function getHeatRisk(tempC: number): HeatRisk {
  if (tempC >= 40) return { label: "Extreme Heat", tone: "rose", factor: "0.3x window" };
  if (tempC >= 35) return { label: "Hot", tone: "amber", factor: "0.4x window" };
  if (tempC >= 30) return { label: "Warm", tone: "amber", factor: "0.6x window" };
  if (tempC >= 25) return { label: "Moderate", tone: "emerald", factor: "1.0x window" };
  if (tempC >= 20) return { label: "Mild", tone: "sky", factor: "1.1x window" };
  return { label: "Cool Chain", tone: "sky", factor: "1.25x window" };
}

function getVerdict(assessment: OfferAssessment): {
  label: string;
  tone: "emerald" | "amber" | "rose";
  barColor: string;
} {
  if (!assessment.dispatchable) {
    return { label: "Expired · Do Not Dispatch", tone: "rose", barColor: "bg-rose-500" };
  }
  if (assessment.minutesLeft <= 30) {
    return { label: "Urgent · Dispatch Now", tone: "amber", barColor: "bg-amber-500" };
  }
  return { label: "Safe to Dispatch", tone: "emerald", barColor: "bg-emerald-500" };
}

function formatSafeUntil(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMinutesRemaining(minutes: number): string {
  if (minutes <= 0) return `${Math.abs(minutes)}m overdue`;
  if (minutes < 60) return `${minutes}m left`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs >= 48) {
    const days = Math.floor(hrs / 24);
    return `${days}d ${hrs % 24}h left`;
  }
  return mins > 0 ? `${hrs}h ${mins}m left` : `${hrs}h left`;
}

function computeProgressPct(minutesLeft: number, safeHours: number): number {
  if (minutesLeft <= 0) return 0;
  const totalMinutes = Math.max(safeHours * 60, minutesLeft, 1);
  return Math.max(4, Math.min(100, Math.round((minutesLeft / totalMinutes) * 100)));
}

export function DispatchPanel() {
  const [text, setText] = useState(SAMPLE_OFFERS[0]);
  const [ambientTempC, setAmbientTempC] = useState(35);
  const [activeOffers, setActiveOffers] = useState<ActiveOffer[]>([]);
  const [feedTempC, setFeedTempC] = useState<number | null>(null);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DispatchPostResponse | null>(null);

  const loadOffers = useCallback(async () => {
    setLoadingFeed(true);
    try {
      const res = await fetch("/api/dispatch");
      if (!res.ok) throw new Error(`Failed to load donor offers (${res.status})`);
      const data = (await res.json()) as DispatchGetResponse;
      setActiveOffers(data.offers ?? []);
      setFeedTempC(data.ambientTempC ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load active offers");
    } finally {
      setLoadingFeed(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function fetchInitial() {
      try {
        const res = await fetch("/api/dispatch");
        if (!res.ok) throw new Error(`Failed to load donor offers (${res.status})`);
        const data = (await res.json()) as DispatchGetResponse;
        if (!cancelled) {
          setActiveOffers(data.offers ?? []);
          setFeedTempC(data.ambientTempC ?? null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load active offers");
        }
      } finally {
        if (!cancelled) {
          setLoadingFeed(false);
        }
      }
    }
    void fetchInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError("Enter a donor surplus offer before checking dispatch safety.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed, ambientTempC }),
      });
      const payload = (await res.json().catch(() => ({}))) as Partial<DispatchPostResponse> & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(payload.error ?? `Dispatch check failed (${res.status})`);
      }
      setResult(payload as DispatchPostResponse);
      await loadOffers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dispatch check failed");
    } finally {
      setSubmitting(false);
    }
  }

  const heatRisk = getHeatRisk(ambientTempC);
  const verdict = result ? getVerdict(result.assessment) : null;

  return (
    <PanelCard
      id="dispatch"
      title="F3 · Expiry-Aware Donor Dispatch"
      subtitle="Temperature-adjusted safe windows prevent spoiled food dispatch in Karachi heat."
      badge={
        <StatusBadge tone={heatRisk.tone}>
          {ambientTempC}°C · {heatRisk.label}
        </StatusBadge>
      }
    >
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="dispatch-offer-text"
              className="block text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400"
            >
              Donor surplus offer
            </label>
            <textarea
              id="dispatch-offer-text"
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. 40 plate biryani DHA, 2 ghante mein ready"
              className="w-full resize-none rounded-xl border border-[#dce4df] bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-[#1f2e28] dark:bg-[#0d1411] dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_OFFERS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setText(sample)}
                  className="rounded-full border border-[#dce4df] bg-[#f4f8f5] px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 dark:border-[#1f2e28] dark:bg-[#141f1b] dark:text-zinc-300 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#e5ebe7] bg-[#f8faf9] p-3.5 dark:border-[#1f2e28] dark:bg-[#0d1411]">
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="dispatch-temp-slider"
                className="text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400"
              >
                Karachi Ambient Temp
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  {heatRisk.factor}
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                  {ambientTempC}°C
                </span>
              </div>
            </div>
            <input
              id="dispatch-temp-slider"
              type="range"
              min={18}
              max={46}
              step={1}
              value={ambientTempC}
              onChange={(e) => setAmbientTempC(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-gradient-to-r from-sky-400 via-emerald-400 via-amber-400 to-rose-500 accent-emerald-600"
            />
            <div className="mt-1.5 flex justify-between text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              <span>18°C Cool</span>
              <span>25°C Mild</span>
              <span>35°C Hot</span>
              <span>46°C Extreme</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Safety verdict is computed deterministically after extraction.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Assessing..." : "Assess dispatch"}
            </button>
          </div>
        </form>

        {error && <ErrorBanner message={error} />}

        {result && verdict && (
          <div className="space-y-4 rounded-xl border border-[#dce4df] bg-white p-4 shadow-sm dark:border-[#1f2e28] dark:bg-[#0f1714]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={verdict.tone}>{verdict.label}</StatusBadge>
                <SourceBadge source={result.source} />
              </div>
              <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                {result.ambientTempC}°C ambient
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-[#e5ebe7] bg-[#f8faf9] p-3 dark:border-[#1f2e28] dark:bg-[#141f1b]">
                <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Effective Safe Window
                </div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                    {result.effectiveSafeHours}
                  </span>
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    hrs
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-[#e5ebe7] bg-[#f8faf9] p-3 dark:border-[#1f2e28] dark:bg-[#141f1b]">
                <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Safe Until
                </div>
                <div className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatSafeUntil(result.assessment.safeUntil)}
                </div>
                <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {formatMinutesRemaining(result.assessment.minutesLeft)}
                </div>
              </div>

              <div className="rounded-lg border border-[#e5ebe7] bg-[#f8faf9] p-3 dark:border-[#1f2e28] dark:bg-[#141f1b]">
                <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Offer Summary
                </div>
                <div className="mt-1 text-sm font-semibold capitalize text-zinc-900 dark:text-zinc-100">
                  {result.offer.servings} × {result.offer.item}
                </div>
                <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {result.offer.locality}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  Safe-window headroom
                </span>
                <span className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                  {formatMinutesRemaining(result.assessment.minutesLeft)}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${verdict.barColor}`}
                  style={{
                    width: `${computeProgressPct(
                      result.assessment.minutesLeft,
                      result.effectiveSafeHours,
                    )}%`,
                  }}
                />
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                {result.assessment.reason}
              </p>
            </div>

            <RawJsonToggle data={result} />
          </div>
        )}

        <div className="space-y-2.5 border-t border-[#e5ebe7] pt-4 dark:border-[#1f2e28]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
              Active Donor Offers ({activeOffers.length})
            </h3>
            <div className="flex items-center gap-2">
              {feedTempC !== null && (
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Demo temperature · {feedTempC}°C
                </span>
              )}
              <button
                type="button"
                onClick={() => void loadOffers()}
                className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Refresh
              </button>
            </div>
          </div>

          {loadingFeed ? (
            <div className="rounded-xl border border-dashed border-[#dce4df] px-3 py-4 text-center text-xs text-zinc-500 dark:border-[#1f2e28] dark:text-zinc-400">
              Loading active donor offers...
            </div>
          ) : activeOffers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#dce4df] px-3 py-4 text-center text-xs text-zinc-500 dark:border-[#1f2e28] dark:text-zinc-400">
              No donor offers logged yet. Submit an offer above to evaluate its safe window.
            </div>
          ) : (
            <ul className="space-y-2">
              {activeOffers.map((offer) => {
                const v = getVerdict(offer.assessment);
                return (
                  <li
                    key={offer.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5ebe7] bg-[#f8faf9] px-3 py-2.5 dark:border-[#1f2e28] dark:bg-[#0d1411]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold capitalize text-zinc-900 dark:text-zinc-100">
                          {offer.item}
                        </span>
                        <span className="rounded-md bg-zinc-200/70 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {offer.servings} servings
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        {offer.locality} · Safe until {formatSafeUntil(offer.assessment.safeUntil)}
                      </div>
                    </div>
                    <StatusBadge tone={v.tone}>
                      {offer.assessment.dispatchable
                        ? formatMinutesRemaining(offer.assessment.minutesLeft)
                        : "Expired"}
                    </StatusBadge>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </PanelCard>
  );
}
