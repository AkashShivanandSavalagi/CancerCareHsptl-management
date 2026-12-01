"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  CANCER_TYPES,
  STAGES,
  STAGE_COLORS,
  TYPE_COLORS,
  type AgeGenderStat,
  type StageStat,
  type SurvivalCell,
  type TypeStat,
} from "@/lib/analytics";
import { cn } from "@/lib/utils";

const axisTick = { fill: "#94a3b8", fontSize: 11 };

const typeChartConfig = {
  records: { label: "Records", color: "#0d9488" },
  survival: { label: "5-yr survival", color: "#4f46e5" },
} satisfies ChartConfig;

export function TypeSurvivalChart({ data }: { data: TypeStat[] }) {
  const chartData = data.map((row) => ({
    type: row.type,
    records: row.count,
    survival: row.avgSurvival,
  }));

  return (
    <ChartContainer
      config={typeChartConfig}
      className="h-[290px] w-full aspect-auto"
    >
      <ComposedChart data={chartData} margin={{ top: 10, right: 4, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="fillRecords" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d9488" stopOpacity={0.38} />
            <stop offset="100%" stopColor="#0d9488" stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#eef2f7" />
        <XAxis
          dataKey="type"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          tick={axisTick}
        />
        <YAxis
          yAxisId="left"
          tickLine={false}
          axisLine={false}
          tick={axisTick}
          width={34}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          domain={[0, 100]}
          tickFormatter={(value: number) => `${value}%`}
          tickLine={false}
          axisLine={false}
          tick={axisTick}
          width={42}
        />
        <ChartTooltip
          cursor={{ fill: "rgba(15, 23, 42, 0.03)" }}
          content={<ChartTooltipContent indicator="dot" className="glass-tooltip min-w-[11rem] rounded-xl p-2.5" />}
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar
          yAxisId="left"
          dataKey="records"
          fill="url(#fillRecords)"
          stroke="#0d9488"
          strokeWidth={1.4}
          radius={[6, 6, 0, 0]}
          maxBarSize={42}
        />
        <Line
          yAxisId="right"
          dataKey="survival"
          type="monotone"
          stroke="#4f46e5"
          strokeWidth={2.4}
          dot={{ r: 3.5, fill: "#4f46e5", stroke: "#fff", strokeWidth: 2 }}
          activeDot={{ r: 5.5, stroke: "#fff", strokeWidth: 2 }}
        />
      </ComposedChart>
    </ChartContainer>
  );
}

const stageConfig = {
  count: { label: "Patients", color: "#0d9488" },
} satisfies ChartConfig;

export function StageDonut({ data }: { data: StageStat[] }) {
  const total = data.reduce((sum, row) => sum + row.count, 0);
  return (
    <div className="relative h-[290px] w-full">
      <ChartContainer config={stageConfig} className="h-full w-full aspect-auto">
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent nameKey="stage" className="glass-tooltip min-w-[9rem] rounded-xl p-2.5" />} />
          <Pie
            data={data}
            dataKey="count"
            nameKey="stage"
            innerRadius="64%"
            outerRadius="92%"
            paddingAngle={4}
            cornerRadius={7}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell key={entry.stage} fill={STAGE_COLORS[entry.stage]} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
          {total}
        </span>
        <span className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
          patients
        </span>
      </div>
    </div>
  );
}

const genderConfig = {
  male: { label: "Male", color: "#4f46e5" },
  female: { label: "Female", color: "#e11d48" },
} satisfies ChartConfig;

export function AgeGenderChart({ data }: { data: AgeGenderStat[] }) {
  return (
    <ChartContainer config={genderConfig} className="h-[300px] w-full aspect-auto">
      <BarChart data={data} margin={{ top: 10, right: 4, bottom: 0, left: -12 }}>
        <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#eef2f7" />
        <XAxis
          dataKey="bracket"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          tick={axisTick}
        />
        <YAxis tickLine={false} axisLine={false} tick={axisTick} width={34} />
        <ChartTooltip
          cursor={{ fill: "rgba(15, 23, 42, 0.03)" }}
          content={<ChartTooltipContent indicator="dot" className="glass-tooltip min-w-[11rem] rounded-xl p-2.5" />}
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar
          dataKey="male"
          stackId="gender"
          fill="#4f46e5"
          radius={[0, 0, 0, 0]}
          maxBarSize={34}
        />
        <Bar
          dataKey="female"
          stackId="gender"
          fill="#e11d48"
          radius={[6, 6, 0, 0]}
          maxBarSize={34}
        />
      </BarChart>
    </ChartContainer>
  );
}

const profileConfig = {
  avgSurvival: { label: "Avg 5-yr survival", color: "#0d9488" },
} satisfies ChartConfig;

export function StageProfileChart({ data }: { data: StageStat[] }) {
  return (
    <ChartContainer config={profileConfig} className="h-[300px] w-full aspect-auto">
      <BarChart data={data} margin={{ top: 10, right: 4, bottom: 0, left: -12 }}>
        <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#eef2f7" />
        <XAxis
          dataKey="stage"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          tick={axisTick}
        />
        <YAxis
          domain={[0, 100]}
          tickFormatter={(value: number) => `${value}%`}
          tickLine={false}
          axisLine={false}
          tick={axisTick}
          width={44}
        />
        <ChartTooltip
          cursor={{ fill: "rgba(15, 23, 42, 0.03)" }}
          content={
            <ChartTooltipContent
              indicator="dot"
              formatter={(value, name, item) => (
                <div className="flex w-full items-center justify-between gap-4">
                  <span className="text-muted-foreground">
                    {name === "avgSurvival" ? "5-yr survival" : name}
                  </span>
                  <span className="font-mono font-medium tabular-nums text-slate-900">
                    {Number(value).toFixed(1)}% · n={(item?.payload as StageStat)?.count ?? 0}
                  </span>
                </div>
              )}
            />
          }
        />
        <Bar dataKey="avgSurvival" radius={[8, 8, 0, 0]} maxBarSize={48}>
          {data.map((entry) => (
            <Cell key={entry.stage} fill={STAGE_COLORS[entry.stage]} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

export function heatColor(value: number) {
  const t = Math.max(0, Math.min(1, value / 100));
  const hue = 350 - t * 185;
  const lightness = 93 - t * 10;
  return `hsl(${hue} 66% ${lightness}%)`;
}

export function SurvivalHeatmap({
  cells,
  className,
}: {
  cells: SurvivalCell[];
  className?: string;
}) {
  const lookup = new Map(cells.map((cell) => [`${cell.type}-${cell.stage}`, cell]));

  return (
    <div className={cn("w-full", className)}>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[560px] border-separate border-spacing-1.5">
          <thead>
            <tr>
              <th className="w-24" />
              {STAGES.map((stage) => (
                <th
                  key={stage}
                  className="pb-1 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                >
                  Stage {stage}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CANCER_TYPES.map((type) => (
              <tr key={type}>
                <th className="pr-2 text-left text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: TYPE_COLORS[type] }}
                    />
                    {type}
                  </span>
                </th>
                {STAGES.map((stage) => {
                  const cell = lookup.get(`${type}-${stage}`);
                  const empty = !cell || cell.count === 0;
                  return (
                    <td
                      key={stage}
                      className="h-[58px] rounded-xl border border-white/60 text-center transition-transform duration-150 hover:scale-[1.03]"
                      style={{
                        backgroundColor: empty ? "#f8fafc" : heatColor(cell.value),
                        boxShadow: empty ? "inset 0 0 0 1px #eef2f7" : undefined,
                      }}
                      title={
                        empty
                          ? `${type} · Stage ${stage}: no records`
                          : `${type} · Stage ${stage}: ${cell.value.toFixed(1)}% avg survival (n=${cell.count})`
                      }
                    >
                      {empty ? (
                        <span className="text-xs text-slate-300">—</span>
                      ) : (
                        <>
                          <div className="font-mono text-sm font-semibold text-slate-800 tabular-nums">
                            {cell.value.toFixed(1)}%
                          </div>
                          <div className="text-[10px] font-medium text-slate-500/80">
                            n={cell.count}
                          </div>
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <span className="text-[10px] font-medium text-slate-500">Lower survival</span>
        <div className="h-1.5 flex-1 rounded-full" style={{ background: "linear-gradient(90deg, hsl(350 66% 92%), hsl(45 66% 90%), hsl(165 66% 84%))" }} />
        <span className="text-[10px] font-medium text-slate-500">Higher survival</span>
      </div>
    </div>
  );
}
