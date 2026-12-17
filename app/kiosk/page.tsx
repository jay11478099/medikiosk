"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, HeartPulse, Stethoscope } from "lucide-react";
import { SystemStatusBadge } from "@/components/SystemStatusBadge";
import { Step1IdentifyConsent, type Step1State } from "@/components/kiosk/Step1IdentifyConsent";
import { Step2HistoryEngine } from "@/components/kiosk/Step2HistoryEngine";
import { Step3DocumentOcr } from "@/components/kiosk/Step3DocumentOcr";
import { Step4Confirmation } from "@/components/kiosk/Step4Confirmation";
import { DEMO_PATIENTS, KIOSK_STRINGS, LANGUAGE_META } from "@/lib/clinical-ontology";
import { stopSpeaking } from "@/lib/speech";
import type {
  ConversationTurn,
  DashavidhaPariksha,
  DigitizedDocument,
  EncounterRecord,
  RedFlagDetectionResult,
  SocratesData,
} from "@/lib/types";

const INITIAL_STEP1: Step1State = {
  language: "en",
  clinicalMode: "allopathic",
  abhaId: "",
  fullName: "",
  age: "",
  gender: "Male",
  phone: "",
  consentIntake: true,
  consentOcr: true,
  consentAbdm: true,
};

const INITIAL_AYUSH: DashavidhaPariksha = {
  prakriti: "Vata-Kapha",
  vikriti: "Vata-pradhana (Pain, stiffness, dryness, anxiety)",
  agni: "Vishamagni (Irregular appetite, gas)",
  koshtha: "Madhyama Koshtha (Normal formed daily)",
  aharaVihara: "Regular warm home-cooked meals, active routine, sound sleep",
};

