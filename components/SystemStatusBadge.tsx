"use client";

import { useEffect, useState } from "react";
import { Cpu, Database, Sparkles } from "lucide-react";
import type { SystemStatus } from "@/lib/types";

export function SystemStatusBadge({ compact = false }: { compact?: boolean }) {
  const [status, setStatus] = useState<SystemStatus | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SystemStatus | null) => {
        if (active && data) setStatus(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!status) return null;

  const isAiFallback = status.aiMode === "demo_fallback";

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
          isAiFallback
            ? "border-amber-200 bg-amber-50 text-amber-800"
            : "border-emerald-200 bg-emerald-50 text-emerald-800"
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${isAiFallback ? "bg-amber-500" : "bg-emerald-500"}`}
        />
        {isAiFallback ? "Demo Fallback Active" : "Gemini AI Live"}
      </span>
    );
  }

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
        isAiFallback
          ? "border-amber-200 bg-amber-50/90 text-amber-900"
          : "border-emerald-200 bg-emerald-50/90 text-emerald-900"
      }`}
    >
      <span className="inline-flex items-center gap-1">
        {status.aiMode === "gemini" ? (
          <Sparkles className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
        ) : (
          <Cpu className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
        )}
        {status.aiMode === "gemini" ? `Gemini Live (${status.aiModel})` : "Demo Fallback Active"}
      </span>
      <span aria-hidden="true" className="text-slate-300">
        •
      </span>
      <span className="inline-flex items-center gap-1">
        <Database className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
        {status.dbMode === "supabase" ? "Supabase Live" : "Local OPD Store"}
      </span>
    </div>
  );
}
