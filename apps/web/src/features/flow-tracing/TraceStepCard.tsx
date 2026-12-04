import {
  Workflow,
  ShieldCheck,
  Terminal,
  Cpu,
  Database,
  HelpCircle,
  ArrowUpRight,
} from "lucide-react";
import type { TraceStep } from "@repolens/shared";

interface TraceStepCardProps {
  step: TraceStep;
  index: number;
  isLast: boolean;
  onSelectFile: (filePath: string) => void;
}

export function TraceStepCard({ step, isLast, onSelectFile }: TraceStepCardProps) {
  const getCategoryConfig = (category?: string) => {
    switch (category) {
      case "route":
        return { icon: Workflow, color: "bg-purple-500 text-white", label: "Route" };
      case "middleware":
        return { icon: ShieldCheck, color: "bg-amber-500 text-white", label: "Middleware" };
      case "controller":
        return { icon: Terminal, color: "bg-sky-500 text-white", label: "Controller" };
      case "service":
        return { icon: Cpu, color: "bg-accent text-accent-fg", label: "Service" };
      case "model":
        return { icon: Database, color: "bg-emerald-500 text-white", label: "Model" };
      default:
        return { icon: HelpCircle, color: "bg-subtle text-ink-muted", label: "External" };
    }
  };

  const config = getCategoryConfig(step.category);
  const Icon = config.icon;
  const snippetLines = step.snippet ? step.snippet.split("\n") : [];

  return (
    <div className="relative pl-10 pb-6 last:pb-0">
      {!isLast && (
        <div className="absolute left-3.5 top-8 bottom-0 w-px bg-hairline" />
      )}

      <div
        className={`absolute left-0 top-1.5 h-7 w-7 rounded-lg flex items-center justify-center shadow-sm ${config.color}`}
      >
        <Icon className="h-3.5 w-3.5" />
      </div>

      <div className="rounded-xl border border-hairline bg-canvas overflow-hidden">
        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-surface">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-mono text-ink-muted">
              {config.label}
            </span>
            <span className="text-xs font-semibold font-mono truncate text-ink">
              {step.label}
            </span>
          </div>

          {step.filePath !== "external" && (
            <button
              onClick={() => onSelectFile(step.filePath)}
              className="flex items-center gap-1 text-[11px] font-mono text-ink-muted hover:text-ink transition-colors"
            >
              <span>
                {step.filePath.split("/").pop()}:{step.startLine}
              </span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          )}
        </div>

        {snippetLines.length > 0 && (
          <div className="p-3.5 overflow-x-auto text-[11px] font-mono leading-5">
            <table className="w-full border-collapse">
              <tbody>
                {snippetLines.map((line, idx) => (
                  <tr key={idx}>
                    <td className="w-8 pr-3 text-right select-none text-ink-muted/60 tabular-nums">
                      {step.startLine + idx}
                    </td>
                    <td className="whitespace-pre pl-2 text-ink">{line}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
