import { GoogleGenAI } from "@google/genai";
import {
  evaluateRedFlags,
  getSocratesFlowForComplaint,
  LANGUAGE_META,
} from "./clinical-ontology";
import type {
  ClinicalMode,
  ClinicalSummary,
  ConversationTurn,
  DashavidhaPariksha,
  DigitizedDocument,
  RedFlagDetectionResult,
  SocratesData,
  SupportedLanguage,
} from "./types";

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export function isAiFallbackMode(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return !key || key === "your_gemini_api_key_here";
}

export function getActiveAiModel(): string {
  return DEFAULT_MODEL;
}

/**
 * Helper that calls Gemini using the Interactions API (preferred in @google/genai >= 3.2.0)
 * with safe fallback to models.generateContent for compatibility across SDK builds.
 */
async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Gemini timeout after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function callGeminiStructured<T>(params: {
  prompt: string;
  schema: Record<string, unknown>;
  media?: { base64: string; mimeType: string; kind: "image" | "document" };
  timeoutMs?: number;
}): Promise<T | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return null;
  }

  const timeoutMs = params.timeoutMs ?? (params.media ? 20000 : 14000);

  try {
    const ai = new GoogleGenAI({ apiKey });
    // Prefer Interactions API when available on the SDK client
    const interactionsClient = (
      ai as unknown as {
        interactions?: {
          create: (args: Record<string, unknown>) => Promise<{ output_text?: string | null }>;
        };
      }
    ).interactions;

    if (interactionsClient && typeof interactionsClient.create === "function") {
      const input = params.media
        ? [
            { type: "text", text: params.prompt },
            {
              type: params.media.kind,
              data: params.media.base64,
              mime_type: params.media.mimeType,
            },
          ]
        : params.prompt;

      const interaction = await withTimeout(
        interactionsClient.create({
          model: DEFAULT_MODEL,
          input,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: params.schema,
          },
        }),
        timeoutMs
      );

      if (interaction.output_text) {
        const cleaned = interaction.output_text
          .replace(/^```json\s*/i, "")
          .replace(/```\s*$/, "")
          .trim();
        return JSON.parse(cleaned) as T;
      }
    }

    // Fallback to models.generateContent on older @google/genai builds
    const contents = params.media
      ? [
          {
            role: "user",
            parts: [
              { text: params.prompt },
              {
                inlineData: {
                  data: params.media.base64,
                  mimeType: params.media.mimeType,
                },
              },
            ],
          },
        ]
      : params.prompt;

    const response = await withTimeout(
      ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents,
        config: {
          responseMimeType: "application/json",
        },
      }),
      timeoutMs
    );

    const text = response.text;
    if (!text) return null;
    const cleaned = text.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
    return JSON.parse(cleaned) as T;
  } catch (error) {
    console.warn("[MediKiosk AI] Falling back to clinical ontology engine:", error);
    return null;
  }
}

export interface AdaptiveQuestionResponse {
  nextQuestion: string;
  suggestedChips: string[];
  dimension: keyof SocratesData | "done";
  extractedSocratesUpdate: Partial<SocratesData>;
  redFlag: RedFlagDetectionResult;
  isComplete: boolean;
  source: "gemini" | "demo_fallback";
}

