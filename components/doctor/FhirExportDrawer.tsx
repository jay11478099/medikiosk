"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, FileJson2, Send, ShieldCheck, X } from "lucide-react";
import { buildAbdmFhirBundle } from "@/lib/fhir-mapper";
import type { EncounterRecord } from "@/lib/types";

interface FhirExportDrawerProps {
  encounter: EncounterRecord | null;
  open: boolean;
  onClose: () => void;
}

export function FhirExportDrawer({ encounter, open, onClose }: FhirExportDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [pushedAbdm, setPushedAbdm] = useState(false);

  const bundle = useMemo(() => {
    if (!encounter) return null;
    return buildAbdmFhirBundle(encounter);
  }, [encounter]);

  const jsonString = useMemo(() => (bundle ? JSON.stringify(bundle, null, 2) : ""), [bundle]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Progressive enhancement fallback for light dismiss when closedby="any" is unsupported
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleNativeClose);

    let cleanupBackdrop: (() => void) | undefined;
    if (typeof window !== "undefined" && !("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      cleanupBackdrop = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleNativeClose);
      cleanupBackdrop?.();
    };
  }, [onClose]);

  useEffect(() => {
    setCopied(false);
    setPushedAbdm(false);
  }, [encounter?.id, open]);

  const handleCopy = async () => {
    if (!jsonString) return;
    try {
      await navigator.clipboard.writeText(jsonString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleDownload = () => {
    if (!jsonString || !encounter) return;
    const blob = new Blob([jsonString], { type: "application/fhir+json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `abdm-fhir-${encounter.token_number.toLowerCase()}-${encounter.patient.abha_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resourceCounts = useMemo(() => {
    if (!bundle) return [];
    const counts = new Map<string, number>();
    for (const item of bundle.entry as { resource?: { resourceType?: string } }[]) {
      const rt = item.resource?.resourceType;
      if (rt) counts.set(rt, (counts.get(rt) || 0) + 1);
    }
    return Array.from(counts.entries());
  }, [bundle]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="fhir-drawer-title"
      className="fhir-drawer"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      {encounter && bundle && (
        <>
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-900 px-6 py-5 text-white">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
                <FileJson2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h1 id="fhir-drawer-title" className="text-lg font-extrabold tracking-tight">
                  ABDM / HL7 FHIR R4 Bundle Export
                </h1>
                <p className="mt-0.5 text-xs text-slate-300">
                  Linked to ABHA ID: <strong className="text-teal-300">{encounter.patient.abha_id}</strong> • Token{" "}
                  {encounter.token_number}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close FHIR export drawer"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="border-b border-slate-200 bg-slate-50 px-6 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {resourceCounts.map(([type, count]) => (
                  <span
                    key={type}
                    className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                  >
                    {type}: {count}
                  </span>
                ))}
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                NRCeS NDHM R4 Profile
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copied FHIR JSON
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy JSON Bundle
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download .json
              </button>

              <button
                type="button"
                onClick={() => setPushedAbdm(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                {pushedAbdm ? "Synced to Mock ABDM HIU" : "Push to ABDM Gateway (Mock)"}
              </button>
            </div>

            {pushedAbdm && (
              <p role="status" className="mt-2 text-xs font-semibold text-emerald-700">
                Bundle `{bundle.id}` queued for ABDM Health Information Exchange linked to ABHA{" "}
                {encounter.patient.abha_id}.
              </p>
            )}
          </div>

          <div className="flex-1 overflow-auto bg-slate-950 p-5">
            <pre className="text-xs leading-relaxed text-emerald-300">
              <code>{jsonString}</code>
            </pre>
          </div>
        </>
      )}
    </dialog>
  );
}
