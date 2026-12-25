"use client";

import { useCallback, useRef, useState } from "react";
import {
  ErrorBanner,
  PanelCard,
  RawJsonToggle,
  SourceBadge,
  StatusBadge,
} from "@/components/ui";
import type {
  VerificationDecision,
  VerificationEvidence,
} from "@/lib/verify";

type VerifyMode = "photo" | "preset";

interface VerifyClaim {
  item: string;
  quantity: number;
  locality: string;
}

interface VerifyResponse {
  source: "provided" | "gemini" | "offline";
  claim: VerifyClaim;
  evidence: VerificationEvidence;
  decision: VerificationDecision;
}

interface DemoPreset {
  id: string;
  label: string;
  shortTag: string;
  description: string;
  tone: "emerald" | "amber" | "rose";
  evidence: VerificationEvidence;
}

const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "accept",
    label: "Strong Match",
    shortTag: "Evidence consistent",
    description: "Goods visible, 96% counted, matching site.",
    tone: "emerald",
    evidence: {
      itemMatched: true,
      quantityRatio: 0.96,
      locationMatched: true,
      notes: "Sealed ration bags clearly stacked in courtyard matching claim.",
    },
  },
  {
    id: "review",
    label: "Short Count",
    shortTag: "Human Review",
    description: "Right goods & place, but only 60% visible.",
    tone: "amber",
    evidence: {
      itemMatched: true,
      quantityRatio: 0.6,
      locationMatched: true,
      notes: "Goods and site match, but partially obscured boxes need manual recount.",
    },
  },
  {
    id: "reject",
    label: "Mismatch",
    shortTag: "Evidence mismatch",
    description: "Wrong items, 20% count, mismatched place.",
    tone: "rose",
    evidence: {
      itemMatched: false,
      quantityRatio: 0.2,
      locationMatched: false,
      notes: "Unrelated cargo and non-matching street signage detected.",
    },
  },
];

function getVerdictDisplay(
  decision: VerificationDecision,
  evidence: VerificationEvidence,
): {
  code: "accept" | "review" | "reject";
  label: string;
  subtitle: string;
  tone: "emerald" | "amber" | "rose";
  strokeClass: string;
} {
  if (decision.verified) {
    return {
      code: "accept",
      label: "Evidence meets configured checks",
      subtitle: "The evidence signals match configured thresholds. A reviewer must confirm the claim.",
      tone: "emerald",
      strokeClass: "stroke-emerald-500",
    };
  }
  if (
    decision.confidence >= 0.5 &&
    (evidence.itemMatched || evidence.locationMatched)
  ) {
    return {
      code: "review",
      label: "Human Review",
      subtitle:
        "Partial evidence detected — routed to a human reviewer before closing claim.",
      tone: "amber",
      strokeClass: "stroke-amber-500",
    };
  }
  return {
    code: "reject",
    label: "Evidence needs review",
    subtitle:
      "The evidence signals do not meet configured checks. Review the claim and reasons before deciding.",
    tone: "rose",
    strokeClass: "stroke-rose-500",
  };
}

function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Could not read image file."));
        return;
      }
      const commaIndex = result.indexOf(",");
      const base64 = commaIndex >= 0 ? result.slice(commaIndex + 1) : result;
      resolve({
        base64,
        mimeType: file.type || "image/jpeg",
      });
    };
    reader.onerror = () => reject(new Error("Failed to read selected image."));
    reader.readAsDataURL(file);
  });
}

