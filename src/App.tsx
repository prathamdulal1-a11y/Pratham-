import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  X,
} from "lucide-react";
import {
  DEPTH_OPTIONS,
  type DepthOption,
  type NarrationTake,
  PACING_OPTIONS,
  type PacingOption,
  PERSONA_SPEC_SUMMARY,
  STORY_PRESETS,
  type StoryPreset,
  VOICE_OPTIONS,
  type VoiceOption,
} from "./data/stories";
import { WaveformPlayer } from "./components/WaveformPlayer";
import {
  OfflineIndicator,
  PlayStoreGuideModal,
  PWAInstallButton,
} from "./components/PWAControls";

const BRAND_LOGO_URL = "/assets/aistudio/file_0000000079fc821085ad4fa5c0317ba3_c4af7320.png";

function splitScriptForTransport(text: string, maxChars = 4500): string[] {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return [trimmed];

  const blocks = trimmed.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = "";

  for (const block of blocks) {
    if (block.length > maxChars) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      const sentences = block.split(/(?<=[।.!?])\s+/);
      let sBuf = "";
      for (const s of sentences) {
        if ((sBuf + " " + s).trim().length > maxChars && sBuf) {
          chunks.push(sBuf.trim());
          sBuf = s;
        } else {
          sBuf = sBuf ? `${sBuf} ${s}` : s;
        }
      }
      if (sBuf.trim()) chunks.push(sBuf.trim());
      continue;
    }

    if ((current + "\n\n" + block).trim().length > maxChars && current) {
      chunks.push(current);
      current = block;
    } else {
      current = current ? `${current}\n\n${block}` : block;
    }
  }

  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [trimmed];
}

function parseWavPcmClient(buffer: ArrayBuffer): {
  sampleRate: number;
  numChannels: number;
  bitsPerSample: number;
  pcm: Uint8Array;
} {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let sampleRate = 24000;
  let numChannels = 1;
  let bitsPerSample = 16;
  let pcm: Uint8Array | null = null;

  if (buffer.byteLength < 44) {
    return { sampleRate, numChannels, bitsPerSample, pcm: bytes };
  }

  let offset = 12;
  while (offset + 8 <= buffer.byteLength) {
    const id = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
    const size = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    const dataEnd = Math.min(buffer.byteLength, dataStart + size);

    if (id === "fmt " && size >= 16 && dataStart + 16 <= buffer.byteLength) {
      numChannels = view.getUint16(dataStart + 2, true);
      sampleRate = view.getUint32(dataStart + 4, true);
      bitsPerSample = view.getUint16(dataStart + 14, true);
    } else if (id === "data") {
      pcm = bytes.subarray(dataStart, dataEnd);
      break;
    }

    offset = dataStart + size + (size % 2);
  }

  return {
    sampleRate,
    numChannels,
    bitsPerSample,
    pcm: pcm ?? bytes.subarray(44),
  };
}

function mergeWavBlobs(buffers: ArrayBuffer[]): Blob {
  if (buffers.length === 1) {
    return new Blob([buffers[0]], { type: "audio/wav" });
  }
  const parts = buffers.map(parseWavPcmClient);
  const first = parts[0];
  const totalPcmBytes = parts.reduce((sum, p) => sum + p.pcm.byteLength, 0);
  const merged = new Uint8Array(44 + totalPcmBytes);
  const view = new DataView(merged.buffer);

  const byteRate = (first.sampleRate * first.numChannels * first.bitsPerSample) / 8;
  const blockAlign = (first.numChannels * first.bitsPerSample) / 8;

  merged.set([0x52, 0x49, 0x46, 0x46], 0);
  view.setUint32(4, 36 + totalPcmBytes, true);
  merged.set([0x57, 0x41, 0x56, 0x45], 8);
  merged.set([0x66, 0x6d, 0x74, 0x20], 12);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, first.numChannels, true);
  view.setUint32(24, first.sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, first.bitsPerSample, true);
  merged.set([0x64, 0x61, 0x74, 0x61], 36);
  view.setUint32(40, totalPcmBytes, true);

  let writeOffset = 44;
  for (const part of parts) {
    merged.set(part.pcm, writeOffset);
    writeOffset += part.pcm.byteLength;
  }

  return new Blob([merged], { type: "audio/wav" });
}

function estimateNepaliDurationSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  // Reflective slow-to-medium storytelling averages ~105 words per minute (~1.75 words/sec)
  return Math.max(0, Math.round(words / 1.75));
}

function formatDurationBadge(seconds: number): string {
  if (seconds <= 0) return "0s";
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

interface ApiErrorPayload {
  code?: string;
  message?: string;
  resetAt?: string;
  limit?: number;
  retryAfterSeconds?: number;
}

function clearLegacyDailyLocks() {
  try {
    window.localStorage.removeItem("dailyQuotaResetAt");
    window.localStorage.removeItem("dailyQuotaResetAt_v2");
  } catch {
    // Ignore storage failures in restricted browsers
  }
}

function formatApiErrorMessage(
  errorField: string | ApiErrorPayload | undefined,
  status: number
): string {
  if (typeof errorField === "string" && errorField.trim().length > 0) {
    return errorField;
  }

  if (errorField && typeof errorField === "object") {
    if (typeof errorField.message === "string" && errorField.message.trim().length > 0) {
      return errorField.message;
    }

    if (errorField.code === "RATE_LIMIT_EXCEEDED" || errorField.code === "DAILY_QUOTA_EXHAUSTED") {
      return "Upstream speech quota is currently full. Please try again in a moment.";
    }
  }

  return status
    ? `Narration service error (${status}). Please try again in a moment.`
    : "Speech generation failed.";
}

export default function App() {
  const initialStory = STORY_PRESETS[0];

  const [selectedPresetId, setSelectedPresetId] = useState<string>(initialStory.id);
  const [storyTitle, setStoryTitle] = useState<string>(initialStory.nepaliTitle);
  const [scriptText, setScriptText] = useState<string>(initialStory.script);
  const [editorMode, setEditorMode] = useState<"edit" | "passage">("edit");

  const [voiceName, setVoiceName] = useState<VoiceOption>("Charon");
  const [pacing, setPacing] = useState<PacingOption>("slow-medium");
  const [depth, setDepth] = useState<DepthOption>("balanced-nostalgia");
  const [customNote, setCustomNote] = useState<string>("");
  const [showDirectionPanel, setShowDirectionPanel] = useState<boolean>(false);

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [activePassageIndex, setActivePassageIndex] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentAudioUrl, setCurrentAudioUrl] = useState<string | null>(null);
  const [currentTakeTitle, setCurrentTakeTitle] = useState<string>(initialStory.nepaliTitle);
  const [takes, setTakes] = useState<NarrationTake[]>([]);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [showPlayStoreGuide, setShowPlayStoreGuide] = useState<boolean>(false);

  const createdUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    clearLegacyDailyLocks();
  }, []);

  useEffect(() => {
    return () => {
      for (const url of createdUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const activePreset: StoryPreset = useMemo(() => {
    return STORY_PRESETS.find((s) => s.id === selectedPresetId) ?? STORY_PRESETS[0];
  }, [selectedPresetId]);

  const paragraphs = useMemo(() => {
    return scriptText
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [scriptText]);

  const wordCount = useMemo(() => {
    const trimmed = scriptText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [scriptText]);

  const charCount = scriptText.length;
  const estimatedSeconds = useMemo(() => estimateNepaliDurationSeconds(scriptText), [scriptText]);

  const synthesizeChunkOnce = useCallback(
    async (chunkText: string, signal: AbortSignal): Promise<ArrayBuffer> => {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "audio/wav, application/json",
        },
        body: JSON.stringify({
          text: chunkText,
          voiceName,
          pacing,
          depth,
          customNote,
        }),
        signal,
      });

      const contentType = (res.headers.get("content-type") || "").toLowerCase();

      if (res.ok && contentType.includes("audio/")) {
        const buf = await res.arrayBuffer();
        if (buf.byteLength <= 44) {
          throw new Error("Narration service returned an empty audio file. Please try again.");
        }
        return buf;
      }

      const rawText = await res.text();
      let payload: {
        audioBase64?: string;
        mimeType?: string;
        error?: string | ApiErrorPayload;
        retryAfterSec?: number;
      } | null = null;

      if (rawText.trim().length > 0) {
        try {
          payload = JSON.parse(rawText);
        } catch {
          const transientErr = new Error(
            res.ok
              ? "Server returned an unexpected non-JSON response."
              : `Narration service error (${res.status}). Please try again in a moment.`
          ) as Error & { transient?: boolean };
          if (res.status >= 502 && res.status <= 504) {
            transientErr.transient = true;
          }
          throw transientErr;
        }
      }

      if (!res.ok || !payload?.audioBase64) {
        const errorObj =
          payload?.error && typeof payload.error === "object" ? payload.error : null;
        const code = errorObj?.code;
        const parsedErrMsg = formatApiErrorMessage(payload?.error, res.status);
        const err = new Error(parsedErrMsg) as Error & {
          transient?: boolean;
          retryDelayMs?: number;
        };

        if (code === "RATE_LIMIT_EXCEEDED" && (errorObj?.retryAfterSeconds ?? 15) <= 20) {
          err.transient = true;
          err.retryDelayMs = Math.min(20, Math.max(2, errorObj?.retryAfterSeconds ?? 8)) * 1000;
        } else if (res.status >= 502 && res.status <= 504) {
          err.transient = true;
          err.retryDelayMs = 1200;
        }
        throw err;
      }

      const binaryString = atob(payload.audioBase64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      return bytes.buffer;
    },
    [voiceName, pacing, depth, customNote]
  );

  const synthesizeScript = useCallback(
    async (textToRead: string, label: string, passageIdx: number | null) => {
      const cleaned = textToRead.trim();
      if (!cleaned) {
        setErrorMsg("Enter or select a Nepali script before generating narration.");
        return;
      }

      setIsGenerating(true);
      setActivePassageIndex(passageIdx);
      setErrorMsg(null);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 300000);

      try {
        const chunks = splitScriptForTransport(cleaned);
        const wavBuffers: ArrayBuffer[] = [];

        for (const chunk of chunks) {
          let buf: ArrayBuffer;
          try {
            buf = await synthesizeChunkOnce(chunk, controller.signal);
          } catch (firstErr) {
            const typed = firstErr as Error & {
              transient?: boolean;
              retryDelayMs?: number;
            };
            if (firstErr instanceof DOMException && firstErr.name === "AbortError") {
              throw firstErr;
            }
            if (typed.transient || firstErr instanceof TypeError) {
              await new Promise((r) => window.setTimeout(r, typed.retryDelayMs ?? 1200));
              buf = await synthesizeChunkOnce(chunk, controller.signal);
            } else {
              throw firstErr;
            }
          }
          wavBuffers.push(buf);
        }

        const mergedBlob = mergeWavBlobs(wavBuffers);
        const audioUrl = URL.createObjectURL(mergedBlob);
        createdUrlsRef.current.push(audioUrl);

        setCurrentAudioUrl(audioUrl);
        setCurrentTakeTitle(label);

        const newTake: NarrationTake = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: label,
          excerpt: cleaned.slice(0, 92) + (cleaned.length > 92 ? "..." : ""),
          audioUrl,
          voiceName,
          pacing,
          depth,
          durationSec: estimateNepaliDurationSeconds(cleaned),
          createdAt: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          isPassage: passageIdx !== null,
        };

        setTakes((prev) => [newTake, ...prev]);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          setErrorMsg(
            "Narration request timed out. Try narrating shorter paragraphs using Paragraph Focus mode."
          );
        } else {
          const message =
            err instanceof Error && err.message ? err.message : "Unable to generate speech.";
          setErrorMsg(message);
        }
      } finally {
        window.clearTimeout(timeoutId);
        setIsGenerating(false);
        setActivePassageIndex(null);
      }
    },
    [
      voiceName,
      pacing,
      depth,
      synthesizeChunkOnce,
    ]
  );

  const handleLoadPreset = (preset: StoryPreset) => {
    setSelectedPresetId(preset.id);
    setStoryTitle(preset.nepaliTitle);
    setScriptText(preset.script);
    setErrorMsg(null);
    const studioEl = document.getElementById("studio");
    if (studioEl) {
      studioEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleResetScript = () => {
    setStoryTitle(activePreset.nepaliTitle);
    setScriptText(activePreset.script);
    setErrorMsg(null);
  };

  const handleClearScript = () => {
    setStoryTitle("नयाँ कथा");
    setScriptText("");
    setEditorMode("edit");
    setErrorMsg(null);
  };

  const handleDurationResolved = useCallback(
    (resolvedSec: number) => {
      if (!currentAudioUrl) return;
      setTakes((prev) =>
        prev.map((take) =>
          take.audioUrl === currentAudioUrl ? { ...take, durationSec: resolvedSec } : take
        )
      );
    },
    [currentAudioUrl]
  );

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#09090B] text-zinc-100 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-800/80 pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-8">
          <a
            href="#studio"
            className="flex items-center gap-2.5 sm:gap-3 whitespace-nowrap shrink-0 group min-w-0"
          >
            <img
              src={BRAND_LOGO_URL}
              alt="Katha Swar by Pratham Dulal logo"
              className="h-8 w-14 sm:h-9 sm:w-16 rounded-md object-cover border border-zinc-800/80 bg-[#09090B] shrink-0"
            />
            <span className="flex items-baseline gap-2 min-w-0">
              <span className="font-display text-lg sm:text-2xl font-semibold tracking-tight text-zinc-50 truncate">
                Katha Swar
              </span>
              <span className="hidden sm:inline text-xs font-medium text-zinc-400 group-hover:text-zinc-200 transition-colors">
                by Pratham Dulal
              </span>
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
            <a
              href="#studio"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Studio
            </a>
            <a
              href="#stories"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Stories
            </a>
            <a
              href="#voice-brief"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Voice Brief
            </a>
            <a
              href="#takes"
              className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Takes
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => synthesizeScript(scriptText, storyTitle || "Nepali Story", null)}
              disabled={isGenerating || !scriptText.trim()}
              className="h-10 px-5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-2"
            >
              {isGenerating && activePassageIndex === null ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Narrating...</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  <span>Narrate Story</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Studio Workspace */}
        <section id="studio" className="max-w-7xl mx-auto px-6 pt-10 pb-16">
          {/* Editorial Intro Header + Brand Logo Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-10">
            <div className="lg:col-span-7">
              <p className="text-xs text-zinc-400 mb-3 tracking-wide">
                Katha Swar by Pratham Dulal · Nepali Storytelling Voice Studio · Verbatim Narration
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-50 leading-[1.12] [text-wrap:balance]">
                Intimate Nepali narration shaped by memory, longing, and quiet breath.
              </h1>
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-[16/9] w-full rounded-2xl border border-zinc-800/80 bg-[#09090B] overflow-hidden">
                <img
                  src={BRAND_LOGO_URL}
                  alt="Katha Swar — Nepali Storytelling Voice Studio, A Creative Studio by Pratham Dulal"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>

          {/* Asymmetric 2-Column Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Column: Nepali Verbatim Manuscript */}
            <div className="lg:col-span-7 bg-[#111114] border border-zinc-800/80 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
              <div className="space-y-6">
                {/* Manuscript Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-zinc-800/80">
                  <div className="flex items-center gap-1 p-1 bg-zinc-950 border border-zinc-800/80 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setEditorMode("edit")}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        editorMode === "edit"
                          ? "bg-zinc-800 text-zinc-100"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Edit Script
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorMode("passage")}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        editorMode === "passage"
                          ? "bg-zinc-800 text-zinc-100"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Paragraph Focus
                    </button>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-zinc-400">
                    <PWAInstallButton />
                    <button
                      type="button"
                      onClick={() => setShowPlayStoreGuide(true)}
                      className="inline-flex items-center gap-1.5 hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>iOS &amp; Android App</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetScript}
                      className="inline-flex items-center gap-1.5 hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore Story</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClearScript}
                      className="hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Story Title Input */}
                <div>
                  <label htmlFor="story-title" className="sr-only">
                    Story title
                  </label>
                  <input
                    id="story-title"
                    type="text"
                    value={storyTitle}
                    onChange={(e) => setStoryTitle(e.target.value)}
                    placeholder="कथाको शीर्षक लेख्नुहोस्..."
                    className="w-full bg-transparent font-nepali text-2xl sm:text-3xl font-medium text-zinc-50 placeholder:text-zinc-600 focus:outline-none"
                  />
                </div>

                {/* Script Input or Paragraph Focus View */}
                {editorMode === "edit" ? (
                  <div>
                    <label htmlFor="nepali-script" className="sr-only">
                      Nepali verbatim script
                    </label>
                    <textarea
                      id="nepali-script"
                      value={scriptText}
                      onChange={(e) => setScriptText(e.target.value)}
                      rows={14}
                      placeholder="यहाँ आफ्नो नेपाली प्रेमकथा लेख्नुहोस् वा पेस्ट गर्नुहोस्... आवाजले प्रत्येक शब्द जस्ताको तस्तै पढ्नेछ।"
                      className="w-full bg-transparent font-nepali text-base sm:text-[17px] leading-[1.95] text-zinc-200 placeholder:text-zinc-600 resize-y min-h-[340px] focus:outline-none"
                    />
                  </div>
                ) : (
                  <div className="space-y-4 min-h-[340px]">
                    {paragraphs.length === 0 ? (
                      <div className="py-16 text-center text-sm text-zinc-500">
                        Switch to Edit Script to write or paste a Nepali story.
                      </div>
                    ) : (
                      paragraphs.map((para, idx) => {
                        const isThisLoading = isGenerating && activePassageIndex === idx;
                        return (
                          <div
                            key={`${idx}-${para.slice(0, 16)}`}
                            className="group py-4 border-b border-zinc-800/60 last:border-b-0 flex items-start justify-between gap-5"
                          >
                            <p className="font-nepali text-base sm:text-[17px] leading-[1.95] text-zinc-200">
                              {para}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                synthesizeScript(
                                  para,
                                  `${storyTitle || "Story"} · Stanza ${idx + 1}`,
                                  idx
                                )
                              }
                              disabled={isGenerating}
                              aria-label={`Narrate paragraph ${idx + 1}`}
                              className="mt-1 h-10 px-3 rounded-lg border border-zinc-800 text-xs font-medium text-zinc-300 hover:border-rose-500/60 hover:text-zinc-50 hover:bg-zinc-900 disabled:opacity-40 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                            >
                              {isThisLoading ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500" />
                              ) : (
                                <Play className="w-3.5 h-3.5" />
                              )}
                              <span>Read</span>
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Clean Unboxed Script Metadata Footer */}
              <div className="pt-6 mt-6 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-400">
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  <span>{wordCount} words</span>
                  <span aria-hidden="true">·</span>
                  <span>{charCount} chars</span>
                  <span aria-hidden="true">·</span>
                  <span>Est. {formatDurationBadge(estimatedSeconds)}</span>
                </div>
                <span className="text-zinc-500">
                  Reads exact Nepali script verbatim
                </span>
              </div>
            </div>

            {/* Right Column: Voice Booth & Audio Player */}
            <div className="lg:col-span-5 bg-[#111114] border border-zinc-800/80 rounded-2xl overflow-hidden flex flex-col justify-between">
              {/* Cover Artwork */}
              <div className="relative aspect-[16/10] w-full bg-zinc-900 overflow-hidden">
                {!failedImages[activePreset.id] ? (
                  <img
                    src={activePreset.imageUrl}
                    alt={activePreset.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [activePreset.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-zinc-900 via-zinc-950 to-rose-950/30 flex items-center justify-center">
                    <BookOpen className="w-8 h-8 text-zinc-600" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#111114] via-[#111114]/45 to-transparent" />
                <div className="absolute bottom-4 left-6 right-6">
                  <p className="text-xs text-zinc-300/90 mb-1">
                    {activePreset.chapterLabel} <span aria-hidden="true">·</span>{" "}
                    {activePreset.setting}
                  </p>
                  <h2 className="font-nepali text-xl font-medium text-zinc-50 truncate">
                    {currentTakeTitle || storyTitle}
                  </h2>
                </div>
              </div>

              {/* Audio Booth & Controls */}
              <div className="p-6 space-y-6 flex-1 flex flex-col justify-between">
                <div className="space-y-5">
                  <WaveformPlayer
                    audioUrl={currentAudioUrl}
                    title={currentTakeTitle || storyTitle}
                    isGenerating={isGenerating}
                    onDurationResolved={handleDurationResolved}
                  />

                  {errorMsg && (
                    <div
                      role="alert"
                      className="p-4 rounded-xl bg-zinc-950/90 border border-rose-500/35 text-xs text-zinc-200 flex items-start justify-between gap-3 leading-relaxed"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <span>{errorMsg}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setErrorMsg(null)}
                        aria-label="Dismiss notice"
                        className="text-zinc-500 hover:text-zinc-200 transition-colors shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      synthesizeScript(scriptText, storyTitle || "Nepali Story", null)
                    }
                    disabled={isGenerating || !scriptText.trim()}
                    className="w-full h-11 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-sm font-medium text-white transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isGenerating && activePassageIndex === null ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Recording Narration...</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4" />
                        <span>Narrate Full Script</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Voice Direction Settings */}
                <div className="pt-5 border-t border-zinc-800/80 space-y-4">
                  {/* Voice Base */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-400">Storyteller Voice</span>
                      <span className="text-zinc-500">
                        {VOICE_OPTIONS.find((v) => v.id === voiceName)?.character}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-950 border border-zinc-800/80 rounded-lg">
                      {VOICE_OPTIONS.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setVoiceName(v.id)}
                          className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                            voiceName === v.id
                              ? "bg-zinc-800 text-zinc-100"
                              : "text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Pacing & Depth Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label htmlFor="pacing-select" className="block text-xs text-zinc-400">
                        Pacing
                      </label>
                      <select
                        id="pacing-select"
                        value={pacing}
                        onChange={(e) => setPacing(e.target.value as PacingOption)}
                        className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-800/80 text-base sm:text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
                      >
                        {PACING_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="depth-select" className="block text-xs text-zinc-400">
                        Emotional Texture
                      </label>
                      <select
                        id="depth-select"
                        value={depth}
                        onChange={(e) => setDepth(e.target.value as DepthOption)}
                        className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-800/80 text-base sm:text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
                      >
                        {DEPTH_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Expandable Custom Nuance */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowDirectionPanel((prev) => !prev)}
                      className="w-full flex items-center justify-between py-2 text-xs text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Additional Delivery Nuance</span>
                      </span>
                      {showDirectionPanel ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {showDirectionPanel && (
                      <div className="pt-2">
                        <textarea
                          value={customNote}
                          onChange={(e) => setCustomNote(e.target.value)}
                          rows={2}
                          placeholder="Optional nuance (e.g., softer whisper on the final line, slightly longer pause after 'मौनता')..."
                          className="w-full rounded-lg bg-zinc-950 border border-zinc-800/80 px-3 py-2 text-base sm:text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 resize-none"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Curated Stories Section */}
        <section id="stories" className="border-t border-zinc-800/80 py-16">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs text-zinc-400 mb-2">Curated Manuscripts</p>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-zinc-50">
                  Real-life inspired Nepali love stories
                </h2>
              </div>
              <p className="text-sm text-zinc-400 max-w-md">
                Select any chapter to load its verbatim Devanagari script into the studio editor.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {STORY_PRESETS.map((story) => {
                const isActive = story.id === selectedPresetId;
                return (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => handleLoadPreset(story)}
                    className={`group text-left rounded-2xl overflow-hidden bg-[#111114] border transition-colors cursor-pointer flex flex-col ${
                      isActive
                        ? "border-rose-500/70"
                        : "border-zinc-800/80 hover:border-zinc-700"
                    }`}
                  >
                    <div className="aspect-[4/3] w-full bg-zinc-900 overflow-hidden">
                      {!failedImages[story.id] ? (
                        <img
                          src={story.imageUrl}
                          alt={story.imageAlt}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [story.id]: true }))
                          }
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-zinc-900 to-zinc-950 flex items-center justify-center">
                          <BookOpen className="w-7 h-7 text-zinc-600" />
                        </div>
                      )}
                    </div>

                    <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-zinc-400">
                          <span>{story.chapterLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{story.mood}</span>
                        </div>
                        <h3 className="font-nepali text-xl font-medium text-zinc-100">
                          {story.nepaliTitle}
                        </h3>
                        <p className="text-sm text-zinc-400">{story.englishTitle}</p>
                      </div>

                      <p className="font-nepali text-sm text-zinc-500 line-clamp-2 leading-relaxed pt-2">
                        {story.script}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Active Voice Direction Brief */}
        <section id="voice-brief" className="border-t border-zinc-800/80 py-16">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-4 space-y-3">
                <p className="text-xs text-zinc-400">Active Persona Profile</p>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-zinc-50 [text-wrap:balance]">
                  Crafted for quiet intimacy, never theatrical delivery.
                </h2>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Every synthesis call embeds these voice, dialect, and emotional arc directives
                  inside Gemini 3.8 Flash TTS while keeping your Nepali manuscript untouched.
                </p>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8">
                {PERSONA_SPEC_SUMMARY.map((item) => (
                  <div
                    key={item.label}
                    className="pt-4 border-t border-zinc-800/80 space-y-2"
                  >
                    <h3 className="text-sm font-semibold text-zinc-100">{item.label}</h3>
                    <p className="text-sm text-zinc-400 leading-relaxed">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Session Recorded Takes */}
        <section id="takes" className="border-t border-zinc-800/80 py-16">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs text-zinc-400 mb-2">Session Archive</p>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-zinc-50">
                  Recorded takes
                </h2>
              </div>
              <span className="font-mono text-xs tabular-nums text-zinc-400">
                {takes.length} {takes.length === 1 ? "take" : "takes"}
              </span>
            </div>

            {takes.length === 0 ? (
              <div className="py-12 border border-dashed border-zinc-800 rounded-2xl text-center space-y-2">
                <p className="text-sm text-zinc-300">No narrations recorded in this session yet.</p>
                <p className="text-xs text-zinc-500">
                  Click Narrate Story above to synthesize your first Nepali storytelling take.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/80 border-t border-b border-zinc-800/80">
                {takes.map((take) => {
                  const isSelected = currentAudioUrl === take.audioUrl;
                  return (
                    <div
                      key={take.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                          <span className={isSelected ? "text-rose-400 font-medium" : "text-zinc-300"}>
                            {take.voiceName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{take.createdAt}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatDurationBadge(Math.round(take.durationSec))}
                          </span>
                        </div>
                        <p className="font-nepali text-base font-medium text-zinc-100 truncate">
                          {take.title}
                        </p>
                        <p className="font-nepali text-xs text-zinc-500 truncate">{take.excerpt}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentAudioUrl(take.audioUrl);
                            setCurrentTakeTitle(take.title);
                          }}
                          className="h-10 px-4 rounded-lg border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>{isSelected ? "Loaded" : "Load Take"}</span>
                        </button>
                        <a
                          href={take.audioUrl}
                          download={`${take.title.replace(/[^\p{L}\p{N}_-]+/gu, "-") || "take"}.wav`}
                          className="h-10 px-3.5 rounded-lg border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900 text-xs font-medium text-zinc-300 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>WAV</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-800/80 py-10">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs text-zinc-400 leading-relaxed pb-8 border-b border-zinc-800/70">
            <div className="space-y-2">
              <h3 className="text-zinc-200 font-semibold">About Katha Swar</h3>
              <p>
                Katha Swar by Pratham Dulal is an independent Nepali storytelling voice studio built
                for writers, narrators, and listeners of soulful Nepali prose and romantic stories.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-zinc-200 font-semibold">Privacy &amp; Advertising</h3>
              <p>
                Nepali scripts entered in the studio are processed solely to synthesize your
                requested audio narration. Third-party vendors, including Google AdSense, may use
                cookies to serve ads based on your visits to this or other websites.
              </p>
            </div>
            <div className="hidden space-y-2">
              <h3 className="text-zinc-200 font-semibold">Terms &amp; Publisher Info</h3>
              <p>
                Recorded WAV takes stay in your browser session for playback and download. Publisher
                authorization is published at{" "}
                <a
                  href="/ads.txt"
                  className="text-zinc-200 underline underline-offset-4 hover:text-white transition-colors"
                >
                  /ads.txt
                </a>
                .
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_LOGO_URL}
                alt="Katha Swar by Pratham Dulal"
                className="h-7 w-12 rounded object-cover border border-zinc-800/80 bg-[#09090B] shrink-0"
              />
              <span>
                <strong className="font-medium text-zinc-300">Katha Swar by Pratham Dulal</strong> —
                Nepali Love Story Voice Studio
              </span>
            </div>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setShowPlayStoreGuide(true)}
                className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>iOS &amp; Android Apps</span>
              </button>
              <span>Powered by Gemini 3.8 Flash TTS</span>
            </div>
          </div>
        </div>
      </footer>

      <OfflineIndicator />
      <PlayStoreGuideModal
        open={showPlayStoreGuide}
        onClose={() => setShowPlayStoreGuide(false)}
      />
    </div>
  );
}
