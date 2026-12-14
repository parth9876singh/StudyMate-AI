import { useState } from "react";
import { Link, useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  BookOpen,
  FileText,
  HelpCircle,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import api from "../lib/api";

export default function DocumentDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("summary");
  const [summaryText, setSummaryText] = useState("");
  const [quickQuestion, setQuickQuestion] = useState("");
  const [quickResult, setQuickResult] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["document", id],
    queryFn: async () => (await api.get(`/documents/${id}?includeText=true`)).data,
  });

  const askMutation = useMutation({
    mutationFn: async (question) => {
      const { data: res } = await api.post(`/documents/${id}/ask`, { question });
      return res;
    },
    onSuccess: (res) => {
      setQuickResult(res);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Could not answer question");
    },
  });

  const summaryMutation = useMutation({
    mutationFn: async (refresh = false) => {
      const { data: res } = await api.post(
        `/documents/${id}/summary${refresh ? "?refresh=true" : ""}`
      );
      return res;
    },
    onSuccess: (res) => {
      setSummaryText(res.summary);
      toast.success(
        res.cached ? "Loaded saved summary" : "AI summary generated!"
      );
      queryClient.invalidateQueries({ queryKey: ["document", id] });
    },
    onError: (error) => {
      toast.error(
        error.response?.data?.message || "Could not generate summary"
      );
    },
  });

  if (isLoading) {
    return (
      <div className="p-16 flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
        <Loader2 className="w-4 h-4 animate-spin text-[var(--violet)]" />
        Loading document workspace...
      </div>
    );
  }

  const doc = data?.document;
  if (!doc) {
    return (
      <div className="p-12 text-center rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)]">
        <p className="text-base font-semibold">Document not found</p>
        <Link
          to="/documents"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--violet)] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Documents
        </Link>
      </div>
    );
  }

  const displayedSummary = summaryText || doc.summary || "";

  return (
    <div className="space-y-6">
      <Link
        to="/documents"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Document Library
      </Link>

      {/* Notion-style Document Header */}
      <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
              {doc.title}
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {doc.originalFileName} • {doc.totalPages} pages •{" "}
              {doc.chunkCount || 0} indexed chunks
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to={`/chat?documentId=${doc.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] text-white transition-colors"
          >
            <MessageSquareText className="w-4 h-4" />
            Ask AI Chat
          </Link>
          <Link
            to={`/quizzes?documentId=${doc.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-secondary)] hover:bg-[var(--soft-blue)] text-[var(--text-primary)] transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
            Generate Quiz
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--border-soft)] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("summary")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "summary"
              ? "bg-[var(--lavender-light)] text-[var(--violet)] font-semibold"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-card)]"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          AI Summary
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("ask")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "ask"
              ? "bg-[var(--lavender-light)] text-[var(--violet)] font-semibold"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-card)]"
          }`}
        >
          <MessageSquareText className="w-4 h-4" />
          Quick Ask
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("text")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "text"
              ? "bg-[var(--lavender-light)] text-[var(--violet)] font-semibold"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-card)]"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Extracted Text
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "ask" ? (
        <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-4">
          <h2 className="text-base font-semibold">
            Quick Question (Direct RAG)
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickQuestion.trim()) return;
              askMutation.mutate(quickQuestion.trim());
            }}
            className="flex gap-2.5"
          >
            <input
              type="text"
              value={quickQuestion}
              onChange={(e) => setQuickQuestion(e.target.value)}
              placeholder="Ask a specific question about this PDF..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--violet)]"
            />
            <button
              type="submit"
              disabled={askMutation.isPending || !quickQuestion.trim()}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] disabled:opacity-50 text-white cursor-pointer"
            >
              {askMutation.isPending ? "Searching..." : "Ask"}
            </button>
          </form>

          {quickResult && (
            <div className="p-4 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] space-y-3">
              <div className="prose-studymate text-[var(--text-primary)]">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {quickResult.answer}
                </ReactMarkdown>
              </div>
              {quickResult.citations?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border-soft)]">
                  {quickResult.citations.map((c, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--lavender-light)] text-[var(--violet)]"
                    >
                      Page {c.pageNumber}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : activeTab === "summary" ? (
        <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)]">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold">Study Summary</h2>
            <button
              type="button"
              onClick={() => summaryMutation.mutate(Boolean(displayedSummary))}
              disabled={summaryMutation.isPending}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-secondary)] hover:bg-[var(--lavender-light)] hover:text-[var(--violet)] text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-60"
            >
              {summaryMutation.isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Generating...
                </>
              ) : displayedSummary ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Regenerate
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Generate Summary
                </>
              )}
            </button>
          </div>

          {displayedSummary ? (
            <div className="prose-studymate text-[var(--text-primary)]">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {displayedSummary}
              </ReactMarkdown>
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No summary generated yet
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Click &ldquo;Generate Summary&rdquo; to create a structured
                study guide from this document.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)]">
          <h2 className="text-base font-semibold mb-4">Extracted PDF Text</h2>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--text-secondary)] max-h-[600px] overflow-y-auto p-4 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)]">
            {doc.extractedText || "No extracted text available."}
          </pre>
        </div>
      )}
    </div>
  );
}
