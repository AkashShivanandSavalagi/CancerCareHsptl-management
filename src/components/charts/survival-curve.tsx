"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface CurvePoint {
  year: number;
  estimate: number;
  lower: number;
  upper: number;
}

const config = {
  estimate: { label: "Estimated survival", color: "#0d9488" },
  lower: { label: "Lower bound", color: "#0d9488" },
  upper: { label: "Upper bound", color: "#0d9488" },
} satisfies ChartConfig;

export function SurvivalCurveChart({ data }: { data: CurvePoint[] }) {
  return (
    <ChartContainer config={config} className="h-[250px] w-full aspect-auto">
      <ComposedChart data={data} margin={{ top: 10, right: 8, bottom: 0, left: -8 }}>
        <defs>
          <linearGradient id="curveFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d9488" stopOpacity={0.26} />
            <stop offset="100%" stopColor="#0d9488" stopOpacity={0.01} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#eef2f7" />
        <XAxis
          dataKey="year"
          tickFormatter={(value: number) => `Year ${value}`}
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          tick={{ fill: "#94a3b8", fontSize: 11 }}
        />
        <YAxis
          domain={[0, 100]}
          tickFormatter={(value: number) => `${value}%`}
          tickLine={false}
          axisLine={false}
          tick={{ fill: "#94a3b8", fontSize: 11 }}
          width={42}
        />
        <ChartTooltip
          cursor={{ stroke: "#cbd5e1", strokeDasharray: "4 4" }}
          content={
            <ChartTooltipContent
              indicator="line"
              className="glass-tooltip min-w-[12rem] rounded-xl p-2.5"
              formatter={(value, name) => {
                const point = data.find((row) => row.year === Number(name));
                if (name === "estimate" && point) {
                  return (
                    <div className="flex w-full items-center justify-between gap-6">
                      <span className="text-muted-foreground">5-yr survival</span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {Number(value).toFixed(1)}%
                      </span>
                    </div>
                  );
                }
                return null;
              }}
              labelFormatter={(_, payload) => {
                const point = payload?.[0]?.payload as CurvePoint | undefined;
                return point ? (
                  <div className="mb-1 flex w-full items-center justify-between gap-6">
                    <span className="font-medium text-slate-900">
                      Year {point.year}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {point.lower.toFixed(1)}–{point.upper.toFixed(1)}%
                    </span>
                  </div>
                ) : null;
              }}
            />
          }
        />
        <Area
          type="monotone"
          dataKey="estimate"
          stroke="#0d9488"
          strokeWidth={2.6}
          fill="url(#curveFill)"
          dot={{ r: 3, fill: "#0d9488", stroke: "#fff", strokeWidth: 2 }}
          activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }}
        />
        <Line
          type="monotone"
          dataKey="upper"
          stroke="#0d9488"
          strokeDasharray="4 4"
          strokeOpacity={0.3}
          dot={false}
          activeDot={false}
        />
        <Line
          type="monotone"
          dataKey="lower"
          stroke="#0d9488"
          strokeDasharray="4 4"
          strokeOpacity={0.3}
          dot={false}
          activeDot={false}
        />
      </ComposedChart>
    </ChartContainer>
  );
}
