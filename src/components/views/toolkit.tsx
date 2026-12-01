"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  BookOpen,
  Calculator,
  Download,
  FileText,
  FlaskConical,
  Info,
  Printer,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SurvivalCurveChart } from "@/components/charts/survival-curve";
import {
  CANCER_TYPES,
  STAGES,
  computeKpis,
  filterPatients,
  typeBreakdown,
} from "@/lib/analytics";
import {
  estimateSurvival,
  TYPE_BASE_SURVIVAL,
  TYPE_RISK_LABEL,
} from "@/lib/survival-model";
import { useAppStore } from "@/store/use-app-store";
import { cn } from "@/lib/utils";
import { downloadFile, toCsv } from "@/lib/csv";
import { toast } from "sonner";
import type { CancerType, Gender, Stage } from "@/lib/types";

const RISK_STYLES: Record<
  string,
  { badge: string; bar: string; dot: string }
> = {
  positive: {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    bar: "#059669",
    dot: "bg-emerald-500",
  },
  neutral: {
    badge: "border-sky-200 bg-sky-50 text-sky-700",
    bar: "#0891b2",
    dot: "bg-cyan-500",
  },
  warning: {
    badge: "border-amber-200 bg-amber-50 text-amber-700",
    bar: "#d97706",
    dot: "bg-amber-500",
  },
  danger: {
    badge: "border-rose-200 bg-rose-50 text-rose-700",
    bar: "#e11d48",
    dot: "bg-rose-500",
  },
};

