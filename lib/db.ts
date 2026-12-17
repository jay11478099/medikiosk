import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  ClinicalMode,
  ClinicalSummary,
  ConversationTurn,
  DashavidhaPariksha,
  DigitizedDocument,
  EncounterRecord,
  EncounterStatus,
  PatientRecord,
  RedFlagAlert,
  SocratesData,
  SupportedLanguage,
  TriagePriority,
} from "./types";

let cachedSupabase: SupabaseClient | null | undefined;

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedSupabase !== undefined) return cachedSupabase;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key || url.includes("your-project") || key.includes("your-anon-key")) {
    cachedSupabase = null;
    return null;
  }
  cachedSupabase = createClient(url, key);
  return cachedSupabase;
}

export function isDbFallbackMode(): boolean {
  return getSupabaseClient() === null;
}

// =============================================================================
// Pre-seeded In-Memory Store (persists across HMR in dev via globalThis)
// Contains 1 Red-Flag Emergency patient + 2 Normal OPD patients (Allopathic + AYUSH)
// =============================================================================

interface MemoryStore {
  encounters: EncounterRecord[];
  alerts: RedFlagAlert[];
  opdSequence: number;
  erSequence: number;
}

function createSeedStore(): MemoryStore {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

  const patient1: PatientRecord = {
    id: "11111111-1111-4111-8111-111111111101",
    abha_id: "27-4819-6203-1148",
    full_name: "Rajeshbhai Patel",
    age: 58,
    gender: "Male",
    phone: "+91 98250 41290",
    preferred_language: "gu",
    consent_clinical_intake: true,
    consent_document_ocr: true,
    consent_abdm_sync: true,
    consent_timestamp: minsAgo(14),
    created_at: minsAgo(14),
  };

  const patient2: PatientRecord = {
    id: "11111111-1111-4111-8111-111111111102",
    abha_id: "14-9032-7741-5520",
    full_name: "Sunita Devi Sharma",
    age: 34,
    gender: "Female",
    phone: "+91 98114 77231",
    preferred_language: "hi",
    consent_clinical_intake: true,
    consent_document_ocr: true,
    consent_abdm_sync: true,
    consent_timestamp: minsAgo(26),
    created_at: minsAgo(26),
  };

  const patient3: PatientRecord = {
    id: "11111111-1111-4111-8111-111111111103",
    abha_id: "33-5120-8894-6302",
    full_name: "Meenakshi Iyer",
    age: 51,
    gender: "Female",
    phone: "+91 98402 65120",
    preferred_language: "en",
    consent_clinical_intake: true,
    consent_document_ocr: true,
    consent_abdm_sync: true,
    consent_timestamp: minsAgo(19),
    created_at: minsAgo(19),
  };

  const encounters: EncounterRecord[] = [
    {
      id: "22222222-2222-4222-8222-222222222201",
      patient_id: patient1.id,
      patient: patient1,
      token_number: "ER-001",
      clinical_mode: "allopathic",
      status: "waiting",
      triage_priority: "CRITICAL",
      is_red_flag: true,
      red_flag_reasons: [
        "Suspected Acute Coronary Syndrome: Crushing chest pain with dyspnea",
        "Radiation to left arm & lower jaw",
        "Diaphoresis (cold sweats)",
      ],
      chief_complaint: "Severe central chest tightness with shortness of breath for 45 minutes",
      socrates_data: {
        site: "Central retrosternal chest",
        onset: "Sudden onset 45 minutes ago while walking to OPD",
        character: "Heavy crushing / squeezing pressure",
        radiation: "Radiating to left arm and lower jaw",
        associations: "Shortness of breath, cold sweats, mild nausea",
        timing: "Constant, progressively worsening",
        exacerbatingRelieving: "Worse with minimal exertion, not relieved by rest",
        severity: "9/10",
      },
      ayush_pariksha: null,
      conversation_log: [
        {
          id: "t1",
          role: "patient",
          text: "છાતીમાં ભારે દબાણ અને શ્વાસ લેવામાં તકલીફ છે (Heavy chest pressure & shortness of breath)",
          timestamp: minsAgo(13),
          socratesDimension: "chief_complaint",
          redFlagTriggered: true,
        },
        {
          id: "t2",
          role: "patient",
          text: "Sudden (< 1 hour ago), radiates to left arm & jaw with cold sweats, severity 9/10",
          timestamp: minsAgo(12),
          socratesDimension: "associations",
          redFlagTriggered: true,
        },
      ],
      clinical_summary: {
        chiefComplaint:
          "58M presenting with acute severe retrosternal crushing chest pain (9/10) for 45 minutes with dyspnea and diaphoresis.",
        hpi: "Patient reports sudden-onset heavy central chest pressure starting 45 minutes prior to kiosk intake. Pain radiates to the left arm and jaw, is accompanied by breathlessness and profuse cold sweating, and did not resolve with rest. High clinical suspicion for Acute Coronary Syndrome (ACS); immediate ECG and cardiac troponin evaluation warranted.",
        pastMedicalHistory: ["Type 2 Diabetes Mellitus (9 years)", "Essential Hypertension (6 years)", "Dyslipidemia"],
        pastSurgicalHistory: ["No prior cardiac or major surgeries"],
        medicationsAndAllergies: {
          currentMedications: [
            "Metformin 500mg BD",
            "Telmisartan 40mg OD",
            "Atorvastatin 20mg HS (irregular adherence)",
          ],
          allergies: ["Penicillin (skin rash)"],
        },
        familyAndPersonalHistory:
          "Father had myocardial infarction at age 61. Former smoker (quit 3 years ago), vegetarian diet, sedentary desk work.",
        reviewOfSystems: {
          Cardiovascular: "Positive for crushing chest pain, radiation to left arm, diaphoresis",
          Respiratory: "Positive for acute shortness of breath; no cough or fever",
          Gastrointestinal: "Mild nausea, no vomiting or epigastric burning",
          Neurological: "Alert and oriented; mild lightheadedness, no focal deficit",
        },
        clinicalImpression:
          "RED FLAG: Suspected Acute Coronary Syndrome / Unstable Angina. Escalate immediately to Emergency Triage Bay for STAT 12-lead ECG, vitals, and cardiology review.",
      },
      documents: [
        {
          id: "33333333-3333-4333-8333-333333333301",
          encounter_id: "22222222-2222-4222-8222-222222222201",
          patient_id: patient1.id,
          file_name: "sterling_lipid_hba1c_nov2026.pdf",
          document_type: "lab_report",
          document_date: "2026-11-12",
          source_facility: "Sterling Diagnostics, Ahmedabad",
          extracted_diagnoses: ["Uncontrolled Type 2 Diabetes Mellitus", "Hypercholesterolemia"],
          extracted_medications: [],
          extracted_labs: [
            { name: "HbA1c", value: "8.4", unit: "%", referenceRange: "4.0 - 5.6 %", status: "HIGH" },
            { name: "LDL Cholesterol", value: "168", unit: "mg/dL", referenceRange: "< 100 mg/dL", status: "HIGH" },
            { name: "Fasting Blood Glucose", value: "192", unit: "mg/dL", referenceRange: "70 - 100 mg/dL", status: "HIGH" },
            { name: "Serum Creatinine", value: "1.0", unit: "mg/dL", referenceRange: "0.7 - 1.3 mg/dL", status: "NORMAL" },
          ],
          raw_summary:
            "Elevated HbA1c (8.4%), Fasting Glucose (192 mg/dL), and LDL Cholesterol (168 mg/dL) indicating elevated cardiovascular risk.",
          has_abnormal_values: true,
          extraction_source: "demo_fallback",
          created_at: minsAgo(12),
        },
      ],
      physician_notes: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: minsAgo(12),
      updated_at: minsAgo(12),
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      patient_id: patient2.id,
      patient: patient2,
      token_number: "OPD-102",
      clinical_mode: "allopathic",
      status: "waiting",
      triage_priority: "ROUTINE",
      is_red_flag: false,
      red_flag_reasons: [],
      chief_complaint: "Recurrent throbbing right-sided headache with fatigue for 3 weeks",
      socrates_data: {
        site: "Right temporal and periorbital region",
        onset: "Gradual episodes over the past 3 weeks, 2-3 times/week",
        character: "Throbbing / pulsating",
        radiation: "No radiation to neck or jaw",
        associations: "Mild photophobia, generalized fatigue; no fever, vision loss, or limb weakness",
        timing: "Lasts 4-6 hours, typically afternoons",
        exacerbatingRelieving:
          "Worse with bright sunlight & skipped meals; partially relieved by rest in dark room and paracetamol",
        severity: "6/10",
      },
      ayush_pariksha: null,
      conversation_log: [
        {
          id: "t3",
          role: "patient",
          text: "पिछले 3 हफ्ते से दाहिनी तरफ तेज सिरदर्द और थकान रहती है",
          timestamp: minsAgo(25),
          socratesDimension: "chief_complaint",
        },
      ],
      clinical_summary: {
        chiefComplaint: "34F presenting with recurrent right-sided throbbing headaches (6/10) and fatigue for 3 weeks.",
        hpi: "Patient describes 2-3 weekly episodes of unilateral right temporal throbbing headaches lasting 4-6 hours, triggered by sunlight and fasting, with mild photophobia. Denies thunderclap onset, fever, neck stiffness, diplopia, or focal neurological deficits. Also notes generalized tiredness correlating with low hemoglobin on recent CBC.",
        pastMedicalHistory: ["Iron-deficiency anemia (diagnosed 4 months ago)", "Episodic migraine without aura"],
        pastSurgicalHistory: ["Lower segment cesarean section (2019)"],
        medicationsAndAllergies: {
          currentMedications: [
            "Ferrous Ascorbate + Folic Acid OD (stopped 1 month ago due to gastric upset)",
            "Paracetamol 500mg SOS",
          ],
          allergies: ["No known drug allergies (NKDA)"],
        },
        familyAndPersonalHistory:
          "Mother has history of migraine. Non-smoker, vegetarian diet, adequate sleep (6-7 hours).",
        reviewOfSystems: {
          Neurological:
            "Positive for unilateral throbbing headache, mild photophobia; negative for syncope, weakness, or slurred speech",
          Hematologic: "Fatigue and exertional tiredness; mild pallor noted previously",
          Gastrointestinal: "Mild dyspepsia with oral iron tablets",
          General: "Afebrile, stable weight",
        },
        clinicalImpression:
          "Likely episodic migraine without aura compounded by persistent iron-deficiency anemia (Hb 9.6 g/dL). Consider migraine abortive therapy and better-tolerated iron formulation.",
      },
      documents: [
        {
          id: "33333333-3333-4333-8333-333333333302",
          encounter_id: "22222222-2222-4222-8222-222222222202",
          patient_id: patient2.id,
          file_name: "lal_pathlabs_cbc_ferritin_dec2026.jpg",
          document_type: "lab_report",
          document_date: "2026-12-04",
          source_facility: "Dr. Lal PathLabs, New Delhi",
          extracted_diagnoses: ["Microcytic Hypochromic Anemia"],
          extracted_medications: [],
          extracted_labs: [
            { name: "Hemoglobin (Hb)", value: "9.6", unit: "g/dL", referenceRange: "12.0 - 15.5 g/dL", status: "LOW" },
            { name: "Serum Ferritin", value: "11", unit: "ng/mL", referenceRange: "15 - 150 ng/mL", status: "LOW" },
            { name: "MCV", value: "74", unit: "fL", referenceRange: "80 - 100 fL", status: "LOW" },
            { name: "TSH", value: "2.4", unit: "mIU/L", referenceRange: "0.4 - 4.5 mIU/L", status: "NORMAL" },
          ],
          raw_summary:
            "Low Hemoglobin (9.6 g/dL), Ferritin (11 ng/mL), and MCV (74 fL) consistent with iron-deficiency anemia. Thyroid profile normal.",
          has_abnormal_values: true,
          extraction_source: "demo_fallback",
          created_at: minsAgo(24),
        },
        {
          id: "33333333-3333-4333-8333-333333333309",
          encounter_id: "22222222-2222-4222-8222-222222222202",
          patient_id: patient2.id,
          file_name: "old_gynae_prescription_aug2026.jpg",
          document_type: "prescription",
          document_date: "2026-08-19",
          source_facility: "Safdarjung OPD Clinic",
          extracted_diagnoses: ["Nutritional Iron Deficiency Anemia"],
          extracted_medications: [
            { name: "Tab. Ferrous Ascorbate + Folic Acid", dosage: "100mg / 1.5mg", frequency: "OD after lunch", duration: "60 days" },
            { name: "Tab. Naproxen", dosage: "500 mg", frequency: "SOS for headache", duration: "10 tabs" },
          ],
          extracted_labs: [],
          raw_summary: "Prior iron supplementation and SOS migraine analgesia prescribed in August 2026.",
          has_abnormal_values: false,
          extraction_source: "demo_fallback",
          created_at: minsAgo(24),
        },
      ],
      physician_notes: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: minsAgo(24),
      updated_at: minsAgo(24),
    },
    {
      id: "22222222-2222-4222-8222-222222222203",
      patient_id: patient3.id,
      patient: patient3,
      token_number: "OPD-103",
      clinical_mode: "ayush",
      status: "waiting",
      triage_priority: "ROUTINE",
      is_red_flag: false,
      red_flag_reasons: [],
      chief_complaint: "Bilateral knee stiffness, morning joint ache, and bloating for 2 months",
      socrates_data: {
        site: "Bilateral knee joints (right > left)",
        onset: "Insidious onset over 2 months",
        character: "Dull aching with crepitus and morning stiffness (~20 min)",
        radiation: "Localized to knees",
        associations: "Post-meal heaviness, mild bloating, disturbed sleep",
        timing: "Worse early morning and in cold damp weather",
        exacerbatingRelieving: "Worse climbing stairs; relieved by warm sesame oil fomentation",
        severity: "5/10",
      },
      ayush_pariksha: {
        prakriti: "Vata-Kapha",
        vikriti: "Vata-pradhana Kapha anubandha (Sandhigata Vata + Ama signs)",
        agni: "Vishamagni / Mandagni (irregular appetite, post-prandial bloating)",
        koshtha: "Krura Koshtha (tendency towards hard stools / occasional constipation)",
        aharaVihara: "Prefers cold/dry snacks, irregular lunch timings, late bedtime (11:30 PM), low daily walking",
      },
      conversation_log: [
        {
          id: "t4",
          role: "patient",
          text: "Both knees feel stiff every morning for 2 months, and I feel bloated after meals.",
          timestamp: minsAgo(18),
          socratesDimension: "chief_complaint",
        },
      ],
      clinical_summary: {
        chiefComplaint:
          "51F presenting to AYUSH OPD with bilateral knee pain/stiffness (5/10) and digestive sluggishness for 2 months.",
        hpi: "Gradual onset bilateral knee ache with mild crepitus and 20-minute morning stiffness, aggravated by stairs and cold weather and eased by warm fomentation. Associated with post-prandial heaviness, irregular bowel clearance, and fragmented sleep.",
        pastMedicalHistory: ["Borderline Hypothyroidism (controlled)", "Early Knee Osteoarthritis (Sandhivata)"],
        pastSurgicalHistory: ["None"],
        medicationsAndAllergies: {
          currentMedications: ["Levothyroxine 25mcg OD", "Mahayograj Guggulu (occasional self-use)"],
          allergies: ["No known allergies (NKDA)"],
        },
        familyAndPersonalHistory: "Mother had osteoarthritis. Vegetarian diet, minimal physical exercise.",
        reviewOfSystems: {
          Musculoskeletal: "Bilateral knee pain and stiffness without acute redness or warmth",
          Gastrointestinal: "Bloating, delayed digestion, hard stools every 2 days",
          General: "No fever or unexplained weight loss",
        },
        dashavidhaPariksha: {
          prakriti: "Vata-Kapha",
          vikriti: "Vata-pradhana Kapha anubandha (Sandhigata Vata)",
          agni: "Vishamagni / Mandagni",
          koshtha: "Krura Koshtha",
          aharaVihara: "Cold/dry food habits, irregular meals, late nights, low mobility",
        },
        clinicalImpression:
          "Sandhigata Vata with Ama/Mandagni association. Candidate for Deepana-Pachana, Vata-shamana internal therapy, Janu Basti / Abhyanga-Swedana, and Pathya Ahara-Vihara counseling.",
      },
      documents: [
        {
          id: "33333333-3333-4333-8333-333333333303",
          encounter_id: "22222222-2222-4222-8222-222222222203",
          patient_id: patient3.id,
          file_name: "aarthi_vitd_esr_oct2026.pdf",
          document_type: "lab_report",
          document_date: "2026-10-18",
          source_facility: "Aarthi Scans & Labs, Chennai",
          extracted_diagnoses: ["Vitamin D Deficiency", "Mildly Elevated ESR"],
          extracted_medications: [],
          extracted_labs: [
            { name: "25-OH Vitamin D", value: "14.2", unit: "ng/mL", referenceRange: "30 - 100 ng/mL", status: "LOW" },
            { name: "ESR", value: "34", unit: "mm/hr", referenceRange: "0 - 20 mm/hr", status: "HIGH" },
            { name: "Serum Uric Acid", value: "4.8", unit: "mg/dL", referenceRange: "2.6 - 6.0 mg/dL", status: "NORMAL" },
            { name: "RA Factor", value: "Negative", unit: "IU/mL", referenceRange: "< 14 IU/mL", status: "NORMAL" },
          ],
          raw_summary:
            "Low Vitamin D (14.2 ng/mL) and mildly raised ESR (34 mm/hr); Uric acid and RA factor within normal range.",
          has_abnormal_values: true,
          extraction_source: "demo_fallback",
          created_at: minsAgo(17),
        },
      ],
      physician_notes: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: minsAgo(17),
      updated_at: minsAgo(17),
    },
  ];

  const alerts: RedFlagAlert[] = [
    {
      id: "44444444-4444-4444-8444-444444444401",
      encounter_id: "22222222-2222-4222-8222-222222222201",
      patient_id: patient1.id,
      patient_name: patient1.full_name,
      abha_id: patient1.abha_id,
      token_number: "ER-001",
      severity: "CRITICAL",
      triggered_keywords: ["chest pain", "shortness of breath", "left arm radiation", "cold sweats"],
      alert_message:
        "Suspected Acute Coronary Syndrome: 58M reporting 9/10 crushing chest pain with dyspnea & diaphoresis.",
      recommended_action:
        "Immediate Nursing Triage, STAT 12-Lead ECG, SpO2 & BP monitoring, alert Emergency Physician.",
      acknowledged: false,
      acknowledged_by: null,
      acknowledged_at: null,
      created_at: minsAgo(12),
    },
  ];

  return {
    encounters,
    alerts,
    opdSequence: 104,
    erSequence: 2,
  };
}

