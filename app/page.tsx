"use client";

import { useState, useRef, useCallback } from "react";

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_MIME = ["application/pdf", "image/jpeg", "image/png"];
const ACCEPTED_EXT = ".pdf,.jpg,.jpeg,.png";

// ─── Types ────────────────────────────────────────────────────────────────────

type Phase = "idle" | "extracting" | "roasting" | "done" | "error";

interface SelectedFile {
  file: File;
  error?: string;
}

interface ScoreBreakdown {
  clarity: number;
  impact: number;
  formatting: number;
  keywords: number;
  ats: number;
}

interface Improvement {
  number: number;
  title: string;
  before: string;
  after: string;
}

interface RoastResult {
  roast: string;
  score: { overall: number; breakdown: ScoreBreakdown };
  improvements: Improvement[];
  vibe: string;
}

// ─── Text extraction ──────────────────────────────────────────────────────────

async function extractTextFromFile(file: File): Promise<string> {
  if (file.type === "application/pdf") {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

    const buffer = await file.arrayBuffer();
    const doc = await pdfjs.getDocument({ data: buffer }).promise;

    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      pages.push(
        content.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ")
      );
    }

    const text = pages.join("\n").trim();
    if (!text) throw new Error("No selectable text found in this PDF. It may be a scanned image — try uploading it as JPG/PNG instead.");
    return text;
  } else {
    const { createWorker } = await import("tesseract.js");
    const worker = await createWorker("eng");
    try {
      const { data } = await worker.recognize(file);
      if (!data.text.trim()) throw new Error("No text detected in this image.");
      return data.text.trim();
    } finally {
      await worker.terminate();
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function validateFile(file: File): string | undefined {
  if (!ACCEPTED_MIME.includes(file.type)) return "Only PDF, JPG, and PNG files are accepted.";
  if (file.size > MAX_FILE_SIZE) return "File must be under 10 MB.";
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function scoreColor(n: number): string {
  if (n >= 7) return "#22c55e";
  if (n >= 5) return "#f59e0b";
  return "#ff6b6b";
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-sm">
        <span className="text-zinc-500 capitalize">{label}</span>
        <span className="font-bold" style={{ color: scoreColor(value) }}>{value}/10</span>
      </div>
      <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: "#e5e7eb" }}>
        <div
          className="h-full rounded-full"
          style={{
            width: `${value * 10}%`,
            backgroundColor: scoreColor(value),
            transition: "width 0.8s ease-out",
          }}
        />
      </div>
    </div>
  );
}

