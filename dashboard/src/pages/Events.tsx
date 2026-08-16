import { FormEvent, useEffect, useState } from "react";
import { fetchEvents } from "../api/client";
import { EventTable } from "../components/EventTable";
import { AuditAction, LedgerEvent } from "../api/types";

const PAGE_SIZE = 20;
const ACTIONS: AuditAction[] = ["CREATE", "UPDATE", "DELETE", "VALIDATE"];
const KNOWN_MODELS = ["account.move", "purchase.order", "stock.picking"];

export function Events() {
  const [model, setModel] = useState("");
  const [recordId, setRecordId] = useState("");
  const [action, setAction] = useState("");
  const [user, setUser] = useState("");
  const [offset, setOffset] = useState(0);

  const [events, setEvents] = useState<LedgerEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchEvents({ model, recordId, action, user, limit: PAGE_SIZE, offset })
      .then((res) => {
        setEvents(res.items);
        setTotal(res.total);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Erreur de chargement."))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, recordId, action, user, offset]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setOffset(0);
  }

  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <h1 className="mb-1 text-xl font-semibold text-slate-900 dark:text-slate-100">Registre d'audit</h1>
      <p className="mb-6 text-sm text-slate-500">
        {total} événement{total > 1 ? "s" : ""} enregistré{total > 1 ? "s" : ""}.
      </p>

      <form onSubmit={handleSubmit} className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <select
          value={model}
          onChange={(e) => {
            setModel(e.target.value);
            setOffset(0);
          }}
          className="rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-800 dark:border-ink-600 dark:bg-ink-800 dark:text-slate-200"
        >
          <option value="">Tous les modèles</option>
          {KNOWN_MODELS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setOffset(0);
          }}
          className="rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-800 dark:border-ink-600 dark:bg-ink-800 dark:text-slate-200"
        >
          <option value="">Toutes les actions</option>
          {ACTIONS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <input
          value={recordId}
          onChange={(e) => setRecordId(e.target.value)}
          placeholder="ID d'objet (recordId)"
          className="rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 dark:border-ink-600 dark:bg-ink-800 dark:text-slate-200 dark:placeholder:text-slate-600"
        />
        <input
          value={user}
          onChange={(e) => setUser(e.target.value)}
          placeholder="Utilisateur"
          className="rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 dark:border-ink-600 dark:bg-ink-800 dark:text-slate-200 dark:placeholder:text-slate-600"
        />
        <button
          type="submit"
          className="col-span-2 rounded-md bg-sky-600 px-3 py-2 text-sm font-medium text-white hover:bg-sky-500 md:col-span-1"
        >
          Filtrer
        </button>
      </form>

      {error && <p className="mb-4 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      {loading ? (
        <p className="text-sm text-slate-500">Chargement…</p>
      ) : (
        <>
          <EventTable events={events} />
          <div className="mt-4 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
            <span>
              Page {page} / {pageCount}
            </span>
            <div className="flex gap-2">
              <button
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                className="rounded-md border border-slate-300 px-3 py-1 disabled:opacity-40 dark:border-ink-600"
              >
                Précédent
              </button>
              <button
                disabled={offset + PAGE_SIZE >= total}
                onClick={() => setOffset(offset + PAGE_SIZE)}
                className="rounded-md border border-slate-300 px-3 py-1 disabled:opacity-40 dark:border-ink-600"
              >
                Suivant
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
