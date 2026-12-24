/**
 * F2 — Duplicate & Fraud Sentinel.
 *
 * POST /api/dedupe
 * Body: { id: string }  (an existing request)  OR  { request: NeedRequest }
 *
 * Runs the recall stage (deterministic similarity, or embeddings in prod)
 * against the whole store and returns ranked duplicate candidates with the
 * reasons behind each score. Nothing is auto-rejected — the caller decides.
 */

import { findDuplicates } from "@/lib/dedupe";
import { listRequests } from "@/lib/store";
import type { NeedRequest } from "@/lib/types";

export async function GET() {
  return Response.json({ requests: listRequests() });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    request?: NeedRequest;
    threshold?: number;
  };

  const all = listRequests();
  const target =
    body.request ?? all.find((r) => r.id === body.id);

  if (!target) {
    return Response.json(
      { error: "no request found for the given `id` or `request`" },
      { status: 404 },
    );
  }

  const hits = findDuplicates(target, all, body.threshold ?? 0.62);

  return Response.json({
    target,
    duplicates: hits.map((h) => ({
      id: h.request.id,
      locality: h.request.locality,
      branch: h.request.branch,
      score: Number(h.score.toFixed(3)),
      reasons: h.reasons,
      request: h.request,
    })),
  });
}
