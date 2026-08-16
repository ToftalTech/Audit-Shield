import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchStats, verifyChain } from "../api/client";
import { ChainStatusBadge } from "../components/ChainStatusBadge";
import { StatCard } from "../components/StatCard";
import { Stats, VerifyResult } from "../api/types";

export function Overview() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchStats(), verifyChain()])
      .then(([s, v]) => {
        setStats(s);
        setVerifyResult(v);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Erreur de chargement."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Vue d'ensemble</h1>
          <p className="text-sm text-slate-500">
            Registre d'audit indépendant, chaîné cryptographiquement.
          </p>
        </div>
        <ChainStatusBadge result={verifyResult} />
      </div>

      {error && <p className="mb-4 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      {loading && <p className="text-sm text-slate-500">Chargement…</p>}

      {stats && (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard label="Événements enregistrés" value={stats.totalEvents} />
            <StatCard label="Sources connectées" value={stats.totalSources} />
            <StatCard
              label="Dernier événement"
              value={
                stats.lastEventAt
                  ? new Date(stats.lastEventAt).toLocaleString("fr-FR", { timeStyle: "short", dateStyle: "short" })
                  : "—"
              }
            />
            <StatCard
              label="Intégrité de la chaîne"
              value={verifyResult?.valid ? "Intacte" : "Compromise"}
              accent={verifyResult?.valid ? "good" : "bad"}
            />
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <BreakdownCard title="Par modèle" data={stats.eventsByModel} />
            <BreakdownCard title="Par type d'action" data={stats.eventsByAction} />
          </div>

          <div className="mt-8 flex gap-3">
            <Link
              to="/events"
              className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500"
            >
              Parcourir les événements
            </Link>
            <Link
              to="/verify"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:border-ink-600 dark:text-slate-300 dark:hover:bg-ink-800"
            >
              Vérifier l'intégrité en détail
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

function BreakdownCard({ title, data }: { title: string; data: Record<string, number> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-ink-700 dark:bg-ink-900">
      <h2 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">{title}</h2>
      {entries.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune donnée.</p>
      ) : (
        <ul className="space-y-2">
          {entries.map(([key, count]) => (
            <li key={key} className="flex items-center justify-between text-sm">
              <span className="font-mono text-slate-600 dark:text-slate-400">{key}</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
