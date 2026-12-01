"use client";

import { useEffect, useRef } from "react";
import { AlertCircle, Menu, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useAppStore, type ViewId } from "@/store/use-app-store";
import { useShallow } from "zustand/react/shallow";
import { cn } from "@/lib/utils";

const PAGE_META: Record<ViewId, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Executive Overview",
    subtitle: "CancerCare analytics at a glance",
  },
  patients: {
    title: "Patient Registry",
    subtitle: "Search, filter and ingest cohort records",
  },
  analysis: {
    title: "Cancer Analysis",
    subtitle: "Cohort, demographic and survival analytics",
  },
  pipeline: {
    title: "Big Data Pipeline",
    subtitle: "Sqoop, HDFS and Hive execution monitor",
  },
  toolkit: {
    title: "Risk & Reports",
    subtitle: "Survival estimator, exports and documentation",
  },
};

export function TopBar() {
  const { view, setView, search, setSearch, setMobileNavOpen } = useAppStore(
    useShallow((state) => ({
      view: state.view,
      setView: state.setView,
      search: state.search,
      setSearch: state.setSearch,
      setMobileNavOpen: state.setMobileNavOpen,
    }))
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const meta = PAGE_META[view];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "/") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="glass-panel sticky top-0 z-30 border-b border-slate-200/80">
      <div className="flex items-center gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold leading-tight text-slate-900 sm:text-xl">
            {meta.title}
          </h2>
          <p className="mt-0.5 truncate text-xs text-slate-500">{meta.subtitle}</p>
        </div>

        <div className="relative hidden w-56 md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            ref={inputRef}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              if (event.target.value && view !== "patients") {
                setView("patients");
              }
            }}
            placeholder="Search patients…"
            className="h-9 border-slate-200 bg-white/80 pl-9 pr-9 text-sm shadow-none placeholder:text-slate-400 focus-visible:ring-teal-500/30"
            aria-label="Search patients"
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
            /
          </kbd>
        </div>

        <div className="hidden items-center gap-2 rounded-full border border-emerald-200/70 bg-emerald-50/70 px-3 py-1.5 2xl:flex">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span className="text-[11px] font-medium text-emerald-800">
            Simulated cluster · 4 DataNodes
          </span>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold",
            "border-amber-200 bg-amber-50 text-amber-800"
          )}
        >
          <AlertCircle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Academic Demo — Synthetic Data</span>
          <span className="sr-only sm:hidden">Synthetic data</span>
        </span>
      </div>
    </header>
  );
}
