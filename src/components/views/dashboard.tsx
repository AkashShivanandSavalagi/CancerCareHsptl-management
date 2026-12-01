"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Download,
  Gauge,
  Stethoscope,
  Users,
  Workflow,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { KpiCard } from "@/components/kpi-card";
import { StageDonut, TypeSurvivalChart } from "@/components/charts/cohort-charts";
import { Avatar, TypeBadge } from "@/components/shared";
import {
  STAGE_COLORS,
  computeKpis,
  formatDate,
  stageBreakdown,
  typeBreakdown,
} from "@/lib/analytics";
import { useAppStore } from "@/store/use-app-store";
import { downloadFile } from "@/lib/csv";
import { toast } from "sonner";

const MODULES = [
  {
    id: "analysis" as const,
    title: "Deep Cancer Cohort Analysis",
    description:
      "Age, gender, stage and survival breakdowns across five cancer types.",
    icon: BarChart3,
    accent: "#4f46e5",
    soft: "#eef2ff",
    meta: "5 cancer types · 4 stages",
  },
  {
    id: "patients" as const,
    title: "Patient Registry & CSV Ingestion",
    description:
      "Search, filter and append records through the simulated HDFS batch loader.",
    icon: Users,
    accent: "#0d9488",
    soft: "#ecfdf5",
    meta: "Drag-and-drop · schema validated",
  },
  {
    id: "pipeline" as const,
    title: "Big Data Pipeline Monitor",
    description:
      "Sqoop, HDFS and Hive flow with a live MapReduce execution simulator.",
    icon: Workflow,
    accent: "#d97706",
    soft: "#fffbeb",
    meta: "Sqoop · Hadoop · Hive",
  },
  {
    id: "toolkit" as const,
    title: "Predictive Risk & Survival Simulator",
    description:
      "Estimate five-year survival curves from cohort-weighted clinical inputs.",
    icon: Gauge,
    accent: "#e11d48",
    soft: "#fff1f2",
    meta: "Cohort-weighted model",
  },
];

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[152px] rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[168px] rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-[380px] rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function DashboardView() {
  const patients = useAppStore((state) => state.patients);
  const setView = useAppStore((state) => state.setView);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 650);
    return () => clearTimeout(timer);
  }, []);

  const kpis = useMemo(() => computeKpis(patients), [patients]);
  const types = useMemo(() => typeBreakdown(patients), [patients]);
  const stages = useMemo(() => stageBreakdown(patients), [patients]);
  const recent = useMemo(
    () =>
      [...patients]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 5),
    [patients]
  );

  if (loading) return <DashboardSkeleton />;

  const handleChartExport = () => {
    const header = "cancer_type,records,share_pct,avg_5yr_survival_pct";
    const rows = types.map(
      (row) =>
        `${row.type},${row.count},${row.share.toFixed(1)},${row.avgSurvival.toFixed(2)}`
    );
    downloadFile(
      "cancercare-cancer-type-distribution.csv",
      [header, ...rows].join("\n")
    );
    toast.success("Chart data exported as CSV");
  };

  return (
    <div className="space-y-7">
      <section aria-labelledby="kpi-heading">
        <div className="mb-3 flex items-end justify-between gap-4">
          <div>
            <h3
              id="kpi-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Cohort pulse
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Aggregated from the synthetic oncology registry
            </p>
          </div>
          <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
            {patients.length} records in live cohort
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Total patient records"
            value={kpis.total}
            icon={Users}
            color="#0d9488"
            soft="#ecfdf5"
            trend={{ label: "Batch sync +12%", direction: "up" }}
            hint={`${types.length} cancer types · ${stages.length} stages`}
            spark={[118, 124, 131, 136, 142, 148, 151, kpis.total]}
          />
          <KpiCard
            label="Average patient age"
            value={kpis.avgAge}
            format={(value) => value.toFixed(0)}
            suffix="yrs"
            icon={CalendarDays}
            color="#4f46e5"
            soft="#eef2ff"
            trend={{
              label: `${kpis.minAge}–${kpis.maxAge} yrs`,
              direction: "neutral",
              tone: "neutral",
            }}
            hint="Demographic range across the cohort"
            spark={[57.8, 58.6, 59.1, 58.9, 59.6, 60.2, 59.7, kpis.avgAge]}
          />
          <KpiCard
            label="Active treatments"
            value={kpis.active}
            icon={Stethoscope}
            color="#0891b2"
            soft="#ecfeff"
            trend={{
              label: `${kpis.activeShare}% of cohort`,
              direction: "up",
            }}
            hint="Currently receiving therapy"
            progress={kpis.activeShare}
            progressLabel={`${kpis.activeShare}%`}
            spark={[64, 70, 74, 79, 83, 86, 88, kpis.active]}
          />
          <KpiCard
            label="5-year avg. survival"
            value={kpis.avgSurvival}
            format={(value) => value.toFixed(1)}
            suffix="%"
            icon={BarChart3}
            color="#059669"
            soft="#ecfdf5"
            trend={{
              label: "+1.2 pts vs benchmark",
              direction: "up",
            }}
            hint="Against 62.7% internal benchmark"
            spark={[61.4, 62.1, 62.8, 62.5, 63.1, 63.5, 63.7, kpis.avgSurvival]}
          />
        </div>
      </section>

      <section aria-labelledby="modules-heading">
        <div className="mb-3 flex items-end justify-between gap-4">
          <div>
            <h3
              id="modules-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Platform modules
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Drill into the analytics, ingestion and pipeline workspaces
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {MODULES.map((module) => {
            const Icon = module.icon;
            return (
              <button
                key={module.id}
                type="button"
                onClick={() => setView(module.id)}
                className="group card-hover relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-card"
              >
                <div
                  className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-40 blur-2xl transition-opacity group-hover:opacity-70"
                  style={{ backgroundColor: module.soft }}
                />
                <div className="relative flex items-start justify-between">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{ backgroundColor: module.soft, color: module.accent }}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2.2} />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-slate-300 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-600" />
                </div>
                <h4 className="relative mt-4 text-sm font-semibold leading-snug text-slate-900">
                  {module.title}
                </h4>
                <p className="relative mt-1.5 text-xs leading-relaxed text-slate-500">
                  {module.description}
                </p>
                <p
                  className="relative mt-3 text-[11px] font-semibold"
                  style={{ color: module.accent }}
                >
                  {module.meta}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="summary-heading" className="space-y-3">
        <div>
          <h3
            id="summary-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Summary visuals
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Distribution and survival shape of the current cohort
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="border-slate-200/80 shadow-card">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <div>
                <CardTitle className="text-sm">Type distribution &amp; survival</CardTitle>
                <CardDescription className="mt-1 text-xs">
                  Records per cancer type against mean 5-year survival
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleChartExport}
                className="h-8 gap-1.5 text-xs text-slate-500 hover:text-slate-900"
              >
                <Download className="h-3.5 w-3.5" />
                Export
              </Button>
            </CardHeader>
            <CardContent className="px-2 pb-4 pt-2">
              <TypeSurvivalChart data={types} />
            </CardContent>
          </Card>

          <Card className="border-slate-200/80 shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Stage breakdown</CardTitle>
              <CardDescription className="mt-1 text-xs">
                Cohort distribution across stages I–IV
              </CardDescription>
            </CardHeader>
            <CardContent className="px-2 pb-4">
              <StageDonut data={stages} />
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 px-2">
                {stages.map((stage) => (
                  <div key={stage.stage} className="flex items-center gap-2 text-xs">
                    <span
                      className="h-2 w-2 rounded-sm"
                      style={{ backgroundColor: STAGE_COLORS[stage.stage] }}
                    />
                    <span className="text-slate-500">Stage {stage.stage}</span>
                    <span className="ml-auto font-mono font-semibold text-slate-700">
                      {stage.count}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200/80 shadow-card">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
              <div>
                <CardTitle className="text-sm">Recent activity</CardTitle>
                <CardDescription className="mt-1 text-xs">
                  Latest updated patient records
                </CardDescription>
              </div>
              <span className="rounded-full bg-teal-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-teal-700">
                {patients.length} total
              </span>
            </CardHeader>
            <CardContent className="px-2 pb-3">
              <ul className="space-y-1">
                {recent.map((patient) => (
                  <li key={patient.id}>
                    <button
                      type="button"
                      onClick={() => setView("patients")}
                      className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-slate-50"
                    >
                      <Avatar name={patient.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800">
                          {patient.name}
                        </p>
                        <p className="truncate font-mono text-[10px] text-slate-400">
                          {patient.id} · {formatDate(patient.updatedAt)}
                        </p>
                      </div>
                      <TypeBadge type={patient.cancerType} className="hidden sm:inline-flex" />
                    </button>
                  </li>
                ))}
              </ul>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 w-full justify-between text-xs text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                onClick={() => setView("patients")}
              >
                View full patient registry
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
