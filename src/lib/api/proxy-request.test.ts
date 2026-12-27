import { describe, expect, it } from 'vitest';
import { forwardedHeaders, targetUrl } from '@/lib/api/proxy-request';

const BACKEND = 'https://api.example.com';
const SECRET = 's'.repeat(32);

function targetOf(path: string): string {
  return targetUrl(new URL(path, 'https://web.example.com'), BACKEND).href;
}

describe('targetUrl', () => {
  it('drops the prefix and keeps the path and query', () => {
    expect(targetOf('/api/auth/session')).toBe(`${BACKEND}/auth/session`);
    expect(targetOf('/api/profile/history?limit=20&cursor=a%2Fb')).toBe(
      `${BACKEND}/profile/history?limit=20&cursor=a%2Fb`,
    );
    expect(targetOf('/api')).toBe(`${BACKEND}/`);
  });

  it('drops only the first prefix', () => {
    expect(targetOf('/api/api/x')).toBe(`${BACKEND}/api/x`);
  });

  it('keeps an encoded path segment encoded', () => {
    expect(targetOf('/api/solo/sessions/a%2Fb')).toBe(
      `${BACKEND}/solo/sessions/a%2Fb`,
    );
  });

  // The secret goes with the request
  it.each([
    '/api//evil.example/x',
    '/api///evil.example/x',
    '/api/\\evil.example/x',
    '/api/https://evil.example/x',
    '/api/@evil.example/x',
    '/api/:80@evil.example/x',
  ])('never leaves the backend for %s', (path) => {
    expect(new URL(targetOf(path)).origin).toBe(BACKEND);
  });
});

describe('forwardedHeaders', () => {
  const target = new URL(`${BACKEND}/auth/guest`);
  const forward = (sent: Record<string, string>, secret?: string) =>
    forwardedHeaders(new Headers(sent), target, secret);

  it('sends the secret and the address the platform saw', () => {
    const headers = forward({ 'x-real-ip': '203.0.113.7' }, SECRET);
    expect(headers.get('x-origin-secret')).toBe(SECRET);
    expect(headers.get('x-forwarded-for')).toBe('203.0.113.7');
  });

  it('overwrites what the visitor sent', () => {
    const headers = forward(
      {
        'x-origin-secret': 'guess',
        'x-forwarded-for': '1.2.3.4',
        'x-real-ip': '203.0.113.7',
      },
      SECRET,
    );
    expect(headers.get('x-origin-secret')).toBe(SECRET);
    expect(headers.get('x-forwarded-for')).toBe('203.0.113.7');
  });

  it.each([undefined, ''])('removes both with nothing to send (%s)', (none) => {
    const headers = forward(
      { 'x-origin-secret': 'guess', 'x-forwarded-for': '1.2.3.4' },
      none,
    );
    expect(headers.has('x-origin-secret')).toBe(false);
    expect(headers.has('x-forwarded-for')).toBe(false);
  });

  it('names the backend as host and takes only JSON', () => {
    const headers = forward({ host: 'web.example.com', accept: 'text/html' });
    expect(headers.get('host')).toBe('api.example.com');
    expect(headers.get('accept')).toBe('application/json');
  });

  it('keeps the rest, and leaves the original alone', () => {
    const incoming = new Headers({
      cookie: 'lineup.session_token=abc',
      origin: 'https://web.example.com',
      'if-none-match': 'W/"1"',
      'x-forwarded-for': '1.2.3.4',
    });
    const headers = forwardedHeaders(incoming, target, SECRET);
    expect(headers.get('cookie')).toBe('lineup.session_token=abc');
    expect(headers.get('origin')).toBe('https://web.example.com');
    expect(headers.get('if-none-match')).toBe('W/"1"');
    expect(incoming.get('x-forwarded-for')).toBe('1.2.3.4');
  });
});
