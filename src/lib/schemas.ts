/**
 * Zod schemas for every LLM boundary.
 *
 * Gemini is asked for structured JSON via a responseSchema; these zod schemas
 * are the *second* gate that guarantees nothing malformed ever reaches the
 * deterministic core. Both layers are intentional (belt and braces).
 */

import { z } from "zod";

export const LangSchema = z.enum(["ur", "roman-ur", "en"]);

export const NeedTypeSchema = z.enum([
  "food",
  "water",
  "shelter",
  "medicine",
  "ration",
  "other",
]);

/** F1: structured fields extracted from a voice note / text message. */
export const ExtractedNeedSchema = z.object({
  needType: NeedTypeSchema,
  locality: z.string().min(1),
  urgency: z.number().int().min(1).max(5),
  household: z.number().int().min(1).max(100),
  lang: LangSchema,
  contact: z.string().optional(),
});
export type ExtractedNeed = z.infer<typeof ExtractedNeedSchema>;

/** F3: structured fields extracted from a donor message. */
export const ExtractedDonorSchema = z.object({
  item: z.string().min(1),
  servings: z.number().int().min(1),
  locality: z.string().min(1),
  /** Hours from "now" until the food is ready (model-relative, resolved server-side). */
  readyInHours: z.number().min(0).max(72),
});
export type ExtractedDonor = z.infer<typeof ExtractedDonorSchema>;

/** F6: vision evidence for a delivery photo. */
export const VerificationEvidenceSchema = z.object({
  itemMatched: z.boolean(),
  quantityRatio: z.number().min(0).max(2),
  locationMatched: z.boolean(),
  notes: z.string().optional(),
});
export type VerificationEvidenceInput = z.infer<typeof VerificationEvidenceSchema>;

/**
 * JSON-Schema descriptors handed to Gemini's responseSchema parameter.
 * Kept hand-written (not derived) so the exact wire format is explicit and
 * reviewable by an FDE.
 */
export const GEMINI_SCHEMA_NEED = {
  type: "object",
  properties: {
    needType: {
      type: "string",
      enum: ["food", "water", "shelter", "medicine", "ration", "other"],
    },
    locality: { type: "string" },
    urgency: { type: "integer" },
    household: { type: "integer" },
    lang: { type: "string", enum: ["ur", "roman-ur", "en"] },
    contact: { type: "string" },
  },
  required: ["needType", "locality", "urgency", "household", "lang"],
  propertyOrdering: ["needType", "locality", "urgency", "household", "lang", "contact"],
} as const;

export const GEMINI_SCHEMA_DONOR = {
  type: "object",
  properties: {
    item: { type: "string" },
    servings: { type: "integer" },
    locality: { type: "string" },
    readyInHours: { type: "number" },
  },
  required: ["item", "servings", "locality", "readyInHours"],
  propertyOrdering: ["item", "servings", "locality", "readyInHours"],
} as const;

export const GEMINI_SCHEMA_VERIFY = {
  type: "object",
  properties: {
    itemMatched: { type: "boolean" },
    quantityRatio: { type: "number" },
    locationMatched: { type: "boolean" },
    notes: { type: "string" },
  },
  required: ["itemMatched", "quantityRatio", "locationMatched"],
  propertyOrdering: ["itemMatched", "quantityRatio", "locationMatched", "notes"],
} as const;
