"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  Bone,
  Brain,
  CheckCircle2,
  HeartPulse,
  Leaf,
  Loader2,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Stethoscope,
  Thermometer,
  Volume2,
  Wind,
} from "lucide-react";
import {
  AYUSH_PARIKSHA_FIELDS,
  CHIEF_COMPLAINTS,
  COMMON_ALLERGIES,
  COMMON_PAST_CONDITIONS,
  KIOSK_STRINGS,
  type ChiefComplaintOption,
} from "@/lib/clinical-ontology";
import {
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  speakText,
  stopSpeaking,
  type SpeechRecognitionInstance,
} from "@/lib/speech";
import type {
  ClinicalMode,
  ConversationTurn,
  DashavidhaPariksha,
  RedFlagDetectionResult,
  SocratesData,
  SupportedLanguage,
} from "@/lib/types";

interface Step2Props {
  language: SupportedLanguage;
  clinicalMode: ClinicalMode;
  onModeChange: (mode: ClinicalMode) => void;
  patientName: string;
  abhaId: string;
  chiefComplaintId: string;
  chiefComplaintText: string;
  onSelectComplaint: (id: string, text: string) => void;
  conversation: ConversationTurn[];
  onUpdateConversation: (turns: ConversationTurn[]) => void;
  socratesData: SocratesData;
  onUpdateSocrates: (patch: Partial<SocratesData>) => void;
  ayushPariksha: DashavidhaPariksha;
  onUpdateAyush: (patch: Partial<DashavidhaPariksha>) => void;
  pastConditions: string[];
  onTogglePastCondition: (cond: string) => void;
  allergies: string[];
  onToggleAllergy: (allergy: string) => void;
  currentMedicationsInput: string;
  onChangeMedicationsInput: (val: string) => void;
  redFlag: RedFlagDetectionResult | null;
  onRedFlagDetected: (rf: RedFlagDetectionResult) => void;
  onBack: () => void;
  onNext: () => void;
}

const COMPLAINT_ICONS: Record<ChiefComplaintOption["icon"], typeof HeartPulse> = {
  heart: HeartPulse,
  thermometer: Thermometer,
  wind: Wind,
  brain: Brain,
  activity: Activity,
  bone: Bone,
  stethoscope: Stethoscope,
  shield: ShieldAlert,
};

