type CsrfToken = {
  headerName: string;
  token: string;
};

export type AuthUser = {
  username: string;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const sessionExpiredListeners = new Set<() => void>();

export function onSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener);
  return () => { sessionExpiredListeners.delete(listener); };
}

async function errorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const error: { message?: unknown } = await response.json();
    return typeof error.message === 'string' ? error.message : fallback;
  } catch {
    return fallback;
  }
}

export async function getCurrentUser(signal?: AbortSignal): Promise<AuthUser | null> {
  const response = await fetch('/api/me', { cache: 'no-store', signal });
  if (response.status === 401) return null;
  if (!response.ok) {
    throw new Error(await errorMessage(response, 'Could not check your session. Please try again.'));
  }
  return response.json() as Promise<AuthUser>;
}

export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { cache: 'no-store', signal });
  if (!response.ok) {
    if (response.status === 401) {
      sessionExpiredListeners.forEach(listener => listener());
    }
    throw new Error(await errorMessage(response, 'Could not load the saved details. Please try again.'));
  }
  return response.json() as Promise<T>;
}

async function sendJson<T>(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, body?: unknown): Promise<T> {
  // Read a fresh token before every mutation, including the first one after login.
  const csrfResponse = await fetch('/api/auth/csrf', { cache: 'no-store' });
  if (!csrfResponse.ok) {
    throw new Error(await errorMessage(csrfResponse, 'Could not prepare the request. Please try again.'));
  }
  const csrf: CsrfToken = await csrfResponse.json();

  const response = await fetch(url, {
    method,
    headers: {
      // FormData sets its own multipart Content-Type (with the boundary).
      ...(body instanceof FormData || body === undefined ? {} : { 'Content-Type': 'application/json' }),
      [csrf.headerName]: csrf.token,
    },
    body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
  });

  if (!response.ok) {
    if (response.status === 401) {
      sessionExpiredListeners.forEach(listener => listener());
    }
    throw new ApiError(await errorMessage(response, 'The request failed. Please try again.'), response.status);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function postJson<T>(url: string, body?: unknown): Promise<T> {
  return sendJson<T>('POST', url, body);
}

export function putJson<T>(url: string, body: unknown): Promise<T> {
  return sendJson<T>('PUT', url, body);
}

export function patchJson<T>(url: string, body: unknown): Promise<T> {
  return sendJson<T>('PATCH', url, body);
}

export function deleteJson(url: string, body?: unknown): Promise<void> {
  return sendJson<void>('DELETE', url, body);
}
