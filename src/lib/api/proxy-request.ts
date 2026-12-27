export const API_PREFIX = '/api';

// The backend trusts the visitor's address only with it
export const PROXY_SECRET_HEADER = 'x-origin-secret';
const VISITOR_HEADER = 'x-forwarded-for';
// Set by Vercel, which overwrites a visitor's own
const PLATFORM_IP_HEADER = 'x-real-ip';

// Set part by part: `//host` in a path must not move it
export function targetUrl(
  { pathname, search }: Pick<URL, 'pathname' | 'search'>,
  backendOrigin: string,
): URL {
  const url = new URL(backendOrigin);
  url.pathname = pathname.slice(API_PREFIX.length) || '/';
  url.search = search;
  return url;
}

function setOrRemove(headers: Headers, name: string, value?: string | null) {
  if (value) headers.set(name, value);
  else headers.delete(name);
}

export function forwardedHeaders(
  incoming: Headers,
  target: URL,
  secret: string | undefined,
): Headers {
  const headers = new Headers(incoming);
  setOrRemove(headers, PROXY_SECRET_HEADER, secret);
  setOrRemove(headers, VISITOR_HEADER, incoming.get(PLATFORM_IP_HEADER));
  headers.set('host', target.host);
  // A sleeping Render answers HTML to anyone who takes it
  headers.set('accept', 'application/json');
  return headers;
}
