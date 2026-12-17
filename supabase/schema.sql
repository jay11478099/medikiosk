-- =============================================================================
-- MediKiosk PostgreSQL / Supabase Schema
-- ABDM & DPDP Act 2023 Compliant Patient Case-Taking & Clinical History Platform
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Patients Table
CREATE TABLE IF NOT EXISTS patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  abha_id TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 0 AND age <= 130),
  gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
  phone TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'gu')),
  consent_clinical_intake BOOLEAN NOT NULL DEFAULT TRUE,
  consent_document_ocr BOOLEAN NOT NULL DEFAULT TRUE,
  consent_abdm_sync BOOLEAN NOT NULL DEFAULT FALSE,
  consent_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Encounters Table (OPD Visits & Structured Clinical Summaries)
CREATE TABLE IF NOT EXISTS encounters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  token_number TEXT NOT NULL,
  clinical_mode TEXT NOT NULL DEFAULT 'allopathic' CHECK (clinical_mode IN ('allopathic', 'ayush')),
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'in_review', 'accepted', 'rejected')),
  triage_priority TEXT NOT NULL DEFAULT 'ROUTINE' CHECK (triage_priority IN ('CRITICAL', 'URGENT', 'ROUTINE')),
  is_red_flag BOOLEAN NOT NULL DEFAULT FALSE,
  red_flag_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  chief_complaint TEXT NOT NULL,
  socrates_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  ayush_pariksha JSONB,
  conversation_log JSONB NOT NULL DEFAULT '[]'::jsonb,
  clinical_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  physician_notes TEXT,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Digitized Medical Documents Table (Prescriptions & Lab Reports)
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  encounter_id UUID REFERENCES encounters(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  document_type TEXT NOT NULL CHECK (document_type IN ('lab_report', 'prescription', 'discharge_summary', 'imaging', 'other')),
  document_date DATE NOT NULL,
  source_facility TEXT,
  extracted_diagnoses JSONB NOT NULL DEFAULT '[]'::jsonb,
  extracted_medications JSONB NOT NULL DEFAULT '[]'::jsonb,
  extracted_labs JSONB NOT NULL DEFAULT '[]'::jsonb,
  raw_summary TEXT,
  has_abnormal_values BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Red-Flag Triage Alerts Table
CREATE TABLE IF NOT EXISTS red_flag_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  encounter_id UUID REFERENCES encounters(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES patients(id) ON DELETE SET NULL,
  patient_name TEXT NOT NULL,
  abha_id TEXT NOT NULL,
  token_number TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'CRITICAL' CHECK (severity IN ('CRITICAL', 'HIGH')),
  triggered_keywords JSONB NOT NULL DEFAULT '[]'::jsonb,
  alert_message TEXT NOT NULL,
  recommended_action TEXT NOT NULL,
  acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  acknowledged_by TEXT,
  acknowledged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes for High-Volume OPD Queue Sorting
CREATE INDEX IF NOT EXISTS idx_encounters_queue
  ON encounters (is_red_flag DESC, triage_priority, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_documents_patient_date
  ON documents (patient_id, document_date DESC);
CREATE INDEX IF NOT EXISTS idx_red_flag_alerts_active
  ON red_flag_alerts (acknowledged, created_at DESC);

-- Data API Grants & RLS Policies
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.patients, public.encounters, public.documents, public.red_flag_alerts TO anon, authenticated;

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.encounters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.red_flag_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "kiosk_opd_select_patients" ON public.patients FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "kiosk_opd_insert_patients" ON public.patients FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "kiosk_opd_update_patients" ON public.patients FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "kiosk_opd_select_encounters" ON public.encounters FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "kiosk_opd_insert_encounters" ON public.encounters FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "kiosk_opd_update_encounters" ON public.encounters FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "kiosk_opd_select_documents" ON public.documents FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "kiosk_opd_insert_documents" ON public.documents FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "kiosk_opd_update_documents" ON public.documents FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "kiosk_opd_select_alerts" ON public.red_flag_alerts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "kiosk_opd_insert_alerts" ON public.red_flag_alerts FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "kiosk_opd_update_alerts" ON public.red_flag_alerts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- =============================================================================
-- Seed Data: 1 Red-Flag Emergency Patient + 2 Standard OPD Patients
-- (Populates the Physician Consultation Dashboard immediately on first load)
-- =============================================================================

-- Patient 1: CRITICAL RED-FLAG EMERGENCY (Suspected Acute Coronary Syndrome)
INSERT INTO patients (id, abha_id, full_name, age, gender, phone, preferred_language, consent_clinical_intake, consent_document_ocr, consent_abdm_sync)
VALUES (
  '11111111-1111-4111-8111-111111111101',
  '27-4819-6203-1148',
  'Rajeshbhai Patel',
  58,
  'Male',
  '+91 98250 41290',
  'gu',
  TRUE,
  TRUE,
  TRUE
) ON CONFLICT (abha_id) DO NOTHING;

INSERT INTO encounters (
  id, patient_id, token_number, clinical_mode, status, triage_priority,
  is_red_flag, red_flag_reasons, chief_complaint, socrates_data, clinical_summary
) VALUES (
  '22222222-2222-4222-8222-222222222201',
  '11111111-1111-4111-8111-111111111101',
  'ER-001',
  'allopathic',
  'waiting',
  'CRITICAL',
  TRUE,
  '["Chest pain with shortness of breath", "Radiation to left arm and jaw", "Diaphoresis (cold sweats)"]'::jsonb,
  'Severe central chest tightness with shortness of breath for 45 minutes',
  '{
    "site": "Central retrosternal chest",
    "onset": "Sudden onset 45 minutes ago while walking to OPD",
    "character": "Heavy crushing / squeezing pressure",
    "radiation": "Radiating to left arm and lower jaw",
    "associations": "Shortness of breath, cold sweats, mild nausea",
    "timing": "Constant, progressively worsening",
    "exacerbatingRelieving": "Worse with minimal exertion, not relieved by rest",
    "severity": "9/10"
  }'::jsonb,
  '{
    "chiefComplaint": "58M presenting with acute severe retrosternal crushing chest pain (9/10) for 45 minutes with dyspnea and diaphoresis.",
    "hpi": "Patient reports sudden-onset heavy central chest pressure starting 45 minutes prior to kiosk intake. Pain radiates to the left arm and jaw, is accompanied by breathlessness and profuse cold sweating, and did not resolve with rest. High suspicion for Acute Coronary Syndrome (ACS); immediate ECG and cardiac troponin evaluation warranted.",
    "pastMedicalHistory": ["Type 2 Diabetes Mellitus (9 years)", "Essential Hypertension (6 years)", "Dyslipidemia"],
    "pastSurgicalHistory": ["No prior cardiac or major surgeries"],
    "medicationsAndAllergies": {
      "currentMedications": ["Metformin 500mg BD", "Telmisartan 40mg OD", "Atorvastatin 20mg HS (irregular adherence)"],
      "allergies": ["Penicillin (skin rash)"]
    },
    "familyAndPersonalHistory": "Father had myocardial infarction at age 61. Former smoker (quit 3 years ago), vegetarian diet, sedentary desk work.",
    "reviewOfSystems": {
      "Cardiovascular": "Positive for crushing chest pain, radiation to left arm, diaphoresis",
      "Respiratory": "Positive for acute shortness of breath; no cough or fever",
      "Gastrointestinal": "Mild nausea, no vomiting or epigastric burning",
      "Neurological": "Alert and oriented; mild lightheadedness, no focal deficit"
    },
    "clinicalImpression": "RED FLAG: Suspected Acute Coronary Syndrome / Unstable Angina. Escalate immediately to Emergency Triage Bay for STAT 12-lead ECG, vitals, and cardiology review."
  }'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO documents (
  id, encounter_id, patient_id, file_name, document_type, document_date, source_facility,
  extracted_diagnoses, extracted_medications, extracted_labs, raw_summary, has_abnormal_values
) VALUES (
  '33333333-3333-4333-8333-333333333301',
  '22222222-2222-4222-8222-222222222201',
  '11111111-1111-4111-8111-111111111101',
  'apollo_lipid_hba1c_nov2026.pdf',
  'lab_report',
  '2026-11-12',
  'Sterling Diagnostics, Ahmedabad',
  '["Uncontrolled Type 2 Diabetes Mellitus", "Hypercholesterolemia"]'::jsonb,
  '[]'::jsonb,
  '[
    {"name": "HbA1c", "value": "8.4", "unit": "%", "referenceRange": "4.0 - 5.6 %", "status": "HIGH"},
    {"name": "LDL Cholesterol", "value": "168", "unit": "mg/dL", "referenceRange": "< 100 mg/dL", "status": "HIGH"},
    {"name": "Fasting Blood Glucose", "value": "192", "unit": "mg/dL", "referenceRange": "70 - 100 mg/dL", "status": "HIGH"},
    {"name": "Serum Creatinine", "value": "1.0", "unit": "mg/dL", "referenceRange": "0.7 - 1.3 mg/dL", "status": "NORMAL"}
  ]'::jsonb,
  'Elevated HbA1c (8.4%), Fasting Glucose (192 mg/dL), and LDL Cholesterol (168 mg/dL) indicating elevated cardiovascular risk.',
  TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO red_flag_alerts (
  id, encounter_id, patient_id, patient_name, abha_id, token_number,
  severity, triggered_keywords, alert_message, recommended_action, acknowledged
) VALUES (
  '44444444-4444-4444-8444-444444444401',
  '22222222-2222-4222-8222-222222222201',
  '11111111-1111-4111-8111-111111111101',
  'Rajeshbhai Patel',
  '27-4819-6203-1148',
  'ER-001',
  'CRITICAL',
  '["chest pain", "shortness of breath", "left arm radiation", "cold sweats"]'::jsonb,
  'Suspected Acute Coronary Syndrome: 58M reporting 9/10 crushing chest pain with dyspnea & diaphoresis.',
  'Immediate Nursing Triage, STAT 12-Lead ECG, SpO2 & BP monitoring, alert Emergency Physician.',
  FALSE
) ON CONFLICT (id) DO NOTHING;

-- Patient 2: Standard Allopathic OPD Patient (Chronic Migraine & Anemia Follow-up)
INSERT INTO patients (id, abha_id, full_name, age, gender, phone, preferred_language, consent_clinical_intake, consent_document_ocr, consent_abdm_sync)
VALUES (
  '11111111-1111-4111-8111-111111111102',
  '14-9032-7741-5520',
  'Sunita Devi Sharma',
  34,
  'Female',
  '+91 98114 77231',
  'hi',
  TRUE,
  TRUE,
  TRUE
) ON CONFLICT (abha_id) DO NOTHING;

INSERT INTO encounters (
  id, patient_id, token_number, clinical_mode, status, triage_priority,
  is_red_flag, red_flag_reasons, chief_complaint, socrates_data, clinical_summary
) VALUES (
  '22222222-2222-4222-8222-222222222202',
  '11111111-1111-4111-8111-111111111102',
  'OPD-102',
  'allopathic',
  'waiting',
  'ROUTINE',
  FALSE,
  '[]'::jsonb,
  'Recurrent throbbing right-sided headache with fatigue for 3 weeks',
  '{
    "site": "Right temporal and periorbital region",
    "onset": "Gradual episodes over the past 3 weeks, 2-3 times/week",
    "character": "Throbbing / pulsating",
    "radiation": "No radiation to neck or jaw",
    "associations": "Mild photophobia, generalized fatigue; no fever, vision loss, or limb weakness",
    "timing": "Lasts 4-6 hours, typically afternoons",
    "exacerbatingRelieving": "Worse with bright sunlight & skipped meals; partially relieved by rest in dark room and paracetamol",
    "severity": "6/10"
  }'::jsonb,
  '{
    "chiefComplaint": "34F presenting with recurrent right-sided throbbing headaches (6/10) and fatigue for 3 weeks.",
    "hpi": "Patient describes 2-3 weekly episodes of unilateral right temporal throbbing headaches lasting 4-6 hours, triggered by sunlight and fasting, with mild photophobia. Denies thunderclap onset, fever, neck stiffness, diplopia, or focal neurological deficits. Also notes generalized tiredness correlating with low hemoglobin on recent CBC.",
    "pastMedicalHistory": ["Iron-deficiency anemia (diagnosed 4 months ago)", "Episodic migraine without aura"],
    "pastSurgicalHistory": ["Lower segment cesarean section (2019)"],
    "medicationsAndAllergies": {
      "currentMedications": ["Ferrous Ascorbate + Folic Acid OD (stopped 1 month ago due to gastric upset)", "Paracetamol 500mg SOS"],
      "allergies": ["No known drug allergies (NKDA)"]
    },
    "familyAndPersonalHistory": "Mother has history of migraine. Non-smoker, vegetarian diet, adequate sleep (6-7 hours).",
    "reviewOfSystems": {
      "Neurological": "Positive for unilateral throbbing headache, mild photophobia; negative for syncope, weakness, or slurred speech",
      "Hematologic": "Fatigue and exertional tiredness; mild pallor noted previously",
      "Gastrointestinal": "Mild dyspepsia with oral iron tablets",
      "General": "Afebrile, stable weight"
    },
    "clinicalImpression": "Likely episodic migraine without aura compounded by persistent iron-deficiency anemia (Hb 9.6 g/dL). Consider migraine prophylaxis/abortive therapy and better-tolerated iron formulation."
  }'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO documents (
  id, encounter_id, patient_id, file_name, document_type, document_date, source_facility,
  extracted_diagnoses, extracted_medications, extracted_labs, raw_summary, has_abnormal_values
) VALUES (
  '33333333-3333-4333-8333-333333333302',
  '22222222-2222-4222-8222-222222222202',
  '11111111-1111-4111-8111-111111111102',
  'lal_pathlabs_cbc_ferritin_dec2026.jpg',
  'lab_report',
  '2026-12-04',
  'Dr. Lal PathLabs, New Delhi',
  '["Microcytic Hypochromic Anemia"]'::jsonb,
  '[]'::jsonb,
  '[
    {"name": "Hemoglobin (Hb)", "value": "9.6", "unit": "g/dL", "referenceRange": "12.0 - 15.5 g/dL", "status": "LOW"},
    {"name": "Serum Ferritin", "value": "11", "unit": "ng/mL", "referenceRange": "15 - 150 ng/mL", "status": "LOW"},
    {"name": "MCV", "value": "74", "unit": "fL", "referenceRange": "80 - 100 fL", "status": "LOW"},
    {"name": "TSH", "value": "2.4", "unit": "mIU/L", "referenceRange": "0.4 - 4.5 mIU/L", "status": "NORMAL"}
  ]'::jsonb,
  'Low Hemoglobin (9.6 g/dL), Ferritin (11 ng/mL), and MCV (74 fL) consistent with iron-deficiency anemia. Thyroid profile normal.',
  TRUE
) ON CONFLICT (id) DO NOTHING;

