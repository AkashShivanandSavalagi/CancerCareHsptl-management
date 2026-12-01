"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  ClipboardCopy,
  Cpu,
  Database,
  HardDrive,
  Loader2,
  MonitorSmartphone,
  Play,
  RotateCcw,
  Server,
  Workflow,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useCountUp } from "@/hooks/use-count-up";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type NodeStatus = "pending" | "running" | "completed";
type NodeId = "mysql" | "sqoop" | "hdfs" | "hive" | "ui";

interface PipelineNode {
  id: NodeId;
  step: string;
  label: string;
  subtitle: string;
  icon: LucideIcon;
  accent: string;
  soft: string;
  description: string;
  specs: { label: string; value: string }[];
  command: { label: string; code: string };
}

const NODES: PipelineNode[] = [
  {
    id: "mysql",
    step: "01",
    label: "MySQL",
    subtitle: "Operational source",
    icon: Database,
    accent: "#0891b2",
    soft: "#ecfeff",
    description:
      "The oncology registry lives in a normalized MySQL schema. Sqoop reads a single denormalised view so that each mapper pulls a contiguous slice of patient records.",
    specs: [
      { label: "Engine", value: "MySQL 8.0.36" },
      { label: "Host", value: "10.0.0.12:3306" },
      { label: "Database", value: "oncology" },
      { label: "Table", value: "patient_records" },
      { label: "Seed rows", value: "154" },
      { label: "Connector", value: "JDBC (mysql-connector-j 8.0)" },
    ],
    command: {
      label: "Source query",
      code:
        "SELECT patient_id, name, age, gender, cancer_type,\n       stage, status, survival_rate, diagnosis_date\nFROM patient_records\nWHERE updated_at >= DATE_SUB(CURDATE(), INTERVAL 7 YEAR);",
    },
  },
  {
    id: "sqoop",
    step: "02",
    label: "Apache Sqoop",
    subtitle: "Batch ingestion",
    icon: Workflow,
    accent: "#0d9488",
    soft: "#ecfdf5",
    description:
      "Sqoop parallelises the import across four mappers using patient_id as the split key. Each mapper writes a Parquet part-file, keeping the relational and Hadoop layers loosely coupled.",
    specs: [
      { label: "Version", value: "Sqoop 1.4.7" },
      { label: "Mappers", value: "4 (--m 4)" },
      { label: "Split key", value: "patient_id" },
      { label: "Fetch size", value: "1,000 rows" },
      { label: "Null string", value: "\\\\N" },
      { label: "Mode", value: "Parallel import (non-staging)" },
    ],
    command: {
      label: "Sqoop import command",
      code:
        "sqoop import \\\n  --connect jdbc:mysql://10.0.0.12:3306/oncology \\\n  --username sqoop_etl --password-file /user/sqoop/.mysql_pwd \\\n  --table patient_records \\\n  --m 4 --split-by patient_id \\\n  --target-dir /user/hive/warehouse/oncology/patient_records \\\n  --as-parquetfile --compression-codec snappy",
    },
  },
  {
    id: "hdfs",
    step: "03",
    label: "Hadoop HDFS",
    subtitle: "Distributed storage",
    icon: HardDrive,
    accent: "#d97706",
    soft: "#fffbeb",
    description:
      "Part-files land in the Hive warehouse directory. HDFS splits them into 128 MB blocks and replicates each block to three DataNodes, providing fault tolerance for the analytics layer.",
    specs: [
      { label: "NameNode", value: "nn1.cancercare.local" },
      { label: "Block size", value: "128 MB" },
      { label: "Replication", value: "3 (default)" },
      { label: "DataNodes", value: "4" },
      { label: "Format", value: "Parquet + Snappy" },
      { label: "Path", value: "/user/hive/warehouse/oncology/patient_records" },
    ],
    command: {
      label: "HDFS inspection",
      code:
        "hdfs dfs -du -h /user/hive/warehouse/oncology/patient_records\n# 4 part-files · 3 HDFS blocks · 128 MB block size\nhdfs dfs -ls /user/hive/warehouse/oncology/patient_records",
    },
  },
  {
    id: "hive",
    step: "04",
    label: "Hive / Spark",
    subtitle: "Analytics engine",
    icon: Cpu,
    accent: "#4f46e5",
    soft: "#eef2ff",
    description:
      "Hive exposes the Parquet files as a partitioned ORC-backed table. Spark executes the aggregation queries that feed the dashboard KPIs and survival matrices.",
    specs: [
      { label: "Hive", value: "3.1.3" },
      { label: "Execution", value: "MapReduce → Spark 3.5.0" },
      { label: "Storage", value: "ORC" },
      { label: "Partitions", value: "cancer_type, stage" },
      { label: "Compression", value: "Zlib" },
      { label: "Table", value: "oncology.patient_records" },
    ],
    command: {
      label: "Aggregation query",
      code:
        "SELECT cancer_type,\n       COUNT(*) AS records,\n       ROUND(AVG(survival_rate), 2) AS avg_survival\nFROM oncology.patient_records\nGROUP BY cancer_type\nORDER BY records DESC;",
    },
  },
  {
    id: "ui",
    step: "05",
    label: "CancerCare UI",
    subtitle: "Next.js dashboard",
    icon: MonitorSmartphone,
    accent: "#e11d48",
    soft: "#fff1f2",
    description:
      "The React dashboard consumes the aggregated results, recomputes every KPI on the client when new batches are ingested, and renders the analytics, registry and pipeline views.",
    specs: [
      { label: "Framework", value: "Next.js 16 (App Router)" },
      { label: "Rendering", value: "Client-side aggregates" },
      { label: "Charts", value: "Recharts + custom heatmap" },
      { label: "Refresh", value: "On batch completion" },
      { label: "State", value: "Zustand store" },
      { label: "Export", value: "CSV / JSON / print report" },
    ],
    command: {
      label: "Dashboard endpoint",
      code:
        "GET /api/analytics/cohort-summary\n→ { total: 154, avgAge: 60, active: 90, avgSurvival: 63.9 }",
    },
  },
];

