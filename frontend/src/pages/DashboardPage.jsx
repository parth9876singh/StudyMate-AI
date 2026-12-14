import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Award,
  BookOpen,
  FileText,
  HelpCircle,
  MessageSquareText,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../lib/api";
import { useAuthStore } from "../store/useAuthStore";

export default function DashboardPage() {
  const { user } = useAuthStore();

  const { data: docsData } = useQuery({
    queryKey: ["documents"],
    queryFn: async () => (await api.get("/documents")).data,
  });

  const { data: quizzesData } = useQuery({
    queryKey: ["quizzes"],
    queryFn: async () => (await api.get("/quizzes")).data,
  });

  const { data: chatsData } = useQuery({
    queryKey: ["conversations"],
    queryFn: async () => (await api.get("/chat")).data,
  });

  const documents = docsData?.documents || [];
  const quizzes = quizzesData?.quizzes || [];
  const conversations = chatsData?.conversations || [];

  const scoredQuizzes = quizzes.filter((q) => q.latestScore !== null);
  const avgScore =
    scoredQuizzes.length > 0
      ? Math.round(
          scoredQuizzes.reduce((acc, q) => acc + q.latestScore, 0) /
            scoredQuizzes.length
        )
      : null;

  const chartData = scoredQuizzes
    .slice(0, 8)
    .reverse()
    .map((q, idx) => ({
      name: q.title.length > 14 ? `${q.title.slice(0, 14)}…` : q.title,
      score: q.latestScore,
      attempt: idx + 1,
    }));

  const stats = [
    {
      label: "Documents Indexed",
      value: documents.length,
      icon: FileText,
      bg: "bg-[var(--lavender-light)]",
      color: "text-[var(--violet)]",
    },
    {
      label: "Study Quizzes",
      value: quizzes.length,
      icon: HelpCircle,
      bg: "bg-[var(--soft-blue)]",
      color: "text-blue-600 dark:text-blue-400",
    },
    {
      label: "Average Score",
      value: avgScore !== null ? `${avgScore}%` : "—",
      icon: Award,
      bg: "bg-[var(--pale-mint)]",
      color: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "AI Study Threads",
      value: conversations.length,
      icon: MessageSquareText,
      bg: "bg-[var(--warm-cream)]",
      color: "text-amber-600 dark:text-amber-400",
    },
  ];

  const firstName = user?.name?.split(" ")[0] || "Student";

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Your study materials, AI summaries, and quiz progress at a glance.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/documents"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] text-white shadow-xs transition-colors"
          >
            <UploadCloud className="w-4 h-4" />
            Upload PDF
          </Link>
          <Link
            to="/chat"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[var(--bg-card)] border border-[var(--border-soft)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
          >
            <Sparkles className="w-4 h-4 text-[var(--violet)]" />
            Ask AI
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {stat.label}
                </span>
                <div
                  className={`w-9 h-9 rounded-xl ${stat.bg} ${stat.color} flex items-center justify-center`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-[var(--text-primary)]">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Main Grid: Recent Documents + Quiz Performance */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Recent Documents */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Recent Study Materials
            </h2>
            <Link
              to="/documents"
              className="text-xs font-semibold text-[var(--violet)] hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {documents.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center mb-3">
                <BookOpen className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No documents uploaded yet
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs">
                Upload your first PDF lecture or textbook chapter to start
                chatting and generating quizzes.
              </p>
              <Link
                to="/documents"
                className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--violet)] text-white hover:bg-[var(--violet-hover)] transition-colors"
              >
                Upload a PDF
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-soft)]">
              {documents.slice(0, 5).map((doc) => (
                <div
                  key={doc.id}
                  className="py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <Link
                        to={`/documents/${doc.id}`}
                        className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--violet)] truncate block"
                      >
                        {doc.title}
                      </Link>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {doc.totalPages} pages • {doc.chunkCount || 0} chunks
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/chat?documentId=${doc.id}`}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-secondary)] hover:bg-[var(--lavender-light)] hover:text-[var(--violet)] text-[var(--text-secondary)] transition-colors"
                    >
                      Chat
                    </Link>
                    <Link
                      to={`/documents/${doc.id}`}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-secondary)] hover:bg-[var(--soft-blue)] text-[var(--text-secondary)] transition-colors"
                    >
                      Summary
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quiz Score Trend */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Quiz Performance
            </h2>
            <Link
              to="/analytics"
              className="text-xs font-semibold text-[var(--violet)] hover:underline inline-flex items-center gap-1"
            >
              Details <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {chartData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[var(--pale-mint)] text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                <Award className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No quiz attempts yet
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs">
                Generate a 5-question MCQ quiz from any uploaded PDF to track
                your recall score.
              </p>
              <Link
                to="/quizzes"
                className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-secondary)] hover:bg-[var(--lavender-light)] hover:text-[var(--violet)] text-[var(--text-primary)] transition-colors"
              >
                Go to Quizzes
              </Link>
            </div>
          ) : (
            <div className="h-56 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7465E8" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#7465E8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border-soft)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-card)",
                      borderColor: "var(--border-soft)",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#7465E8"
                    strokeWidth={2.2}
                    fill="url(#scoreFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
