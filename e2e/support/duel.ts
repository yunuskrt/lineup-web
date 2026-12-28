import { expect } from '@playwright/test';
import type { Api } from '@/e2e/support/api';
import { learnXi, lonelyMatches } from '@/e2e/support/squad';
import type { Seat } from '@/e2e/support/test';
import { FILTER_PARAMS } from '@/lib/filters';
import type { Filters } from '@/types/filters';
import type { MatchIdentity } from '@/types/match';
import type { RevealedPlayer } from '@/types/player';

// Both read off the screens, never worked out
export type Turn = { active: Seat; waiting: Seat };

export function startStep({ competitionIds, clubIds, era }: Filters): string {
  const params = new URLSearchParams({
    [FILTER_PARAMS.mode]: 'duel',
    step: 'start',
  });
  for (const id of competitionIds) params.append(FILTER_PARAMS.competition, id);
  for (const id of clubIds) params.append(FILTER_PARAMS.club, id);
  params.set(FILTER_PARAMS.from, String(era.from));
  params.set(FILTER_PARAMS.to, String(era.to));
  return `/play?${params}`;
}

export async function openRoom({ page }: Seat, filters: Filters) {
  await page.goto(startStep(filters));
  await page.getByRole('button', { name: 'Create room' }).click();
  // Read out letter by letter: "Room code K 7 Q M 2 X"
  const label = await page
    .getByLabel(/^Room code( [A-Z0-9]){6}$/)
    .getAttribute('aria-label');
  return (label ?? '').replace('Room code ', '').replaceAll(' ', '');
}

export async function expectMatch(seats: Seat[], match: MatchIdentity) {
  for (const { page } of seats) {
    const header = page.getByRole('region', { name: 'Match' });
    await expect(header).toContainText(match.home.name);
    await expect(header).toContainText(match.away.name);
  }
}

export async function expectTurn({ active, waiting }: Turn) {
  await expect(active.game.turn('you')).toBeVisible();
  await expect(waiting.game.turn('opponent')).toBeVisible();
}

export async function readTurn(one: Seat, other: Seat): Promise<Turn> {
  const { game } = one;
  await expect(game.turn('you').or(game.turn('opponent'))).toBeVisible();
  const isOne = await game.turn('you').isVisible();
  const turn = isOne
    ? { active: one, waiting: other }
    : { active: other, waiting: one };
  await expectTurn(turn);
  return turn;
}

// Ends the turn: gives back the next one
export async function nameInTurn(turn: Turn, name: string): Promise<Turn> {
  const { active, waiting } = turn;
  await active.game.guess(name);
  await expect(active.game.slotOf(name, 'you')).toBeAttached();
  await expect(waiting.game.slotOf(name, 'opponent')).toBeAttached();
  const next = { active: waiting, waiting: active };
  await expectTurn(next);
  return next;
}

type Duel = { turn: Turn; xi: RevealedPlayer[] };

// Into play through a private room, on a known match
export async function startDuel(
  host: Seat,
  friend: Seat,
  scout: Api,
): Promise<Duel> {
  const [{ match, filters }] = await lonelyMatches(scout, 1);
  const xis = {
    home: await learnXi(scout, match.id, 'home'),
    away: await learnXi(scout, match.id, 'away'),
  };

  const code = await openRoom(host, filters);
  await friend.page.goto(`/play/duel?room=${code}`);

  const naming = (team: string) =>
    host.page.getByText(`You're naming ${team}'s starting XI.`);
  const home = naming(match.home.name);
  await expect(home.or(naming(match.away.name))).toBeAttached();
  const side = (await home.count()) > 0 ? 'home' : 'away';

  return { turn: await readTurn(host, friend), xi: xis[side] };
}
