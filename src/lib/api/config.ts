import { z } from 'zod';
import type { Tier } from '@/types/user';

export type ApiMode = 'mock' | 'real';

// The backend's own max-age on GET /config
export const CONFIG_MAX_AGE_SECONDS = 300;

// Names a mode, never a secret: safe to ship
export const API_MODE: ApiMode =
  process.env.NEXT_PUBLIC_API_MODE === 'real' ? 'real' : 'mock';

// Mock only: the real backend decides the tier
export const MOCK_TIER: Tier =
  process.env.NEXT_PUBLIC_MOCK_TIER === 'pro' ? 'pro' : 'free';

// Mock only: mirrors the backend's PRO_ENABLED
export const MOCK_PRO_ENABLED =
  process.env.NEXT_PUBLIC_MOCK_PRO_ENABLED !== 'false';

const API_URL_VAR = 'NEXT_PUBLIC_API_URL';

// Zod runs this even after the URL check fails
function isOrigin(value: string): boolean {
  return URL.canParse(value) && new URL(value).origin === value;
}

const apiUrlSchema = z
  .url({ protocol: /^https?$/, error: 'must be an http(s) URL' })
  .refine(isOrigin, {
    error: 'must be an origin, with no path or trailing slash',
  });

// Throws, so a bad value stops the app at startup
export function resolveApiUrl(
  raw: string | undefined,
  isProduction: boolean,
): string {
  if (!raw) {
    throw new Error(`${API_URL_VAR} is missing. See .env.example.`);
  }

  const parsed = apiUrlSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`${API_URL_VAR} ${parsed.error.issues[0].message}.`);
  }

  if (isProduction && !isSecure(new URL(raw))) {
    throw new Error(`${API_URL_VAR} must use https in production.`);
  }

  return parsed.data;
}

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

// `next build` is always production; allow a local backend
function isSecure(url: URL): boolean {
  return url.protocol === 'https:' || LOOPBACK_HOSTS.has(url.hostname);
}

export function apiUrl(): string {
  // Direct reads, so Next inlines both values
  return resolveApiUrl(
    process.env.NEXT_PUBLIC_API_URL,
    process.env.NODE_ENV === 'production',
  );
}

// The backend's own minimum
const PROXY_SECRET_MIN_LENGTH = 32;

type DeployEnv = Record<string, string | undefined>;

const SENTRY_ENVIRONMENTS: readonly string[] = ['staging', 'production'];

// `https://<public key>@<host>/<project number>`
function isSentryDsn(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const { protocol, username, pathname } = new URL(value);
  return protocol === 'https:' && username !== '' && /^\/\d+$/.test(pathname);
}

// Unset is fine: then nothing is reported
function assertSentryEnv(env: DeployEnv): void {
  if (!env.NEXT_PUBLIC_SENTRY_DSN) return;

  if (!isSentryDsn(env.NEXT_PUBLIC_SENTRY_DSN)) {
    throw new Error('NEXT_PUBLIC_SENTRY_DSN must be a Sentry https address.');
  }

  if (!SENTRY_ENVIRONMENTS.includes(env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? '')) {
    throw new Error(
      'NEXT_PUBLIC_SENTRY_ENVIRONMENT must be "staging" or "production".',
    );
  }
}

// Names a variable, never its value: build logs are kept
export function assertDeployEnv(env: DeployEnv): void {
  // Set by Vercel; a local build may use the mock
  if (env.VERCEL !== '1') return;

  if (env.NEXT_PUBLIC_API_MODE !== 'real') {
    throw new Error('NEXT_PUBLIC_API_MODE must be "real" on Vercel.');
  }

  const url = resolveApiUrl(env.NEXT_PUBLIC_API_URL, true);
  if (!url.startsWith('https://')) {
    throw new Error('NEXT_PUBLIC_API_URL must use https on Vercel.');
  }

  if ((env.PROXY_SECRET?.length ?? 0) < PROXY_SECRET_MIN_LENGTH) {
    throw new Error(
      `PROXY_SECRET must be set, with ${PROXY_SECRET_MIN_LENGTH} characters or more.`,
    );
  }

  assertSentryEnv(env);
}
