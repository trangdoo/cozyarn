import type { ApiErrorResponse } from '@cozyarn/contracts';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export class HttpError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly requestId?: string;
  public readonly fields?: Record<string, string[]>;

  constructor(status: number, body: Partial<ApiErrorResponse>) {
    super(body.message || `HTTP Error ${status}`);
    this.status = status;
    this.code = body.code || 'HTTP_ERROR';
    this.requestId = body.requestId;
    this.fields = body.fields;
  }
}

let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

async function silentRefreshToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as { accessToken?: string };
        inMemoryAccessToken = data.accessToken ?? null;
        return inMemoryAccessToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function httpRequest<T>(
  path: string,
  init: RequestInit = {},
  allowRetry = true,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAccessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAccessToken}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  // Single-flight silent refresh on expired Access Token (skip auth endpoints)
  if (
    res.status === 401 &&
    allowRetry &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/register') &&
    !path.startsWith('/auth/refresh')
  ) {
    const refreshed = await silentRefreshToken();
    if (refreshed) {
      const retryHeaders = new Headers(init.headers);
      retryHeaders.set('Authorization', `Bearer ${refreshed}`);
      return httpRequest<T>(path, { ...init, headers: retryHeaders }, false);
    }
  }

  if (!res.ok) {
    let payload: Partial<ApiErrorResponse> = {};
    try {
      payload = (await res.json()) as Partial<ApiErrorResponse>;
    } catch {
      // ignore non-JSON body
    }
    throw new HttpError(res.status, payload);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}
