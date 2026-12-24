/**
 * F3 — Expiry-aware donor dispatch.
 *
 * The LLM extracts the offer; this module owns the *safety constraint* so it is
 * deterministic and testable. Ambient temperature shortens the safe window
 * (Karachi heat is the real risk for cooked food), and an offer is never
 * dispatchable once the window has passed.
 */

/** Baseline safe window (hours from ready time) per item class at ~25C. */
const BASE_SAFE_HOURS: Array<{ match: RegExp; hours: number }> = [
  { match: /biryani|pulao|curry|cooked|meal|hot|plate|karahi|nihari/i, hours: 4 },
  { match: /bread|roti|naan|bakery/i, hours: 12 },
  { match: /milk|dairy|yogurt|dahi/i, hours: 6 },
  { match: /fruit|vegetable|sabzi|salad/i, hours: 24 },
  { match: /dry|ration|rice|flour|atta|daal|lentil|canned|packet/i, hours: 720 },
  { match: /water|bottle/i, hours: 168 },
];

/** Default when nothing matches: treat as perishable cooked food. */
const DEFAULT_SAFE_HOURS = 4;

/**
 * Temperature multiplier applied to the baseline window.
 * Hotter air => shorter safe time; a cool chain extends it slightly.
 */
export function temperatureFactor(ambientTempC: number): number {
  if (ambientTempC >= 40) return 0.3;
  if (ambientTempC >= 35) return 0.4;
  if (ambientTempC >= 30) return 0.6;
  if (ambientTempC >= 25) return 1.0;
  if (ambientTempC >= 20) return 1.1;
  return 1.25;
}

/** Resolve the item-class baseline safe window in hours. */
export function baseSafeHours(item: string): number {
  for (const rule of BASE_SAFE_HOURS) {
    if (rule.match.test(item)) return rule.hours;
  }
  return DEFAULT_SAFE_HOURS;
}

/** Effective safe window after applying the temperature factor. */
export function effectiveSafeHours(item: string, ambientTempC: number): number {
  return baseSafeHours(item) * temperatureFactor(ambientTempC);
}

/** Absolute expiry instant for an offer. */
export function computeSafeUntil(
  readyAt: Date,
  item: string,
  ambientTempC: number,
): Date {
  const ms = effectiveSafeHours(item, ambientTempC) * 3600 * 1000;
  return new Date(readyAt.getTime() + ms);
}

/** Verdict for a single offer evaluated at a specific instant. */
export interface OfferAssessment {
  dispatchable: boolean;
  minutesLeft: number;
  safeUntil: string;
  reason: string;
}

/**
 * Decide if an offer may be dispatched at `now`.
 * Strictly: exactly-at-expiry counts as NOT dispatchable (fail safe).
 */
export function assessOffer(
  readyAt: Date,
  item: string,
  ambientTempC: number,
  now: Date,
): OfferAssessment {
  const safeUntil = computeSafeUntil(readyAt, item, ambientTempC);
  const minutesLeft = Math.round((safeUntil.getTime() - now.getTime()) / 60000);

  if (minutesLeft <= 0) {
    return {
      dispatchable: false,
      minutesLeft,
      safeUntil: safeUntil.toISOString(),
      reason:
        `expired: safe window was ${effectiveSafeHours(item, ambientTempC).toFixed(1)}h ` +
        `at ${ambientTempC}C and has elapsed`,
    };
  }

  const tight = minutesLeft <= 30;
  return {
    dispatchable: true,
    minutesLeft,
    safeUntil: safeUntil.toISOString(),
    reason: tight
      ? `dispatch immediately: only ${minutesLeft} min of safe window left`
      : `safe for another ${minutesLeft} min`,
  };
}
