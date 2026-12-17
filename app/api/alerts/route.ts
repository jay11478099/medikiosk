import { NextRequest, NextResponse } from "next/server";
import { acknowledgeAlert, createLiveRedFlagAlert, listRedFlagAlerts } from "@/lib/db";

export async function GET() {
  const alerts = await listRedFlagAlerts();
  return NextResponse.json({ alerts });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      patientName: string;
      abhaId: string;
      severity?: "CRITICAL" | "HIGH";
      triggeredKeywords?: string[];
      alertMessage: string;
      recommendedAction: string;
    };

    const alert = await createLiveRedFlagAlert({
      patientName: body.patientName || "Kiosk Patient",
      abhaId: body.abhaId || "TEMP-KIOSK",
      severity: body.severity || "CRITICAL",
      triggeredKeywords: body.triggeredKeywords || [],
      alertMessage: body.alertMessage || "Urgent red-flag symptoms reported at kiosk.",
      recommendedAction:
        body.recommendedAction || "Immediate nursing triage & physician evaluation.",
    });

    return NextResponse.json({ alert }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/alerts] Error:", error);
    return NextResponse.json({ error: "Failed to create alert" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as { id: string; acknowledgedBy?: string };
    if (!body.id) {
      return NextResponse.json({ error: "Alert ID is required" }, { status: 400 });
    }
    const alert = await acknowledgeAlert(body.id, body.acknowledgedBy || "Dr. A. Mehta (OPD Triage)");
    if (!alert) {
      return NextResponse.json({ error: "Alert not found" }, { status: 404 });
    }
    return NextResponse.json({ alert });
  } catch (error) {
    console.error("[PATCH /api/alerts] Error:", error);
    return NextResponse.json({ error: "Failed to acknowledge alert" }, { status: 500 });
  }
}
