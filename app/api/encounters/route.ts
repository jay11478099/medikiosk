import { NextRequest, NextResponse } from "next/server";
import { generateClinicalSummary, getActiveAiModel, isAiFallbackMode } from "@/lib/ai";
import { evaluateRedFlags } from "@/lib/clinical-ontology";
import { createEncounter, isDbFallbackMode, listEncounters, listRedFlagAlerts } from "@/lib/db";
import type {
  ClinicalMode,
  ConversationTurn,
  DashavidhaPariksha,
  DigitizedDocument,
  SocratesData,
  SupportedLanguage,
  TriagePriority,
} from "@/lib/types";

export async function GET() {
  try {
    const [encounters, alerts] = await Promise.all([listEncounters(), listRedFlagAlerts()]);
    return NextResponse.json({
      encounters,
      alerts,
      status: {
        aiMode: isAiFallbackMode() ? "demo_fallback" : "gemini",
        aiModel: getActiveAiModel(),
        dbMode: isDbFallbackMode() ? "demo_fallback" : "supabase",
      },
    });
  } catch (error) {
    console.error("[GET /api/encounters] Error:", error);
    return NextResponse.json({ error: "Failed to fetch OPD queue" }, { status: 500 });
  }
}

interface SubmitEncounterBody {
  patient: {
    abhaId?: string;
    fullName: string;
    age: number;
    gender: "Male" | "Female" | "Other";
    phone?: string;
    preferredLanguage: SupportedLanguage;
    consentClinicalIntake: boolean;
    consentDocumentOcr: boolean;
    consentAbdmSync: boolean;
  };
  clinicalMode: ClinicalMode;
  chiefComplaintId?: string;
  chiefComplaint: string;
  socratesData: SocratesData;
  ayushPariksha?: DashavidhaPariksha | null;
  pastConditions?: string[];
  allergies?: string[];
  currentMedicationsInput?: string;
  familyPersonalNotes?: string;
  conversationLog?: ConversationTurn[];
  documents?: DigitizedDocument[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as SubmitEncounterBody;

    if (!body?.patient?.fullName?.trim()) {
      return NextResponse.json({ error: "Patient full name is required" }, { status: 400 });
    }
    if (!body.chiefComplaint?.trim()) {
      return NextResponse.json({ error: "Chief complaint is required" }, { status: 400 });
    }

    const conversation = body.conversationLog ?? [];
    const documents = body.documents ?? [];
    const socratesData = body.socratesData ?? {};

    const redFlag = evaluateRedFlags(
      [body.chiefComplaint, ...conversation.filter((c) => c.role === "patient").map((c) => c.text)],
      socratesData,
      body.chiefComplaintId
    );

    const { summary, source } = await generateClinicalSummary({
      patientName: body.patient.fullName,
      age: Number(body.patient.age) || 35,
      gender: body.patient.gender || "Other",
      clinicalMode: body.clinicalMode || "allopathic",
      chiefComplaint: body.chiefComplaint,
      socratesData,
      ayushPariksha: body.ayushPariksha,
      pastConditions: body.pastConditions ?? [],
      allergies: body.allergies ?? [],
      currentMedicationsInput: body.currentMedicationsInput,
      familyPersonalNotes: body.familyPersonalNotes,
      conversation,
      documents,
      redFlag,
    });

    const triagePriority: TriagePriority =
      redFlag.severity === "CRITICAL"
        ? "CRITICAL"
        : redFlag.severity === "HIGH"
          ? "URGENT"
          : "ROUTINE";

    const encounter = await createEncounter({
      patient: {
        abhaId: body.patient.abhaId || "",
        fullName: body.patient.fullName,
        age: Number(body.patient.age) || 35,
        gender: body.patient.gender || "Other",
        phone: body.patient.phone,
        preferredLanguage: body.patient.preferredLanguage || "en",
        consentClinicalIntake: Boolean(body.patient.consentClinicalIntake),
        consentDocumentOcr: Boolean(body.patient.consentDocumentOcr),
        consentAbdmSync: Boolean(body.patient.consentAbdmSync),
      },
      clinicalMode: body.clinicalMode || "allopathic",
      chiefComplaint: body.chiefComplaint,
      socratesData,
      ayushPariksha: body.ayushPariksha ?? null,
      conversationLog: conversation,
      clinicalSummary: summary,
      documents,
      isRedFlag: redFlag.isRedFlag,
      triagePriority,
      redFlagReasons: redFlag.reasons,
      redFlagRecommendedAction: redFlag.recommendedAction,
      redFlagKeywords: redFlag.triggeredKeywords,
    });

    return NextResponse.json({ encounter, summarySource: source }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/encounters] Error:", error);
    return NextResponse.json({ error: "Failed to create encounter" }, { status: 500 });
  }
}
