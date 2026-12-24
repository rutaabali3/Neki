/**
 * Shared domain types for the Neki coordination engine.
 *
 * Everything the six features exchange flows through these types so the
 * deterministic cores (optimizer, fairness, dedupe, dispatch) stay independent
 * of any transport, storage or LLM concern.
 */

/** Recognised input languages for intake. */
export type Lang = "ur" | "roman-ur" | "en";

/** Categories a beneficiary request can resolve to. */
export type NeedType =
  | "food"
  | "water"
  | "shelter"
  | "medicine"
  | "ration"
  | "other";

/** A single structured aid request (F1 output, consumed by F2/F4/F5). */
export interface NeedRequest {
  id: string;
  /** Original voice transcript / typed text, kept for audit. */
  rawText: string;
  needType: NeedType;
  locality: string;
  /** 1 = low, 5 = life-threatening. */
  urgency: number;
  /** Number of people depending on this request. */
  household: number;
  /** Optional phone number; hashed before persistence in production. */
  contact?: string;
  lang: Lang;
  /** Branch the request was filed at (used by cross-branch dedupe). */
  branch?: string;
  /** ISO timestamp. */
  createdAt: string;
}

/** A donor surplus offer (F3 input). */
export interface DonorOffer {
  id: string;
  item: string;
  servings: number;
  locality: string;
  /** ISO timestamp the food becomes available. */
  readyAt: string;
  donor: string;
}

/** Inventory row per branch per item (F4 input). */
export interface StockRow {
  branch: string;
  item: string;
  qty: number;
}

/** Demand row per branch per item (F4 input). */
export interface DemandRow {
  branch: string;
  item: string;
  need: number;
}

/** An allocation line for the fairness audit (F5 input). */
export interface Allocation {
  locality: string;
  population: number;
  allocated: number;
}
