import {
  todayIso,
  validateAge,
  validateDateString,
  validateSurvival,
} from "@/lib/validation";
import type {
  CancerType,
  Gender,
  Patient,
  PatientStatus,
  Stage,
} from "@/lib/types";

export interface ParsedRow {
  index: number;
  raw: Record<string, string>;
  patient?: Patient;
  error?: string;
}

export interface ParseResult {
  rows: ParsedRow[];
  valid: Patient[];
  skipped: number;
  errors: string[];
}

const TYPE_ALIASES: Record<string, CancerType> = {
  breast: "Breast",
  "breast cancer": "Breast",
  "breast carcinoma": "Breast",
  skin: "Skin",
  melanoma: "Skin",
  "skin cancer": "Skin",
  lung: "Lung",
  "lung cancer": "Lung",
  colorectal: "Colorectal",
  colon: "Colorectal",
  rectal: "Colorectal",
  "colorectal cancer": "Colorectal",
  prostate: "Prostate",
  "prostate cancer": "Prostate",
};

const STAGE_ALIASES: Record<string, Stage> = {
  "1": "I",
  i: "I",
  "stage 1": "I",
  "stage i": "I",
  one: "I",
  "2": "II",
  ii: "II",
  "stage 2": "II",
  "stage ii": "II",
  two: "II",
  "3": "III",
  iii: "III",
  "stage 3": "III",
  "stage iii": "III",
  three: "III",
  "4": "IV",
  iv: "IV",
  "stage 4": "IV",
  "stage iv": "IV",
  four: "IV",
};

const STATUS_ALIASES: Record<string, PatientStatus> = {
  active: "Active Treatment",
  "active treatment": "Active Treatment",
  "on treatment": "Active Treatment",
  treatment: "Active Treatment",
  "undergoing treatment": "Active Treatment",
  remission: "Remission",
  "complete response": "Remission",
  recovered: "Remission",
  observation: "Under Observation",
  "under observation": "Under Observation",
  "follow-up": "Under Observation",
  "follow up": "Under Observation",
  monitoring: "Under Observation",
};

export const TREATMENTS_BY_TYPE: Record<CancerType, string[]> = {
  Breast: ["Surgery", "Chemotherapy", "Radiation Therapy", "Hormone Therapy"],
  Skin: ["Surgery", "Immunotherapy", "Radiation Therapy"],
  Lung: ["Chemotherapy", "Immunotherapy", "Radiation Therapy"],
  Colorectal: ["Surgery", "Chemotherapy", "Radiation Therapy"],
  Prostate: ["Radiation Therapy", "Hormone Therapy", "Surgery"],
};

const TYPE_BASE: Record<CancerType, number> = {
  Breast: 76.96,
  Skin: 64.34,
  Lung: 38.45,
  Colorectal: 53.5,
  Prostate: 64.0,
};

const STAGE_OFFSET: Record<Stage, number> = { I: 15, II: 8, III: -4, IV: -16 };

const CITIES = [
  "Mumbai",
  "Delhi",
  "Bengaluru",
  "Chennai",
  "Kolkata",
  "Pune",
  "Hyderabad",
  "Ahmedabad",
  "Jaipur",
  "Lucknow",
  "Kochi",
  "Indore",
];

export const REQUIRED_HEADERS = ["name", "age", "gender", "cancer_type", "stage"];

export function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[%\[\]{}()]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** RFC-4180-ish CSV parser that handles quoted fields and CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      field = "";
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  return rows;
}

