"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileJson,
  FileSpreadsheet,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { downloadFile, parseUploadedFile, type UploadedFile } from "@/lib/csv";
import { useAppStore } from "@/store/use-app-store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Phase = "idle" | "preview" | "ingesting" | "done";

const STEPS = [
  "Validating schema headers",
  "Writing parquet files to HDFS",
  "Registering Hive partition",
  "Refreshing dashboard aggregates",
];

const TEMPLATE = [
  "patient_id,name,age,gender,cancer_type,stage,status,treatment,survival_rate,diagnosis_date,city",
  "CC-9001,Example Patient,54,Female,Breast,II,Active Treatment,Chemotherapy,78.5,2023-04-12,Mumbai",
  "CC-9002,Sample Record,67,Male,Lung,III,Under Observation,Immunotherapy,42.1,2022-11-03,Delhi",
  "CC-9003,Demo Entry,45,Female,Skin,I,Remission,Surgery,91.2,2024-01-19,Bengaluru",
].join("\n");

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function UploadDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<UploadedFile | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [reading, setReading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setPhase("idle");
    setFileName("");
    setResult(null);
    setProgress(0);
    setStepIndex(0);
  };

  const handleFile = async (file: File) => {
    setReading(true);
    try {
      const text = await file.text();
      const ids = new Set(useAppStore.getState().patients.map((p) => p.id));
      const parsed = parseUploadedFile(text, file.name, ids);
      setFileName(file.name);
      setResult(parsed);
      setPhase("preview");
    } catch {
      toast.error("Could not read the selected file");
    } finally {
      setReading(false);
    }
  };

  const ingest = async () => {
    if (!result || result.valid.length === 0) return;
    setPhase("ingesting");
    setProgress(0);
    setStepIndex(0);
    for (let index = 0; index < STEPS.length; index += 1) {
      setStepIndex(index);
      await sleep(380);
      setProgress(Math.round(((index + 1) / STEPS.length) * 100));
    }
    useAppStore.getState().addPatients(result.valid);
    toast.success(
      `${result.valid.length} record${result.valid.length === 1 ? "" : "s"} ingested into the live cohort`,
      {
        description:
          result.skipped > 0
            ? `${result.skipped} duplicate or invalid row${result.skipped === 1 ? "" : "s"} skipped`
            : "All dashboard KPIs recalculated",
      }
    );
    setPhase("done");
    await sleep(900);
    onOpenChange(false);
    reset();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && phase !== "ingesting") {
          onOpenChange(false);
          reset();
        }
      }}
    >
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-slate-200 px-6 py-5">
          <DialogTitle className="flex items-center gap-2 text-base">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <UploadCloud className="h-4 w-4" />
            </span>
            Batch ingestion
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs">
            Upload a CSV or JSON file. Headers and values are validated (ages,
            cancer types, stages, diagnosis dates), rows are previewed, then
            streamed into the simulated HDFS warehouse.
          </DialogDescription>
        </DialogHeader>

        <div className="scrollbar-thin flex-1 overflow-y-auto px-6 py-5">
          {phase === "idle" || (phase === "preview" && !result) ? (
            <label
              onDragOver={(event) => {
                event.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragActive(false);
                const file = event.dataTransfer.files?.[0];
                if (file) void handleFile(file);
              }}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all",
                dragActive
                  ? "border-teal-400 bg-teal-50"
                  : "border-slate-200 bg-slate-50 hover:border-teal-300 hover:bg-teal-50/40"
              )}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".csv,.json,application/json,text/csv"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void handleFile(file);
                }}
              />
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
                {reading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
                ) : (
                  <UploadCloud className="h-6 w-6 text-teal-600" />
                )}
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-900">
                Drop your dataset here
              </p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                CSV or JSON, up to a few thousand rows. Required columns:{" "}
                <span className="font-mono text-[11px] text-slate-700">
                  name, age, gender, cancer_type, stage
                </span>
                .
              </p>
              <div className="mt-4 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                  .csv
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  <FileJson className="h-3.5 w-3.5 text-indigo-600" />
                  .json
                </span>
              </div>
            </label>
          ) : null}

          {phase === "preview" && result ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {fileName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {result.valid.length} valid · {result.skipped} skipped
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    reset();
                    inputRef.current?.click();
                  }}
                  className="h-8 text-xs"
                >
                  Choose another file
                </Button>
              </div>

              {result.errors.length > 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Schema notes
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {result.errors.map((error) => (
                      <li
                        key={error}
                        className="text-[11px] leading-relaxed text-amber-700"
                      >
                        {error}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="h-9 text-[11px]">Name</TableHead>
                      <TableHead className="h-9 text-[11px]">Age</TableHead>
                      <TableHead className="h-9 text-[11px]">Type</TableHead>
                      <TableHead className="h-9 text-[11px]">Stage</TableHead>
                      <TableHead className="h-9 text-[11px]">Status</TableHead>
                      <TableHead className="h-9 text-[11px]">Survival</TableHead>
                      <TableHead className="h-9 text-[11px]">Diagnosis</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.rows.slice(0, 6).map((row) => (
                      <TableRow key={row.index} className="h-10">
                        <TableCell className="py-1.5 text-xs">
                          {row.patient?.name ?? (
                            <span className="text-rose-600">
                                              {(row.raw.name ?? "—").slice(0, 24) || "Invalid row"}
                                            </span>
                                          )}
                        </TableCell>
                        <TableCell className="py-1.5 font-mono text-xs">
                          {row.patient?.age ?? "—"}
                        </TableCell>
                        <TableCell className="py-1.5 text-xs">
                          {row.patient?.cancerType ?? "—"}
                        </TableCell>
                        <TableCell className="py-1.5 font-mono text-xs">
                          {row.patient?.stage ?? "—"}
                        </TableCell>
                        <TableCell className="py-1.5 text-xs">
                          {row.patient?.status ?? "Skipped"}
                        </TableCell>
                        <TableCell className="py-1.5 font-mono text-xs">
                          {row.patient
                            ? `${row.patient.survival.toFixed(1)}%`
                            : "—"}
                        </TableCell>
                        <TableCell className="py-1.5 font-mono text-xs">
                          {row.patient?.diagnosisDate ?? "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <p className="text-[11px] text-slate-500">
                Previewing the first {Math.min(6, result.rows.length)} of{" "}
                {result.rows.length} parsed rows.
              </p>
            </div>
          ) : null}

          {phase === "ingesting" || phase === "done" ? (
            <div className="space-y-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-teal-300">
                  <Database className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Streaming to HDFS
                  </p>
                  <p className="text-[11px] text-slate-500">
                    /user/hive/warehouse/oncology/patient_records
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-600">
                    {phase === "done" ? "Ingestion complete" : STEPS[stepIndex]}
                  </span>
                  <span className="font-mono font-semibold text-slate-800">
                    {progress}%
                  </span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>

              <ul className="space-y-2">
                {STEPS.map((step, index) => {
                  const done = phase === "done" || index < stepIndex;
                  const active = !done && index === stepIndex;
                  return (
                    <li key={step} className="flex items-center gap-2 text-xs">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : active ? (
                        <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                      ) : (
                        <span className="flex h-4 w-4 items-center justify-center">
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                        </span>
                      )}
                      <span
                        className={
                          done || active ? "text-slate-800" : "text-slate-400"
                        }
                      >
                        {step}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {result ? (
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Records
                    </p>
                    <p className="font-mono text-lg font-semibold text-slate-900">
                      {result.valid.length}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      HDFS blocks
                    </p>
                    <p className="font-mono text-lg font-semibold text-slate-900">
                      {Math.max(1, Math.ceil(result.valid.length / 64))}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Skipped
                    </p>
                    <p className="font-mono text-lg font-semibold text-slate-900">
                      {result.skipped}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <DialogFooter className="flex-col gap-2 border-t border-slate-200 px-6 py-4 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-2">
            {phase === "idle" ? (
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-slate-500"
                onClick={() => {
                  downloadFile("cancercare-upload-template.csv", TEMPLATE);
                  toast.success("CSV template downloaded");
                }}
              >
                Download template
              </Button>
            ) : null}
            {phase === "preview" ? (
              <span className="text-[11px] text-slate-500">
                {result?.skipped
                  ? "Invalid rows will be excluded automatically"
                  : "Schema validation passed"}
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            {phase !== "ingesting" ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  reset();
                }}
                disabled={phase === "done"}
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </Button>
            ) : null}
            {phase === "preview" ? (
              <Button
                size="sm"
                onClick={ingest}
                disabled={!result || result.valid.length === 0}
                className="bg-teal-600 hover:bg-teal-700"
              >
                Ingest {result?.valid.length ?? 0} records
              </Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
