import { useState, useEffect, useCallback } from "react";
import {
  ShieldAlert,
  ArrowRight,
  FileCode,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { SourceViewerModal } from "../repositories/SourceViewerModal";
import type { ImpactReport, CodeFile } from "@repolens/shared";

interface ImpactAnalysisPageProps {
  repositoryId: string;
}

export function ImpactAnalysisPage({ repositoryId }: ImpactAnalysisPageProps) {
  const [files, setFiles] = useState<CodeFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>("");
  const [maxDepth, setMaxDepth] = useState<number>(3);
  const [report, setReport] = useState<ImpactReport | null>(null);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFileForModal, setSelectedFileForModal] = useState<string | null>(null);

  const fetchFiles = useCallback(async () => {
    setLoadingFiles(true);
    try {
      const res = await fetch(`/api/repositories/${repositoryId}/files?limit=200`);
      const data = await res.json();
      if (res.ok && data.success) {
        const rawList: CodeFile[] = data.data?.items || data.data?.files || [];
        const fileList = rawList.filter(
          (f: CodeFile) => f.status === "discovered" || f.status === "fetched"
        );
        setFiles(fileList);
        if (fileList.length > 0 && !selectedFile) {
          setSelectedFile(fileList[0].path);
        }
      }
    } catch {
      // Ignore background file list error
    } finally {
      setLoadingFiles(false);
    }
  }, [repositoryId, selectedFile]);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  const handleAnalyze = async () => {
    if (!selectedFile) return;

    setAnalyzing(true);
    setError(null);
    try {
      const res = await fetch(`/api/repositories/${repositoryId}/impact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetFilePath: selectedFile,
          maxDepth,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setReport(data.data);
      } else {
        setError(data.error?.message || "Failed to analyze impact");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impact network error");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold font-display text-ink">Impact Analysis</h1>
      </div>

      {/* Controls */}
      <div className="p-5 rounded-xl border border-hairline bg-surface flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[240px]">
          {loadingFiles ? (
            <div className="h-10 bg-subtle rounded-lg border border-hairline flex items-center px-3.5 text-xs text-ink-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin mr-2" />
              Loading files...
            </div>
          ) : (
            <select
              value={selectedFile}
              onChange={(e) => setSelectedFile(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-subtle border border-hairline text-xs font-mono text-ink focus:outline-none focus:border-accent transition-colors"
            >
              {files.map((f) => (
                <option key={f.path} value={f.path}>
                  {f.path}
                </option>
              ))}
            </select>
          )}
        </div>

        <select
          value={maxDepth}
          onChange={(e) => setMaxDepth(Number(e.target.value))}
          className="px-3.5 py-2.5 rounded-lg bg-subtle border border-hairline text-xs font-mono text-ink focus:outline-none focus:border-accent transition-colors"
        >
          {[1, 2, 3, 4, 5, 6].map((d) => (
            <option key={d} value={d}>
              {d} {d === 1 ? "layer" : "layers"}
            </option>
          ))}
        </select>

        <button
          onClick={handleAnalyze}
          disabled={analyzing || !selectedFile}
          className="px-5 py-2.5 rounded-lg bg-accent text-accent-fg text-xs font-semibold hover:bg-accent-hover transition-colors flex items-center gap-1.5 disabled:opacity-50"
        >
          {analyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldAlert className="h-3.5 w-3.5" />}
          <span>{analyzing ? "Analyzing..." : "Analyze"}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-500 text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {report && (
        <div className="space-y-6">
          {/* Joined 3-Stat Hairline Strip */}
          <div className="rounded-xl border border-hairline bg-hairline overflow-hidden grid grid-cols-3 gap-px">
            <div className="p-6 bg-surface">
              <span className="text-xs font-medium text-ink-muted block">Direct</span>
              <span className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-rose-500 block">
                {report.directAffected.length}
              </span>
            </div>
            <div className="p-6 bg-surface">
              <span className="text-xs font-medium text-ink-muted block">Indirect</span>
              <span className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-500 block">
                {report.indirectAffected.length}
              </span>
            </div>
            <div className="p-6 bg-surface">
              <span className="text-xs font-medium text-ink-muted block">Tests</span>
              <span className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-500 block">
                {report.suggestedTests.length}
              </span>
            </div>
          </div>

          {/* Direct Affected */}
          <div className="rounded-xl border border-hairline bg-surface p-6 space-y-3">
            <h3 className="text-xs font-semibold text-ink-muted">Direct Dependencies</h3>
            {report.directAffected.length === 0 ? (
              <p className="text-xs text-ink-muted py-2">None</p>
            ) : (
              <div className="divide-y divide-hairline">
                {report.directAffected.map((a) => (
                  <div key={a.id} className="py-3 flex items-center justify-between text-xs font-mono">
                    <button
                      onClick={() => setSelectedFileForModal(a.filePath)}
                      className="flex items-center gap-2 hover:text-accent transition-colors text-left text-ink"
                    >
                      <FileCode className="h-3.5 w-3.5 text-ink-muted" />
                      <span>{a.filePath}</span>
                    </button>
                    <span className="text-[11px] text-ink-muted">
                      {a.relationship || "imports"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Indirect Affected */}
          {report.indirectAffected.length > 0 && (
            <div className="rounded-xl border border-hairline bg-surface p-6 space-y-3">
              <h3 className="text-xs font-semibold text-ink-muted">Indirect Ripple</h3>
              <div className="divide-y divide-hairline">
                {report.indirectAffected.map((a) => (
                  <div key={a.id} className="py-3 space-y-1.5 text-xs font-mono">
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => setSelectedFileForModal(a.filePath)}
                        className="hover:text-accent transition-colors text-left text-ink"
                      >
                        {a.filePath}
                      </button>
                      <span className="text-[11px] text-ink-muted">L{a.distance}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-ink-muted overflow-x-auto">
                      {a.dependencyPath.map((step, idx) => (
                        <span key={idx} className="flex items-center gap-1">
                          {idx > 0 && <ArrowRight className="h-2.5 w-2.5" />}
                          <span>{step.split("/").pop()}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Suggested Tests */}
          {report.suggestedTests.length > 0 && (
            <div className="rounded-xl border border-hairline bg-surface p-6 space-y-3">
              <h3 className="text-xs font-semibold text-ink-muted">Suggested Tests</h3>
              <div className="divide-y divide-hairline">
                {report.suggestedTests.map((t, idx) => (
                  <div key={idx} className="py-3 flex items-center justify-between text-xs font-mono">
                    <button
                      onClick={() => setSelectedFileForModal(t.testFilePath)}
                      className="flex items-center gap-2 text-emerald-500 hover:underline"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.testFilePath}</span>
                    </button>
                    <span className="text-[11px] text-ink-muted font-sans">{t.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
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
