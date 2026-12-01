"use client";

import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkline } from "@/components/sparkline";
import { useCountUp } from "@/hooks/use-count-up";
import { cn } from "@/lib/utils";

export interface KpiCardProps {
  label: string;
  value: number;
  suffix?: string;
  format?: (value: number) => string;
  icon: LucideIcon;
  color: string;
  soft: string;
  trend?: {
    label: string;
    direction: "up" | "down" | "neutral";
    tone?: "positive" | "warning" | "neutral";
  };
  hint: string;
  spark: number[];
  progress?: number;
  progressLabel?: string;
  footer?: React.ReactNode;
}

function TrendBadge({
  trend,
}: {
  trend: NonNullable<KpiCardProps["trend"]>;
}) {
  const tone = trend.tone ?? "positive";
  const Icon =
    trend.direction === "up"
      ? TrendingUp
      : trend.direction === "down"
        ? TrendingDown
        : Minus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold",
        tone === "positive" &&
          "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
        tone === "warning" &&
          "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/15",
        tone === "neutral" &&
          "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15"
      )}
    >
      <Icon className="h-3 w-3" />
      {trend.label}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  suffix,
  format,
  icon: Icon,
  color,
  soft,
  trend,
  hint,
  spark,
  progress,
  progressLabel,
  footer,
}: KpiCardProps) {
  const animated = useCountUp(value);
  const display = format ? format(animated) : Math.round(animated).toString();

  return (
    <Card className="card-hover relative overflow-hidden border-slate-200/80 bg-white shadow-card">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-70"
        style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }}
      />
      <CardContent className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: soft, color }}
          >
            <Icon className="h-5 w-5" strokeWidth={2.2} />
          </div>
          {trend ? <TrendBadge trend={trend} /> : null}
        </div>

        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          {label}
        </p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <div className="flex items-baseline gap-1.5">
            <span
              className="font-mono text-[30px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {display}
            </span>
            {suffix ? (
              <span className="pb-0.5 text-xs font-medium text-slate-500">
                {suffix}
              </span>
            ) : null}
          </div>
          <Sparkline data={spark} color={color} className="w-20 shrink-0" />
        </div>

        <p className="mt-2 truncate text-[11px] text-slate-500" title={hint}>
          {hint}
        </p>

        {typeof progress === "number" ? (
          <div className="mt-2 flex items-center gap-2">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.min(100, progress)}%`, backgroundColor: color }}
              />
            </div>
            {progressLabel ? (
              <span className="font-mono text-[11px] font-semibold text-slate-600">
                {progressLabel}
              </span>
            ) : null}
          </div>
        ) : null}

        {footer ? <div className="mt-3 border-t border-slate-100 pt-3">{footer}</div> : null}
      </CardContent>
    </Card>
  );
}
