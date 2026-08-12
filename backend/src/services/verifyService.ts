import { getAllEventsOrdered, getEventById, reload } from "../storage/ledgerStore";
import { computeEventHash, GENESIS_HASH } from "../crypto/hash";
import { LedgerEvent, VerifyResult } from "../types";

/**
 * Recalcule l'intégralité de la chaîne de hash à partir du contenu brut des
 * événements stockés. C'est la vérification d'intégrité "officielle" :
 * si un seul octet d'un événement passé a été modifié, ou si l'ordre/le
 * chaînage a été altéré, cette fonction le détecte et indique précisément
 * où la chaîne casse.
 *
 * Important : on force ici une relecture du fichier du registre depuis le
 * disque (`reload`) avant de vérifier, plutôt que de faire confiance au
 * cache mémoire du processus. Le scénario que cette vérification doit
 * couvrir est justement celui d'une altération du fichier par un tiers
 * pendant que le serveur tourne — si on se contentait du cache, une telle
 * altération resterait invisible tant que le processus n'est pas redémarré.
 */
export function verifyChain(): VerifyResult {
  reload();
  const events = getAllEventsOrdered();
  let expectedPrevHash = GENESIS_HASH;

  for (const event of events) {
    if (event.prevHash !== expectedPrevHash) {
      return broken(
        event,
        events.length,
        `Hash précédent incohérent : attendu ${expectedPrevHash}, trouvé ${event.prevHash}.`
      );
    }

    const recomputed = recomputeHash(event);
    if (recomputed !== event.hash) {
      return broken(
        event,
        events.length,
        `Le hash recalculé (${recomputed}) diffère du hash stocké (${event.hash}) : ` +
          `le contenu de cet événement a été altéré après son enregistrement.`
      );
    }

    expectedPrevHash = event.hash;
  }

  return { valid: true, eventsChecked: events.length, verifiedAt: new Date().toISOString() };
}

/**
 * Vérifie un seul événement : que son hash stocké correspond bien à son
 * contenu (ne vérifie pas le chaînage avec ses voisins — voir verifyChain
 * pour la vérification complète du registre).
 */
export function verifySingleEvent(id: string): { found: boolean; valid?: boolean; expectedHash?: string } {
  reload();
  const event = getEventById(id);
  if (!event) return { found: false };
  const recomputed = recomputeHash(event);
  return { found: true, valid: recomputed === event.hash, expectedHash: recomputed };
}

function recomputeHash(event: LedgerEvent): string {
  return computeEventHash({
    sequence: event.sequence,
    sourceId: event.sourceId,
    model: event.model,
    recordId: event.recordId,
    action: event.action,
    user: event.user,
    occurredAt: event.occurredAt,
    receivedAt: event.receivedAt,
    oldValue: event.oldValue,
    newValue: event.newValue,
    metadata: event.metadata,
    prevHash: event.prevHash,
  });
}

function broken(event: LedgerEvent, eventsChecked: number, reason: string): VerifyResult {
  return {
    valid: false,
    eventsChecked,
    brokenAt: { sequence: event.sequence, id: event.id, reason },
    verifiedAt: new Date().toISOString(),
  };
}
