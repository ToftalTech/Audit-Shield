import { useState } from "react";

/** Affiche un hash tronqué avec une action de copie complète — utile pour
 * l'inspection visuelle sans encombrer l'interface de 64 caractères. */
export function HashTag({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const isGenesis = /^0+$/.test(value);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // navigateur sans accès presse-papier : on ignore silencieusement
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      title={value}
      className="group inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-2 py-1 font-mono text-xs text-slate-700 hover:border-slate-400 dark:border-ink-600 dark:bg-ink-800 dark:text-slate-300 dark:hover:border-ink-500"
    >
      {label && <span className="text-slate-500">{label}</span>}
      <span>{isGenesis ? "genèse (0…0)" : `${value.slice(0, 10)}…${value.slice(-6)}`}</span>
      <span className="text-slate-500 group-hover:text-slate-700 dark:text-slate-600 dark:group-hover:text-slate-400">
        {copied ? "✓" : "⧉"}
      </span>
    </button>
  );
}
