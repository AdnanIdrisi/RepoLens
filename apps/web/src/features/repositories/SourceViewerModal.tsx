import { useState, useEffect } from "react";
import { X, FileCode, Copy, Check } from "lucide-react";

interface SourceViewerModalProps {
  repositoryId: string;
  filePath: string;
  onClose: () => void;
}

interface FileData {
  content: string;
  totalLines: number;
  sizeBytes: number;
  contentHash: string;
}

export function SourceViewerModal({ repositoryId, filePath, onClose }: SourceViewerModalProps) {
  const [data, setData] = useState<FileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadFile() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/repositories/${repositoryId}/file/${filePath}`);
        const result = await res.json();
        if (res.ok && result.success) {
          setData(result.data);
        } else {
          setError(result.error?.message || "Failed to load source code");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error");
      } finally {
        setLoading(false);
      }
    }

    loadFile();
  }, [repositoryId, filePath]);

  const handleCopy = () => {
    if (data?.content) {
      navigator.clipboard.writeText(data.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const lines = data?.content ? data.content.split("\n") : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/50 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-4xl max-h-[85vh] flex flex-col rounded-xl border border-hairline bg-surface shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-hairline">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileCode className="h-4 w-4 text-ink-muted shrink-0" />
            <span className="text-xs font-semibold font-mono truncate text-ink">{filePath}</span>
            {data && (
              <span className="text-[11px] font-mono text-ink-muted shrink-0 tabular-nums">
                {data.totalLines}L · {(data.sizeBytes / 1024).toFixed(1)} KB
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {data && (
              <button
                onClick={handleCopy}
                className="p-1.5 rounded-lg border border-hairline hover:bg-subtle text-ink-muted hover:text-ink transition-colors"
                title="Copy"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg border border-hairline hover:bg-subtle text-ink-muted hover:text-ink transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-5 font-mono text-xs bg-canvas leading-5">
          {loading ? (
            <div className="py-16 text-center text-ink-muted">Loading...</div>
          ) : error ? (
            <div className="py-16 text-center text-rose-500">{error}</div>
          ) : (
            <table className="w-full border-collapse">
              <tbody>
                {lines.map((line, idx) => (
                  <tr key={idx} className="hover:bg-subtle">
                    <td className="w-10 pr-4 text-right select-none text-ink-muted/60 border-r border-hairline text-[11px] tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="pl-4 whitespace-pre text-[11px] text-ink">{line || " "}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
