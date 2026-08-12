import { getAllEventsOrdered } from "../storage/ledgerStore";
import { listSources } from "../storage/sourceStore";

export interface Stats {
  totalEvents: number;
  totalSources: number;
  eventsByModel: Record<string, number>;
  eventsByAction: Record<string, number>;
  eventsBySource: Record<string, number>;
  lastEventAt: string | null;
}

export function getStats(): Stats {
  const events = getAllEventsOrdered();
  const eventsByModel: Record<string, number> = {};
  const eventsByAction: Record<string, number> = {};
  const eventsBySource: Record<string, number> = {};

  for (const event of events) {
    eventsByModel[event.model] = (eventsByModel[event.model] ?? 0) + 1;
    eventsByAction[event.action] = (eventsByAction[event.action] ?? 0) + 1;
    eventsBySource[event.sourceName] = (eventsBySource[event.sourceName] ?? 0) + 1;
  }

  return {
    totalEvents: events.length,
    totalSources: listSources().length,
    eventsByModel,
    eventsByAction,
    eventsBySource,
    lastEventAt: events.length > 0 ? events[events.length - 1].receivedAt : null,
  };
}
