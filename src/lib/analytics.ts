import type {
  CancerType,
  Gender,
  Patient,
  Stage,
  PatientStatus,
} from "@/lib/types";

export const CANCER_TYPES: CancerType[] = [
  "Breast",
  "Skin",
  "Lung",
  "Colorectal",
  "Prostate",
];

export const STAGES: Stage[] = ["I", "II", "III", "IV"];

export const STATUSES: PatientStatus[] = [
  "Active Treatment",
  "Remission",
  "Under Observation",
];

export const TYPE_COLORS: Record<CancerType, string> = {
  Breast: "#E11D48",
  Skin: "#D97706",
  Lung: "#4F46E5",
  Colorectal: "#0891B2",
  Prostate: "#059669",
};

export const TYPE_SOFT_COLORS: Record<CancerType, string> = {
  Breast: "#FFF1F2",
  Skin: "#FFF7ED",
  Lung: "#EEF2FF",
  Colorectal: "#ECFEFF",
  Prostate: "#ECFDF5",
};

export const STAGE_COLORS: Record<Stage, string> = {
  I: "#059669",
  II: "#0891B2",
  III: "#D97706",
  IV: "#E11D48",
};

export const AGE_BRACKETS = [
  "20-30",
  "31-40",
  "41-50",
  "51-60",
  "61-70",
  "71+",
] as const;

export type AgeBracket = (typeof AGE_BRACKETS)[number];

export interface CohortFilters {
  type: CancerType | "all";
  stage: Stage | "all";
  gender: Gender | "all";
  ageGroup: AgeBracket | "all";
}

export const DEFAULT_FILTERS: CohortFilters = {
  type: "all",
  stage: "all",
  gender: "all",
  ageGroup: "all",
};

export function ageBracket(age: number): AgeBracket {
  if (age <= 30) return "20-30";
  if (age <= 40) return "31-40";
  if (age <= 50) return "41-50";
  if (age <= 60) return "51-60";
  if (age <= 70) return "61-70";
  return "71+";
}

export function filterPatients(
  patients: Patient[],
  filters: CohortFilters
): Patient[] {
  return patients.filter((p) => {
    if (filters.type !== "all" && p.cancerType !== filters.type) return false;
    if (filters.stage !== "all" && p.stage !== filters.stage) return false;
    if (filters.gender !== "all" && p.gender !== filters.gender) return false;
    if (
      filters.ageGroup !== "all" &&
      ageBracket(p.age) !== filters.ageGroup
    ) {
      return false;
    }
    return true;
  });
}

const round = (n: number, dp = 1) => Math.round(n * 10 ** dp) / 10 ** dp;

export interface Kpis {
  total: number;
  avgAge: number;
  minAge: number;
  maxAge: number;
  active: number;
  activeShare: number;
  avgSurvival: number;
  remission: number;
  observation: number;
}

export function computeKpis(patients: Patient[]): Kpis {
  const total = patients.length;
  if (total === 0) {
    return {
      total: 0,
      avgAge: 0,
      minAge: 0,
      maxAge: 0,
      active: 0,
      activeShare: 0,
      avgSurvival: 0,
      remission: 0,
      observation: 0,
    };
  }
  const avgAge = patients.reduce((s, p) => s + p.age, 0) / total;
  const ages = patients.map((p) => p.age);
  const active = patients.filter((p) => p.status === "Active Treatment").length;
  const remission = patients.filter((p) => p.status === "Remission").length;
  const observation = patients.filter(
    (p) => p.status === "Under Observation"
  ).length;
  const avgSurvival =
    patients.reduce((s, p) => s + p.survival, 0) / total;
  return {
    total,
    avgAge: round(avgAge, 1),
    minAge: Math.min(...ages),
    maxAge: Math.max(...ages),
    active,
    activeShare: round((active / total) * 100, 1),
    avgSurvival: round(avgSurvival, 1),
    remission,
    observation,
  };
}

