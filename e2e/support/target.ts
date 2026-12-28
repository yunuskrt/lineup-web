export const LOCAL_URL = 'http://localhost:3000';

function originOf(address: string): URL | null {
  try {
    return new URL(address);
  } catch {
    return null;
  }
}

// Only this computer: the live site is never tested
export function targetOf(address: string | undefined): string {
  if (!address) return LOCAL_URL;

  const url = originOf(address);
  if (url?.protocol === 'http:' && url.hostname === 'localhost') {
    return url.origin;
  }

  throw new Error(
    `E2E tests run on http://localhost only, not on "${address}".`,
  );
}
