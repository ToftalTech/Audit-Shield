export type AuditAction = "CREATE" | "UPDATE" | "DELETE" | "VALIDATE";

/** Un événement tel que stocké dans le registre d'audit (ledger). */
export interface LedgerEvent {
  id: string;
  sequence: number;
  sourceId: string;
  sourceName: string;
  model: string;
  recordId: string;
  action: AuditAction;
  user: string;
  /** Horodatage de l'événement tel que rapporté par le système source. */
  occurredAt: string;
  /** Horodatage d'arrivée dans Audit Shield (fait foi pour la preuve d'intégrité). */
  receivedAt: string;
  oldValue: unknown;
  newValue: unknown;
  metadata: unknown;
  prevHash: string;
  hash: string;
}

/** Payload accepté en entrée de l'API d'ingestion (avant calcul du hash). */
export interface IncomingEventPayload {
  model: string;
  recordId: string;
  action: AuditAction;
  user: string;
  occurredAt?: string;
  oldValue?: unknown;
  newValue?: unknown;
  metadata?: unknown;
}

export interface Source {
  id: string;
  name: string;
  slug: string;
  apiKeyHash: string;
  createdAt: string;
  revoked: boolean;
}

export interface PublicSource {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  revoked: boolean;
}

export interface VerifyResult {
  valid: boolean;
  eventsChecked: number;
  brokenAt?: {
    sequence: number;
    id: string;
    reason: string;
  };
  verifiedAt: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Source authentifiée par le middleware sourceAuth. */
      source?: Source;
      /** Corps brut de la requête, capturé avant parsing JSON, utilisé pour la vérification HMAC. */
      rawBody?: string;
    }
  }
}
