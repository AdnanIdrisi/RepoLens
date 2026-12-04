import { useState, useEffect, useRef, FormEvent } from "react";
import {
  Bot,
  User,
  Send,
  Loader2,
  FileCode,
  AlertCircle,
  ArrowUpRight
} from "lucide-react";
import { ToolCallBadge } from "./ToolCallBadge";
import { SourceViewerModal } from "../repositories/SourceViewerModal";
import type { AgentMessage, AgentCitation } from "@repolens/shared";

interface AgentChatPageProps {
  repositoryId: string;
}

export function AgentChatPage({ repositoryId }: AgentChatPageProps) {
  const [messages, setMessages] = useState<AgentMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Ask a question about the repository architecture, routes, or symbol dependencies.",
      createdAt: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [selectedFileForModal, setSelectedFileForModal] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, statusMessage]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputValue).trim();
    if (!query || loading) return;

    setInputValue("");
    setError(null);
    setLoading(true);
    setStatusMessage("Formulating investigation strategy...");

    const userMsg: AgentMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: query,
      createdAt: new Date()
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const response = await fetch(`/api/repositories/${repositoryId}/agent/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream"
        },
        body: JSON.stringify({
          message: query,
          conversationId
        })
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error?.message || "Failed to communicate with agent");
      }

      // Check if streaming SSE or JSON response
      const contentType = response.headers.get("content-type") || "";

      if (contentType.includes("text/event-stream") && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.trim()) continue;
            const eventMatch = line.match(/^event:\s*(\w+)/);
            const dataMatch = line.match(/data:\s*(.+)$/m);

            if (eventMatch && dataMatch) {
              const eventType = eventMatch[1];
              try {
                const eventData = JSON.parse(dataMatch[1]);

                if (eventType === "status") {
                  setStatusMessage(eventData.message);
                } else if (eventType === "tool_start") {
                  setStatusMessage(`Executing tool: ${eventData.toolName}...`);
                } else if (eventType === "done") {
                  setConversationId(eventData.conversationId);
                  setMessages((prev) => [...prev, eventData.message]);
                  setStatusMessage(null);
                } else if (eventType === "error") {
                  setError(eventData.message);
                }
              } catch {
                // Ignore parse errors on partial chunks
              }
            }
          }
        }
      } else {
        // Regular JSON fallback
        const data = await response.json();
        if (data.success && data.data) {
          setConversationId(data.data.conversationId);
          setMessages((prev) => [...prev, data.data.message]);
        } else {
          throw new Error(data.error?.message || "Agent error");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Agent connection error");
    } finally {
      setLoading(false);
      setStatusMessage(null);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleSendMessage();
  };

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] rounded-xl border border-hairline bg-surface overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Bot className="h-4 w-4 text-ink-muted" />
          <h2 className="text-sm font-semibold font-display text-ink">AI Agent</h2>
        </div>
        <span className="text-[11px] font-mono text-emerald-500">Read-only</span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-canvas">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${
              msg.role === "user" ? "flex-row-reverse" : "flex-row"
            }`}
          >
            <div
              className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${
                msg.role === "user"
                  ? "bg-accent text-accent-fg"
                  : "bg-surface border border-hairline text-ink-muted"
              }`}
            >
              {msg.role === "user" ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
            </div>

            <div
              className={`max-w-2xl rounded-xl px-4 py-3 text-xs ${
                msg.role === "user"
                  ? "bg-accent text-accent-fg"
                  : "bg-surface border border-hairline text-ink"
              }`}
            >
              {msg.toolCalls && msg.toolCalls.length > 0 && (
                <div className="mb-2.5">
                  {msg.toolCalls.map((tc, idx) => (
                    <ToolCallBadge key={tc.id || idx} toolCall={tc} />
                  ))}
                </div>
              )}

              <div className="whitespace-pre-wrap leading-relaxed font-sans">{msg.content}</div>

              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-hairline flex flex-wrap gap-1.5">
                  {msg.citations.map((c: AgentCitation, idx: number) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedFileForModal(c.filePath)}
                      className="flex items-center gap-1 px-2 py-1 rounded-md bg-subtle border border-hairline text-[11px] font-mono text-ink hover:border-accent transition-colors"
                    >
                      <FileCode className="h-3 w-3 text-ink-muted" />
                      <span>
                        {c.filePath.split("/").pop()}:L{c.startLine}-{c.endLine}
                      </span>
                      <ArrowUpRight className="h-2.5 w-2.5" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && statusMessage && (
          <div className="flex items-center gap-2.5 text-xs font-mono text-ink-muted bg-surface border border-hairline px-4 py-2.5 rounded-xl w-fit">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
            <span>{statusMessage}</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-500 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Prompt Chips */}
      <div className="px-5 py-2.5 border-t border-hairline flex items-center gap-2 overflow-x-auto">
        {["Architecture overview", "Express routes & services", "Authentication flow"].map((s) => (
          <button
            key={s}
            onClick={() => handleSendMessage(s)}
            disabled={loading}
            className="whitespace-nowrap px-3 py-1 rounded-lg bg-subtle border border-hairline text-[11px] text-ink-muted hover:text-ink hover:border-accent/50 transition-colors disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={handleFormSubmit} className="p-4 border-t border-hairline bg-surface">
        <div className="relative flex items-center">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask about the codebase..."
            disabled={loading}
            className="w-full pl-4 pr-14 py-3 rounded-xl bg-subtle border border-hairline text-xs text-ink placeholder-ink-muted focus:outline-none focus:border-accent disabled:opacity-50 transition-colors"
          />
          <button
            type="submit"
            disabled={loading || !inputValue.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-lg bg-accent text-accent-fg text-xs font-semibold hover:bg-accent-hover transition-colors disabled:opacity-40"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          </button>
        </div>
      </form>

      {selectedFileForModal && (
        <SourceViewerModal
          repositoryId={repositoryId}
          filePath={selectedFileForModal}
          onClose={() => setSelectedFileForModal(null)}
        />
      )}
    </div>
  );
}
