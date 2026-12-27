import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ErrorReport } from '@/lib/observability/error-report';

const FILE = 'https://play.example/_next/static/chunks/a.js';

const CRASH: ErrorReport = {
  where: 'Page',
  type: 'TypeError',
  page: '/play/duel',
  digest: '2338461201',
  contract: null,
  frames: [
    { file: FILE, fn: 'newest', line: 1, column: 20 },
    { file: FILE, fn: '?', line: 1, column: 10 },
  ],
};

const DRIFT: ErrorReport = {
  ...CRASH,
  where: 'Contract',
  type: 'ContractError',
  digest: null,
  contract: { call: 'GET /profile', fields: ['data.name', 'data.stats'] },
  frames: [],
};

const fetchMock = vi.fn<typeof fetch>();

// What really leaves the browser, after Sentry's own steps
async function sent(report: ErrorReport) {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_SENTRY_ENVIRONMENT', 'staging');
  vi.stubEnv('NEXT_PUBLIC_RELEASE', 'c2e049a');
  const { sendReport } = await import('@/lib/observability/sentry');
  sendReport(report, 'https://key@sentry.example/42');
  await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
  const [url, init] = fetchMock.mock.calls[0];
  const [envelope, item, event] = String(init?.body)
    .split('\n')
    .map((line) => JSON.parse(line));
  return { url: String(url), init, envelope, item, event };
}

describe('sendReport', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('sends these fields and no others', async () => {
    const { envelope, item, event } = await sent(CRASH);
    expect(Object.keys(envelope).sort()).toEqual([
      'event_id',
      'sdk',
      'sent_at',
    ]);
    expect(item.type).toBe('event');
    expect(Object.keys(event).sort()).toEqual([
      'environment',
      'event_id',
      'exception',
      'level',
      'platform',
      'release',
      'sdk',
      'tags',
      'timestamp',
    ]);
    expect(event).toMatchObject({
      environment: 'staging',
      release: 'c2e049a',
      tags: { where: 'Page', page: '/play/duel', digest: '2338461201' },
      sdk: { settings: { infer_ip: 'never' } },
    });
  });

  it('puts the newest call last, as Sentry expects', async () => {
    const { event } = await sent(CRASH);
    const [{ type, value, stacktrace }] = event.exception.values;
    expect({ type, value }).toEqual({ type: 'TypeError', value: undefined });
    expect(stacktrace.frames).toEqual([
      { filename: FILE, function: '?', lineno: 1, colno: 10, in_app: true },
      {
        filename: FILE,
        function: 'newest',
        lineno: 1,
        colno: 20,
        in_app: true,
      },
    ]);
  });

  it('names a contract problem and groups by it', async () => {
    const { event } = await sent(DRIFT);
    expect(event.exception.values).toEqual([
      { type: 'ContractError', value: 'GET /profile: data.name, data.stats' },
    ]);
    expect(event.fingerprint).toEqual([
      'contract',
      'GET /profile',
      'data.name',
      'data.stats',
    ]);
  });

  it('sends no cookie and no address of the page', async () => {
    const { url, init } = await sent(CRASH);
    expect(url).toMatch(/^https:\/\/sentry\.example\/api\/42\/envelope\//);
    expect(init?.credentials).toBeUndefined();
    expect(init?.referrerPolicy).toBe('strict-origin');
  });
});
