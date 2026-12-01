"use client";

import {
  Activity,
  BarChart3,
  Gauge,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  Workflow,
  X,
} from "lucide-react";
import { useAppStore, type ViewId } from "@/store/use-app-store";
import { cn } from "@/lib/utils";
import { useShallow } from "zustand/react/shallow";

const NAV_ITEMS: {
  id: ViewId;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
  shortcut: string;
}[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    description: "Executive overview",
    icon: LayoutDashboard,
    shortcut: "1",
  },
  {
    id: "patients",
    label: "Patient Registry",
    description: "Records & CSV ingestion",
    icon: Users,
    shortcut: "2",
  },
  {
    id: "analysis",
    label: "Cancer Analysis",
    description: "Cohort & survival insights",
    icon: BarChart3,
    shortcut: "3",
  },
  {
    id: "pipeline",
    label: "Big Data Pipeline",
    description: "Sqoop & Hadoop flow",
    icon: Workflow,
    shortcut: "4",
  },
  {
    id: "toolkit",
    label: "Risk & Reports",
    description: "Estimator, export & docs",
    icon: Gauge,
    shortcut: "5",
  },
];

export function Sidebar() {
  const { view, setView, collapsed, toggleSidebar, mobileNavOpen, setMobileNavOpen } =
    useAppStore(
      useShallow((state) => ({
        view: state.view,
        setView: state.setView,
        collapsed: state.sidebarCollapsed,
        toggleSidebar: state.toggleSidebar,
        mobileNavOpen: state.mobileNavOpen,
        setMobileNavOpen: state.setMobileNavOpen,
      }))
    );

  return (
    <>
      {mobileNavOpen ? (
        <div
          className="fixed inset-0 z-40 bg-navy-950/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={cn(
          "gradient-navy fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col transition-transform duration-300 ease-out",
          mobileNavOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          collapsed
            ? "lg:w-[86px] lg:transition-[width] lg:duration-300"
            : "lg:w-[280px] lg:transition-[width] lg:duration-300"
        )}
        aria-label="Primary navigation"
      >
        <div
          className={cn(
            "flex items-center gap-3 border-b border-white/10 px-5 py-4",
            collapsed && "lg:justify-center lg:gap-2 lg:px-3"
          )}
        >
          <div className="gradient-teal flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-lg shadow-teal-950/40">
            <Activity className="h-6 w-6 text-white" strokeWidth={2.4} />
          </div>
          <div className={cn("min-w-0", collapsed && "lg:hidden")}>
            <p className="text-base font-bold leading-tight text-white">
              CancerCare
            </p>
            <p className="text-[11px] font-medium tracking-wide text-teal-300">
              Analytics Platform
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="ml-auto rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={toggleSidebar}
            className={cn(
              "hidden h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white lg:flex",
              collapsed ? "ml-0" : "ml-auto"
            )}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
            title={collapsed ? "Expand navigation" : "Collapse navigation"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="sidebar-scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <p
            className={cn(
              "px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500",
              collapsed && "lg:hidden"
            )}
          >
            Workspace
          </p>
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-all duration-200",
                    active
                      ? "bg-white/[0.09] text-white shadow-sm"
                      : "text-slate-400 hover:bg-white/[0.05] hover:text-white",
                    collapsed && "lg:justify-center lg:px-0"
                  )}
                >
                  {active ? (
                    <span className="gradient-teal absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full" />
                  ) : null}
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                      active
                        ? "gradient-teal text-white shadow-lg shadow-teal-950/40"
                        : "bg-white/[0.06] text-slate-400 group-hover:bg-white/10 group-hover:text-teal-300"
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                  </span>
                  <span className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
                    <span className="block text-sm font-semibold leading-tight">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                      {item.description}
                    </span>
                  </span>
                  {collapsed ? null : (
                    <kbd className="hidden rounded border border-white/10 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 lg:block">
                      {item.shortcut}
                    </kbd>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="space-y-2.5 border-t border-white/10 p-3 pb-14">
          <div
            className={cn(
              "rounded-xl border border-white/10 bg-white/[0.05] p-3",
              collapsed && "lg:hidden"
            )}
          >
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-teal-400" />
              </span>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-200">
                Academic Project
              </p>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
              Synthetic oncology dataset for academic demonstration. Not for medical
              diagnosis or clinical decision-making.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
