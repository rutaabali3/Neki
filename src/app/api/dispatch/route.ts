/**
 * F3 — Expiry-aware donor dispatch.
 *
 * POST /api/dispatch
 * Body: { text: string, ambientTempC?: number }
 *
 * Gemini (or the offline stub) extracts the donor offer, then the deterministic
 * dispatch core converts it into a safe-until timestamp and an instant verdict.
 * The countdown is the product: an offer is never marked dispatchable after its
 * temperature-adjusted safe window.
 */

import { assessOffer, effectiveSafeHours } from "@/lib/dispatch";
import { GeminiUnavailableError, geminiJson } from "@/lib/gemini";
import { offlineExtractDonor } from "@/lib/offline";
import { ExtractedDonorSchema, GEMINI_SCHEMA_DONOR } from "@/lib/schemas";
import { addOffer, listOffers, newId } from "@/lib/store";
import type { DonorOffer } from "@/lib/types";

const DONOR_PROMPT = `You parse donor surplus offers for a Karachi food rescue engine.
Extract:
- item: short name of the food (e.g. "biryani", "ration bags", "milk").
- servings: integer number of portions/plates/units available.
- locality: where the donor is.
- readyInHours: hours from now until it is ready for pickup (0 if already ready).
Return only the JSON object.`;

/** GET returns stored offers with a live assessment at the default ambient temp. */
export async function GET() {
  const now = new Date();
  const temp = 32;
  const offers = listOffers().map((o) => ({
    ...o,
    assessment: assessOffer(new Date(o.readyAt), o.item, temp, now),
  }));
  return Response.json({ ambientTempC: temp, offers });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    text?: string;
    ambientTempC?: number;
  };

  if (!body.text) {
    return Response.json({ error: "provide `text`" }, { status: 400 });
  }

  const ambientTempC = body.ambientTempC ?? 32;

  // --- Extraction. ---
  let raw: unknown;
  let source: "gemini" | "offline";
  try {
    raw = await geminiJson<unknown>({
      prompt: DONOR_PROMPT,
      responseSchema: GEMINI_SCHEMA_DONOR,
    });
    source = "gemini";
  } catch (err) {
    if (!(err instanceof GeminiUnavailableError)) throw err;
    raw = offlineExtractDonor(body.text);
    source = "offline";
  }

  const parsed = ExtractedDonorSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json(
      { error: "donor extraction failed schema validation", issues: parsed.error.issues },
      { status: 422 },
    );
  }

  // --- Deterministic safety constraint. ---
  const now = new Date();
  const readyAt = new Date(now.getTime() + parsed.data.readyInHours * 3600_000);
  const offer: DonorOffer = {
    id: newId("off"),
    item: parsed.data.item,
    servings: parsed.data.servings,
    locality: parsed.data.locality,
    readyAt: readyAt.toISOString(),
    donor: "runner",
  };
  addOffer(offer);

  return Response.json({
    source,
    ambientTempC,
    offer,
    effectiveSafeHours: Number(effectiveSafeHours(offer.item, ambientTempC).toFixed(2)),
    assessment: assessOffer(readyAt, offer.item, ambientTempC, now),
  });
}
