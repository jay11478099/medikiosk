import { NextRequest, NextResponse } from "next/server";
import { extractMedicalDocument } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "No file provided" }, { status: 400 });
      }
      const arrayBuffer = await file.arrayBuffer();
      const base64Data = Buffer.from(arrayBuffer).toString("base64");
      const document = await extractMedicalDocument({
        fileName: file.name,
        mimeType: file.type || "image/jpeg",
        base64Data,
      });
      return NextResponse.json({ document });
    }

    const body = (await req.json()) as {
      fileName?: string;
      mimeType?: string;
      base64Data?: string;
      samplePreset?: "lab_report" | "prescription";
    };

    const document = await extractMedicalDocument({
      fileName:
        body.fileName ||
        (body.samplePreset === "prescription"
          ? "opd_prescription_oct2026.jpg"
          : "comprehensive_metabolic_cbc_dec2026.pdf"),
      mimeType: body.mimeType,
      base64Data: body.base64Data,
      samplePreset: body.samplePreset,
    });

    return NextResponse.json({ document });
  } catch (error) {
    console.error("[POST /api/ai/ocr] Error:", error);
    return NextResponse.json({ error: "Failed to extract medical document" }, { status: 500 });
  }
}
