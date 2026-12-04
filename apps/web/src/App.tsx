import { useState, useEffect, useCallback } from "react";
import { FolderGit2, ChevronDown, Sun, Moon } from "lucide-react";
import { Sidebar, ActiveTab, RepositorySummary, NAV_ITEMS } from "./components/Sidebar";
import { DashboardOverview } from "./features/dashboard/DashboardOverview";
import { ArchitecturePage } from "./features/architecture/ArchitecturePage";
import { CodeSearchPage } from "./features/code-search/CodeSearchPage";
import { FlowTracingPage } from "./features/flow-tracing/FlowTracingPage";
import { ImpactAnalysisPage } from "./features/impact-analysis/ImpactAnalysisPage";
import { AgentChatPage } from "./features/agent/AgentChatPage";
import { useTheme } from "./hooks/useTheme";

interface HealthStatus {
  api: "checking" | "online" | "offline";
  db: "checking" | "connected" | "disconnected";
  uptime?: number;
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("repos");
  const [repositories, setRepositories] = useState<RepositorySummary[]>([]);
  const [activeRepoId, setActiveRepoId] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [isIngesting, setIsIngesting] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState<string | undefined>();
  const [health, setHealth] = useState<HealthStatus>({
    api: "checking",
    db: "checking",
  });
  const { theme, toggleTheme } = useTheme();

  const handleSelectTab = (tab: ActiveTab, initialQuery?: string) => {
    if (initialQuery !== undefined) {
      setSearchInitialQuery(initialQuery);
    }
    setActiveTab(tab);
  };

