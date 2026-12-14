import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  NotebookPen,
  Sparkles,
  Trophy,
} from "lucide-react";
import api from "../lib/api";

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function AnalyticsPage() {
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

  const { data: notesData } = useQuery({
    queryKey: ["notes"],
    queryFn: async () => (await api.get("/notes")).data,
  });

  const documents = docsData?.documents || [];
  const quizzes = quizzesData?.quizzes || [];
  const conversations = chatsData?.conversations || [];
  const notes = notesData?.notes || [];

  const totalPages = documents.reduce(
    (sum, doc) => sum + (doc.totalPages || 0),
    0
  );
  const scoredQuizzes = quizzes.filter((q) => q.latestScore !== null);
  const avgScore =
    scoredQuizzes.length > 0
      ? Math.round(
          scoredQuizzes.reduce((sum, q) => sum + q.latestScore, 0) /
            scoredQuizzes.length
        )
      : null;

  // Real activity count per weekday from persisted MongoDB timestamps
  const dayCounts = WEEK_DAYS.map((day) => ({ day, activities: 0 }));
  const recordActivity = (dateStr) => {
    if (!dateStr) return;
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return;
    const jsDay = d.getDay();
    const idx = jsDay === 0 ? 6 : jsDay - 1;
    dayCounts[idx].activities += 1;
  };
  documents.forEach((doc) => recordActivity(doc.createdAt));
  quizzes.forEach((q) => recordActivity(q.createdAt));
  conversations.forEach((c) => recordActivity(c.updatedAt));
  notes.forEach((n) => recordActivity(n.updatedAt));

  const activeDaysCount = dayCounts.filter((d) => d.activities > 0).length;

  const quizChartData = scoredQuizzes.map((q) => ({
    name: q.title.length > 14 ? `${q.title.slice(0, 14)}…` : q.title,
    score: q.latestScore,
  }));

  const subjectProgress = documents.slice(0, 5).map((doc) => {
    const docQuizzes = quizzes.filter((q) => q.documentId === doc.id);
    const completed = docQuizzes.filter((q) => q.latestScore !== null);
    const docAvg =
      completed.length > 0
        ? Math.round(
            completed.reduce((s, q) => s + q.latestScore, 0) / completed.length
          )
        : null;

    return {
      id: doc.id,
      title: doc.title,
      score: docAvg,
      pages: doc.totalPages || 0,
      quizCount: completed.length,
    };
  });

  const achievements = [
    {
      title: "First Document Indexed",
      unlocked: documents.length >= 1,
      bg: "bg-[var(--lavender-light)]",
      color: "text-[var(--violet)]",
    },
    {
      title: "Quiz Challenger",
      unlocked: scoredQuizzes.length >= 1,
      bg: "bg-[var(--soft-blue)]",
      color: "text-blue-600 dark:text-blue-400",
    },
    {
      title: "High Achiever (80%+)",
      unlocked: scoredQuizzes.some((q) => q.latestScore >= 80),
      bg: "bg-[var(--pale-mint)]",
      color: "text-emerald-600 dark:text-emerald-400",
    },
    {
      title: "Dedicated Note-Taker",
      unlocked: notes.length >= 1,
      bg: "bg-[var(--warm-cream)]",
      color: "text-amber-600 dark:text-amber-400",
    },
  ];

  const summaryCards = [
    {
      label: "Pages Indexed",
      value: totalPages,
      icon: BookOpen,
      bg: "bg-[var(--lavender-light)]",
      color: "text-[var(--violet)]",
    },
    {
      label: "Documents Studied",
      value: documents.length,
      icon: BookOpen,
      bg: "bg-[var(--soft-blue)]",
      color: "text-blue-600 dark:text-blue-400",
    },
    {
      label: "Quizzes Completed",
      value: scoredQuizzes.length,
      icon: CheckCircle2,
      bg: "bg-[var(--pale-mint)]",
      color: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Average Quiz Score",
      value: avgScore !== null ? `${avgScore}%` : "—",
      icon: Award,
      bg: "bg-[var(--warm-cream)]",
      color: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Saved Notes",
      value: notes.length,
      icon: NotebookPen,
      bg: "bg-[var(--lavender-light)]",
      color: "text-[var(--violet)]",
    },
    {
      label: "Active Days",
      value: `${activeDaysCount}d`,
      icon: Flame,
      bg: "bg-rose-100 dark:bg-rose-500/15",
      color: "text-rose-600 dark:text-rose-400",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          My Progress
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Live learning metrics calculated from your uploaded documents,
          quizzes, notes, and AI study sessions.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {card.label}
                </span>
                <div
                  className={`w-8 h-8 rounded-xl ${card.bg} ${card.color} flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold">{card.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)]">
          <h2 className="text-base font-semibold mb-4">
            Weekly Study Activity (actions)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dayCounts}>
                <defs>
                  <linearGradient id="weeklyFill" x1="0" y1="0" x2="0" y2="1">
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
                  dataKey="day"
                  tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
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
                  dataKey="activities"
                  stroke="#7465E8"
                  strokeWidth={2.2}
                  fill="url(#weeklyFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)]">
          <h2 className="text-base font-semibold mb-4">
            Quiz Performance (%)
          </h2>
          {quizChartData.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] py-20 text-center">
              Complete a quiz to visualize your scores here.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={quizChartData}>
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
                  <Bar dataKey="score" fill="#A78BFA" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)]">
          <h2 className="text-base font-semibold mb-4">
            Document Quiz Mastery
          </h2>
          {subjectProgress.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] py-8 text-center">
              Upload documents to track quiz mastery.
            </p>
          ) : (
            <div className="space-y-4">
              {subjectProgress.map((item) => (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)] truncate">
                      {item.title}
                    </span>
                    <span className="text-[var(--text-secondary)] shrink-0 ml-2">
                      {item.score !== null
                        ? `${item.score}% avg (${item.quizCount} quiz)`
                        : "No quiz attempts yet"}{" "}
                      • {item.pages} pages
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--violet)] transition-all"
                      style={{ width: `${item.score ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)]">
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="w-4 h-4 text-[var(--violet)]" />
            <h2 className="text-base font-semibold">Achievements</h2>
          </div>

          <div className="space-y-2.5">
            {achievements.map((ach) => (
              <div
                key={ach.title}
                className={`p-3 rounded-xl border border-[var(--border-soft)] flex items-center justify-between ${
                  ach.unlocked ? "opacity-100" : "opacity-45"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg ${ach.bg} ${ach.color} flex items-center justify-center`}
                  >
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {ach.title}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {ach.unlocked ? "Unlocked" : "Locked"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
