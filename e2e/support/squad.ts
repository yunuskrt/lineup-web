import { type Api, unwrap } from '@/e2e/support/api';
import {
  FIRST_SEASON_START,
  LAST_SEASON_START,
  SQUAD_SIZE,
} from '@/lib/api/schemas/common';
import type { ApiResult } from '@/types/api';
import type { MatchIdentity, Side } from '@/types/match';
import type { RevealedPlayer } from '@/types/player';

const ANY_MATCH = {
  competitionIds: [],
  clubIds: [],
  era: { from: FIRST_SEASON_START, to: LAST_SEASON_START },
};

// The archive and practice are both Pro
function needPro<T>(result: ApiResult<T>): T {
  if (!result.success && result.error.reason === 'pro_required') {
    throw new Error('Pro is locked: these tests need PRO_ENABLED=false.');
  }
  return unwrap(result);
}

export async function newestMatch(api: Api): Promise<MatchIdentity> {
  const [match] = needPro(await api.matches({ limit: 1 })).entries;
  if (!match) throw new Error('The archive is empty.');
  return match;
}

// A practice run ended at once: its summary lists the XI
export async function learnXi(
  api: Api,
  matchId: string,
  side: Side = 'home',
): Promise<RevealedPlayer[]> {
  const started = await api.startSolo({
    ...ANY_MATCH,
    matchId,
    practice: true,
  });
  const { sessionId } = needPro(started);
  unwrap(await api.pickSide(sessionId, side));
  const { missed } = unwrap(await api.quit(sessionId));
  if (missed?.length !== SQUAD_SIZE) {
    throw new Error(`The summary lists ${missed?.length ?? 'no'} players.`);
  }
  return missed;
}
