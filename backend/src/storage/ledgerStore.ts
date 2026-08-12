import fs from "fs";
import path from "path";
import { paths, config } from "../config";
import { GENESIS_HASH } from "../crypto/hash";
import { AuditAction, LedgerEvent } from "../types";

/**
 * Registre d'audit : un fichier append-only (une ligne JSON par événement).
 * C'est le "Immutable Audit Ledger" de l'architecture — aucune route de l'API
 * ne permet de modifier ou supprimer une ligne une fois écrite. L'intégrité
 * est vérifiable indépendamment du code applicatif : n'importe qui peut relire
 * le fichier et recalculer la chaîne de hash (voir services/verifyService.ts).
 *
 * Pour la volumétrie d'un MVP / démonstration de classe, l'ensemble des
 * événements est aussi conservé en mémoire afin de permettre des recherches
 * et filtres rapides sans base de données. Une évolution vers PostgreSQL ou
 * un registre distribué est documentée dans docs/ROADMAP.md.
 */

let events: LedgerEvent[] = [];
let loaded = false;

function ensureDataDir(): void {
  fs.mkdirSync(config.dataDir, { recursive: true });
}

function load(): void {
  ensureDataDir();
  if (!fs.existsSync(paths.ledgerFile)) {
    fs.writeFileSync(paths.ledgerFile, "");
  }
  const raw = fs.readFileSync(paths.ledgerFile, "utf-8");
  events = raw
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line) as LedgerEvent);
  loaded = true;
}

function ensureLoaded(): void {
  if (!loaded) load();
}

export function getLastEvent(): LedgerEvent | undefined {
  ensureLoaded();
  return events[events.length - 1];
}

export function getNextSequenceAndPrevHash(): { sequence: number; prevHash: string } {
  const last = getLastEvent();
  return {
    sequence: (last?.sequence ?? 0) + 1,
    prevHash: last?.hash ?? GENESIS_HASH,
  };
}

/**
 * Ajoute un événement au registre : écriture en mémoire puis sur disque
 * (append synchrone, donc sérialisée par la boucle d'événements Node.js —
 * combiné au mutex de eventService, cela garantit qu'aucun autre appel ne
 * peut s'intercaler entre la lecture du dernier hash et l'écriture du
 * nouvel événement).
 */
export function appendEvent(event: LedgerEvent): void {
  ensureLoaded();
  events.push(event);
  fs.appendFileSync(paths.ledgerFile, JSON.stringify(event) + "\n");
}

export function getAllEventsOrdered(): LedgerEvent[] {
  ensureLoaded();
  return events;
}

export interface EventFilters {
  sourceId?: string;
  model?: string;
  recordId?: string;
  action?: AuditAction;
  user?: string;
  from?: string;
  to?: string;
}

export function queryEvents(
  filters: EventFilters,
  pagination: { limit: number; offset: number }
): { items: LedgerEvent[]; total: number } {
  ensureLoaded();
  let filtered = events;

  if (filters.sourceId) filtered = filtered.filter((e) => e.sourceId === filters.sourceId);
  if (filters.model) filtered = filtered.filter((e) => e.model === filters.model);
  if (filters.recordId) filtered = filtered.filter((e) => e.recordId === filters.recordId);
  if (filters.action) filtered = filtered.filter((e) => e.action === filters.action);
  if (filters.user) filtered = filtered.filter((e) => e.user === filters.user);
  if (filters.from) filtered = filtered.filter((e) => e.occurredAt >= filters.from!);
  if (filters.to) filtered = filtered.filter((e) => e.occurredAt <= filters.to!);

  // Les plus récents en premier pour l'affichage dashboard.
  const sorted = [...filtered].sort((a, b) => b.sequence - a.sequence);
  const total = sorted.length;
  const items = sorted.slice(pagination.offset, pagination.offset + pagination.limit);
  return { items, total };
}

export function getEventById(id: string): LedgerEvent | undefined {
  ensureLoaded();
  return events.find((e) => e.id === id);
}

export function getEventsForRecord(model: string, recordId: string): LedgerEvent[] {
  ensureLoaded();
  return events
    .filter((e) => e.model === model && e.recordId === recordId)
    .sort((a, b) => a.sequence - b.sequence);
}

export function countEvents(): number {
  ensureLoaded();
  return events.length;
}

/** Réservé aux tests / scripts : force le rechargement depuis le disque. */
export function reload(): void {
  loaded = false;
  ensureLoaded();
}

export const __internal = { ledgerFilePath: () => path.resolve(paths.ledgerFile) };
