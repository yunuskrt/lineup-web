import { type Api, unwrap } from '@/e2e/support/api';
import { ARCHIVE_PAGE_MAX } from '@/lib/api/schemas/catalog';
import {
  FIRST_SEASON_START,
  LAST_SEASON_START,
  SQUAD_SIZE,
} from '@/lib/api/schemas/common';
import type { ApiResult } from '@/types/api';
import type { Filters } from '@/types/filters';
import type { ClubRef, MatchIdentity, Side } from '@/types/match';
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

// Filters that leave this match and no other
export type LonelyMatch = {
  match: MatchIdentity;
  team: ClubRef;
  filters: Filters;
};

// Teams with a single match in one Euro, found now
export async function lonelyMatches(
  api: Api,
  count: number,
): Promise<LonelyMatch[]> {
  const { competitions } = unwrap(await api.filterOptions());
  const euro = competitions.find(({ kind }) => kind === 'euro');
  const lonely = new Map<string, LonelyMatch>();

  for (const season of euro?.seasonStarts ?? []) {
    if (!euro || lonely.size >= count) break;
    const { entries, nextCursor } = needPro(
      await api.matches({
        competitionId: euro.id,
        from: season,
        to: season,
        limit: ARCHIVE_PAGE_MAX,
      }),
    );
    // Counting on half a list would be wrong
    if (nextCursor !== null) continue;

    for (const match of entries) {
      for (const team of [match.home, match.away]) {
        const played = entries.filter(
          ({ home, away }) => home.id === team.id || away.id === team.id,
        );
        if (played.length > 1 || lonely.has(match.id)) continue;
        lonely.set(match.id, {
          match,
          team,
          filters: {
            competitionIds: [euro.id],
            clubIds: [team.id],
            era: { from: season, to: season },
          },
        });
      }
    }
  }

  if (lonely.size < count) {
    throw new Error(`Only ${lonely.size} Euro teams have a single match.`);
  }
  return [...lonely.values()].slice(0, count);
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
