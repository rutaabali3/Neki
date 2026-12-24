/**
 * F6 — AI-verified proof: the deterministic decision layer.
 *
 * Gemini Vision produces structured evidence (did the goods match the claim,
 * roughly how much, was it the right place). This module turns that evidence
 * into a verdict so the accept/reject rule is testable and never a black box.
 * It is assistive only: anything below the confidence floor routes to a human.
 */

/** Structured evidence extracted by the vision model. */
export interface VerificationEvidence {
  /** Claimed goods are visible in the photo. */
  itemMatched: boolean;
  /** Observed quantity / claimed quantity, clamped 0..1+. */
  quantityRatio: number;
  /** Photo is consistent with the claimed delivery location. */
  locationMatched: boolean;
  /** Optional short model note, surfaced verbatim to the reviewer. */
  notes?: string;
}

/** Verdict plus the confidence and the reasons behind it. */
export interface VerificationDecision {
  verified: boolean;
  confidence: number;
  reasons: string[];
}

/**
 * Decide whether a delivery photo supports a "delivered" claim.
 *
 * @param evidence  model-extracted fields
 * @param minQuantityRatio  minimum acceptable fulfilled quantity (default 0.8)
 * @param confidenceFloor   below this, flag for human review (default 0.7)
 */
export function decideVerification(
  evidence: VerificationEvidence,
  minQuantityRatio = 0.8,
  confidenceFloor = 0.7,
): VerificationDecision {
  const ratio = Math.max(0, Math.min(1, evidence.quantityRatio));
  // Weighted confidence: goods and place are hard signals, quantity soft.
  const confidence =
    0.4 * (evidence.itemMatched ? 1 : 0) +
    0.3 * (evidence.locationMatched ? 1 : 0) +
    0.3 * ratio;

  const reasons: string[] = [];
  if (!evidence.itemMatched) reasons.push("claimed goods not visible in the photo");
  if (!evidence.locationMatched) reasons.push("photo does not match the delivery location");
  if (ratio < minQuantityRatio) {
    reasons.push(
      `only ${(ratio * 100).toFixed(0)}% of claimed quantity visible ` +
        `(needs ${(minQuantityRatio * 100).toFixed(0)}%)`,
    );
  }
  if (evidence.notes) reasons.push(evidence.notes);

  const verified =
    evidence.itemMatched &&
    evidence.locationMatched &&
    ratio >= minQuantityRatio &&
    confidence >= confidenceFloor;

  if (verified && reasons.length === 0) reasons.push("goods, quantity and place all confirmed");

  return { verified, confidence, reasons };
}
