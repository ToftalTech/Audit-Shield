import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchRecordHistory } from "../api/client";
import { ActionBadge } from "../components/ActionBadge";
import { HashTag } from "../components/HashTag";
import { LedgerEvent } from "../api/types";

export function RecordHistory() {
  const { model, recordId } = useParams<{ model: string; recordId: string }>();
  const [events, setEvents] = useState<LedgerEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!model || !recordId) return;
    fetchRecordHistory(model, recordId)
      .then((res) => setEvents(res.events))
      .catch((err) => setError(err instanceof Error ? err.message : "Erreur de chargement."))
      .finally(() => setLoading(false));
  }, [model, recordId]);

  const label = (events[0]?.metadata as { label?: string } | null)?.label ?? recordId;

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <Link to="/events" className="text-sm text-slate-500 hover:text-slate-300">
        ← Retour au registre
      </Link>

      <h1 className="mt-3 mb-1 text-xl font-semibold text-slate-100">Historique — {label}</h1>
      <p className="mb-6 font-mono text-sm text-slate-500">
        {model} · recordId {recordId}
      </p>

      {error && <p className="text-sm text-rose-400">{error}</p>}
      {loading && <p className="text-sm text-slate-500">Chargement…</p>}

      {!loading && events.length === 0 && !error && (
        <p className="text-sm text-slate-500">Aucun événement pour cet enregistrement.</p>
      )}

      <ol className="space-y-4 border-l border-ink-700 pl-6">
        {events.map((event) => (
          <li key={event.id} className="relative">
            <span className="absolute -left-[29px] top-1 h-3 w-3 rounded-full border-2 border-ink-950 bg-sky-500" />
            <Link to={`/events/${event.id}`} className="block rounded-lg border border-ink-700 bg-ink-900 p-4 hover:border-ink-500">
              <div className="mb-2 flex items-center justify-between">
                <ActionBadge action={event.action} />
                <span className="font-mono text-xs text-slate-500">
                  {new Date(event.occurredAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "medium" })}
                </span>
              </div>
              <div className="text-sm text-slate-300">
                Par <span className="font-medium text-slate-100">{event.user}</span> via{" "}
                <span className="text-slate-400">{event.sourceName}</span>
              </div>
              <div className="mt-2">
                <HashTag value={event.hash} label="hash" />
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
