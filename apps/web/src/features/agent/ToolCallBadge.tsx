import { useState } from "react";
import { ChevronDown, ChevronRight, Wrench, CheckCircle2 } from "lucide-react";
import type { AgentToolCall } from "@repolens/shared";

interface ToolCallBadgeProps {
  toolCall: AgentToolCall;
}

export function ToolCallBadge({ toolCall }: ToolCallBadgeProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-hairline bg-subtle overflow-hidden text-xs my-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-3 py-2 text-left hover:opacity-80 transition-opacity"
      >
        <div className="flex items-center gap-2 font-mono text-ink">
          <Wrench className="h-3 w-3 text-ink-muted" />
          <span className="font-semibold">{toolCall.name}</span>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-emerald-500 font-mono">
          <CheckCircle2 className="h-3 w-3" />
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-ink-muted" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="p-3 bg-canvas border-t border-hairline font-mono text-[11px] space-y-2 overflow-x-auto text-ink">
          <pre className="p-2.5 rounded border border-hairline bg-surface">
            {JSON.stringify(toolCall.args, null, 2)}
          </pre>
          {toolCall.result !== undefined && (
            <pre className="p-2.5 rounded border border-hairline bg-surface max-h-40 overflow-y-auto">
              {JSON.stringify(toolCall.result, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
