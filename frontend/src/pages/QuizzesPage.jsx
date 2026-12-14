import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Award,
  HelpCircle,
  Loader2,
  Sparkles,
} from "lucide-react";
import api from "../lib/api";

export default function QuizzesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const initialDocId = searchParams.get("documentId") || "";

  const [documentId, setDocumentId] = useState(initialDocId);
  const [numQuestions, setNumQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState("medium");
  const [topic, setTopic] = useState("");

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

  const { data: quizzesData, isLoading } = useQuery({
    queryKey: ["quizzes"],
    queryFn: async () => (await api.get("/quizzes")).data,
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/quizzes/generate", {
        documentId,
        numQuestions: Number(numQuestions),
        difficulty,
        ...(topic.trim() ? { topic: topic.trim() } : {}),
      });
      return data;
    },
    onSuccess: (data) => {
      toast.success("Quiz generated!");
      queryClient.invalidateQueries({ queryKey: ["quizzes"] });
      navigate(`/quizzes/${data.quiz.id}`);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Could not generate quiz");
    },
  });

  const quizzes = quizzesData?.quizzes || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Quiz Generator
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Generate custom multiple-choice quizzes by topic and difficulty from
          your uploaded PDFs.
        </p>
      </div>

      {/* Generator Card */}
      <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <Sparkles className="w-4 h-4 text-[var(--violet)]" />
          Configure New Quiz
        </div>

        {readyDocs.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            Upload a PDF in{" "}
            <Link to="/documents" className="text-[var(--violet)] font-semibold">
              Documents
            </Link>{" "}
            first to generate quizzes.
          </p>
        ) : (
          <div className="grid sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Study Document
              </label>
              <select
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--violet)]"
              >
                {readyDocs.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--violet)]"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Questions
              </label>
              <select
                value={numQuestions}
                onChange={(e) => setNumQuestions(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--violet)]"
              >
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={15}>15</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Topic (optional)
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Chapter 2"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--violet)]"
              />
            </div>

            <div className="sm:col-span-2 flex items-end">
              <button
                type="button"
                onClick={() => generateMutation.mutate()}
                disabled={generateMutation.isPending || !documentId}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] disabled:opacity-60 text-white transition-colors cursor-pointer"
              >
                {generateMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Generate"
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Saved Quizzes List */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-soft)] flex items-center justify-between">
          <h2 className="text-base font-semibold">Your Generated Quizzes</h2>
          <span className="text-xs text-[var(--text-secondary)]">
            {quizzes.length} total
          </span>
        </div>

        {isLoading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--violet)]" />
            Loading quizzes...
          </div>
        ) : quizzes.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No quizzes created yet
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Use the generator above to create your first MCQ practice test.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-soft)]">
            {quizzes.map((quiz) => (
              <div
                key={quiz.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--bg-main)]/60 transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[var(--soft-blue)] text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <HelpCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {quiz.title}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {quiz.questionCount} questions • {quiz.attemptsCount}{" "}
                      {quiz.attemptsCount === 1 ? "attempt" : "attempts"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {quiz.latestScore !== null && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--pale-mint)] text-emerald-700 dark:text-emerald-300">
                      <Award className="w-3.5 h-3.5" />
                      {quiz.latestScore}%
                    </span>
                  )}
                  <Link
                    to={`/quizzes/${quiz.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] text-white transition-colors"
                  >
                    {quiz.attemptsCount > 0 ? "Retake" : "Take Quiz"}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
