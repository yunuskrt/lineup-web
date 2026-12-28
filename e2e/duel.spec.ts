import type { Page } from '@playwright/test';
import { connectionOf } from '@/e2e/support/connection';
import {
  expectTurn,
  nameInTurn,
  readTurn,
  startDuel,
} from '@/e2e/support/duel';
import { ROUND_WAIT } from '@/e2e/support/game';
import {
  countOf,
  type Message,
  namedIn,
  recordMessages,
  SOCKET_SOURCE,
} from '@/e2e/support/messages';
import { expect, type Seat, test } from '@/e2e/support/test';
import type { RevealedPlayer } from '@/types/player';

// Render passes a lost connection on with the next ping
const NOTICE_WAIT = { timeout: 20_000 };
// The same, and the 20 s the player has to come back
const FORFEIT_WAIT = { timeout: 45_000 };
// The server's two messages that bring a new clock
const CLOCK_START = /"(roundStarted|turnChanged)"/;
const ENDED_AWAY = 'The duel ended while you were away';

function namedRows(page: Page) {
  return page
    .getByRole('list', { name: 'Named in order' })
    .getByRole('listitem');
}

async function expectDrawOnProfile({ page }: Seat) {
  // The duel is saved just after its result is shown
  await expect(async () => {
    await page.goto('/profile');
    const record = page.getByRole('region', { name: 'Duel record' });
    // Won, drawn, lost
    await expect(record.getByRole('definition')).toHaveText(['0', '1', '0'], {
      timeout: 5_000,
    });
  }).toPass({ timeout: 20_000 });
  const games = page
    .getByRole('list', { name: 'History' })
    .getByRole('listitem');
  await expect(games).toHaveCount(1);
  await expect(games).toContainText('Draw');
  await expect(games).toContainText('11 of 11');
}

test(
  'naming all eleven in turns is a draw, kept on both profiles',
  { tag: '@phone' },
  async ({ host, newRival, scout }) => {
    test.setTimeout(90_000);
    const friend = await newRival();
    const duel = await startDuel(host, friend, scout);
    const finders: Seat[] = [];
    let { turn } = duel;

    for (const { name } of duel.xi.slice(0, -1)) {
      finders.push(turn.active);
      turn = await nameInTurn(turn, name);
    }
    finders.push(turn.active);
    await turn.active.game.guess(duel.xi[10].name);

    for (const [seat, other] of [
      [host, friend],
      [friend, host],
    ]) {
      await expect(seat.game.result('Draw')).toBeVisible();
      const rows = namedRows(seat.page);
      await expect(rows).toHaveCount(11);
      for (const [index, { name }] of duel.xi.entries()) {
        const isOwn = finders[index] === seat;
        const row = rows.nth(index);
        await expect(row.getByText(name, { exact: true })).toBeAttached();
        await expect(
          row.getByText(isOwn ? 'You' : other.handle, { exact: true }),
        ).toBeAttached();
        await expect(
          seat.game.slotOf(name, isOwn ? 'you' : 'opponent'),
        ).toBeAttached();
      }
    }
    await Promise.all([host, friend].map(expectDrawOnProfile));
  },
);

test('a player who never answers loses three lives and the duel', async ({
  host,
  newRival,
  scout,
}) => {
  test.setTimeout(120_000);
  const friend = await newRival();
  const duel = await startDuel(host, friend, scout);
  const named = duel.xi.map(({ name }) => name);
  let { turn } = duel;

  // The first to play names, so the other one is idle
  const { active: player, waiting: idle } = turn;
  for (const livesLeft of [2, 1]) {
    await nameInTurn(turn, named.shift() ?? '');
    await expect(player.game.turn('you')).toBeVisible(ROUND_WAIT);
    turn = await readTurn(player, idle);
    expect(turn.active).toBe(player);
    // Each screen holds the lives of both
    for (const { game } of [player, idle]) {
      await expect(game.lives(3)).toHaveCount(1);
      await expect(game.lives(livesLeft)).toHaveCount(1);
    }
  }
  await nameInTurn(turn, named.shift() ?? '');

  const won = player.game.result('You won');
  await expect(won).toBeVisible(ROUND_WAIT);
  await expect(won).toContainText(`${idle.handle} ran out of lives.`);
  const lost = idle.game.result('You lost');
  await expect(lost).toBeVisible();
  for (const { game, page } of [player, idle]) {
    await expect(game.lives(3)).toHaveCount(1);
    await expect(game.lives(0)).toHaveCount(1);
    await expect(namedRows(page)).toHaveCount(3);
  }
});

test('a wrong name and a repeated name change nothing', async ({
  host,
  newRival,
  scout,
}) => {
  const friend = await newRival();
  const heard = recordMessages(host.page);
  const { turn: first, xi } = await startDuel(host, friend, scout);
  const turn = await nameInTurn(first, xi[0].name);
  const { active, waiting } = turn;
  const clockStarts = await countOf(heard, CLOCK_START);
  expect(clockStarts).toBeGreaterThan(0);

  await active.game.guess(xi[0].name);
  await expect(active.game.toast('Already named')).toBeVisible();
  await active.game.guess('Zzz Nobody');
  await expect(active.game.toast('Not in this XI')).toBeVisible();

  await expectTurn(turn);
  expect(await countOf(heard, CLOCK_START)).toBe(clockStarts);
  for (const { game } of [active, waiting]) {
    await expect(game.lives(3)).toHaveCount(2);
    await expect(game.emptySlots).toHaveCount(10);
  }
  await expect(active.game.input).toBeEditable();
  await expect(waiting.game.input).toBeHidden();
  await expect(
    waiting.page.getByText(`Waiting for ${active.handle}`),
  ).toBeVisible();

  await nameInTurn(turn, xi[1].name);
});

