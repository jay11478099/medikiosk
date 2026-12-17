# MediKiosk — AI Patient Case-Taking & Clinical History Platform

Full-stack dual-portal clinical intake & consultation platform built for high-volume Indian hospital OPDs (Allopathic & AYUSH), designed with ABDM / HL7 FHIR R4 interoperability and DPDP Act 2023 granular consent.

## Features

- **Patient Self-Service Kiosk (`/kiosk`)**
  - **Step 1 — Identify & Consent**: 14-digit ABHA ID entry/registration, `English` / `Hindi (हिन्दी)` / `Gujarati (ગુજરાતી)` switcher, audio-guided DPDP Act 2023 granular consent toggles, and one-click Demo Patient presets.
  - **Step 2 — Conversational Multimodal History Engine**: Web Speech API multilingual voice-to-text + tap-friendly chips, adaptive **SOCRATES** clinical questioning, **AYUSH Mode** (*Dashavidha Pariksha*: Prakriti, Vikriti, Agni, Koshtha, Ahara-Vihara), and instant **Red-Flag Triage Escalation** straight to the Physician Dashboard.
  - **Step 3 — Medical Document Digitization (OCR & Timeline)**: Image/PDF upload (plus sample Lab Report & Prescription demo buttons) running Gemini Vision extraction with chronological timeline ordering and out-of-range lab highlighting.
  - **Step 4 — Patient Confirmation**: Queue token assignment (`ER-00X` for Red-Flag, `OPD-10X` for Routine), localized audio/text recap, and one-click session reset for privacy.
- **Physician Consultation Dashboard (`/doctor`)**
  - Real-time auto-refreshing OPD queue sorted by **Red-Flag Priority** first, then token number.
  - Structured physician-ready clinical summary (Chief Complaint, HPI + SOCRATES, Past Medical/Surgical History, Medications & Allergies, Family/Personal History, Review of Systems or *Dashavidha Pariksha*, Chronological Investigations & Abnormal Labs).
  - Inline **Accept / Edit / Reject** draft controls + Physician Notes.
  - **ABDM / HL7 FHIR R4 Export Drawer** generating a valid NRCeS NDHM FHIR R4 Document Bundle linked to the patient's ABHA ID.

## Quick Start (Zero-Config Demo Mode)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Without `.env.local` keys, MediKiosk automatically boots in **Demo Fallback Mode** with pre-seeded OPD patients (1 Red-Flag Cardiac Emergency + 1 Allopathic Migraine/Anemia + 1 AYUSH Sandhivata) and realistic mock AI/OCR responses.

## Connecting Live Gemini API & Supabase

1. Copy `.env.example` to `.env.local` and populate `GEMINI_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Execute `supabase/schema.sql` inside your Supabase SQL Editor to create `patients`, `encounters`, `documents`, `red_flag_alerts`, and seed records.