export function VerifyPanel() {
  const [item, setItem] = useState<string>("ration bags");
  const [quantity, setQuantity] = useState<string>("25");
  const [locality, setLocality] = useState<string>("Orangi Town");

  const [mode, setMode] = useState<VerifyMode>("preset");
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);

  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>("image/jpeg");
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResponse | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const clearImage = useCallback(() => {
    setImagePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setImageFileName(null);
    setImageBase64(null);
    setImageMimeType("image/jpeg");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (JPEG, PNG, WebP, etc.).");
      return;
    }
    setError(null);
    try {
      const { base64, mimeType } = await fileToBase64(file);
      const url = URL.createObjectURL(file);
      setImagePreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setImageFileName(file.name);
      setImageBase64(base64);
      setImageMimeType(mimeType);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load image.");
    }
  }, []);

  const runVerification = useCallback(
    async (payload: {
      evidence?: VerificationEvidence;
      usePhoto?: boolean;
    }) => {
      const parsedQty = Number(quantity);
      if (!item.trim() || !locality.trim() || !Number.isFinite(parsedQty) || parsedQty <= 0) {
        setError("Enter a valid item name, locality, and positive quantity.");
        return;
      }

      if (payload.usePhoto && !imageBase64) {
        setError("Upload a delivery photo first, or switch to Quick Demo Presets.");
        return;
      }

      setSubmitting(true);
      setError(null);
      try {
        const body: {
          claim: VerifyClaim;
          evidence?: VerificationEvidence;
          imageBase64?: string;
          imageMimeType?: string;
        } = {
          claim: {
            item: item.trim(),
            quantity: parsedQty,
            locality: locality.trim(),
          },
        };

        if (payload.evidence) {
          body.evidence = payload.evidence;
        } else if (payload.usePhoto && imageBase64) {
          body.imageBase64 = imageBase64;
          body.imageMimeType = imageMimeType;
        }

        const res = await fetch("/api/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(
            errBody.error ?? `Verification failed (HTTP ${res.status})`,
          );
        }

        const json = (await res.json()) as VerifyResponse;
        setResult(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Verification request failed.");
      } finally {
        setSubmitting(false);
      }
    },
    [imageBase64, imageMimeType, item, locality, quantity],
  );

  const verdict = result
    ? getVerdictDisplay(result.decision, result.evidence)
    : null;
  const confidencePct = result
    ? Math.round(Math.max(0, Math.min(1, result.decision.confidence)) * 100)
    : 0;
  const ratioClamped = result
    ? Math.max(0, Math.min(1, result.evidence.quantityRatio))
    : 0;

  const ringRadius = 32;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - confidencePct / 100);

  return (
    <PanelCard
      id="verify"
      title="F6 · Verify Delivery"
      subtitle="Gemini Vision evidence extraction paired with a deterministic, auditable decision rule."
      badge={
        verdict ? (
          <StatusBadge tone={verdict.tone}>{verdict.label}</StatusBadge>
        ) : undefined
      }
    >
      <div className="space-y-5">
        {error ? <ErrorBanner message={error} /> : null}

        {/* Claim inputs */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Item Claimed
            </span>
            <input
              type="text"
              value={item}
              onChange={(e) => setItem(e.target.value)}
              placeholder="e.g. ration bags"
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Quantity
            </span>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="25"
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-sm text-zinc-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Locality
            </span>
            <input
              type="text"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="e.g. Orangi Town"
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>
        </div>

        {/* Segmented mode toggle */}
        <div
          className="grid grid-cols-2 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900"
          role="tablist"
          aria-label="Evidence input mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "preset"}
            onClick={() => setMode("preset")}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
              mode === "preset"
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
            }`}
          >
            Quick Demo Presets (Offline)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "photo"}
            onClick={() => setMode("photo")}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
              mode === "photo"
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
            }`}
          >
            Photo Evidence (Gemini Vision)
          </button>
        </div>

        {/* Mode content */}
        {mode === "preset" ? (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {DEMO_PRESETS.map((preset) => {
              const active = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setSelectedPresetId(preset.id);
                    void runVerification({ evidence: preset.evidence });
                  }}
                  className={`flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    active
                      ? "border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500/30 dark:border-emerald-500/80 dark:bg-emerald-950/25"
                      : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-zinc-700"
                  }`}
                >
                  <StatusBadge tone={preset.tone}>
                    {preset.shortTag}
                  </StatusBadge>
                  <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {preset.label}
                  </span>
                  <span className="text-xs leading-snug text-zinc-500 dark:text-zinc-400">
                    {preset.description}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) void handleFile(dropped);
              }}
              className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-5 text-center transition ${
                isDragging
                  ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30"
                  : "border-zinc-300 bg-zinc-50/60 hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-900/40"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                aria-label="Upload delivery proof photo"
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  if (chosen) void handleFile(chosen);
                }}
                className="sr-only"
              />

              {imagePreviewUrl ? (
                <div className="flex w-full flex-col items-center gap-3 sm:flex-row sm:text-left">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagePreviewUrl}
                    alt="Selected delivery proof preview"
                    className="h-24 w-24 shrink-0 rounded-lg border border-zinc-200 object-cover shadow-sm dark:border-zinc-700"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {imageFileName ?? "Selected photo"}
                    </p>
                    <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                      {imageMimeType} · ready for Gemini Vision
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                      >
                        Change photo
                      </button>
                      <button
                        type="button"
                        onClick={clearImage}
                        className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                      Drag &amp; drop delivery photo here
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      JPEG, PNG, or WebP · analyzed via Gemini Vision
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-800 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  >
                    Browse image
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              disabled={submitting || !imageBase64}
              onClick={() => {
                setSelectedPresetId(null);
                void runVerification({ usePhoto: true });
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Verifying photo...
                </>
              ) : (
                "Verify delivery photo"
              )}
            </button>
          </div>
        )}

        {/* Loading indicator for preset clicks */}
        {submitting && mode === "preset" ? (
          <div className="flex items-center justify-center gap-2 py-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-emerald-500/30 border-t-emerald-600" />
            Evaluating verification decision rule...
          </div>
        ) : null}

        {/* Decision result */}
        {result && verdict ? (
          <div className="space-y-4">
            {/* Big verdict + confidence ring */}
            <div
              className={`flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                verdict.code === "accept"
                  ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30"
                  : verdict.code === "review"
                    ? "border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30"
                    : "border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30"
              }`}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={verdict.tone}>
                    {verdict.label}
                  </StatusBadge>
                  <SourceBadge source={result.source} />
                </div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {verdict.subtitle}
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Claim:{" "}
                  <span className="font-mono font-medium">
                    {result.claim.quantity} × {result.claim.item}
                  </span>{" "}
                  at <span className="font-medium">{result.claim.locality}</span>
                </p>
              </div>

              {/* SVG confidence ring */}
              <div className="flex shrink-0 items-center gap-3 self-start sm:self-center">
                <div className="relative h-20 w-20">
                  <svg
                    className="h-20 w-20 -rotate-90"
                    viewBox="0 0 80 80"
                    aria-hidden="true"
                  >
                    <circle
                      cx="40"
                      cy="40"
                      r={ringRadius}
                      fill="none"
                      strokeWidth="7"
                      className="stroke-zinc-200 dark:stroke-zinc-800"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r={ringRadius}
                      fill="none"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className={`transition-all duration-500 ${verdict.strokeClass}`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-lg font-bold text-zinc-900 dark:text-zinc-100">
                      {confidencePct}%
                    </span>
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Conf.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Itemized evidence checklist */}
            <div className="rounded-xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Evidence Checklist
              </h3>

              <div className="space-y-3">
                {/* itemMatched */}
                <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-100 bg-zinc-50/50 px-3 py-2 dark:border-zinc-800/80 dark:bg-zinc-900/30">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
                        result.evidence.itemMatched
                          ? "bg-emerald-600 text-white"
                          : "bg-rose-600 text-white"
                      }`}
                      aria-hidden="true"
                    >
                      {result.evidence.itemMatched ? "✓" : "✕"}
                    </span>
                    <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                      Claimed goods visible
                    </span>
                  </div>
                  <StatusBadge
                    tone={result.evidence.itemMatched ? "emerald" : "rose"}
                  >
                    {result.evidence.itemMatched ? "Matched" : "Missing"}
                  </StatusBadge>
                </div>

                {/* locationMatched */}
                <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-100 bg-zinc-50/50 px-3 py-2 dark:border-zinc-800/80 dark:bg-zinc-900/30">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
                        result.evidence.locationMatched
                          ? "bg-emerald-600 text-white"
                          : "bg-rose-600 text-white"
                      }`}
                      aria-hidden="true"
                    >
                      {result.evidence.locationMatched ? "✓" : "✕"}
                    </span>
                    <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                      Delivery location consistent
                    </span>
                  </div>
                  <StatusBadge
                    tone={result.evidence.locationMatched ? "emerald" : "rose"}
                  >
                    {result.evidence.locationMatched ? "Matched" : "Mismatch"}
                  </StatusBadge>
                </div>

                {/* quantityRatio progress bar */}
                <div className="space-y-2 rounded-lg border border-zinc-100 bg-zinc-50/50 px-3 py-2.5 dark:border-zinc-800/80 dark:bg-zinc-900/30">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                      Observed quantity ratio
                    </span>
                    <span className="font-mono text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      {Math.round(ratioClamped * 100)}% (min 80%)
                    </span>
                  </div>
                  <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        ratioClamped >= 0.8
                          ? "bg-emerald-500"
                          : ratioClamped >= 0.5
                            ? "bg-amber-500"
                            : "bg-rose-500"
                      }`}
                      style={{ width: `${ratioClamped * 100}%` }}
                    />
                    <div
                      className="absolute inset-y-0 w-0.5 bg-zinc-900/70 dark:bg-white/80"
                      style={{ left: "80%" }}
                      title="80% minimum threshold"
                    />
                  </div>
                </div>

                {/* Notes & reasons */}
                {result.evidence.notes ? (
                  <div className="rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-2 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      Note:{" "}
                    </span>
                    {result.evidence.notes}
                  </div>
                ) : null}

                {result.decision.reasons.length > 0 ? (
                  <div className="pt-1">
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Decision Reasons
                    </p>
                    <ul className="space-y-1">
                      {result.decision.reasons.map((reason, idx) => (
                        <li
                          key={`${reason}-${idx}`}
                          className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                        >
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400 dark:bg-zinc-500" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </div>

            <RawJsonToggle data={result} />
          </div>
        ) : null}

        {/* Assistive footer note */}
        <p className="rounded-lg border border-zinc-200/70 bg-zinc-50/70 px-3 py-2 text-[11px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400">
          Assistive only — low confidence routes to a human reviewer. Final
          delivery approval always remains under human oversight.
        </p>
      </div>
    </PanelCard>
  );
}
