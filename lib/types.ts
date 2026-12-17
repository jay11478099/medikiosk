export type SupportedLanguage = "en" | "hi" | "gu";
export type ClinicalMode = "allopathic" | "ayush";
export type TriagePriority = "CRITICAL" | "URGENT" | "ROUTINE";
export type EncounterStatus = "waiting" | "in_review" | "accepted" | "rejected";
export type LabStatus = "NORMAL" | "HIGH" | "LOW" | "CRITICAL";

export interface PatientConsent {
  clinicalIntake: boolean;
  documentOcr: boolean;
  abdmSync: boolean;
  timestamp: string;
}

export interface PatientRecord {
  id: string;
  abha_id: string;
  full_name: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  phone?: string;
  preferred_language: SupportedLanguage;
  consent_clinical_intake: boolean;
  consent_document_ocr: boolean;
  consent_abdm_sync: boolean;
  consent_timestamp: string;
  created_at: string;
}

export interface SocratesData {
  site?: string;
  onset?: string;
  character?: string;
  radiation?: string;
  associations?: string;
  timing?: string;
  exacerbatingRelieving?: string;
  severity?: string;
}

export interface DashavidhaPariksha {
  prakriti: string;
  vikriti: string;
  agni: string;
  koshtha: string;
  aharaVihara: string;
  nidra?: string;
  satva?: string;
}

export interface ConversationTurn {
  id: string;
  role: "assistant" | "patient";
  text: string;
  timestamp: string;
  socratesDimension?: keyof SocratesData | "chief_complaint" | "history" | "ayush";
  redFlagTriggered?: boolean;
}

export interface LabValue {
  name: string;
  value: string;
  unit: string;
  referenceRange: string;
  status: LabStatus;
}

export interface ExtractedMedication {
  name: string;
  dosage: string;
  frequency: string;
  duration?: string;
}

export interface DigitizedDocument {
  id: string;
  encounter_id?: string;
  patient_id?: string;
  file_name: string;
  document_type: "lab_report" | "prescription" | "discharge_summary" | "imaging" | "other";
  document_date: string; // YYYY-MM-DD
  source_facility?: string;
  extracted_diagnoses: string[];
  extracted_medications: ExtractedMedication[];
  extracted_labs: LabValue[];
  raw_summary: string;
  has_abnormal_values: boolean;
  extraction_source?: "gemini" | "demo_fallback";
  created_at?: string;
}

export interface ClinicalSummary {
  chiefComplaint: string;
  hpi: string;
  pastMedicalHistory: string[];
  pastSurgicalHistory: string[];
  medicationsAndAllergies: {
    currentMedications: string[];
    allergies: string[];
  };
  familyAndPersonalHistory: string;
  reviewOfSystems: Record<string, string>;
  dashavidhaPariksha?: DashavidhaPariksha;
  clinicalImpression: string;
}

export interface EncounterRecord {
  id: string;
  patient_id: string;
  patient: PatientRecord;
  token_number: string;
  clinical_mode: ClinicalMode;
  status: EncounterStatus;
  triage_priority: TriagePriority;
  is_red_flag: boolean;
  red_flag_reasons: string[];
  chief_complaint: string;
  socrates_data: SocratesData;
  ayush_pariksha?: DashavidhaPariksha | null;
  conversation_log: ConversationTurn[];
  clinical_summary: ClinicalSummary;
  documents: DigitizedDocument[];
  physician_notes?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface RedFlagAlert {
  id: string;
  encounter_id?: string;
  patient_id?: string;
  patient_name: string;
  abha_id: string;
  token_number: string;
  severity: "CRITICAL" | "HIGH";
  triggered_keywords: string[];
  alert_message: string;
  recommended_action: string;
  acknowledged: boolean;
  acknowledged_by?: string | null;
  acknowledged_at?: string | null;
  created_at: string;
}

export interface RedFlagDetectionResult {
  isRedFlag: boolean;
  severity: "CRITICAL" | "HIGH" | "NONE";
  reasons: string[];
  triggeredKeywords: string[];
  alertMessage: string;
  recommendedAction: string;
}

export interface SystemStatus {
  aiMode: "gemini" | "demo_fallback";
  aiModel: string;
  dbMode: "supabase" | "demo_fallback";
}
