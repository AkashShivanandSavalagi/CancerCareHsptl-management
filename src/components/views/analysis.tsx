"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Filter,
  Info,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AgeGenderChart,
  StageProfileChart,
  SurvivalHeatmap,
} from "@/components/charts/cohort-charts";
import {
  AGE_BRACKETS,
  CANCER_TYPES,
  STAGES,
  STAGE_COLORS,
  TYPE_COLORS,
  ageGenderDistribution,
  computeKpis,
  filterPatients,
  generateInsights,
  stageBreakdown,
  survivalMatrix,
  type CohortFilters,
  type Insight,
} from "@/lib/analytics";
import { useAppStore } from "@/store/use-app-store";
import { cn } from "@/lib/utils";

function FilterChip({
  active,
  onClick,
  children,
  dot,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  dot?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold transition-all",
        active
          ? "border-teal-600 bg-teal-600 text-white shadow-sm"
          : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700"
      )}
      aria-pressed={active}
    >
      {dot ? (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: active ? "#ffffff" : dot }}
        />
      ) : null}
      {children}
    </button>
  );
}

const INSIGHT_TONES: Record<
  Insight["tone"],
  { wrapper: string; icon: typeof Info; iconClass: string; titleClass: string }
> = {
  positive: {
    wrapper: "border-emerald-200 bg-emerald-50/60",
    icon: TrendingUp,
    iconClass: "text-emerald-600",
    titleClass: "text-emerald-900",
  },
  warning: {
    wrapper: "border-amber-200 bg-amber-50/70",
    icon: AlertTriangle,
    iconClass: "text-amber-600",
    titleClass: "text-amber-900",
  },
  neutral: {
    wrapper: "border-slate-200 bg-slate-50",
    icon: Info,
    iconClass: "text-slate-500",
    titleClass: "text-slate-800",
  },
};

function ChartSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-3 p-2", className)}>
      <Skeleton className="h-[240px] w-full rounded-xl" />
      <div className="flex justify-center gap-4">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  );
}