function EstimatorTab() {
  const [age, setAge] = useState(58);
  const [gender, setGender] = useState<Gender>("Female");
  const [cancerType, setCancerType] = useState<CancerType>("Breast");
  const [stage, setStage] = useState<Stage>("II");

  const estimate = useMemo(
    () => estimateSurvival({ age, gender, cancerType, stage }),
    [age, gender, cancerType, stage]
  );
  const risk = RISK_STYLES[estimate.riskTone];

  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <Card className="border-slate-200/80 shadow-card xl:col-span-5 xl:self-start">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Calculator className="h-4 w-4 text-teal-600" />
            Clinical inputs
          </CardTitle>
          <CardDescription className="text-xs">
            Adjust the patient profile to recompute the cohort-weighted survival
            curve.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <Label className="text-xs font-semibold text-slate-700">
                Age at diagnosis
              </Label>
              <span className="rounded-lg bg-teal-50 px-2 py-0.5 font-mono text-xs font-semibold text-teal-700">
                {age} yrs
              </span>
            </div>
            <Slider
              value={[age]}
              onValueChange={(value) => setAge(value[0])}
              min={30}
              max={90}
              step={1}
              aria-label="Age at diagnosis"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-400">
              <span>30</span>
              <span>90</span>
            </div>
          </div>

          <div>
            <Label className="mb-2 block text-xs font-semibold text-slate-700">
              Gender
            </Label>
            <div className="grid grid-cols-2 gap-2">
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
            <Label className="mb-2 block text-xs font-semibold text-slate-700">
              Cancer type
            </Label>
            <Select
              value={cancerType}
              onValueChange={(value) => setCancerType(value as CancerType)}
            >
              <SelectTrigger className="h-9 w-full border-slate-200 bg-white text-xs">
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
            <p className="mt-1.5 text-[10px] text-slate-400">
              {TYPE_RISK_LABEL[cancerType]} · base rate{" "}
              {TYPE_BASE_SURVIVAL[cancerType].toFixed(2)}%
            </p>
          </div>

          <div>
            <Label className="mb-2 block text-xs font-semibold text-slate-700">
              Stage at diagnosis
            </Label>
            <div className="grid grid-cols-4 gap-1.5">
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

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
              <Info className="h-3.5 w-3.5 text-slate-400" />
              How the estimate is computed
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              The model starts from the cohort&apos;s mean survival for the selected
              cancer type, applies a stage offset (+15 / +8 / −4 / −16 points),
              adjusts for age and sex, then projects the probability across five
              years. It is an educational simulation, not a validated clinical
              instrument.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4 xl:col-span-7">
        <Card className="relative overflow-hidden border-slate-200/80 shadow-card">
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-20 blur-3xl"
            style={{ backgroundColor: risk.bar }}
          />
          <CardContent className="p-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Estimated 5-year survival
              </p>
              <div className="mt-1 flex items-end gap-3">
                <span className="font-mono text-5xl font-semibold tracking-tight text-slate-900">
                  {estimate.probability.toFixed(1)}
                  <span className="text-2xl text-slate-400">%</span>
                </span>
                <Badge
                  variant="outline"
                  className={cn("mb-1.5 rounded-full text-[11px]", risk.badge)}
                >
                  <span className={cn("h-1.5 w-1.5 rounded-full", risk.dot)} />
                  {estimate.risk} risk
                </Badge>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                {gender} · {age} years · {cancerType} · Stage {stage}
              </p>
            </div>

            <div className="mt-4">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, estimate.probability)}%`,
                    backgroundColor: risk.bar,
                  }}
                />
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-400">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                {
                  label: "Comparable records",
                  value: String(estimate.comparable.n),
                },
                {
                  label: "Cohort survival",
                  value: `${estimate.comparable.avgSurvival.toFixed(1)}%`,
                },
                {
                  label: "Cohort age",
                  value: `${estimate.comparable.avgAge.toFixed(0)} yrs`,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2"
                >
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                    {item.label}
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Activity className="h-4 w-4 text-teal-600" />
              Projected survival curve
            </CardTitle>
            <CardDescription className="text-xs">
              Estimated probability of survival by year, with a simulated
              confidence band
            </CardDescription>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            <SurvivalCurveChart data={estimate.curve} />
          </CardContent>
        </Card>

        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-3">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="text-[11px] leading-relaxed text-amber-800">
            Academic simulation on synthetic data. Never use this estimator for
            diagnosis, treatment planning or patient communication. A real
            prognostic model would require validated cohort data, calibration and
            clinical oversight.
          </p>
        </div>
      </div>
    </div>
  );
}

function ReportsTab() {
  const patients = useAppStore((state) => state.patients);
  const filters = useAppStore((state) => state.filters);
  const scoped = useMemo(
    () => filterPatients(patients, filters),
    [patients, filters]
  );
  const kpis = computeKpis(scoped);
  const types = typeBreakdown(scoped);
  const isFiltered =
    filters.type !== "all" ||
    filters.stage !== "all" ||
    filters.gender !== "all" ||
    filters.ageGroup !== "all";

  const exportCsv = () => {
    downloadFile("cancercare-cohort.csv", toCsv(scoped));
    toast.success(`Exported ${scoped.length} record${scoped.length === 1 ? "" : "s"} as CSV`);
  };

  const printReport = () => {
    toast.info("Opening the print dialog", {
      description: "Choose “Save as PDF” to export the summary report",
    });
    setTimeout(() => window.print(), 250);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="card-hover border-slate-200/80 shadow-card">
          <CardContent className="p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Download className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">
              Export filtered cohort
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Download the currently filtered patient records as a normalized CSV,
              ready for Excel, Python or a Hadoop re-import.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <Badge
                variant="outline"
                className="rounded-full border-slate-200 bg-slate-50 text-[11px] text-slate-600"
              >
                {scoped.length} records
              </Badge>
              <Badge
                variant="outline"
                className="rounded-full border-slate-200 bg-slate-50 text-[11px] text-slate-600"
              >
                {isFiltered ? "Filtered view" : "Full cohort"}
              </Badge>
            </div>
            <Button
              size="sm"
              onClick={exportCsv}
              className="mt-4 w-full bg-teal-600 hover:bg-teal-700"
            >
              <Download className="h-3.5 w-3.5" />
              Download CSV
            </Button>
          </CardContent>
        </Card>

        <Card className="card-hover border-slate-200/80 shadow-card">
          <CardContent className="p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <Printer className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">
              Print summary report
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Open a presentation-ready report with cohort KPIs, cancer-type and
              stage tables, and the latest automated insights.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <Badge
                variant="outline"
                className="rounded-full border-slate-200 bg-slate-50 text-[11px] text-slate-600"
              >
                A4 layout
              </Badge>
              <Badge
                variant="outline"
                className="rounded-full border-slate-200 bg-slate-50 text-[11px] text-slate-600"
              >
                PDF via print dialog
              </Badge>
            </div>
            <Button
              size="sm"
              onClick={printReport}
              className="mt-4 w-full bg-indigo-600 hover:bg-indigo-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save as PDF
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200/80 shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <FileText className="h-4 w-4 text-teal-600" />
            Report preview
          </CardTitle>
          <CardDescription className="text-xs">
            This is the content that will be sent to the print dialog
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-teal-600 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-xs font-bold text-white">
                  CC
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    CancerCare Analytics
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Cohort Summary Report · Apache Sqoop &amp; Hadoop
                  </p>
                </div>
              </div>
              <div className="text-right text-[10px] leading-relaxed text-slate-500">
                <p className="font-semibold text-slate-700">
                  {isFiltered ? "Filtered cohort view" : "Full cohort view"}
                </p>
                <p>Synthetic data — not for clinical use</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Total records", value: String(kpis.total) },
                { label: "Average age", value: `${kpis.avgAge} yrs` },
                { label: "Active treatments", value: String(kpis.active) },
                { label: "Avg 5-yr survival", value: `${kpis.avgSurvival}%` },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border border-slate-200 px-2.5 py-2"
                >
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                    {item.label}
                  </p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="scrollbar-thin mt-4 overflow-x-auto">
              <Table className="min-w-[520px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="h-8 text-[10px]">Cancer type</TableHead>
                    <TableHead className="h-8 text-right text-[10px]">Records</TableHead>
                    <TableHead className="h-8 text-right text-[10px]">Share</TableHead>
                    <TableHead className="h-8 text-right text-[10px]">Avg age</TableHead>
                    <TableHead className="h-8 text-right text-[10px]">
                      5-yr survival
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {types.map((row) => (
                    <TableRow key={row.type} className="h-8">
                      <TableCell className="py-1.5 text-[11px] font-medium">
                        {row.type}
                      </TableCell>
                      <TableCell className="py-1.5 text-right font-mono text-[11px]">
                        {row.count}
                      </TableCell>
                      <TableCell className="py-1.5 text-right font-mono text-[11px]">
                        {row.share.toFixed(1)}%
                      </TableCell>
                      <TableCell className="py-1.5 text-right font-mono text-[11px]">
                        {row.avgAge.toFixed(1)}
                      </TableCell>
                      <TableCell className="py-1.5 text-right font-mono text-[11px]">
                        {row.avgSurvival.toFixed(2)}%
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <p className="mt-4 text-[10px] leading-relaxed text-slate-400">
              The printed report also includes stage distribution and the
              automated clinical insights generated for the current cohort.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

const SCHEMA_ROWS = [
  ["patient_id", "VARCHAR(12)", "Unique registry identifier, e.g. CC-0001"],
  ["name", "VARCHAR(80)", "Synthetic patient name (unique per record)"],
  ["age", "INT", "Age at last review, 24–88 years"],
  ["gender", "ENUM", "Male / Female"],
  ["cancer_type", "ENUM", "Breast, Skin, Lung, Colorectal, Prostate"],
  ["stage", "ENUM", "Stage I–IV at diagnosis"],
  ["status", "ENUM", "Active Treatment / Remission / Under Observation"],
  ["treatment", "VARCHAR(40)", "Primary treatment modality"],
  ["survival_rate", "DECIMAL(5,1)", "Estimated five-year survival percentage"],
  ["diagnosis_date", "DATE", "ISO date of initial diagnosis"],
  ["city", "VARCHAR(40)", "Registry city for demographic context"],
  ["biomarkers", "JSON", "Haemoglobin, WBC, platelets, tumour marker, ECOG"],
  ["timeline", "JSON", "Ordered treatment events with dates and notes"],
];

const STACK_ROWS = [
  ["Ingestion", "Apache Sqoop 1.4.7", "Parallel JDBC import with 4 mappers"],
  ["Storage", "Hadoop HDFS 3.x", "128 MB blocks, replication factor 3"],
  ["Warehouse", "Apache Hive 3.1.3", "Partitioned ORC tables over HDFS"],
  ["Processing", "Apache Spark 3.5", "Aggregations and survival statistics"],
  ["Presentation", "Next.js 16 + Recharts", "Interactive dashboard and simulator"],
  ["State", "Zustand", "Client-side cohort state and live recalculation"],
  ["Export", "CSV / JSON / Print", "Academic reporting and dataset handoff"],
];

const METHOD_STEPS = [
  {
    title: "Extract",
    text: "Sqoop reads patient_records from MySQL with four parallel mappers, splitting on patient_id so each worker pulls a contiguous, non-overlapping slice.",
  },
  {
    title: "Land",
    text: "Mappers write Parquet part-files compressed with Snappy into the Hive warehouse directory on HDFS, avoiding small-file proliferation.",
  },
  {
    title: "Register",
    text: "The Hive metastore registers cancer_type and stage partitions, and Spark scans the ORC-backed table for analytical queries.",
  },
  {
    title: "Aggregate",
    text: "Cohort KPIs, type and stage matrices, age distributions and survival statistics are computed from the distributed table.",
  },
  {
    title: "Visualise",
    text: "The Next.js dashboard renders KPI ribbons, charts, the patient registry and the cohort-weighted survival estimator.",
  },
  {
    title: "Extend",
    text: "New CSV or JSON batches are schema-validated, appended to the store, and every KPI and chart recalculates immediately.",
  },
];

const FUTURE_SCOPE = [
  "Replace the simulator with a real Cloudera or HDP cluster orchestrated by Apache Airflow.",
  "Add Spark Structured Streaming for near-real-time laboratory and pharmacy feeds.",
  "Train and calibrate a Cox proportional-hazards or gradient-boosted survival model.",
  "Introduce role-based access control, audit logging and data masking for clinical governance.",
  "Localise dashboards and integrate DICOM imaging metadata with the patient timeline.",
];

function DocsTab() {
  return (
    <div className="space-y-4">
      <Card className="border-slate-200/80 shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-teal-600" />
            Project documentation &amp; methodology
          </CardTitle>
          <CardDescription className="text-xs">
            Academic overview of the CancerCare Analytics big data platform
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <section>
            <h3 className="text-sm font-semibold text-slate-900">
              1. Problem statement
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Oncology registries generate far more structured data than
              traditional reporting tools can analyse interactively. A single
              regional registry can hold hundreds of thousands of patient records
              spread across relational tables, making cohort-level questions —
              which cancer type has the worst five-year survival, how stage at
              diagnosis shifts outcomes, what the age distribution looks like —
              expensive to answer with ad-hoc SQL on the production database.
              This project demonstrates how a Hadoop-based ingestion and
              analytics pipeline moves that workload into a distributed store
              where it can be queried repeatedly without impacting the
              operational system.
            </p>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-slate-900">
              2. Objectives
            </h3>
            <ul className="mt-1.5 space-y-1">
              {[
                "Ingest a relational oncology registry into HDFS using Apache Sqoop with parallel mappers.",
                "Model the records in Hive and Spark as a partitioned analytical table.",
                "Deliver an executive dashboard that answers cohort, demographic and survival questions interactively.",
                "Simulate batch ingestion so evaluators can observe the MapReduce lifecycle without a live cluster.",
                "Provide a survival estimator and exportable reports for academic presentation.",
              ].map((objective) => (
                <li
                  key={objective}
                  className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                  {objective}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-slate-900">
              3. Dataset schema
            </h3>
            <p className="mt-1.5 text-xs text-slate-500">
              The synthetic cohort contains 154 records across five cancer types,
              with an average age of 60 years and a mean five-year survival of
              63.9%.
            </p>
            <div className="scrollbar-thin mt-3 overflow-x-auto rounded-xl border border-slate-200">
              <Table className="min-w-[560px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="h-9 text-[10px]">Field</TableHead>
                    <TableHead className="h-9 text-[10px]">Type</TableHead>
                    <TableHead className="h-9 text-[10px]">Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {SCHEMA_ROWS.map((row) => (
                    <TableRow key={row[0]} className="h-9">
                      <TableCell className="py-1.5 font-mono text-[11px] font-medium text-slate-800">
                        {row[0]}
                      </TableCell>
                      <TableCell className="py-1.5 font-mono text-[11px] text-slate-500">
                        {row[1]}
                      </TableCell>
                      <TableCell className="py-1.5 text-[11px] text-slate-600">
                        {row[2]}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-slate-900">
              4. Big data technology stack
            </h3>
            <div className="scrollbar-thin mt-3 overflow-x-auto rounded-xl border border-slate-200">
              <Table className="min-w-[520px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="h-9 text-[10px]">Layer</TableHead>
                    <TableHead className="h-9 text-[10px]">Technology</TableHead>
                    <TableHead className="h-9 text-[10px]">Role</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {STACK_ROWS.map((row) => (
                    <TableRow key={row[0]} className="h-9">
                      <TableCell className="py-1.5 text-[11px] font-semibold text-slate-800">
                        {row[0]}
                      </TableCell>
                      <TableCell className="py-1.5 font-mono text-[11px] text-indigo-700">
                        {row[1]}
                      </TableCell>
                      <TableCell className="py-1.5 text-[11px] text-slate-600">
                        {row[2]}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-slate-900">
              5. Methodology
            </h3>
            <ol className="mt-2 space-y-3">
              {METHOD_STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 font-mono text-[10px] font-semibold text-teal-700">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                      {step.text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-slate-900">
              6. Future scope
            </h3>
            <ul className="mt-1.5 space-y-1">
              {FUTURE_SCOPE.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
                >
                  <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-3">
            <p className="text-[11px] leading-relaxed text-amber-800">
              <span className="font-semibold">Academic disclaimer.</span> All
              patient records are synthetic and generated for demonstration. The
              survival model is a statistical illustration built from cohort
              weights, not a validated clinical tool, and must not inform real
              medical decisions.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function ToolkitView() {
  const tab = useAppStore((state) => state.toolkitTab);
  const setTab = useAppStore((state) => state.setToolkitTab);

  return (
    <div className="space-y-5">
      <Tabs value={tab} onValueChange={(value) => setTab(value as typeof tab)}>
        <TabsList className="grid h-auto w-full grid-cols-1 gap-1 bg-slate-100/80 p-1 sm:grid-cols-3">
          <TabsTrigger
            value="estimator"
            className="gap-1.5 text-xs data-[state=active]:bg-white data-[state=active]:shadow-sm"
          >
            <Calculator className="h-3.5 w-3.5" />
            Survival estimator
          </TabsTrigger>
          <TabsTrigger
            value="reports"
            className="gap-1.5 text-xs data-[state=active]:bg-white data-[state=active]:shadow-sm"
          >
            <FileText className="h-3.5 w-3.5" />
            Reports &amp; export
          </TabsTrigger>
          <TabsTrigger
            value="docs"
            className="gap-1.5 text-xs data-[state=active]:bg-white data-[state=active]:shadow-sm"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Documentation
          </TabsTrigger>
        </TabsList>

        <TabsContent value="estimator" className="mt-4">
          <EstimatorTab />
        </TabsContent>
        <TabsContent value="reports" className="mt-4">
          <ReportsTab />
        </TabsContent>
        <TabsContent value="docs" className="mt-4">
          <DocsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
