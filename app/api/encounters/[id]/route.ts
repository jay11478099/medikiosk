import { NextRequest, NextResponse } from "next/server";
import { getEncounterById, updateEncounter } from "@/lib/db";
import type { ClinicalSummary, EncounterStatus } from "@/lib/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const encounter = await getEncounterById(id);
  if (!encounter) {
    return NextResponse.json({ error: "Encounter not found" }, { status: 404 });
  }
  return NextResponse.json({ encounter });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      status?: EncounterStatus;
      clinical_summary?: ClinicalSummary;
      physician_notes?: string;
      reviewed_by?: string;
    };

    const updated = await updateEncounter(id, {
      status: body.status,
      clinical_summary: body.clinical_summary,
      physician_notes: body.physician_notes,
      reviewed_by: body.reviewed_by,
    });

    if (!updated) {
      return NextResponse.json({ error: "Encounter not found" }, { status: 404 });
    }

    return NextResponse.json({ encounter: updated });
  } catch (error) {
    console.error("[PATCH /api/encounters/[id]] Error:", error);
    return NextResponse.json({ error: "Failed to update encounter" }, { status: 500 });
  }
}