export function AnalysisView() {
  const patients = useAppStore((state) => state.patients);
  const filters = useAppStore((state) => state.filters);
  const setFilterRaw = useAppStore((state) => state.setFilter);
  const resetFilters = useAppStore((state) => state.resetFilters);
  const [queryLoading, setQueryLoading] = useState(true);
  const loadingTimer = useRef<number | null>(null);

  const scoped = useMemo(
    () => filterPatients(patients, filters),
    [patients, filters]
  );
  const kpis = useMemo(() => computeKpis(scoped), [scoped]);
  const ageGender = useMemo(
    () => ageGenderDistribution(scoped),
    [scoped]
  );
  const stages = useMemo(() => stageBreakdown(scoped), [scoped]);
  const matrix = useMemo(() => survivalMatrix(scoped), [scoped]);
  const insights = useMemo(
    () => generateInsights(scoped, patients, filters),
    [scoped, patients, filters]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setQueryLoading(false), 320);
    return () => {
      window.clearTimeout(timer);
      if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
    };
  }, []);

  const applyFilter = <K extends keyof CohortFilters>(
    key: K,
    value: CohortFilters[K]
  ) => {
    setQueryLoading(true);
    setFilterRaw(key, value);
    if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
    loadingTimer.current = window.setTimeout(() => setQueryLoading(false), 320);
  };

  const handleReset = () => {
    setQueryLoading(true);
    resetFilters();
    if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
    loadingTimer.current = window.setTimeout(() => setQueryLoading(false), 320);
  };

  const activeFilters =
    (filters.type !== "all" ? 1 : 0) +
    (filters.stage !== "all" ? 1 : 0) +
    (filters.gender !== "all" ? 1 : 0) +
    (filters.ageGroup !== "all" ? 1 : 0);

  return (
    <div className="space-y-5">
      <Card className="border-slate-200/80 bg-white p-4 shadow-card">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex items-center gap-2 lg:w-36">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                <Filter className="h-3.5 w-3.5" />
              </span>
              <p className="text-xs font-semibold text-slate-800">
                Cohort filters
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <FilterChip
                active={filters.type === "all"}
                onClick={() => applyFilter("type", "all")}
              >
                All types
              </FilterChip>
              {CANCER_TYPES.map((type) => (
                <FilterChip
                  key={type}
                  active={filters.type === type}
                  onClick={() => applyFilter("type", type)}
                  dot={TYPE_COLORS[type]}
                >
                  {type}
                </FilterChip>
              ))}
            </div>
            <span className="flex items-center gap-1.5 text-[11px] text-slate-500 lg:ml-auto">
              <SlidersHorizontal className="h-3 w-3" />
              {scoped.length} records in scope
            </span>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 xl:flex-row xl:flex-wrap xl:items-center">
            <div className="flex flex-wrap gap-1.5">
              <FilterChip
                active={filters.stage === "all"}
                onClick={() => applyFilter("stage", "all")}
              >
                All stages
              </FilterChip>
              {STAGES.map((stage) => (
                <FilterChip
                  key={stage}
                  active={filters.stage === stage}
                  onClick={() => applyFilter("stage", stage)}
                  dot={STAGE_COLORS[stage]}
                >
                  Stage {stage}
                </FilterChip>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 xl:ml-4">
              <span className="text-[11px] font-medium text-slate-500">Gender</span>
              {(["all", "Male", "Female"] as const).map((gender) => (
                <FilterChip
                  key={gender}
                  active={filters.gender === gender}
                  onClick={() => applyFilter("gender", gender)}
                >
                  {gender === "all" ? "All" : gender}
                </FilterChip>
              ))}

              <span className="ml-1 text-[11px] font-medium text-slate-500">
                Age group
              </span>
              <Select
                value={filters.ageGroup}
                onValueChange={(value) =>
                  applyFilter("ageGroup", value as typeof filters.ageGroup)
                }
              >
                <SelectTrigger className="h-8 w-[116px] border-slate-200 bg-white text-[11px]">
                  <SelectValue placeholder="All ages" />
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

              {activeFilters > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                  className="h-8 gap-1 text-[11px] text-slate-500 hover:text-slate-900"
                >
                  <X className="h-3 w-3" />
                  Clear filters
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: "Records in scope", value: String(scoped.length), hint: "After cohort filters" },
          { label: "Mean age", value: `${kpis.avgAge.toFixed(1)} yrs`, hint: `${kpis.minAge}–${kpis.maxAge} yrs range` },
          { label: "Mean 5-yr survival", value: `${kpis.avgSurvival.toFixed(1)}%`, hint: "Weighted average" },
          { label: "Active treatments", value: String(kpis.active), hint: `${kpis.activeShare}% of scope` },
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

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="border-slate-200/80 shadow-card xl:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <BarChart3 className="h-4 w-4 text-indigo-600" />
              Age-wise &amp; gender distribution
            </CardTitle>
            <CardDescription className="text-xs">
              Patient counts by age bracket, split by sex
            </CardDescription>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            {queryLoading ? (
              <ChartSkeleton />
            ) : scoped.length === 0 ? (
              <div className="flex h-[280px] flex-col items-center justify-center text-center">
                <p className="text-sm font-semibold text-slate-700">
                  No records in this cohort
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Adjust the filters above to repopulate the chart.
                </p>
              </div>
            ) : (
              <AgeGenderChart data={ageGender} />
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-card xl:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Sparkles className="h-4 w-4 text-teal-600" />
              Stage survival profile
            </CardTitle>
            <CardDescription className="text-xs">
              Mean 5-year survival by stage at diagnosis
            </CardDescription>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            {queryLoading ? (
              <ChartSkeleton />
            ) : scoped.length === 0 ? (
              <div className="flex h-[280px] flex-col items-center justify-center text-center">
                <p className="text-sm font-semibold text-slate-700">
                  No records in this cohort
                </p>
              </div>
            ) : (
              <StageProfileChart data={stages} />
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-card xl:col-span-8">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Survival matrix — cancer type × stage
            </CardTitle>
            <CardDescription className="text-xs">
              Mean 5-year survival percentage and record count for each cell
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {queryLoading ? (
              <Skeleton className="h-[300px] w-full rounded-xl" />
            ) : (
              <SurvivalHeatmap cells={matrix} />
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-card xl:col-span-4">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Sparkles className="h-4 w-4 text-teal-600" />
              Automated clinical insights
            </CardTitle>
            <CardDescription className="text-xs">
              Key takeaways generated from the current cohort
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {queryLoading
              ? Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-[84px] rounded-xl" />
                ))
              : insights.map((insight) => {
                  const tone = INSIGHT_TONES[insight.tone];
                  const Icon = tone.icon;
                  return (
                    <div
                      key={insight.id}
                      className={cn(
                        "rounded-xl border p-3 transition-colors",
                        tone.wrapper
                      )}
                    >
                      <p
                        className={cn(
                          "flex items-center gap-1.5 text-xs font-semibold",
                          tone.titleClass
                        )}
                      >
                        <Icon className={cn("h-3.5 w-3.5", tone.iconClass)} />
                        {insight.title}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                        {insight.text}
                      </p>
                    </div>
                  );
                })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
