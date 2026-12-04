import { useState, FormEvent } from "react";
import { GitFork, Loader2 } from "lucide-react";

interface RepositoryIngestionFormProps {
  onIngestionStarted: (repositoryId: string, jobId: string) => void;
  isLoading: boolean;
}

export function RepositoryIngestionForm({
  onIngestionStarted,
  isLoading,
}: RepositoryIngestionFormProps) {
  const [url, setUrl] = useState("https://github.com/expressjs/express");
  const [ref, setRef] = useState("master");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!url.trim()) {
      setError("Enter a GitHub repository URL");
      return;
    }

    try {
      const response = await fetch("/api/repositories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), ref: ref.trim() || "main" }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error?.message || "Failed to register repository");
      }

      onIngestionStarted(data.data.repository._id, data.data.jobId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to register repository");
    }
  };

  return (
    <div className="rounded-xl border border-hairline bg-surface p-6">
      <h2 className="text-sm font-semibold text-ink mb-4">Connect GitHub Repository</h2>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-ink-muted">
              <GitFork className="h-3.5 w-3.5" />
            </div>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com/owner/repository"
              required
              disabled={isLoading}
              className="block w-full rounded-lg border border-hairline bg-subtle pl-10 pr-3.5 py-2.5 text-xs font-mono text-ink placeholder-ink-muted focus:border-accent focus:outline-none transition-colors disabled:opacity-50"
            />
          </div>

          <div className="w-full sm:w-36">
            <input
              type="text"
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="Branch"
              disabled={isLoading}
              className="block w-full rounded-lg border border-hairline bg-subtle px-3.5 py-2.5 text-xs font-mono text-ink placeholder-ink-muted focus:border-accent focus:outline-none transition-colors disabled:opacity-50"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-xs font-semibold text-accent-fg hover:bg-accent-hover focus:outline-none disabled:opacity-50 shrink-0 transition-colors"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                <span>Ingesting...</span>
              </>
            ) : (
              <span>Ingest</span>
            )}
          </button>
        </div>

        {error && <p className="text-xs text-rose-500 font-mono">{error}</p>}
      </form>
    </div>
  );
}
