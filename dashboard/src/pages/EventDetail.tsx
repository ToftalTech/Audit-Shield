import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchEvent, verifyEvent } from "../api/client";
import { ActionBadge } from "../components/ActionBadge";
import { HashTag } from "../components/HashTag";
import { JsonDiff } from "../components/JsonDiff";
import { LedgerEvent, SingleVerifyResult } from "../api/types";

export function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<LedgerEvent | null>(null);
  const [check, setCheck] = useState<SingleVerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchEvent(id)
      .then(setEvent)
      .catch((err) => setError(err instanceof Error ? err.message : "Erreur de chargement."));
  }, [id]);

  async function runCheck() {
    if (!id) return;
    setChecking(true);
    try {
      setCheck(await verifyEvent(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de vérification.");
    } finally {
      setChecking(false);
    }
  }

  if (error)
    return <div className="mx-auto max-w-4xl px-6 py-8 text-sm text-rose-600 dark:text-rose-400">{error}</div>;
  if (!event) return <div className="mx-auto max-w-4xl px-6 py-8 text-sm text-slate-500">Chargement…</div>;

  const label = (event.metadata as { label?: string } | null)?.label ?? event.recordId;

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <Link to="/events" className="text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-300">
        ← Retour au registre
      </Link>

      <div className="mt-3 mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{label}</h1>
          <p className="mt-1 font-mono text-sm text-slate-500">
            {event.model} · recordId {event.recordId}
          </p>
        </div>
        <ActionBadge action={event.action} />
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-white p-4 text-sm dark:border-ink-700 dark:bg-ink-900 md:grid-cols-4">
        <Field label="Séquence" value={`#${event.sequence}`} />
        <Field label="Source" value={event.sourceName} />
        <Field label="Utilisateur" value={event.user} />
        <Field
          label="Survenu le"
          value={new Date(event.occurredAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "medium" })}
        />
      </div>

      <div className="mb-6 rounded-lg border border-slate-200 bg-white p-4 dark:border-ink-700 dark:bg-ink-900">
        <h2 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Changement de données</h2>
        <JsonDiff oldValue={event.oldValue} newValue={event.newValue} />
      </div>

      <div className="mb-6 rounded-lg border border-slate-200 bg-white p-4 dark:border-ink-700 dark:bg-ink-900">
        <h2 className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">Preuve cryptographique</h2>
        <div className="flex flex-wrap items-center gap-3">
          <HashTag label="hash précédent" value={event.prevHash} />
          <span className="text-slate-400 dark:text-slate-600">→</span>
          <HashTag label="hash de cet événement" value={event.hash} />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={runCheck}
            disabled={checking}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-ink-600 dark:text-slate-300 dark:hover:bg-ink-800"
          >
            {checking ? "Vérification…" : "Vérifier cet événement"}
          </button>
          {check && (
            <span className={`text-sm ${check.valid ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
              {check.valid ? "✓ Hash conforme au contenu enregistré" : "✕ Hash incohérent — contenu altéré"}
            </span>
          )}
        </div>
      </div>

      <Link
        to={`/records/${encodeURIComponent(event.model)}/${encodeURIComponent(event.recordId)}`}
        className="text-sm text-sky-600 hover:text-sky-700 hover:underline dark:text-sky-400 dark:hover:text-sky-300"
      >
        Voir l'historique complet de cet enregistrement →
      </Link>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-0.5 text-slate-700 dark:text-slate-200">{value}</div>
    </div>
  );
}
