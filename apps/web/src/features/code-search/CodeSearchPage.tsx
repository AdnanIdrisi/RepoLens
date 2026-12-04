import { useState, useEffect, useCallback, FormEvent } from "react";
import {
  Search,
  Loader2,
  AlertCircle,
  Layers
} from "lucide-react";
import { SearchResultCard } from "./SearchResultCard";
import { SourceViewerModal } from "../repositories/SourceViewerModal";
import type { SearchResultItem, SearchMatchType } from "@repolens/shared";

interface CodeSearchPageProps {
  repositoryId: string;
  initialQuery?: string;
}

interface SearchStats {
  totalChunks: number;
  totalEntities?: number;
  isSearchReady: boolean;
}

export function CodeSearchPage({ repositoryId, initialQuery }: CodeSearchPageProps) {
  const [query, setQuery] = useState(initialQuery || "");
  const [matchType, setMatchType] = useState<SearchMatchType>("hybrid");
  const [selectedKind, setSelectedKind] = useState<string>("all");
  const [pathFilter, setPathFilter] = useState("");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [indexing, setIndexing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [stats, setStats] = useState<SearchStats | null>(null);
  const [selectedFileForModal, setSelectedFileForModal] = useState<string | null>(null);

  useEffect(() => {
    if (initialQuery && initialQuery !== query) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`/api/repositories/${repositoryId}/search/stats`);
      const data = await res.json();
      if (res.ok && data.success) {
        setStats(data.data);
      }
    } catch {
      // Ignore background stats error
    }
  }, [repositoryId]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleIndexChunks = async () => {
    setIndexing(true);
    setError(null);
    try {
      const res = await fetch(`/api/repositories/${repositoryId}/search/index`, {
        method: "POST"
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchStats();
      } else {
        setError(data.error?.message || "Failed to index repository chunks");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to trigger indexing");
    } finally {
      setIndexing(false);
    }
  };

  const handleSearch = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const payload = {
        query: query.trim(),
        matchType,
        limit: 20,
        path: pathFilter.trim() || undefined,
        symbolKinds: selectedKind !== "all" ? [selectedKind] : undefined
      };

      const res = await fetch(`/api/repositories/${repositoryId}/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setResults(data.data.results || []);
      } else {
        setError(data.error?.message || "Code search failed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error during search");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 select-none">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold font-display text-ink">Code Search</h1>
          {stats?.isSearchReady && (
            <span className="text-xs font-mono tabular-nums text-ink-muted">
              {stats.totalChunks} chunks · {stats.totalEntities ?? 0} entities
            </span>
          )}
        </div>

        <button
          onClick={handleIndexChunks}
          disabled={indexing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-subtle text-xs font-medium text-ink transition-colors disabled:opacity-50"
        >
          {indexing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
          ) : (
            <Layers className="h-3.5 w-3.5 text-ink-muted" />
          )}
          <span>{indexing ? "Indexing..." : "Re-Index"}</span>
        </button>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="space-y-3.5">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-ink-muted" />
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search code or symbols..."
            className="w-full pl-10 pr-24 py-3 rounded-xl bg-surface border border-hairline text-xs font-mono text-ink placeholder-ink-muted focus:outline-none focus:border-accent transition-colors"
          />
          <div className="absolute inset-y-0 right-2 flex items-center">
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="px-4 py-1.5 rounded-lg bg-accent text-accent-fg text-xs font-semibold hover:bg-accent-hover disabled:opacity-50 transition-colors"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Search"}
            </button>
          </div>
        </div>

        {/* Minimal Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-0.5 bg-subtle p-1 rounded-lg border border-hairline">
            {(
              [
                { id: "hybrid", label: "Hybrid" },
                { id: "vector", label: "AST" },
                { id: "lexical", label: "BM25" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setMatchType(mode.id)}
                className={`px-2.5 py-1 rounded-md text-xs transition-colors ${
                  matchType === mode.id
                    ? "bg-surface text-ink font-medium shadow-sm"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {["all", "function", "class", "method", "route"].map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setSelectedKind(kind)}
                className={`px-2.5 py-1 rounded-lg capitalize text-xs transition-colors border ${
                  selectedKind === kind
                    ? "bg-accent text-accent-fg border-transparent font-medium"
                    : "bg-surface border-hairline text-ink-muted hover:text-ink"
                }`}
              >
                {kind}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={pathFilter}
            onChange={(e) => setPathFilter(e.target.value)}
            placeholder="Path filter..."
            className="px-3 py-1.5 rounded-lg bg-surface border border-hairline text-xs font-mono text-ink placeholder-ink-muted focus:outline-none focus:border-accent w-40"
          />
        </div>
      </form>

      {error && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-500 text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 flex justify-center text-ink-muted">
          <Loader2 className="h-5 w-5 animate-spin text-accent" />
        </div>
      ) : hasSearched && results.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-hairline bg-surface text-xs text-ink-muted">
          No matches found
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-4">
          <div className="text-xs text-ink-muted font-mono tabular-nums">
            {results.length} results
          </div>
          {results.map((res) => (
            <SearchResultCard
              key={res.chunkId}
              result={res}
              onSelect={(path) => setSelectedFileForModal(path)}
            />
          ))}
        </div>
      ) : (
        <div className="p-8 rounded-xl border border-hairline bg-surface flex flex-wrap gap-2.5 justify-center">
          {[
            "authenticate user jwt",
            "database connection",
            "express router",
            "error middleware",
          ].map((suggest) => (
            <button
              key={suggest}
              onClick={() => setQuery(suggest)}
              className="px-3.5 py-1.5 rounded-lg bg-subtle border border-hairline text-xs font-mono text-ink-muted hover:text-ink hover:border-accent/50 transition-colors"
            >
              {suggest}
            </button>
          ))}
        </div>
      )}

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
