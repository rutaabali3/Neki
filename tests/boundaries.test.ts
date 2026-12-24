/**
 * Boundary tests — zod schemas and the offline stub extractor.
 * The schemas are the second gate that keeps malformed LLM output out of the
 * deterministic core; the offline stub keeps the app runnable with no key.
 */

import { describe, expect, it } from "vitest";
import {
  ExtractedDonorSchema,
  ExtractedNeedSchema,
  VerificationEvidenceSchema,
} from "@/lib/schemas";
import { detectLang, offlineExtractDonor, offlineExtractNeed } from "@/lib/offline";

describe("schemas / gates", () => {
  it("accepts a well-formed need", () => {
    const r = ExtractedNeedSchema.safeParse({
      needType: "ration",
      locality: "Orangi",
      urgency: 5,
      household: 6,
      lang: "roman-ur",
    });
    expect(r.success).toBe(true);
  });

  it("rejects an out-of-range urgency", () => {
    const r = ExtractedNeedSchema.safeParse({
      needType: "ration",
      locality: "Orangi",
      urgency: 9,
      household: 6,
      lang: "roman-ur",
    });
    expect(r.success).toBe(false);
  });

  it("rejects a need missing a locality", () => {
    const r = ExtractedNeedSchema.safeParse({
      needType: "water",
      urgency: 3,
      household: 2,
      lang: "en",
    });
    expect(r.success).toBe(false);
  });

  it("validates donor and evidence payloads", () => {
    expect(
      ExtractedDonorSchema.safeParse({
        item: "biryani",
        servings: 40,
        locality: "DHA",
        readyInHours: 2,
      }).success,
    ).toBe(true);
    expect(
      VerificationEvidenceSchema.safeParse({
        itemMatched: true,
        quantityRatio: 0.9,
        locationMatched: true,
      }).success,
    ).toBe(true);
  });
});

describe("offline stub extractor", () => {
  it("detects Urdu script", () => {
    expect(detectLang("مجھے راشن چاہیے")).toBe("ur");
  });

  it("detects Roman Urdu", () => {
    expect(detectLang("mujhe ration chahiye foran")).toBe("roman-ur");
  });

  it("extracts need type, locality and household", () => {
    const e = offlineExtractNeed("Orangi mein ration chahiye 6 logon ke liye foran");
    expect(e.needType).toBe("ration");
    expect(e.locality).toBe("Orangi");
    expect(e.household).toBe(6);
    expect(e.urgency).toBe(5);
  });

  it("extracts a donor offer", () => {
    const d = offlineExtractDonor("40 plate biryani DHA, 2 ghante mein ready");
    expect(d.servings).toBe(40);
    expect(d.locality).toBe("DHA");
    expect(d.readyInHours).toBe(2);
  });
});
