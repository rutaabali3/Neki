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
    title: "Karachi Relief Command Center",
    subtitle:
      "Real-time voice intake, fraud sentinel, perishable dispatch, stock rebalancing, equity audits, and delivery verification.",
  },
  intake: {
    title: "Voice-to-Need Intake",
    subtitle:
      "Parse Urdu, Roman Urdu, and English requests with instant cross-branch duplicate screening.",
  },
  dedupe: {
    title: "Fraud & Duplicate Sentinel",
    subtitle:
      "Detect overlapping relief requests across Karachi branches using explainable similarity scoring.",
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
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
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
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
          <IntakePanel onRequestAdded={handleRequestAdded} />
          <DedupePanel />
          <DispatchPanel />
          <RebalancePanel />
          <FairnessPanel />
          <VerifyPanel />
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