export async function getNextAdaptiveQuestion(input: {
  language: SupportedLanguage;
  clinicalMode: ClinicalMode;
  chiefComplaintId: string;
  chiefComplaintText: string;
  conversation: ConversationTurn[];
  socratesData: SocratesData;
  latestPatientAnswer?: string;
}): Promise<AdaptiveQuestionResponse> {
  const {
    language,
    clinicalMode,
    chiefComplaintId,
    chiefComplaintText,
    conversation,
    socratesData,
    latestPatientAnswer,
  } = input;

  // 1. Always run deterministic safety-first Red-Flag engine immediately
  const allPatientText = [
    chiefComplaintText,
    ...conversation.filter((c) => c.role === "patient").map((c) => c.text),
    latestPatientAnswer || "",
  ];
  const deterministicRedFlag = evaluateRedFlags(allPatientText, socratesData, chiefComplaintId);

  const flow = getSocratesFlowForComplaint(chiefComplaintId);
  const answeredPatientTurns = conversation.filter((c) => c.role === "patient").length;
  const nextIndex = Math.min(answeredPatientTurns, flow.length);
  const isDoneDeterministic = answeredPatientTurns >= flow.length;

  // Build deterministic fallback update
  const fallbackUpdate: Partial<SocratesData> = {};
  if (latestPatientAnswer && answeredPatientTurns > 0) {
    const prevNode = flow[Math.min(answeredPatientTurns - 1, flow.length - 1)];
    if (prevNode) {
      fallbackUpdate[prevNode.dimension] = latestPatientAnswer;
      if (prevNode.dimension === "character" && /arm|jaw|spread|radiat|हाथ|जबड़े|હાથ|જડબા/i.test(latestPatientAnswer)) {
        fallbackUpdate.radiation = latestPatientAnswer;
      }
      if (prevNode.dimension === "severity" && /rest|walk|antacid|warm|आराम|चलने|આરામ/i.test(latestPatientAnswer)) {
        fallbackUpdate.exacerbatingRelieving = latestPatientAnswer;
      }
    }
  }
  if (!socratesData.site && chiefComplaintText) {
    fallbackUpdate.site = chiefComplaintText;
  }

  // 2. Try Gemini API for dynamic contextual follow-up if configured
  // (First click on a standard chief complaint card uses instant localized SOCRATES starter for 0ms responsiveness)
  const isInitialStandardCard =
    answeredPatientTurns <= 1 &&
    Boolean(chiefComplaintId) &&
    chiefComplaintId !== "default" &&
    latestPatientAnswer === chiefComplaintText;

  if (!isAiFallbackMode() && !isDoneDeterministic && !isInitialStandardCard) {
    const langName = LANGUAGE_META[language].label;
    const prompt = `You are MediKiosk, a compassionate, concise Indian hospital OPD intake assistant speaking ${langName}.
Clinical mode: ${clinicalMode === "ayush" ? "AYUSH (Ayurveda + SOCRATES)" : "Allopathic (SOCRATES)"}.
Chief complaint: "${chiefComplaintText}".
Current SOCRATES collected so far: ${JSON.stringify(socratesData)}.
Conversation history: ${JSON.stringify(conversation.slice(-6))}.
Latest patient message: "${latestPatientAnswer || chiefComplaintText}".

Tasks:
1. Extract any SOCRATES clinical details from the latest patient message into extractedSocratesUpdate.
2. Ask ONE short, low-literacy friendly follow-up question in ${langName} targeting the next uncovered SOCRATES dimension (onset, character, radiation, associations, timing, exacerbatingRelieving, severity).
3. Provide 3-4 short tap-friendly answer chips in ${langName}.
4. Flag any red-flag medical emergency (ACS chest pain + dyspnea/sweats/radiation, FAST stroke signs, severe bleeding, airway compromise).
5. If 4 or more patient turns have been answered and core SOCRATES is covered, set isComplete=true.`;

    const aiSchema = {
      type: "object",
      properties: {
        nextQuestion: { type: "string" },
        suggestedChips: { type: "array", items: { type: "string" } },
        dimension: { type: "string" },
        extractedSocratesUpdate: {
          type: "object",
          properties: {
            site: { type: "string" },
            onset: { type: "string" },
            character: { type: "string" },
            radiation: { type: "string" },
            associations: { type: "string" },
            timing: { type: "string" },
            exacerbatingRelieving: { type: "string" },
            severity: { type: "string" },
          },
        },
        aiRedFlagDetected: { type: "boolean" },
        aiRedFlagReason: { type: "string" },
        isComplete: { type: "boolean" },
      },
      required: ["nextQuestion", "suggestedChips", "dimension", "isComplete"],
    };

    const aiResult = await callGeminiStructured<{
      nextQuestion: string;
      suggestedChips: string[];
      dimension: keyof SocratesData | "done";
      extractedSocratesUpdate?: Partial<SocratesData>;
      aiRedFlagDetected?: boolean;
      aiRedFlagReason?: string;
      isComplete: boolean;
    }>({ prompt, schema: aiSchema });

    if (aiResult) {
      const mergedRedFlag: RedFlagDetectionResult = deterministicRedFlag.isRedFlag
        ? deterministicRedFlag
        : aiResult.aiRedFlagDetected
          ? {
              isRedFlag: true,
              severity: "CRITICAL",
              reasons: [aiResult.aiRedFlagReason || "AI Triage flagged emergency warning symptoms"],
              triggeredKeywords: ["ai-triage-escalation"],
              alertMessage: aiResult.aiRedFlagReason || "Urgent warning signs detected during intake.",
              recommendedAction: "Immediate nursing triage assessment and vital signs check.",
            }
          : deterministicRedFlag;

      return {
        nextQuestion: aiResult.nextQuestion,
        suggestedChips: aiResult.suggestedChips?.slice(0, 4) ?? [],
        dimension: aiResult.isComplete ? "done" : aiResult.dimension,
        extractedSocratesUpdate: {
          ...fallbackUpdate,
          ...(aiResult.extractedSocratesUpdate ?? {}),
        },
        redFlag: mergedRedFlag,
        isComplete: aiResult.isComplete,
        source: "gemini",
      };
    }
  }

  // 3. Deterministic Adaptive Clinical Ontology Fallback
  if (isDoneDeterministic) {
    const completionMsg: Record<SupportedLanguage, string> = {
      en: "Thank you! I have captured your detailed symptom history. You can review past conditions below or proceed to upload prescriptions and lab reports.",
      hi: "धन्यवाद! मैंने आपके लक्षणों का पूरा विवरण दर्ज कर लिया है। कृपया नीचे पुरानी बीमारियाँ चुनें या रिपोर्ट स्कैन करने के लिए आगे बढ़ें।",
      gu: "આભાર! તમારા લક્ષણોની સંપૂર્ણ વિગતો નોંધાઈ ગઈ છે. નીચે જૂની બીમારીઓ પસંદ કરો અથવા રિપોર્ટ અપલોડ કરવા આગળ વધો.",
    };
    return {
      nextQuestion: completionMsg[language],
      suggestedChips: [],
      dimension: "done",
      extractedSocratesUpdate: fallbackUpdate,
      redFlag: deterministicRedFlag,
      isComplete: true,
      source: "demo_fallback",
    };
  }

  const nextNode = flow[nextIndex];
  return {
    nextQuestion: nextNode.question[language],
    suggestedChips: nextNode.chips[language],
    dimension: nextNode.dimension,
    extractedSocratesUpdate: fallbackUpdate,
    redFlag: deterministicRedFlag,
    isComplete: false,
    source: "demo_fallback",
  };
}

