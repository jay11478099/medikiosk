"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertOctagon,
  ArrowLeft,
  BellRing,
  CheckCircle2,
  HeartPulse,
  Leaf,
  RefreshCw,
  Search,
  Stethoscope,
  UserPlus,
  XCircle,
} from "lucide-react";
import { SystemStatusBadge } from "@/components/SystemStatusBadge";
import { ClinicalSummaryWorkspace } from "@/components/doctor/ClinicalSummaryWorkspace";
import { DispositionAnalyticsPanel } from "@/components/doctor/DispositionAnalyticsPanel";
import { FhirExportDrawer } from "@/components/doctor/FhirExportDrawer";
import type {
  ClinicalSummary,
  EncounterRecord,
  EncounterStatus,
  RedFlagAlert,
} from "@/lib/types";

type QueueFilter = "all" | "red_flag" | "allopathic" | "ayush";

function DoctorDashboardInner() {
  const searchParams = useSearchParams();
  const initialSelectedParam = searchParams.get("selected");

  const [encounters, setEncounters] = useState<EncounterRecord[]>([]);
  const [alerts, setAlerts] = useState<RedFlagAlert[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedParam);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<QueueFilter>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fhirOpen, setFhirOpen] = useState(false);
  const [actionToast, setActionToast] = useState<{
    type: "accepted" | "rejected" | "restored";
    message: string;
  } | null>(null);

  const fetchQueue = useCallback(
    async (silent = false) => {
      if (!silent) setIsRefreshing(true);
      try {
        const res = await fetch("/api/encounters", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const nextEncounters: EncounterRecord[] = data.encounters ?? [];
        setEncounters(nextEncounters);
        setAlerts(data.alerts ?? []);

        const activeOnly = nextEncounters.filter(
          (e) => e.status === "waiting" || e.status === "in_review"
        );

        setSelectedId((prev) => {
          if (prev && nextEncounters.some((e) => e.id === prev)) return prev;
          if (initialSelectedParam && nextEncounters.some((e) => e.id === initialSelectedParam)) {
            return initialSelectedParam;
          }
          return activeOnly[0]?.id ?? null;
        });
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [initialSelectedParam]
  );

  useEffect(() => {
    document.title = "Physician Consultation Dashboard | MediKiosk";
    fetchQueue();
    const timer = setInterval(() => fetchQueue(true), 5000);
    return () => clearInterval(timer);
  }, [fetchQueue]);

  // Split encounters into Active Queue vs Accepted vs Rejected
  const activeQueue = useMemo(
    () => encounters.filter((e) => e.status === "waiting" || e.status === "in_review"),
    [encounters]
  );
  const acceptedList = useMemo(
    () => encounters.filter((e) => e.status === "accepted"),
    [encounters]
  );
  const rejectedList = useMemo(
    () => encounters.filter((e) => e.status === "rejected"),
    [encounters]
  );

  const unacknowledgedAlerts = useMemo(
    () => alerts.filter((a) => !a.acknowledged),
    [alerts]
  );

  const filteredActiveQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeQueue.filter((enc) => {
      if (filterMode === "red_flag" && !enc.is_red_flag) return false;
      if (filterMode === "allopathic" && enc.clinical_mode !== "allopathic") return false;
      if (filterMode === "ayush" && enc.clinical_mode !== "ayush") return false;
      if (!q) return true;
      return (
        enc.patient.full_name.toLowerCase().includes(q) ||
        enc.token_number.toLowerCase().includes(q) ||
        enc.patient.abha_id.toLowerCase().includes(q) ||
        enc.chief_complaint.toLowerCase().includes(q)
      );
    });
  }, [activeQueue, filterMode, searchQuery]);

  const selectedEncounter = useMemo(() => {
    if (selectedId) {
      const found = encounters.find((e) => e.id === selectedId);
      if (found) return found;
    }
    return filteredActiveQueue[0] ?? null;
  }, [encounters, filteredActiveQueue, selectedId]);

  const handleAcknowledgeAlert = async (alertId: string) => {
    const res = await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: alertId, acknowledgedBy: "Dr. A. Mehta (OPD Lead)" }),
    });
    if (res.ok) {
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a))
      );
    }
  };

  const handleSaveEncounter = async (patch: {
    status?: EncounterStatus;
    clinical_summary?: ClinicalSummary;
    physician_notes?: string;
  }) => {
    if (!selectedEncounter) return;
    const currentId = selectedEncounter.id;
    const currentName = selectedEncounter.patient.full_name;
    const currentToken = selectedEncounter.token_number;

    const res = await fetch(`/api/encounters/${currentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...patch,
        reviewed_by: "Dr. A. Mehta (OPD Physician)",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const updatedEnc: EncounterRecord = data.encounter;
      const nextAll = encounters.map((e) => (e.id === currentId ? updatedEnc : e));
      setEncounters(nextAll);

      // On Accept or Reject: immediately remove from Active Queue, clear linked alert, and select next waiting patient
      if (patch.status === "accepted" || patch.status === "rejected") {
        setAlerts((prev) =>
          prev.map((a) => (a.encounter_id === currentId ? { ...a, acknowledged: true } : a))
        );

        const remainingActive = nextAll.filter(
          (e) => e.status === "waiting" || e.status === "in_review"
        );
        setSelectedId(remainingActive[0]?.id ?? null);

        setActionToast({
          type: patch.status,
          message:
            patch.status === "accepted"
              ? `${currentName} (${currentToken}) ACCEPTED & removed from waiting queue.`
              : `${currentName} (${currentToken}) REJECTED & removed from waiting queue.`,
        });
      }
    }
  };

  const handleRestoreToQueue = async (encounterId: string) => {
    const target = encounters.find((e) => e.id === encounterId);
    const res = await fetch(`/api/encounters/${encounterId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "waiting" }),
    });
    if (res.ok) {
      const data = await res.json();
      setEncounters((prev) =>
        prev.map((e) => (e.id === encounterId ? data.encounter : e))
      );
      setSelectedId(encounterId);
      setActionToast({
        type: "restored",
        message: `${target?.patient.full_name || "Patient"} (${target?.token_number || ""}) restored to Active Queue.`,
      });
    }
  };

  const activeRedFlagCount = activeQueue.filter((e) => e.is_red_flag).length;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Clinical Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Back to MediKiosk portal home"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
                <Stethoscope className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-base font-extrabold tracking-tight text-slate-900">
                  MediKiosk Physician Consultation Dashboard
                </h1>
                <p className="text-xs text-slate-500">
                  Real-time Red-Flag Priority Queue • Live Accept/Reject Disposition Chart
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SystemStatusBadge compact />

            <button
              type="button"
              onClick={() => fetchQueue()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-teal-600" : ""}`}
                aria-hidden="true"
              />
              Live Sync
            </button>

            <Link
              href="/kiosk"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Patient Kiosk
            </Link>
          </div>
        </div>
      </header>

      {/* Active Red-Flag Emergency Alert Strip */}
      {unacknowledgedAlerts.length > 0 && (
        <div role="alert" className="border-b-2 border-red-600 bg-red-600 text-white">
          <div className="mx-auto max-w-[1440px] space-y-2 px-4 py-3 sm:px-6">
            {unacknowledgedAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-700/80 px-4 py-2.5"
              >
                <div className="flex items-start gap-3">
                  <BellRing className="mt-0.5 h-5 w-5 shrink-0 animate-bounce" aria-hidden="true" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
                      <span>RED-FLAG EMERGENCY ({alert.token_number})</span>
                      <span>• {alert.patient_name}</span>
                      <span className="rounded bg-white/20 px-2 py-0.5 text-[11px] font-semibold">
                        ABHA {alert.abha_id}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-red-50">
                      {alert.alert_message} — <strong>Action:</strong> {alert.recommended_action}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {alert.encounter_id && (
                    <button
                      type="button"
                      onClick={() => setSelectedId(alert.encounter_id!)}
                      className="min-h-[38px] rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      Open Chart
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleAcknowledgeAlert(alert.id)}
                    className="min-h-[38px] rounded-lg border border-white/50 bg-red-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-900 cursor-pointer"
                  >
                    Acknowledge Alert
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Split Workspace */}
      <main
        id="main-content"
        className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12"
      >
        {/* Left Sidebar: Active Waiting Queue ONLY */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="sticky top-20 space-y-4">
            {/* Queue KPI Strip */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                <div className="text-[11px] font-bold uppercase text-slate-500">
                  Active Queue
                </div>
                <div className="mt-0.5 text-2xl font-black text-slate-900">
                  {activeQueue.length}
                </div>
              </div>
              <div
                className={`rounded-2xl border p-3.5 shadow-xs ${
                  activeRedFlagCount > 0
                    ? "border-red-300 bg-red-50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div
                  className={`text-[11px] font-bold uppercase ${
                    activeRedFlagCount > 0 ? "text-red-700" : "text-slate-500"
                  }`}
                >
                  Red-Flag Active
                </div>
                <div
                  className={`mt-0.5 text-2xl font-black ${
                    activeRedFlagCount > 0 ? "text-red-600" : "text-slate-900"
                  }`}
                >
                  {activeRedFlagCount}
                </div>
              </div>
            </div>

            {/* Quick Accept/Reject Mini Counter */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-bold text-emerald-800">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Accepted
                </span>
                <span className="text-base font-black">{acceptedList.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-bold text-red-800">
                <span className="inline-flex items-center gap-1">
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Rejected
                </span>
                <span className="text-base font-black">{rejectedList.length}</span>
              </div>
            </div>

            {/* Search & Filter */}
            <search className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <label htmlFor="doctor-queue-search" className="visually-hidden">
                  Search waiting patients by name, token, or ABHA ID
                </label>
                <input
                  id="doctor-queue-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search waiting queue..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-teal-600 focus:bg-white"
                />
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Filter queue">
                {(
                  [
                    ["all", "All"],
                    ["red_flag", "Red-Flag"],
                    ["allopathic", "Allopathic"],
                    ["ayush", "AYUSH"],
                  ] as [QueueFilter, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={filterMode === key}
                    onClick={() => setFilterMode(key)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                      filterMode === key
                        ? key === "red_flag"
                          ? "bg-red-600 text-white"
                          : "bg-teal-700 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </search>

            {/* Active Waiting Queue List */}
            <nav aria-label="Active waiting patient queue" className="space-y-2.5">
              {isLoading ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
                  Loading OPD queue...
                </div>
              ) : filteredActiveQueue.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/50 p-6 text-center text-xs font-semibold text-emerald-900">
                  {activeQueue.length === 0
                    ? "All waiting patients processed! See the Accepted / Rejected chart on the right or check in a new patient on the Kiosk."
                    : "No waiting patients match this filter."}
                </div>
              ) : (
                filteredActiveQueue.map((enc) => {
                  const active = selectedEncounter?.id === enc.id;
                  return (
                    <button
                      key={enc.id}
                      type="button"
                      onClick={() => setSelectedId(enc.id)}
                      className={`w-full rounded-2xl border-2 p-3.5 text-left transition cursor-pointer ${
                        active
                          ? enc.is_red_flag
                            ? "border-red-600 bg-red-50/90 shadow-sm"
                            : "border-teal-600 bg-teal-50/70 shadow-sm"
                          : enc.is_red_flag
                            ? "border-red-200 bg-white hover:border-red-400"
                            : "border-slate-200 bg-white hover:border-teal-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-black ${
                            enc.is_red_flag
                              ? "bg-red-600 text-white"
                              : "bg-slate-900 text-white"
                          }`}
                        >
                          {enc.is_red_flag && (
                            <AlertOctagon className="h-3 w-3" aria-hidden="true" />
                          )}
                          {enc.token_number}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {enc.clinical_mode === "ayush" && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              <Leaf className="h-2.5 w-2.5" aria-hidden="true" />
                              AYUSH
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 font-bold text-slate-900">
                        {enc.patient.full_name}{" "}
                        <span className="text-xs font-medium text-slate-500">
                          ({enc.patient.age}
                          {enc.patient.gender[0]})
                        </span>
                      </div>

                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {enc.chief_complaint}
                      </p>

                      {enc.is_red_flag && (
                        <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-red-800">
                          PRIORITY ESCALATION
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </nav>
          </div>
        </aside>

        {/* Right Main Area: Live Accept/Reject Disposition Chart + Clinical Summary */}
        <div className="space-y-5 lg:col-span-8 xl:col-span-9">
          {/* Action Toast */}
          {actionToast && (
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-bold shadow-xs ${
                actionToast.type === "accepted"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : actionToast.type === "rejected"
                    ? "border-red-300 bg-red-50 text-red-900"
                    : "border-teal-300 bg-teal-50 text-teal-900"
              }`}
            >
              <span>{actionToast.message}</span>
              <button
                type="button"
                onClick={() => setActionToast(null)}
                className="text-xs underline opacity-75 hover:opacity-100 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Live Accepted vs Rejected Chart & Processed Patient Log */}
          <DispositionAnalyticsPanel
            waiting={activeQueue}
            accepted={acceptedList}
            rejected={rejectedList}
            onInspectEncounter={(enc) => setSelectedId(enc.id)}
            onRestoreToQueue={handleRestoreToQueue}
          />

          {/* Selected Patient Clinical Summary */}
          {selectedEncounter ? (
            <ClinicalSummaryWorkspace
              encounter={selectedEncounter}
              onOpenFhir={() => setFhirOpen(true)}
              onSaveEncounter={handleSaveEncounter}
            />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-emerald-300 bg-white p-14 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-600" aria-hidden="true" />
              <h2 className="mt-4 text-lg font-extrabold text-slate-900">
                Active Waiting Queue Clear!
              </h2>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                Every patient in the queue has been accepted or rejected. Click{" "}
                <strong>View</strong> on any patient in the chart above to inspect their record, or
                check in a new patient via the Kiosk.
              </p>
              <Link
                href="/kiosk"
                className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
              >
                <HeartPulse className="h-4 w-4" aria-hidden="true" />
                Check In Next Patient on Kiosk
              </Link>
            </div>
          )}
        </div>
      </main>

      {/* Native <dialog> ABDM/FHIR Export Drawer */}
      <FhirExportDrawer
        encounter={selectedEncounter}
        open={fhirOpen}
        onClose={() => setFhirOpen(false)}
      />
    </div>
  );
}

export default function DoctorDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600">
          Loading Physician Consultation Dashboard...
        </div>
      }
    >
      <DoctorDashboardInner />
    </Suspense>
  );
}