const globalForMediKiosk = globalThis as unknown as { __medikioskStore?: MemoryStore };

function getMemoryStore(): MemoryStore {
  if (!globalForMediKiosk.__medikioskStore) {
    globalForMediKiosk.__medikioskStore = createSeedStore();
  }
  return globalForMediKiosk.__medikioskStore;
}

const PRIORITY_RANK: Record<TriagePriority, number> = {
  CRITICAL: 0,
  URGENT: 1,
  ROUTINE: 2,
};

export function sortQueueEncounters(list: EncounterRecord[]): EncounterRecord[] {
  return [...list].sort((a, b) => {
    if (a.is_red_flag !== b.is_red_flag) return a.is_red_flag ? -1 : 1;
    const pDiff = PRIORITY_RANK[a.triage_priority] - PRIORITY_RANK[b.triage_priority];
    if (pDiff !== 0) return pDiff;
    return a.token_number.localeCompare(b.token_number, undefined, { numeric: true });
  });
}

export async function listEncounters(): Promise<EncounterRecord[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data: encRows, error } = await supabase
        .from("encounters")
        .select("*, patient:patients(*), documents(*)")
        .order("is_red_flag", { ascending: false })
        .order("created_at", { ascending: true });

      if (!error && encRows) {
        const mapped: EncounterRecord[] = encRows.map((row) => ({
          ...(row as unknown as EncounterRecord),
          documents: ((row.documents as DigitizedDocument[]) || []).sort((a, b) =>
            b.document_date.localeCompare(a.document_date)
          ),
        }));
        return sortQueueEncounters(mapped);
      }
    } catch (err) {
      console.warn("[MediKiosk DB] Supabase listEncounters fallback:", err);
    }
  }

  return sortQueueEncounters(getMemoryStore().encounters);
}