function normalizeRecord(
  raw: Record<string, string>,
  index: number,
  existingIds: Set<string>,
  nextId: () => string
): { patient?: Patient; error?: string } {
  const name = (raw.name || "").trim();
  if (name.length < 2) {
    return { error: "Missing patient name" };
  }
  const ageCheck = validateAge(String(raw.age ?? "").trim());
  if (!ageCheck.ok) return { error: ageCheck.error };
  const age = ageCheck.value!;
  const genderRaw = String(raw.gender ?? "")
    .trim()
    .toLowerCase();
  let gender: Gender | null = null;
  if (genderRaw === "m" || genderRaw === "male") gender = "Male";
  if (genderRaw === "f" || genderRaw === "female") gender = "Female";
  if (!gender) return { error: "Gender must be Male or Female" };

  const typeRaw = String(raw.cancer_type ?? raw.type ?? raw.diagnosis ?? "")
    .trim()
    .toLowerCase();
  const cancerType = TYPE_ALIASES[typeRaw];
  if (!cancerType) {
    return {
      error: "Cancer type must be Breast, Skin, Lung, Colorectal or Prostate",
    };
  }

  const stageRaw = String(raw.stage ?? raw.cancer_stage ?? "")
    .trim()
    .toLowerCase();
  const stage = STAGE_ALIASES[stageRaw];
  if (!stage) return { error: "Stage must be I, II, III or IV" };

  const statusRaw = String(raw.status ?? raw.treatment_status ?? "")
    .trim()
    .toLowerCase();
  const status = STATUS_ALIASES[statusRaw] ?? "Under Observation";

  let id = String(raw.patient_id ?? raw.id ?? "").trim();
  if (id && existingIds.has(id)) {
    return { error: `Duplicate patient ID ${id} — skipped` };
  }
  if (!id) id = nextId();
  existingIds.add(id);

  const survivalCheck = validateSurvival(String(raw.survival ?? raw.survival_rate ?? "").trim());
  if (!survivalCheck.ok) return { error: survivalCheck.error };
  let survival =
    survivalCheck.value ??
    TYPE_BASE[cancerType] +
      STAGE_OFFSET[stage] +
      ((hashString(name) % 90) / 10 - 4.5);
  survival = Math.min(97, Math.max(4, Math.round(survival * 10) / 10));

  const treatment =
    (raw.treatment ?? "").trim() ||
    TREATMENTS_BY_TYPE[cancerType][hashString(name + id) % TREATMENTS_BY_TYPE[cancerType].length];

  const city = (raw.city ?? raw.location ?? "").trim() || "Unspecified";

  const rawDate = String(raw.diagnosis_date ?? raw.diagnosis_date_iso ?? "").trim();
  let diagnosisDate: string;
  if (rawDate) {
    const dateCheck = validateDateString(rawDate, { fieldLabel: "Diagnosis date" });
    if (!dateCheck.ok) return { error: dateCheck.error };
    diagnosisDate = dateCheck.iso!;
  } else {
    diagnosisDate = autoDiagnosisDate(id, index);
  }

  const today = todayIso();
  let updatedAt = addDays(diagnosisDate, 30 + (hashString(id + name) % 420));
  if (updatedAt > today) updatedAt = today;
  if (updatedAt < diagnosisDate) updatedAt = diagnosisDate;

  const patient: Patient = {
    id,
    name: titleCase(name),
    age,
    gender,
    cancerType,
    stage,
    status,
    treatment,
    survival,
    diagnosisDate,
    updatedAt,
    city,
    biomarkers: buildBiomarkers(cancerType, stage, id, age),
    timeline: buildTimeline(cancerType, stage, treatment, diagnosisDate),
  };
  return { patient };
}

function autoDiagnosisDate(id: string, index: number) {
  const daysAgo = 60 + (hashString(id + index) % 1500);
  return addDays(todayIso(), -daysAgo);
}

