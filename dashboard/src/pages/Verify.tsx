import { useState } from "react";
import { Link } from "react-router-dom";
import { verifyChain } from "../api/client";
import { ChainStatusBadge } from "../components/ChainStatusBadge";
import { VerifyResult } from "../api/types";

export function Verify() {
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runVerify() {
    setLoading(true);
    setError(null);
    try {
      setResult(await verifyChain());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de vérification.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <h1 className="mb-1 text-xl font-semibold text-slate-900 dark:text-slate-100">Vérification d'intégrité</h1>
      <p className="mb-6 text-sm text-slate-500">
        Recalcule l'intégralité de la chaîne de hash à partir du contenu brut du registre — relu
        depuis le disque à chaque vérification, indépendamment de tout cache applicatif.
      </p>

      <div className="rounded-lg border border-slate-200 bg-white p-6 dark:border-ink-700 dark:bg-ink-900">
        <div className="mb-4 flex items-center justify-between">
          <ChainStatusBadge result={result} />
          <button
            onClick={runVerify}
            disabled={loading}
            className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-50"
          >
            {loading ? "Vérification en cours…" : "Lancer la vérification"}
          </button>
        </div>

        {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

        {result && (
          <div className="space-y-3 text-sm">
            <p className="text-slate-600 dark:text-slate-400">
              {result.eventsChecked} événement{result.eventsChecked > 1 ? "s" : ""} vérifié
              {result.eventsChecked > 1 ? "s" : ""} — {new Date(result.verifiedAt).toLocaleString("fr-FR")}
            </p>
            {!result.valid && result.brokenAt && (
              <div className="rounded-md border border-rose-200 bg-rose-50 p-4 dark:border-rose-800 dark:bg-rose-950/50">
                <p className="font-medium text-rose-700 dark:text-rose-400">
                  Rupture de la chaîne à l'événement #{result.brokenAt.sequence}
                </p>
                <p className="mt-1 text-rose-700/80 dark:text-rose-300">{result.brokenAt.reason}</p>
                <Link
                  to={`/events/${result.brokenAt.id}`}
                  className="mt-2 inline-block text-sky-600 hover:underline dark:text-sky-400"
                >
                  Examiner l'événement concerné →
                </Link>
              </div>
            )}
            {result.valid && (
              <p className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400">
                Chaque hash correspond au contenu enregistré, et chaque hash précédent correspond
                bien au hash de l'événement qui le précède. Aucune altération détectée.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
