"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ErrorBanner,
  PanelCard,
  RawJsonToggle,
  StatusBadge,
} from "@/components/ui";
import type { NeedRequest } from "@/lib/types";

interface DedupeCandidate {
  id: string;
  locality: string;
  branch?: string;
  score: number;
  reasons: string[];
  request: NeedRequest;
}

interface DedupeResponse {
  target: NeedRequest;
  duplicates: DedupeCandidate[];
}

function scoreBarColor(score: number): string {
  if (score >= 0.8) return "bg-rose-500";
  if (score >= 0.65) return "bg-amber-500";
  return "bg-emerald-500";
}

function scoreTone(score: number): "rose" | "amber" | "emerald" {
  if (score >= 0.8) return "rose";
  if (score >= 0.65) return "amber";
  return "emerald";
}

export function DedupePanel() {
  const [requests, setRequests] = useState<NeedRequest[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [threshold, setThreshold] = useState<number>(0.62);
  const [loadingList, setLoadingList] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DedupeResponse | null>(null);

  const loadRequests = useCallback(async () => {
    try {
      setLoadingList(true);
      setError(null);
      const res = await fetch("/api/intake", { cache: "no-store" });
      if (!res.ok) throw new Error(`Failed to load requests (${res.status})`);
      const data = (await res.json()) as { requests?: NeedRequest[] };
      const list = Array.isArray(data.requests) ? data.requests : [];
      setRequests(list);
      setSelectedId((prev) =>
        prev && list.some((r) => r.id === prev) ? prev : (list[0]?.id ?? ""),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load requests.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchInitialRequests() {
      try {
        const res = await fetch("/api/intake", { cache: "no-store" });
        if (!res.ok) throw new Error(`Failed to load requests (${res.status})`);
        const data = (await res.json()) as { requests?: NeedRequest[] };
        const list = Array.isArray(data.requests) ? data.requests : [];
        if (active) {
          setRequests(list);
          setSelectedId((prev) =>
            prev && list.some((r) => r.id === prev) ? prev : (list[0]?.id ?? ""),
          );
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load requests.");
        }
      } finally {
        if (active) {
          setLoadingList(false);
        }
      }
    }
    void fetchInitialRequests();
    return () => {
      active = false;
    };
  }, []);

  async function runCheck() {
    if (!selectedId) {
      setError("Select a request to check for cross-branch duplicates.");
      return;
    }

    setChecking(true);
    setError(null);
    try {
      const res = await fetch("/api/dedupe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selectedId, threshold }),
      });

      const data = (await res.json()) as DedupeResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? `Duplicate check failed (${res.status})`);
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Duplicate check failed.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <PanelCard
      id="dedupe"
      title="F2 · Duplicate & Fraud Sentinel"
      subtitle="Cross-branch similarity scoring across contact number, locality, need type, and message text. Nothing is auto-rejected — reviewers decide."
      badge={
        result ? (
          <StatusBadge tone={result.duplicates.length > 0 ? "amber" : "emerald"}>
            {result.duplicates.length > 0
              ? `${result.duplicates.length} flagged`
              : "Clear"}
          </StatusBadge>
        ) : (
          <StatusBadge tone="zinc">{requests.length} requests</StatusBadge>
        )
      }
    >
      <div className="space-y-5">
        {/* Controls */}
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label
                htmlFor="dedupe-request"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
              >
                Target Request
              </label>
              <select
                id="dedupe-request"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                disabled={loadingList || requests.length === 0}
                className="w-full rounded-xl border border-[#d6e2db] bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60 dark:border-[#24362f] dark:bg-[#0d1411] dark:text-zinc-100"
              >
                {requests.length === 0 ? (
                  <option value="">No requests available</option>
                ) : (
                  requests.map((req) => (
                    <option key={req.id} value={req.id}>
                      {req.needType.toUpperCase()} · {req.locality} ({req.branch ?? "No branch"}) —{" "}
                      {req.id}
                    </option>
                  ))
                )}
              </select>
            </div>
            <button
              type="button"
              onClick={() => void loadRequests()}
              className="rounded-xl border border-[#d6e2db] bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:border-emerald-500 hover:text-emerald-700 dark:border-[#24362f] dark:bg-[#16211d] dark:text-zinc-200 dark:hover:border-emerald-500/60 dark:hover:text-emerald-300"
            >
              Refresh
            </button>
          </div>

          {/* Threshold Slider */}
          <div className="rounded-xl border border-[#e5ebe7] bg-[#f8faf9] p-3.5 dark:border-[#1f2e28] dark:bg-[#0d1411]">
            <div className="flex items-center justify-between">
              <label
                htmlFor="dedupe-threshold"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
              >
                Similarity Threshold
              </label>
              <StatusBadge tone={threshold <= 0.55 ? "amber" : threshold >= 0.78 ? "sky" : "emerald"}>
                {Math.round(threshold * 100)}% ({threshold.toFixed(2)})
              </StatusBadge>
            </div>
            <input
              id="dedupe-threshold"
              type="range"
              min={0.4}
              max={0.9}
              step={0.01}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-zinc-200 accent-emerald-600 dark:bg-zinc-800"
            />
            <div className="mt-1 flex justify-between text-[11px] text-zinc-400">
              <span>0.40 · Strict recall</span>
              <span>0.62 · Default</span>
              <span>0.90 · High precision</span>
            </div>
          </div>

          {error && <ErrorBanner message={error} />}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void runCheck()}
              disabled={checking || !selectedId}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {checking && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              {checking ? "Scanning branches..." : "Check Duplicates"}
            </button>
          </div>
        </div>

        {/* Results */}
        {result && (
          <div className="space-y-4">
            {/* Target Summary */}
            <div className="rounded-2xl border border-[#d6e2db] bg-[#f8faf9] p-4 dark:border-[#22332c] dark:bg-[#0d1411]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Target
                  </span>
                  <StatusBadge tone="sky">{result.target.branch ?? "No branch"}</StatusBadge>
                  <StatusBadge tone="emerald">{result.target.needType}</StatusBadge>
                </div>
                <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  {result.target.id}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {result.target.locality} · {result.target.household} people · Urgency{" "}
                {result.target.urgency}/5
                {result.target.contact ? ` · ${result.target.contact}` : ""}
              </p>
              <p dir="auto" className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                {result.target.rawText}
              </p>
            </div>

            {/* Ranked Candidates or Clear State */}
            {result.duplicates.length === 0 ? (
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <svg
                  className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <p className="text-sm font-medium text-emerald-900 dark:text-emerald-200">
                  Clear — no cross-branch duplicates detected above threshold
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Ranked Duplicate Candidates ({result.duplicates.length})
                </h3>
                {result.duplicates.map((candidate, index) => {
                  const pct = Math.round(candidate.score * 100);
                  const crossBranch =
                    Boolean(candidate.branch) &&
                    Boolean(result.target.branch) &&
                    candidate.branch !== result.target.branch;

                  return (
                    <div
                      key={candidate.id}
                      className="rounded-2xl border border-[#e5ebe7] bg-white p-4 shadow-xs dark:border-[#1f2e28] dark:bg-[#111916]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-100 text-[11px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                            {index + 1}
                          </span>
                          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            {candidate.locality}
                          </span>
                          <StatusBadge tone={crossBranch ? "rose" : "zinc"}>
                            {result.target.branch ?? "?"} ↔ {candidate.branch ?? "?"}
                          </StatusBadge>
                        </div>
                        <StatusBadge tone={scoreTone(candidate.score)}>
                          {pct}% similar
                        </StatusBadge>
                      </div>

                      {/* Horizontal similarity score bar */}
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${scoreBarColor(candidate.score)}`}
                          style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
                        />
                      </div>

                      <p dir="auto" className="mt-2.5 text-xs text-zinc-600 dark:text-zinc-400">
                        {candidate.request.rawText}
                      </p>

                      {/* Reason chips */}
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {candidate.reasons.length > 0 ? (
                          candidate.reasons.map((reason) => (
                            <span
                              key={reason}
                              className="rounded-full border border-[#d6e2db] bg-[#f4f8f6] px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-[#24362f] dark:bg-[#16211d] dark:text-zinc-300"
                            >
                              {reason}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-zinc-400">
                            Matched via blended field score
                          </span>
                        )}
                        <span className="ml-auto font-mono text-[10px] text-zinc-400">
                          {candidate.id}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <RawJsonToggle data={result} />
          </div>
        )}
      </div>
    </PanelCard>
  );
}
