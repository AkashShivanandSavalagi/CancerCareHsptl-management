"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { PrintReport } from "@/components/print-report";
import { DashboardView } from "@/components/views/dashboard";
import { PatientsView } from "@/components/views/patients";
import { AnalysisView } from "@/components/views/analysis";
import { PipelineView } from "@/components/views/pipeline";
import { ToolkitView } from "@/components/views/toolkit";
import { useAppStore, type ViewId } from "@/store/use-app-store";
import { cn } from "@/lib/utils";

const VIEW_MAP: Record<string, ViewId> = {
  "1": "dashboard",
  "2": "patients",
  "3": "analysis",
  "4": "pipeline",
  "5": "toolkit",
};

export function CancerCareApp() {
  const view = useAppStore((state) => state.view);
  const collapsed = useAppStore((state) => state.sidebarCollapsed);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
      const next = VIEW_MAP[event.key];
      if (next) {
        event.preventDefault();
        useAppStore.getState().setView(next);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <div className="print:hidden min-h-screen bg-surface">
        <Sidebar />
        <div
          className={cn(
            "flex min-h-screen flex-col transition-[padding] duration-300",
            collapsed ? "lg:pl-[86px]" : "lg:pl-[280px]"
          )}
        >
          <TopBar />
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto w-full max-w-[1440px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={view}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                >
                  {view === "dashboard" ? <DashboardView /> : null}
                  {view === "patients" ? <PatientsView /> : null}
                  {view === "analysis" ? <AnalysisView /> : null}
                  {view === "pipeline" ? <PipelineView /> : null}
                  {view === "toolkit" ? <ToolkitView /> : null}
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
          <footer className="mt-auto border-t border-slate-200/70 bg-white/60">
            <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-1 px-4 py-4 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
              <p>
                CancerCare Analytics · Apache Sqoop &amp; Hadoop academic project
              </p>
              <p>Synthetic dataset · Not for medical diagnosis</p>
            </div>
          </footer>
        </div>
      </div>
      <PrintReport />
    </>
  );
}
