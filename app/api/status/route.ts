import { NextResponse } from "next/server";
import { getActiveAiModel, isAiFallbackMode } from "@/lib/ai";
import { isDbFallbackMode } from "@/lib/db";
import type { SystemStatus } from "@/lib/types";

export async function GET() {
  const status: SystemStatus = {
    aiMode: isAiFallbackMode() ? "demo_fallback" : "gemini",
    aiModel: getActiveAiModel(),
    dbMode: isDbFallbackMode() ? "demo_fallback" : "supabase",
  };
  return NextResponse.json(status);
}
