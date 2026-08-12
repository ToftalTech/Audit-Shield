interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  accent?: "default" | "good" | "bad";
}

const accentClasses: Record<NonNullable<StatCardProps["accent"]>, string> = {
  default: "text-slate-100",
  good: "text-emerald-400",
  bad: "text-rose-400",
};

export function StatCard({ label, value, hint, accent = "default" }: StatCardProps) {
  return (
    <div className="rounded-lg border border-ink-700 bg-ink-900 p-4">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-semibold ${accentClasses[accent]}`}>{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}
