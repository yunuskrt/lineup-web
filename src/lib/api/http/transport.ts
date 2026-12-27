import type { z } from 'zod';
import { apiResultSchema } from '@/lib/api/schemas/result';
import { trackSlow } from '@/lib/api/slow-requests';
import { reportContract } from '@/lib/observability/reporter';
import type { ApiError, ApiResult } from '@/types/api';

// A sleeping server took 25 to 31 s to answer (B45d)
export const WAKE_TIMEOUT_MS = 60_000;
// Awake during a run, so a stuck guess shows fast
export const RUN_TIMEOUT_MS = 10_000;

export const NETWORK_ERROR: ApiError = {
  code: 'network',
  message: "Can't reach Lineup. Check your connection.",
  retryAfterMs: null,
};

// What a host answers while the server isn't up yet
const WAKING_STATUSES: readonly number[] = [502, 503, 504];

export const WAKING_ERROR: ApiError = {
  code: 'network',
  message: 'Lineup is waking up. Try again in a moment.',
  retryAfterMs: null,
};

export const BAD_RESPONSE_ERROR: ApiError = {
  code: 'server_error',
  message: 'Something went wrong. Try again.',
  retryAfterMs: null,
};

export type HttpMethod = 'GET' | 'POST';

export type QueryValue = string | number | null | undefined;

// no-cache: kept by the browser, asked again by ETag
export type RequestCacheMode = 'no-store' | 'no-cache';

export type RequestOptions = {
  // Fills `:name` in the path; reports keep the pattern
  params?: Record<string, string>;
  body?: unknown;
  query?: Record<string, QueryValue>;
  cache?: RequestCacheMode;
  // Sent only mid-run: never the call that wakes the server
  isInRun?: boolean;
};

export type Transport = <S extends z.ZodType>(
  method: HttpMethod,
  path: string,
  dataSchema: S,
  options?: RequestOptions,
) => Promise<ApiResult<z.output<S>>>;

function fillPath(path: string, values: RequestOptions['params'] = {}) {
  return path.replace(/:(\w+)/g, (_, name: string) =>
    encodeURIComponent(values[name]),
  );
}

// A string: the base may be a path on this site
function urlOf(baseUrl: string, path: string, query: RequestOptions['query']) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined) {
      params.set(key, String(value));
    }
  }
  const search = params.toString();
  return `${baseUrl}${path}${search ? `?${search}` : ''}`;
}

function initOf(
  method: HttpMethod,
  body: unknown,
  cache: RequestCacheMode,
  timeoutMs: number,
): RequestInit {
  const hasBody = body !== undefined;
  return {
    method,
    credentials: 'include',
    cache,
    headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
    body: hasBody ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  };
}

// Field paths only: a body could hold player data
export function reportDrift(label: string, detail: string[]) {
  reportContract(label, detail);
  if (process.env.NODE_ENV === 'production') return;
  console.error(`[api] ${label}: bad response`, detail);
}

function parseJson(text: string): { value: unknown } | null {
  try {
    return { value: JSON.parse(text) };
  } catch {
    return null;
  }
}

async function readAnswer(url: string, init: RequestInit) {
  const response = await fetch(url, init);
  return { status: response.status, text: await response.text() };
}

export function createTransport(baseUrl: string): Transport {
  return async function request<S extends z.ZodType>(
    method: HttpMethod,
    path: string,
    dataSchema: S,
    options: RequestOptions = {},
  ): Promise<ApiResult<z.output<S>>> {
    const {
      params,
      body,
      query,
      cache = 'no-store',
      isInRun = false,
    } = options;
    const timeoutMs = isInRun ? RUN_TIMEOUT_MS : WAKE_TIMEOUT_MS;
    let text: string;
    let status: number;
    try {
      const answer = readAnswer(
        urlOf(baseUrl, fillPath(path, params), query),
        initOf(method, body, cache, timeoutMs),
      );
      ({ text, status } = await (isInRun ? answer : trackSlow(answer)));
    } catch {
      return { success: false, error: NETWORK_ERROR };
    }

    const json = parseJson(text);
    if (!json) {
      if (WAKING_STATUSES.includes(status)) {
        return { success: false, error: WAKING_ERROR };
      }
      reportDrift(`${method} ${path}`, [`not JSON (${status})`]);
      return { success: false, error: BAD_RESPONSE_ERROR };
    }

    const parsed = apiResultSchema(dataSchema).safeParse(json.value);
    if (!parsed.success) {
      const paths = parsed.error.issues.map((issue) => issue.path.join('.'));
      reportDrift(`${method} ${path}`, paths);
      return { success: false, error: BAD_RESPONSE_ERROR };
    }

    return parsed.data as ApiResult<z.output<S>>;
  };
}