  const fetchRepositories = useCallback(async () => {
    try {
      const res = await fetch("/api/repositories");
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          const repos: RepositorySummary[] = json.data.map(
            (r: {
              id?: string;
              _id?: string;
              fullName?: string;
              owner?: string;
              name?: string;
              defaultBranch?: string;
              status?: string;
              commitSha?: string;
              activeIndexVersion?: string;
            }) => ({
              id: r.id || r._id || "",
              fullName: r.fullName || `${r.owner}/${r.name}`,
              defaultBranch: r.defaultBranch || "main",
              status: r.status || "ready",
              commitSha: r.commitSha,
              activeIndexVersion: r.activeIndexVersion,
            })
          );
          setRepositories(repos);

          if (repos.length > 0) {
            setActiveRepoId((prev) => prev || repos[0].id);
          } else {
            setActiveTab("repos");
          }
        }
      }
    } catch (err) {
      console.error("Failed to fetch repositories:", err);
    }
  }, []);

  useEffect(() => {
    fetchRepositories();

    async function checkHealth() {
      try {
        const res = await fetch("/api/health");
        if (res.ok) {
          const data = await res.json();
          setHealth((prev) => ({
            ...prev,
            api: "online",
            uptime: data.data?.uptimeSeconds,
          }));
        } else {
          setHealth((prev) => ({ ...prev, api: "offline" }));
        }
      } catch {
        setHealth((prev) => ({ ...prev, api: "offline" }));
      }

      try {
        const readyRes = await fetch("/api/ready");
        const readyData = await readyRes.json();
        setHealth((prev) => ({
          ...prev,
          db: readyData.data?.checks?.database === "connected" ? "connected" : "disconnected",
        }));
      } catch {
        setHealth((prev) => ({ ...prev, db: "disconnected" }));
      }
    }

    checkHealth();
    const interval = setInterval(checkHealth, 15000);
    return () => clearInterval(interval);
  }, [fetchRepositories]);

  const handleIngestionStarted = (repositoryId: string, jobId: string) => {
    setActiveRepoId(repositoryId);
    setActiveJobId(jobId);
    setIsIngesting(true);
    fetchRepositories();
  };

  const handleJobCompleted = () => {
    setIsIngesting(false);
    fetchRepositories();
  };

  const activeRepo = repositories.find((r) => r.id === activeRepoId) || repositories[0];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-canvas text-ink transition-colors duration-150">
      {/* Slim 56px Icon Rail */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        health={health}
      />

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Top 56px Navigation Bar */}
        <header className="h-14 px-6 bg-surface border-b border-hairline flex items-center justify-between gap-4 shrink-0 z-20 transition-colors duration-150">
          {/* Left: Brand & Repo Selector */}
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display font-bold text-sm tracking-tight hidden sm:inline">
              RepoLens
            </span>

            {repositories.length > 0 && (
              <>
                <span className="text-ink-muted hidden sm:inline text-xs">/</span>
                <div className="relative flex items-center">
                  <select
                    value={activeRepoId || activeRepo?.id || ""}
                    onChange={(e) => setActiveRepoId(e.target.value)}
                    className="appearance-none bg-subtle border border-hairline rounded-lg pl-3 pr-8 py-1.5 text-xs font-mono text-ink cursor-pointer focus:outline-none focus:border-accent transition-colors max-w-[230px] truncate"
                  >
                    {repositories.map((repo) => (
                      <option key={repo.id} value={repo.id}>
                        {repo.fullName}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </>
            )}
          </div>

          {/* Center: Underline Navigation Tabs */}
          <nav aria-label="Workspace Tabs" className="hidden md:flex items-center h-full gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectTab(item.id)}
                  className={`h-full flex items-center text-xs border-b-2 transition-colors duration-150 px-0.5 ${
                    isActive
                      ? "border-accent text-accent font-semibold"
                      : "border-transparent text-ink-muted hover:text-ink font-medium"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Theme Switcher */}
          <div className="flex items-center">
            <button
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-hairline bg-subtle hover:border-accent/50 text-xs font-medium text-ink transition-colors duration-150"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-accent" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Feature Viewport */}
        <main className="flex-1 w-full h-[calc(100vh-56px)] overflow-hidden relative">
          {activeTab === "repos" && (
            <DashboardOverview
              repositories={repositories}
              activeRepo={activeRepo}
              activeRepoId={activeRepoId}
              onSelectRepo={setActiveRepoId}
              onSelectTab={handleSelectTab}
              activeJobId={activeJobId}
              isIngesting={isIngesting}
              onIngestionStarted={handleIngestionStarted}
              onJobCompleted={handleJobCompleted}
            />
          )}

          {activeTab === "graph" &&
            (activeRepoId ? (
              <ArchitecturePage repositoryId={activeRepoId} />
            ) : (
              <NoRepoSelected onGoToRepos={() => setActiveTab("repos")} />
            ))}

          {activeTab === "search" &&
            (activeRepoId ? (
              <div className="h-full overflow-y-auto px-6 sm:px-8 py-8 max-w-5xl mx-auto">
                <CodeSearchPage repositoryId={activeRepoId} initialQuery={searchInitialQuery} />
              </div>
            ) : (
              <NoRepoSelected onGoToRepos={() => setActiveTab("repos")} />
            ))}

          {activeTab === "trace" &&
            (activeRepoId ? (
              <div className="h-full overflow-y-auto px-6 sm:px-8 py-8 max-w-6xl mx-auto">
                <FlowTracingPage repositoryId={activeRepoId} />
              </div>
            ) : (
              <NoRepoSelected onGoToRepos={() => setActiveTab("repos")} />
            ))}

          {activeTab === "impact" &&
            (activeRepoId ? (
              <div className="h-full overflow-y-auto px-6 sm:px-8 py-8 max-w-5xl mx-auto">
                <ImpactAnalysisPage repositoryId={activeRepoId} />
              </div>
            ) : (
              <NoRepoSelected onGoToRepos={() => setActiveTab("repos")} />
            ))}

          {activeTab === "agent" &&
            (activeRepoId ? (
              <div className="h-full overflow-hidden px-6 sm:px-8 py-6 max-w-5xl mx-auto flex flex-col">
                <AgentChatPage repositoryId={activeRepoId} />
              </div>
            ) : (
              <NoRepoSelected onGoToRepos={() => setActiveTab("repos")} />
            ))}
        </main>
      </div>
    </div>
  );
}

function NoRepoSelected({ onGoToRepos }: { onGoToRepos: () => void }) {
  return (
    <div className="h-full flex items-center justify-center p-8 text-center">
      <div className="max-w-sm p-8 bg-surface border border-hairline rounded-xl space-y-4">
        <FolderGit2 className="h-8 w-8 text-ink-muted mx-auto" />
        <h3 className="text-sm font-semibold">No repository selected</h3>
        <button
          onClick={onGoToRepos}
          className="px-4 py-2 rounded-lg bg-accent text-accent-fg text-xs font-semibold hover:bg-accent-hover transition-colors"
        >
          Connect Repository
        </button>
      </div>
    </div>
  );
}
