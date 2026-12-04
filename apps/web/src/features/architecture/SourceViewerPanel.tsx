import { useState, useEffect } from "react";
import { X, Crosshair, Copy, Check } from "lucide-react";

interface SelectedNodeInfo {
  id: string;
  label: string;
  kind: string;
  filePath: string;
  startLine?: number;
  endLine?: number;
}

interface SourceViewerPanelProps {
  repositoryId: string;
  node: SelectedNodeInfo | null;
  onClose: () => void;
  onFocusNode?: (nodeId: string) => void;
}

export function SourceViewerPanel({
  repositoryId,
  node,
  onClose,
  onFocusNode,
}: SourceViewerPanelProps) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"source" | "details">("source");
  const [copiedPath, setCopiedPath] = useState(false);

  useEffect(() => {
    if (!node) {
      setContent(null);
      return;
    }

    async function loadSource() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/repositories/${repositoryId}/file/${node!.filePath}`);
        const data = await res.json();
        if (res.ok && data.success) {
          setContent(data.data.content);
        } else {
          setError(data.error?.message || "Failed to load source");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error");
      } finally {
        setLoading(false);
      }
    }

    loadSource();
  }, [repositoryId, node]);

  if (!node) return null;

  const lines = content ? content.split("\n") : [];

  const handleCopyPath = () => {
    navigator.clipboard.writeText(node.filePath);
    setCopiedPath(true);
    setTimeout(() => setCopiedPath(false), 1500);
  };

  return (
    <aside className="absolute top-5 right-5 bottom-5 w-[calc(100%-2.5rem)] sm:w-[400px] rounded-xl bg-surface border border-hairline z-20 flex flex-col shadow-2xl overflow-hidden select-none">
      {/* Drawer Header */}
      <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-mono font-semibold truncate text-ink">{node.label}</h3>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-accent/15 text-accent border border-accent/20 capitalize">
              {node.kind}
            </span>
          </div>
          <p className="text-[11px] font-mono text-ink-muted mt-0.5 truncate">
            {node.filePath}
            {node.startLine ? ` · L${node.startLine}${node.endLine ? `–${node.endLine}` : ""}` : ""}
          </p>
        </div>

        <button
          onClick={onClose}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-ink-muted hover:bg-subtle hover:text-ink transition-colors shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Underline Tabs */}
      <div className="px-5 border-b border-hairline flex items-center gap-6">
        <button
          onClick={() => setTab("source")}
          className={`py-2.5 text-xs border-b-2 transition-colors ${
            tab === "source"
              ? "border-accent text-accent font-semibold"
              : "border-transparent text-ink-muted hover:text-ink font-medium"
          }`}
        >
          Source
        </button>
        <button
          onClick={() => setTab("details")}
          className={`py-2.5 text-xs border-b-2 transition-colors ${
            tab === "details"
              ? "border-accent text-accent font-semibold"
              : "border-transparent text-ink-muted hover:text-ink font-medium"
          }`}
        >
          Details
        </button>
      </div>

      {/* Body */}
      {tab === "details" ? (
        <div className="flex-1 p-5 space-y-4 text-xs font-mono">
          <div>
            <span className="text-ink-muted block text-[11px] font-sans mb-1.5">File Path</span>
            <div className="p-3 rounded-lg bg-subtle border border-hairline break-all text-ink">
              {node.filePath}
            </div>
          </div>
          {node.startLine && (
            <div>
              <span className="text-ink-muted block text-[11px] font-sans mb-1.5">Line Range</span>
              <div className="p-3 rounded-lg bg-subtle border border-hairline text-ink">
                L{node.startLine} – L{node.endLine || node.startLine}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-auto p-4 font-mono text-xs bg-canvas/60 leading-6">
          {loading ? (
            <div className="py-16 text-center text-ink-muted">Loading...</div>
          ) : error ? (
            <div className="py-16 text-center text-rose-500">{error}</div>
          ) : (
            <table className="w-full border-collapse">
              <tbody>
                {lines.map((lineText, idx) => {
                  const lineNum = idx + 1;
                  const isTargetLine =
                    node.startLine &&
                    node.endLine &&
                    lineNum >= node.startLine &&
                    lineNum <= node.endLine;

                  return (
                    <tr
                      key={lineNum}
                      className={
                        isTargetLine
                          ? "bg-accent/10 border-l-2 border-accent"
                          : "hover:bg-subtle/60"
                      }
                    >
                      <td className="w-9 pr-3 text-right select-none text-ink-muted/60 text-[11px] tabular-nums">
                        {lineNum}
                      </td>
                      <td className="pl-2 whitespace-pre text-[11px] text-ink">
                        {lineText || " "}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Drawer Footer */}
      <div className="p-4 border-t border-hairline bg-surface flex items-center justify-between gap-3">
        {onFocusNode && (
          <button
            onClick={() => onFocusNode(node.id)}
            className="flex-1 py-2 px-3 rounded-lg bg-accent text-accent-fg font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-accent-hover transition-colors"
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span>Focus Node</span>
          </button>
        )}
        <button
          onClick={handleCopyPath}
          className="py-2 px-3 rounded-lg bg-subtle border border-hairline text-ink font-medium text-xs hover:border-ink-muted/50 transition-colors inline-flex items-center gap-1.5"
        >
          {copiedPath ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copiedPath ? "Copied" : "Copy Path"}</span>
        </button>
      </div>
    </aside>
  );
}
