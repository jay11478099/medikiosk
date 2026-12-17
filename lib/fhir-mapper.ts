import type { EncounterRecord } from "./types";

/**
 * Generates an ABDM-aligned HL7 FHIR R4 Document Bundle
 * linked to the patient's 14-digit ABHA ID (https://healthid.abdm.gov.in).
 */
export function buildAbdmFhirBundle(encounter: EncounterRecord) {
  const nowIso = new Date().toISOString();
  const patientFullUrl = `urn:uuid:${encounter.patient.id}`;
  const encounterFullUrl = `urn:uuid:${encounter.id}`;
  const compositionId = `comp-${encounter.id.slice(0, 8)}`;

  const entries: Record<string, unknown>[] = [];
  const sectionEntries: { title: string; code: string; references: { reference: string }[] }[] = [];

  // 1. Patient Resource (ABDM Patient Profile)
  const patientResource = {
    fullUrl: patientFullUrl,
    resource: {
      resourceType: "Patient",
      id: encounter.patient.id,
      meta: {
        profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/Patient"],
      },
      identifier: [
        {
          type: {
            coding: [
              {
                system: "http://terminology.hl7.org/CodeSystem/v2-0203",
                code: "MR",
                display: "ABHA Health ID",
              },
            ],
          },
          system: "https://healthid.abdm.gov.in",
          value: encounter.patient.abha_id,
        },
      ],
      name: [{ text: encounter.patient.full_name }],
      telecom: encounter.patient.phone
        ? [{ system: "phone", value: encounter.patient.phone, use: "mobile" }]
        : [],
      gender: encounter.patient.gender.toLowerCase(),
      extension: [
        {
          url: "https://medikiosk.in/fhir/StructureDefinition/patient-age-years",
          valueQuantity: { value: encounter.patient.age, unit: "years" },
        },
        {
          url: "https://medikiosk.in/fhir/StructureDefinition/dpdp-consent",
          extension: [
            { url: "clinicalIntake", valueBoolean: encounter.patient.consent_clinical_intake },
            { url: "documentOcr", valueBoolean: encounter.patient.consent_document_ocr },
            { url: "abdmSync", valueBoolean: encounter.patient.consent_abdm_sync },
            { url: "consentTimestamp", valueDateTime: encounter.patient.consent_timestamp },
          ],
        },
      ],
      communication: [
        {
          language: {
            coding: [
              {
                system: "urn:ietf:bcp:47",
                code:
                  encounter.patient.preferred_language === "hi"
                    ? "hi-IN"
                    : encounter.patient.preferred_language === "gu"
                      ? "gu-IN"
                      : "en-IN",
              },
            ],
          },
          preferred: true,
        },
      ],
    },
  };

  // 2. Encounter Resource
  const encounterResource = {
    fullUrl: encounterFullUrl,
    resource: {
      resourceType: "Encounter",
      id: encounter.id,
      meta: {
        profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/Encounter"],
      },
      status: encounter.status === "accepted" ? "finished" : "in-progress",
      class: {
        system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
        code: encounter.is_red_flag ? "EMER" : "AMB",
        display: encounter.is_red_flag ? "Emergency Triage" : "Ambulatory OPD",
      },
      type: [
        {
          coding: [
            {
              system: "https://medikiosk.in/fhir/CodeSystem/clinical-mode",
              code: encounter.clinical_mode,
              display:
                encounter.clinical_mode === "ayush"
                  ? "AYUSH OPD Consultation"
                  : "Allopathic OPD Consultation",
            },
          ],
        },
      ],
      identifier: [
        {
          system: "https://medikiosk.in/opd-token",
          value: encounter.token_number,
        },
      ],
      subject: { reference: patientFullUrl, display: encounter.patient.full_name },
      period: { start: encounter.created_at },
    },
  };

  // 3. Chief Complaint & Clinical Condition Resource
  const conditionId = `cond-${encounter.id.slice(0, 8)}`;
  const conditionUrl = `urn:uuid:${conditionId}`;
  const conditionResource = {
    fullUrl: conditionUrl,
    resource: {
      resourceType: "Condition",
      id: conditionId,
      clinicalStatus: {
        coding: [
          {
            system: "http://terminology.hl7.org/CodeSystem/condition-clinical",
            code: "active",
          },
        ],
      },
      code: {
        text: encounter.clinical_summary.chiefComplaint || encounter.chief_complaint,
      },
      subject: { reference: patientFullUrl },
      encounter: { reference: encounterFullUrl },
      note: [
        { text: `HPI: ${encounter.clinical_summary.hpi}` },
        { text: `Clinical Impression: ${encounter.clinical_summary.clinicalImpression}` },
      ],
    },
  };
  sectionEntries.push({
    title: "Chief Complaint & History of Present Illness",
    code: "10154-3",
    references: [{ reference: conditionUrl }],
  });

  // 4. SOCRATES Observation
  const socratesId = `obs-socrates-${encounter.id.slice(0, 8)}`;
  const socratesUrl = `urn:uuid:${socratesId}`;
  const socratesComponents = Object.entries(encounter.socrates_data || {})
    .filter(([, val]) => Boolean(val))
    .map(([key, val]) => ({
      code: { text: `SOCRATES:${key}` },
      valueString: String(val),
    }));

  const socratesResource = {
    fullUrl: socratesUrl,
    resource: {
      resourceType: "Observation",
      id: socratesId,
      status: "preliminary",
      code: {
        coding: [
          {
            system: "http://loinc.org",
            code: "75325-1",
            display: "SOCRATES Structured Symptom Assessment",
          },
        ],
      },
      subject: { reference: patientFullUrl },
      encounter: { reference: encounterFullUrl },
      effectiveDateTime: encounter.created_at,
      component: socratesComponents,
    },
  };

  const observationRefs: { reference: string }[] = [{ reference: socratesUrl }];
  const extraResources: Record<string, unknown>[] = [socratesResource];

  // 5. AYUSH Dashavidha Pariksha Observation (when applicable)
  const pariksha = encounter.ayush_pariksha || encounter.clinical_summary.dashavidhaPariksha;
  if (encounter.clinical_mode === "ayush" && pariksha) {
    const ayushId = `obs-ayush-${encounter.id.slice(0, 8)}`;
    const ayushUrl = `urn:uuid:${ayushId}`;
    extraResources.push({
      fullUrl: ayushUrl,
      resource: {
        resourceType: "Observation",
        id: ayushId,
        status: "preliminary",
        code: {
          coding: [
            {
              system: "https://namaste.ayush.gov.in/fhir/CodeSystem/dashavidha-pariksha",
              code: "DASHAVIDHA-PARIKSHA",
              display: "AYUSH Dashavidha Pariksha Assessment",
            },
          ],
        },
        subject: { reference: patientFullUrl },
        encounter: { reference: encounterFullUrl },
        effectiveDateTime: encounter.created_at,
        component: [
          { code: { text: "Prakriti" }, valueString: pariksha.prakriti },
          { code: { text: "Vikriti" }, valueString: pariksha.vikriti },
          { code: { text: "Agni" }, valueString: pariksha.agni },
          { code: { text: "Koshtha" }, valueString: pariksha.koshtha },
          { code: { text: "Ahara-Vihara" }, valueString: pariksha.aharaVihara },
        ],
      },
    });
    observationRefs.push({ reference: ayushUrl });
  }

  // 6. Digitized Lab Observations from Uploaded Documents
  const labRefs: { reference: string }[] = [];
  encounter.documents.forEach((doc, docIdx) => {
    doc.extracted_labs.forEach((lab, labIdx) => {
      const labId = `obs-lab-${docIdx + 1}-${labIdx + 1}`;
      const labUrl = `urn:uuid:${labId}`;
      const interpCode =
        lab.status === "CRITICAL"
          ? "HH"
          : lab.status === "HIGH"
            ? "H"
            : lab.status === "LOW"
              ? "L"
              : "N";
      extraResources.push({
        fullUrl: labUrl,
        resource: {
          resourceType: "Observation",
          id: labId,
          status: "final",
          category: [
            {
              coding: [
                {
                  system: "http://terminology.hl7.org/CodeSystem/observation-category",
                  code: "laboratory",
                },
              ],
            },
          ],
          code: { text: lab.name },
          subject: { reference: patientFullUrl },
          effectiveDateTime: doc.document_date,
          valueString: `${lab.value} ${lab.unit}`.trim(),
          interpretation: [
            {
              coding: [
                {
                  system: "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
                  code: interpCode,
                  display: lab.status,
                },
              ],
            },
          ],
          referenceRange: [{ text: lab.referenceRange }],
        },
      });
      labRefs.push({ reference: labUrl });
    });
  });

  if (observationRefs.length > 0) {
    sectionEntries.push({
      title: "Clinical History & Examination Observations",
      code: "8716-3",
      references: observationRefs,
    });
  }

  if (labRefs.length > 0) {
    sectionEntries.push({
      title: "Prior Digitized Lab Results",
      code: "30954-2",
      references: labRefs,
    });
  }

  // 7. MedicationStatement resources
  const medRefs: { reference: string }[] = [];
  const allMeds = [
    ...(encounter.clinical_summary.medicationsAndAllergies?.currentMedications ?? []),
    ...encounter.documents.flatMap((d) =>
      d.extracted_medications.map((m) => `${m.name} ${m.dosage} (${m.frequency})`)
    ),
  ];
  Array.from(new Set(allMeds))
    .filter(Boolean)
    .forEach((med, idx) => {
      const medId = `med-${idx + 1}`;
      const medUrl = `urn:uuid:${medId}`;
      extraResources.push({
        fullUrl: medUrl,
        resource: {
          resourceType: "MedicationStatement",
          id: medId,
          status: "active",
          medicationCodeableConcept: { text: med },
          subject: { reference: patientFullUrl },
        },
      });
      medRefs.push({ reference: medUrl });
    });

  if (medRefs.length > 0) {
    sectionEntries.push({
      title: "Current Medications",
      code: "10160-0",
      references: medRefs,
    });
  }

  // 8. AllergyIntolerance resources
  const allergyRefs: { reference: string }[] = [];
  (encounter.clinical_summary.medicationsAndAllergies?.allergies ?? []).forEach((allergy, idx) => {
    const allergyId = `allergy-${idx + 1}`;
    const allergyUrl = `urn:uuid:${allergyId}`;
    extraResources.push({
      fullUrl: allergyUrl,
      resource: {
        resourceType: "AllergyIntolerance",
        id: allergyId,
        clinicalStatus: {
          coding: [
            {
              system: "http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical",
              code: "active",
            },
          ],
        },
        code: { text: allergy },
        patient: { reference: patientFullUrl },
      },
    });
    allergyRefs.push({ reference: allergyUrl });
  });

  if (allergyRefs.length > 0) {
    sectionEntries.push({
      title: "Allergies & Intolerances",
      code: "48765-2",
      references: allergyRefs,
    });
  }

  // 9. Red-Flag Triage Flag resource
  if (encounter.is_red_flag) {
    const flagId = `flag-red-${encounter.id.slice(0, 8)}`;
    const flagUrl = `urn:uuid:${flagId}`;
    extraResources.push({
      fullUrl: flagUrl,
      resource: {
        resourceType: "Flag",
        id: flagId,
        status: "active",
        category: [
          {
            coding: [
              {
                system: "http://terminology.hl7.org/CodeSystem/flag-category",
                code: "clinical",
                display: "Red-Flag Emergency Triage Alert",
              },
            ],
          },
        ],
        code: {
          text: encounter.red_flag_reasons.join("; ") || "Critical Red-Flag Triage Alert",
        },
        subject: { reference: patientFullUrl },
        encounter: { reference: encounterFullUrl },
      },
    });
    sectionEntries.push({
      title: "Red-Flag Clinical Triage Alerts",
      code: "52473-6",
      references: [{ reference: flagUrl }],
    });
  }

  // 10. Composition Resource (must be first entry in a FHIR Document Bundle)
  const compositionResource = {
    fullUrl: `urn:uuid:${compositionId}`,
    resource: {
      resourceType: "Composition",
      id: compositionId,
      meta: {
        profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/OPConsultRecord"],
      },
      status: encounter.status === "accepted" ? "final" : "preliminary",
      type: {
        coding: [
          {
            system: "http://snomed.info/sct",
            code: "371530004",
            display: "OPD Clinical Consultation Intake Record",
          },
        ],
      },
      subject: { reference: patientFullUrl, display: encounter.patient.full_name },
      encounter: { reference: encounterFullUrl },
      date: nowIso,
      author: [{ display: encounter.reviewed_by || "MediKiosk AI Pre-Consultation Engine" }],
      title: `MediKiosk ${encounter.clinical_mode === "ayush" ? "AYUSH" : "Allopathic"} OPD Clinical Summary (${encounter.token_number})`,
      section: sectionEntries.map((sec) => ({
        title: sec.title,
        code: {
          coding: [{ system: "http://loinc.org", code: sec.code, display: sec.title }],
        },
        entry: sec.references,
      })),
    },
  };

  entries.push(compositionResource, patientResource, encounterResource, conditionResource, ...extraResources);

  return {
    resourceType: "Bundle",
    id: `abdm-bundle-${encounter.token_number.toLowerCase()}-${encounter.id.slice(0, 6)}`,
    meta: {
      lastUpdated: nowIso,
      profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/DocumentBundle"],
    },
    identifier: {
      system: "https://medikiosk.in/abdm/bundle",
      value: `${encounter.patient.abha_id}-${encounter.token_number}`,
    },
    type: "document",
    timestamp: nowIso,
    entry: entries,
  };
}
