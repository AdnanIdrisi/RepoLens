import { useState, useEffect, useCallback } from "react";
import {
  Workflow,
  RefreshCw,
  Loader2,
  AlertCircle,
  FileCode,
  ChevronRight,
  Search,
} from "lucide-react";
import { TraceStepCard } from "./TraceStepCard";
import { SourceViewerModal } from "../repositories/SourceViewerModal";
import type { RouteRecord, TraceStep } from "@repolens/shared";

interface FlowTracingPageProps {
  repositoryId: string;
}

export function FlowTracingPage({ repositoryId }: FlowTracingPageProps) {
  const [routes, setRoutes] = useState<RouteRecord[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<RouteRecord | null>(null);
  const [steps, setSteps] = useState<TraceStep[]>([]);
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [tracing, setTracing] = useState(false);
  const [indexing, setIndexing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFileForModal, setSelectedFileForModal] = useState<string | null>(null);
  const [routeSearch, setRouteSearch] = useState("");

  const fetchRoutes = useCallback(async () => {
    setLoadingRoutes(true);
    setError(null);
    try {
      const res = await fetch(`/api/repositories/${repositoryId}/routes`);
      const data = await res.json();
      if (res.ok && data.success) {
        const routeList: RouteRecord[] = data.data || [];
        setRoutes(routeList);
        if (routeList.length > 0 && !selectedRoute) {
          setSelectedRoute(routeList[0]);
        }
      } else {
        setError(data.error?.message || "Failed to load routes");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoadingRoutes(false);
    }
  }, [repositoryId, selectedRoute]);

  const runTrace = useCallback(
    async (route: RouteRecord) => {
      setTracing(true);
      setError(null);
      try {
        const res = await fetch(`/api/repositories/${repositoryId}/trace`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            method: route.method,
            path: route.path,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setSteps(data.data?.steps || []);
        } else {
          setError(data.error?.message || "Failed to trace route");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Trace error");
      } finally {
        setTracing(false);
      }
    },
    [repositoryId]
  );

  useEffect(() => {
    fetchRoutes();
  }, [repositoryId]);

  useEffect(() => {
    if (selectedRoute) {
      runTrace(selectedRoute);
    }
  }, [selectedRoute, runTrace]);

  const handleIndexRoutes = async () => {
    setIndexing(true);
    setError(null);
    try {
      const res = await fetch(`/api/repositories/${repositoryId}/routes/index`, {
        method: "POST",
      });
      if (res.ok) {
        await fetchRoutes();
      } else {
        const data = await res.json();
        setError(data.error?.message || "Failed to index routes");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Indexing error");
    } finally {
      setIndexing(false);
    }
  };

  const filteredRoutes = routes.filter(
    (r) =>
      r.path.toLowerCase().includes(routeSearch.toLowerCase()) ||
      r.method.toLowerCase().includes(routeSearch.toLowerCase())
  );

  const getMethodBadge = (method: string) => {
    const upper = method.toUpperCase();
    switch (upper) {
      case "GET":
        return <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-500 font-mono">GET</span>;
      case "POST":
        return <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-accent/15 text-accent font-mono">POST</span>;
      case "PUT":
        return <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-500 font-mono">PUT</span>;
      case "DELETE":
        return <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-500 font-mono">DEL</span>;
      default:
        return <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-subtle text-ink-muted font-mono">{upper}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold font-display text-ink">Flow Tracing</h1>
          <span className="text-xs font-mono tabular-nums text-ink-muted">
            {routes.length} routes
          </span>
        </div>

        <button
          onClick={handleIndexRoutes}
          disabled={indexing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-subtle text-xs font-medium text-ink transition-colors disabled:opacity-50"
        >
          {indexing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5 text-ink-muted" />
          )}
          <span>{indexing ? "Scanning..." : "Re-Index"}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-500 text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Routes List */}
        <div className="lg:col-span-4 rounded-xl border border-hairline bg-surface p-4 space-y-3 h-fit">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={routeSearch}
              onChange={(e) => setRouteSearch(e.target.value)}
              placeholder="Filter routes..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-subtle border border-hairline text-xs font-mono text-ink placeholder-ink-muted focus:outline-none focus:border-accent transition-colors"
            />
          </div>

          {loadingRoutes ? (
            <div className="py-12 flex justify-center text-ink-muted text-xs">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          ) : filteredRoutes.length === 0 ? (
            <div className="py-12 text-center text-ink-muted text-xs">
              No routes found
            </div>
          ) : (
            <div className="space-y-1 max-h-[540px] overflow-y-auto">
              {filteredRoutes.map((r) => {
                const isSelected =
                  selectedRoute?.method === r.method && selectedRoute?.path === r.path;
                return (
                  <button
                    key={`${r.method}-${r.path}`}
                    onClick={() => setSelectedRoute(r)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-center justify-between text-xs ${
                      isSelected
                        ? "bg-accent text-accent-fg"
                        : "hover:bg-subtle text-ink"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isSelected ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-white/20 font-mono">
                          {r.method.toUpperCase()}
                        </span>
                      ) : (
                        getMethodBadge(r.method)
                      )}
                      <span className="font-mono truncate">{r.path}</span>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Execution Timeline */}
        <div className="lg:col-span-8 rounded-xl border border-hairline bg-surface p-6">
          {selectedRoute ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-hairline">
                <div className="flex items-center gap-2.5">
                  {getMethodBadge(selectedRoute.method)}
                  <span className="text-sm font-mono font-bold text-ink">
                    {selectedRoute.path}
                  </span>
                </div>

                <button
                  onClick={() => setSelectedFileForModal(selectedRoute.filePath)}
                  className="flex items-center gap-1.5 text-xs font-mono text-ink-muted hover:text-ink transition-colors"
                >
                  <FileCode className="h-3.5 w-3.5" />
                  <span>
                    {selectedRoute.filePath}:{selectedRoute.startLine}
                  </span>
                </button>
              </div>

              {tracing ? (
                <div className="py-20 flex justify-center text-ink-muted">
                  <Loader2 className="h-5 w-5 animate-spin text-accent" />
                </div>
              ) : steps.length === 0 ? (
                <div className="py-16 text-center text-ink-muted text-xs">
                  No static steps resolved
                </div>
              ) : (
                <div>
                  {steps.map((step, idx) => (
                    <TraceStepCard
                      key={`${step.symbolId}-${idx}`}
                      step={step}
                      index={idx}
                      isLast={idx === steps.length - 1}
                      onSelectFile={(path) => setSelectedFileForModal(path)}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="py-24 text-center text-ink-muted text-xs">
              <Workflow className="h-7 w-7 mx-auto mb-2 opacity-40" />
              <span>Select a route to inspect its trace</span>
            </div>
          )}
        </div>
      </div>

      {selectedFileForModal && (
        <SourceViewerModal
          repositoryId={repositoryId}
          filePath={selectedFileForModal}
          onClose={() => setSelectedFileForModal(null)}
        />
      )}
    </div>
  );
}
