import { NextRequest, NextResponse } from "next/server";
import { getNextAdaptiveQuestion } from "@/lib/ai";
import type { ClinicalMode, ConversationTurn, SocratesData, SupportedLanguage } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      language?: SupportedLanguage;
      clinicalMode?: ClinicalMode;
      chiefComplaintId?: string;
      chiefComplaintText?: string;
      conversation?: ConversationTurn[];
      socratesData?: SocratesData;
      latestPatientAnswer?: string;
    };

    const result = await getNextAdaptiveQuestion({
      language: body.language || "en",
      clinicalMode: body.clinicalMode || "allopathic",
      chiefComplaintId: body.chiefComplaintId || "default",
      chiefComplaintText: body.chiefComplaintText || "General health complaint",
      conversation: body.conversation ?? [],
      socratesData: body.socratesData ?? {},
      latestPatientAnswer: body.latestPatientAnswer,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/ai/question] Error:", error);
    return NextResponse.json({ error: "Failed to generate adaptive clinical question" }, { status: 500 });
  }
}
