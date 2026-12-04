import { memo } from "react";
import { Handle, Position } from "@xyflow/react";
import { FileCode, FunctionSquare, Box, Globe, Cpu } from "lucide-react";
import type { GraphNodeKind } from "@repolens/shared";

interface CodeNodeData {
  id: string;
  label: string;
  kind: GraphNodeKind;
  filePath: string;
  startLine?: number;
  endLine?: number;
  isSelected?: boolean;
  isRoot?: boolean;
}

export const CodeNode = memo(({ data }: { data: CodeNodeData }) => {
  const getKindConfig = (kind: GraphNodeKind) => {
    switch (kind) {
      case "file":
        return { icon: FileCode, badge: "bg-accent/15 text-accent" };
      case "function":
        return { icon: FunctionSquare, badge: "bg-emerald-500/15 text-emerald-500" };
      case "class":
        return { icon: Box, badge: "bg-sky-500/15 text-sky-500" };
      case "method":
        return { icon: Cpu, badge: "bg-amber-500/15 text-amber-500" };
      case "route":
        return { icon: Globe, badge: "bg-purple-500/15 text-purple-500" };
      default:
        return { icon: FileCode, badge: "bg-subtle text-ink-muted" };
    }
  };

  const config = getKindConfig(data.kind);
  const Icon = config.icon;

  return (
    <div
      className={`min-w-[200px] max-w-[250px] rounded-xl border bg-surface px-4 py-3 transition-all select-none shadow-sm ${
        data.isRoot
          ? "border-accent ring-2 ring-accent/20"
          : data.isSelected
          ? "border-accent ring-2 ring-accent/15"
          : "border-hairline hover:border-ink-muted/50"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="w-2 h-2 !bg-ink-muted/60 !border-surface"
      />
      <Handle
        type="target"
        position={Position.Top}
        className="w-2 h-2 !bg-ink-muted/60 !border-surface"
      />

      <div className="flex items-center gap-2.5">
        <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${config.badge}`}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-mono font-semibold truncate text-ink" title={data.label}>
            {data.label}
          </div>
          <div className="text-[11px] text-ink-muted truncate font-mono mt-0.5" title={data.filePath}>
            {data.filePath.split("/").pop()}
            {data.startLine ? `:${data.startLine}` : ""}
          </div>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="w-2 h-2 !bg-ink-muted/60 !border-surface"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-2 h-2 !bg-ink-muted/60 !border-surface"
      />
    </div>
  );
});
