import { Link } from "react-router-dom";
import { LedgerEvent } from "../api/types";
import { ActionBadge } from "./ActionBadge";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "medium",
  });
}

export function EventTable({ events }: { events: LedgerEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-ink-700">
        Aucun événement ne correspond à ces critères.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-ink-700">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-500 dark:bg-ink-900">
          <tr>
            <th className="px-3 py-2">#</th>
            <th className="px-3 py-2">Horodatage</th>
            <th className="px-3 py-2">Source</th>
            <th className="px-3 py-2">Modèle</th>
            <th className="px-3 py-2">Objet</th>
            <th className="px-3 py-2">Action</th>
            <th className="px-3 py-2">Utilisateur</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-ink-800">
          {events.map((event) => (
            <tr key={event.id} className="bg-white hover:bg-slate-50 dark:bg-ink-950 dark:hover:bg-ink-900">
              <td className="px-3 py-2 font-mono text-slate-500">{event.sequence}</td>
              <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{formatDate(event.occurredAt)}</td>
              <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{event.sourceName}</td>
              <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-400">{event.model}</td>
              <td className="px-3 py-2">
                <Link
                  to={`/events/${event.id}`}
                  className="font-mono text-sky-600 hover:text-sky-700 hover:underline dark:text-sky-400 dark:hover:text-sky-300"
                >
                  {(event.metadata as { label?: string } | null)?.label ?? event.recordId}
                </Link>
              </td>
              <td className="px-3 py-2">
                <ActionBadge action={event.action} />
              </td>
              <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{event.user}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
