"use client";

import React, { useState } from "react";

export type StatusTone = "emerald" | "amber" | "rose" | "sky" | "zinc";

const TONE_CLASSES: Record<StatusTone, string> = {
  emerald:
    "bg-emerald-50 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-500/12 dark:text-emerald-300 dark:ring-emerald-400/25",
  amber:
    "bg-amber-50 text-amber-800 ring-amber-600/25 dark:bg-amber-500/12 dark:text-amber-300 dark:ring-amber-400/25",
  rose:
    "bg-rose-50 text-rose-800 ring-rose-600/20 dark:bg-rose-500/12 dark:text-rose-300 dark:ring-rose-400/25",
  sky:
    "bg-sky-50 text-sky-800 ring-sky-600/20 dark:bg-sky-500/12 dark:text-sky-300 dark:ring-sky-400/25",
  zinc:
    "bg-zinc-100 text-zinc-700 ring-zinc-500/20 dark:bg-zinc-500/15 dark:text-zinc-300 dark:ring-zinc-400/25",
};

const TONE_DOT_CLASSES: Record<StatusTone, string> = {
  emerald: "bg-emerald-500 dark:bg-emerald-400",
  amber: "bg-amber-500 dark:bg-amber-400",
  rose: "bg-rose-500 dark:bg-rose-400",
  sky: "bg-sky-500 dark:bg-sky-400",
  zinc: "bg-zinc-400 dark:bg-zinc-400",
};

export function PanelCard({
  id,
  title,
  subtitle,
  badge,
  children,
}: {
  id: string;
  title: string;
  subtitle: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="animate-panel-enter scroll-mt-28 lg:scroll-mt-8 rounded-2xl border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgba(15,27,22,0.04)] transition-colors duration-200 hover:border-border-strong dark:shadow-[0_1px_3px_rgba(0,0,0,0.35)]"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/80 px-5 py-4 sm:px-6">
        <div className="min-w-0 flex-1 space-y-0.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          <p className="text-xs leading-relaxed text-muted sm:text-[13px]">
            {subtitle}
          </p>
        </div>
        {badge ? (
          <div className="flex shrink-0 items-center gap-2 pt-0.5">{badge}</div>
        ) : null}
      </header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

export function StatusBadge({
  tone,
  children,
}: {
  tone: StatusTone;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide ring-1 ring-inset ${TONE_CLASSES[tone]}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${TONE_DOT_CLASSES[tone]}`}
        aria-hidden="true"
      />
      {children}
    </span>
  );
}

export function SourceBadge({
  source,
}: {
  source: "gemini" | "offline" | "provided";
}) {
  if (source === "gemini") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/12 dark:text-emerald-300 dark:ring-emerald-400/25">
        <svg
          className="h-3 w-3 shrink-0"
          viewBox="0 0 16 16"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M8 1.25c.28 3.2 3.55 6.47 6.75 6.75-3.2.28-6.47 3.55-6.75 6.75-.28-3.2-3.55-6.47-6.75-6.75C4.45 7.72 7.72 4.45 8 1.25Z" />
        </svg>
        AI assisted · Gemini
      </span>
    );
  }

  if (source === "offline") {
    return (
      <StatusBadge tone="amber">Offline Fallback</StatusBadge>
    );
  }

  return (
    <StatusBadge tone="sky">Provided Data</StatusBadge>
  );
}

export function RawJsonToggle({ data }: { data: unknown }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const formatted = React.useMemo(() => {
    try {
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  }, [data]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  }

  return (
    <div className="mt-4 border-t border-border/70 pt-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-muted transition-colors hover:bg-card-muted hover:text-foreground"
        >
          <svg
            className={`h-3.5 w-3.5 transition-transform duration-200 ${
              open ? "rotate-90" : ""
            }`}
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
              clipRule="evenodd"
            />
          </svg>
          {open ? "Hide Raw JSON" : "Inspect Raw JSON"}
        </button>

        {open ? (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card-muted px-2.5 py-1 text-[11px] font-medium text-muted transition-colors hover:border-border-strong hover:text-foreground"
          >
            {copied ? "Copied" : "Copy JSON"}
          </button>
        ) : null}
      </div>

      {open ? (
        <pre className="mt-2.5 max-h-80 overflow-auto rounded-xl border border-emerald-950/20 bg-[#0b1310] p-4 font-mono text-[11px] leading-relaxed text-emerald-100/90 shadow-inner dark:border-border">
          <code>{formatted}</code>
        </pre>
      ) : null}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs leading-relaxed text-rose-800 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-200"
    >
      <svg
        className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 8a1 1 0 100-2 1 1 0 000 2z"
          clipRule="evenodd"
        />
      </svg>
      <span className="font-medium">{message}</span>
    </div>
  );
}
