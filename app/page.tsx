import Link from "next/link";
import {
  AlertOctagon,
  ArrowRight,
  FileJson2,
  FileScan,
  HeartPulse,
  Languages,
  Leaf,
  Mic,
  ShieldCheck,
  Stethoscope,
  Tablet,
} from "lucide-react";
import { SystemStatusBadge } from "@/components/SystemStatusBadge";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-teal-50/40">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm">
              <HeartPulse className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-slate-900">MediKiosk</span>
              <span className="ml-2 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
                ABDM Ready
              </span>
              <p className="text-xs text-slate-500">
                AI Patient Case-Taking &amp; Clinical History Platform for Indian OPDs
              </p>
            </div>
          </div>

          <SystemStatusBadge />
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Hero */}
        <section className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-bold text-teal-800">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            DPDP Act 2023 Compliant • Allopathic (SOCRATES) &amp; AYUSH (Dashavidha Pariksha)
          </div>

          <h1 className="mt-5 text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">
            Zero-Wait Clinical History Intake for High-Volume Indian OPDs
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Patients check in using touch icons and multilingual voice (English, Hindi, Gujarati),
            digitize old prescriptions &amp; lab reports via AI Vision OCR, and deliver a
            physician-ready structured summary—with instant red-flag emergency escalation.
          </p>
        </section>

        {/* Dual Portal Entry Cards */}
        <section
          aria-label="Choose portal"
          className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2"
        >
          {/* Portal 1: Patient Kiosk */}
          <div className="flex flex-col justify-between rounded-3xl border-2 border-teal-200 bg-white p-7 shadow-sm transition hover:border-teal-500 hover:shadow-md">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm">
                  <Tablet className="h-7 w-7" aria-hidden="true" />
                </div>
                <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                  Portal 1 • Waiting Room
                </span>
              </div>

              <h2 className="mt-5 text-2xl font-extrabold text-slate-900">
                Patient Self-Service Kiosk
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Low-literacy friendly, large touch-target kiosk with audio-guided DPDP consent,
                multilingual Web Speech voice input, adaptive SOCRATES / AYUSH branching, and
                instant prescription &amp; lab report digitization.
              </p>

              <ul className="mt-5 space-y-2 text-sm text-slate-700">
                <li className="flex items-center gap-2">
                  <Languages className="h-4 w-4 text-teal-600 shrink-0" aria-hidden="true" />
                  English, हिन्दी (Hindi) &amp; ગુજરાતી (Gujarati) + Audio Guide
                </li>
                <li className="flex items-center gap-2">
                  <Mic className="h-4 w-4 text-teal-600 shrink-0" aria-hidden="true" />
                  Dual-mode Voice-to-Text + Tap-Friendly Quick Chips
                </li>
                <li className="flex items-center gap-2">
                  <FileScan className="h-4 w-4 text-teal-600 shrink-0" aria-hidden="true" />
                  Gemini Vision OCR with Abnormal Lab Highlighting
                </li>
              </ul>
            </div>

            <Link
              href="/kiosk"
              className="mt-7 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-teal-600 px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-teal-700"
            >
              Launch Patient Kiosk
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>

          {/* Portal 2: Physician Consultation Dashboard */}
          <div className="flex flex-col justify-between rounded-3xl border-2 border-slate-200 bg-white p-7 shadow-sm transition hover:border-slate-900 hover:shadow-md">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
                  <Stethoscope className="h-7 w-7" aria-hidden="true" />
                </div>
                <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
                  Portal 2 • Pre-Seeded Live Queue
                </span>
              </div>

              <h2 className="mt-5 text-2xl font-extrabold text-slate-900">
                Physician Consultation Dashboard
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Real-time OPD queue prioritized by Red-Flag emergency alerts first, opening
                structured physician-ready clinical summaries with inline Accept / Edit / Reject
                control and one-click ABDM HL7 FHIR R4 export.
              </p>

              <ul className="mt-5 space-y-2 text-sm text-slate-700">
                <li className="flex items-center gap-2">
                  <AlertOctagon className="h-4 w-4 text-red-600 shrink-0" aria-hidden="true" />
                  Instant Red-Flag Escalation (ACS Chest Pain, Stroke FAST, Bleeding)
                </li>
                <li className="flex items-center gap-2">
                  <Leaf className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  Dedicated AYUSH Dashavidha Pariksha Clinical Panel
                </li>
                <li className="flex items-center gap-2">
                  <FileJson2 className="h-4 w-4 text-teal-600 shrink-0" aria-hidden="true" />
                  ABDM / HL7 FHIR R4 Document Bundle Export Drawer
                </li>
              </ul>
            </div>

            <Link
              href="/doctor"
              className="mt-7 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-slate-800"
            >
              Open Physician Dashboard
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Clinical Capabilities Grid */}
        <section className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-extrabold text-slate-900">SOCRATES + AYUSH Ontology</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Adaptive branching maps chief complaints to structured Site, Onset, Character,
              Radiation, Associations, Timing, Exacerbating factors &amp; Severity, plus Prakriti,
              Vikriti, Agni, Koshtha &amp; Ahara-Vihara.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-extrabold text-slate-900">Zero-Crash Demo Resilience</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Connects live to Gemini (`@google/genai`) and Supabase PostgreSQL when keys are
              configured, and falls back gracefully to pre-seeded clinical data &amp; deterministic
              triage when offline or unconfigured.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-extrabold text-slate-900">ABHA &amp; DPDP Act 2023</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Granular audio-guided consent toggles with audit timestamps, linked directly to
              14-digit ABHA Health IDs inside NRCeS NDHM HL7 FHIR R4 JSON bundles.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
