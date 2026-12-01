"use client";

import { cn } from "@/lib/utils";
import {
  STAGE_COLORS,
  TYPE_COLORS,
  TYPE_SOFT_COLORS,
} from "@/lib/analytics";
import type { CancerType, PatientStatus, Stage } from "@/lib/types";

export function TypeBadge({
  type,
  className,
}: {
  type: CancerType;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        className
      )}
      style={{
        color: TYPE_COLORS[type],
        backgroundColor: TYPE_SOFT_COLORS[type],
        borderColor: `${TYPE_COLORS[type]}22`,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: TYPE_COLORS[type] }}
      />
      {type}
    </span>
  );
}

export function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span
      className="inline-flex min-w-9 items-center justify-center rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold"
      style={{
        color: STAGE_COLORS[stage],
        backgroundColor: `${STAGE_COLORS[stage]}0f`,
        borderColor: `${STAGE_COLORS[stage]}33`,
      }}
    >
      {stage}
    </span>
  );
}

const STATUS_STYLES: Record<
  PatientStatus,
  { color: string; bg: string; label: string }
> = {
  "Active Treatment": { color: "#0d9488", bg: "#ecfdf5", label: "Active" },
  Remission: { color: "#059669", bg: "#ecfdf5", label: "Remission" },
  "Under Observation": { color: "#d97706", bg: "#fffbeb", label: "Observation" },
};

export function StatusBadge({ status }: { status: PatientStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
      style={{ color: style.color, backgroundColor: style.bg }}
    >
      <span
        className="h-1.5 w-1.5 animate-pulse rounded-full"
        style={{ backgroundColor: style.color }}
      />
      {style.label}
    </span>
  );
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const AVATAR_GRADIENTS = [
  "from-teal-500 to-emerald-600",
  "from-indigo-500 to-violet-600",
  "from-rose-500 to-pink-600",
  "from-amber-500 to-orange-600",
  "from-cyan-500 to-sky-600",
];

export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const index = name.charCodeAt(0) % AVATAR_GRADIENTS.length;
  const sizes = {
    sm: "h-7 w-7 text-[10px]",
    md: "h-9 w-9 text-xs",
    lg: "h-12 w-12 text-sm",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white shadow-sm",
        AVATAR_GRADIENTS[index],
        sizes[size],
        className
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white/70 px-6 py-14 text-center",
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
        <svg
          className="h-6 w-6 text-slate-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.75 3.75h4.5m-6.75 0a2.25 2.25 0 0 0-2.25 2.25v13.5a2.25 2.25 0 0 0 2.25 2.25h7.5a2.25 2.25 0 0 0 2.25-2.25V6a2.25 2.25 0 0 0-2.25-2.25H7.5Z"
          />
        </svg>
      </div>
      <p className="mt-4 text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