export interface TypeStat {
  type: CancerType;
  count: number;
  share: number;
  avgSurvival: number;
  avgAge: number;
  active: number;
}

export function typeBreakdown(patients: Patient[]): TypeStat[] {
  return CANCER_TYPES.map((type) => {
    const group = patients.filter((p) => p.cancerType === type);
    const n = group.length || 1;
    return {
      type,
      count: group.length,
      share: round((group.length / (patients.length || 1)) * 100, 1),
      avgSurvival: round(
        group.reduce((s, p) => s + p.survival, 0) / n,
        2
      ),
      avgAge: round(group.reduce((s, p) => s + p.age, 0) / n, 1),
      active: group.filter((p) => p.status === "Active Treatment").length,
    };
  });
}

export interface StageStat {
  stage: Stage;
  count: number;
  share: number;
  avgSurvival: number;
}

export function stageBreakdown(patients: Patient[]): StageStat[] {
  return STAGES.map((stage) => {
    const group = patients.filter((p) => p.stage === stage);
    const n = group.length || 1;
    return {
      stage,
      count: group.length,
      share: round((group.length / (patients.length || 1)) * 100, 1),
      avgSurvival: round(
        group.reduce((s, p) => s + p.survival, 0) / n,
        1
      ),
    };
  });
}

export interface AgeGenderStat {
  bracket: AgeBracket;
  male: number;
  female: number;
  total: number;
}

export function ageGenderDistribution(patients: Patient[]): AgeGenderStat[] {
  return AGE_BRACKETS.map((bracket) => {
    const group = patients.filter((p) => ageBracket(p.age) === bracket);
    return {
      bracket,
      male: group.filter((p) => p.gender === "Male").length,
      female: group.filter((p) => p.gender === "Female").length,
      total: group.length,
    };
  });
}

export interface SurvivalCell {
  type: CancerType;
  stage: Stage;
  value: number;
  count: number;
}

export function survivalMatrix(patients: Patient[]): SurvivalCell[] {
  const cells: SurvivalCell[] = [];
  for (const type of CANCER_TYPES) {
    for (const stage of STAGES) {
      const group = patients.filter(
        (p) => p.cancerType === type && p.stage === stage
      );
      cells.push({
        type,
        stage,
        value:
          group.length === 0
            ? 0
            : round(
                group.reduce((s, p) => s + p.survival, 0) / group.length,
                1
              ),
        count: group.length,
      });
    }
  }
  return cells;
}

export type SortKey =
  | "id"
  | "name"
  | "age"
  | "cancerType"
  | "stage"
  | "status"
  | "survival"
  | "updatedAt";

export function sortPatients(
  patients: Patient[],
  key: SortKey,
  dir: "asc" | "desc"
): Patient[] {
  const factor = dir === "asc" ? 1 : -1;
  return [...patients].sort((a, b) => {
    let cmp = 0;
    switch (key) {
      case "age":
      case "survival":
        cmp = a[key] - b[key];
        break;
      case "stage": {
        const order: Record<Stage, number> = { I: 1, II: 2, III: 3, IV: 4 };
        cmp = order[a.stage] - order[b.stage];
        break;
      }
      case "updatedAt":
      case "diagnosisDate":
        cmp = a.updatedAt.localeCompare(b.updatedAt);
        break;
      default:
        cmp = String(a[key]).localeCompare(String(b[key]));
    }
    return cmp * factor;
  });
}

export interface Insight {
  id: string;
  tone: "positive" | "warning" | "neutral";
  title: string;
  text: string;
}

function pct(n: number) {
  return `${n.toFixed(1)}%`;
}

