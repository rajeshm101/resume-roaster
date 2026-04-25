import { NextRequest, NextResponse } from "next/server";
import { roastResume } from "@/lib/roast";
import { RoastRequest } from "@/types";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as RoastRequest;

  if (!body.resumeText?.trim()) {
    return NextResponse.json({ error: "Resume text is required" }, { status: 400 });
  }

  if (!["gentle", "medium", "brutal"].includes(body.severity)) {
    return NextResponse.json({ error: "Invalid severity" }, { status: 400 });
  }

  const result = await roastResume(body);
  return NextResponse.json(result);
}
