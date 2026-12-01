"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Download,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserPlus,
  X,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AGE_BRACKETS,
  CANCER_TYPES,
  STAGES,
  STATUSES,
  computeKpis,
  filterPatients,
  formatDate,
  sortPatients,
  type SortKey,
} from "@/lib/analytics";
import { useAppStore } from "@/store/use-app-store";
import { cn } from "@/lib/utils";
import { downloadFile, toCsv } from "@/lib/csv";
import { toast } from "sonner";
import {
  Avatar,
  EmptyState,
  StageBadge,
  StatusBadge,
  TypeBadge,
} from "@/components/shared";
import { UploadDialog } from "@/components/upload-dialog";
import { AddPatientDialog } from "@/components/add-patient-dialog";
import type { Patient, PatientStatus } from "@/lib/types";

const PAGE_SIZE = 10;

function survivalColor(value: number) {
  if (value >= 70) return "#059669";
  if (value >= 50) return "#0d9488";
  if (value >= 35) return "#d97706";
  return "#e11d48";
}

function riskFor(value: number) {
  if (value >= 72) {
    return { label: "Favourable", className: "border-emerald-200 bg-emerald-50 text-emerald-700" };
  }
  if (value >= 52) {
    return { label: "Intermediate", className: "border-sky-200 bg-sky-50 text-sky-700" };
  }
  if (value >= 35) {
    return { label: "Elevated", className: "border-amber-200 bg-amber-50 text-amber-700" };
  }
  return { label: "High", className: "border-rose-200 bg-rose-50 text-rose-700" };
}

function SortableHead({
  label,
  column,
  sort,
  onSort,
  className,
}: {
  label: string;
  column: SortKey;
  sort: { key: SortKey; dir: "asc" | "desc" };
  onSort: (key: SortKey) => void;
  className?: string;
}) {
  const active = sort.key === column;
  return (
    <TableHead className={cn("h-11 text-[11px]", className)}>
      <button
        type="button"
        onClick={() => onSort(column)}
        className="inline-flex items-center gap-1 font-semibold uppercase tracking-wide text-slate-500 transition hover:text-slate-900"
      >
        {label}
        {active ? (
          sort.dir === "asc" ? (
            <ArrowUp className="h-3 w-3 text-teal-600" />
          ) : (
            <ArrowDown className="h-3 w-3 text-teal-600" />
          )
        ) : (
          <ChevronsUpDown className="h-3 w-3 opacity-40" />
        )}
      </button>
    </TableHead>
  );
}

function BioStat({
  label,
  value,
  unit,
  range,
  flag,
}: {
  label: string;
  value: string;
  unit?: string;
  range?: string;
  flag?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border px-3 py-2.5",
        flag
          ? "border-amber-200 bg-amber-50/60"
          : "border-slate-200 bg-slate-50/70"
      )}
    >
      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className="mt-1 font-mono text-base font-semibold text-slate-900">
        {value}
        {unit ? (
          <span className="ml-1 text-[10px] font-normal text-slate-500">
            {unit}
          </span>
        ) : null}
      </p>
      <p
        className={cn(
          "mt-0.5 text-[10px]",
          flag ? "font-medium text-amber-700" : "text-slate-400"
        )}
      >
        {flag ? "Outside reference range" : `Ref. ${range}`}
      </p>
    </div>
  );
}

function DetailItem({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200 bg-white px-3 py-2.5",
        className
      )}
    >
      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-xs font-semibold text-slate-800">{value}</p>
    </div>
  );
}

