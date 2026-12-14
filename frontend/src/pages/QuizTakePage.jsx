import { useState } from "react";
import { Link, useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import api from "../lib/api";

export default function QuizTakePage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [submissionResult, setSubmissionResult] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["quiz", id],
    queryFn: async () => (await api.get(`/quizzes/${id}`)).data,
  });

  const submitMutation = useMutation({
    mutationFn: async (answersArray) => {
      const { data: res } = await api.post(`/quizzes/${id}/submit`, {
        answers: answersArray,
      });
      return res;
    },
    onSuccess: (res) => {
      setSubmissionResult(res);
      toast.success(`Quiz scored: ${res.percentage}%`);
      queryClient.invalidateQueries({ queryKey: ["quizzes"] });
      queryClient.invalidateQueries({ queryKey: ["quiz", id] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to submit quiz");
    },
  });

  if (isLoading) {
    return (
      <div className="p-16 flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
        <Loader2 className="w-4 h-4 animate-spin text-[var(--violet)]" />
        Loading quiz...
      </div>
    );
  }

  const quiz = data?.quiz;
  if (!quiz) {
    return (
      <div className="p-12 text-center rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)]">
        <p className="font-semibold">Quiz not found</p>
        <Link
          to="/quizzes"
          className="mt-3 inline-block text-sm text-[var(--violet)] font-semibold hover:underline"
        >
          Back to Quizzes
        </Link>
      </div>
    );
  }

  const answeredCount = Object.keys(selectedAnswers).length;
  const allAnswered = answeredCount === quiz.questions.length;
  const activeQuestion = quiz.questions[currentIndex];
  const progressPercent = Math.round(
    ((currentIndex + 1) / quiz.questions.length) * 100
  );

  const handleSubmit = () => {
    const ordered = quiz.questions.map((q) => selectedAnswers[q.index] || "");
    submitMutation.mutate(ordered);
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setSubmissionResult(null);
    setCurrentIndex(0);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        to="/quizzes"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Quizzes
      </Link>

      {/* Header + Progress Indicator */}
      <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
              {quiz.title}
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {quiz.questionCount} multiple-choice questions
            </p>
          </div>

          {!submissionResult && (
            <span className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--lavender-light)] text-[var(--violet)] self-start sm:self-auto">
              Question {currentIndex + 1} of {quiz.questionCount} (
              {answeredCount} answered)
            </span>
          )}
        </div>

        {!submissionResult && (
          <div className="w-full h-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
            <div
              className="h-full bg-[var(--violet)] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}
      </div>

      {/* Score Banner + Full Review after Submission */}
      {submissionResult ? (
        <>
          <div className="p-6 rounded-2xl bg-[var(--lavender-light)] border border-[var(--violet)]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[var(--violet)] text-white flex items-center justify-center">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="text-lg font-bold text-[var(--text-primary)]">
                  Score: {submissionResult.score} /{" "}
                  {submissionResult.totalQuestions} (
                  {submissionResult.percentage}%)
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Review each question, correct answer, and explanation below.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-card)] border border-[var(--border-soft)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retake Quiz
            </button>
          </div>

          <div className="space-y-4">
            {quiz.questions.map((q) => {
              const resultItem = submissionResult.results.find(
                (r) => r.index === q.index
              );

              return (
                <div
                  key={q.index}
                  className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-4"
                >
                  <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                    {q.index + 1}. {q.question}
                  </p>

                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const isSelected = selectedAnswers[q.index] === opt;
                      const isCorrectOption =
                        opt.trim().toLowerCase() ===
                        resultItem.correctAnswer.trim().toLowerCase();
                      const isWrongSelected =
                        isSelected && !resultItem.isCorrect;

                      let optionStyle =
                        "border-[var(--border-soft)] bg-[var(--bg-main)]/50";
                      if (isCorrectOption) {
                        optionStyle =
                          "border-emerald-500 bg-[var(--pale-mint)] text-emerald-900 dark:text-emerald-200";
                      } else if (isWrongSelected) {
                        optionStyle =
                          "border-rose-500 bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-200";
                      }

                      return (
                        <div
                          key={opt}
                          className={`w-full px-4 py-3 rounded-xl border text-sm flex items-center justify-between gap-3 ${optionStyle}`}
                        >
                          <span>{opt}</span>
                          {isCorrectOption && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                          {isWrongSelected && (
                            <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {resultItem?.explanation && (
                    <div className="p-3.5 rounded-xl bg-[var(--bg-secondary)]/70 text-xs text-[var(--text-secondary)] leading-relaxed">
                      <strong className="text-[var(--text-primary)]">
                        Explanation:
                      </strong>{" "}
                      {resultItem.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* Step-by-Step Interactive Question Card */
        activeQuestion && (
          <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-5">
            <p className="text-base sm:text-lg font-semibold text-[var(--text-primary)]">
              {activeQuestion.index + 1}. {activeQuestion.question}
            </p>

            <div className="space-y-2.5">
              {activeQuestion.options.map((opt) => {
                const isSelected =
                  selectedAnswers[activeQuestion.index] === opt;

                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setSelectedAnswers((prev) => ({
                        ...prev,
                        [activeQuestion.index]: opt,
                      }))
                    }
                    className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm transition-colors cursor-pointer ${
                      isSelected
                        ? "border-[var(--violet)] bg-[var(--lavender-light)] text-[var(--text-primary)] font-medium"
                        : "border-[var(--border-soft)] bg-[var(--bg-main)]/50 hover:border-[var(--violet)]/50"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {/* Previous / Next / Submit Controls */}
            <div className="pt-4 border-t border-[var(--border-soft)] flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => prev - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--lavender-light)] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Previous
              </button>

              {currentIndex < quiz.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => prev + 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] text-white transition-colors cursor-pointer"
                >
                  Next
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!allAnswered || submitMutation.isPending}
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] disabled:opacity-50 text-white transition-colors cursor-pointer"
                >
                  {submitMutation.isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Grading...
                    </>
                  ) : (
                    "Submit Quiz"
                  )}
                </button>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
