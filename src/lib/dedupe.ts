/**
 * F2 — Duplicate & Fraud Sentinel (recall stage).
 *
 * In production the recall stage is a vector search (text-embedding-001 +
 * pgvector cosine), and Gemini confirms the shortlist. Here we ship the same
 * two-stage shape with a deterministic, testable string similarity so the
 * pipeline runs with no API key and every threshold is unit-testable.
 *
 * Design: contact + locality + needType + free text are scored separately and
 * blended by weight. Missing contact is not treated as "different"; its weight
 * is redistributed so phone-less requests can still match on locality + text.
 */

import type { NeedRequest } from "./types";

/** Lowercase, drop punctuation, collapse whitespace for stable comparison. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Classic Levenshtein edit distance (iterative, O(n*m) memory-light rows). */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = new Array<number>(b.length + 1);
  let curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[b.length];
}

/** 1 = identical strings, 0 = nothing in common. */
export function levenshteinRatio(a: string, b: string): number {
  const max = Math.max(a.length, b.length);
  if (max === 0) return 1;
  return 1 - levenshtein(a, b) / max;
}

/** Jaccard overlap of token sets, tolerant to word order changes. */
export function tokenJaccard(a: string, b: string): number {
  const sa = new Set(normalize(a).split(" ").filter(Boolean));
  const sb = new Set(normalize(b).split(" ").filter(Boolean));
  if (!sa.size && !sb.size) return 1;
  let inter = 0;
  for (const t of sa) if (sb.has(t)) inter++;
  const union = new Set([...sa, ...sb]).size;
  return union === 0 ? 0 : inter / union;
}

/** Result of comparing two requests: blended score plus human-readable why. */
export interface PairScore {
  score: number;
  reasons: string[];
}

/**
 * Blend per-field similarity into a single 0..1 score.
 * Weighted so a contact match dominates, but locality + text still decide when
 * contact is absent.
 */
export function pairScore(a: NeedRequest, b: NeedRequest): PairScore {
  const reasons: string[] = [];

  const contactA = normalize(a.contact ?? "");
  const contactB = normalize(b.contact ?? "");
  const hasContact = contactA.length > 0 && contactB.length > 0;

  const localitySim = Math.max(
    levenshteinRatio(normalize(a.locality), normalize(b.locality)),
    tokenJaccard(a.locality, b.locality),
  );
  const needSim = a.needType === b.needType ? 1 : 0;
  const textSim = Math.max(
    levenshteinRatio(normalize(a.rawText), normalize(b.rawText)),
    tokenJaccard(a.rawText, b.rawText),
  );

  // Field weights; contact is omitted entirely when either side lacks it.
  const parts: Array<{ w: number; v: number; label: string }> = [];
  if (hasContact) {
    const contactSim = contactA === contactB ? 1 : 0;
    parts.push({ w: 0.45, v: contactSim, label: "contact" });
    if (contactSim === 1) reasons.push("same contact number");
  }
  parts.push({ w: 0.25, v: localitySim, label: "locality" });
  parts.push({ w: 0.15, v: needSim, label: "need type" });
  parts.push({ w: 0.15, v: textSim, label: "description" });

  const totalW = parts.reduce((s, p) => s + p.w, 0);
  const score = parts.reduce((s, p) => s + p.w * p.v, 0) / totalW;

  for (const p of parts) {
    if (p.label !== "contact" && p.v >= 0.7) reasons.push(`similar ${p.label}`);
  }

  return { score, reasons };
}

/** A duplicate hit: the matched request plus the score that produced it. */
export interface DuplicateHit {
  request: NeedRequest;
  score: number;
  reasons: string[];
}

/**
 * Return every existing request whose blended score meets `threshold`.
 * Sorted strongest-first. A caller decides the action (flag / merge / review);
 * this layer never auto-rejects on its own.
 */
export function findDuplicates(
  target: NeedRequest,
  existing: NeedRequest[],
  threshold = 0.62,
): DuplicateHit[] {
  const hits: DuplicateHit[] = [];
  for (const r of existing) {
    if (r.id === target.id) continue;
    const { score, reasons } = pairScore(target, r);
    if (score >= threshold) hits.push({ request: r, score, reasons });
  }
  return hits.sort((a, b) => b.score - a.score);
}
