"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ErrorBanner,
  PanelCard,
  RawJsonToggle,
  SourceBadge,
  StatusBadge,
} from "@/components/ui";
import type { Lang, NeedRequest, NeedType } from "@/lib/types";

interface IntakeDuplicateHit {
  request: NeedRequest;
  score: number;
  reasons: string[];
}

interface IntakeResponse {
  source: "gemini" | "offline";
  request: NeedRequest;
  duplicates: IntakeDuplicateHit[];
}

interface IntakePanelProps {
  onRequestAdded?: () => void;
}

const BRANCHES = ["Orangi", "Gulshan", "North Nazimabad", "DHA"] as const;

const SAMPLES: ReadonlyArray<{
  label: string;
  lang: Lang;
  branch: (typeof BRANCHES)[number];
  text: string;
}> = [
  {
    label: "Roman Urdu · Ration",
    lang: "roman-ur",
    branch: "Orangi",
    text: "Assalam o alaikum, Orangi Town Sector 11-1/2 se bol raha hoon. Ghar mein 6 log hain, ration bilkul khatam ho gaya hai. Urgent help chahiye, 0300-2345678.",
  },
  {
    label: "English · Medicine",
    lang: "en",
    branch: "Gulshan",
    text: "Urgent insulin and fever medicine needed for 2 elderly patients near Gulshan-e-Iqbal Block 7. Household of 5. Call 0321-9876543.",
  },
  {
    label: "Urdu · Food",
    lang: "ur",
    branch: "North Nazimabad",
    text: "نارتھ ناظم آباد بلاک ایچ میں چار افراد کے لیے فوری کھانا اور پینے کا پانی درکار ہے",
  },
];

const LANG_LABEL: Record<Lang, string> = {
  ur: "اردو · Urdu",
  "roman-ur": "Roman Urdu",
  en: "English",
};

const NEED_TONE: Record<NeedType, "emerald" | "amber" | "rose" | "sky" | "zinc"> = {
  food: "emerald",
  water: "sky",
  shelter: "zinc",
  medicine: "rose",
  ration: "amber",
  other: "zinc",
};

function urgencyTone(urgency: number): "emerald" | "amber" | "rose" {
  if (urgency >= 4) return "rose";
  if (urgency === 3) return "amber";
  return "emerald";
}

function urgencyBarColor(bar: number, urgency: number): string {
  if (bar > urgency) {
    return "bg-zinc-200 dark:bg-zinc-800";
  }
  if (urgency >= 4) return "bg-rose-500";
  if (urgency === 3) return "bg-amber-500";
  return "bg-emerald-500";
}

