export type RoastSeverity = "gentle" | "medium" | "brutal";

export interface RoastRequest {
  resumeText: string;
  severity: RoastSeverity;
}

export interface RoastResponse {
  roast: string;
  score: number; // 1–10, 10 = flawless
  highlights: string[];
  improvements: string[];
}
