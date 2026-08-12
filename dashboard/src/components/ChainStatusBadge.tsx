import { VerifyResult } from "../api/types";

export function ChainStatusBadge({ result }: { result: VerifyResult | null }) {
  if (!result) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-ink-600 bg-ink-800 px-3 py-1 text-sm text-slate-400">
        Non vérifiée
      </span>
    );
  }

  if (result.valid) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-emerald-800 bg-emerald-950 px-3 py-1 text-sm text-emerald-400">
        ✓ Chaîne intègre
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-rose-800 bg-rose-950 px-3 py-1 text-sm text-rose-400">
      ✕ Chaîne compromise
    </span>
  );
}