export default function KioskPage() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [step1, setStep1] = useState<Step1State>(INITIAL_STEP1);
  const [chiefComplaintId, setChiefComplaintId] = useState("");
  const [chiefComplaintText, setChiefComplaintText] = useState("");
  const [conversation, setConversation] = useState<ConversationTurn[]>([]);
  const [socratesData, setSocratesData] = useState<SocratesData>({});
  const [ayushPariksha, setAyushPariksha] = useState<DashavidhaPariksha>(INITIAL_AYUSH);
  const [pastConditions, setPastConditions] = useState<string[]>([]);
  const [allergies, setAllergies] = useState<string[]>(["No Known Allergies (NKDA)"]);
  const [currentMedicationsInput, setCurrentMedicationsInput] = useState("");
  const [redFlag, setRedFlag] = useState<RedFlagDetectionResult | null>(null);
  const [documents, setDocuments] = useState<DigitizedDocument[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedEncounter, setCompletedEncounter] = useState<EncounterRecord | null>(null);

  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const t = KIOSK_STRINGS[step1.language];
  const langMeta = LANGUAGE_META[step1.language];

  // Manage focus & document title on step transitions (Modern Web Guidance)
  useEffect(() => {
    document.title = `Step ${step}: ${t.steps[step - 1]} | MediKiosk Patient Kiosk`;
    headingRef.current?.focus();
  }, [step, t.steps]);

  const handleLoadDemo = (kind: "standard" | "red_flag") => {
    const preset = DEMO_PATIENTS[kind];
    setStep1((prev) => ({
      language: prev.language,
      clinicalMode: preset.mode,
      abhaId: preset.abhaId,
      fullName: preset.fullName,
      age: String(preset.age),
      gender: preset.gender,
      phone: preset.phone,
      consentIntake: true,
      consentOcr: true,
      consentAbdm: true,
    }));
    if (preset.prefillPastConditions) setPastConditions(preset.prefillPastConditions);
    if (preset.prefillAllergies) setAllergies(preset.prefillAllergies);
  };

  const toggleItem = (list: string[], item: string, exclusiveNone?: string): string[] => {
    if (exclusiveNone && item === exclusiveNone) {
      return list.includes(item) ? [] : [item];
    }
    const cleaned = exclusiveNone ? list.filter((x) => x !== exclusiveNone) : list;
    return cleaned.includes(item) ? cleaned.filter((x) => x !== item) : [...cleaned, item];
  };

  const handleSubmitEncounter = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/encounters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient: {
            abhaId: step1.abhaId,
            fullName: step1.fullName,
            age: Number(step1.age) || 35,
            gender: step1.gender,
            phone: step1.phone,
            preferredLanguage: step1.language,
            consentClinicalIntake: step1.consentIntake,
            consentDocumentOcr: step1.consentOcr,
            consentAbdmSync: step1.consentAbdm,
          },
          clinicalMode: step1.clinicalMode,
          chiefComplaintId,
          chiefComplaint: chiefComplaintText || "General OPD Consultation",
          socratesData,
          ayushPariksha: step1.clinicalMode === "ayush" ? ayushPariksha : null,
          pastConditions,
          allergies,
          currentMedicationsInput,
          conversationLog: conversation,
          documents,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Could not submit intake");
      }
      const data = await res.json();
      setCompletedEncounter(data.encounter);
      setStep(4);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to generate clinical summary");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearSession = () => {
    stopSpeaking();
    setStep1(INITIAL_STEP1);
    setChiefComplaintId("");
    setChiefComplaintText("");
    setConversation([]);
    setSocratesData({});
    setAyushPariksha(INITIAL_AYUSH);
    setPastConditions([]);
    setAllergies(["No Known Allergies (NKDA)"]);
    setCurrentMedicationsInput("");
    setRedFlag(null);
    setDocuments([]);
    setCompletedEncounter(null);
    setSubmitError(null);
    setStep(1);
  };

  const stepHeaders: Record<1 | 2 | 3 | 4, { title: string; subtitle: string }> = {
    1: { title: t.step1Title, subtitle: t.step1Subtitle },
    2: { title: t.step2Title, subtitle: t.step2Subtitle },
    3: { title: t.step3Title, subtitle: t.step3Subtitle },
    4: { title: t.step4Title, subtitle: t.step4Subtitle },
  };

  return (
    <div className="min-h-screen bg-slate-50" lang={langMeta.htmlLang}>
      {/* Top Kiosk Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              aria-label="Back to MediKiosk home"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
                <HeartPulse className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-base font-extrabold tracking-tight text-slate-900">
                  {t.kioskTitle}
                </div>
                <div className="text-xs text-slate-500">ABDM • DPDP Act 2023 Compliant</div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SystemStatusBadge compact />
            <Link
              href="/doctor"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100"
            >
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              Doctor Dashboard
            </Link>
          </div>
        </div>

        {/* Accessible 4-Step Progress Tracker */}
        <nav aria-label="Kiosk intake progress" className="border-t border-slate-100 bg-slate-50/80">
          <ol className="mx-auto grid max-w-5xl grid-cols-4 gap-2 px-4 py-2.5 sm:px-6">
            {t.steps.map((label, idx) => {
              const stepNum = (idx + 1) as 1 | 2 | 3 | 4;
              const isCurrent = step === stepNum;
              const isDone = step > stepNum;
              return (
                <li
                  key={label}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                    isCurrent
                      ? "bg-teal-600 text-white shadow-xs"
                      : isDone
                        ? "bg-teal-50 text-teal-800"
                        : "text-slate-400"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      isCurrent
                        ? "bg-white text-teal-700"
                        : isDone
                          ? "bg-teal-600 text-white"
                          : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : stepNum}
                  </span>
                  <span className="hidden truncate sm:inline">{label}</span>
                </li>
              );
            })}
          </ol>
        </nav>
      </header>

      {/* Main Kiosk Stage */}
      <main id="main-content" className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            {stepHeaders[step].title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 sm:text-base">{stepHeaders[step].subtitle}</p>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
          >
            {submitError}
          </div>
        )}

        {step === 1 && (
          <Step1IdentifyConsent
            state={step1}
            onChange={(patch) => setStep1((prev) => ({ ...prev, ...patch }))}
            onLoadDemo={handleLoadDemo}
            onNext={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <Step2HistoryEngine
            language={step1.language}
            clinicalMode={step1.clinicalMode}
            onModeChange={(mode) => setStep1((prev) => ({ ...prev, clinicalMode: mode }))}
            patientName={step1.fullName}
            abhaId={step1.abhaId}
            chiefComplaintId={chiefComplaintId}
            chiefComplaintText={chiefComplaintText}
            onSelectComplaint={(id, text) => {
              setChiefComplaintId(id);
              setChiefComplaintText(text);
            }}
            conversation={conversation}
            onUpdateConversation={setConversation}
            socratesData={socratesData}
            onUpdateSocrates={(patch) => setSocratesData((prev) => ({ ...prev, ...patch }))}
            ayushPariksha={ayushPariksha}
            onUpdateAyush={(patch) => setAyushPariksha((prev) => ({ ...prev, ...patch }))}
            pastConditions={pastConditions}
            onTogglePastCondition={(c) =>
              setPastConditions((prev) => toggleItem(prev, c, "None"))
            }
            allergies={allergies}
            onToggleAllergy={(a) =>
              setAllergies((prev) => toggleItem(prev, a, "No Known Allergies (NKDA)"))
            }
            currentMedicationsInput={currentMedicationsInput}
            onChangeMedicationsInput={setCurrentMedicationsInput}
            redFlag={redFlag}
            onRedFlagDetected={setRedFlag}
            onBack={() => setStep(1)}
            onNext={() => setStep(3)}
          />
        )}

        {step === 3 && (
          <Step3DocumentOcr
            language={step1.language}
            consentOcr={step1.consentOcr}
            documents={documents}
            onAddDocument={(doc) => setDocuments((prev) => [doc, ...prev])}
            onRemoveDocument={(id) => setDocuments((prev) => prev.filter((d) => d.id !== id))}
            isSubmitting={isSubmitting}
            onBack={() => setStep(2)}
            onSubmitEncounter={handleSubmitEncounter}
          />
        )}

        {step === 4 && completedEncounter && (
          <Step4Confirmation
            language={step1.language}
            encounter={completedEncounter}
            onFinishAndClear={handleClearSession}
          />
        )}
      </main>
    </div>
  );
}
