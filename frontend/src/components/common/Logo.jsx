import { Sparkles } from "lucide-react";

export default function Logo({ compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="w-9 h-9 rounded-xl bg-[var(--violet)] text-white flex items-center justify-center shadow-sm">
        <Sparkles className="w-4.5 h-4.5" />
      </div>
      {!compact && (
        <span className="text-[1.1rem] font-bold tracking-tight text-[var(--text-primary)]">
          StudyMate <span className="text-[var(--violet)]">AI</span>
        </span>
      )}
    </div>
  );
}
