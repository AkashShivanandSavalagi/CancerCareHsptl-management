"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/store/use-app-store";
import {
  computeKpis,
  filterPatients,
  generateInsights,
  stageBreakdown,
  typeBreakdown,
} from "@/lib/analytics";

export function PrintReport() {
  const patients = useAppStore((state) => state.patients);
  const filters = useAppStore((state) => state.filters);
  const [generated, setGenerated] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setGenerated(
        new Date().toLocaleString("en-IN", {
          day: "2-digit",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const scoped = filterPatients(patients, filters);
  const kpis = computeKpis(scoped);
  const types = typeBreakdown(scoped);
  const stages = stageBreakdown(scoped);
  const insights = generateInsights(scoped, patients, filters);
  const isFiltered =
    filters.type !== "all" ||
    filters.stage !== "all" ||
    filters.gender !== "all" ||
    filters.ageGroup !== "all";

  return (
    <div className="print-report">
      <div className="mx-auto max-w-[180mm] bg-white p-2 text-slate-900">
        <div className="flex items-start justify-between border-b-2 border-teal-600 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-sm font-bold text-white">
              CC
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                CancerCare Analytics
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Cohort Summary Report · Apache Sqoop &amp; Hadoop academic project
              </p>
            </div>
          </div>
          <div className="text-right text-[11px] leading-relaxed text-slate-500">
            <p className="font-semibold text-slate-700">Generated {generated}</p>
            <p>{isFiltered ? "Filtered cohort view" : "Full cohort view"}</p>
            <p>Synthetic data — not for clinical use</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-3">
          {[
            { label: "Total records", value: `${kpis.total}` },
            { label: "Average age", value: `${kpis.avgAge} yrs` },
            { label: "Active treatments", value: `${kpis.active}` },
            { label: "Avg 5-yr survival", value: `${kpis.avgSurvival}%` },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-slate-200 px-3 py-2.5"
            >
              <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                {item.label}
              </p>
              <p className="mt-1 font-mono text-lg font-semibold text-slate-900">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6">
          <h2 className="text-sm font-bold text-slate-900">
            Cancer type breakdown
          </h2>
          <p className="mb-2 text-[11px] text-slate-500">
            Record volume, demographic profile and five-year survival by cancer
            type.
          </p>
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-teal-50 text-left text-slate-700">
                <th className="border-b-2 border-teal-600 px-2 py-2 font-semibold">
                  Cancer type
                </th>
                <th className="border-b-2 border-teal-600 px-2 py-2 text-right font-semibold">
                  Records
                </th>
                <th className="border-b-2 border-teal-600 px-2 py-2 text-right font-semibold">
                  Share
                </th>
                <th className="border-b-2 border-teal-600 px-2 py-2 text-right font-semibold">
                  Avg age
                </th>
                <th className="border-b-2 border-teal-600 px-2 py-2 text-right font-semibold">
                  Active
                </th>
                <th className="border-b-2 border-teal-600 px-2 py-2 text-right font-semibold">
                  5-yr survival
                </th>
              </tr>
            </thead>
            <tbody>
              {types.map((row) => (
                <tr key={row.type} className="break-inside-avoid">
                  <td className="border-b border-slate-200 px-2 py-1.5 font-medium">
                    {row.type}
                  </td>
                  <td className="border-b border-slate-200 px-2 py-1.5 text-right font-mono">
                    {row.count}
                  </td>
                  <td className="border-b border-slate-200 px-2 py-1.5 text-right font-mono">
                    {row.share.toFixed(1)}%
                  </td>
                  <td className="border-b border-slate-200 px-2 py-1.5 text-right font-mono">
                    {row.avgAge.toFixed(1)}
                  </td>
                  <td className="border-b border-slate-200 px-2 py-1.5 text-right font-mono">
                    {row.active}
                  </td>
                  <td className="border-b border-slate-200 px-2 py-1.5 text-right font-mono">
                    {row.avgSurvival.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-6">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Stage distribution
            </h2>
            <table className="mt-2 w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-teal-50 text-left text-slate-700">
                  <th className="border-b-2 border-teal-600 px-2 py-2 font-semibold">
                    Stage
                  </th>
                  <th className="border-b-2 border-teal-600 px-2 py-2 text-right font-semibold">
                    Records
                  </th>
                  <th className="border-b-2 border-teal-600 px-2 py-2 text-right font-semibold">
                    Avg survival
                  </th>
                </tr>
              </thead>
              <tbody>
                {stages.map((row) => (
                  <tr key={row.stage}>
                    <td className="border-b border-slate-200 px-2 py-1.5 font-medium">
                      Stage {row.stage}
                    </td>
                    <td className="border-b border-slate-200 px-2 py-1.5 text-right font-mono">
                      {row.count}
                    </td>
                    <td className="border-b border-slate-200 px-2 py-1.5 text-right font-mono">
                      {row.avgSurvival.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Clinical insights
            </h2>
            <ul className="mt-2 space-y-2">
              {insights.map((insight) => (
                <li key={insight.id} className="text-[11px] leading-relaxed text-slate-600">
                  <span className="font-semibold text-slate-800">
                    {insight.title}.
                  </span>{" "}
                  {insight.text}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200 pt-3 text-[10px] leading-relaxed text-slate-500">
          <p>
            This report was generated from a synthetic academic dataset
            (154 seed records plus any user-ingested rows). Survival figures are
            statistical estimates derived from cohort weights and must not be
            used for diagnosis, treatment planning or clinical decision-making.
          </p>
          <p className="mt-1 font-mono">
            CancerCare Analytics · Pipeline: MySQL → Sqoop → HDFS → Hive/Spark →
            Dashboard
          </p>
        </div>
      </div>
    </div>
  );
}
