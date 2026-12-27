export const STAGING_URL = 'https://play-lineup-staging.vercel.app';

function originOf(address: string): URL | null {
  try {
    return new URL(address);
  } catch {
    return null;
  }
}

// A list of what's allowed: a new address is refused by default
export function targetOf(address: string | undefined): string {
  if (!address) return STAGING_URL;

  const url = originOf(address);
  const isLocal = url?.protocol === 'http:' && url.hostname === 'localhost';
  if (url && (url.origin === STAGING_URL || isLocal)) return url.origin;

  throw new Error(
    `E2E tests run on ${STAGING_URL} or http://localhost only, not on "${address}".`,
  );
}
