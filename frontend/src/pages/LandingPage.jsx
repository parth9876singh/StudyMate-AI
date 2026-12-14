import { Link } from "react-router";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FileText,
  GraduationCap,
  HelpCircle,
  MessageSquareText,
  NotebookPen,
  Quote,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import Logo from "../components/common/Logo";
import ThemeToggle from "../components/common/ThemeToggle";
import { useAuthStore } from "../store/useAuthStore";

const features = [
  {
    icon: MessageSquareText,
    title: "AI Document Chat",
    description:
      "Ask complex questions about your lecture slides, textbooks, or research papers and get grounded answers with exact page citations.",
    bg: "bg-[var(--lavender-light)]",
    color: "text-[var(--violet)]",
  },
  {
    icon: BookOpen,
    title: "Smart Summaries",
    description:
      "Turn 60-page PDFs into structured study guides featuring an executive overview, core concepts, and exam-ready takeaways.",
    bg: "bg-[var(--soft-blue)]",
    color: "text-blue-600 dark:text-blue-400",
  },
  {
    icon: HelpCircle,
    title: "AI Quiz Generator",
    description:
      "Generate custom multiple-choice quizzes from any uploaded material, submit your answers, and review instant explanations.",
    bg: "bg-[var(--pale-mint)]",
    color: "text-emerald-600 dark:text-emerald-400",
  },
  {
    icon: NotebookPen,
    title: "Intelligent Notes",
    description:
      "Keep a Notion-inspired personal notebook linked directly to your study documents so insights and revision notes stay organized.",
    bg: "bg-[var(--warm-cream)]",
    color: "text-amber-600 dark:text-amber-400",
  },
  {
    icon: BarChart3,
    title: "Learning Analytics",
    description:
      "Track quiz scores over time, monitor active study sessions, and spot topics that need another review before exam day.",
    bg: "bg-[var(--lavender-light)]",
    color: "text-[var(--violet)]",
  },
];

const steps = [
  {
    step: "01",
    icon: UploadCloud,
    title: "Upload your documents",
    description:
      "Drop in PDF lecture notes, syllabi, or textbook chapters. StudyMate extracts, cleans, and indexes every page automatically.",
  },
  {
    step: "02",
    icon: MessageSquareText,
    title: "Ask AI questions",
    description:
      "Chat naturally with your material. Every response is retrieved from your document and backed by verifiable page references.",
  },
  {
    step: "03",
    icon: GraduationCap,
    title: "Learn with summaries and quizzes",
    description:
      "Review concise AI summaries, test yourself with generated MCQs, and track your mastery across every subject.",
  },
];

const benefits = [
  "Answers grounded strictly in your uploaded PDFs—with page numbers",
  "Built-in active recall with auto-graded MCQ quizzes and explanations",
  "Persistent conversation threads so you can pick up where you left off",
  "Calm, distraction-free workspace designed for long study sessions",
];

