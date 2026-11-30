import type { LanguageCode, PublicUserProfile, UserPreferences } from '../types.ts';

const TOKEN_STORAGE_KEY = 'swara_upi_session_token';

/**
 * Base URL for the Express backend server.
 * Defaults to same-origin ('') so `/api/*` connects directly to `server.ts` on port 3000,
 * or routes to a standalone `src/api/server.ts` instance when `VITE_API_BASE_URL` is configured
 * (e.g. `VITE_API_BASE_URL=http://localhost:3001`).
 */
const configuredBaseUrl =
  (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL ?? '';
export const API_BASE_URL = configuredBaseUrl.trim().replace(/\/+$/, '');

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

let memoryToken: string | null = null;

export function getStoredToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || memoryToken;
  } catch {
    return memoryToken;
  }
}

export function setStoredToken(token: string | null): void {
  memoryToken = token;
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Fallback safely to memoryToken in restricted frames
  }
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(buildApiUrl(path), {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new Error(
      'Unable to reach the SwaraUPI backend server. Please ensure the server is running.'
    );
  }

  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    if (response.status >= 500 && !data.error) {
      throw new Error(
        `Unable to reach the backend service (HTTP ${response.status}). Make sure you run the full app using "npm run dev".`
      );
    }
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export interface BackendHealthStatus {
  ok: boolean;
  service?: string;
  encryption?: string;
  sensitiveCredentialsStored?: boolean;
  voiceTranscriptsStored?: boolean;
  timestamp?: string;
}

export async function checkBackendHealth(): Promise<BackendHealthStatus> {
  return apiRequest<BackendHealthStatus>('/api/health', {
    method: 'GET',
  });
}

export async function loginUser(email: string, password: string): Promise<PublicUserProfile> {
  const res = await apiRequest<{ token: string; user: PublicUserProfile }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setStoredToken(res.token);
  return res.user;
}

export async function signupUser(payload: {
  fullName: string;
  email: string;
  password: string;
  phoneLast4: string;
  language: LanguageCode;
}): Promise<PublicUserProfile> {
  const res = await apiRequest<{ token: string; user: PublicUserProfile }>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setStoredToken(res.token);
  return res.user;
}

export async function loginDemoElder(): Promise<PublicUserProfile> {
  const res = await apiRequest<{ token: string; user: PublicUserProfile }>('/api/auth/demo', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  setStoredToken(res.token);
  return res.user;
}

export async function logoutUser(): Promise<void> {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST', body: '{}' });
  } finally {
    setStoredToken(null);
  }
}

export async function fetchSession(): Promise<PublicUserProfile | null> {
  const res = await apiRequest<{ authenticated: boolean; user: PublicUserProfile | null }>(
    '/api/auth/session',
    { method: 'GET' }
  );
  if (!res.authenticated || !res.user) {
    setStoredToken(null);
    return null;
  }
  return res.user;
}

export async function fetchAccountSummary(): Promise<PublicUserProfile> {
  const res = await apiRequest<{ user: PublicUserProfile }>('/api/account/summary', {
    method: 'GET',
  });
  return res.user;
}

export async function updatePreferences(
  patch: Partial<UserPreferences>
): Promise<PublicUserProfile> {
  const res = await apiRequest<{ user: PublicUserProfile }>('/api/account/preferences', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  return res.user;
}

export async function addTrustedContact(payload: {
  name: string;
  relation: string;
  upiId: string;
  phoneLast4: string;
}): Promise<PublicUserProfile> {
  const res = await apiRequest<{ user: PublicUserProfile }>('/api/contacts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function deleteTrustedContact(id: string): Promise<PublicUserProfile> {
  const res = await apiRequest<{ user: PublicUserProfile }>(`/api/contacts/${id}`, {
    method: 'DELETE',
  });
  return res.user;
}

export async function simulateTransaction(payload: {
  recipientName: string;
  recipientUpiId: string;
  amount: number;
  note: string;
  type: 'sent' | 'bill';
}): Promise<{ transaction: PublicUserProfile['transactions'][number]; user: PublicUserProfile }> {
  return apiRequest('/api/transactions/simulate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function addDemoFunds(): Promise<PublicUserProfile> {
  const res = await apiRequest<{ user: PublicUserProfile }>('/api/account/add-demo-funds', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return res.user;
}
