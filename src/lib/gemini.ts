/**
 * Gemini API client — thin REST wrapper.
 *
 * We call the REST endpoint directly instead of pulling an SDK so there is no
 * version surface to drift on stage. Everything the six features need is here:
 * structured output (responseSchema), inline audio and inline image input, and
 * a single choke point for model selection.
 *
 * When no key is configured (or GEMINI_OFFLINE=1) `geminiJson` throws a tagged
 * error so callers can fall back to the offline stub extractor.
 */

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

/** Error thrown when Gemini is unavailable so callers can fall back cleanly. */
export class GeminiUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiUnavailableError";
  }
}

/** True when a key is present and the offline flag is not set. */
export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY) && process.env.GEMINI_OFFLINE !== "1";
}

/** Inline media payload for multimodal calls. */
export interface InlineMedia {
  mimeType: string;
  dataBase64: string;
}

/** Arguments for a single JSON-producing generation. */
export interface GeminiJsonArgs {
  /** Override the default model (e.g. use the pro model for fairness). */
  model?: string;
  prompt: string;
  /** JSON-Schema for responseSchema; forces valid, parseable output. */
  responseSchema?: object;
  audio?: InlineMedia;
  image?: InlineMedia;
}

/**
 * Run a generation and return parsed JSON.
 * @throws GeminiUnavailableError when the key/flag says Gemini is off.
 */
export async function geminiJson<T>(args: GeminiJsonArgs): Promise<T> {
  if (!isGeminiConfigured()) {
    throw new GeminiUnavailableError("Gemini is not configured");
  }

  const model = args.model ?? process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
  const key = process.env.GEMINI_API_KEY;

  // Build the multimodal parts: text first, then any inline media.
  const parts: Array<Record<string, unknown>> = [{ text: args.prompt }];
  if (args.audio) {
    parts.push({ inlineData: { mimeType: args.audio.mimeType, data: args.audio.dataBase64 } });
  }
  if (args.image) {
    parts.push({ inlineData: { mimeType: args.image.mimeType, data: args.image.dataBase64 } });
  }

  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts }],
  };
  if (args.responseSchema) {
    body.generationConfig = {
      responseMimeType: "application/json",
      responseSchema: args.responseSchema,
      temperature: 0.2,
    };
  }

  const res = await fetch(`${API_BASE}/${model}:generateContent?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Gemini ${res.status}: ${detail.slice(0, 300)}`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error("Gemini returned an empty candidate");

  return JSON.parse(text) as T;
}