function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function titleCase(value: string) {
  return value
    .toLowerCase()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function buildBiomarkers(
  cancerType: CancerType,
  stage: Stage,
  id: string,
  age: number
): Patient["biomarkers"] {
  const seed = hashString(id + cancerType + stage);
  const stageNum = { I: 1, II: 2, III: 3, IV: 4 }[stage];
  const markerMap: Record<
    CancerType,
    { name: string; unit: string; base: number }
  > = {
    Breast: { name: "CA 15-3", unit: "U/mL", base: 12 },
    Skin: { name: "LDH", unit: "U/L", base: 135 },
    Lung: { name: "CYFRA 21-1", unit: "ng/mL", base: 2.1 },
    Colorectal: { name: "CEA", unit: "ng/mL", base: 1.8 },
    Prostate: { name: "PSA", unit: "ng/mL", base: 3.1 },
  };
  const marker = markerMap[cancerType];
  return {
    hemoglobin:
      Math.round(Math.max(7.8, Math.min(16, 13.6 - stageNum * 0.5 + ((seed % 30) / 10 - 1.5))) * 10) / 10,
    wbc:
      Math.round(Math.max(3.4, Math.min(15, 7.4 + ((seed >> 3) % 40) / 10 - 2)) * 10) / 10,
    platelets: Math.round(Math.max(95, Math.min(420, 250 - stageNum * 10 + ((seed >> 5) % 80) - 40))),
    tumorMarkerName: marker.name,
    tumorMarkerUnit: marker.unit,
    tumorMarker:
      Math.round(marker.base * (1 + stageNum * 0.35 + ((seed >> 7) % 50) / 100) * 10) / 10,
    ecog: Math.min(3, Math.max(0, Math.round(stageNum * 0.5 - 0.2 + ((seed >> 9) % 20) / 20))),
  };
}

export function buildTimeline(
  cancerType: CancerType,
  stage: Stage,
  treatment: string,
  diagnosisDate: string
): Patient["timeline"] {
  return [
    {
      date: diagnosisDate,
      event: "Initial diagnosis & staging",
      note: `${cancerType} cancer confirmed at Stage ${stage}`,
    },
    {
      date: addDays(diagnosisDate, 7),
      event: "Histopathology review",
      note: "Biopsy reviewed; baseline tumour markers recorded",
    },
    {
      date: addDays(diagnosisDate, 16),
      event: `Treatment initiated — ${treatment}`,
      note: "First cycle completed; toxicity profile within tolerance",
    },
    {
      date: addDays(diagnosisDate, 95),
      event: "Response assessment",
      note: "Imaging and biomarker response documented",
    },
    {
      date: addDays(diagnosisDate, 185),
      event: "Follow-up & survivorship review",
      note: "Next cycle and supportive-care plan scheduled",
    },
  ];
}

export function generatePatientId(patients: Patient[]): string {
  let max = 0;
  for (const patient of patients) {
    const numeric = Number(patient.id.replace(/\D/g, "")) || 0;
    if (numeric > max) max = numeric;
  }
  return `CC-${String(max + 1).padStart(4, "0")}`;
}

export interface UploadedFile {
  rows: ParsedRow[];
  valid: Patient[];
  skipped: number;
  errors: string[];
  fileName: string;
}

export function parseUploadedFile(
  text: string,
  fileName: string,
  existingIds: Set<string>
): UploadedFile {
  const errors: string[] = [];
  const isJson = /\.(json)$/i.test(fileName) || text.trim().startsWith("[");
  let source: Record<string, string>[] = [];

  if (isJson) {
    try {
      const parsed = JSON.parse(text);
      const arr = Array.isArray(parsed) ? parsed : parsed?.patients ?? parsed?.data;
      if (!Array.isArray(arr)) {
        throw new Error("JSON must be an array of patient objects");
      }
      source = arr.map((item) =>
        Object.fromEntries(
          Object.entries(item ?? {}).map(([k, v]) => [k, String(v ?? "")])
        )
      );
    } catch (err) {
      errors.push(
        err instanceof Error ? err.message : "Could not parse the JSON file"
      );
    }
  } else {
    const table = parseCsv(text);
    if (table.length < 2) {
      errors.push("The file is empty or has no data rows");
    } else {
      const headers = table[0].map(normalizeHeader);
      const missing = REQUIRED_HEADERS.filter((h) => !headers.includes(h));
      if (missing.length > 0) {
        errors.push(
          `Missing required column${missing.length > 1 ? "s" : ""}: ${missing.join(
            ", "
          )}`
        );
      }
      source = table.slice(1).map((cells) => {
        const record: Record<string, string> = {};
        headers.forEach((header, i) => {
          if (header) record[header] = (cells[i] ?? "").trim();
        });
        return record;
      });
    }
  }

  let counter = Math.max(0, ...[...existingIds].map((id) => Number(id.replace(/\D/g, "")) || 0)) + 1;
  const nextId = () => {
    let candidate = `CC-${String(counter).padStart(4, "0")}`;
    while (existingIds.has(candidate)) {
      counter += 1;
      candidate = `CC-${String(counter).padStart(4, "0")}`;
    }
    counter += 1;
    return candidate;
  };

  const rows: ParsedRow[] = source.map((raw, index) => {
    const result = normalizeRecord(raw, index, existingIds, nextId);
    if (result.error) {
      return { index, raw, error: result.error };
    }
    return { index, raw, patient: result.patient };
  });

  const valid = rows
    .map((r) => r.patient)
    .filter((p): p is Patient => Boolean(p));
  const skipped = rows.length - valid.length;
  const rowErrors = rows
    .filter((r) => r.error)
    .slice(0, 4)
    .map((r) => `Row ${r.index + 2}: ${r.error}`);

  return {
    rows,
    valid,
    skipped,
    errors: [...errors, ...rowErrors],
    fileName,
  };
}

export function toCsv(patients: Patient[]): string {
  const headers = [
    "patient_id",
    "name",
    "age",
    "gender",
    "cancer_type",
    "stage",
    "status",
    "treatment",
    "survival_rate",
    "diagnosis_date",
    "city",
  ];
  const escape = (value: string | number) => {
    const text = String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = patients.map((p) =>
    [
      p.id,
      p.name,
      p.age,
      p.gender,
      p.cancerType,
      p.stage,
      p.status,
      p.treatment,
      p.survival,
      p.diagnosisDate,
      p.city,
    ]
      .map(escape)
      .join(",")
  );
  return [headers.join(","), ...lines].join("\n");
}

export function downloadFile(
  filename: string,
  content: string,
  mime = "text/csv;charset=utf-8"
) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
