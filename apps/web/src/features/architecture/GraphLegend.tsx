export function GraphLegend() {
  return (
    <div className="absolute bottom-5 left-5 z-10 rounded-full border border-hairline bg-surface/95 backdrop-blur-sm px-3.5 py-1.5 text-[11px] font-mono shadow-sm select-none flex flex-wrap items-center gap-3 text-ink-muted">
      <span className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-indigo-400" /> imports
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-400" /> defines
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-purple-400" /> routes
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-amber-400" /> calls
      </span>
    </div>
  );
}