/**
 * Medical Document OCR & Structured Extraction (Gemini Vision / Fallback Mock)
 */
export async function extractMedicalDocument(input: {
  fileName: string;
  mimeType?: string;
  base64Data?: string;
  samplePreset?: "lab_report" | "prescription";
}): Promise<DigitizedDocument> {
  const { fileName, mimeType, base64Data, samplePreset } = input;

  // Live Gemini Vision / Document extraction if API key & real file provided
  if (!isAiFallbackMode() && base64Data && mimeType) {
    const isPdf = mimeType === "application/pdf";
    const prompt = `You are a clinical medical document digitization engine for Indian hospital OPDs.
Extract structured clinical data from this uploaded medical document (${fileName}).
Return strict JSON containing:
- document_type: "lab_report" | "prescription" | "discharge_summary" | "imaging" | "other"
- document_date: ISO YYYY-MM-DD (if missing, use today's date 2026-12-17)
- source_facility: hospital, clinic, or diagnostic lab name
- extracted_diagnoses: array of diagnosis strings
- extracted_medications: array of { name, dosage, frequency, duration }
- extracted_labs: array of { name, value, unit, referenceRange, status } where status is "NORMAL" | "HIGH" | "LOW" | "CRITICAL"
- raw_summary: 1-2 sentence physician-ready clinical takeaway highlighting any abnormal values.`;

    const ocrSchema = {
      type: "object",
      properties: {
        document_type: { type: "string" },
        document_date: { type: "string" },
        source_facility: { type: "string" },
        extracted_diagnoses: { type: "array", items: { type: "string" } },
        extracted_medications: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              dosage: { type: "string" },
              frequency: { type: "string" },
              duration: { type: "string" },
            },
            required: ["name", "dosage", "frequency"],
          },
        },
        extracted_labs: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              value: { type: "string" },
              unit: { type: "string" },
              referenceRange: { type: "string" },
              status: { type: "string" },
            },
            required: ["name", "value", "unit", "referenceRange", "status"],
          },
        },
        raw_summary: { type: "string" },
      },
      required: ["document_type", "document_date", "raw_summary"],
    };

    const aiExtracted = await callGeminiStructured<{
      document_type: DigitizedDocument["document_type"];
      document_date: string;
      source_facility?: string;
      extracted_diagnoses?: string[];
      extracted_medications?: DigitizedDocument["extracted_medications"];
      extracted_labs?: DigitizedDocument["extracted_labs"];
      raw_summary: string;
    }>({
      prompt,
      schema: ocrSchema,
      media: {
        base64: base64Data,
        mimeType,
        kind: isPdf ? "document" : "image",
      },
    });

    if (aiExtracted) {
      const labs = aiExtracted.extracted_labs ?? [];
      return {
        id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file_name: fileName,
        document_type: aiExtracted.document_type || "other",
        document_date: aiExtracted.document_date || new Date().toISOString().slice(0, 10),
        source_facility: aiExtracted.source_facility || "Uploaded Patient Record",
        extracted_diagnoses: aiExtracted.extracted_diagnoses ?? [],
        extracted_medications: aiExtracted.extracted_medications ?? [],
        extracted_labs: labs,
        raw_summary: aiExtracted.raw_summary,
        has_abnormal_values: labs.some((l) => l.status !== "NORMAL"),
        extraction_source: "gemini",
        created_at: new Date().toISOString(),
      };
    }
  }

  // Realistic Clinical Demo Fallback OCR Extraction
  const lowerName = fileName.toLowerCase();
  const isPrescription =
    samplePreset === "prescription" || /rx|prescrip|med|opd_slip/.test(lowerName);

  if (isPrescription) {
    return {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file_name: fileName || "opd_prescription_oct2026.jpg",
      document_type: "prescription",
      document_date: "2026-10-22",
      source_facility: "City Multispeciality OPD, Pune",
      extracted_diagnoses: ["Essential Hypertension", "Type 2 Diabetes Mellitus"],
      extracted_medications: [
        { name: "Tab. Telmisartan", dosage: "40 mg", frequency: "1-0-0 (Morning)", duration: "30 days" },
        { name: "Tab. Metformin SR", dosage: "500 mg", frequency: "1-0-1 (After meals)", duration: "30 days" },
        { name: "Tab. Atorvastatin", dosage: "10 mg", frequency: "0-0-1 (Bedtime)", duration: "30 days" },
        { name: "Tab. Pantoprazole", dosage: "40 mg", frequency: "1-0-0 (Before breakfast)", duration: "14 days" },
      ],
      extracted_labs: [],
      raw_summary:
        "Prior OPD prescription confirming antihypertensive, oral hypoglycemic, and statin therapy for chronic HTN & T2DM.",
      has_abnormal_values: false,
      extraction_source: "demo_fallback",
      created_at: new Date().toISOString(),
    };
  }

  return {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    file_name: fileName || "comprehensive_metabolic_cbc_dec2026.pdf",
    document_type: "lab_report",
    document_date: "2026-12-08",
    source_facility: "Metropolis Healthcare Labs",
    extracted_diagnoses: ["Poor Glycemic Control", "Mild Anemia", "Dyslipidemia"],
    extracted_medications: [],
    extracted_labs: [
      {
        name: "HbA1c (Glycated Hemoglobin)",
        value: "8.2",
        unit: "%",
        referenceRange: "4.0 - 5.6 %",
        status: "HIGH",
      },
      {
        name: "Fasting Plasma Glucose",
        value: "176",
        unit: "mg/dL",
        referenceRange: "70 - 100 mg/dL",
        status: "HIGH",
      },
      {
        name: "Hemoglobin (Hb)",
        value: "10.4",
        unit: "g/dL",
        referenceRange: "12.0 - 16.0 g/dL",
        status: "LOW",
      },
      {
        name: "LDL Cholesterol",
        value: "154",
        unit: "mg/dL",
        referenceRange: "< 100 mg/dL",
        status: "HIGH",
      },
      {
        name: "Serum Creatinine",
        value: "0.94",
        unit: "mg/dL",
        referenceRange: "0.7 - 1.3 mg/dL",
        status: "NORMAL",
      },
    ],
    raw_summary:
      "3 abnormal markers detected: elevated HbA1c (8.2%), Fasting Glucose (176 mg/dL), LDL (154 mg/dL), and mild anemia (Hb 10.4 g/dL). Renal function normal.",
    has_abnormal_values: true,
    extraction_source: "demo_fallback",
    created_at: new Date().toISOString(),
  };
}