export function generateInsights(
  scoped: Patient[],
  all: Patient[],
  filters: CohortFilters
): Insight[] {
  if (scoped.length === 0) {
    return [
      {
        id: "empty",
        tone: "neutral",
        title: "No records in this cohort",
        text: "Broaden the cancer type or stage filter to repopulate the analysis charts.",
      },
    ];
  }

  const insights: Insight[] = [];
  const kpis = computeKpis(scoped);
  const allKpis = computeKpis(all);
  const types = typeBreakdown(scoped).filter((t) => t.count > 0);
  const stages = stageBreakdown(scoped).filter((s) => s.count > 0);
  const ranked = [...types].sort((a, b) => b.avgSurvival - a.avgSurvival);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const dominant = [...types].sort((a, b) => b.count - a.count)[0];

  if (filters.type !== "all") {
    const stat = types.find((t) => t.type === filters.type)!;
    const delta = stat.avgSurvival - allKpis.avgSurvival;
    insights.push({
      id: "type-share",
      tone: delta >= 0 ? "positive" : "warning",
      title: `${stat.type} cohort snapshot`,
      text: `${stat.type} cancer accounts for ${pct(
        stat.share
      )} of the selected cohort (${stat.count} records) with a mean 5-year survival of ${pct(
        stat.avgSurvival
      )}, ${delta >= 0 ? "+" : ""}${delta.toFixed(
        1
      )} percentage points versus the full-cohort average of ${pct(
        allKpis.avgSurvival
      )}.`,
    });
    const stageStats = [...stages].sort((a, b) => b.count - a.count);
    insights.push({
      id: "type-stage",
      tone: "neutral",
      title: "Stage concentration",
      text: `Stage ${stageStats[0].stage} is the most frequently recorded stage for ${stat.type} cases (${stageStats[0].count} of ${stat.count}), and ${stat.active} patients are currently on active treatment.`,
    });
  } else {
    insights.push({
      id: "dominant",
      tone: "neutral",
      title: "Cancer mix",
      text: `${dominant.type} cancer is the largest cohort at ${pct(
        dominant.share
      )} of records (${dominant.count} patients), followed by ${
        [...types].sort((a, b) => b.count - a.count)[1]?.type ?? "—"
      }.`,
    });
  }

  if (types.length > 1) {
    insights.push({
      id: "survival-range",
      tone: "warning",
      title: "Survival spread",
      text: `${best.type} cancer shows the highest mean 5-year survival at ${pct(
        best.avgSurvival
      )}, whereas ${worst.type} cancer records the lowest at ${pct(
        worst.avgSurvival
      )} — a ${pct(best.avgSurvival - worst.avgSurvival)} gap across the cohort.`,
    });
  }

  if (filters.stage !== "all") {
    const otherStages = stageBreakdown(all).filter(
      (s) => s.stage !== filters.stage
    );
    const otherAvg =
      otherStages.reduce((s, x) => s + x.avgSurvival * x.count, 0) /
      (otherStages.reduce((s, x) => s + x.count, 0) || 1);
    insights.push({
      id: "stage-delta",
      tone: kpis.avgSurvival >= otherAvg ? "positive" : "warning",
      title: `Stage ${filters.stage} outlook`,
      text: `Stage ${filters.stage} records average ${pct(
        kpis.avgSurvival
      )} 5-year survival against ${pct(
        otherAvg
      )} for the remaining stages, with an average patient age of ${Math.round(
        kpis.avgAge
      )} years.`,
    });
  }

  const female = scoped.filter((p) => p.gender === "Female").length;
  const male = scoped.length - female;
  const skew =
    female / scoped.length >= 0.65
      ? "female-predominant"
      : male / scoped.length >= 0.65
        ? "male-predominant"
        : "balanced";
  insights.push({
    id: "demography",
    tone: "neutral",
    title: "Demographic profile",
    text: `The cohort has a ${skew} gender split (${male} male / ${female} female), a mean age of ${Math.round(
      kpis.avgAge
    )} years, and ${kpis.activeShare}% of patients on active treatment.`,
  });

  return insights.slice(0, 4);
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function formatDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
