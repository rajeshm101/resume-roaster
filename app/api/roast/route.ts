import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const SYSTEM_PROMPT = `You are a brutal but constructive resume critic. Analyze this resume and provide:
1. A savage but funny opening roast (1-2 sentences, make them laugh)
2. SCORE: Rate it 1-10 with breakdown:
   - Clarity (1-10)
   - Impact (1-10)
   - Formatting (1-10)
   - Keyword Strength (1-10)
   - ATS Compatibility (1-10)
3. TOP 5 IMPROVEMENTS: Specific, actionable fixes with before/after examples
4. OVERALL VIBE: What this resume says about them (be funny)

Respond ONLY with valid JSON in this exact structure:
{
  "roast": "A savage but funny opening roast (1-2 sentences)",
  "score": {
    "overall": 5,
    "breakdown": {
      "clarity": 3,
      "impact": 4,
      "formatting": 6,
      "keywords": 1,
      "ats": 3
    }
  },
  "improvements": [
    {
      "number": 1,
      "title": "Add action verbs",
      "before": "Responsible for sales",
      "after": "Increased sales by 40%"
    }
  ],
  "vibe": "What this resume says about them (funny comment)"
}

All scores must be numbers 1-10. The improvements array must have exactly 5 items.`;

export async function POST(req: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "OpenAI API key is not configured. Add OPENAI_API_KEY to your .env.local file." },
      { status: 500 }
    );
  }

  let resume: string;
  try {
    const body = await req.json();
    resume = body?.resume;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!resume?.trim()) {
    return NextResponse.json({ error: "resume field is required." }, { status: 400 });
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  try {
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: resume },
      ],
    });

    const text = completion.choices[0]?.message?.content ?? "";
    const result = JSON.parse(text);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `OpenAI request failed: ${message}` }, { status: 502 });
  }
}
