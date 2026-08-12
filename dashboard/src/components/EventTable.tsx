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
      <div className="rounded-lg border border-dashed border-ink-700 p-8 text-center text-sm text-slate-500">
        Aucun événement ne correspond à ces critères.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-ink-700">
      <table className="w-full text-left text-sm">
        <thead className="bg-ink-900 text-xs uppercase tracking-wide text-slate-500">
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
        <tbody className="divide-y divide-ink-800">
          {events.map((event) => (
            <tr key={event.id} className="bg-ink-950 hover:bg-ink-900">
              <td className="px-3 py-2 font-mono text-slate-500">{event.sequence}</td>
              <td className="px-3 py-2 text-slate-300">{formatDate(event.occurredAt)}</td>
              <td className="px-3 py-2 text-slate-300">{event.sourceName}</td>
              <td className="px-3 py-2 font-mono text-slate-400">{event.model}</td>
              <td className="px-3 py-2">
                <Link
                  to={`/events/${event.id}`}
                  className="font-mono text-sky-400 hover:text-sky-300 hover:underline"
                >
                  {(event.metadata as { label?: string } | null)?.label ?? event.recordId}
                </Link>
              </td>
              <td className="px-3 py-2">
                <ActionBadge action={event.action} />
              </td>
              <td className="px-3 py-2 text-slate-300">{event.user}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
