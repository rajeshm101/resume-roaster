"use client";

import { useState } from "react";
import { ResumeUploader } from "@/components/ResumeUploader";
import { RoastResult } from "@/components/RoastResult";
import { RoastResponse, RoastSeverity } from "@/types";

export default function Home() {
  const [result, setResult] = useState<RoastResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (resumeText: string, severity: RoastSeverity) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/roast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, severity }),
      });
      if (!res.ok) throw new Error("Roast failed. The AI might be too disgusted to respond.");
      const data = (await res.json()) as RoastResponse;
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-16 dark:bg-zinc-950">
      <div className="mx-auto max-w-2xl">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Resume Roast
          </h1>
          <p className="mt-3 text-zinc-500 dark:text-zinc-400">
            Get brutally honest AI feedback on your resume. It's going to sting.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
            {error}
          </div>
        )}

        {result ? (
          <RoastResult result={result} onReset={() => setResult(null)} />
        ) : (
          <ResumeUploader onSubmit={handleSubmit} isLoading={isLoading} />
        )}
      </div>
    </main>
  );
}
