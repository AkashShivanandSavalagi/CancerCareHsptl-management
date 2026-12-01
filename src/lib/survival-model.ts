import {
  CANCER_TYPES,
  STAGES,
  filterPatients,
} from "@/lib/analytics";
import { PATIENTS } from "@/lib/data/patients";
import type { CancerType, Gender, Stage } from "@/lib/types";

/**
 * Cohort-weighted survival model.
 * Base rates come directly from the synthetic dataset's per-type means, then
 * adjusted for stage, age and sex. This is an educational estimator, not a
 * validated clinical instrument.
 */
export const TYPE_BASE_SURVIVAL: Record<CancerType, number> = {
  Breast: 76.96,
  Skin: 64.34,
  Lung: 38.45,
  Colorectal: 53.5,
  Prostate: 64.0,
};

export const STAGE_SURVIVAL_OFFSET: Record<Stage, number> = {
  I: 15,
  II: 8,
  III: -4,
  IV: -16,
};

export const TYPE_RISK_LABEL: Record<CancerType, string> = {
  Breast: "Adenocarcinoma",
  Skin: "Melanoma / non-melanoma",
  Lung: "Bronchogenic",
  Colorectal: "Adenocarcinoma",
  Prostate: "Adenocarcinoma",
};

export interface SurvivalEstimate {
  probability: number;
  risk: "Favourable" | "Intermediate" | "Elevated" | "High";
  riskTone: "positive" | "neutral" | "warning" | "danger";
  curve: { year: number; estimate: number; lower: number; upper: number }[];
  comparable: { n: number; avgSurvival: number; avgAge: number };
}

export interface SurvivalInput {
  age: number;
  gender: Gender;
  cancerType: CancerType;
  stage: Stage;
}

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

export function estimateSurvival(input: SurvivalInput): SurvivalEstimate {
  const base = TYPE_BASE_SURVIVAL[input.cancerType];
  const stage = STAGE_SURVIVAL_OFFSET[input.stage];
  const ageEffect = (60 - input.age) * 0.32;
  const sexEffect = input.gender === "Female" ? 0.8 : -0.4;
  const raw = base + stage + ageEffect + sexEffect;
  const probability = Math.round(clamp(raw, 4, 97) * 10) / 10;

  const curve = [1, 2, 3, 4, 5].map((year) => {
    const estimate =
      Math.round(Math.pow(probability / 100, year / 5) * 1000) / 10;
    const spread = 4.6 - year * 0.35;
    return {
      year,
      estimate,
      lower: Math.round(clamp(estimate - spread, 0, 100) * 10) / 10,
      upper: Math.round(clamp(estimate + spread, 0, 100) * 10) / 10,
    };
  });

  const comparable = filterPatients(PATIENTS, {
    type: input.cancerType,
    stage: input.stage,
    gender: "all",
    ageGroup: "all",
  });
  const comparableN = comparable.length;
  const comparableSurvival =
    comparableN > 0
      ? Math.round(
          (comparable.reduce((s, p) => s + p.survival, 0) / comparableN) * 10
        ) / 10
      : base;

  let risk: SurvivalEstimate["risk"] = "Intermediate";
  let riskTone: SurvivalEstimate["riskTone"] = "neutral";
  if (probability >= 72) {
    risk = "Favourable";
    riskTone = "positive";
  } else if (probability >= 52) {
    risk = "Intermediate";
    riskTone = "neutral";
  } else if (probability >= 34) {
    risk = "Elevated";
    riskTone = "warning";
  } else {
    risk = "High";
    riskTone = "danger";
  }

  return {
    probability,
    risk,
    riskTone,
    curve,
    comparable: {
      n: comparableN,
      avgSurvival: comparableSurvival,
      avgAge:
        comparableN > 0
          ? Math.round(
              (comparable.reduce((s, p) => s + p.age, 0) / comparableN) * 10
            ) / 10
          : input.age,
    },
  };
}

export const ESTIMATOR_TYPES = CANCER_TYPES;
export const ESTIMATOR_STAGES = STAGES;