/**
 * Generates the Physician-Ready Structured Clinical Summary JSON
 */
export async function generateClinicalSummary(input: {
  patientName: string;
  age: number;
  gender: string;
  clinicalMode: ClinicalMode;
  chiefComplaint: string;
  socratesData: SocratesData;
  ayushPariksha?: DashavidhaPariksha | null;
  pastConditions: string[];
  allergies: string[];
  currentMedicationsInput?: string;
  familyPersonalNotes?: string;
  conversation: ConversationTurn[];
  documents: DigitizedDocument[];
  redFlag: RedFlagDetectionResult;
}): Promise<{ summary: ClinicalSummary; source: "gemini" | "demo_fallback" }> {
  const {
    age,
    gender,
    clinicalMode,
    chiefComplaint,
    socratesData,
    ayushPariksha,
    pastConditions,
    allergies,
    currentMedicationsInput,
    familyPersonalNotes,
    conversation,
    documents,
    redFlag,
  } = input;

  const docMeds = documents.flatMap((d) =>
    d.extracted_medications.map((m) => `${m.name} ${m.dosage} (${m.frequency})`)
  );
  const enteredMeds = (currentMedicationsInput || "")
    .split(/[,;\n]+/)
    .map((m) => m.trim())
    .filter(Boolean);
  const allMeds = Array.from(new Set([...enteredMeds, ...docMeds]));

  if (!isAiFallbackMode()) {
    const prompt = `You are a senior Indian hospital OPD physician assistant drafting a concise, structured, physician-ready clinical intake summary in English (even if the patient spoke Hindi or Gujarati).
Patient: ${age}yo ${gender}. Mode: ${clinicalMode.toUpperCase()}.
Chief Complaint: ${chiefComplaint}
SOCRATES Data: ${JSON.stringify(socratesData)}
AYUSH Dashavidha Pariksha: ${JSON.stringify(ayushPariksha || null)}
Past Conditions: ${JSON.stringify(pastConditions)}
Allergies: ${JSON.stringify(allergies)}
Medications: ${JSON.stringify(allMeds)}
Family/Personal Notes: ${familyPersonalNotes || "None provided"}
Conversation Log: ${JSON.stringify(conversation)}
Uploaded Documents Summary: ${JSON.stringify(documents.map((d) => ({ date: d.document_date, type: d.document_type, summary: d.raw_summary, abnormalLabs: d.extracted_labs.filter((l) => l.status !== "NORMAL") })))}
Red-Flag Triage Status: ${JSON.stringify(redFlag)}

Return strict JSON matching the schema. Keep HPI crisp (2-4 clinical sentences).`;

    const summarySchema = {
      type: "object",
      properties: {
        chiefComplaint: { type: "string" },
        hpi: { type: "string" },
        pastMedicalHistory: { type: "array", items: { type: "string" } },
        pastSurgicalHistory: { type: "array", items: { type: "string" } },
        medicationsAndAllergies: {
          type: "object",
          properties: {
            currentMedications: { type: "array", items: { type: "string" } },
            allergies: { type: "array", items: { type: "string" } },
          },
          required: ["currentMedications", "allergies"],
        },
        familyAndPersonalHistory: { type: "string" },
        reviewOfSystems: {
          type: "object",
          properties: {
            Cardiovascular: { type: "string" },
            Respiratory: { type: "string" },
            Gastrointestinal: { type: "string" },
            Neurological: { type: "string" },
            Musculoskeletal: { type: "string" },
            General: { type: "string" },
          },
        },
        clinicalImpression: { type: "string" },
      },
      required: [
        "chiefComplaint",
        "hpi",
        "pastMedicalHistory",
        "medicationsAndAllergies",
        "familyAndPersonalHistory",
        "reviewOfSystems",
        "clinicalImpression",
      ],
    };

    const aiSummary = await callGeminiStructured<ClinicalSummary>({
      prompt,
      schema: summarySchema,
    });

    if (aiSummary) {
      return {
        summary: {
          ...aiSummary,
          pastSurgicalHistory: aiSummary.pastSurgicalHistory ?? ["None reported"],
          dashavidhaPariksha: clinicalMode === "ayush" && ayushPariksha ? ayushPariksha : undefined,
        },
        source: "gemini",
      };
    }
  }

  // High-quality Deterministic Clinical Summary Fallback
  const genderCode = gender === "Male" ? "M" : gender === "Female" ? "F" : "NB";
  const onsetText = socratesData.onset ? `beginning ${socratesData.onset.toLowerCase()}` : "of recent onset";
  const charText = socratesData.character ? `Described as ${socratesData.character.toLowerCase()}.` : "";
  const assocText = socratesData.associations
    ? `Associated with: ${socratesData.associations}.`
    : "No major systemic red-flag associations reported.";
  const sevText = socratesData.severity ? `Severity & modifiers: ${socratesData.severity}.` : "";

  const abnormalLabs = documents.flatMap((d) =>
    d.extracted_labs
      .filter((l) => l.status !== "NORMAL")
      .map((l) => `${l.name} ${l.value} ${l.unit} (${l.status})`)
  );

  const filteredPast = pastConditions.filter((c) => c !== "None");
  const filteredAllergies = allergies.length > 0 ? allergies : ["No Known Allergies (NKDA)"];

  const summary: ClinicalSummary = {
    chiefComplaint: `${age}${genderCode} presenting with ${chiefComplaint}${socratesData.severity ? ` (${socratesData.severity})` : ""}.`,
    hpi: `${age}-year-old ${gender.toLowerCase()} patient presents to ${clinicalMode === "ayush" ? "AYUSH" : "Allopathic"} OPD with ${chiefComplaint.toLowerCase()}, ${onsetText}. ${charText} ${assocText} ${sevText}${
      abnormalLabs.length > 0 ? ` Prior uploaded labs show abnormal values: ${abnormalLabs.join(", ")}.` : ""
    }`.trim(),
    pastMedicalHistory: filteredPast.length > 0 ? filteredPast : ["No significant chronic medical history reported"],
    pastSurgicalHistory: ["No prior surgeries reported at intake"],
    medicationsAndAllergies: {
      currentMedications: allMeds.length > 0 ? allMeds : ["No active medications reported"],
      allergies: filteredAllergies,
    },
    familyAndPersonalHistory:
      familyPersonalNotes?.trim() ||
      (clinicalMode === "ayush" && ayushPariksha
        ? `Ahara-Vihara: ${ayushPariksha.aharaVihara}. Bowel pattern: ${ayushPariksha.koshtha}.`
        : "No acute hereditary red flags volunteered; lifestyle review recommended during consultation."),
    reviewOfSystems: {
      General: redFlag.isRedFlag ? "Acute distress / red-flag warning signs present" : "Alert, comfortable at kiosk",
      Cardiovascular: /chest|heart|sweat|arm/i.test(`${chiefComplaint} ${socratesData.associations || ""}`)
        ? `Positive for ${chiefComplaint}; requires immediate cardiac evaluation`
        : "Denies chest tightness or palpitations",
      Respiratory: /breath|cough|dyspnea|सांस|શ્વાસ/i.test(`${chiefComplaint} ${socratesData.associations || ""}`)
        ? "Positive for respiratory symptoms / dyspnea"
        : "Denies acute shortness of breath",
      Neurological: /headache|dizz|weak|numb|droop|slur/i.test(`${chiefComplaint} ${socratesData.associations || ""}`)
        ? "Positive for neurological symptoms; focal exam indicated"
        : "Alert, oriented; denies syncope or focal deficits",
      Musculoskeletal: /joint|knee|back|stiff/i.test(chiefComplaint)
        ? "Positive for localized musculoskeletal ache/stiffness"
        : "No acute joint swelling reported",
    },
    dashavidhaPariksha: clinicalMode === "ayush" && ayushPariksha ? ayushPariksha : undefined,
    clinicalImpression: redFlag.isRedFlag
      ? `RED FLAG PRIORITY (${redFlag.severity}): ${redFlag.alertMessage}. Recommended Action: ${redFlag.recommendedAction}`
      : clinicalMode === "ayush"
        ? `AYUSH Assessment Draft: ${ayushPariksha?.vikriti || "Dosha imbalance"} with ${ayushPariksha?.agni || "Agni variation"}. Correlate with Nadi Pariksha and clinical examination.`
        : `Working Intake Impression: ${chiefComplaint} requiring focused OPD physical examination${
            abnormalLabs.length > 0 ? " and review of out-of-range prior lab markers." : "."
          }`,
  };

  return { summary, source: "demo_fallback" };
}
