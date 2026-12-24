/**
 * F1 — Voice-to-Need intake.
 *
 * POST /api/intake
 * Body: { text?: string, audioBase64?: string, audioMimeType?: string, branch?: string }
 *
 * Accepts a voice note (base64 audio) or typed text in Urdu / Roman Urdu /
 * English, extracts a structured need with Gemini (native audio understanding +
 * responseSchema), validates it with zod, stores it, and returns any suspected
 * duplicates from other branches so the intake screen can warn immediately.
 */

import { findDuplicates } from "@/lib/dedupe";
import { GeminiUnavailableError, geminiJson } from "@/lib/gemini";
import { offlineExtractNeed } from "@/lib/offline";
import { ExtractedNeedSchema, GEMINI_SCHEMA_NEED } from "@/lib/schemas";
import { addRequest, listRequests, newId } from "@/lib/store";
import type { NeedRequest } from "@/lib/types";

/** Instruction given to the model; keeps output aligned with the schema. */
const NEED_PROMPT = `You are the intake parser for a Karachi welfare coordination engine.
Read the beneficiary's message (Urdu, Roman Urdu or English) and extract the fields.
- needType: the single best category.
- locality: the Karachi neighbourhood or landmark mentioned.
- urgency: 1 (low) to 5 (life-threatening).
- household: how many people the request covers.
- lang: "ur" for Urdu script, "roman-ur" for Roman Urdu, "en" for English.
- contact: a phone number only if literally present.
Return only the JSON object.`;

/** GET returns the current request queue for the dashboard. */
export async function GET() {
  return Response.json({ requests: listRequests() });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    text?: string;
    audioBase64?: string;
    audioMimeType?: string;
    branch?: string;
  };

  if (!body.text && !body.audioBase64) {
    return Response.json(
      { error: "provide either `text` or `audioBase64`" },
      { status: 400 },
    );
  }

  // --- Extraction: Gemini first, offline stub as the no-key fallback. ---
  let raw: unknown;
  let source: "gemini" | "offline";
  try {
    raw = await geminiJson<unknown>({
      prompt: NEED_PROMPT,
      responseSchema: GEMINI_SCHEMA_NEED,
      audio: body.audioBase64
        ? { mimeType: body.audioMimeType ?? "audio/ogg", dataBase64: body.audioBase64 }
        : undefined,
    });
    source = "gemini";
  } catch (err) {
    if (!(err instanceof GeminiUnavailableError)) throw err;
    raw = offlineExtractNeed(body.text ?? "");
    source = "offline";
  }

  // --- Second gate: zod guarantees the shape before it reaches the core. ---
  const parsed = ExtractedNeedSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json(
      { error: "extraction failed schema validation", issues: parsed.error.issues },
      { status: 422 },
    );
  }

  const record: NeedRequest = {
    id: newId("req"),
    rawText: body.text ?? "[voice note]",
    ...parsed.data,
    branch: body.branch,
    createdAt: new Date().toISOString(),
  };
  addRequest(record);

  // Cross-branch duplicate warning (F2 logic), shown inline at intake time.
  const duplicates = findDuplicates(record, listRequests());

  return Response.json({ source, request: record, duplicates });
}
