/**
 * F4 — Demand forecast + inventory rebalance.
 *
 * POST /api/rebalance
 * Body: { stock?: StockRow[], demand?: DemandRow[], unitCost?: number }
 *
 * Runs the deterministic optimizer against the in-memory store (or supplied
 * rows) and compares it with the do-nothing baseline so the improvement is a
 * number, not a claim. Gemini, when configured, narrates the returned moves.
 */

import { GeminiUnavailableError, geminiJson } from "@/lib/gemini";
import { baselineShortfall, rebalance } from "@/lib/optimizer";
import { listDemand, listStock } from "@/lib/store";
import type { DemandRow, StockRow } from "@/lib/types";

/** Compute the optimizer result + baseline for a set of rows. */
function compute(stock: StockRow[], demand: DemandRow[], unitCost: number) {
  const result = rebalance(stock, demand, unitCost);
  return {
    result,
    baselineShortfall: baselineShortfall(stock, demand),
  };
}

export async function GET() {
  const stock = listStock();
  const demand = listDemand();
  return Response.json({ stock, demand, ...compute(stock, demand, 1) });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    stock?: StockRow[];
    demand?: DemandRow[];
    unitCost?: number;
  };

  const stock = body.stock ?? listStock();
  const demand = body.demand ?? listDemand();
  const unitCost = body.unitCost ?? 1;

  const { result, baselineShortfall: base } = compute(stock, demand, unitCost);

  // Optional plain-language narration of the moves (Gemini only).
  let narrative = `${result.moves.length} transfers reduce unmet demand from ${result.shortfallBefore} to ${result.shortfallAfter}.`;
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_OFFLINE !== "1" && result.moves.length) {
    try {
      const out = await geminiJson<{ narrative: string }>({
        prompt:
          `In two sentences of plain Urdu-informed English, explain these aid stock ` +
          `transfers to a charity coordinator and why they help:\n` +
          JSON.stringify(result.moves),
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

  return Response.json({ result, baselineShortfall: base, narrative });
}
