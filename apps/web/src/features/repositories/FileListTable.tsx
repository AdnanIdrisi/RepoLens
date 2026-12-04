import { useState, useEffect } from "react";
import { Search, Eye, ChevronLeft, ChevronRight, CheckCircle2, XCircle } from "lucide-react";
import type { CodeFile } from "@repolens/shared";
import { SourceViewerModal } from "./SourceViewerModal";

interface FileListTableProps {
  repositoryId: string;
}

export function FileListTable({ repositoryId }: FileListTableProps) {
  const [files, setFiles] = useState<CodeFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFiles, setTotalFiles] = useState(0);
  const [statusFilter, setStatusFilter] = useState<"all" | "discovered" | "excluded">("all");
  const [search, setSearch] = useState("");
  const [selectedFileForView, setSelectedFileForView] = useState<string | null>(null);

  useEffect(() => {
    async function fetchFiles() {
      setLoading(true);
      try {
        const query = new URLSearchParams({
          page: page.toString(),
          limit: "25",
          ...(statusFilter !== "all" ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        });

        const res = await fetch(`/api/repositories/${repositoryId}/files?${query.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.data) {
            setFiles(data.data.items || data.data.files || []);
            setTotalPages(data.data.pagination?.totalPages ?? 1);
            setTotalFiles(data.data.pagination?.total ?? 0);
          }
        }
      } catch (err) {
        console.error("Failed to fetch repository files:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchFiles();
  }, [repositoryId, page, statusFilter, search]);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  return (
    <div className="rounded-xl border border-hairline bg-surface overflow-hidden">
      {/* Toolbar */}
      <div className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-sm font-semibold text-ink">Source Files</h2>
          <span className="text-xs font-mono tabular-nums text-ink-muted">
            {totalFiles.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="flex bg-subtle p-1 rounded-lg border border-hairline text-xs">
            {(
              [
                { id: "all", label: "All" },
                { id: "discovered", label: "Eligible" },
                { id: "excluded", label: "Excluded" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-md text-xs transition-colors ${
                  statusFilter === tab.id
                    ? "bg-surface text-ink font-medium shadow-sm"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:w-56">
            <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter path..."
              className="w-full bg-subtle border border-hairline rounded-lg pl-9 pr-3 py-1.5 text-xs font-mono text-ink placeholder-ink-muted focus:outline-none focus:border-accent transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-hairline bg-subtle text-xs font-medium text-ink-muted">
              <th className="py-3 px-6 font-medium">File Path</th>
              <th className="py-3 px-6 font-medium">Language</th>
              <th className="py-3 px-6 font-medium text-right">Size</th>
              <th className="py-3 px-6 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline text-xs font-mono">
            {loading ? (
              <tr>
                <td colSpan={4} className="py-12 text-center text-ink-muted font-sans">
                  Loading...
                </td>
              </tr>
            ) : files.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-12 text-center text-ink-muted font-sans">
                  No files found
                </td>
              </tr>
            ) : (
              files.map((file) => (
                <tr
                  key={file.path}
                  onClick={() => setSelectedFileForView(file.path)}
                  className="hover:bg-subtle transition-colors duration-150 cursor-pointer"
                >
                  <td className="py-3.5 px-6 font-medium text-ink">{file.path}</td>
                  <td className="py-3.5 px-6 text-ink-muted font-sans">{file.language}</td>
                  <td className="py-3.5 px-6 text-ink-muted text-right tabular-nums">
                    {formatSize(file.sizeBytes)}
                  </td>
                  <td className="py-3.5 px-6">
                    <div className="flex items-center justify-end gap-2.5">
                      {file.status === "discovered" || file.status === "fetched" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <span title={file.exclusionReason || "Excluded"}>
                          <XCircle className="h-3.5 w-3.5 text-ink-muted" />
                        </span>
                      )}
                      <Eye className="h-3.5 w-3.5 text-ink-muted" />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-6 py-3.5 border-t border-hairline flex items-center justify-between text-xs font-mono text-ink-muted">
          <span>
            {page} / {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1.5 rounded-lg border border-hairline hover:bg-subtle disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1.5 rounded-lg border border-hairline hover:bg-subtle disabled:opacity-40 transition-colors"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {selectedFileForView && (
        <SourceViewerModal
          repositoryId={repositoryId}
          filePath={selectedFileForView}
          onClose={() => setSelectedFileForView(null)}
        />
      )}
    </div>
  );
}
