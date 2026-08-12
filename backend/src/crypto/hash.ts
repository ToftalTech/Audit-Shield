import { createHash, createHmac, timingSafeEqual } from "crypto";
import { AuditAction } from "../types";

/**
 * Hash "genesis" utilisé comme prevHash du tout premier événement de la chaîne.
 */
export const GENESIS_HASH = "0".repeat(64);

/**
 * Sérialisation JSON canonique : les clés des objets sont triées récursivement
 * afin que deux objets logiquement identiques produisent toujours la même
 * représentation textuelle, quel que soit l'ordre d'insertion des champs.
 * C'est indispensable pour que le hash soit déterministe et reproductible
 * par n'importe quel vérificateur indépendant.
 */
export function canonicalize(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortValue);
  }
  if (value !== null && typeof value === "object") {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortValue((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * Champs d'un événement qui entrent dans le calcul du hash. `prevHash` est
 * inclus explicitement : c'est ce qui crée le chaînage (le hash de l'événement
 * N dépend du hash de l'événement N-1).
 */
export interface HashableEvent {
  sequence: number;
  sourceId: string;
  model: string;
  recordId: string;
  action: AuditAction;
  user: string;
  occurredAt: string;
  receivedAt: string;
  oldValue: unknown;
  newValue: unknown;
  metadata: unknown;
  prevHash: string;
}

/**
 * Calcule le hash SHA-256 d'un événement à partir de son contenu et du hash
 * précédent. Toute modification d'un seul caractère (valeur, utilisateur,
 * horodatage, hash précédent...) change intégralement le résultat.
 */
export function computeEventHash(event: HashableEvent): string {
  const canonical = canonicalize(event);
  return createHash("sha256").update(canonical).digest("hex");
}

/**
 * Génère une clé d'API brute pour un connecteur (source). Format :
 * `<sourceId>.<secret aléatoire>` afin de pouvoir retrouver la source
 * concernée sans avoir à comparer la clé à toutes les sources enregistrées.
 */
export function generateApiKey(sourceId: string): string {
  const secret = createHash("sha256")
    .update(`${sourceId}:${Date.now()}:${Math.random()}`)
    .digest("hex")
    .slice(0, 48);
  return `${sourceId}.${secret}`;
}

/**
 * Hash d'une clé d'API pour stockage (on ne conserve jamais la clé en clair).
 */
export function hashApiKey(apiKey: string): string {
  return createHash("sha256").update(apiKey).digest("hex");
}

/**
 * Comparaison à temps constant pour éviter les attaques par mesure de latence
 * sur la comparaison des jetons/clés.
 */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Calcule la signature HMAC-SHA256 d'un corps de requête brut, en utilisant
 * la clé d'API du connecteur comme secret partagé. Permet de garantir que le
 * payload reçu par Audit Shield n'a pas été altéré en transit, indépendamment
 * de la protection apportée par TLS.
 */
export function computeHmacSignature(apiKey: string, rawBody: string): string {
  return createHmac("sha256", apiKey).update(rawBody).digest("hex");
}
