import { FileCode, ArrowUpRight } from "lucide-react";
import type { SearchResultItem } from "@repolens/shared";

interface SearchResultCardProps {
  result: SearchResultItem;
  onSelect: (filePath: string) => void;
}

export function SearchResultCard({ result, onSelect }: SearchResultCardProps) {
  const snippetLines = result.snippet.split("\n");

  return (
    <div className="rounded-xl border border-hairline bg-surface overflow-hidden font-mono">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-hairline">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode className="h-3.5 w-3.5 text-ink-muted shrink-0" />
          <span className="text-xs font-semibold truncate text-ink">{result.filePath}</span>
          <span className="text-[11px] text-ink-muted tabular-nums">
            L{result.startLine}–{result.endLine}
          </span>
          {result.symbolName && (
            <span className="text-[11px] px-2 py-0.5 rounded bg-subtle border border-hairline text-ink-muted">
              {result.symbolName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[11px] text-ink-muted tabular-nums">
            {(result.score * 100).toFixed(0)}%
          </span>
          <button
            onClick={() => onSelect(result.filePath)}
            className="p-1.5 rounded-lg border border-hairline hover:bg-subtle text-ink-muted hover:text-ink transition-colors"
            title="Open file"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto p-4 text-xs bg-canvas leading-5">
        <table className="w-full border-collapse">
          <tbody>
            {snippetLines.map((line, idx) => (
              <tr key={idx} className="hover:bg-subtle">
                <td className="w-9 pr-3 text-right select-none text-ink-muted/60 border-r border-hairline text-[11px] tabular-nums">
                  {result.startLine + idx}
                </td>
                <td className="pl-3 whitespace-pre text-[11px] text-ink">{line || " "}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
