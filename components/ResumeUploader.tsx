"use client";

import { useState, useRef } from "react";
import { RoastSeverity } from "@/types";
import { cn } from "@/lib/utils";

interface Props {
  onSubmit: (resumeText: string, severity: RoastSeverity) => void;
  isLoading: boolean;
}

const severityOptions: { value: RoastSeverity; label: string; description: string }[] = [
  { value: "gentle", label: "Gentle", description: "Kind but honest" },
  { value: "medium", label: "Medium", description: "Brutally balanced" },
  { value: "brutal", label: "Brutal", description: "No survivors" },
];

export function ResumeUploader({ onSubmit, isLoading }: Props) {
  const [resumeText, setResumeText] = useState("");
  const [severity, setSeverity] = useState<RoastSeverity>("medium");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setResumeText(text);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (resumeText.trim()) onSubmit(resumeText, severity);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Paste your resume or upload a .txt file
        </label>
        <textarea
          value={resumeText}
          onChange={(e) => setResumeText(e.target.value)}
          rows={10}
          placeholder="Paste resume text here..."
          className="w-full rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="self-start text-xs text-zinc-500 underline underline-offset-2 hover:text-zinc-800 dark:hover:text-zinc-200"
        >
          Upload .txt file instead
        </button>
        <input ref={fileRef} type="file" accept=".txt" onChange={handleFile} className="hidden" />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Roast severity</label>
        <div className="flex gap-3">
          {severityOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setSeverity(opt.value)}
              className={cn(
                "flex flex-1 flex-col items-center rounded-xl border px-4 py-3 text-sm transition-colors",
                severity === opt.value
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
              )}
            >
              <span className="font-semibold">{opt.label}</span>
              <span className="text-xs opacity-70">{opt.description}</span>
            </button>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={isLoading || !resumeText.trim()}
        className="rounded-xl bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        {isLoading ? "Roasting..." : "Roast My Resume"}
      </button>
    </form>
  );
}