const INITIAL_STATUSES: Record<NodeId, NodeStatus> = {
  mysql: "pending",
  sqoop: "pending",
  hdfs: "pending",
  hive: "pending",
  ui: "pending",
};

const INITIAL_METRICS = {
  throughput: 0,
  mapTasks: 0,
  reduceTasks: 0,
  partitions: 0,
  duration: 0,
};

type LogTone = "command" | "info" | "success" | "warn";
interface LogLine {
  id: number;
  time: string;
  text: string;
  tone: LogTone;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function StatusPill({ status }: { status: NodeStatus }) {
  if (status === "running") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
        <Loader2 className="h-2.5 w-2.5 animate-spin" />
        Running
      </span>
    );
  }
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
        <CheckCircle2 className="h-2.5 w-2.5" />
        Completed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
      <CircleDashed className="h-2.5 w-2.5" />
      Pending
    </span>
  );
}

function Metric({
  label,
  value,
  unit,
  decimals = 0,
}: {
  label: string;
  value: number;
  unit?: string;
  decimals?: number;
}) {
  const animated = useCountUp(value, 700);
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
      <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className="mt-1 font-mono text-lg font-semibold text-slate-900">
        {animated.toLocaleString("en-IN", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })}
        {unit ? (
          <span className="ml-0.5 text-[10px] font-normal text-slate-500">
            {unit}
          </span>
        ) : null}
      </p>
    </div>
  );
}