function ImprovementCard({ imp }: { imp: Improvement }) {
  return (
    <div className="rounded-xl p-4" style={{ backgroundColor: "#f4f4f5" }}>
      <p className="text-sm font-semibold text-zinc-800 mb-3">
        {imp.number}. {imp.title}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg p-3" style={{ backgroundColor: "rgba(255,107,107,0.08)" }}>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">Before</p>
          <p className="text-xs text-zinc-600 leading-relaxed">{imp.before}</p>
        </div>
        <div className="rounded-lg p-3" style={{ backgroundColor: "rgba(34,197,94,0.08)" }}>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">After</p>
          <p className="text-xs text-zinc-600 leading-relaxed">{imp.after}</p>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Home() {
  const [selected, setSelected] = useState<SelectedFile | null>(null);
  const [dragging, setDragging] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<RoastResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = (file: File) => setSelected({ file, error: validateFile(file) });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) pick(f);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) pick(f);
  }, []);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragging(true); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setDragging(false); };

  const clear = () => {
    setSelected(null);
    setResult(null);
    setPhase("idle");
    setErrorMsg(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleRoast = async () => {
    if (!selected?.file || selected.error) return;
    setErrorMsg(null);

    try {
      setPhase("extracting");
      const text = await extractTextFromFile(selected.file);

      setPhase("roasting");
      const res = await fetch("/api/roast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume: text }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error ?? `Request failed (${res.status})`);
      }

      const data: RoastResult = await res.json();
      setResult(data);
      setPhase("done");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
      setPhase("error");
    }
  };

  const isProcessing = phase === "extracting" || phase === "roasting";
  const isReady = selected != null && !selected.error;
  const isPdf = selected?.file.type === "application/pdf";

  const phaseLabel =
    phase === "extracting" ? "Extracting text from your resume..." : "Roasting your resume...";

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "#1a1a1a", color: "#ffffff" }}>

      {/* ── Header ── */}
      <header
        className="px-6 py-5 flex items-center justify-between"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}
      >
        <span className="text-xl font-black tracking-tight" style={{ color: "#ff6b6b" }}>
          🔥 RoastCV
        </span>
        <span className="text-sm italic" style={{ color: "rgba(255,255,255,0.4)" }}>
          Get Roasted. Get Better.
        </span>
      </header>

      <main className="flex-1 flex flex-col items-center px-4 py-16">

        {/* ── Hero (hidden after results load) ── */}
        {phase !== "done" && (
          <div className="text-center mb-12 max-w-2xl w-full">
            <h1 className="text-5xl sm:text-6xl font-black tracking-tight leading-tight mb-4">
              Your Resume Deserves{" "}
              <span style={{ color: "#ff6b6b" }}>Brutal Honesty</span>
            </h1>
            <p className="text-lg" style={{ color: "rgba(255,255,255,0.5)" }}>
              Upload it. Get roasted. Actually improve.
            </p>
          </div>
        )}

        <div className="w-full max-w-md">

          {/* ── Upload area ── */}
          {phase !== "done" && (
            <>
              <div
                role="button"
                tabIndex={0}
                aria-label="Upload resume"
                onClick={() => !isProcessing && inputRef.current?.click()}
                onKeyDown={(e) => !isProcessing && e.key === "Enter" && inputRef.current?.click()}
                onDrop={isProcessing ? undefined : handleDrop}
                onDragOver={isProcessing ? undefined : handleDragOver}
                onDragLeave={isProcessing ? undefined : handleDragLeave}
                className="rounded-2xl transition-all duration-200 select-none"
                style={{
                  border: `2px dashed ${dragging ? "#ff6b6b" : "rgba(255,255,255,0.18)"}`,
                  backgroundColor: dragging
                    ? "rgba(255,107,107,0.06)"
                    : "rgba(255,255,255,0.03)",
                  padding: "2.5rem 1.5rem",
                  cursor: isProcessing ? "default" : "pointer",
                }}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPTED_EXT}
                  onChange={handleChange}
                  className="hidden"
                />

                {selected ? (
                  <div className="flex flex-col items-center gap-3 text-center">
                    <span className="text-4xl">{isPdf ? "📄" : "🖼️"}</span>
                    <div className="flex items-center gap-2">
                      <span
                        className="text-sm font-medium truncate"
                        style={{ color: "rgba(255,255,255,0.9)", maxWidth: "220px" }}
                        title={selected.file.name}
                      >
                        {selected.file.name}
                      </span>
                      {!isProcessing && (
                        <button
                          onClick={(e) => { e.stopPropagation(); clear(); }}
                          className="shrink-0 text-xl leading-none transition-colors"
                          style={{ color: "rgba(255,255,255,0.3)" }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = "#ffffff")}
                          onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(255,255,255,0.3)")}
                          aria-label="Remove file"
                        >
                          ×
                        </button>
                      )}
                    </div>
                    <span className="text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>
                      {formatSize(selected.file.size)}
                    </span>
                    {selected.error && (
                      <span className="text-xs font-semibold" style={{ color: "#ff6b6b" }}>
                        {selected.error}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3 text-center pointer-events-none">
                    <span className="text-4xl">📎</span>
                    <p className="text-sm" style={{ color: "rgba(255,255,255,0.6)" }}>
                      Drag your resume here or{" "}
                      <span
                        className="underline underline-offset-2"
                        style={{ color: "#ff6b6b" }}
                      >
                        click to upload
                      </span>
                    </p>
                    <p className="text-xs" style={{ color: "rgba(255,255,255,0.25)" }}>
                      PDF, JPG, PNG · Max 10 MB
                    </p>
                  </div>
                )}
              </div>

              {/* ── CTA button ── */}
              <button
                onClick={handleRoast}
                disabled={!isReady || isProcessing}
                className="mt-4 w-full rounded-xl py-4 text-base font-bold tracking-wide transition-all duration-200 flex items-center justify-center gap-2"
                style={{
                  backgroundColor:
                    isReady && !isProcessing ? "#ff6b6b" : "rgba(255,107,107,0.15)",
                  color:
                    isReady && !isProcessing ? "#ffffff" : "rgba(255,255,255,0.25)",
                  cursor: isReady && !isProcessing ? "pointer" : "not-allowed",
                }}
              >
                {isProcessing ? (
                  <>
                    <svg
                      className="animate-spin h-4 w-4 shrink-0"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12" cy="12" r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    {phaseLabel}
                  </>
                ) : (
                  "Roast My Resume 🔥"
                )}
              </button>

              {/* ── Error message ── */}
              {phase === "error" && errorMsg && (
                <div
                  className="mt-4 rounded-xl px-4 py-3 text-sm text-center"
                  style={{
                    backgroundColor: "rgba(255,107,107,0.1)",
                    border: "1px solid rgba(255,107,107,0.3)",
                    color: "#ff6b6b",
                  }}
                >
                  {errorMsg}
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Results card ── */}
        {phase === "done" && result && (
          <div
            className="w-full max-w-2xl rounded-2xl overflow-hidden fade-in-up"
            style={{ backgroundColor: "#ffffff", color: "#1a1a1a" }}
          >
            {/* Card header */}
            <div
              className="px-6 pt-6 pb-4 flex items-center justify-between"
              style={{ borderBottom: "1px solid #f0f0f0" }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="shrink-0">{isPdf ? "📄" : "🖼️"}</span>
                <span
                  className="text-sm font-medium text-zinc-500 truncate"
                  title={selected?.file.name}
                >
                  {selected?.file.name}
                </span>
              </div>
              <span
                className="shrink-0 ml-3 text-xs font-bold px-3 py-1 rounded-full"
                style={{ backgroundColor: "rgba(255,107,107,0.1)", color: "#ff6b6b" }}
              >
                {result.score.overall}/10
              </span>
            </div>

            <div className="px-6 py-6 flex flex-col gap-7">

              {/* The Roast */}
              <div>
                <p className="text-[10px] uppercase tracking-widest font-semibold text-zinc-400 mb-2">
                  The Roast
                </p>
                <p className="text-base font-bold leading-relaxed" style={{ color: "#ff6b6b" }}>
                  &ldquo;{result.roast}&rdquo;
                </p>
              </div>

              {/* Score breakdown */}
              <div>
                <p className="text-[10px] uppercase tracking-widest font-semibold text-zinc-400 mb-4">
                  Score Breakdown
                </p>
                <div className="flex flex-col gap-3">
                  {(Object.entries(result.score.breakdown) as [string, number][]).map(
                    ([key, val]) => <ScoreBar key={key} label={key} value={val} />
                  )}
                </div>
              </div>

              {/* Improvements */}
              <div>
                <p className="text-[10px] uppercase tracking-widest font-semibold text-zinc-400 mb-4">
                  Top 5 Improvements
                </p>
                <div className="flex flex-col gap-3">
                  {result.improvements.map((imp) => (
                    <ImprovementCard key={imp.number} imp={imp} />
                  ))}
                </div>
              </div>

              {/* Vibe */}
              <div
                className="rounded-xl px-5 py-4"
                style={{ backgroundColor: "#f4f4f5" }}
              >
                <p className="text-[10px] uppercase tracking-widest font-semibold text-zinc-400 mb-2">
                  Overall Vibe
                </p>
                <p className="text-sm italic text-zinc-600">
                  &ldquo;{result.vibe}&rdquo;
                </p>
              </div>

              {/* Roast Another */}
              <button
                onClick={clear}
                className="w-full rounded-xl py-3 text-sm font-bold tracking-wide transition-colors"
                style={{ backgroundColor: "#ff6b6b", color: "#ffffff" }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#e85d5d")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#ff6b6b")}
              >
                Roast Another Resume 🔥
              </button>
            </div>
          </div>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="py-5 text-center text-xs" style={{ color: "rgba(255,255,255,0.25)" }}>
        Made with{" "}
        <a
          href="https://claude.ai/code"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 transition-colors"
          style={{ color: "rgba(255,255,255,0.25)" }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "rgba(255,255,255,0.6)")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(255,255,255,0.25)")}
        >
          Claude Code
        </a>
      </footer>
    </div>
  );
}
