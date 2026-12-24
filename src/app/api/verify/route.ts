/**
 * F6 — AI-verified proof of delivery.
 *
 * POST /api/verify
 * Body: {
 *   claim: { item: string, quantity: number, locality: string },
 *   evidence?: VerificationEvidence,   // pre-extracted, for offline demos
 *   imageBase64?: string, imageMimeType?: string
 * }
 *
 * Gemini Vision turns a delivery photo into structured evidence; the
 * deterministic verifier then issues the accept/reject verdict with a
 * confidence score. Assistive only — low confidence routes to a human reviewer.
 */

import { GeminiUnavailableError, geminiJson } from "@/lib/gemini";
import { GEMINI_SCHEMA_VERIFY, VerificationEvidenceSchema } from "@/lib/schemas";
import { decideVerification } from "@/lib/verify";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    claim?: { item: string; quantity: number; locality: string };
    evidence?: unknown;
    imageBase64?: string;
    imageMimeType?: string;
  };

  if (!body.claim) {
    return Response.json({ error: "provide `claim`" }, { status: 400 });
  }

  // --- Evidence: explicit override > Gemini Vision > conservative stub. ---
  let raw: unknown;
  let source: "provided" | "gemini" | "offline";

  if (body.evidence) {
    raw = body.evidence;
    source = "provided";
  } else if (body.imageBase64) {
    try {
      raw = await geminiJson<unknown>({
        prompt:
          `You verify an aid delivery photo against a claim. ` +
          `Claim: ${JSON.stringify(body.claim)}. ` +
          `Set itemMatched (are the claimed goods visible?), quantityRatio ` +
          `(visible quantity divided by claimed quantity, 0..1+), and ` +
          `locationMatched (does the setting fit the claimed locality?).`,
        responseSchema: GEMINI_SCHEMA_VERIFY,
        image: {
          mimeType: body.imageMimeType ?? "image/jpeg",
          dataBase64: body.imageBase64,
        },
      });
      source = "gemini";
    } catch (err) {
      if (!(err instanceof GeminiUnavailableError)) throw err;
      raw = { itemMatched: false, quantityRatio: 0, locationMatched: false, notes: "no image analysis available offline" };
      source = "offline";
    }
  } else {
    raw = { itemMatched: false, quantityRatio: 0, locationMatched: false, notes: "no evidence supplied" };
    source = "offline";
  }

  const parsed = VerificationEvidenceSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json(
      { error: "evidence failed schema validation", issues: parsed.error.issues },
      { status: 422 },
    );
  }

  const decision = decideVerification(parsed.data);
  return Response.json({ source, claim: body.claim, evidence: parsed.data, decision });
}