function UrgencyMeter({ urgency, compact = false }: { urgency: number; compact?: boolean }) {
  const clamped = Math.max(1, Math.min(5, Math.round(urgency)));
  return (
    <div
      className="flex items-center gap-1"
      role="img"
      aria-label={`Urgency ${clamped} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((bar) => (
        <span
          key={bar}
          className={`inline-block rounded-full transition-colors ${
            compact ? "h-1.5 w-3" : "h-2.5 w-5"
          } ${urgencyBarColor(bar, clamped)}`}
        />
      ))}
    </div>
  );
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIndex = result.indexOf(",");
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read audio file."));
    reader.readAsDataURL(file);
  });
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function IntakePanel({ onRequestAdded }: IntakePanelProps) {
  const [text, setText] = useState("");
  const [branch, setBranch] = useState<string>("Orangi");
  const [audioFile, setAudioFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
  } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordNote, setRecordNote] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [queue, setQueue] = useState<NeedRequest[]>([]);
  const [queueLoading, setQueueLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IntakeResponse | null>(null);

  const loadQueue = useCallback(async () => {
    try {
      setQueueLoading(true);
      const res = await fetch("/api/intake", { cache: "no-store" });
      if (!res.ok) throw new Error(`Failed to load queue (${res.status})`);
      const data = (await res.json()) as { requests?: NeedRequest[] };
      setQueue(Array.isArray(data.requests) ? data.requests : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load request queue.");
    } finally {
      setQueueLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchInitialQueue() {
      try {
        const res = await fetch("/api/intake", { cache: "no-store" });
        if (!res.ok) throw new Error(`Failed to load queue (${res.status})`);
        const data = (await res.json()) as { requests?: NeedRequest[] };
        if (active) {
          setQueue(Array.isArray(data.requests) ? data.requests : []);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load request queue.");
        }
      } finally {
        if (active) {
          setQueueLoading(false);
        }
      }
    }
    void fetchInitialQueue();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setRecordNote(null);
    try {
      const base64 = await fileToBase64(file);
      setAudioFile({
        name: file.name,
        mimeType: file.type || "audio/mpeg",
        base64,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read audio file.");
    }
  }

  async function toggleRecording() {
    setError(null);
    setRecordNote(null);

    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setRecordNote("Microphone recording is unavailable in this browser — upload an audio file instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const recordedFile = new File([blob], "voice-note.webm", { type: mimeType });
        try {
          const base64 = await fileToBase64(recordedFile);
          setAudioFile({ name: recordedFile.name, mimeType, base64 });
          setRecordNote("Voice note captured and ready to submit.");
        } catch {
          setError("Could not process recorded audio.");
        } finally {
          stream.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      setRecordNote("Microphone permission denied or unavailable. You can upload an audio file instead.");
      setIsRecording(false);
    }
  }

  function clearAudio() {
    setAudioFile(null);
    setRecordNote(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed && !audioFile) {
      setError("Enter a request message or attach a voice note first.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload: {
        text?: string;
        audioBase64?: string;
        audioMimeType?: string;
        branch?: string;
      } = { branch };

      if (trimmed) payload.text = trimmed;
      if (audioFile) {
        payload.audioBase64 = audioFile.base64;
        payload.audioMimeType = audioFile.mimeType;
      }

      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as IntakeResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? `Intake request failed (${res.status})`);
      }

      setResult(data);
      setText("");
      clearAudio();
      await loadQueue();
      onRequestAdded?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit intake request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PanelCard
      id="intake"
      title="F1 · Voice-to-Need Intake"
      subtitle="Convert Urdu, Roman Urdu, or English text and voice notes into validated, triaged aid requests with instant cross-branch duplicate alerts."
      badge={<StatusBadge tone="emerald">{queue.length} in queue</StatusBadge>}
    >
      <div className="space-y-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Sample Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Try sample:
            </span>
            {SAMPLES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setText(sample.text);
                  setBranch(sample.branch);
                  setError(null);
                }}
                className="rounded-full border border-[#d6e2db] bg-white px-3 py-1 text-xs font-medium text-zinc-700 transition hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700 dark:border-[#24362f] dark:bg-[#16211d] dark:text-zinc-300 dark:hover:border-emerald-500/60 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300"
              >
                {sample.label}
              </button>
            ))}
          </div>

          {/* Textarea */}
          <div>
            <label
              htmlFor="intake-text"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
            >
              Beneficiary Message (Urdu / Roman Urdu / English)
            </label>
            <textarea
              id="intake-text"
              rows={3}
              dir="auto"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or type a voice transcript — e.g. 'Orangi mein 6 log hain, ration khatam hai, 0300-1234567'"
              className="w-full rounded-xl border border-[#d6e2db] bg-white px-3.5 py-2.5 text-sm text-zinc-900 shadow-xs outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-[#24362f] dark:bg-[#0d1411] dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </div>

          {/* Branch + Audio Controls */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="intake-branch"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
              >
                Intake Branch
              </label>
              <select
                id="intake-branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded-xl border border-[#d6e2db] bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-[#24362f] dark:bg-[#0d1411] dark:text-zinc-100"
              >
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Voice Note (Optional)
              </span>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="intake-audio-file"
                />
                <label
                  htmlFor="intake-audio-file"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d6e2db] bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:border-emerald-500 hover:text-emerald-700 dark:border-[#24362f] dark:bg-[#16211d] dark:text-zinc-200 dark:hover:border-emerald-500/60 dark:hover:text-emerald-300"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  Upload audio
                </label>

                <button
                  type="button"
                  onClick={() => void toggleRecording()}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    isRecording
                      ? "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                      : "border-[#d6e2db] bg-white text-zinc-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-[#24362f] dark:bg-[#16211d] dark:text-zinc-200 dark:hover:border-emerald-500/60 dark:hover:text-emerald-300"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isRecording ? "animate-pulse bg-rose-500" : "bg-zinc-400"
                    }`}
                  />
                  {isRecording ? "Stop" : "Record"}
                </button>
              </div>
            </div>
          </div>

          {audioFile && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
              <span className="truncate font-medium">
                Attached: {audioFile.name} ({audioFile.mimeType})
              </span>
              <button
                type="button"
                onClick={clearAudio}
                className="ml-2 shrink-0 font-semibold underline hover:text-emerald-600"
              >
                Remove
              </button>
            </div>
          )}

          {recordNote && (
            <p className="text-xs text-zinc-600 dark:text-zinc-400">{recordNote}</p>
          )}

          {error && <ErrorBanner message={error} />}

          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              {submitting ? "Extracting need..." : "Extract & Add to Queue"}
            </button>
          </div>
        </form>

        {/* Extracted Result Card */}
        {result && (
          <div className="space-y-4 rounded-2xl border border-[#d6e2db] bg-[#f8faf9] p-4 dark:border-[#22332c] dark:bg-[#0d1411]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <SourceBadge source={result.source} />
                <StatusBadge tone={NEED_TONE[result.request.needType]}>
                  {result.request.needType}
                </StatusBadge>
                <StatusBadge tone="zinc">{LANG_LABEL[result.request.lang]}</StatusBadge>
                {result.request.branch && (
                  <StatusBadge tone="sky">Branch: {result.request.branch}</StatusBadge>
                )}
              </div>
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                {result.request.id}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#e5ebe7] bg-white p-3 dark:border-[#1f2e28] dark:bg-[#111916]">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Locality
                </p>
                <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {result.request.locality}
                </p>
              </div>

              <div className="rounded-xl border border-[#e5ebe7] bg-white p-3 dark:border-[#1f2e28] dark:bg-[#111916]">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Urgency ({result.request.urgency}/5)
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <UrgencyMeter urgency={result.request.urgency} />
                  <StatusBadge tone={urgencyTone(result.request.urgency)}>
                    {result.request.urgency >= 4
                      ? "Critical"
                      : result.request.urgency === 3
                        ? "High"
                        : "Standard"}
                  </StatusBadge>
                </div>
              </div>

              <div className="rounded-xl border border-[#e5ebe7] bg-white p-3 dark:border-[#1f2e28] dark:bg-[#111916]">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Household & Contact
                </p>
                <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {result.request.household} {result.request.household === 1 ? "person" : "people"}
                </p>
                {result.request.contact && (
                  <p className="mt-0.5 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    {result.request.contact}
                  </p>
                )}
              </div>
            </div>

            {/* Inline Cross-branch Duplicate Warning */}
            {result.duplicates.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-3.5 dark:border-amber-800/70 dark:bg-amber-950/35">
                <div className="flex flex-wrap items-center gap-2">
                  <svg
                    className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                    Cross-branch duplicate warning — {result.duplicates.length}{" "}
                    {result.duplicates.length === 1 ? "potential match" : "potential matches"} found
                  </p>
                </div>
                <div className="mt-2.5 space-y-2">
                  {result.duplicates.map((dup) => (
                    <div
                      key={dup.request.id}
                      className="rounded-lg border border-amber-200/80 bg-white/80 p-2.5 dark:border-amber-900/50 dark:bg-[#161c19]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {dup.request.locality} · {dup.request.branch ?? "Unassigned branch"}
                        </span>
                        <StatusBadge tone="amber">
                          {Math.round(dup.score * 100)}% match
                        </StatusBadge>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {dup.reasons.length > 0 ? (
                          dup.reasons.map((reason) => (
                            <span
                              key={reason}
                              className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"
                            >
                              {reason}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-zinc-500">Blended similarity hit</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <RawJsonToggle data={result} />
          </div>
        )}

        {/* Live Request Queue */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Recent requests · demo data
            </h3>
            <button
              type="button"
              onClick={() => void loadQueue()}
              className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Refresh
            </button>
          </div>

          {queueLoading ? (
            <div className="rounded-xl border border-dashed border-[#d6e2db] p-4 text-center text-xs text-zinc-500 dark:border-[#24362f] dark:text-zinc-400">
              Loading queue...
            </div>
          ) : queue.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#d6e2db] p-4 text-center text-xs text-zinc-500 dark:border-[#24362f] dark:text-zinc-400">
              No requests queued yet. Submit one above to populate the ledger.
            </div>
          ) : (
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {[...queue].reverse().map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5ebe7] bg-white px-3 py-2.5 transition hover:border-emerald-300 dark:border-[#1f2e28] dark:bg-[#111916] dark:hover:border-emerald-800"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge tone={NEED_TONE[req.needType]}>{req.needType}</StatusBadge>
                      <span className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {req.locality}
                      </span>
                      {req.branch && (
                        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          · {req.branch}
                        </span>
                      )}
                    </div>
                    <p dir="auto" className="mt-1 truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {req.rawText}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                      {req.household} ppl
                    </span>
                    <UrgencyMeter urgency={req.urgency} compact />
                    <span className="font-mono text-[10px] text-zinc-400">
                      {formatTime(req.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PanelCard>
  );
}