export default function LandingPage() {
  const { token } = useAuthStore();

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-soft)] bg-[var(--bg-card)]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[var(--text-secondary)]">
            <a
              href="#features"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              How it works
            </a>
            <a
              href="#about"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              About
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {token ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] text-white transition-colors shadow-xs"
              >
                Open Workspace
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] text-white transition-colors shadow-xs"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-24 bg-gradient-to-b from-[#F0EDFF]/70 via-[#E8F0FF]/45 to-[var(--bg-main)] dark:from-[#1B1830] dark:via-[#141726] dark:to-[var(--bg-main)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-soft)] text-xs font-medium text-[var(--violet)] shadow-xs mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Built for college students & lifelong learners
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.12] text-[var(--text-primary)]">
              Your Study Materials.{" "}
              <span className="text-[var(--violet)]">
                One Intelligent Learning Space.
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl mx-auto">
              Upload your lecture PDFs, textbooks, and research papers. StudyMate
              AI turns static pages into cited answers, crisp study summaries,
              and interactive practice quizzes—all in one calm workspace.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to={token ? "/dashboard" : "/register"}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] text-white shadow-sm transition-all"
              >
                Start Learning Free
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-[var(--bg-card)] border border-[var(--border-soft)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
              >
                Explore Features
              </a>
            </div>
          </div>

          {/* Product Workspace Mockup */}
          <div className="mt-14 max-w-5xl mx-auto rounded-[18px] border border-[var(--border-soft)] bg-[var(--bg-card)] shadow-[0_20px_50px_-20px_rgba(32,36,58,0.14)] overflow-hidden">
            {/* Mockup top bar */}
            <div className="px-5 py-3 border-b border-[var(--border-soft)] bg-[var(--bg-secondary)]/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                <span className="ml-3 text-xs font-medium text-[var(--text-secondary)]">
                  Neurobiology_Lecture_04_Synaptic_Plasticity.pdf • 28 pages
                </span>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-[var(--pale-mint)] text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Indexed & Ready
              </span>
            </div>

            {/* Mockup body */}
            <div className="grid md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--border-soft)]">
              {/* Left sidebar preview */}
              <div className="md:col-span-4 p-5 space-y-4 bg-[var(--bg-card)]">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Active Study Material
                </div>
                <div className="p-3.5 rounded-xl bg-[var(--lavender-light)] border border-[var(--violet)]/20">
                  <div className="flex items-start gap-3">
                    <FileText className="w-5 h-5 text-[var(--violet)] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Synaptic Plasticity & LTP
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        28 pages • 42 vector chunks
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-[var(--soft-blue)]">
                    <p className="text-xs text-[var(--text-secondary)]">
                      Quiz Score
                    </p>
                    <p className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
                      92%
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--warm-cream)]">
                    <p className="text-xs text-[var(--text-secondary)]">
                      Study Notes
                    </p>
                    <p className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
                      6 saved
                    </p>
                  </div>
                </div>
              </div>

              {/* Right AI chat preview */}
              <div className="md:col-span-8 p-5 sm:p-6 space-y-4 bg-[var(--bg-main)]/50">
                <div className="flex justify-end">
                  <div className="max-w-md px-4 py-2.5 rounded-2xl rounded-tr-sm bg-[var(--violet)] text-white text-sm">
                    How do NMDA receptors trigger Long-Term Potentiation (LTP)?
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="space-y-3 flex-1">
                    <div className="p-4 rounded-2xl rounded-tl-sm bg-[var(--bg-card)] border border-[var(--border-soft)] text-sm text-[var(--text-primary)] leading-relaxed">
                      NMDA receptors act as coincidence detectors: they require
                      both <strong>presynaptic glutamate binding</strong> and{" "}
                      <strong>postsynaptic depolarization</strong> to expel the
                      Mg²⁺ block, allowing Ca²⁺ influx that activates CaMKII
                      (Page 12, Page 14).
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--lavender-light)] text-[var(--violet)]">
                        <Quote className="w-3 h-3" />
                        Page 12 • Chunk 18
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--soft-blue)] text-blue-700 dark:text-blue-300">
                        <Quote className="w-3 h-3" />
                        Page 14 • Chunk 21
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--violet)]">
            Features
          </span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight">
            Everything you need to master dense course material
          </h2>
          <p className="mt-3 text-[var(--text-secondary)]">
            Designed around how students actually read, revise, and test
            themselves before exams.
          </p>
        </div>

        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] hover:border-[var(--violet)]/40 transition-colors"
              >
                <div
                  className={`w-11 h-11 rounded-xl ${feature.bg} ${feature.color} flex items-center justify-center mb-4`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="py-20 bg-[var(--bg-secondary)]/65 border-y border-[var(--border-soft)]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--violet)]">
              How It Works
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight">
              From raw PDF to exam readiness in three steps
            </h2>
          </div>

          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {steps.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)]"
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-11 h-11 rounded-xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
                      Step {item.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits / About Section */}
      <section id="about" className="py-20 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--violet)]">
              Why StudyMate AI
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight">
              Built for accuracy, active recall, and calm focus
            </h2>
            <p className="mt-4 text-[var(--text-secondary)] leading-relaxed">
              Generic chatbots guess from memory. StudyMate AI retrieves
              relevant passages from your own PDFs using vector search, shows
              you the exact page number, and helps you retain what you read
              through structured summaries and quizzes.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-3">
            {benefits.map((benefit) => (
              <div
                key={benefit}
                className="flex items-start gap-3 p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)]"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  {benefit}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="px-4 sm:px-6 pb-20">
        <div className="max-w-5xl mx-auto rounded-[20px] p-8 sm:p-12 bg-[var(--lavender-light)] border border-[var(--violet)]/20 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Ready to study smarter this semester?
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[var(--text-secondary)] max-w-xl mx-auto">
            Create your free StudyMate AI workspace, upload your first PDF, and
            turn hours of reading into focused learning.
          </p>
          <div className="mt-7 flex justify-center">
            <Link
              to={token ? "/dashboard" : "/register"}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] text-white shadow-sm transition-colors"
            >
              Start Learning Free
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border-soft)] bg-[var(--bg-card)] py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Logo />
            <span className="text-xs text-[var(--text-muted)]">
              © {new Date().getFullYear()} StudyMate AI. Intelligent Document
              Learning Assistant.
            </span>
          </div>

          <div className="flex items-center gap-6 text-sm text-[var(--text-secondary)]">
            <a
              href="#features"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              How it works
            </a>
            <Link
              to="/login"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              Login
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
