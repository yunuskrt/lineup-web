import { expectMatch, readTurn, startStep } from '@/e2e/support/duel';
import { lonelyMatches } from '@/e2e/support/squad';
import { expect, type Seat, test } from '@/e2e/support/test';
import type { Filters } from '@/types/filters';

// In order: side by side they'd be paired with each other
test.describe.configure({ mode: 'default' });

async function enterQueue({ page }: Seat, filters: Filters) {
  await page.goto(startStep(filters));
  await page.getByRole('button', { name: 'Find an opponent' }).click();
}

// The queue takes whoever waits, so a visitor may be in it
async function expectPairedWith(seat: Seat, rival: Seat) {
  const card = seat.page.getByRole('region', { name: /'s filters$/ });
  const title = await card.getAttribute('aria-label');
  if (title === `${rival.handle}'s filters`) return;
  throw new Error(
    `A stranger was in the queue: ${title?.replace("'s filters", '')}. Not a bug: run it again.`,
  );
}

async function winnerOnScreen(seat: Seat, rival: Seat): Promise<Seat> {
  const flip = seat.game.gate(/filters won$/);
  const title = await flip.getAttribute('aria-label');
  if (title === 'Your filters won') return seat;
  expect(title).toBe(`${rival.handle}'s filters won`);
  return rival;
}

test('two players are paired, and one of their filter sets is used', async ({
  host,
  newRival,
  scout,
}) => {
  const [ours, theirs] = await lonelyMatches(scout, 2);
  const rival = await newRival();
  await Promise.all([
    enterQueue(host, ours.filters),
    enterQueue(rival, theirs.filters),
  ]);
  await Promise.all([
    expectPairedWith(host, rival),
    expectPairedWith(rival, host),
  ]);

  const flips = Promise.all([
    winnerOnScreen(host, rival),
    winnerOnScreen(rival, host),
  ]);
  for (const { page } of [host, rival]) {
    await page.getByRole('button', { name: 'Lock in filters' }).click();
  }
  const [seenByHost, seenByRival] = await flips;
  expect(seenByRival.handle).toBe(seenByHost.handle);

  await readTurn(host, rival);
  const { match } = seenByHost === host ? ours : theirs;
  await expectMatch([host, rival], match);
});

test('cancelling the search goes back with the filters kept', async ({
  host,
  scout,
}) => {
  const [{ team, filters }] = await lonelyMatches(scout, 1);
  await enterQueue(host, filters);
  await host.game
    .gate('Finding an opponent')
    .getByRole('button', { name: 'Cancel' })
    .click();

  await expect(
    host.page.getByRole('button', { name: 'Find an opponent' }),
  ).toBeVisible();
  const summary = host.page.getByRole('region', { name: 'Ready to play' });
  await expect(summary.getByText('Duel', { exact: true })).toBeVisible();
  await expect(summary.getByText('Euro', { exact: true })).toBeVisible();
  await expect(summary.getByText(team.name, { exact: true })).toBeVisible();
  await expect(summary).toContainText(String(filters.era.from));
});
