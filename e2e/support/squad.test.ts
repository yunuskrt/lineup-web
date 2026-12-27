import { describe, expect, it, vi } from 'vitest';
import type { Api } from '@/e2e/support/api';
import { learnXi, newestMatch } from '@/e2e/support/squad';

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