export async function getEncounterById(id: string): Promise<EncounterRecord | null> {
  const all = await listEncounters();
  return all.find((e) => e.id === id) ?? null;
}

export interface CreateEncounterPayload {
  patient: {
    abhaId: string;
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
  chiefComplaint: string;
  socratesData: SocratesData;
  ayushPariksha?: DashavidhaPariksha | null;
  conversationLog: ConversationTurn[];
  clinicalSummary: ClinicalSummary;
  documents: DigitizedDocument[];
  isRedFlag: boolean;
  triagePriority: TriagePriority;
  redFlagReasons: string[];
  redFlagRecommendedAction?: string;
  redFlagKeywords?: string[];
}

export async function createEncounter(payload: CreateEncounterPayload): Promise<EncounterRecord> {
  const store = getMemoryStore();
  const nowIso = new Date().toISOString();
  const supabase = getSupabaseClient();

  let tokenNumber = payload.isRedFlag
    ? `ER-${String(store.erSequence++).padStart(3, "0")}`
    : `OPD-${store.opdSequence++}`;

  if (supabase) {
    try {
      const { count } = await supabase
        .from("encounters")
        .select("id", { count: "exact", head: true })
        .eq("is_red_flag", payload.isRedFlag);
      if (typeof count === "number") {
        tokenNumber = payload.isRedFlag
          ? `ER-${String(count + 1).padStart(3, "0")}`
          : `OPD-${102 + count}`;
      }
    } catch {
      // keep sequence fallback
    }
  }

  const patientId = crypto.randomUUID();
  const encounterId = crypto.randomUUID();

  const abhaClean =
    payload.patient.abhaId.trim() ||
    `91-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`;

  const patientRecord: PatientRecord = {
    id: patientId,
    abha_id: abhaClean,
    full_name: payload.patient.fullName.trim(),
    age: payload.patient.age,
    gender: payload.patient.gender,
    phone: payload.patient.phone?.trim(),
    preferred_language: payload.patient.preferredLanguage,
    consent_clinical_intake: payload.patient.consentClinicalIntake,
    consent_document_ocr: payload.patient.consentDocumentOcr,
    consent_abdm_sync: payload.patient.consentAbdmSync,
    consent_timestamp: nowIso,
    created_at: nowIso,
  };

  const sortedDocs = [...payload.documents]
    .map((d) => ({
      ...d,
      id: d.id || crypto.randomUUID(),
      encounter_id: encounterId,
      patient_id: patientId,
      created_at: d.created_at || nowIso,
    }))
    .sort((a, b) => b.document_date.localeCompare(a.document_date));

  const encounterRecord: EncounterRecord = {
    id: encounterId,
    patient_id: patientId,
    patient: patientRecord,
    token_number: tokenNumber,
    clinical_mode: payload.clinicalMode,
    status: "waiting",
    triage_priority: payload.triagePriority,
    is_red_flag: payload.isRedFlag,
    red_flag_reasons: payload.redFlagReasons,
    chief_complaint: payload.chiefComplaint,
    socrates_data: payload.socratesData,
    ayush_pariksha: payload.ayushPariksha ?? null,
    conversation_log: payload.conversationLog,
    clinical_summary: payload.clinicalSummary,
    documents: sortedDocs,
    physician_notes: null,
    reviewed_by: null,
    reviewed_at: null,
    created_at: nowIso,
    updated_at: nowIso,
  };

  if (supabase) {
    try {
      const { data: upsertedPatient, error: pErr } = await supabase
        .from("patients")
        .upsert(
          {
            abha_id: patientRecord.abha_id,
            full_name: patientRecord.full_name,
            age: patientRecord.age,
            gender: patientRecord.gender,
            phone: patientRecord.phone,
            preferred_language: patientRecord.preferred_language,
            consent_clinical_intake: patientRecord.consent_clinical_intake,
            consent_document_ocr: patientRecord.consent_document_ocr,
            consent_abdm_sync: patientRecord.consent_abdm_sync,
            consent_timestamp: nowIso,
          },
          { onConflict: "abha_id" }
        )
        .select()
        .single();

      if (!pErr && upsertedPatient) {
        const finalPatientId = upsertedPatient.id as string;
        const { data: insertedEnc, error: eErr } = await supabase
          .from("encounters")
          .insert({
            patient_id: finalPatientId,
            token_number: tokenNumber,
            clinical_mode: payload.clinicalMode,
            status: "waiting",
            triage_priority: payload.triagePriority,
            is_red_flag: payload.isRedFlag,
            red_flag_reasons: payload.redFlagReasons,
            chief_complaint: payload.chiefComplaint,
            socrates_data: payload.socratesData,
            ayush_pariksha: payload.ayushPariksha ?? null,
            conversation_log: payload.conversationLog,
            clinical_summary: payload.clinicalSummary,
          })
          .select()
          .single();

        if (!eErr && insertedEnc) {
          const finalEncId = insertedEnc.id as string;
          if (sortedDocs.length > 0) {
            await supabase.from("documents").insert(
              sortedDocs.map((d) => ({
                encounter_id: finalEncId,
                patient_id: finalPatientId,
                file_name: d.file_name,
                document_type: d.document_type,
                document_date: d.document_date,
                source_facility: d.source_facility,
                extracted_diagnoses: d.extracted_diagnoses,
                extracted_medications: d.extracted_medications,
                extracted_labs: d.extracted_labs,
                raw_summary: d.raw_summary,
                has_abnormal_values: d.has_abnormal_values,
              }))
            );
          }
          if (payload.isRedFlag) {
            await supabase.from("red_flag_alerts").insert({
              encounter_id: finalEncId,
              patient_id: finalPatientId,
              patient_name: patientRecord.full_name,
              abha_id: patientRecord.abha_id,
              token_number: tokenNumber,
              severity: payload.triagePriority === "CRITICAL" ? "CRITICAL" : "HIGH",
              triggered_keywords: payload.redFlagKeywords ?? payload.redFlagReasons,
              alert_message: payload.redFlagReasons.join(" | ") || payload.chiefComplaint,
              recommended_action:
                payload.redFlagRecommendedAction ||
                "Immediate nursing triage assessment and physician escalation.",
            });
          }

          return {
            ...encounterRecord,
            id: finalEncId,
            patient_id: finalPatientId,
            patient: upsertedPatient as PatientRecord,
          };
        }
      }
    } catch (err) {
      console.warn("[MediKiosk DB] Supabase createEncounter fallback:", err);
    }
  }

  // Fallback in-memory save
  store.encounters.push(encounterRecord);
  if (payload.isRedFlag) {
    // Update or create linked red-flag alert
    const existingUnlinked = store.alerts.find(
      (a) => !a.encounter_id && a.abha_id === patientRecord.abha_id && !a.acknowledged
    );
    if (existingUnlinked) {
      existingUnlinked.encounter_id = encounterId;
      existingUnlinked.patient_id = patientId;
      existingUnlinked.token_number = tokenNumber;
    } else {
      store.alerts.unshift({
        id: crypto.randomUUID(),
        encounter_id: encounterId,
        patient_id: patientId,
        patient_name: patientRecord.full_name,
        abha_id: patientRecord.abha_id,
        token_number: tokenNumber,
        severity: payload.triagePriority === "CRITICAL" ? "CRITICAL" : "HIGH",
        triggered_keywords: payload.redFlagKeywords ?? payload.redFlagReasons,
        alert_message: payload.redFlagReasons.join(" | ") || payload.chiefComplaint,
        recommended_action:
          payload.redFlagRecommendedAction ||
          "Immediate nursing triage assessment and physician escalation.",
        acknowledged: false,
        acknowledged_by: null,
        acknowledged_at: null,
        created_at: nowIso,
      });
    }
  }

  return encounterRecord;
}

export async function updateEncounter(
  id: string,
  patch: {
    status?: EncounterStatus;
    clinical_summary?: ClinicalSummary;
    physician_notes?: string;
    reviewed_by?: string;
  }
): Promise<EncounterRecord | null> {
  const nowIso = new Date().toISOString();
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { error } = await supabase
        .from("encounters")
        .update({
          ...(patch.status ? { status: patch.status } : {}),
          ...(patch.clinical_summary ? { clinical_summary: patch.clinical_summary } : {}),
          ...(patch.physician_notes !== undefined ? { physician_notes: patch.physician_notes } : {}),
          ...(patch.reviewed_by ? { reviewed_by: patch.reviewed_by, reviewed_at: nowIso } : {}),
          updated_at: nowIso,
        })
        .eq("id", id);

      if (!error) {
        if (patch.status === "accepted" || patch.status === "rejected") {
          await supabase
            .from("red_flag_alerts")
            .update({
              acknowledged: true,
              acknowledged_by: patch.reviewed_by || "OPD Physician",
              acknowledged_at: nowIso,
            })
            .eq("encounter_id", id)
            .eq("acknowledged", false);
        }
        return getEncounterById(id);
      }
    } catch (err) {
      console.warn("[MediKiosk DB] Supabase updateEncounter fallback:", err);
    }
  }

  const store = getMemoryStore();
  const idx = store.encounters.findIndex((e) => e.id === id);
  if (idx === -1) return null;

  const existing = store.encounters[idx];
  const updated: EncounterRecord = {
    ...existing,
    status: patch.status ?? existing.status,
    clinical_summary: patch.clinical_summary ?? existing.clinical_summary,
    physician_notes:
      patch.physician_notes !== undefined ? patch.physician_notes : existing.physician_notes,
    reviewed_by: patch.reviewed_by ?? existing.reviewed_by,
    reviewed_at: patch.reviewed_by || patch.status ? nowIso : existing.reviewed_at,
    updated_at: nowIso,
  };
  store.encounters[idx] = updated;
  if (patch.status === "accepted" || patch.status === "rejected") {
    for (const alert of store.alerts) {
      if (alert.encounter_id === id && !alert.acknowledged) {
        alert.acknowledged = true;
        alert.acknowledged_by = patch.reviewed_by || "OPD Physician";
        alert.acknowledged_at = nowIso;
      }
    }
  }
  return updated;
}

