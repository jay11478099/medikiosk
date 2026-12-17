"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileJson2,
  FileText,
  FlaskConical,
  Leaf,
  Pill,
  Save,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  XCircle,
} from "lucide-react";
import { LANGUAGE_META } from "@/lib/clinical-ontology";
import type { ClinicalSummary, EncounterRecord, EncounterStatus } from "@/lib/types";

interface WorkspaceProps {
  encounter: EncounterRecord;
  onOpenFhir: () => void;
  onSaveEncounter: (patch: {
    status?: EncounterStatus;
    clinical_summary?: ClinicalSummary;
    physician_notes?: string;
  }) => Promise<void>;
}

export function ClinicalSummaryWorkspace({
  encounter,
  onOpenFhir,
  onSaveEncounter,
}: WorkspaceProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [draftSummary, setDraftSummary] = useState<ClinicalSummary>(encounter.clinical_summary);
  const [physicianNotes, setPhysicianNotes] = useState(encounter.physician_notes ?? "");

  // Only reset draft when switching to a different patient or after an explicit server update (not while editing)
  const lastEncounterIdRef = useRef(encounter.id);
  useEffect(() => {
    if (lastEncounterIdRef.current !== encounter.id) {
      lastEncounterIdRef.current = encounter.id;
      setDraftSummary(encounter.clinical_summary);
      setPhysicianNotes(encounter.physician_notes ?? "");
      setIsEditing(false);
      setFeedback(null);
    } else if (!isEditing) {
      setDraftSummary(encounter.clinical_summary);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encounter.id, encounter.updated_at]);

  const handleAction = async (status: EncounterStatus, message: string) => {
    setIsSaving(true);
    setFeedback(null);
    try {
      await onSaveEncounter({
        status,
        clinical_summary: draftSummary,
        physician_notes: physicianNotes,
      });
      setIsEditing(false);
      setFeedback(message);
    } finally {
      setIsSaving(false);
    }
  };

  const chronologicalDocs = [...encounter.documents].sort((a, b) =>
    b.document_date.localeCompare(a.document_date)
  );
  const abnormalLabs = chronologicalDocs.flatMap((d) =>
    d.extracted_labs
      .filter((l) => l.status !== "NORMAL")
      .map((l) => ({ ...l, date: d.document_date, source: d.source_facility || d.file_name }))
  );

  const pariksha =
    draftSummary.dashavidhaPariksha || encounter.ayush_pariksha || undefined;

  const statusBadgeStyle: Record<EncounterStatus, string> = {
    waiting: "bg-slate-100 text-slate-700 border-slate-200",
    in_review: "bg-blue-50 text-blue-800 border-blue-200",
    accepted: "bg-emerald-50 text-emerald-800 border-emerald-200",
    rejected: "bg-amber-50 text-amber-800 border-amber-200",
  };

  return (
    <div className="space-y-5">
      {/* Patient Identity & Triage Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-lg px-2.5 py-1 text-sm font-black tracking-tight ${
                  encounter.is_red_flag
                    ? "bg-red-600 text-white"
                    : "bg-teal-700 text-white"
                }`}
              >
                {encounter.token_number}
              </span>
              <h2 className="text-xl font-extrabold text-slate-900">
                {encounter.patient.full_name}
              </h2>
              <span className="text-sm font-medium text-slate-500">
                {encounter.patient.age}y • {encounter.patient.gender}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize ${
                  statusBadgeStyle[encounter.status]
                }`}
              >
                {encounter.status.replace("_", " ")}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span>
                ABHA ID: <strong className="text-slate-900">{encounter.patient.abha_id}</strong>
              </span>
              <span>
                Intake Lang:{" "}
                <strong className="text-slate-900">
                  {LANGUAGE_META[encounter.patient.preferred_language]?.label || "English"}
                </strong>
              </span>
              <span
                className={`inline-flex items-center gap-1 font-bold ${
                  encounter.clinical_mode === "ayush" ? "text-emerald-700" : "text-teal-700"
                }`}
              >
                {encounter.clinical_mode === "ayush" ? (
                  <>
                    <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                    AYUSH Mode
                  </>
                ) : (
                  <>
                    <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                    Allopathic OPD
                  </>
                )}
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                DPDP Consent Verified
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenFhir}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-slate-900 bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 cursor-pointer"
          >
            <FileJson2 className="h-4 w-4 text-teal-300" aria-hidden="true" />
            Export ABDM / FHIR JSON
          </button>
        </div>

        {/* Red-Flag Clinical Warning Box */}
        {encounter.is_red_flag && (
          <div
            role="alert"
            className="mt-4 rounded-xl border-2 border-red-500 bg-red-50 p-4"
          >
            <div className="flex items-start gap-3">
              <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
              <div>
                <div className="text-sm font-extrabold text-red-900">
                  RED-FLAG TRIAGE PRIORITY ({encounter.triage_priority})
                </div>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs font-semibold text-red-800">
                  {encounter.red_flag_reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Physician Action Toolbar: Accept / Edit / Reject */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() =>
                handleAction("accepted", "Clinical summary accepted & signed off into OPD chart.")
              }
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Accept &amp; Sign Off
            </button>

            {!isEditing ? (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-900 hover:bg-teal-100 cursor-pointer"
              >
                <Edit3 className="h-4 w-4" aria-hidden="true" />
                Edit Draft Fields
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() =>
                    handleAction("in_review", "Edited clinical summary draft saved.")
                  }
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save Draft Edits
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftSummary(encounter.clinical_summary);
                    setIsEditing(false);
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              </>
            )}

            <button
              type="button"
              disabled={isSaving}
              onClick={() =>
                handleAction("rejected", "Draft marked rejected / flagged for manual clinical re-intake.")
              }
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              Reject Draft
            </button>
          </div>

          {feedback && (
            <span role="status" className="text-xs font-semibold text-emerald-700">
              {feedback}
            </span>
          )}
        </div>
      </section>

      {/* Abnormal Lab Quick Alert Strip */}
      {abnormalLabs.length > 0 && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50/80 p-4">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
            Out-of-Range Prior Lab Highlights ({abnormalLabs.length})
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {abnormalLabs.map((lab, idx) => (
              <div
                key={`${lab.name}-${idx}`}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs shadow-2xs"
              >
                <span className="font-bold text-slate-900">{lab.name}:</span>
                <span className="font-extrabold text-red-700">
                  {lab.value} {lab.unit}
                </span>
                <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-800">
                  {lab.status}
                </span>
                <span className="text-slate-400">({lab.referenceRange})</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Clinical Summary Sections */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 1. Chief Complaint & Working Impression */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-teal-700">
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            1. Chief Complaint &amp; History of Present Illness (HPI)
          </div>

          <div className="mt-3 space-y-3">
            <div>
              <label
                htmlFor="edit-chief-complaint"
                className="text-xs font-bold uppercase text-slate-500"
              >
                Chief Complaint
              </label>
              {isEditing ? (
                <input
                  id="edit-chief-complaint"
                  type="text"
                  value={draftSummary.chiefComplaint}
                  onChange={(e) =>
                    setDraftSummary((prev) => ({ ...prev, chiefComplaint: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-teal-400 bg-teal-50/30 px-3 py-2 text-sm font-semibold text-slate-900"
                />
              ) : (
                <p className="mt-1 text-base font-bold text-slate-900">
                  {draftSummary.chiefComplaint}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="edit-hpi" className="text-xs font-bold uppercase text-slate-500">
                History of Present Illness (HPI)
              </label>
              {isEditing ? (
                <textarea
                  id="edit-hpi"
                  rows={4}
                  value={draftSummary.hpi}
                  onChange={(e) =>
                    setDraftSummary((prev) => ({ ...prev, hpi: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-teal-400 bg-teal-50/30 px-3 py-2 text-sm text-slate-900"
                />
              ) : (
                <p className="mt-1 text-sm leading-relaxed text-slate-700">{draftSummary.hpi}</p>
              )}
            </div>

            {/* SOCRATES Grid */}
            {Object.values(encounter.socrates_data || {}).some(Boolean) && (
              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  SOCRATES Structured Breakdown
                </div>
                <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4">
                  {Object.entries(encounter.socrates_data).map(([k, v]) =>
                    v ? (
                      <div key={k} className="rounded-lg border border-slate-200 bg-white p-2.5">
                        <dt className="text-[11px] font-bold uppercase text-teal-700">{k}</dt>
                        <dd className="mt-0.5 text-xs font-medium text-slate-800">{v}</dd>
                      </div>
                    ) : null
                  )}
                </dl>
              </div>
            )}

            <div>
              <label
                htmlFor="edit-impression"
                className="text-xs font-bold uppercase text-slate-500"
              >
                AI Clinical Triage Impression (Draft — Physician Review Required)
              </label>
              {isEditing ? (
                <textarea
                  id="edit-impression"
                  rows={2}
                  value={draftSummary.clinicalImpression}
                  onChange={(e) =>
                    setDraftSummary((prev) => ({ ...prev, clinicalImpression: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-teal-400 bg-teal-50/30 px-3 py-2 text-sm text-slate-900"
                />
              ) : (
                <p
                  className={`mt-1 rounded-xl border p-3 text-sm font-semibold ${
                    encounter.is_red_flag
                      ? "border-red-200 bg-red-50 text-red-900"
                      : "border-teal-200 bg-teal-50/60 text-teal-950"
                  }`}
                >
                  {draftSummary.clinicalImpression}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 2. Past Medical & Surgical History */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
            2. Past Medical &amp; Surgical History
          </h3>
          <div className="mt-3 space-y-3 text-sm">
            <div>
              <div className="text-xs font-bold text-slate-500">Medical Conditions</div>
              {isEditing ? (
                <input
                  type="text"
                  aria-label="Past medical history comma separated"
                  value={draftSummary.pastMedicalHistory.join(", ")}
                  onChange={(e) =>
                    setDraftSummary((prev) => ({
                      ...prev,
                      pastMedicalHistory: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-teal-400 bg-teal-50/30 px-3 py-2 text-xs"
                />
              ) : (
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {draftSummary.pastMedicalHistory.map((item) => (
                    <li
                      key={item}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="text-xs font-bold text-slate-500">Surgical History</div>
              {isEditing ? (
                <input
                  type="text"
                  aria-label="Past surgical history comma separated"
                  value={draftSummary.pastSurgicalHistory.join(", ")}
                  onChange={(e) =>
                    setDraftSummary((prev) => ({
                      ...prev,
                      pastSurgicalHistory: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-teal-400 bg-teal-50/30 px-3 py-2 text-xs"
                />
              ) : (
                <p className="mt-1 text-xs text-slate-700">
                  {draftSummary.pastSurgicalHistory.join(", ") || "None reported"}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 3. Drug & Allergy History */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-teal-700">
            <Pill className="h-4 w-4" aria-hidden="true" />
            3. Drug &amp; Allergy History
          </h3>
          <div className="mt-3 space-y-3">
            <div>
              <div className="flex items-center gap-1 text-xs font-bold text-red-700">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Allergies
              </div>
              {isEditing ? (
                <input
                  type="text"
                  aria-label="Allergies comma separated"
                  value={draftSummary.medicationsAndAllergies.allergies.join(", ")}
                  onChange={(e) =>
                    setDraftSummary((prev) => ({
                      ...prev,
                      medicationsAndAllergies: {
                        ...prev.medicationsAndAllergies,
                        allergies: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-teal-400 bg-teal-50/30 px-3 py-2 text-xs"
                />
              ) : (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {draftSummary.medicationsAndAllergies.allergies.map((al) => {
                    const isNkda = /nkda|no known/i.test(al);
                    return (
                      <span
                        key={al}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          isNkda
                            ? "bg-emerald-50 text-emerald-800"
                            : "border border-red-200 bg-red-50 text-red-800"
                        }`}
                      >
                        {al}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <div className="text-xs font-bold text-slate-500">Current Medications</div>
              {isEditing ? (
                <textarea
                  rows={2}
                  aria-label="Current medications comma separated"
                  value={draftSummary.medicationsAndAllergies.currentMedications.join(", ")}
                  onChange={(e) =>
                    setDraftSummary((prev) => ({
                      ...prev,
                      medicationsAndAllergies: {
                        ...prev.medicationsAndAllergies,
                        currentMedications: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-teal-400 bg-teal-50/30 px-3 py-2 text-xs"
                />
              ) : (
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
                  {draftSummary.medicationsAndAllergies.currentMedications.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* 4. Family & Personal History */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
            4. Family &amp; Personal History
          </h3>
          {isEditing ? (
            <textarea
              rows={3}
              aria-label="Family and personal history"
              value={draftSummary.familyAndPersonalHistory}
              onChange={(e) =>
                setDraftSummary((prev) => ({
                  ...prev,
                  familyAndPersonalHistory: e.target.value,
                }))
              }
              className="mt-2 w-full rounded-xl border border-teal-400 bg-teal-50/30 px-3 py-2 text-xs"
            />
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {draftSummary.familyAndPersonalHistory}
            </p>
          )}
        </section>

        {/* 5. Review of Systems OR AYUSH Dashavidha Pariksha */}
        {encounter.clinical_mode === "ayush" && pariksha ? (
          <section className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-5 shadow-xs">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
              <Leaf className="h-4 w-4" aria-hidden="true" />
              5. AYUSH Dashavidha Pariksha
            </h3>
            <dl className="mt-3 space-y-2 text-xs">
              {(
                [
                  ["Prakriti", pariksha.prakriti],
                  ["Vikriti", pariksha.vikriti],
                  ["Agni", pariksha.agni],
                  ["Koshtha", pariksha.koshtha],
                  ["Ahara-Vihara", pariksha.aharaVihara],
                ] as [string, string][]
              ).map(([label, val]) => (
                <div
                  key={label}
                  className="flex flex-col rounded-xl border border-emerald-200/80 bg-white px-3 py-2 sm:flex-row sm:justify-between sm:gap-4"
                >
                  <dt className="font-bold text-emerald-900">{label}</dt>
                  <dd className="text-slate-700 sm:text-right">{val}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
              5. Review of Systems (ROS)
            </h3>
            <dl className="mt-3 space-y-2 text-xs">
              {Object.entries(draftSummary.reviewOfSystems || {}).map(([sys, finding]) => (
                <div key={sys} className="rounded-lg bg-slate-50 px-3 py-2">
                  <dt className="font-bold text-slate-900">{sys}</dt>
                  <dd className="mt-0.5 text-slate-600">{finding}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>

      {/* 6. Chronological Prior Investigations & Digitized Documents */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-teal-700">
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            6. Chronological Prior Investigations &amp; Digitized Records ({chronologicalDocs.length})
          </h3>
          <span className="text-xs text-slate-500">Ordered newest → oldest</span>
        </div>

        {chronologicalDocs.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            No prior lab reports or prescriptions uploaded during this kiosk session.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {chronologicalDocs.map((doc) => (
              <article
                key={doc.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {doc.document_type === "lab_report" ? (
                      <FlaskConical className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    ) : (
                      <FileText className="h-4 w-4 text-teal-600" aria-hidden="true" />
                    )}
                    <span className="text-sm font-bold text-slate-900">{doc.file_name}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 border border-slate-200">
                      <Calendar className="h-3 w-3" aria-hidden="true" />
                      {doc.document_date}
                    </span>
                    {doc.source_facility && (
                      <span className="text-xs text-slate-500">{doc.source_facility}</span>
                    )}
                  </div>
                  {doc.has_abnormal_values && (
                    <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800">
                      Abnormal Values
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs text-slate-700">{doc.raw_summary}</p>

                {doc.extracted_labs.length > 0 && (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <caption className="visually-hidden">
                        Lab results from {doc.file_name} dated {doc.document_date}
                      </caption>
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                          <th scope="col" className="py-1.5 pr-3">Investigation</th>
                          <th scope="col" className="py-1.5 pr-3">Value</th>
                          <th scope="col" className="py-1.5 pr-3">Reference Range</th>
                          <th scope="col" className="py-1.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70">
                        {doc.extracted_labs.map((lab) => {
                          const abnormal = lab.status !== "NORMAL";
                          return (
                            <tr key={lab.name} className={abnormal ? "bg-red-50/80" : "bg-white"}>
                              <td className="py-1.5 pr-3 font-semibold text-slate-900">{lab.name}</td>
                              <td
                                className={`py-1.5 pr-3 ${
                                  abnormal ? "font-extrabold text-red-700" : "text-slate-800"
                                }`}
                              >
                                {lab.value} {lab.unit}
                              </td>
                              <td className="py-1.5 pr-3 text-slate-500">{lab.referenceRange}</td>
                              <td className="py-1.5">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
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
                  <div className="mt-3 flex flex-wrap gap-2">
                    {doc.extracted_medications.map((m, idx) => (
                      <span
                        key={`${m.name}-${idx}`}
                        className="rounded-lg border border-teal-200 bg-white px-2.5 py-1 text-xs font-medium text-teal-950"
                      >
                        <strong>{m.name}</strong> {m.dosage} • {m.frequency}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Physician Addendum Notes */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="physician-notes-textarea"
            className="block text-xs font-extrabold uppercase tracking-wider text-slate-700"
          >
            Physician Consultation Notes &amp; Plan
          </label>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleAction(encounter.status, "Consultation notes saved.")}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Notes
          </button>
        </div>
        <textarea
          id="physician-notes-textarea"
          rows={3}
          value={physicianNotes}
          onChange={(e) => setPhysicianNotes(e.target.value)}
          placeholder="Add examination findings, vitals (BP, SpO2, Pulse), ECG orders, or prescription plan..."
          className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white"
        />
      </section>
    </div>
  );
}
