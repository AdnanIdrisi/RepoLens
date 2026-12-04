import { useState, useEffect, useCallback, FormEvent } from "react";
import {
  GitBranch,
  GitCommit,
  ExternalLink,
  Copy,
  Check,
  Plus,
  ArrowRight,
} from "lucide-react";
import { RepositorySummary, ActiveTab } from "../../components/Sidebar";
import { RepositoryIngestionForm } from "../repositories/RepositoryIngestionForm";
import { JobProgressCard } from "../repositories/JobProgressCard";
import { FileListTable } from "../repositories/FileListTable";

interface DashboardOverviewProps {
  repositories: RepositorySummary[];
  activeRepo: RepositorySummary | undefined;
  activeRepoId: string | null;
  onSelectRepo: (id: string) => void;
  onSelectTab: (tab: ActiveTab, initialQuery?: string) => void;
  activeJobId: string | null;
  isIngesting: boolean;
  onIngestionStarted: (repositoryId: string, jobId: string) => void;
  onJobCompleted: () => void;
}

interface RepoMetrics {
  totalFiles: number;
  totalChunks: number;
  totalEntities: number;
  graphNodesCount: number;
  graphEdgesCount: number;
  loading: boolean;
}

export function DashboardOverview({
  activeRepo,
  activeRepoId,
  onSelectTab,
  activeJobId,
  isIngesting,
  onIngestionStarted,
  onJobCompleted,
}: DashboardOverviewProps) {
  const [copiedCommit, setCopiedCommit] = useState(false);
  const [showIngestionModal, setShowIngestionModal] = useState(false);
  const [quickSearchInput, setQuickSearchInput] = useState("");
  const [metrics, setMetrics] = useState<RepoMetrics>({
    totalFiles: 0,
    totalChunks: 0,
    totalEntities: 0,
    graphNodesCount: 0,
    graphEdgesCount: 0,
    loading: false,
  });

  const fetchMetrics = useCallback(async () => {
    if (!activeRepoId) return;
    setMetrics((prev) => ({ ...prev, loading: true }));

    try {
      const [statsRes, filesRes, graphRes] = await Promise.all([
        fetch(`/api/repositories/${activeRepoId}/search/stats`),
        fetch(`/api/repositories/${activeRepoId}/files?limit=1`),
        fetch(`/api/repositories/${activeRepoId}/graph`),
      ]);

      let totalChunks = 0;
      let totalEntities = 0;
      let totalFiles = 0;
      let graphNodesCount = 0;
      let graphEdgesCount = 0;

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        if (statsData.success && statsData.data) {
          totalChunks = statsData.data.totalChunks || 0;
          totalEntities = statsData.data.totalEntities || 0;
        }
      }

      if (filesRes.ok) {
        const filesData = await filesRes.json();
        if (filesData.success && filesData.data?.pagination) {
          totalFiles = filesData.data.pagination.total || 0;
        }
      }

      if (graphRes.ok) {
        const graphData = await graphRes.json();
        if (graphData.success && graphData.data) {
          graphNodesCount = graphData.data.nodes?.length || 0;
          graphEdgesCount = graphData.data.edges?.length || 0;
        }
      }

      setMetrics({
        totalFiles,
        totalChunks,
        totalEntities,
        graphNodesCount,
        graphEdgesCount,
        loading: false,
      });
    } catch (err) {
      console.error("Failed to load repo metrics:", err);
      setMetrics((prev) => ({ ...prev, loading: false }));
    }
  }, [activeRepoId]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  const copyCommitSha = () => {
    if (!activeRepo?.commitSha) return;
    navigator.clipboard.writeText(activeRepo.commitSha);
    setCopiedCommit(true);
    setTimeout(() => setCopiedCommit(false), 2000);
  };

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!quickSearchInput.trim()) return;
    onSelectTab("search", quickSearchInput.trim());
  };

  const commitShort = activeRepo?.commitSha ? activeRepo.commitSha.slice(0, 7) : "HEAD";

  return (
    <div className="h-full overflow-y-auto px-6 sm:px-8 py-10">
      <div className="max-w-[1040px] mx-auto flex flex-col gap-8">
        {/* Header Row */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
              {activeRepo ? activeRepo.fullName : "Repositories"}
            </h1>
            {activeRepo && (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono bg-subtle text-ink-muted border border-hairline">
                  <GitBranch className="h-3 w-3" />
                  {activeRepo.defaultBranch || "main"}
                </span>
                {activeRepo.commitSha && (
                  <button
                    onClick={copyCommitSha}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono bg-subtle text-ink-muted border border-hairline hover:text-ink hover:border-ink/30 transition-colors"
                    title="Copy commit SHA"
                  >
                    <GitCommit className="h-3 w-3" />
                    <span>{commitShort}</span>
                    {copiedCommit ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Copy className="h-2.5 w-2.5" />
                    )}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeRepo && (
              <a
                href={`https://github.com/${activeRepo.fullName}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface border border-hairline text-xs font-medium text-ink hover:bg-subtle transition-colors"
              >
                <span>GitHub</span>
                <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
              </a>
            )}

            <button
              onClick={() => setShowIngestionModal(!showIngestionModal)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-fg text-xs font-semibold hover:bg-accent-hover transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showIngestionModal ? "Close" : "Connect Repo"}</span>
            </button>
          </div>
        </section>

        {/* Collapsible Ingestion Form */}
        {(showIngestionModal || !activeRepo) && (
          <RepositoryIngestionForm
            onIngestionStarted={(repoId, jobId) => {
              setShowIngestionModal(false);
              onIngestionStarted(repoId, jobId);
            }}
            isLoading={isIngesting}
          />
        )}

        {/* Active Job Progress */}
        {activeJobId && <JobProgressCard jobId={activeJobId} onJobCompleted={onJobCompleted} />}

        {/* Joined 4-Column Hairline KPI Strip */}
        {activeRepo && (
          <section
            aria-label="Repository Metrics"
            className="rounded-xl border border-hairline bg-hairline overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px"
          >
            <div className="p-6 bg-surface flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-muted">Files</span>
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums tracking-tight">
                {metrics.loading ? "—" : metrics.totalFiles.toLocaleString()}
              </span>
            </div>

            <div className="p-6 bg-surface flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-muted">Entities</span>
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums tracking-tight">
                {metrics.loading
                  ? "—"
                  : (metrics.totalEntities || metrics.totalChunks).toLocaleString()}
              </span>
            </div>

            <div className="p-6 bg-surface flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-muted">Graph Edges</span>
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums tracking-tight">
                {metrics.loading
                  ? "—"
                  : (metrics.graphEdgesCount || metrics.graphNodesCount).toLocaleString()}
              </span>
            </div>

            <div className="p-6 bg-surface flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-muted">Search</span>
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    metrics.totalChunks > 0 ? "bg-emerald-500" : "bg-amber-400"
                  }`}
                />
                <span className="font-mono text-2xl font-semibold text-ink tracking-tight">
                  {metrics.totalChunks > 0 ? "Ready" : "Pending"}
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Spacious Quick-Jump Grid (24px gap, 24px padding) */}
        <section aria-label="Quick Jump" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button
            onClick={() => onSelectTab("graph")}
            className="text-left group bg-surface border border-hairline rounded-xl p-6 hover:border-accent transition-colors duration-150 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                Dependency Graph
              </h2>
              <ArrowRight className="h-4 w-4 text-ink-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              Inspect module imports, symbols, and call relationships.
            </p>
          </button>

          <div className="bg-surface border border-hairline rounded-xl p-6 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-ink">Code Search</h2>
              <button
                onClick={() => onSelectTab("search")}
                aria-label="Open Code Search"
                className="text-ink-muted hover:text-accent transition-colors"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleQuickSearch} className="relative">
              <input
                type="text"
                value={quickSearchInput}
                onChange={(e) => setQuickSearchInput(e.target.value)}
                placeholder="Search symbols..."
                className="w-full pl-3 pr-14 py-2 rounded-lg bg-subtle border border-hairline text-xs font-mono text-ink placeholder-ink-muted focus:outline-none focus:border-accent transition-colors"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-md bg-accent text-accent-fg text-[11px] font-semibold hover:bg-accent-hover transition-colors"
              >
                Go
              </button>
            </form>
          </div>

          <button
            onClick={() => onSelectTab("trace")}
            className="text-left group bg-surface border border-hairline rounded-xl p-6 hover:border-accent transition-colors duration-150 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                Execution Trace
              </h2>
              <ArrowRight className="h-4 w-4 text-ink-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              Follow route lifecycles from middleware to data layer.
            </p>
          </button>

          <button
            onClick={() => onSelectTab("agent")}
            className="text-left group bg-surface border border-hairline rounded-xl p-6 hover:border-accent transition-colors duration-150 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                AI Agent
              </h2>
              <ArrowRight className="h-4 w-4 text-ink-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              Ask architecture questions with verified line citations.
            </p>
          </button>

          <button
            onClick={() => onSelectTab("impact")}
            className="text-left group bg-surface border border-hairline rounded-xl p-6 hover:border-accent transition-colors duration-150 flex flex-col justify-between gap-3 md:col-span-2"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                Impact Analysis
              </h2>
              <ArrowRight className="h-4 w-4 text-ink-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              Preview downstream blast radius and affected test suites before modifying core files.
            </p>
          </button>
        </section>

        {/* Source Files Table */}
        {activeRepoId && <FileListTable repositoryId={activeRepoId} />}
      </div>
    </div>
  );
}