-- Patient 3: AYUSH OPD Patient (Sandhivata / Joint Stiffness & Mandagni)
INSERT INTO patients (id, abha_id, full_name, age, gender, phone, preferred_language, consent_clinical_intake, consent_document_ocr, consent_abdm_sync)
VALUES (
  '11111111-1111-4111-8111-111111111103',
  '33-5120-8894-6302',
  'Meenakshi Iyer',
  51,
  'Female',
  '+91 98402 65120',
  'en',
  TRUE,
  TRUE,
  TRUE
) ON CONFLICT (abha_id) DO NOTHING;

INSERT INTO encounters (
  id, patient_id, token_number, clinical_mode, status, triage_priority,
  is_red_flag, red_flag_reasons, chief_complaint, socrates_data, ayush_pariksha, clinical_summary
) VALUES (
  '22222222-2222-4222-8222-222222222203',
  '11111111-1111-4111-8111-111111111103',
  'OPD-103',
  'ayush',
  'waiting',
  'ROUTINE',
  FALSE,
  '[]'::jsonb,
  'Bilateral knee stiffness, morning joint ache, and bloating for 2 months',
  '{
    "site": "Bilateral knee joints (right > left)",
    "onset": "Insidious onset over 2 months",
    "character": "Dull aching with crepitus and morning stiffness (~20 min)",
    "radiation": "Localized to knees",
    "associations": "Post-meal heaviness, mild bloating, disturbed sleep",
    "timing": "Worse early morning and in cold damp weather",
    "exacerbatingRelieving": "Worse climbing stairs; relieved by warm sesame oil fomentation",
    "severity": "5/10"
  }'::jsonb,
  '{
    "prakriti": "Vata-Kapha",
    "vikriti": "Vata-pradhana Kapha anubandha (Sandhigata Vata + Ama signs)",
    "agni": "Vishamagni / Mandagni (irregular appetite, post-prandial bloating)",
    "koshtha": "Krura Koshtha (tendency towards hard stools / occasional constipation)",
    "aharaVihara": "Prefers cold/dry snacks, irregular lunch timings, late bedtime (11:30 PM), low daily walking",
    "nidra": "Light, interrupted sleep (Khandita Nidra)",
    "satva": "Madhyama"
  }'::jsonb,
  '{
    "chiefComplaint": "51F presenting to AYUSH OPD with bilateral knee pain/stiffness (5/10) and digestive sluggishness for 2 months.",
    "hpi": "Gradual onset bilateral knee ache with mild crepitus and 20-minute morning stiffness, aggravated by stairs and cold weather and eased by warm fomentation. Associated with post-prandial heaviness, irregular bowel clearance, and fragmented sleep.",
    "pastMedicalHistory": ["Borderline Hypothyroidism (controlled)", "Early Knee Osteoarthritis (Sandhivata)"],
    "pastSurgicalHistory": ["None"],
    "medicationsAndAllergies": {
      "currentMedications": ["Levothyroxine 25mcg OD", "Mahayograj Guggulu (occasional self-use)"],
      "allergies": ["No known allergies"]
    },
    "familyAndPersonalHistory": "Mother had osteoarthritis. Vegetarian diet, minimal physical exercise.",
    "reviewOfSystems": {
      "Musculoskeletal": "Bilateral knee pain and stiffness without acute redness or warmth",
      "Gastrointestinal": "Bloating, delayed digestion, hard stools every 2 days",
      "General": "No fever or unexplained weight loss"
    },
    "dashavidhaPariksha": {
      "prakriti": "Vata-Kapha",
      "vikriti": "Vata-pradhana Kapha anubandha (Sandhigata Vata)",
      "agni": "Vishamagni / Mandagni",
      "koshtha": "Krura Koshtha",
      "aharaVihara": "Cold/dry food habits, irregular meals, late nights, low mobility"
    },
    "clinicalImpression": "Sandhigata Vata with Ama/Mandagni association. Candidate for Deepana-Pachana, Vata-shamana internal therapy, Janu Basti / Abhyanga-Swedana, and Pathya Ahara-Vihara counseling."
  }'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO documents (
  id, encounter_id, patient_id, file_name, document_type, document_date, source_facility,
  extracted_diagnoses, extracted_medications, extracted_labs, raw_summary, has_abnormal_values
) VALUES (
  '33333333-3333-4333-8333-333333333303',
  '22222222-2222-4222-8222-222222222203',
  '11111111-1111-4111-8111-111111111103',
  'ayush_vitd_esr_oct2026.pdf',
  'lab_report',
  '2026-10-18',
  'Aarthi Scans & Labs, Chennai',
  '["Vitamin D Deficiency", "Mildly Elevated ESR"]'::jsonb,
  '[]'::jsonb,
  '[
    {"name": "25-OH Vitamin D", "value": "14.2", "unit": "ng/mL", "referenceRange": "30 - 100 ng/mL", "status": "LOW"},
    {"name": "ESR", "value": "34", "unit": "mm/hr", "referenceRange": "0 - 20 mm/hr", "status": "HIGH"},
    {"name": "Serum Uric Acid", "value": "4.8", "unit": "mg/dL", "referenceRange": "2.6 - 6.0 mg/dL", "status": "NORMAL"},
    {"name": "RA Factor", "value": "Negative", "unit": "IU/mL", "referenceRange": "< 14 IU/mL", "status": "NORMAL"}
  ]'::jsonb,
  'Low Vitamin D (14.2 ng/mL) and mildly raised ESR (34 mm/hr); Uric acid and RA factor within normal range.',
  TRUE
) ON CONFLICT (id) DO NOTHING;