function PatientDrawer({
  patient,
  onClose,
  onRemove,
}: {
  patient: Patient | null;
  onClose: () => void;
  onRemove: (patient: Patient) => void;
}) {
  return (
    <Sheet
      open={Boolean(patient)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-[580px]">
        <SheetHeader className="sr-only">
          <SheetTitle>{patient?.name ?? "Patient record"}</SheetTitle>
          <SheetDescription>
            Clinical summary, biomarkers and treatment timeline
          </SheetDescription>
        </SheetHeader>
        {patient ? (
          <>
            <div className="relative border-b border-slate-200 bg-gradient-to-br from-teal-50 via-white to-indigo-50/70 px-6 pb-7 pt-6">
              <div className="flex items-start gap-4">
                <Avatar
                  name={patient.name}
                  size="lg"
                  className="h-14 w-14 text-base"
                />
                <div className="min-w-0 flex-1 pr-8">
                  <h3 className="text-lg font-bold leading-tight text-slate-900">
                    {patient.name}
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                    {patient.id} · {patient.city}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <TypeBadge type={patient.cancerType} />
                    <StageBadge stage={patient.stage} />
                    <StatusBadge status={patient.status} />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1">
              <div className="mx-6 -mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Predicted 5-year survival
                    </p>
                    <p className="mt-1 font-mono text-3xl font-semibold tracking-tight text-slate-900">
                      {patient.survival.toFixed(1)}%
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn("rounded-full text-[11px]", riskFor(patient.survival).className)}
                  >
                    {riskFor(patient.survival).label}
                  </Badge>
                </div>
                <Progress
                  value={patient.survival}
                  className="mt-3 h-2 bg-slate-100"
                />
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  Cohort-weighted estimate for {patient.cancerType} · Stage{" "}
                  {patient.stage}. Statistical simulation only — not a clinical
                  prognosis.
                </p>
              </div>

              <div className="mx-6 mt-6">
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Clinical biomarkers
                </h4>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  <BioStat
                    label="Hemoglobin"
                    value={patient.biomarkers.hemoglobin.toFixed(1)}
                    unit="g/dL"
                    range="12.0–16.0"
                    flag={
                      patient.biomarkers.hemoglobin < 12 ||
                      patient.biomarkers.hemoglobin > 16
                    }
                  />
                  <BioStat
                    label="WBC count"
                    value={patient.biomarkers.wbc.toFixed(1)}
                    unit="×10⁹/L"
                    range="4.0–11.0"
                    flag={
                      patient.biomarkers.wbc < 4 ||
                      patient.biomarkers.wbc > 11
                    }
                  />
                  <BioStat
                    label="Platelets"
                    value={String(patient.biomarkers.platelets)}
                    unit="×10⁹/L"
                    range="150–400"
                    flag={
                      patient.biomarkers.platelets < 150 ||
                      patient.biomarkers.platelets > 400
                    }
                  />
                  <BioStat
                    label={patient.biomarkers.tumorMarkerName}
                    value={patient.biomarkers.tumorMarker.toFixed(1)}
                    unit={patient.biomarkers.tumorMarkerUnit}
                    range="baseline"
                    flag={false}
                  />
                  <BioStat
                    label="ECOG status"
                    value={String(patient.biomarkers.ecog)}
                    range="0–2"
                    flag={patient.biomarkers.ecog > 2}
                  />
                  <BioStat
                    label="Age at record"
                    value={String(patient.age)}
                    unit="yrs"
                    range="24–88"
                    flag={false}
                  />
                </div>
              </div>

              <div className="mx-6 mt-6">
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Treatment timeline
                </h4>
                <ol className="relative mt-3 space-y-4 border-l border-slate-200 pl-5">
                  {patient.timeline.map((event, index) => (
                    <li key={`${event.date}-${event.event}`} className="relative">
                      <span
                        className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white"
                        style={{
                          backgroundColor:
                            index === 0 ? "#0d9488" : "#94a3b8",
                          boxShadow: "0 0 0 1px #e2e8f0",
                        }}
                      />
                      <p className="text-xs font-semibold text-slate-800">
                        {event.event}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                        {event.note}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                        {formatDate(event.date)}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mx-6 mt-6 grid grid-cols-2 gap-2.5">
                <DetailItem label="Gender" value={patient.gender} />
                <DetailItem label="Diagnosed" value={formatDate(patient.diagnosisDate)} />
                <DetailItem label="Treatment" value={patient.treatment} />
                <DetailItem label="Last updated" value={formatDate(patient.updatedAt)} />
              </div>
            </div>

            <div className="mt-6 flex gap-2 border-t border-slate-200 bg-slate-50/60 px-6 py-4">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 border-rose-200 bg-white text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                onClick={() => onRemove(patient)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 bg-white"
                onClick={onClose}
              >
                Close
              </Button>
              <Button
                size="sm"
                className="flex-1 bg-teal-600 hover:bg-teal-700"
                onClick={() => {
                  downloadFile(
                    `cancercare-${patient.id.toLowerCase()}.json`,
                    JSON.stringify(patient, null, 2),
                    "application/json"
                  );
                  toast.success("Patient record exported as JSON");
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Export record
              </Button>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

export function PatientsView() {
  const patients = useAppStore((state) => state.patients);
  const filters = useAppStore((state) => state.filters);
  const setFilterRaw = useAppStore((state) => state.setFilter);
  const resetFilters = useAppStore((state) => state.resetFilters);
  const search = useAppStore((state) => state.search);
  const setSearch = useAppStore((state) => state.setSearch);
  const addPatient = useAppStore((state) => state.addPatient);
  const removePatient = useAppStore((state) => state.removePatient);

  const [statusFilter, setStatusFilter] = useState<"all" | PatientStatus>("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "updatedAt",
    dir: "desc",
  });
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null);
  const [tableLoading, setTableLoading] = useState(false);
  const loadingTimer = useRef<number | null>(null);

  const cohort = useMemo(
    () => filterPatients(patients, filters),
    [patients, filters]
  );

  const rows = useMemo(() => {
    let list = cohort;
    if (statusFilter !== "all") {
      list = list.filter((patient) => patient.status === statusFilter);
    }
    const query = search.trim().toLowerCase();
    if (query) {
      list = list.filter(
        (patient) =>
          patient.name.toLowerCase().includes(query) ||
          patient.id.toLowerCase().includes(query) ||
          patient.city.toLowerCase().includes(query) ||
          patient.treatment.toLowerCase().includes(query)
      );
    }
    return sortPatients(list, sort.key, sort.dir);
  }, [cohort, statusFilter, search, sort]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageRows = rows.slice(
    currentPage * PAGE_SIZE,
    currentPage * PAGE_SIZE + PAGE_SIZE
  );
  const selected = patients.find((patient) => patient.id === selectedId) ?? null;
  const kpis = computeKpis(rows);

  useEffect(() => {
    return () => {
      if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
    };
  }, []);

  const showTableLoading = () => {
    setTableLoading(true);
    if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
    loadingTimer.current = window.setTimeout(() => setTableLoading(false), 240);
  };

  const applyFilter = <K extends keyof typeof filters>(
    key: K,
    value: (typeof filters)[K]
  ) => {
    setPage(0);
    showTableLoading();
    setFilterRaw(key, value);
  };

  const applyStatus = (value: "all" | PatientStatus) => {
    setPage(0);
    showTableLoading();
    setStatusFilter(value);
  };

  const activeFilters =
    (filters.type !== "all" ? 1 : 0) +
    (filters.stage !== "all" ? 1 : 0) +
    (filters.gender !== "all" ? 1 : 0) +
    (filters.ageGroup !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const toggleSort = (key: SortKey) => {
    setSort((previous) =>
      previous.key === key
        ? { key, dir: previous.dir === "asc" ? "desc" : "asc" }
        : {
            key,
            dir: key === "name" || key === "id" || key === "cancerType" ? "asc" : "desc",
          }
    );
  };

  const clearAll = () => {
    setPage(0);
    resetFilters();
    setStatusFilter("all");
    setSearch("");
    setSort({ key: "updatedAt", dir: "desc" });
    showTableLoading();
  };

  const handleExport = () => {
    if (rows.length === 0) {
      toast.error("No records to export");
      return;
    }
    downloadFile("cancercare-patients.csv", toCsv(rows));
    toast.success(`Exported ${rows.length} record${rows.length === 1 ? "" : "s"} as CSV`);
  };

  const handleConfirmRemove = () => {
    if (!deleteTarget) return;
    const removed = removePatient(deleteTarget.id);
    setDeleteTarget(null);
    if (!removed) return;
    if (selectedId === removed.id) setSelectedId(null);
    toast("Patient record removed", {
      description: `${removed.name} (${removed.id}) was deleted from the live cohort`,
      action: {
        label: "Undo",
        onClick: () => {
          addPatient(removed);
          toast.success("Record restored", {
            description: `${removed.name} (${removed.id}) is back in the cohort`,
          });
        },
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, ID or city"
              className="h-9 border-slate-200 bg-white pl-9 pr-8 text-xs shadow-none placeholder:text-slate-400 focus-visible:ring-teal-500/30"
              aria-label="Search patient records"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <Select
            value={filters.type}
            onValueChange={(value) =>
              applyFilter("type", value as typeof filters.type)
            }
          >
            <SelectTrigger className="h-9 w-[136px] border-slate-200 bg-white text-xs">
              <SelectValue placeholder="Cancer type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                All cancer types
              </SelectItem>
              {CANCER_TYPES.map((type) => (
                <SelectItem key={type} value={type} className="text-xs">
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.stage}
            onValueChange={(value) =>
              applyFilter("stage", value as typeof filters.stage)
            }
          >
            <SelectTrigger className="h-9 w-[112px] border-slate-200 bg-white text-xs">
              <SelectValue placeholder="Stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                All stages
              </SelectItem>
              {STAGES.map((stage) => (
                <SelectItem key={stage} value={stage} className="text-xs">
                  Stage {stage}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.gender}
            onValueChange={(value) =>
              applyFilter("gender", value as typeof filters.gender)
            }
          >
            <SelectTrigger className="h-9 w-[112px] border-slate-200 bg-white text-xs">
              <SelectValue placeholder="Gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                All genders
              </SelectItem>
              <SelectItem value="Male" className="text-xs">
                Male
              </SelectItem>
              <SelectItem value="Female" className="text-xs">
                Female
              </SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.ageGroup}
            onValueChange={(value) =>
              applyFilter("ageGroup", value as typeof filters.ageGroup)
            }
          >
            <SelectTrigger className="h-9 w-[116px] border-slate-200 bg-white text-xs">
              <SelectValue placeholder="Age group" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                All ages
              </SelectItem>
              {AGE_BRACKETS.map((bracket) => (
                <SelectItem key={bracket} value={bracket} className="text-xs">
                  {bracket}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(value) =>
              applyStatus(value as "all" | PatientStatus)
            }
          >
            <SelectTrigger className="h-9 w-[132px] border-slate-200 bg-white text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                All statuses
              </SelectItem>
              {STATUSES.map((status) => (
                <SelectItem key={status} value={status} className="text-xs">
                  {status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {activeFilters > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAll}
              className="h-9 gap-1 text-xs text-slate-500 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
              Clear ({activeFilters})
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-slate-500">
            {rows.length} records in the current view
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAddOpen(true)}
              className="h-9 border-slate-200 bg-white text-xs"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Add patient
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              className="h-9 border-slate-200 bg-white text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Button
              size="sm"
              onClick={() => setUploadOpen(true)}
              className="h-9 bg-teal-600 text-xs hover:bg-teal-700"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload batch
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: "Records shown", value: String(rows.length), hint: "After all filters" },
          { label: "Cohort size", value: String(cohort.length), hint: "Type / stage scope" },
          { label: "Avg survival", value: `${kpis.avgSurvival.toFixed(1)}%`, hint: "Filtered cohort" },
          { label: "Active treatments", value: String(kpis.active), hint: `${kpis.activeShare}% of shown records` },
        ].map((stat) => (
          <Card
            key={stat.label}
            className="border-slate-200/80 bg-white py-3 shadow-card"
          >
            <CardContent className="px-4 py-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {stat.label}
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-slate-900">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400">{stat.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden border-slate-200/80 bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
            <p className="text-xs font-semibold text-slate-700">
              Patient records
            </p>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
              {rows.length}
            </span>
          </div>
          <p className="hidden text-[11px] text-slate-400 sm:block">
            Click a row for the clinical drawer
          </p>
        </div>

        {tableLoading ? (
          <div className="space-y-2.5 p-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-lg" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No patients match these filters"
              description="Try broadening the cancer type, stage or age group, or clear the search query."
              action={
                <Button variant="outline" size="sm" onClick={clearAll}>
                  Clear all filters
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <div className="scrollbar-thin overflow-x-auto">
              <Table className="min-w-[1000px]">
                <TableHeader className="bg-slate-50/80">
                  <TableRow className="hover:bg-transparent">
                    <SortableHead label="Patient" column="name" sort={sort} onSort={toggleSort} />
                    <SortableHead label="Type" column="cancerType" sort={sort} onSort={toggleSort} />
                    <SortableHead label="Stage" column="stage" sort={sort} onSort={toggleSort} />
                    <SortableHead label="Status" column="status" sort={sort} onSort={toggleSort} />
                    <TableHead className="h-11 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Treatment
                    </TableHead>
                    <SortableHead label="Survival" column="survival" sort={sort} onSort={toggleSort} />
                    <SortableHead label="Updated" column="updatedAt" sort={sort} onSort={toggleSort} />
                    <TableHead className="h-11 w-12 text-right">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageRows.map((patient) => (
                    <TableRow
                      key={patient.id}
                      onClick={() => setSelectedId(patient.id)}
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedId(patient.id);
                        }
                      }}
                      className="cursor-pointer border-slate-100 transition-colors hover:bg-teal-50/40"
                    >
                      <TableCell className="py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={patient.name} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-800">
                              {patient.name}
                            </p>
                            <p className="font-mono text-[10px] text-slate-400">
                              {patient.id}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-2.5">
                        <TypeBadge type={patient.cancerType} />
                      </TableCell>
                      <TableCell className="py-2.5">
                        <StageBadge stage={patient.stage} />
                      </TableCell>
                      <TableCell className="py-2.5">
                        <StatusBadge status={patient.status} />
                      </TableCell>
                      <TableCell className="max-w-[160px] truncate py-2.5 text-xs text-slate-600">
                        {patient.treatment}
                      </TableCell>
                      <TableCell className="py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.min(100, patient.survival)}%`,
                                backgroundColor: survivalColor(patient.survival),
                              }}
                            />
                          </div>
                          <span className="font-mono text-[11px] font-medium text-slate-700">
                            {patient.survival.toFixed(1)}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="py-2.5 font-mono text-[11px] text-slate-500">
                        {formatDate(patient.updatedAt)}
                      </TableCell>
                      <TableCell className="py-2.5 text-right">
                        <button
                          type="button"
                          aria-label={`Remove ${patient.name}`}
                          title="Remove patient"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          onClick={(event) => {
                            event.stopPropagation();
                            setDeleteTarget(patient);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 sm:flex-row">
              <p className="text-[11px] text-slate-500">
                Showing{" "}
                <span className="font-mono font-semibold text-slate-700">
                  {currentPage * PAGE_SIZE + 1}–
                  {Math.min(rows.length, (currentPage + 1) * PAGE_SIZE)}
                </span>{" "}
                of{" "}
                <span className="font-mono font-semibold text-slate-700">
                  {rows.length}
                </span>{" "}
                records
              </p>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 border-slate-200"
                  onClick={() => setPage(Math.max(0, currentPage - 1))}
                  disabled={currentPage === 0}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <span className="px-2 font-mono text-[11px] text-slate-600">
                  Page {currentPage + 1} / {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 border-slate-200"
                  onClick={() => setPage(Math.min(pageCount - 1, currentPage + 1))}
                  disabled={currentPage >= pageCount - 1}
                  aria-label="Next page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
      <AddPatientDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onAdded={(patient) => {
          setTableLoading(true);
          if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
          loadingTimer.current = window.setTimeout(() => setTableLoading(false), 240);
          setSelectedId(patient.id);
          setPage(0);
        }}
      />
      <PatientDrawer
        patient={selected}
        onClose={() => setSelectedId(null)}
        onRemove={(patient) => {
          setSelectedId(null);
          setDeleteTarget(patient);
        }}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove patient record?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `${deleteTarget.name} (${deleteTarget.id}) will be permanently removed from the live cohort. Every KPI and chart recalculates immediately — you can undo this right after.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 text-white hover:bg-rose-700"
              onClick={handleConfirmRemove}
            >
              Remove record
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
