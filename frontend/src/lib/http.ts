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

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export async function httpRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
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
