import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import toast from "react-hot-toast";
import {
  BookOpen,
  Check,
  Copy,
  Download,
  FileText,
  Lightbulb,
  Loader2,
  Sparkles,
} from "lucide-react";
import api from "../lib/api";

const lengths = [
  { id: "brief", label: "Brief", desc: "Quick 3–5 bullet overview" },
  { id: "standard", label: "Standard", desc: "Balanced study guide" },
  { id: "detailed", label: "Detailed", desc: "In-depth notes & definitions" },
];

export default function SummariesPage() {
  const [documentId, setDocumentId] = useState("");
  const [length, setLength] = useState("standard");
  const [summary, setSummary] = useState("");
  const [copied, setCopied] = useState(false);

  const { data: docsData } = useQuery({
    queryKey: ["documents"],
    queryFn: async () => (await api.get("/documents")).data,
  });

  const readyDocs = (docsData?.documents || []).filter(
    (d) => d.status === "completed"
  );

  useEffect(() => {
    if (!documentId && readyDocs.length > 0) {
      setDocumentId(readyDocs[0].id);
    }
  }, [readyDocs, documentId]);

  const selectedDoc = readyDocs.find((d) => d.id === documentId);

  const summaryMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post(
        `/documents/${documentId}/summary?refresh=true`,
        { length }
      );
      return data;
    },
    onSuccess: (data) => {
      setSummary(data.summary);
      toast.success("Summary generated!");
    },
    onError: (error) => {
      toast.error(
        error.response?.data?.message || "Could not generate summary"
      );
    },
  });

  const handleCopy = async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      toast.success("Summary copied to clipboard");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleDownload = () => {
    if (!summary) return;
    const blob = new Blob([summary], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedDoc?.title || "studymate"}-summary.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          AI Summaries
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Distill lengthy PDFs into structured study guides, key concepts, and
          exam takeaways.
        </p>
      </div>

      {readyDocs.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] text-center">
          <div className="w-12 h-12 rounded-2xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center mx-auto mb-3">
            <BookOpen className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold">No documents ready yet</p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Upload a PDF in Document Library to generate AI summaries.
          </p>
          <Link
            to="/documents"
            className="mt-4 inline-block px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--violet)] text-white"
          >
            Go to Documents
          </Link>
        </div>
      ) : (
        <>
          {/* Controls Card */}
          <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                Select Document
              </label>
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] max-w-xl">
                <FileText className="w-4 h-4 text-[var(--violet)] shrink-0" />
                <select
                  value={documentId}
                  onChange={(e) => {
                    setDocumentId(e.target.value);
                    setSummary("");
                  }}
                  className="w-full text-sm bg-transparent text-[var(--text-primary)] focus:outline-none"
                >
                  {readyDocs.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.title} ({doc.totalPages} pages)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                Summary Length
              </label>
              <div className="grid sm:grid-cols-3 gap-3 max-w-2xl">
                {lengths.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLength(item.id)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      length === item.id
                        ? "border-[var(--violet)] bg-[var(--lavender-light)]"
                        : "border-[var(--border-soft)] bg-[var(--bg-main)] hover:border-[var(--violet)]/40"
                    }`}
                  >
                    <p
                      className={`text-sm font-semibold ${
                        length === item.id
                          ? "text-[var(--violet)]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {item.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => summaryMutation.mutate()}
              disabled={summaryMutation.isPending || !documentId}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] disabled:opacity-60 text-white transition-colors cursor-pointer"
            >
              {summaryMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating Summary...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Summary
                </>
              )}
            </button>
          </div>

          {/* Summary Result Area */}
          {summary && (
            <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-soft)]">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[var(--soft-blue)] text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Lightbulb className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold">
                      {selectedDoc?.title} — Study Summary
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] capitalize">
                      {length} format • Key concepts &amp; important points
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-secondary)] hover:bg-[var(--lavender-light)] hover:text-[var(--violet)] text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-secondary)] hover:bg-[var(--soft-blue)] text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .md
                  </button>
                </div>
              </div>

              <div className="prose-studymate text-[var(--text-primary)]">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {summary}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
