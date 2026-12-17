"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Globe,
  ShieldCheck,
  Sparkles,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  DEMO_PATIENTS,
  KIOSK_STRINGS,
  LANGUAGE_META,
} from "@/lib/clinical-ontology";
import { speakText, stopSpeaking } from "@/lib/speech";
import type { ClinicalMode, SupportedLanguage } from "@/lib/types";

export interface Step1State {
  language: SupportedLanguage;
  clinicalMode: ClinicalMode;
  abhaId: string;
  fullName: string;
  age: string;
  gender: "Male" | "Female" | "Other";
  phone: string;
  consentIntake: boolean;
  consentOcr: boolean;
  consentAbdm: boolean;
}

interface Step1Props {
  state: Step1State;
  onChange: (patch: Partial<Step1State>) => void;
  onLoadDemo: (kind: "standard" | "red_flag") => void;
  onNext: () => void;
}

export function Step1IdentifyConsent({
  state,
  onChange,
  onLoadDemo,
  onNext,
}: Step1Props) {
  const t = KIOSK_STRINGS[state.language];
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAudioToggle = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const ok = speakText(t.consentAudioScript, state.language, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
    if (!ok) {
      setIsSpeaking(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!state.fullName.trim()) {
      setErrorMsg("Please enter your full name or tap 'Load Demo Patient'.");
      document.getElementById("kiosk-full-name")?.focus();
      return;
    }
    const ageNum = Number(state.age);
    if (!state.age || Number.isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
      setErrorMsg("Please enter a valid age between 1 and 120.");
      document.getElementById("kiosk-age")?.focus();
      return;
    }
    if (!state.consentIntake) {
      setErrorMsg("Clinical intake consent is required to proceed to OPD screening.");
      document.getElementById("consent-intake")?.focus();
      return;
    }
    stopSpeaking();
    setIsSpeaking(false);
    setErrorMsg(null);
    onNext();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Quick Demo Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
        <div className="flex items-center gap-2.5 text-sm font-medium text-teal-900">
          <Sparkles className="h-5 w-5 text-teal-600 shrink-0" aria-hidden="true" />
          <span>Fast Demo Presets — auto-fill ABHA ID &amp; patient profile in 1 click:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              onLoadDemo("standard");
              setErrorMsg(null);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 cursor-pointer"
          >
            <User className="h-4 w-4" aria-hidden="true" />
            {t.loadDemoStandard}
          </button>
          <button
            type="button"
            onClick={() => {
              onLoadDemo("red_flag");
              setErrorMsg(null);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 cursor-pointer"
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            {t.loadDemoRedFlag}
          </button>
        </div>
      </div>

      {/* Language Picker */}
      <fieldset className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <legend className="flex items-center gap-2 px-1 text-base font-semibold text-slate-900">
          <Globe className="h-5 w-5 text-teal-600" aria-hidden="true" />
          {t.selectLanguage}
        </legend>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {(["en", "hi", "gu"] as SupportedLanguage[]).map((lang) => {
            const meta = LANGUAGE_META[lang];
            const selected = state.language === lang;
            return (
              <label
                key={lang}
                htmlFor={`lang-${lang}`}
                className={`flex min-h-[60px] cursor-pointer items-center justify-between rounded-xl border-2 px-4 py-3 transition ${
                  selected
                    ? "border-teal-600 bg-teal-50 text-teal-950 shadow-xs"
                    : "border-slate-200 bg-slate-50/50 text-slate-700 hover:border-teal-300"
                }`}
              >
                <span className="flex flex-col">
                  <span className="text-lg font-bold" lang={meta.htmlLang}>
                    {meta.nativeLabel}
                  </span>
                  <span className="text-xs text-slate-500">{meta.label}</span>
                </span>
                <input
                  id={`lang-${lang}`}
                  type="radio"
                  name="kiosk-language"
                  value={lang}
                  checked={selected}
                  onChange={() => {
                    stopSpeaking();
                    setIsSpeaking(false);
                    onChange({ language: lang });
                  }}
                  className="h-5 w-5 accent-teal-600"
                />
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Patient Identification Fields */}
      <fieldset className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <legend className="flex items-center gap-2 px-1 text-base font-semibold text-slate-900">
          <CreditCard className="h-5 w-5 text-teal-600" aria-hidden="true" />
          ABHA ID &amp; Patient Details
        </legend>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="kiosk-abha" className="block text-sm font-semibold text-slate-800">
              {t.abhaLabel}
            </label>
            <p id="abha-hint" className="mt-0.5 text-xs text-slate-500">
              {t.abhaHint}
            </p>
            <input
              id="kiosk-abha"
              name="abhaId"
              type="text"
              inputMode="numeric"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              aria-describedby="abha-hint"
              value={state.abhaId}
              onChange={(e) => onChange({ abhaId: e.target.value })}
              placeholder={DEMO_PATIENTS.standard.abhaId}
              className="mt-1.5 min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600"
            />
          </div>

          <div>
            <label htmlFor="kiosk-full-name" className="block text-sm font-semibold text-slate-800">
              {t.fullNameLabel} <span aria-hidden="true" className="text-red-600">*</span>
            </label>
            <input
              id="kiosk-full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              enterKeyHint="next"
              required
              value={state.fullName}
              onChange={(e) => {
                onChange({ fullName: e.target.value });
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="e.g. Aarav Deshmukh"
              className="mt-1.5 min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="kiosk-age" className="block text-sm font-semibold text-slate-800">
                {t.ageLabel} <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <input
                id="kiosk-age"
                name="age"
                type="text"
                inputMode="numeric"
                enterKeyHint="next"
                required
                value={state.age}
                onChange={(e) => {
                  onChange({ age: e.target.value.replace(/[^\d]/g, "").slice(0, 3) });
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="44"
                className="mt-1.5 min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600"
              />
            </div>

            <div>
              <label htmlFor="kiosk-gender" className="block text-sm font-semibold text-slate-800">
                {t.genderLabel}
              </label>
              <select
                id="kiosk-gender"
                name="gender"
                value={state.gender}
                onChange={(e) =>
                  onChange({ gender: e.target.value as "Male" | "Female" | "Other" })
                }
                className="mt-1.5 min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:border-teal-600"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="kiosk-phone" className="block text-sm font-semibold text-slate-800">
              {t.phoneLabel}
            </label>
            <input
              id="kiosk-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              enterKeyHint="done"
              value={state.phone}
              onChange={(e) => onChange({ phone: e.target.value })}
              placeholder="+91 98XXX XXXXX"
              className="mt-1.5 min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600"
            />
          </div>
        </div>
      </fieldset>

      {/* Audio-Guided DPDP Act 2023 / ABDM Granular Consent */}
      <fieldset className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <legend className="flex items-center gap-2 px-1 text-base font-semibold text-slate-900">
          <ShieldCheck className="h-5 w-5 text-teal-600" aria-hidden="true" />
          {t.consentHeading}
        </legend>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">{t.consentSubtext}</p>
          <button
            type="button"
            onClick={handleAudioToggle}
            aria-pressed={isSpeaking}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition cursor-pointer ${
              isSpeaking
                ? "border-teal-600 bg-teal-600 text-white"
                : "border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100"
            }`}
          >
            {isSpeaking ? (
              <>
                <VolumeX className="h-4 w-4" aria-hidden="true" />
                {t.stopAudio}
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                {t.playAudioConsent}
              </>
            )}
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <label
            htmlFor="consent-intake"
            className="flex min-h-[56px] cursor-pointer items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-teal-300"
          >
            <input
              id="consent-intake"
              type="checkbox"
              checked={state.consentIntake}
              onChange={(e) => {
                onChange({ consentIntake: e.target.checked });
                if (errorMsg) setErrorMsg(null);
              }}
              className="mt-0.5 h-6 w-6 shrink-0 accent-teal-600"
            />
            <span className="text-sm font-medium text-slate-800">{t.consentIntake}</span>
          </label>

          <label
            htmlFor="consent-ocr"
            className="flex min-h-[56px] cursor-pointer items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-teal-300"
          >
            <input
              id="consent-ocr"
              type="checkbox"
              checked={state.consentOcr}
              onChange={(e) => onChange({ consentOcr: e.target.checked })}
              className="mt-0.5 h-6 w-6 shrink-0 accent-teal-600"
            />
            <span className="text-sm font-medium text-slate-800">{t.consentOcr}</span>
          </label>

          <label
            htmlFor="consent-abdm"
            className="flex min-h-[56px] cursor-pointer items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-teal-300"
          >
            <input
              id="consent-abdm"
              type="checkbox"
              checked={state.consentAbdm}
              onChange={(e) => onChange({ consentAbdm: e.target.checked })}
              className="mt-0.5 h-6 w-6 shrink-0 accent-teal-600"
            />
            <span className="text-sm font-medium text-slate-800">{t.consentAbdm}</span>
          </label>
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" aria-hidden="true" />
          <span>Consent is revocable anytime &amp; logged with DPDP Act 2023 audit timestamp.</span>
        </div>
      </fieldset>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {errorMsg}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl bg-teal-600 px-8 py-3.5 text-lg font-bold text-white shadow-md transition hover:bg-teal-700 cursor-pointer"
        >
          {t.continueBtn}
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
