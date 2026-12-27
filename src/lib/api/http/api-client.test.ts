import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiClient } from '@/lib/api/client';
import { createHttpApiClient } from '@/lib/api/http/api-client';
import {
  BAD_RESPONSE_ERROR,
  RUN_TIMEOUT_MS,
  WAKE_TIMEOUT_MS,
} from '@/lib/api/http/transport';
import { overviewFrom } from '@/lib/api/mock/overview';
import { reportContract } from '@/lib/observability/reporter';
import type { ApiResult } from '@/types/api';

vi.mock('@/lib/observability/reporter');

const BASE_URL = 'http://localhost:8080';

const NOT_FOUND = {
  success: false,
  error: { code: 'not_found', message: 'Not found.', retryAfterMs: null },
};

const SIGN_IN = { email: 'a@b.co', password: 'correct-horse' };
const SIGN_UP = { ...SIGN_IN, handle: 'yunus' };
const FILTERS = {
  competitionIds: ['ucl'],
  clubIds: [],
  era: { from: 2004, to: 2010 },
};

type Row = {
  name: string;
  call: (client: ApiClient) => Promise<ApiResult<unknown>>;
  method: 'GET' | 'POST';
  path: string;
  body?: unknown;
};

const ROWS: Row[] = [
  {
    name: 'config.getConfig',
    call: (c) => c.config.getConfig(),
    method: 'GET',
    path: '/config',
  },
  {
    name: 'auth.getSession',
    call: (c) => c.auth.getSession(),
    method: 'GET',
    path: '/auth/session',
  },
  {
    name: 'auth.signIn',
    call: (c) => c.auth.signIn(SIGN_IN),
    method: 'POST',
    path: '/auth/sign-in',
    body: SIGN_IN,
  },
  {
    name: 'auth.signUp',
    call: (c) => c.auth.signUp(SIGN_UP),
    method: 'POST',
    path: '/auth/sign-up',
    body: SIGN_UP,
  },
  {
    name: 'auth.continueAsGuest',
    call: (c) => c.auth.continueAsGuest(),
    method: 'POST',
    path: '/auth/guest',
  },
  {
    name: 'auth.upgradeGuest',
    call: (c) => c.auth.upgradeGuest(SIGN_UP),
    method: 'POST',
    path: '/auth/upgrade',
    body: SIGN_UP,
  },
  {
    name: 'auth.signOut',
    call: (c) => c.auth.signOut(),
    method: 'POST',
    path: '/auth/sign-out',
  },
  {
    name: 'auth.deleteAccount',
    call: (c) => c.auth.deleteAccount({ password: 'correct-horse' }),
    method: 'POST',
    path: '/auth/delete-account',
    body: { password: 'correct-horse' },
  },
  {
    name: 'auth.deleteAccount (guest)',
    call: (c) => c.auth.deleteAccount({}),
    method: 'POST',
    path: '/auth/delete-account',
    body: {},
  },
  {
    name: 'catalog.getFilterOptions',
    call: (c) => c.catalog.getFilterOptions(),
    method: 'GET',
    path: '/catalog/filter-options',
  },
  {
    name: 'catalog.getPlayerDirectory',
    call: (c) => c.catalog.getPlayerDirectory(),
    method: 'GET',
    path: '/catalog/players',
  },
  {
    name: 'catalog.getOverview',
    call: (c) => c.catalog.getOverview(),
    method: 'GET',
    path: '/catalog/overview',
  },
  {
    name: 'catalog.getArchive',
    call: (c) =>
      c.catalog.getArchive({ q: 'milan 2005', clubId: 'club-a', limit: 20 }),
    method: 'GET',
    path: '/catalog/matches?q=milan+2005&clubId=club-a&limit=20',
  },
  {
    name: 'solo.findMatch',
    call: (c) => c.solo.findMatch(FILTERS),
    method: 'POST',
    path: '/solo/sessions',
    body: FILTERS,
  },
  {
    name: 'solo.findMatch (picked)',
    call: (c) => c.solo.findMatch({ ...FILTERS, matchId: 'm-1' }),
    method: 'POST',
    path: '/solo/sessions',
    body: { ...FILTERS, matchId: 'm-1' },
  },
  {
    name: 'solo.chooseSide',
    call: (c) => c.solo.chooseSide('s-1', 'away'),
    method: 'POST',
    path: '/solo/sessions/s-1/side',
    body: { side: 'away' },
  },
  {
    name: 'solo.guess',
    call: (c) => c.solo.guess({ sessionId: 's-1', guess: 'Pirlo' }),
    method: 'POST',
    path: '/solo/sessions/s-1/guesses',
    body: { sessionId: 's-1', guess: 'Pirlo' },
  },
  {
    name: 'solo.syncSession',
    call: (c) => c.solo.syncSession('s-1'),
    method: 'GET',
    path: '/solo/sessions/s-1',
  },
  {
    name: 'solo.quit',
    call: (c) => c.solo.quit('s-1'),
    method: 'POST',
    path: '/solo/sessions/s-1/quit',
  },
  {
    name: 'solo.getSummary',
    call: (c) => c.solo.getSummary('s-1'),
    method: 'GET',
    path: '/solo/sessions/s-1/summary',
  },
  {
    name: 'solo.getAllowance',
    call: (c) => c.solo.getAllowance(),
    method: 'GET',
    path: '/solo/allowance',
  },
  {
    name: 'profile.getProfile',
    call: (c) => c.profile.getProfile(),
    method: 'GET',
    path: '/profile',
  },
  {
    name: 'profile.getHistory',
    call: (c) => c.profile.getHistory({ cursor: null, limit: 20 }),
    method: 'GET',
    path: '/profile/history?limit=20',
  },
];