export function PipelineView() {
  const [selectedId, setSelectedId] = useState<NodeId>("sqoop");
  const [statuses, setStatuses] = useState<Record<NodeId, NodeStatus>>(
    INITIAL_STATUSES
  );
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [metrics, setMetrics] = useState(INITIAL_METRICS);
  const runToken = useRef(0);
  const startTime = useRef(0);
  const terminalRef = useRef<HTMLDivElement>(null);

  const selected = NODES.find((node) => node.id === selectedId) ?? NODES[1];

  useEffect(() => {
    return () => {
      runToken.current += 1;
    };
  }, []);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [logs]);

  const push = (text: string, tone: LogTone = "info") => {
    const elapsed = (performance.now() - startTime.current) / 1000;
    const time = `00:${elapsed.toFixed(1).padStart(4, "0")}`;
    setLogs((previous) => [
      ...previous,
      { id: previous.length + 1, time, text, tone },
    ]);
  };

  const setNode = (id: NodeId, status: NodeStatus) => {
    setStatuses((previous) => ({ ...previous, [id]: status }));
  };

  const reset = () => {
    runToken.current += 1;
    setRunning(false);
    setLogs([]);
    setStatuses(INITIAL_STATUSES);
    setProgress(0);
    setMetrics(INITIAL_METRICS);
  };

  const run = async () => {
    if (running) return;
    const token = runToken.current + 1;
    runToken.current = token;
    setRunning(true);
    setLogs([]);
    setStatuses(INITIAL_STATUSES);
    setProgress(0);
    setMetrics(INITIAL_METRICS);
    startTime.current = performance.now();

    const wait = async (ms: number) => {
      await sleep(ms);
      return runToken.current === token;
    };

    setNode("mysql", "running");
    push("$ sqoop job --exec oncology-ingest", "command");
    push("INFO tool.BaseSqoopTool: Enabled debug logging.");
    if (!(await wait(450))) return;
    push(
      "INFO manager.SqlManager: Executing SQL statement: SELECT t.* FROM patient_records AS t LIMIT 1"
    );
    if (!(await wait(420))) return;
    push("INFO manager.SqlManager: Preparing to use column data: patient_id");
    setNode("mysql", "completed");
    setProgress(16);
    setMetrics((previous) => ({ ...previous, mapTasks: 4 }));

    setNode("sqoop", "running");
    push("INFO mapreduce.JobSubmitter: number of splits: 4", "info");
    if (!(await wait(420))) return;
    push(
      "INFO mapreduce.JobSubmitter: Submitting tokens for job: job_1740000000001_0001"
    );
    if (!(await wait(480))) return;
    push("INFO mapreduce.Job: Running job: job_1740000000001_0001");
    if (!(await wait(500))) return;
    push("INFO mapreduce.Job:  map 25% reduce 0%");
    setProgress(34);
    if (!(await wait(520))) return;
    push("INFO mapreduce.Job:  map 68% reduce 0%", "info");
    setProgress(48);
    if (!(await wait(480))) return;
    push("INFO mapreduce.Job:  map 100% reduce 0%", "success");
    setNode("sqoop", "completed");
    setProgress(56);

    setNode("hdfs", "running");
    push(
      "INFO mapreduce.Job: Job job_1740000000001_0001 completed successfully",
      "success"
    );
    push("INFO output.FileOutputCommitter: Saved output to hdfs://nn1.cancercare.local/user/hive/warehouse/oncology/patient_records");
    if (!(await wait(520))) return;
    push("INFO hdfs.BlockManager: BLOCK* allocate 3 replicas, 128 MB blocks");
    setMetrics((previous) => ({ ...previous, partitions: 3 }));
    setProgress(72);
    if (!(await wait(480))) return;
    setNode("hdfs", "completed");

    setNode("hive", "running");
    push("INFO hive.metastore: Opening partition cancer_type=Breast/stage=II", "info");
    if (!(await wait(420))) return;
    push(
      "INFO spark.SparkContext: Registered SparkUI at http://10.0.0.15:4040",
      "info"
    );
    setMetrics((previous) => ({ ...previous, reduceTasks: 1 }));
    setProgress(86);
    if (!(await wait(500))) return;
    push(
      "INFO hive.ql.Driver: Completed command in 1.84s — 5 partitions refreshed",
      "success"
    );
    setNode("hive", "completed");

    setNode("ui", "running");
    push("INFO api.analytics: Cohort summary refreshed { total: 154, avgSurvival: 63.9 }", "success");
    setProgress(96);
    if (!(await wait(420))) return;
    push("INFO ui.dashboard: 154 records rendered · 0 validation errors", "success");
    setNode("ui", "completed");
    setProgress(100);
    setMetrics((previous) => ({
      ...previous,
      throughput: 1842,
      duration: 3.2,
    }));
    setRunning(false);
    toast.success("Sqoop & MapReduce job completed", {
      description: "154 records landed in HDFS across 3 partitions",
    });
  };

  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(selected.command.code);
      toast.success("Command copied to clipboard");
    } catch {
      toast.error("Clipboard access is not available in this browser");
    }
  };

  const phaseLabel =
    progress === 0
      ? "Idle — ready for job submission"
      : progress < 34
        ? "Extracting rows from MySQL"
        : progress < 56
          ? "Sqoop import · 4 parallel mappers"
          : progress < 86
            ? "Writing HDFS blocks & registering partitions"
            : progress < 100
              ? "Refreshing dashboard aggregates"
              : "Completed — 154 records in the warehouse";

  return (
    <div className="space-y-5">
      <Card className="border-slate-200/80 shadow-card">
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Server className="h-4 w-4 text-teal-600" />
              Big data architecture
            </CardTitle>
            <CardDescription className="mt-1 text-xs">
              MySQL → Sqoop → HDFS → Hive/Spark → CancerCare UI. Select any stage
              to inspect its configuration and sample commands.
            </CardDescription>
          </div>
          <Badge
            variant="outline"
            className="rounded-full border-slate-200 bg-slate-50 text-[11px] text-slate-600"
          >
            Batch pipeline · simulated cluster
          </Badge>
        </CardHeader>
        <CardContent className="pb-5">
          <div className="flex flex-col gap-2 xl:flex-row xl:items-stretch">
            {NODES.map((node, index) => {
              const Icon = node.icon;
              const isActive = selectedId === node.id;
              return (
                <div key={node.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    className={cn(
                      "group relative flex w-full flex-col rounded-2xl border-2 bg-white p-4 text-left transition-all duration-200 xl:min-h-[168px] xl:flex-1",
                      isActive
                        ? "border-teal-500 shadow-card"
                        : "border-slate-200 hover:border-teal-300 hover:shadow-card"
                    )}
                    aria-pressed={isActive}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: node.soft,
                          color: node.accent,
                        }}
                      >
                        <Icon className="h-5 w-5" strokeWidth={2.2} />
                      </div>
                      <span className="font-mono text-[10px] font-semibold text-slate-300">
                        {node.step}
                      </span>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-900">
                      {node.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {node.subtitle}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <StatusPill status={statuses[node.id]} />
                      <span className="text-[10px] font-medium text-teal-700 opacity-0 transition-opacity group-hover:opacity-100">
                        Inspect
                      </span>
                    </div>
                  </button>
                  {index < NODES.length - 1 ? (
                    <div className="hidden items-center justify-center text-slate-300 xl:flex">
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-col gap-4 lg:flex-row">
              <div className="lg:w-72">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: selected.soft,
                      color: selected.accent,
                    }}
                  >
                    <selected.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {selected.label}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {selected.subtitle}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-slate-600">
                  {selected.description}
                </p>
              </div>

              <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-2 border-t border-slate-200 pt-4 sm:grid-cols-3 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                {selected.specs.map((spec) => (
                  <div key={spec.label} className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {spec.label}
                    </p>
                    <p className="mt-0.5 break-words font-mono text-[11px] font-medium leading-snug text-slate-700">
                      {spec.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl bg-navy-950">
              <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-teal-300">
                  {selected.command.label}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={copyCommand}
                  className="h-6 gap-1 px-2 text-[10px] text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <ClipboardCopy className="h-3 w-3" />
                  Copy
                </Button>
              </div>
              <pre className="scrollbar-thin overflow-x-auto whitespace-pre p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                {selected.command.code}
              </pre>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200/80 shadow-card">
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Workflow className="h-4 w-4 text-indigo-600" />
              Live pipeline execution simulator
            </CardTitle>
            <CardDescription className="mt-1 text-xs">
              Trigger the Sqoop import and watch the MapReduce job progress through
              each node with simulated throughput metrics.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={reset}
              disabled={!running && logs.length === 0}
              className="h-9 border-slate-200 bg-white text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
            <Button
              size="sm"
              onClick={run}
              disabled={running}
              className="h-9 bg-teal-600 text-xs hover:bg-teal-700"
            >
              {running ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              {running ? "Job running…" : "Run Sqoop & MapReduce job"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-600">{phaseLabel}</span>
                <span className="font-mono font-semibold text-slate-800">
                  {progress}%
                </span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {NODES.map((node) => (
                <span
                  key={node.id}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-medium",
                    statuses[node.id] === "completed" &&
                      "border-emerald-200 bg-emerald-50 text-emerald-700",
                    statuses[node.id] === "running" &&
                      "border-teal-200 bg-teal-50 text-teal-700",
                    statuses[node.id] === "pending" &&
                      "border-slate-200 bg-white text-slate-500"
                  )}
                >
                  {statuses[node.id] === "completed" ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : statuses[node.id] === "running" ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <CircleDashed className="h-3 w-3" />
                  )}
                  {node.label}
                </span>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-navy-800 bg-navy-950">
            <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
              <span className="ml-2 font-mono text-[10px] text-slate-500">
                sqoop@edge-node: ~/oncology
              </span>
              <span className="ml-auto font-mono text-[10px] text-teal-300">
                {logs.length} lines
              </span>
            </div>
            <div
              ref={terminalRef}
              className="scrollbar-thin h-[230px] overflow-y-auto p-3 font-mono text-[11px] leading-relaxed"
            >
              {logs.length === 0 ? (
                <p className="text-slate-500">
                  $ waiting for job submission — press “Run Sqoop &amp; MapReduce
                  job”
                </p>
              ) : (
                logs.map((line) => (
                  <p
                    key={line.id}
                    className="whitespace-pre-wrap break-words text-slate-300"
                  >
                    <span className="text-slate-600">[{line.time}]</span>{" "}
                    <span
                      className={cn(
                        line.tone === "command" && "text-teal-300",
                        line.tone === "success" && "text-emerald-400",
                        line.tone === "warn" && "text-amber-300",
                        line.tone === "info" && "text-slate-300"
                      )}
                    >
                      {line.text}
                    </span>
                  </p>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
            <Metric
              label="Throughput"
              value={metrics.throughput}
              unit="rec/s"
            />
            <Metric label="Map tasks" value={metrics.mapTasks} />
            <Metric label="Reduce tasks" value={metrics.reduceTasks} />
            <Metric label="HDFS partitions" value={metrics.partitions} />
            <Metric
              label="Duration"
              value={metrics.duration}
              unit="s"
              decimals={1}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
