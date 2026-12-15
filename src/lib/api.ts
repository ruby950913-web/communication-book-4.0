import { handleStaticApiRequest } from './staticDemoApi';

// In-memory Bearer token store (never persisted in localStorage/sessionStorage)
let staffTokenMemory: string | null = null;
let familyTokenMemory: string | null = null;
let staticModeDetected = false;

export function isStaticDemoMode(): boolean {
  return staticModeDetected;
}

export function resolvePublicAssetUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (
    url.startsWith('data:') ||
    url.startsWith('blob:') ||
    url.startsWith('http://') ||
    url.startsWith('https://')
  ) {
    return url;
  }
  if (url.startsWith('/src/assets/') && !import.meta.env.DEV) {
    return `.${url}`;
  }
  return url;
}

export function setStaffToken(token: string | null): void {
  staffTokenMemory = token;
}

export function getStaffToken(): string | null {
  return staffTokenMemory;
}

export function setFamilyToken(token: string | null): void {
  familyTokenMemory = token;
}

export function getFamilyToken(): string | null {
  return familyTokenMemory;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  line_push_sent?: {
    recipient_elder_id: number;
    channel: string;
    target: string;
    preview: string;
    timestamp: string;
  };
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  authScope: 'staff' | 'family' | 'none' = 'none'
): Promise<ApiResponse<T>> {
  const token =
    authScope === 'staff' ? staffTokenMemory : authScope === 'family' ? familyTokenMemory : null;

  if (window.location.protocol === 'file:') {
    staticModeDetected = true;
  }

  if (staticModeDetected) {
    return handleStaticApiRequest<T>(path, options, token);
  }

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    const res = await fetch(path, {
      ...options,
      headers,
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      staticModeDetected = true;
      return handleStaticApiRequest<T>(path, options, token);
    }

    const payload = (await res.json().catch(() => ({
      success: false,
      error: `HTTP ${res.status}`,
    }))) as ApiResponse<T>;

    if (!res.ok && !payload.error) {
      payload.error = `操作失敗 (${res.status})`;
    }
    return payload;
  } catch {
    staticModeDetected = true;
    return handleStaticApiRequest<T>(path, options, token);
  }
}