const fetchMock = vi.fn<typeof fetch>();

function respondWith(body: unknown) {
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body)));
}

function lastCall(): { url: string; init: RequestInit } {
  const [url, init] = fetchMock.mock.calls.at(-1) ?? [];
  return { url: String(url), init: init ?? {} };
}

describe('createHttpApiClient', () => {
  const client = createHttpApiClient(BASE_URL);

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it('covers every REST call in the contract', () => {
    expect(ROWS).toHaveLength(23);
  });

  it.each(ROWS)('$name → $method $path', async (row) => {
    respondWith(NOT_FOUND);
    const result = await row.call(client);

    const { url, init } = lastCall();
    expect(url).toBe(`${BASE_URL}${row.path}`);
    expect(init.method).toBe(row.method);
    expect(init.credentials).toBe('include');
    expect(init.body).toBe(
      row.body === undefined ? undefined : JSON.stringify(row.body),
    );
    expect(result).toEqual(NOT_FOUND);
  });

  // Only the directory may be kept by the browser
  it('revalidates the directory and nothing else', async () => {
    for (const row of ROWS) {
      respondWith(NOT_FOUND);
      await row.call(client);
      const expected =
        row.name === 'catalog.getPlayerDirectory' ? 'no-cache' : 'no-store';
      expect(lastCall().init.cache, row.name).toBe(expected);
    }
  });

  it('sends the history cursor when it is set', async () => {
    respondWith(NOT_FOUND);
    await client.profile.getHistory({ cursor: 'h-9', limit: 5 });
    expect(lastCall().url).toBe(
      `${BASE_URL}/profile/history?cursor=h-9&limit=5`,
    );
  });

  it('reports a bad answer without ids or what was sent', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const row of ROWS) {
      vi.mocked(reportContract).mockClear();
      respondWith({ success: true, data: 'Paolo Maldini' });
      await row.call(client);
      expect(reportContract, row.name).toHaveBeenCalledOnce();
      const [call, fields] = vi.mocked(reportContract).mock.calls[0];
      expect(call, row.name).toMatch(
        /^(GET|POST) (\/(:sessionId|[a-z]+(-[a-z]+)*))+$/,
      );
      expect(fields.join(), row.name).toMatch(/^data$/);
    }
    vi.mocked(console.error).mockRestore();
  });

  it('encodes a session id in the path', async () => {
    respondWith(NOT_FOUND);
    await client.solo.syncSession('a/b?c');
    expect(lastCall().url).toBe(`${BASE_URL}/solo/sessions/a%2Fb%3Fc`);
  });

  it('reads a signed-out session as null', async () => {
    respondWith({ success: true, data: null });
    expect(await client.auth.getSession()).toEqual({
      success: true,
      data: null,
    });
  });

  it('parses a session', async () => {
    const user = {
      id: 'u-1',
      handle: 'guest-1abc2def',
      isGuest: true,
      emailVerified: false,
      tier: 'free',
    };
    respondWith({ success: true, data: { user } });
    expect(await client.auth.getSession()).toEqual({
      success: true,
      data: { user },
    });
  });

  describe('player directory', () => {
    const PLAYER = {
      key: 'Q2xmV3rT9kLmN0pZ_aB-cd',
      name: 'Oğuzhan Şimşek',
      imageUrl: 'https://cdn.lineup.gg/players/oguzhan-simsek.webp',
      terms: ['oguzhan simsek', 'simsek'],
    };

    it('parses the backend R5 shape', async () => {
      respondWith({ success: true, data: { players: [PLAYER] } });
      expect(await client.catalog.getPlayerDirectory()).toEqual({
        success: true,
        data: { players: [PLAYER] },
      });
    });

    // A player id in place of the key is drift
    it('refuses an entry carrying an id instead of a key', async () => {
      const drift = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { name, imageUrl, terms } = PLAYER;
      respondWith({
        success: true,
        data: { players: [{ id: 'player-uuid-1', name, imageUrl, terms }] },
      });
      expect(await client.catalog.getPlayerDirectory()).toEqual({
        success: false,
        error: BAD_RESPONSE_ERROR,
      });
      drift.mockRestore();
    });
  });

  describe('catalog overview', () => {
    const OVERVIEW = overviewFrom();

    it('parses the backend R7 shape', async () => {
      respondWith({ success: true, data: OVERVIEW });
      expect(await client.catalog.getOverview()).toEqual({
        success: true,
        data: OVERVIEW,
      });
    });

    // The grid and the demo key on it
    it('refuses a showcase player without a directory key', async () => {
      const drift = vi.spyOn(console, 'error').mockImplementation(() => {});
      const showcase = OVERVIEW.showcase;
      if (!showcase) throw new Error('The mock has a showcase');
      // JSON drops an undefined field
      const players = showcase.players.map((player) => ({
        ...player,
        directoryKey: undefined,
      }));
      respondWith({
        success: true,
        data: { ...OVERVIEW, showcase: { ...showcase, players } },
      });
      expect(await client.catalog.getOverview()).toEqual({
        success: false,
        error: BAD_RESPONSE_ERROR,
      });
      drift.mockRestore();
    });
  });

  // Any other call may be the one that wakes the server
  it('keeps the short limit for calls made during a run', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const short: string[] = [];
    for (const row of ROWS) {
      respondWith(NOT_FOUND);
      await row.call(client);
      if (timeout.mock.lastCall?.[0] === RUN_TIMEOUT_MS) short.push(row.name);
    }
    timeout.mockRestore();
    expect(short.sort()).toEqual([
      'solo.chooseSide',
      'solo.getSummary',
      'solo.guess',
      'solo.quit',
      'solo.syncSession',
    ]);
  });

  it('gives a mid-duel token the short limit', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    respondWith(NOT_FOUND);
    await client.auth.getGatewayToken(false);
    respondWith(NOT_FOUND);
    await client.auth.getGatewayToken(true);
    expect(timeout.mock.calls).toEqual([[WAKE_TIMEOUT_MS], [RUN_TIMEOUT_MS]]);
    timeout.mockRestore();
  });

  it('turns an empty answer into a void result', async () => {
    const done = { success: true, data: undefined };
    respondWith({ success: true, data: null });
    expect(await client.auth.signOut()).toEqual(done);
    respondWith({ success: true, data: null });
    expect(await client.auth.deleteAccount({})).toEqual(done);
  });
});