export function Step2HistoryEngine({
  language,
  clinicalMode,
  onModeChange,
  patientName,
  abhaId,
  chiefComplaintId,
  chiefComplaintText,
  onSelectComplaint,
  conversation,
  onUpdateConversation,
  socratesData,
  onUpdateSocrates,
  ayushPariksha,
  onUpdateAyush,
  pastConditions,
  onTogglePastCondition,
  allergies,
  onToggleAllergy,
  currentMedicationsInput,
  onChangeMedicationsInput,
  redFlag,
  onRedFlagDetected,
  onBack,
  onNext,
}: Step2Props) {
  const t = KIOSK_STRINGS[language];
  const [suggestedChips, setSuggestedChips] = useState<string[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoadingQuestion, setIsLoadingQuestion] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [questionSource, setQuestionSource] = useState<"gemini" | "demo_fallback" | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSpeechSupported(isSpeechRecognitionSupported());
    return () => {
      recognitionRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [conversation, isLoadingQuestion]);

  const askAdaptiveEngine = async (params: {
    complaintId: string;
    complaintText: string;
    nextConversation: ConversationTurn[];
    latestAnswer?: string;
    nextSocrates?: SocratesData;
  }) => {
    setIsLoadingQuestion(true);
    try {
      const res = await fetch("/api/ai/question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          clinicalMode,
          chiefComplaintId: params.complaintId,
          chiefComplaintText: params.complaintText,
          conversation: params.nextConversation,
          socratesData: params.nextSocrates ?? socratesData,
          latestPatientAnswer: params.latestAnswer,
        }),
      });
      if (!res.ok) throw new Error("Adaptive question failed");
      const data = await res.json();

      setQuestionSource(data.source);
      if (data.extractedSocratesUpdate) {
        onUpdateSocrates(data.extractedSocratesUpdate);
      }
      setSuggestedChips(data.suggestedChips ?? []);
      setIsComplete(Boolean(data.isComplete));

      const assistantTurn: ConversationTurn = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.nextQuestion,
        timestamp: new Date().toISOString(),
        socratesDimension: data.dimension === "done" ? undefined : data.dimension,
      };
      onUpdateConversation([...params.nextConversation, assistantTurn]);

      if (autoSpeak && data.nextQuestion) {
        speakText(data.nextQuestion, language);
      }

      if (data.redFlag?.isRedFlag) {
        onRedFlagDetected(data.redFlag);
        // Push live emergency alert straight to Doctor/Triage dashboard
        fetch("/api/alerts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            patientName,
            abhaId,
            severity: data.redFlag.severity === "HIGH" ? "HIGH" : "CRITICAL",
            triggeredKeywords: data.redFlag.triggeredKeywords,
            alertMessage: data.redFlag.alertMessage,
            recommendedAction: data.redFlag.recommendedAction,
          }),
        }).catch(() => {});
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingQuestion(false);
    }
  };

  const handleComplaintClick = async (option: ChiefComplaintOption) => {
    const label = option.label[language];
    onSelectComplaint(option.id, option.clinicalName);
    const initialTurn: ConversationTurn = {
      id: `p-${Date.now()}`,
      role: "patient",
      text: `${label} (${option.clinicalName})`,
      timestamp: new Date().toISOString(),
      socratesDimension: "chief_complaint",
    };
    const nextConv = [initialTurn];
    onUpdateConversation(nextConv);
    setIsComplete(false);
    await askAdaptiveEngine({
      complaintId: option.id,
      complaintText: option.clinicalName,
      nextConversation: nextConv,
      latestAnswer: option.clinicalName,
      nextSocrates: { site: option.clinicalName },
    });
  };

  const handleSendAnswer = async (rawAnswer?: string) => {
    const answer = (rawAnswer ?? inputText).trim();
    if (!answer || isLoadingQuestion) return;

    setInputText("");
    const activeComplaintId = chiefComplaintId || "default";
    const activeComplaintText = chiefComplaintText || answer;
    if (!chiefComplaintText) {
      onSelectComplaint("default", answer);
    }

    const patientTurn: ConversationTurn = {
      id: `p-${Date.now()}`,
      role: "patient",
      text: answer,
      timestamp: new Date().toISOString(),
    };
    const nextConv = [...conversation, patientTurn];
    onUpdateConversation(nextConv);

    await askAdaptiveEngine({
      complaintId: activeComplaintId,
      complaintText: activeComplaintText,
      nextConversation: nextConv,
      latestAnswer: answer,
    });
  };

  const toggleVoiceListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const rec = createSpeechRecognition(language);
    if (!rec) return;
    recognitionRef.current = rec;
    setIsListening(true);

    let finalTranscript = "";
    rec.onresult = (event) => {
      let combined = "";
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      finalTranscript = combined;
      setInputText(combined);
    };
    rec.onerror = () => {
      setIsListening(false);
    };
    rec.onend = () => {
      setIsListening(false);
      if (finalTranscript.trim()) {
        setInputText(finalTranscript.trim());
      }
    };
    try {
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const socratesCollectedEntries = Object.entries(socratesData).filter(([, v]) => Boolean(v));

  return (
    <div className="space-y-6">
      {/* Red-Flag Priority Alert Banner */}
      {redFlag?.isRedFlag && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-red-600 bg-red-50 p-5 shadow-md"
        >
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
              <AlertOctagon className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold tracking-tight text-red-900">
                {t.redFlagBannerTitle}
              </h2>
              <p className="text-sm font-medium text-red-800">{t.redFlagBannerBody}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {redFlag.reasons.map((r) => (
                  <span
                    key={r}
                    className="inline-flex items-center rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white"
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clinical Mode Switch: Allopathic vs AYUSH */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Clinical OPD Mode">
          <button
            type="button"
            aria-pressed={clinicalMode === "allopathic"}
            onClick={() => onModeChange("allopathic")}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition cursor-pointer ${
              clinicalMode === "allopathic"
                ? "bg-teal-700 text-white shadow-sm"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Stethoscope className="h-4 w-4" aria-hidden="true" />
            {t.allopathicMode}
          </button>
          <button
            type="button"
            aria-pressed={clinicalMode === "ayush"}
            onClick={() => onModeChange("ayush")}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition cursor-pointer ${
              clinicalMode === "ayush"
                ? "bg-emerald-700 text-white shadow-sm"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-emerald-50"
            }`}
          >
            <Leaf className="h-4 w-4" aria-hidden="true" />
            {t.ayushMode}
          </button>
        </div>

        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={autoSpeak}
            onChange={(e) => {
              setAutoSpeak(e.target.checked);
              if (!e.target.checked) stopSpeaking();
            }}
            className="h-4 w-4 accent-teal-600"
          />
          <Volume2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
          Auto-read questions
        </label>
      </div>

      {/* Icon-Driven Chief Complaint Grid */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">{t.chooseChiefComplaint}</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CHIEF_COMPLAINTS.map((opt) => {
            const Icon = COMPLAINT_ICONS[opt.icon];
            const isSelected = chiefComplaintId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleComplaintClick(opt)}
                className={`flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-2xl border-2 p-3 text-center transition cursor-pointer ${
                  isSelected
                    ? "border-teal-600 bg-teal-50 text-teal-950 shadow-sm"
                    : "border-slate-200 bg-slate-50/60 text-slate-800 hover:border-teal-300 hover:bg-white"
                }`}
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    opt.urgencyHint === "high"
                      ? isSelected
                        ? "bg-red-600 text-white"
                        : "bg-red-50 text-red-600"
                      : isSelected
                        ? "bg-teal-600 text-white"
                        : "bg-teal-50 text-teal-700"
                  }`}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold leading-tight">
                  {opt.label[language]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Conversational SOCRATES Adaptive Interview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              SOCRATES Adaptive Clinical Interview
            </h2>
            <p className="text-xs text-slate-500">
              Tap quick replies or press the microphone to answer naturally
            </p>
          </div>
          {questionSource && (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
              {questionSource === "gemini" ? "Gemini Adaptive Engine" : "Ontology Guided Engine"}
            </span>
          )}
        </div>

        {/* Chat History */}
        <div className="mt-4 max-h-[300px] space-y-3 overflow-y-auto pr-1">
          {conversation.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm text-slate-500">
              Tap a symptom icon above or speak into the microphone below to begin.
            </div>
          ) : (
            conversation.map((turn) => (
              <div
                key={turn.id}
                className={`flex ${turn.role === "patient" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    turn.role === "patient"
                      ? "bg-teal-700 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-900"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span>{turn.text}</span>
                    {turn.role === "assistant" && (
                      <button
                        type="button"
                        onClick={() => speakText(turn.text, language)}
                        aria-label={`${t.readAloud}: ${turn.text}`}
                        className="shrink-0 rounded-lg p-1 text-teal-700 hover:bg-teal-100 cursor-pointer"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          {isLoadingQuestion && (
            <div className="flex items-center gap-2 text-sm text-teal-700">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Analyzing symptoms &amp; preparing next clinical question...</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Tap-Friendly Multiple-Choice Chips */}
        {suggestedChips.length > 0 && !isLoadingQuestion && (
          <div className="mt-4 flex flex-wrap gap-2">
            {suggestedChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleSendAnswer(chip)}
                className="min-h-[48px] rounded-xl border-2 border-teal-200 bg-teal-50/70 px-4 py-2 text-left text-sm font-semibold text-teal-900 transition hover:border-teal-500 hover:bg-teal-100 cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {/* Multimodal Voice + Text Bar */}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={toggleVoiceListening}
            disabled={!speechSupported}
            aria-pressed={isListening}
            className={`inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              !speechSupported
                ? "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400"
                : isListening
                  ? "animate-pulse bg-red-600 text-white shadow-md cursor-pointer"
                  : "border-2 border-teal-600 bg-white text-teal-700 hover:bg-teal-50 cursor-pointer"
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="h-5 w-5" aria-hidden="true" />
                {t.listeningText}
              </>
            ) : (
              <>
                <Mic className="h-5 w-5" aria-hidden="true" />
                {speechSupported ? t.speakBtn : "Voice N/A"}
              </>
            )}
          </button>

          <div className="flex flex-1 gap-2">
            <label htmlFor="kiosk-chat-input" className="visually-hidden">
              {t.typeOrSpeakPlaceholder}
            </label>
            <input
              id="kiosk-chat-input"
              type="text"
              value={inputText}
              enterKeyHint="send"
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  handleSendAnswer();
                }
              }}
              placeholder={t.typeOrSpeakPlaceholder}
              className="min-h-[52px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600"
            />
            <button
              type="button"
              onClick={() => handleSendAnswer()}
              disabled={!inputText.trim() || isLoadingQuestion}
              className="inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {t.sendAnswer}
            </button>
          </div>
        </div>

        {/* Captured SOCRATES Pill Preview */}
        {socratesCollectedEntries.length > 0 && (
          <div className="mt-4 rounded-xl bg-slate-50 p-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
              Captured SOCRATES Parameters
            </div>
            <div className="flex flex-wrap gap-2">
              {socratesCollectedEntries.map(([key, value]) => (
                <span
                  key={key}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
                >
                  <strong className="capitalize text-teal-800">{key}:</strong> {value}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* AYUSH Dashavidha Pariksha Section (shown when AYUSH Mode toggled) */}
      {clinicalMode === "ayush" && (
        <section className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <Leaf className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-emerald-950">
                AYUSH Dashavidha Pariksha Assessment
              </h2>
              <p className="text-xs text-emerald-800">
                Tap the option closest to your body constitution, digestion, and daily routine
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {AYUSH_PARIKSHA_FIELDS.map((field) => (
              <fieldset key={field.key} className="rounded-xl border border-emerald-200 bg-white p-4">
                <legend className="px-1 text-sm font-bold text-slate-900">
                  {field.title[language]}
                </legend>
                <p className="mb-2.5 text-xs text-slate-500">{field.subtitle[language]}</p>
                <div className="flex flex-wrap gap-2">
                  {field.options.map((opt) => {
                    const selected = ayushPariksha[field.key] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onUpdateAyush({ [field.key]: opt.value })}
                        className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                          selected
                            ? "border-emerald-700 bg-emerald-700 text-white shadow-xs"
                            : "border-slate-200 bg-slate-50 text-slate-800 hover:border-emerald-400"
                        }`}
                      >
                        {opt.label[language]}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        </section>
      )}

      {/* Past Conditions, Medications & Allergies */}
      <section className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:grid-cols-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{t.pastHistoryTitle}</h3>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {COMMON_PAST_CONDITIONS.map((cond) => {
              const active = pastConditions.includes(cond);
              return (
                <button
                  key={cond}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onTogglePastCondition(cond)}
                  className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "border-teal-600 bg-teal-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300"
                  }`}
                >
                  {cond}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-900">{t.allergiesTitle}</h3>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {COMMON_ALLERGIES.map((allergy) => {
              const active = allergies.includes(allergy);
              return (
                <button
                  key={allergy}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleAllergy(allergy)}
                  className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "border-amber-600 bg-amber-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300"
                  }`}
                >
                  {allergy}
                </button>
              );
            })}
          </div>
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="kiosk-current-meds"
            className="block text-sm font-bold text-slate-900"
          >
            Current Regular Medications (Optional — comma separated)
          </label>
          <input
            id="kiosk-current-meds"
            type="text"
            value={currentMedicationsInput}
            onChange={(e) => onChangeMedicationsInput(e.target.value)}
            placeholder="e.g. Metformin 500mg BD, Telmisartan 40mg OD"
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600"
          />
        </div>
      </section>

      {/* Navigation Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          {t.backBtn}
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!chiefComplaintText.trim()}
          className="inline-flex min-h-[56px] items-center gap-2.5 rounded-2xl bg-teal-600 px-8 py-3.5 text-lg font-bold text-white shadow-md transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          {isComplete ? t.continueBtn : `${t.continueBtn} →`}
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
