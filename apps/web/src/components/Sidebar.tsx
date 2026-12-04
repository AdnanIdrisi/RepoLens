import React from "react";
import {
  Home,
  Network,
  Search,
  Workflow,
  Bot,
  ShieldAlert,
} from "lucide-react";

export type ActiveTab = "repos" | "graph" | "search" | "trace" | "agent" | "impact";

export interface RepositorySummary {
  id: string;
  fullName: string;
  defaultBranch?: string;
  status: string;
  commitSha?: string;
  activeIndexVersion?: string;
}

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  health: {
    api: "checking" | "online" | "offline";
    db: "checking" | "connected" | "disconnected";
    uptime?: number;
  };
}

export const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "repos", label: "Overview", icon: Home },
  { id: "graph", label: "Graph", icon: Network },
  { id: "search", label: "Search", icon: Search },
  { id: "trace", label: "Trace", icon: Workflow },
  { id: "agent", label: "Agent", icon: Bot },
  { id: "impact", label: "Impact", icon: ShieldAlert },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  health,
}) => {
  const isHealthy = health.api === "online" && health.db === "connected";
  const isChecking = health.api === "checking" || health.db === "checking";

  return (
    <aside className="w-14 h-screen bg-surface border-r border-hairline flex flex-col items-center justify-between py-4 shrink-0 select-none z-30 transition-colors duration-150">
      <div className="flex flex-col items-center space-y-6 w-full">
        {/* Minimal Brand Mark */}
        <button
          onClick={() => onSelectTab("repos")}
          title="RepoLens"
          className="w-9 h-9 rounded-lg bg-subtle border border-hairline flex items-center justify-center text-accent hover:border-accent transition-colors duration-150"
        >
          <Network className="h-4 w-4" />
        </button>

        {/* Icon Rail */}
        <nav aria-label="Primary Sidebar Navigation" className="flex flex-col items-center gap-2 w-full px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                title={item.label}
                aria-label={item.label}
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors duration-150 ${
                  isActive
                    ? "bg-subtle text-accent border border-hairline"
                    : "text-ink-muted hover:bg-subtle hover:text-ink border border-transparent"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </button>
            );
          })}
        </nav>
      </div>

      {/* System Health Dot */}
      <div
        className="flex items-center justify-center pb-1"
        title={`API: ${health.api} · DB: ${health.db}`}
      >
        <span
          className={`w-2 h-2 rounded-full ${
            isHealthy
              ? "bg-emerald-500"
              : isChecking
              ? "bg-amber-400 animate-pulse"
              : "bg-rose-500"
          }`}
        />
      </div>
    </aside>
  );
};
