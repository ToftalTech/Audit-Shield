import {
  EventListResponse,
  LedgerEvent,
  PublicSource,
  SingleVerifyResult,
  Stats,
  VerifyResult,
} from "./types";

const STORAGE_KEY_URL = "auditShield.apiUrl";
const STORAGE_KEY_TOKEN = "auditShield.adminToken";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getCredentials(): { apiUrl: string; adminToken: string } {
  return {
    apiUrl: localStorage.getItem(STORAGE_KEY_URL) ?? "",
    adminToken: localStorage.getItem(STORAGE_KEY_TOKEN) ?? "",
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const { apiUrl, adminToken } = getCredentials();
  if (!apiUrl || !adminToken) {
    throw new ApiError(401, "Non authentifié : veuillez vous reconnecter.");
  }
  const response = await fetch(`${apiUrl.replace(/\/$/, "")}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Token": adminToken,
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Erreur ${response.status}`;
    try {
      const body = await response.json();
      if (body?.error) message = body.error;
    } catch {
      // corps non-JSON : on garde le message générique
    }
    throw new ApiError(response.status, message);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Utilisé par l'écran de connexion pour valider l'URL sans jeton. */
export async function checkHealth(apiUrl: string): Promise<{ status: string }> {
  const response = await fetch(`${apiUrl.replace(/\/$/, "")}/api/v1/health`);
  if (!response.ok) throw new ApiError(response.status, "Service Audit Shield injoignable.");
  return response.json();
}

export interface EventFilters {
  model?: string;
  recordId?: string;
  action?: string;
  user?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

export function fetchEvents(filters: EventFilters): Promise<EventListResponse> {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  return request(`/api/v1/events?${query.toString()}`);
}

export function fetchEvent(id: string): Promise<LedgerEvent> {
  return request(`/api/v1/events/${encodeURIComponent(id)}`);
}

export function fetchRecordHistory(
  model: string,
  recordId: string
): Promise<{ model: string; recordId: string; events: LedgerEvent[] }> {
  return request(`/api/v1/records/${encodeURIComponent(model)}/${encodeURIComponent(recordId)}/history`);
}

export function verifyChain(): Promise<VerifyResult> {
  return request(`/api/v1/verify`);
}

export function verifyEvent(id: string): Promise<SingleVerifyResult> {
  return request(`/api/v1/verify/${encodeURIComponent(id)}`);
}

export function fetchStats(): Promise<Stats> {
  return request(`/api/v1/stats`);
}

export function fetchSources(): Promise<PublicSource[]> {
  return request(`/api/v1/sources`);
}

export function createSource(
  name: string
): Promise<{ source: PublicSource; apiKey: string; warning: string }> {
  return request(`/api/v1/sources`, { method: "POST", body: JSON.stringify({ name }) });
}

export function rotateSourceKey(id: string): Promise<{ apiKey: string; warning: string }> {
  return request(`/api/v1/sources/${encodeURIComponent(id)}/rotate-key`, { method: "POST" });
}

export function revokeSource(id: string): Promise<{ revoked: boolean }> {
  return request(`/api/v1/sources/${encodeURIComponent(id)}/revoke`, { method: "POST" });
}
