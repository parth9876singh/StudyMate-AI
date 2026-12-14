import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import toast from "react-hot-toast";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Loader2,
  MessageSquarePlus,
  Quote,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import api from "../lib/api";

const starterPrompts = [
  "Summarize the main concepts in this document",
  "Create a 5-question practice quiz from this PDF",
  "What are the most important definitions to remember?",
];

function CitationList({ citations }) {
  const [expanded, setExpanded] = useState(true);

  if (!citations || citations.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-[var(--border-soft)]">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--violet)] hover:underline cursor-pointer"
      >
        <Quote className="w-3.5 h-3.5" />
        {citations.length}{" "}
        {citations.length === 1 ? "Document Source" : "Document Sources"}
        {expanded ? (
          <ChevronUp className="w-3.5 h-3.5" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5" />
        )}
      </button>

      {!expanded ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {citations.map((c, idx) => (
            <span
              key={idx}
              className="px-2 py-0.5 rounded-lg text-[11px] font-medium bg-[var(--lavender-light)] text-[var(--violet)]"
            >
              Page {c.pageNumber}
            </span>
          ))}
        </div>
      ) : (
        <div className="mt-2.5 grid sm:grid-cols-2 gap-2.5">
          {citations.map((c, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-soft)] text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)] truncate">
                  <FileText className="w-3.5 h-3.5 text-[var(--violet)] shrink-0" />
                  <span className="truncate">{c.documentTitle}</span>
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[var(--lavender-light)] text-[var(--violet)] shrink-0">
                  Page {c.pageNumber}
                </span>
              </div>
              <p className="text-[var(--text-secondary)] leading-relaxed line-clamp-3">
                &ldquo;{c.snippet}&rdquo;
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDocId = searchParams.get("documentId") || "";

  const [selectedDocId, setSelectedDocId] = useState(initialDocId);
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [copiedIdx, setCopiedIdx] = useState(null);
  const messagesEndRef = useRef(null);

  const { data: docsData } = useQuery({
    queryKey: ["documents"],
    queryFn: async () => (await api.get("/documents")).data,
  });

  const readyDocs = (docsData?.documents || []).filter(
    (d) => d.status === "completed"
  );

  useEffect(() => {
    if (!selectedDocId && readyDocs.length > 0) {
      setSelectedDocId(readyDocs[0].id);
    }
  }, [readyDocs, selectedDocId]);

  const { data: threadsData } = useQuery({
    queryKey: ["conversations", selectedDocId],
    queryFn: async () => {
      const query = selectedDocId ? `?documentId=${selectedDocId}` : "";
      return (await api.get(`/chat${query}`)).data;
    },
    enabled: Boolean(selectedDocId),
  });

  const conversations = threadsData?.conversations || [];

  const loadThread = async (threadId) => {
    try {
      const { data } = await api.get(`/chat/${threadId}`);
      setActiveThreadId(threadId);
      setMessages(data.conversation?.messages || []);
    } catch {
      toast.error("Could not load conversation history");
    }
  };

  const deleteThreadMutation = useMutation({
    mutationFn: async (threadId) => {
      await api.delete(`/chat/${threadId}`);
    },
    onSuccess: (_, deletedId) => {
      if (activeThreadId === deletedId) {
        setActiveThreadId(null);
        setMessages([]);
      }
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      toast.success("Conversation deleted");
    },
  });

  const chatMutation = useMutation({
    mutationFn: async (messageText) => {
      const { data } = await api.post("/chat", {
        documentId: selectedDocId,
        message: messageText,
        ...(activeThreadId ? { threadId: activeThreadId } : {}),
      });
      return data;
    },
    onSuccess: (data) => {
      setActiveThreadId(data.threadId);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer,
          intent: data.intent,
          citations: data.citations || [],
          quiz: data.quiz || null,
        },
      ]);
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to get AI response");
      setMessages((prev) => prev.slice(0, -1));
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatMutation.isPending]);

  const handleSend = (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || !selectedDocId || chatMutation.isPending) return;

    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    if (textToSend === undefined) {
      setInput("");
    }
    chatMutation.mutate(trimmed);
  };

  const handleCopyAnswer = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      toast.success("Answer copied");
      setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      toast.error("Could not copy text");
    }
  };

  const handleRegenerate = (assistantIdx) => {
    if (chatMutation.isPending) return;
    // Find the preceding user message
    let lastUserMessage = "";
    for (let i = assistantIdx - 1; i >= 0; i -= 1) {
      if (messages[i].role === "user") {
        lastUserMessage = messages[i].content;
        break;
      }
    }
    if (!lastUserMessage) return;

    setMessages((prev) => prev.slice(0, assistantIdx));
    chatMutation.mutate(lastUserMessage);
  };

  const handleSelectDocument = (docId) => {
    setSelectedDocId(docId);
    setActiveThreadId(null);
    setMessages([]);
    setSearchParams(docId ? { documentId: docId } : {});
  };

  if (readyDocs.length === 0) {
    return (
      <div className="p-12 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] text-center max-w-xl mx-auto mt-8">
        <div className="w-12 h-12 rounded-2xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center mx-auto mb-3">
          <FileText className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-semibold">Upload a PDF to start chatting</h2>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          StudyMate AI answers questions directly from your uploaded study
          materials.
        </p>
        <Link
          to="/documents"
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[var(--violet)] text-white hover:bg-[var(--violet-hover)] transition-colors"
        >
          Go to Document Library
        </Link>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-8.5rem)] lg:h-[calc(100vh-4.5rem)] grid lg:grid-cols-12 gap-5">
      {/* Left Sidebar: Document & Threads */}
      <div className="lg:col-span-4 xl:col-span-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] p-4 flex flex-col overflow-hidden">
        <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
          Document Context
        </label>
        <select
          value={selectedDocId}
          onChange={(e) => handleSelectDocument(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-sm font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--violet)]"
        >
          {readyDocs.map((doc) => (
            <option key={doc.id} value={doc.id}>
              {doc.title}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            setActiveThreadId(null);
            setMessages([]);
          }}
          className="mt-3 w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--lavender-light)] text-[var(--violet)] hover:bg-[var(--violet)] hover:text-white transition-colors cursor-pointer"
        >
          <MessageSquarePlus className="w-4 h-4" />
          New Conversation
        </button>

        <div className="mt-5 flex-1 overflow-y-auto space-y-1.5 pr-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
            Conversation History
          </div>

          {conversations.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-3">
              No previous chats for this document.
            </p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.threadId}
                className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                  activeThreadId === conv.threadId
                    ? "bg-[var(--lavender-light)] text-[var(--violet)] font-semibold"
                    : "hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                }`}
                onClick={() => loadThread(conv.threadId)}
              >
                <span className="truncate flex-1">{conv.title}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteThreadMutation.mutate(conv.threadId);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:text-rose-500 transition-opacity cursor-pointer"
                  aria-label="Delete thread"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Workspace */}
      <div className="lg:col-span-8 xl:col-span-9 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] flex flex-col overflow-hidden">
        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center mb-4">
                <Sparkles className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">
                Ask anything about your document
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                StudyMate AI retrieves relevant passages, shows source cards with
                page references, and can summarize or quiz you.
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="px-3.5 py-2 rounded-xl text-xs font-medium bg-[var(--bg-main)] border border-[var(--border-soft)] hover:border-[var(--violet)] hover:text-[var(--violet)] text-[var(--text-secondary)] transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) =>
              msg.role === "user" ? (
                <div key={idx} className="flex justify-end">
                  <div className="max-w-2xl px-4 py-3 rounded-2xl rounded-tr-sm bg-[var(--violet)] text-white text-sm leading-relaxed">
                    {msg.content}
                  </div>
                </div>
              ) : (
                <div key={idx} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0 p-4 rounded-2xl rounded-tl-sm bg-[var(--bg-main)] border border-[var(--border-soft)]">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      {msg.intent ? (
                        <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-[var(--soft-blue)] text-blue-700 dark:text-blue-300">
                          {msg.intent}
                        </span>
                      ) : (
                        <span />
                      )}

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyAnswer(msg.content, idx)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                          title="Copy answer"
                        >
                          {copiedIdx === idx ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          {copiedIdx === idx ? "Copied" : "Copy"}
                        </button>

                        {idx === messages.length - 1 && (
                          <button
                            type="button"
                            onClick={() => handleRegenerate(idx)}
                            disabled={chatMutation.isPending}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--violet)] transition-colors cursor-pointer disabled:opacity-50"
                            title="Regenerate answer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Regenerate
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="prose-studymate text-[var(--text-primary)]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {msg.content}
                      </ReactMarkdown>
                    </div>

                    {msg.quiz?.questions && (
                      <div className="mt-4 p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-3">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {msg.quiz.title}
                        </p>
                        {msg.quiz.questions.map((q, qIdx) => (
                          <div key={qIdx} className="text-xs space-y-1">
                            <p className="font-medium text-[var(--text-primary)]">
                              {qIdx + 1}. {q.question}
                            </p>
                            <ul className="pl-4 list-disc text-[var(--text-secondary)]">
                              {q.options.map((opt, oIdx) => (
                                <li key={oIdx}>{opt}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}

                    <CitationList citations={msg.citations} />
                  </div>
                </div>
              )
            )
          )}

          {chatMutation.isPending && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center shrink-0">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <div className="px-4 py-3 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-sm text-[var(--text-secondary)]">
                Searching document &amp; thinking...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 border-t border-[var(--border-soft)] bg-[var(--bg-card)] flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question, request a summary, or ask for a quiz..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--violet)]/25 focus:border-[var(--violet)]"
          />
          <button
            type="submit"
            disabled={!input.trim() || chatMutation.isPending}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--violet)] hover:bg-[var(--violet-hover)] disabled:opacity-50 text-white transition-colors cursor-pointer shrink-0"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
