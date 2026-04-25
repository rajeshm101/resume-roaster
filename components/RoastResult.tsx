"use client";

import { RoastResponse } from "@/types";

interface Props {
  result: RoastResponse;
  onReset: () => void;
}

export function RoastResult({ result, onReset }: Props) {
  const scoreColor =
    result.score >= 8 ? "text-green-600" : result.score >= 5 ? "text-yellow-500" : "text-red-500";

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-700 dark:bg-zinc-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">The Verdict</h2>
          <span className={`text-3xl font-bold ${scoreColor}`}>{result.score}/10</span>
        </div>
        <p className="text-zinc-700 italic dark:text-zinc-300">"{result.roast}"</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950">
          <h3 className="mb-2 text-sm font-semibold text-green-800 dark:text-green-300">
            What's saving you
          </h3>
          <ul className="flex flex-col gap-1">
            {result.highlights.map((h, i) => (
              <li key={i} className="text-sm text-green-700 dark:text-green-400">
                • {h}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
          <h3 className="mb-2 text-sm font-semibold text-red-800 dark:text-red-300">
            Fix these or stay unemployed
          </h3>
          <ul className="flex flex-col gap-1">
            {result.improvements.map((imp, i) => (
              <li key={i} className="text-sm text-red-700 dark:text-red-400">
                • {imp}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <button
        onClick={onReset}
        className="self-center rounded-xl border border-zinc-300 px-6 py-2 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-600 hover:text-zinc-900 dark:border-zinc-600 dark:text-zinc-300 dark:hover:border-zinc-300 dark:hover:text-zinc-100"
      >
        Roast another resume
      </button>
    </div>
  );
}
