/**
 * F5 — Fairness engine.
 *
 * POST /api/fairness
 * Body: { allocations?: Allocation[], toleranceRatio?: number }
 *
 * Computes the equity metrics in code (Gini, per-capita gap, underserved list)
 * and, when Gemini is configured, adds a plain-language explanation of *why*
 * the distribution is or is not fair. The metric is never delegated to the LLM.
 */

import { auditFairness } from "@/lib/fairness";
import { GeminiUnavailableError, geminiJson } from "@/lib/gemini";
import { listAllocations } from "@/lib/store";
import type { Allocation } from "@/lib/types";

export async function GET() {
  const allocations = listAllocations();
  const report = auditFairness(allocations);
  return Response.json({ allocations, report });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    allocations?: Allocation[];
    toleranceRatio?: number;
  };

  const allocations = body.allocations ?? listAllocations();
  const report = auditFairness(allocations, body.toleranceRatio ?? 0.25);

  // Deterministic fallback narration keeps the response useful with no key.
  let narrative = report.fair
    ? `Distribution is within tolerance; Gini ${report.gini.toFixed(3)}.`
    : `Unfair: ${report.underserved.join(", ")} fall below the tolerance band ` +
      `(Gini ${report.gini.toFixed(3)}, max gap ${report.maxGap.toFixed(4)} per person).`;

  if (process.env.GEMINI_API_KEY && process.env.GEMINI_OFFLINE !== "1") {
    try {
      const out = await geminiJson<{ narrative: string }>({
        prompt:
          `Explain this aid allocation audit to a welfare manager in two short ` +
          `sentences. Be concrete about who is underserved. Report only:\n` +
          JSON.stringify(report),
        responseSchema: {
          type: "object",
          properties: { narrative: { type: "string" } },
          required: ["narrative"],
        },
      });
      narrative = out.narrative;
    } catch (err) {
      if (!(err instanceof GeminiUnavailableError)) throw err;
    }
  }

  return Response.json({ allocations, report, narrative });
}
