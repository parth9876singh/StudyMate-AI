import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import Logo from "../components/common/Logo";
import ThemeToggle from "../components/common/ThemeToggle";
import { useAuthStore } from "../store/useAuthStore";

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name cannot exceed 80 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register: registerUser, isLoading } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values) => {
    try {
      await registerUser(values);
      toast.success("Account created! Welcome to StudyMate AI.");
      navigate("/dashboard");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not create your account"
      );
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col justify-between bg-gradient-to-br from-[#F0EDFF] via-[#F8F9FC] to-[#DDF5E8]/60 dark:from-[#161428] dark:via-[#0F111A] dark:to-[#10201C] p-4 sm:p-6">
      <div className="pointer-events-none absolute -top-28 -right-24 w-80 h-80 rounded-full bg-[var(--lavender)]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -left-24 w-96 h-96 rounded-full bg-emerald-200/35 dark:bg-emerald-500/10 blur-3xl" />

      <div className="relative z-10 max-w-6xl w-full mx-auto flex items-center justify-between">
        <Link to="/">
          <Logo />
        </Link>
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-md mx-auto my-8">
        <div className="rounded-[20px] p-7 sm:p-8 bg-white/75 dark:bg-[#161925]/80 backdrop-blur-xl border border-white/70 dark:border-white/10 shadow-[0_20px_50px_-20px_rgba(32,36,58,0.16)]">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">
              Create your study space
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Start turning your PDFs into summaries, quizzes, and cited answers.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                Full name
              </label>
              <input
                type="text"
                placeholder="Alex Rivera"
                {...register("name")}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-soft)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--violet)]/30 focus:border-[var(--violet)] transition-all"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-rose-500">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                Email address
              </label>
              <input
                type="email"
                placeholder="alex@university.edu"
                {...register("email")}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-soft)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--violet)]/30 focus:border-[var(--violet)] transition-all"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-500">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 6 characters"
                  {...register("password")}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[var(--bg-card)] border border-[var(--border-soft)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--violet)]/30 focus:border-[var(--violet)] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-rose-500">
                  {errors.password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] disabled:opacity-60 text-white transition-colors cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Start Learning Free
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-[var(--violet)] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>

      <div className="relative z-10 text-center text-xs text-[var(--text-muted)]">
        StudyMate AI — Intelligent Document Learning Assistant
      </div>
    </div>
  );
}
