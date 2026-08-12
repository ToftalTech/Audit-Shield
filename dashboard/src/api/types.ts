export type AuditAction = "CREATE" | "UPDATE" | "DELETE" | "VALIDATE";

export interface LedgerEvent {
  id: string;
  sequence: number;
  sourceId: string;
  sourceName: string;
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
  hash: string;
}

export interface EventListResponse {
  items: LedgerEvent[];
  total: number;
  limit: number;
  offset: number;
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

export interface SingleVerifyResult {
  found: boolean;
  valid?: boolean;
  expectedHash?: string;
}

export interface PublicSource {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  revoked: boolean;
}

export interface Stats {
  totalEvents: number;
  totalSources: number;
  eventsByModel: Record<string, number>;
  eventsByAction: Record<string, number>;
  eventsBySource: Record<string, number>;
  lastEventAt: string | null;
}
