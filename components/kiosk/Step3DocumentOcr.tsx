"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileText,
  FlaskConical,
  Loader2,
  Pill,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { KIOSK_STRINGS } from "@/lib/clinical-ontology";
import type { DigitizedDocument, SupportedLanguage } from "@/lib/types";

interface Step3Props {
  language: SupportedLanguage;
  consentOcr: boolean;
  documents: DigitizedDocument[];
  onAddDocument: (doc: DigitizedDocument) => void;
  onRemoveDocument: (id: string) => void;
  isSubmitting: boolean;
  onBack: () => void;
  onSubmitEncounter: () => void;
}

export function Step3DocumentOcr({
  language,
  consentOcr,
  documents,
  onAddDocument,
  onRemoveDocument,
  isSubmitting,
  onBack,
  onSubmitEncounter,
}: Step3Props) {
  const t = KIOSK_STRINGS[language];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);

  const handleFileUpload = async (file: File) => {
    setIsExtracting(true);
    setExtractError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/ai/ocr", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("OCR extraction failed");
      const data = await res.json();
      if (data.document) {
        onAddDocument(data.document);
      }
    } catch {
      setExtractError("Could not extract this file. Try another image/PDF or load a demo report.");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSamplePreset = async (samplePreset: "lab_report" | "prescription") => {
    setIsExtracting(true);
    setExtractError(null);
    try {
      const res = await fetch("/api/ai/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ samplePreset }),
      });
      if (!res.ok) throw new Error("Sample extraction failed");
      const data = await res.json();
      if (data.document) {
        onAddDocument(data.document);
      }
    } catch {
      setExtractError("Demo extraction failed. Please try again.");
    } finally {
      setIsExtracting(false);
    }
  };

  // Sort chronologically (newest first)
  const chronologicalDocs = [...documents].sort((a, b) =>
    b.document_date.localeCompare(a.document_date)
  );

  return (
    <div className="space-y-6">
      {!consentOcr && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Document OCR consent was toggled off in Step 1. You can go back to enable it, or continue
          directly to generate your OPD token.
        </div>
      )}

      {/* Upload & Demo Triggers */}
      {consentOcr && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            className="visually-hidden"
            id="medical-doc-upload"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                handleFileUpload(file);
                e.target.value = "";
              }
            }}
          />

          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-teal-300 bg-teal-50/40 p-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm">
              {isExtracting ? (
                <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
              ) : (
                <UploadCloud className="h-7 w-7" aria-hidden="true" />
              )}
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              {isExtracting ? t.analyzingDoc : t.uploadPrompt}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t.uploadHint}</p>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                disabled={isExtracting}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                <UploadCloud className="h-4 w-4" aria-hidden="true" />
                Choose Image / PDF
              </button>

              <button
                type="button"
                disabled={isExtracting}
                onClick={() => handleSamplePreset("lab_report")}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-teal-300 bg-white px-4 py-2.5 text-sm font-semibold text-teal-800 transition hover:bg-teal-50 disabled:opacity-50 cursor-pointer"
              >
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                {t.sampleLabBtn}
              </button>

              <button
                type="button"
                disabled={isExtracting}
                onClick={() => handleSamplePreset("prescription")}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                <Pill className="h-4 w-4" aria-hidden="true" />
                {t.sampleRxBtn}
              </button>
            </div>
          </div>

          {extractError && (
            <p role="alert" className="mt-3 text-sm font-medium text-red-700">
              {extractError}
            </p>
          )}
        </section>
      )}

      {/* Chronological Extracted Timeline */}
      {chronologicalDocs.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Chronological Digitized Medical Timeline ({chronologicalDocs.length})
            </h3>
            <span className="text-xs font-medium text-slate-500">Ordered newest → oldest</span>
          </div>

          <div className="space-y-4">
            {chronologicalDocs.map((doc) => (
              <article
                key={doc.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        doc.document_type === "lab_report"
                          ? "bg-indigo-50 text-indigo-700"
                          : "bg-teal-50 text-teal-700"
                      }`}
                    >
                      {doc.document_type === "lab_report" ? (
                        <FlaskConical className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-slate-900">{doc.file_name}</h4>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          <Calendar className="h-3 w-3" aria-hidden="true" />
                          {doc.document_date}
                        </span>
                        {doc.has_abnormal_values && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            Abnormal Labs Detected
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {doc.source_facility} •{" "}
                        {doc.extraction_source === "gemini"
                          ? "Extracted via Gemini Vision"
                          : "Extracted via Demo OCR Pipeline"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveDocument(doc.id)}
                    aria-label={`Remove ${doc.file_name}`}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-3 text-sm text-slate-700">{doc.raw_summary}</p>

                {doc.extracted_diagnoses.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {doc.extracted_diagnoses.map((dx) => (
                      <span
                        key={dx}
                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                      >
                        Dx: {dx}
                      </span>
                    ))}
                  </div>
                )}

                {doc.extracted_labs.length > 0 && (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <caption className="visually-hidden">
                        Extracted laboratory values from {doc.file_name}
                      </caption>
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                          <th scope="col" className="py-2 pr-3">Parameter</th>
                          <th scope="col" className="py-2 pr-3">Result</th>
                          <th scope="col" className="py-2 pr-3">Reference Range</th>
                          <th scope="col" className="py-2">Flag</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {doc.extracted_labs.map((lab) => {
                          const abnormal = lab.status !== "NORMAL";
                          return (
                            <tr
                              key={lab.name}
                              className={abnormal ? "bg-red-50/70 font-semibold" : ""}
                            >
                              <td className="py-2 pr-3 text-slate-900">{lab.name}</td>
                              <td
                                className={`py-2 pr-3 ${
                                  abnormal ? "text-red-700 font-bold" : "text-slate-800"
                                }`}
                              >
                                {lab.value} {lab.unit}
                              </td>
                              <td className="py-2 pr-3 text-slate-500">{lab.referenceRange}</td>
                              <td className="py-2">
                                <span
                                  className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${
                                    lab.status === "CRITICAL"
                                      ? "bg-red-600 text-white"
                                      : lab.status === "HIGH"
                                        ? "bg-red-100 text-red-800"
                                        : lab.status === "LOW"
                                          ? "bg-amber-100 text-amber-900"
                                          : "bg-emerald-100 text-emerald-800"
                                  }`}
                                >
                                  {lab.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {doc.extracted_medications.length > 0 && (
                  <div className="mt-4 space-y-1.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Extracted Medications &amp; Dosages
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {doc.extracted_medications.map((m, idx) => (
                        <div
                          key={`${m.name}-${idx}`}
                          className="flex items-center justify-between rounded-xl border border-teal-100 bg-teal-50/50 px-3 py-2 text-xs"
                        >
                          <span className="font-bold text-teal-950">
                            {m.name} {m.dosage}
                          </span>
                          <span className="text-teal-800">{m.frequency}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Navigation Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting}
          className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          {t.backBtn}
        </button>

        <button
          type="button"
          onClick={onSubmitEncounter}
          disabled={isSubmitting}
          className="inline-flex min-h-[56px] items-center gap-2.5 rounded-2xl bg-teal-600 px-8 py-3.5 text-lg font-bold text-white shadow-md transition hover:bg-teal-700 disabled:opacity-60 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              Generating Clinical Summary...
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              {t.skipOrContinue}
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
