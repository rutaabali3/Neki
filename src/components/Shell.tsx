"use client";

import React from "react";

export type TabId =
  | "all"
  | "intake"
  | "dedupe"
  | "dispatch"
  | "rebalance"
  | "fairness"
  | "verify";

interface NavItem {
  id: TabId;
  code?: string;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "all",
    label: "Command Center",
    shortLabel: "Overview",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    id: "intake",
    code: "F1",
    label: "Voice Intake",
    shortLabel: "F1 Intake",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" x2="12" y1="19" y2="22" />
      </svg>
    ),
  },
  {
    id: "dedupe",
    code: "F2",
    label: "Fraud Sentinel",
    shortLabel: "F2 Sentinel",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    id: "dispatch",
    code: "F3",
    label: "Donor Dispatch",
    shortLabel: "F3 Dispatch",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
        <path d="M15 18H9" />
        <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
        <circle cx="17" cy="18" r="2" />
        <circle cx="7" cy="18" r="2" />
      </svg>
    ),
  },
  {
    id: "rebalance",
    code: "F4",
    label: "Rebalance",
    shortLabel: "F4 Rebalance",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m16 3 4 4-4 4" />
        <path d="M20 7H4" />
        <path d="m8 21-4-4 4-4" />
        <path d="M4 17h16" />
      </svg>
    ),
  },
  {
    id: "fairness",
    code: "F5",
    label: "Fairness Audit",
    shortLabel: "F5 Fairness",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="12" x2="12" y1="3" y2="21" />
        <path d="m5 8 7-2 7 2" />
        <path d="m3 14 2-6 2 6a2.5 2.5 0 0 1-4 0Z" />
        <path d="m17 14 2-6 2 6a2.5 2.5 0 0 1-4 0Z" />
        <line x1="8" x2="16" y1="21" y2="21" />
      </svg>
    ),
  },
  {
    id: "verify",
    code: "F6",
    label: "Verify Delivery",
    shortLabel: "F6 Verify",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
        <circle cx="12" cy="13" r="4" />
      </svg>
    ),
  },
];

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm ring-1 ring-emerald-400/30">
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 3.5c-2.2 2.4-6.5 4.1-6.5 9.2a6.5 6.5 0 0 0 13 0c0-5.1-4.3-6.8-6.5-9.2Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 13.5h2l1.2-2.6 1.6 4.2 1.1-1.6h1.1"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="min-w-0 leading-tight">
        <div className="text-[15px] font-semibold tracking-tight text-foreground">
          Neki
        </div>
        <div className="text-[11px] font-medium text-muted">
          Civic Welfare Intel
        </div>
      </div>
    </div>
  );
}

function LiveBadge() {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-emerald-600/20 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-500/12 dark:text-emerald-300">
      <span
        className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse-live dark:bg-emerald-400"
        aria-hidden="true"
      />
      <span>Karachi Ops · Live</span>
    </div>
  );
}

export function Shell({
  activeTab,
  onTabChange,
  children,
}: {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-1 flex-col bg-background text-foreground lg:flex-row">
      {/* Subtle atmospheric emerald wash */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-64 bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(5,150,105,0.09),transparent)] dark:bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(16,185,129,0.12),transparent)]"
        aria-hidden="true"
      />

      {/* Mobile / Tablet sticky header + horizontal pill bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <BrandMark />
          <LiveBadge />
        </div>
        <nav
          aria-label="Primary modules"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-4 pb-3"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? "bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-[#07150f]"
                    : "border border-border bg-card-muted text-muted hover:border-border-strong hover:text-foreground"
                }`}
              >
                <span className="opacity-90">{item.icon}</span>
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Desktop persistent left sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[264px] lg:shrink-0 lg:flex-col lg:border-r lg:border-border lg:bg-card/85 lg:backdrop-blur-md">
        <div className="flex flex-col gap-3.5 border-b border-border/80 px-5 py-5">
          <BrandMark />
          <div>
            <LiveBadge />
          </div>
        </div>

        <nav
          aria-label="Primary modules"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
        >
          <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            Coordination Modules
          </div>
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? "page" : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-all duration-150 ${
                  active
                    ? "bg-accent-soft text-emerald-900 ring-1 ring-inset ring-emerald-600/20 dark:text-emerald-200 dark:ring-emerald-400/25"
                    : "text-muted hover:bg-card-muted hover:text-foreground"
                }`}
              >
                {active ? (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r-full bg-emerald-600 dark:bg-emerald-400"
                    aria-hidden="true"
                  />
                ) : null}
                <span
                  className={`shrink-0 transition-colors ${
                    active
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-muted group-hover:text-foreground"
                  }`}
                >
                  {item.icon}
                </span>
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.code ? (
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                      active
                        ? "bg-emerald-600/12 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300"
                        : "bg-card-muted text-muted group-hover:text-foreground"
                    }`}
                  >
                    {item.code}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-border/80 p-4">
          <div className="rounded-xl border border-border bg-card-muted/70 p-3 text-xs">
            <div className="flex items-center justify-between gap-2 font-medium text-foreground">
              <span>Network Status</span>
              <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                6/6 ON
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Gemini intelligence with deterministic offline fallbacks across
              Karachi relief zones.
            </p>
          </div>
        </div>
      </aside>

      {/* Main workspace content */}
      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
