"use client";

import React, { useState } from "react";
import { DedupePanel } from "@/components/DedupePanel";
import { DispatchPanel } from "@/components/DispatchPanel";
import { FairnessPanel } from "@/components/FairnessPanel";
import { IntakePanel } from "@/components/IntakePanel";
import { OverviewStrip } from "@/components/OverviewStrip";
import { RebalancePanel } from "@/components/RebalancePanel";
import { Shell, type TabId } from "@/components/Shell";
import { VerifyPanel } from "@/components/VerifyPanel";

const TAB_COPY: Record<TabId, { title: string; subtitle: string }> = {
  all: {
    title: "Relief coordination overview",
    subtitle:
      "Explore six prototype tools for intake, duplicate review, donor dispatch, stock planning, equity review, and delivery evidence.",
  },
  intake: {
    title: "Voice-to-Need Intake",
    subtitle:
      "Parse Urdu, Roman Urdu, and English requests with instant cross-branch duplicate screening.",
  },
  dedupe: {
    title: "Duplicate request review",
    subtitle:
      "Find requests with similar details across branches. Similarity is a review signal, not a fraud finding.",
  },
  dispatch: {
    title: "Expiry-Aware Donor Dispatch",
    subtitle:
      "Convert donor food surplus offers into temperature-adjusted safe pickup windows.",
  },
  rebalance: {
    title: "Inventory Rebalancer",
    subtitle:
      "Eliminate branch deficits by moving surplus stock where unmet demand is highest.",
  },
  fairness: {
    title: "Equity & Fairness Audit",
    subtitle:
      "Measure per-capita allocation parity and Gini concentration across neighborhoods.",
  },
  verify: {
    title: "Delivery Verification",
    subtitle:
      "Assistive claim verification via Gemini Vision or offline demo evidence presets.",
  },
};

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabId>("all");
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRequestAdded = () => {
    setRefreshKey((k) => k + 1);
  };

  const heading = TAB_COPY[activeTab];

  return (
    <Shell activeTab={activeTab} onTabChange={setActiveTab}>
      <div className="mb-5 flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {heading.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">{heading.subtitle}</p>
        </div>
        {activeTab !== "all" ? (
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-card-muted sm:self-auto"
          >
            <span aria-hidden="true">←</span>
            <span>All modules</span>
          </button>
        ) : null}
      </div>

      <OverviewStrip refreshKey={refreshKey} />

      {activeTab === "all" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {([
            ["intake", "Record a need", "Enter a request by text or voice, then review extracted details."],
            ["dedupe", "Review possible duplicates", "Compare similar requests and inspect the matching reasons."],
            ["dispatch", "Assess a donor offer", "Review item, quantity, readiness, and estimated safe window."],
            ["rebalance", "Plan stock transfers", "Compare branch stock with demand and inspect proposed moves."],
            ["fairness", "Review allocation equity", "Compare per-capita allocation across localities."],
            ["verify", "Review delivery evidence", "Inspect evidence signals and reasons for a delivery claim."],
          ] as const).map(([id, title, description]) => (
            <article key={id} className="flex flex-col rounded-2xl border border-border bg-card p-5">
              <h2 className="text-base font-semibold text-foreground">{title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{description}</p>
              <button
                type="button"
                onClick={() => setActiveTab(id)}
                className="mt-4 inline-flex min-h-11 items-center justify-center self-start rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                Open tool
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="mx-auto w-full max-w-4xl">
          {activeTab === "intake" ? (
            <IntakePanel onRequestAdded={handleRequestAdded} />
          ) : null}
          {activeTab === "dedupe" ? <DedupePanel /> : null}
          {activeTab === "dispatch" ? <DispatchPanel /> : null}
          {activeTab === "rebalance" ? <RebalancePanel /> : null}
          {activeTab === "fairness" ? <FairnessPanel /> : null}
          {activeTab === "verify" ? <VerifyPanel /> : null}
        </div>
      )}
    </Shell>
  );
}
