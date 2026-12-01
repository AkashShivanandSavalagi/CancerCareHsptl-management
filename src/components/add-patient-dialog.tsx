"use client";

import { useMemo, useState } from "react";
import { Loader2, UserPlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CANCER_TYPES,
  STAGES,
  STATUSES,
} from "@/lib/analytics";
import {
  TREATMENTS_BY_TYPE,
  buildBiomarkers,
  buildTimeline,
  generatePatientId,
  titleCase,
} from "@/lib/csv";
import { estimateSurvival } from "@/lib/survival-model";
import {
  todayIso,
  validateAge,
  validateDateString,
  validateName,
  validateSurvival,
} from "@/lib/validation";
import { useAppStore } from "@/store/use-app-store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { CancerType, Gender, Patient, PatientStatus, Stage } from "@/lib/types";

interface FieldErrors {
  name?: string;
  age?: string;
  survival?: string;
  diagnosisDate?: string;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-[11px] font-medium text-rose-600">{message}</p>;
}

export function AddPatientDialog({
  open,
  onOpenChange,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded?: (patient: Patient) => void;
}) {
  const [name, setName] = useState("");
  const [age, setAge] = useState("58");
  const [gender, setGender] = useState<Gender>("Female");
  const [cancerType, setCancerType] = useState<CancerType>("Breast");
  const [stage, setStage] = useState<Stage>("II");
  const [status, setStatus] = useState<PatientStatus>("Active Treatment");
  const [treatment, setTreatment] = useState("");
  const [survivalOverride, setSurvivalOverride] = useState<string | null>(null);
  const [diagnosisDate, setDiagnosisDate] = useState("");
  const [city, setCity] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const derivedSurvival = useMemo(
    () =>
      estimateSurvival({
        age: Number(age) > 0 ? Number(age) : 60,
        gender,
        cancerType,
        stage,
      }).probability,
    [age, gender, cancerType, stage]
  );
  const survivalValue =
    survivalOverride === null || survivalOverride.trim() === ""
      ? String(derivedSurvival)
      : survivalOverride;

  const resetForm = () => {
    setName("");
    setAge("58");
    setGender("Female");
    setCancerType("Breast");
    setStage("II");
    setStatus("Active Treatment");
    setTreatment("");
    setSurvivalOverride(null);
    setDiagnosisDate("");
    setCity("");
    setErrors({});
  };

  const handleSubmit = () => {
    const nextErrors: FieldErrors = {};

    const nameCheck = validateName(name);
    if (!nameCheck.ok) nextErrors.name = nameCheck.error;

    const ageCheck = validateAge(age);
    if (!ageCheck.ok) nextErrors.age = ageCheck.error;

    const dateCheck = validateDateString(diagnosisDate, {
      fieldLabel: "Diagnosis date",
    });
    if (!dateCheck.ok) nextErrors.diagnosisDate = dateCheck.error;

    const survivalCheck = validateSurvival(survivalValue);
    if (!survivalCheck.ok) nextErrors.survival = survivalCheck.error;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    setSubmitting(true);
    const patients = useAppStore.getState().patients;
    const id = generatePatientId(patients);
    const finalTreatment =
      treatment || TREATMENTS_BY_TYPE[cancerType][0];

    const patient: Patient = {
      id,
      name: titleCase(nameCheck.value!),
      age: ageCheck.value!,
      gender,
      cancerType,
      stage,
      status,
      treatment: finalTreatment,
      survival: survivalCheck.value ?? derivedSurvival,
      diagnosisDate: dateCheck.iso!,
      updatedAt: todayIso(),
      city: city.trim() || "Unspecified",
      biomarkers: buildBiomarkers(cancerType, stage, id, ageCheck.value!),
      timeline: buildTimeline(
        cancerType,
        stage,
        finalTreatment,
        dateCheck.iso!
      ),
    };

    useAppStore.getState().addPatient(patient);
    setSubmitting(false);
    toast.success(`${patient.name} added to the cohort`, {
      description: `Assigned record ID ${patient.id} · all KPIs recalculated`,
    });
    onOpenChange(false);
    resetForm();
    onAdded?.(patient);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onOpenChange(false);
          resetForm();
        }
      }}
    >
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <UserPlus className="h-4 w-4" />
            </span>
            Add patient
          </DialogTitle>
          <DialogDescription className="text-xs">
            Creates a live record with an auto-generated ID, cohort-weighted
            survival estimate, biomarkers and treatment timeline.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-4 py-1 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label className="text-xs font-semibold text-slate-700">
              Patient name
            </Label>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Meera Iyer"
              className={cn(
                "mt-1.5 h-9 border-slate-200 bg-white text-sm",
                errors.name && "border-rose-300 focus-visible:ring-rose-500/30"
              )}
              aria-invalid={Boolean(errors.name)}
            />
            <FieldError message={errors.name} />
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">Age</Label>
            <Input
              type="number"
              min={1}
              max={110}
              value={age}
              onChange={(event) => setAge(event.target.value)}
              className={cn(
                "mt-1.5 h-9 border-slate-200 bg-white text-sm",
                errors.age && "border-rose-300 focus-visible:ring-rose-500/30"
              )}
              aria-invalid={Boolean(errors.age)}
            />
            <FieldError message={errors.age} />
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">Gender</Label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(["Female", "Male"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setGender(option)}
                  className={cn(
                    "h-9 rounded-lg border text-xs font-semibold transition-all",
                    gender === option
                      ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  )}
                  aria-pressed={gender === option}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">
              Cancer type
            </Label>
            <Select
              value={cancerType}
              onValueChange={(value) => {
                setCancerType(value as CancerType);
                setTreatment("");
              }}
            >
              <SelectTrigger className="mt-1.5 h-9 w-full border-slate-200 bg-white text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CANCER_TYPES.map((type) => (
                  <SelectItem key={type} value={type} className="text-xs">
                    {type} cancer
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">
              Stage at diagnosis
            </Label>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5">
              {STAGES.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setStage(option)}
                  className={cn(
                    "h-9 rounded-lg border font-mono text-xs font-semibold transition-all",
                    stage === option
                      ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"
                  )}
                  aria-pressed={stage === option}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">Status</Label>
            <Select value={status} onValueChange={(value) => setStatus(value as PatientStatus)}>
              <SelectTrigger className="mt-1.5 h-9 w-full border-slate-200 bg-white text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((option) => (
                  <SelectItem key={option} value={option} className="text-xs">
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">
              Treatment
            </Label>
            <Select value={treatment} onValueChange={setTreatment}>
              <SelectTrigger className="mt-1.5 h-9 w-full border-slate-200 bg-white text-xs">
                <SelectValue placeholder="Auto-select" />
              </SelectTrigger>
              <SelectContent>
                {TREATMENTS_BY_TYPE[cancerType].map((option) => (
                  <SelectItem key={option} value={option} className="text-xs">
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">
              Estimated 5-yr survival (%)
            </Label>
            <Input
              type="number"
              min={0}
              max={100}
              step={0.1}
              value={survivalValue}
              onChange={(event) => setSurvivalOverride(event.target.value)}
              className={cn(
                "mt-1.5 h-9 border-slate-200 bg-white font-mono text-sm",
                errors.survival && "border-rose-300 focus-visible:ring-rose-500/30"
              )}
              aria-invalid={Boolean(errors.survival)}
            />
            <p className="mt-1 text-[10px] text-slate-400">
              Pre-filled from the cohort model — adjust if needed
            </p>
            <FieldError message={errors.survival} />
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">
              Diagnosis date
            </Label>
            <Input
              type="date"
              min="1900-01-01"
              max={todayIso()}
              value={diagnosisDate}
              onChange={(event) => setDiagnosisDate(event.target.value)}
              className={cn(
                "mt-1.5 h-9 border-slate-200 bg-white text-sm",
                errors.diagnosisDate &&
                  "border-rose-300 focus-visible:ring-rose-500/30"
              )}
              aria-invalid={Boolean(errors.diagnosisDate)}
            />
            <p className="mt-1 text-[10px] text-slate-400">
              Validated: real calendar date, not in the future
            </p>
            <FieldError message={errors.diagnosisDate} />
          </div>

          <div className="sm:col-span-2">
            <Label className="text-xs font-semibold text-slate-700">
              City (optional)
            </Label>
            <Input
              value={city}
              onChange={(event) => setCity(event.target.value)}
              placeholder="e.g. Mumbai"
              className="mt-1.5 h-9 border-slate-200 bg-white text-sm"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              resetForm();
            }}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={submitting}
            className="bg-teal-600 hover:bg-teal-700"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <UserPlus className="h-3.5 w-3.5" />
            )}
            Add patient
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