export async function listRedFlagAlerts(): Promise<RedFlagAlert[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("red_flag_alerts")
        .select("*")
        .order("acknowledged", { ascending: true })
        .order("created_at", { ascending: false });

      if (!error && data) {
        return data as RedFlagAlert[];
      }
    } catch (err) {
      console.warn("[MediKiosk DB] Supabase listRedFlagAlerts fallback:", err);
    }
  }

  return [...getMemoryStore().alerts].sort((a, b) => {
    if (a.acknowledged !== b.acknowledged) return a.acknowledged ? 1 : -1;
    return b.created_at.localeCompare(a.created_at);
  });
}

export async function createLiveRedFlagAlert(input: {
  patientName: string;
  abhaId: string;
  severity: "CRITICAL" | "HIGH";
  triggeredKeywords: string[];
  alertMessage: string;
  recommendedAction: string;
}): Promise<RedFlagAlert> {
  const nowIso = new Date().toISOString();
  const alert: RedFlagAlert = {
    id: crypto.randomUUID(),
    patient_name: input.patientName || "Kiosk Patient (In Progress)",
    abha_id: input.abhaId || "TEMP-KIOSK",
    token_number: "LIVE-KIOSK",
    severity: input.severity,
    triggered_keywords: input.triggeredKeywords,
    alert_message: input.alertMessage,
    recommended_action: input.recommendedAction,
    acknowledged: false,
    acknowledged_by: null,
    acknowledged_at: null,
    created_at: nowIso,
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("red_flag_alerts")
        .insert({
          patient_name: alert.patient_name,
          abha_id: alert.abha_id,
          token_number: alert.token_number,
          severity: alert.severity,
          triggered_keywords: alert.triggered_keywords,
          alert_message: alert.alert_message,
          recommended_action: alert.recommended_action,
        })
        .select()
        .single();

      if (!error && data) return data as RedFlagAlert;
    } catch (err) {
      console.warn("[MediKiosk DB] Supabase createLiveRedFlagAlert fallback:", err);
    }
  }

  const store = getMemoryStore();
  // Avoid duplicating live alert for the same patient within the same intake session
  const duplicate = store.alerts.find(
    (a) => a.abha_id === alert.abha_id && a.token_number === "LIVE-KIOSK" && !a.acknowledged
  );
  if (duplicate) {
    duplicate.alert_message = alert.alert_message;
    duplicate.triggered_keywords = Array.from(
      new Set([...duplicate.triggered_keywords, ...alert.triggered_keywords])
    );
    return duplicate;
  }

  store.alerts.unshift(alert);
  return alert;
}

export async function acknowledgeAlert(id: string, acknowledgedBy = "OPD Triage Physician"): Promise<RedFlagAlert | null> {
  const nowIso = new Date().toISOString();
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("red_flag_alerts")
        .update({
          acknowledged: true,
          acknowledged_by: acknowledgedBy,
          acknowledged_at: nowIso,
        })
        .eq("id", id)
        .select()
        .single();

      if (!error && data) return data as RedFlagAlert;
    } catch (err) {
      console.warn("[MediKiosk DB] Supabase acknowledgeAlert fallback:", err);
    }
  }

  const store = getMemoryStore();
  const alert = store.alerts.find((a) => a.id === id);
  if (!alert) return null;
  alert.acknowledged = true;
  alert.acknowledged_by = acknowledgedBy;
  alert.acknowledged_at = nowIso;
  return alert;
}
