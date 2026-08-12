import { v4 as uuidv4 } from "uuid";
import { appendEvent, getNextSequenceAndPrevHash } from "../storage/ledgerStore";
import { computeEventHash, HashableEvent } from "../crypto/hash";
import { IncomingEventPayload, LedgerEvent, Source } from "../types";

/**
 * Mutex applicatif très simple sous forme de chaîne de promesses. Il garantit
 * que deux requêtes d'ingestion concurrentes ne peuvent jamais lire le même
 * "dernier hash" avant que l'une des deux n'ait committé son événement — ce
 * qui casserait le chaînage. Toutes les opérations à l'intérieur sont
 * synchrones (écriture fichier synchrone), donc ce verrou suffit sans avoir
 * besoin d'un vrai gestionnaire de verrous distribué.
 */
let queue: Promise<unknown> = Promise.resolve();

function withLock<T>(fn: () => T): Promise<T> {
  const result = queue.then(fn);
  // On ne laisse jamais un rejet interrompre la chaîne pour les appels suivants.
  queue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

/**
 * Enregistre un nouvel événement dans le registre d'audit : calcule le
 * numéro de séquence, chaîne le hash précédent, calcule le hash courant,
 * puis persiste. C'est le seul point d'entrée en écriture du registre —
 * il n'existe volontairement aucune fonction de mise à jour ou de
 * suppression d'un événement déjà écrit.
 */
export function recordEvent(source: Source, payload: IncomingEventPayload): Promise<LedgerEvent> {
  return withLock(() => {
    const { sequence, prevHash } = getNextSequenceAndPrevHash();
    const receivedAt = new Date().toISOString();
    const occurredAt = payload.occurredAt ?? receivedAt;

    const hashable: HashableEvent = {
      sequence,
      sourceId: source.id,
      model: payload.model,
      recordId: payload.recordId,
      action: payload.action,
      user: payload.user,
      occurredAt,
      receivedAt,
      oldValue: payload.oldValue ?? null,
      newValue: payload.newValue ?? null,
      metadata: payload.metadata ?? null,
      prevHash,
    };

    const hash = computeEventHash(hashable);

    const event: LedgerEvent = {
      id: uuidv4(),
      sourceName: source.name,
      ...hashable,
      hash,
    };

    appendEvent(event);
    return event;
  });
}
