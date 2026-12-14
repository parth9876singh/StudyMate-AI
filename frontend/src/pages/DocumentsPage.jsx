import { useCallback, useState } from "react";
import { Link } from "react-router";
import { useDropzone } from "react-dropzone";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  Loader2,
  MessageSquareText,
  Search,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import api from "../lib/api";

const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const statusConfig = {
  completed: {
    label: "Ready",
    icon: CheckCircle2,
    classes:
      "bg-[var(--pale-mint)] text-emerald-700 dark:text-emerald-300",
  },
  processing: {
    label: "Processing",
    icon: Clock,
    classes: "bg-[var(--warm-cream)] text-amber-700 dark:text-amber-300",
  },
  pending: {
    label: "Pending",
    icon: Clock,
    classes: "bg-[var(--bg-secondary)] text-[var(--text-secondary)]",
  },
  failed: {
    label: "Failed",
    icon: XCircle,
    classes: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  },
};

export default function DocumentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [customTitle, setCustomTitle] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: async () => (await api.get("/documents")).data,
  });

  const uploadMutation = useMutation({
    mutationFn: async (file) => {
      const formData = new FormData();
      formData.append("file", file);
      if (customTitle.trim()) {
        formData.append("title", customTitle.trim());
      }
      const { data: res } = await api.post("/documents", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return res;
    },
    onSuccess: () => {
      toast.success("PDF uploaded and indexed!");
      setCustomTitle("");
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (error) => {
      toast.error(
        error.response?.data?.message || "Failed to upload and process PDF"
      );
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/documents/${id}`);
    },
    onSuccess: () => {
      toast.success("Document deleted");
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Could not delete document");
    },
  });

  const onDrop = useCallback(
    (acceptedFiles, rejectedFiles) => {
      if (rejectedFiles.length > 0) {
        toast.error("Please select a valid PDF file under 10 MB.");
        return;
      }
      if (acceptedFiles[0]) {
        uploadMutation.mutate(acceptedFiles[0]);
      }
    },
    [uploadMutation]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxSize: 10 * 1024 * 1024,
    multiple: false,
    disabled: uploadMutation.isPending,
  });

  const documents = (data?.documents || []).filter((doc) =>
    doc.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Document Library
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Upload your PDFs to extract text, generate vector embeddings, and
          unlock AI chat and quizzes.
        </p>
      </div>

      {/* Notion-inspired Upload Card */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="Optional document title (defaults to PDF filename)"
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--violet)]/25 focus:border-[var(--violet)]"
          />
        </div>

        <div
          {...getRootProps()}
          className={`rounded-2xl border-2 border-dashed p-7 text-center transition-colors cursor-pointer ${
            isDragActive
              ? "border-[var(--violet)] bg-[var(--lavender-light)]/60"
              : "border-[var(--border-soft)] hover:border-[var(--violet)]/50 bg-[var(--bg-main)]/50"
          }`}
        >
          <input {...getInputProps()} />
          <div className="w-12 h-12 rounded-2xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center mx-auto mb-3">
            {uploadMutation.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <UploadCloud className="w-5 h-5" />
            )}
          </div>
          {uploadMutation.isPending ? (
            <>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Extracting text &amp; indexing embeddings...
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                This may take a few seconds depending on PDF length.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Drop your PDF here, or{" "}
                <span className="text-[var(--violet)]">browse files</span>
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                PDF only • Up to 10 MB • Automatically chunked per page
              </p>
            </>
          )}
        </div>
      </div>

      {/* Search & Library List */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] overflow-hidden">
        <div className="p-4 border-b border-[var(--border-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter documents by title..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--violet)]"
            />
          </div>
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {documents.length}{" "}
            {documents.length === 1 ? "document" : "documents"}
          </span>
        </div>

        {isLoading ? (
          <div className="p-12 flex items-center justify-center text-sm text-[var(--text-secondary)] gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--violet)]" />
            Loading your documents...
          </div>
        ) : documents.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No matching documents
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Upload a PDF above to get started.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-soft)]">
            {documents.map((doc) => {
              const status = statusConfig[doc.status] || statusConfig.pending;
              const StatusIcon = status.icon;

              return (
                <div
                  key={doc.id}
                  className="p-4 sm:px-6 hover:bg-[var(--bg-main)]/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <Link
                        to={`/documents/${doc.id}`}
                        className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--violet)] truncate block"
                      >
                        {doc.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                        <span>{doc.totalPages} pages</span>
                        <span>•</span>
                        <span>{doc.chunkCount || 0} chunks</span>
                        <span>•</span>
                        <span>{formatBytes(doc.fileSize)}</span>
                      </div>
                      {doc.status === "failed" && doc.errorMessage && (
                        <p className="mt-1 text-xs text-rose-500">
                          {doc.errorMessage}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${status.classes}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      {status.label}
                    </span>

                    {doc.status === "completed" && (
                      <>
                        <Link
                          to={`/chat?documentId=${doc.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-secondary)] hover:bg-[var(--lavender-light)] hover:text-[var(--violet)] text-[var(--text-primary)] transition-colors"
                        >
                          <MessageSquareText className="w-3.5 h-3.5" />
                          Chat
                        </Link>
                        <Link
                          to={`/quizzes?documentId=${doc.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-secondary)] hover:bg-[var(--soft-blue)] text-[var(--text-primary)] transition-colors"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          Quiz
                        </Link>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(doc.id)}
                      disabled={deleteMutation.isPending}
                      title="Delete document"
                      className="p-2 rounded-xl text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
