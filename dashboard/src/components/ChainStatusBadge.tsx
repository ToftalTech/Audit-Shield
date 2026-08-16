import { VerifyResult } from "../api/types";

export function ChainStatusBadge({ result }: { result: VerifyResult | null }) {
  if (!result) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-sm text-slate-500 dark:border-ink-600 dark:bg-ink-800 dark:text-slate-400">
        Non vérifiée
      </span>
    );
  }

  if (result.valid) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-400">
        ✓ Chaîne intègre
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-400">
      ✕ Chaîne compromise
    </span>
  );
}
