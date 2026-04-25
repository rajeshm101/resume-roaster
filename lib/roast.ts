import Anthropic from "@anthropic-ai/sdk";
import { RoastRequest, RoastResponse, RoastSeverity } from "@/types";

const client = new Anthropic();

const severityInstructions: Record<RoastSeverity, string> = {
  gentle: "Be gently humorous and constructive. Soften the criticism with encouragement.",
  medium: "Be moderately savage. Mix brutal honesty with wit. Don't hold back but don't be cruel.",
  brutal: "Be absolutely ruthless. Roast this resume like a seasoned stand-up comedian who is also a hiring manager. No mercy.",
};

export async function roastResume(req: RoastRequest): Promise<RoastResponse> {
  const { resumeText, severity } = req;

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: `You are a brutally honest career coach and comedian who roasts resumes. ${severityInstructions[severity]}

Always respond with valid JSON matching this structure:
{
  "roast": "a witty, pointed roast of the resume (2–4 sentences)",
  "score": <number 1-10>,
  "highlights": ["thing that's actually good", ...],
  "improvements": ["specific actionable improvement", ...]
}`,
    messages: [
      {
        role: "user",
        content: `Roast this resume:\n\n${resumeText}`,
      },
    ],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";
  return JSON.parse(text) as RoastResponse;
}
