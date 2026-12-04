import { useState, useEffect } from "react";
import { CheckCircle2, Clock, XCircle, GitCommit, RefreshCw } from "lucide-react";
import type { IndexingJob } from "@repolens/shared";

interface JobProgressCardProps {
  jobId: string;
  onJobCompleted?: (job: IndexingJob) => void;
  onRetry?: () => void;
}

const STAGES = [
  { key: "validate_repository", label: "Validate" },
  { key: "resolve_commit", label: "Commit" },
  { key: "discover_tree", label: "Tree" },
  { key: "filter_files", label: "Filter" },
  { key: "discovered", label: "Done" },
];

export function JobProgressCard({ jobId, onJobCompleted, onRetry }: JobProgressCardProps) {
  const [job, setJob] = useState<IndexingJob | null>(null);
  const [polling, setPolling] = useState(true);

  useEffect(() => {
    let timer: NodeJS.Timeout;

    async function pollJob() {
      try {
        const res = await fetch(`/api/jobs/${jobId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.data) {
            setJob(data.data);
            if (
              data.data.status === "completed" ||
              data.data.status === "failed" ||
              data.data.status === "cancelled"
            ) {
              setPolling(false);
              if (data.data.status === "completed" && onJobCompleted) {
                onJobCompleted(data.data);
              }
            }
          }
        }
      } catch (err) {
        console.error("Failed to poll job:", err);
      }
    }

    if (polling) {
      pollJob();
      timer = setInterval(pollJob, 2000);
    }

    return () => clearInterval(timer);
  }, [jobId, polling, onJobCompleted]);

  if (!job) {
    return (
      <div className="rounded-xl border border-hairline bg-surface p-6 text-xs font-mono text-ink-muted animate-pulse">
        Initializing job...
      </div>
    );
  }

  const currentStageIndex = STAGES.findIndex((s) => s.key === job.stage);

  return (
    <div className="rounded-xl border border-hairline bg-surface p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-semibold capitalize">
            {job.stage.replace(/_/g, " ")}
          </span>
          {job.commitSha && (
            <span className="inline-flex items-center text-[11px] font-mono bg-subtle border border-hairline px-2 py-0.5 rounded-full text-ink-muted">
              <GitCommit className="h-3 w-3 mr-1" />
              {job.commitSha.substring(0, 7)}
            </span>
          )}
        </div>

        <div className="font-mono text-xs">
          {job.status === "running" && (
            <span className="inline-flex items-center text-amber-500">
              <Clock className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Running
            </span>
          )}
          {job.status === "completed" && (
            <span className="inline-flex items-center text-emerald-500">
              <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" /> Ready
            </span>
          )}
          {job.status === "failed" && (
            <span className="inline-flex items-center text-rose-500">
              <XCircle className="h-3.5 w-3.5 mr-1.5" /> Failed
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2 text-center text-[11px] font-mono">
        {STAGES.map((s, idx) => {
          const isCompleted = currentStageIndex > idx || job.status === "completed";
          const isCurrent = currentStageIndex === idx && job.status === "running";
          return (
            <div
              key={s.key}
              className={`py-2 rounded-lg border transition-colors ${
                isCompleted
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                  : isCurrent
                  ? "border-accent bg-accent text-accent-fg font-semibold"
                  : "border-hairline bg-subtle text-ink-muted"
              }`}
            >
              {s.label}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-px bg-hairline border border-hairline rounded-lg overflow-hidden text-xs font-mono">
        <div className="p-4 bg-surface">
          <span className="text-[11px] text-ink-muted block font-sans">Discovered</span>
          <span className="font-bold tabular-nums text-base mt-1 block">
            {job.filesDiscovered.toLocaleString()}
          </span>
        </div>
        <div className="p-4 bg-surface">
          <span className="text-[11px] text-ink-muted block font-sans">Eligible</span>
          <span className="font-bold tabular-nums text-base mt-1 block text-emerald-500">
            {job.filesProcessed.toLocaleString()}
          </span>
        </div>
        <div className="p-4 bg-surface">
          <span className="text-[11px] text-ink-muted block font-sans">Excluded</span>
          <span className="font-bold tabular-nums text-base mt-1 block text-ink-muted">
            {Math.max(0, job.filesDiscovered - job.filesProcessed).toLocaleString()}
          </span>
        </div>
      </div>

      {job.status === "failed" && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 flex items-center justify-between gap-3 text-xs font-mono">
          <span className="text-rose-500 truncate">
            {job.errorMessage || "Ingestion error"}
          </span>
          {onRetry && (
            <button
              onClick={onRetry}
              className="inline-flex items-center px-3 py-1.5 rounded-md bg-rose-600 text-white hover:bg-rose-500 shrink-0"
            >
              <RefreshCw className="h-3 w-3 mr-1" /> Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}