test('quitting forfeits the duel', async ({ host, newRival, scout }) => {
  const friend = await newRival();
  await startDuel(host, friend, scout);

  await host.page.getByRole('button', { name: 'Quit' }).click();
  const dialog = host.page.getByRole('alertdialog', {
    name: 'Forfeit this duel?',
  });
  await dialog.getByRole('button', { name: 'Forfeit' }).click();

  await expect(host.game.result('You left')).toBeVisible();
  const won = friend.game.result('Opponent left');
  await expect(won).toBeVisible();
  await expect(won).toContainText(`${host.handle} left the duel.`);
});

test('a reload comes back to the same duel', async ({
  host,
  newRival,
  scout,
}) => {
  const friend = await newRival();
  const { turn: first, xi } = await startDuel(host, friend, scout);
  const second = await nameInTurn(first, xi[0].name);
  const { active, waiting } = await nameInTurn(second, xi[1].name);

  await waiting.page.reload();
  await expect(waiting.game.slotOf(xi[0].name, 'opponent')).toBeAttached();
  await expect(waiting.game.slotOf(xi[1].name, 'you')).toBeAttached();
  await expect(waiting.game.emptySlots).toHaveCount(9);

  await nameInTurn(await readTurn(active, waiting), xi[2].name);
});

test('a short loss of connection does not end the duel', async ({
  host,
  newRival,
  scout,
}) => {
  test.setTimeout(90_000);
  const friend = await newRival();
  const connection = await connectionOf(friend.page);
  const { turn: first, xi } = await startDuel(host, friend, scout);
  const nextName = xi[1].name;
  // The one who stays needs the turn, to play on alone
  if (first.active === friend) await nameInTurn(first, xi[0].name);

  await connection.cut();
  await expect(friend.game.gate('Reconnecting')).toBeVisible();
  await host.game.guess(nextName);
  await expect(host.game.slotOf(nextName, 'you')).toBeAttached();
  await expect(friend.game.slotOf(nextName, 'opponent')).toHaveCount(0);
  const chip = host.page.getByText(/^Reconnecting, \d+s$/);
  await expect(chip).toBeVisible(NOTICE_WAIT);

  await connection.restore();
  await expect(friend.game.gate('Reconnecting')).toBeHidden();
  await expect(friend.game.slotOf(nextName, 'opponent')).toBeAttached();
  await expect(chip).toHaveCount(0);

  // The clock ran on meanwhile: a new turn has all its time
  const { waiting } = await readTurn(host, friend);
  await expect(waiting.game.turn('you')).toBeVisible(ROUND_WAIT);
  await nameInTurn(await readTurn(host, friend), xi[2].name);
});

test('a player who stays away loses the duel', async ({
  host,
  newRival,
  scout,
}) => {
  test.setTimeout(90_000);
  const friend = await newRival();
  const connection = await connectionOf(friend.page);
  const { turn, xi } = await startDuel(host, friend, scout);
  await nameInTurn(turn, xi[0].name);

  await connection.cut();
  await expect(friend.game.gate('Reconnecting')).toBeVisible();
  await expect(host.game.result('Opponent left')).toBeVisible(FORFEIT_WAIT);

  await connection.restore();
  // The page has stopped trying by now, or is about to
  const tryAgain = friend.page.getByRole('button', { name: 'Try again' });
  const ended = friend.game.gate(ENDED_AWAY);
  await expect(tryAgain.or(ended)).toBeVisible();
  if (await tryAgain.isVisible()) await tryAgain.click();
  await expect(ended).toContainText('You lost. 1 of 11 named.');
});

test('neither browser is sent a player who is not yet named', async ({
  host,
  newRival,
  scout,
}) => {
  const friend = await newRival();
  const heard = [host, friend].map(({ page }) => recordMessages(page));
  const { turn: first, xi } = await startDuel(host, friend, scout);
  let turn = first;

  async function expectSecret(messages: Message[], unnamed: RevealedPlayer[]) {
    for (const player of unnamed) {
      expect(await namedIn(messages, player), player.name).toEqual([]);
    }
  }

  for (const messages of heard) {
    expect(messages.map(({ source }) => source)).toContain(SOCKET_SOURCE);
    await expectSecret(messages, xi);
  }
  for (const index of [0, 1, 2]) {
    turn = await nameInTurn(turn, xi[index].name);
    for (const messages of heard) {
      // Proves the search below would see a name
      expect(await namedIn(messages, xi[index])).toContain(SOCKET_SOURCE);
      await expectSecret(messages, xi.slice(index + 1));
    }
  }
});
