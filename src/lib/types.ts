export type CancerType = "Breast" | "Skin" | "Lung" | "Colorectal" | "Prostate";
export type Stage = "I" | "II" | "III" | "IV";
export type Gender = "Male" | "Female";
export type PatientStatus = "Active Treatment" | "Remission" | "Under Observation";

export interface Biomarkers {
  hemoglobin: number;
  wbc: number;
  platelets: number;
  tumorMarkerName: string;
  tumorMarkerUnit: string;
  tumorMarker: number;
  ecog: number;
}

export interface TimelineEvent {
  date: string;
  event: string;
  note: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  cancerType: CancerType;
  stage: Stage;
  status: PatientStatus;
  treatment: string;
  survival: number;
  diagnosisDate: string;
  updatedAt: string;
  city: string;
  biomarkers: Biomarkers;
  timeline: TimelineEvent[];
}
