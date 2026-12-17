"use client";

import { useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Eye,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { EncounterRecord } from "@/lib/types";

interface DispositionAnalyticsPanelProps {
  waiting: EncounterRecord[];
  accepted: EncounterRecord[];
  rejected: EncounterRecord[];
  onInspectEncounter: (encounter: EncounterRecord) => void;
  onRestoreToQueue: (encounterId: string) => Promise<void>;
}

export function DispositionAnalyticsPanel({
  waiting,
  accepted,
  rejected,
  onInspectEncounter,
  onRestoreToQueue,
}: DispositionAnalyticsPanelProps) {
  const [activeTab, setActiveTab] = useState<"all" | "accepted" | "rejected">("all");
  const [showList, setShowList] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const total = waiting.length + accepted.length + rejected.length;
  const processed = accepted.length + rejected.length;
  const acceptedPct = processed > 0 ? Math.round((accepted.length / processed) * 100) : 0;
  const rejectedPct = processed > 0 ? Math.round((rejected.length / processed) * 100) : 0;

  // SVG Donut math (radius = 40, circumference = 2 * PI * 40 ≈ 251.33)
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const acceptedShare = total > 0 ? (accepted.length / total) * circumference : 0;
  const rejectedShare = total > 0 ? (rejected.length / total) * circumference : 0;
  const waitingShare = total > 0 ? (waiting.length / total) * circumference : circumference;

  const historyItems =
    activeTab === "accepted"
      ? accepted
      : activeTab === "rejected"
        ? rejected
        : [...accepted, ...rejected].sort((a, b) =>
            (b.reviewed_at || b.updated_at).localeCompare(a.reviewed_at || a.updated_at)
          );

  const handleRestore = async (id: string) => {
    setRestoringId(id);
    try {
      await onRestoreToQueue(id);
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <section
      aria-label="OPD Accept and Reject Analytics"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              OPD Disposition Chart (Accepted vs Rejected)
            </h2>
            <p className="text-xs text-slate-500">
              Updates live as patients leave the waiting queue
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowList((v) => !v)}
          aria-expanded={showList}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          {showList ? "Hide Patient Log" : `Show Patient Log (${processed})`}
        </button>
      </div>

      {/* Chart + KPI Grid */}
      <div className="mt-4 grid grid-cols-1 items-center gap-6 md:grid-cols-12">
        {/* Donut Chart */}
        <figure className="flex flex-col items-center justify-center md:col-span-4">
          <div className="relative h-32 w-32">
            <svg
              viewBox="0 0 100 100"
              role="img"
              aria-label={`OPD disposition chart: ${accepted.length} accepted, ${rejected.length} rejected, ${waiting.length} waiting`}
              className="h-full w-full -rotate-90"
            >
              {/* Background ring */}
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="12"
              />
              {/* Waiting segment */}
              {waiting.length > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="12"
                  strokeDasharray={`${waitingShare} ${circumference}`}
                  strokeDashoffset={0}
                  className="transition-all duration-500"
                />
              )}
              {/* Accepted segment */}
              {accepted.length > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="12"
                  strokeDasharray={`${acceptedShare} ${circumference}`}
                  strokeDashoffset={-waitingShare}
                  className="transition-all duration-500"
                />
              )}
              {/* Rejected segment */}
              {rejected.length > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#dc2626"
                  strokeWidth="12"
                  strokeDasharray={`${rejectedShare} ${circumference}`}
                  strokeDashoffset={-(waitingShare + acceptedShare)}
                  className="transition-all duration-500"
                />
              )}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-black text-slate-900">{processed}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Decided
              </span>
            </div>
          </div>
          <figcaption className="mt-2 flex flex-wrap justify-center gap-3 text-[11px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" aria-hidden="true" />
              Accepted ({accepted.length})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-red-600" aria-hidden="true" />
              Rejected ({rejected.length})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-400" aria-hidden="true" />
              Waiting ({waiting.length})
            </span>
          </figcaption>
        </figure>

        {/* Numeric Cards & Bar Chart */}
        <div className="space-y-4 md:col-span-8">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Accepted
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-black text-emerald-700">{accepted.length}</span>
                {processed > 0 && (
                  <span className="text-xs font-bold text-emerald-700/80">{acceptedPct}%</span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-red-800">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Rejected
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-black text-red-700">{rejected.length}</span>
                {processed > 0 && (
                  <span className="text-xs font-bold text-red-700/80">{rejectedPct}%</span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-600">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                In Queue
              </div>
              <div className="mt-1 text-2xl font-black text-slate-900">{waiting.length}</div>
            </div>
          </div>

          {/* Horizontal Stacked Ratio Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Decision Breakdown ({processed} of {total} total patients)</span>
              <span>
                {processed === 0
                  ? "No decisions recorded yet"
                  : `${acceptedPct}% Accepted • ${rejectedPct}% Rejected`}
              </span>
            </div>
            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
              {accepted.length > 0 && (
                <div
                  style={{ width: `${(accepted.length / Math.max(total, 1)) * 100}%` }}
                  className="bg-emerald-600 transition-all duration-500"
                  title={`Accepted: ${accepted.length}`}
                />
              )}
              {rejected.length > 0 && (
                <div
                  style={{ width: `${(rejected.length / Math.max(total, 1)) * 100}%` }}
                  className="bg-red-600 transition-all duration-500"
                  title={`Rejected: ${rejected.length}`}
                />
              )}
              {waiting.length > 0 && (
                <div
                  style={{ width: `${(waiting.length / Math.max(total, 1)) * 100}%` }}
                  className="bg-slate-300 transition-all duration-500"
                  title={`Waiting: ${waiting.length}`}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Accepted / Rejected Patient List */}
      {showList && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Processed Patients Record (Who was Accepted / Rejected)
            </h3>
            <div className="flex gap-1.5" role="group" aria-label="Filter processed patients">
              {(
                [
                  ["all", `All (${processed})`],
                  ["accepted", `Accepted (${accepted.length})`],
                  ["rejected", `Rejected (${rejected.length})`],
                ] as const
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  aria-pressed={activeTab === tabKey}
                  onClick={() => setActiveTab(tabKey)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                    activeTab === tabKey
                      ? tabKey === "accepted"
                        ? "bg-emerald-700 text-white"
                        : tabKey === "rejected"
                          ? "bg-red-600 text-white"
                          : "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {historyItems.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-center text-xs text-slate-500">
              Click <strong>Accept &amp; Sign Off</strong> or <strong>Reject Draft</strong> on any
              patient below — they will leave the waiting queue and appear here immediately.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="visually-hidden">
                  List of accepted and rejected patients
                </caption>
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                    <th scope="col" className="py-2 pr-3">Token</th>
                    <th scope="col" className="py-2 pr-3">Patient Name</th>
                    <th scope="col" className="py-2 pr-3">Chief Complaint</th>
                    <th scope="col" className="py-2 pr-3">Decision</th>
                    <th scope="col" className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historyItems.map((enc) => (
                    <tr key={enc.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-black text-slate-800">
                        {enc.token_number}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-bold text-slate-900">{enc.patient.full_name}</div>
                        <div className="text-[11px] text-slate-500">
                          {enc.patient.age}y {enc.patient.gender} • ABHA {enc.patient.abha_id}
                        </div>
                      </td>
                      <td className="max-w-xs truncate py-2.5 pr-3 text-slate-600">
                        {enc.chief_complaint}
                      </td>
                      <td className="py-2.5 pr-3">
                        {enc.status === "accepted" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Accepted
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 font-bold text-red-800">
                            <XCircle className="h-3 w-3" aria-hidden="true" />
                            Rejected
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onInspectEncounter(enc)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            View
                          </button>
                          <button
                            type="button"
                            disabled={restoringId === enc.id}
                            onClick={() => handleRestore(enc.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800 hover:bg-teal-100 disabled:opacity-50 cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            Re-Queue
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
