"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { KIOSK_STRINGS } from "@/lib/clinical-ontology";
import { speakText, stopSpeaking } from "@/lib/speech";
import type { EncounterRecord, SupportedLanguage } from "@/lib/types";

interface Step4Props {
  language: SupportedLanguage;
  encounter: EncounterRecord;
  onFinishAndClear: () => void;
}

export function Step4Confirmation({
  language,
  encounter,
  onFinishAndClear,
}: Step4Props) {
  const t = KIOSK_STRINGS[language];
  const [isSpeaking, setIsSpeaking] = useState(false);

  const buildLocalizedRecap = () => {
    if (language === "hi") {
      return `${t.recapPrefix} ${encounter.patient.full_name}, आपका टोकन नंबर ${encounter.token_number} है। मुख्य समस्या: ${encounter.chief_complaint}। ${
        encounter.is_red_flag
          ? "आपातकालीन प्राथमिकता अलर्ट डॉक्टर को भेज दिया गया है। कृपया तुरंत नर्सिंग डेस्क की प्रतीक्षा करें।"
          : "कृपया प्रतीक्षा कक्ष में बैठें, डॉक्टर जल्द ही आपको बुलाएंगे।"
      }`;
    }
    if (language === "gu") {
      return `${t.recapPrefix} ${encounter.patient.full_name}, તમારો ટોકન નંબર ${encounter.token_number} છે. મુખ્ય તકલીફ: ${encounter.chief_complaint}. ${
        encounter.is_red_flag
          ? "તાત્કાલિક ઈમરજન્સી એલર્ટ ડૉક્ટરને મોકલવામાં આવ્યું છે. કૃપા કરીને અહીં જ બેસો."
          : "કૃપા કરીને વેઇટિંગ એરિયામાં બેસો, ડૉક્ટર તમને જલ્દી બોલાવશે."
      }`;
    }
    return `${t.recapPrefix} ${encounter.patient.full_name}, your queue token number is ${encounter.token_number}. Chief complaint recorded: ${encounter.chief_complaint}. ${
      encounter.is_red_flag
        ? "A critical priority alert has been sent to the Emergency Triage team. Please remain seated; a nurse is on the way."
        : "Your structured clinical summary is now on the doctor's screen. Please wait in the OPD lounge."
    }`;
  };

  const recapText = buildLocalizedRecap();

  const handleToggleRecapAudio = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    speakText(recapText, language, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  return (
    <div className="space-y-6">
      <div
        className={`rounded-3xl border-2 p-8 text-center shadow-sm ${
          encounter.is_red_flag
            ? "border-red-500 bg-red-50/70"
            : "border-teal-500 bg-white"
        }`}
      >
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
            encounter.is_red_flag ? "bg-red-600 text-white" : "bg-teal-600 text-white"
          }`}
        >
          {encounter.is_red_flag ? (
            <AlertOctagon className="h-9 w-9" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          )}
        </div>

        <h2 className="mt-4 text-2xl font-extrabold text-slate-900">{t.step4Title}</h2>
        <p className="mt-1 text-slate-600">{t.step4Subtitle}</p>

        {/* Big Queue Token Card */}
        <div className="mx-auto mt-6 max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-widest text-slate-500">
            {t.yourToken}
          </div>
          <div
            className={`mt-1 text-5xl font-black tracking-tight ${
              encounter.is_red_flag ? "text-red-600" : "text-teal-700"
            }`}
          >
            {encounter.token_number}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
              {encounter.patient.full_name} ({encounter.patient.age}
              {encounter.patient.gender[0]})
            </span>
            <span className="rounded-full bg-teal-50 px-3 py-1 text-teal-800">
              ABHA: {encounter.patient.abha_id}
            </span>
            {encounter.is_red_flag && (
              <span className="rounded-full bg-red-600 px-3 py-1 text-white">
                PRIORITY TRIAGE ESCALATED
              </span>
            )}
          </div>
        </div>

        {/* Audio & Text Recap */}
        <div className="mx-auto mt-6 max-w-2xl rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Patient Recap</h3>
            <button
              type="button"
              onClick={handleToggleRecapAudio}
              aria-pressed={isSpeaking}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-800 cursor-pointer"
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                  {t.stopAudio}
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  {t.playRecap}
                </>
              )}
            </button>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-700">{recapText}</p>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onFinishAndClear();
            }}
            className="inline-flex min-h-[56px] items-center gap-2.5 rounded-2xl bg-slate-900 px-7 py-3.5 text-base font-bold text-white shadow-md transition hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            {t.finishAndClear}
          </button>

          <Link
            href={`/doctor?selected=${encodeURIComponent(encounter.id)}`}
            className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl border-2 border-teal-600 bg-white px-6 py-3.5 text-base font-bold text-teal-800 transition hover:bg-teal-50"
          >
            Open on Physician Dashboard
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
