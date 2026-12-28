import { describe, expect, it, vi } from 'vitest';
import type { Api } from '@/e2e/support/api';
import { learnXi, lonelyMatches, newestMatch } from '@/e2e/support/squad';

const XI = Array.from({ length: 11 }, (_, slot) => ({ name: `P${slot}` }));

const ok = (data: unknown) => ({ success: true, data });
const LOCKED = {
  success: false,
  error: {
    code: 'forbidden',
    message: 'Needs Pro.',
    retryAfterMs: null,
    reason: 'pro_required',
  },
};

function fakeApi(answers: Record<string, unknown>) {
  const startSolo = vi.fn(async () => answers.start);
  const pickSide = vi.fn(async () => ok({}));
  const api = {
    matches: async () => answers.matches,
    startSolo,
    pickSide,
    quit: async () => ok({ missed: answers.missed }),
  };
  return { api: api as unknown as Api, startSolo, pickSide };
}

describe('newestMatch', () => {
  it('says which switch to turn off when the archive is locked', async () => {
    const { api } = fakeApi({ matches: LOCKED });
    await expect(newestMatch(api)).rejects.toThrow('PRO_ENABLED=false');
  });

  it('says so when the archive is empty', async () => {
    const { api } = fakeApi({ matches: ok({ entries: [] }) });
    await expect(newestMatch(api)).rejects.toThrow('The archive is empty.');
  });
});

describe('lonelyMatches', () => {
  const EURO = { id: 'euro', kind: 'euro', seasonStarts: [2000, 2004] };
  const match = (id: string, home: string, away: string) => ({
    id,
    home: { id: home },
    away: { id: away },
  });
  type Page = { entries: unknown[]; nextCursor: string | null };

  function poolOf(
    pages: Record<number, Page>,
    competitions: unknown[] = [EURO],
  ) {
    const matches = vi.fn(async ({ from }: { from: number }) =>
      ok(pages[from]),
    );
    const api = {
      filterOptions: async () => ok({ competitions }),
      matches,
    };
    return { api: api as unknown as Api, matches };
  }

  const EURO_2000 = {
    entries: [
      match('m1', 'france', 'spain'),
      match('m2', 'france', 'italy'),
      match('m3', 'italy', 'turkey'),
    ],
    nextCursor: null,
  };
  const EURO_2004 = {
    entries: [match('m4', 'greece', 'latvia')],
    nextCursor: null,
  };

  it('finds a team with one match, and the filters that leave it', async () => {
    const { api, matches } = poolOf({ 2000: EURO_2000 });
    const [first, second] = await lonelyMatches(api, 2);
    expect(first).toMatchObject({
      match: { id: 'm1' },
      team: { id: 'spain' },
      filters: {
        competitionIds: ['euro'],
        clubIds: ['spain'],
        era: { from: 2000, to: 2000 },
      },
    });
    expect(second).toMatchObject({
      match: { id: 'm3' },
      team: { id: 'turkey' },
    });
    expect(matches).toHaveBeenCalledTimes(1);
    // A whole Euro fits on the largest page only
    expect(matches).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 50 }),
    );
  });

  it('gives no more than it was asked for', async () => {
    const { api } = poolOf({ 2000: EURO_2000 });
    expect(await lonelyMatches(api, 1)).toHaveLength(1);
  });

  it('gives a match once, even if both teams have no other', async () => {
    const { api } = poolOf({ 2000: EURO_2004, 2004: EURO_2004 });
    await expect(lonelyMatches(api, 2)).rejects.toThrow('Only 1 Euro teams');
  });

  it('skips a Euro whose list is not complete', async () => {
    const { api } = poolOf({
      2000: { ...EURO_2000, nextCursor: 'more' },
      2004: EURO_2004,
    });
    const [found] = await lonelyMatches(api, 1);
    expect(found.match.id).toBe('m4');
  });

  it('says so when the pool has no Euro', async () => {
    const { api } = poolOf({}, [{ ...EURO, kind: 'league' }]);
    await expect(lonelyMatches(api, 1)).rejects.toThrow('Only 0 Euro teams');
  });
});

describe('learnXi', () => {
  const start = ok({ sessionId: 's1' });

  it('reads the XI of the side asked for, from a practice run', async () => {
    const { api, startSolo, pickSide } = fakeApi({ start, missed: XI });
    expect(await learnXi(api, 'm1', 'away')).toEqual(XI);
    expect(startSolo).toHaveBeenCalledWith(
      expect.objectContaining({ matchId: 'm1', practice: true }),
    );
    expect(pickSide).toHaveBeenCalledWith('s1', 'away');
  });

  it('says which switch to turn off when practice is locked', async () => {
    const { api } = fakeApi({ start: LOCKED });
    await expect(learnXi(api, 'm1')).rejects.toThrow('PRO_ENABLED=false');
  });

  it.each([
    ['no', null],
    ['10', XI.slice(1)],
  ])('stops when the summary lists %s players', async (count, missed) => {
    const { api } = fakeApi({ start, missed });
    await expect(learnXi(api, 'm1')).rejects.toThrow(`lists ${count} players`);
  });
});
