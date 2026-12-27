import type { BrowserContext } from '@playwright/test';
import { gameOf } from '@/e2e/support/game';
import { learnXi, newestMatch } from '@/e2e/support/squad';
import { expect, test } from '@/e2e/support/test';
import { soloGuessResponseSchema } from '@/lib/api/schemas/solo';
import type { RevealedPlayer } from '@/types/player';
import type { SoloSession } from '@/types/solo';

const DIRECTORY_PATH = '/api/catalog/players';
// Files of the build are the same for every match
const READ_TYPES = ['document', 'fetch', 'xhr'];
// 15 s a round, and time for the server's answer
const ROUND_WAIT = { timeout: 25_000 };

type Answer = { path: string; text: Promise<string> };

function recordAnswers(context: BrowserContext): Answer[] {
  const answers: Answer[] = [];
  context.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (path === DIRECTORY_PATH) return;
    if (!READ_TYPES.includes(response.request().resourceType())) return;
    answers.push({ path, text: response.text() });
  });
  return answers;
}

async function pathsNaming(answers: Answer[], player: RevealedPlayer) {
  const texts = await Promise.all(answers.map(({ text }) => text));
  return answers
    .filter(
      (_, index) =>
        texts[index].includes(player.name) ||
        texts[index].includes(player.directoryKey),
    )
    .map(({ path }) => path);
}

test(
  'naming all eleven is a perfect clear, kept on the profile',
  { tag: '@phone' },
  async ({ page, guest, scout }) => {
    const match = await newestMatch(guest.api);
    const [picked, ...typed] = await learnXi(scout, match.id);
    const game = gameOf(page);
    await page.goto(`/play/solo?match=${match.id}`);
    await game.sideButton(match.home, 'home').click();

    // Picked from the list with the keyboard, not typed out
    await expect(game.input).toBeEditable();
    await game.input.fill(picked.name.slice(0, -1));
    const option = page
      .getByRole('option', { name: picked.name, exact: true })
      .first();
    await expect(async () => {
      await game.input.press('ArrowDown');
      await expect(option).toHaveAttribute('aria-selected', 'true', {
        timeout: 100,
      });
    }).toPass({ timeout: 10_000, intervals: [100] });
    const sent = page.waitForRequest(/\/guesses$/);
    await game.input.press('Enter');
    expect((await sent).postDataJSON()).toMatchObject({ guess: picked.name });
    await expect(game.slotOf(picked.name)).toBeAttached();
    await expect(game.input).toHaveValue('');

    for (const { name } of typed.slice(0, -1)) await game.nameNewPlayer(name);
    await game.guess(typed[typed.length - 1].name);

    await expect(
      page.getByRole('heading', { name: 'Perfect clear' }),
    ).toBeVisible();
    await expect(page.getByText('You named 11 of 11.')).toBeVisible();

    await page.goto('/profile');
    const runs = page
      .getByRole('list', { name: 'History' })
      .getByRole('listitem');
    await expect(runs).toHaveCount(1);
    await expect(runs).toContainText('Perfect clear');
    await expect(runs).toContainText('11 of 11');
    await expect(runs).toContainText(match.home.shortName);
  },
);

test('a wrong name and a repeated name cost nothing', async ({
  page,
  guest,
  scout,
}) => {
  const match = await newestMatch(guest.api);
  const [player] = await learnXi(scout, match.id);
  const game = gameOf(page);
  const sessions: SoloSession[] = [];
  page.on('response', async (response) => {
    if (!response.url().endsWith('/guesses')) return;
    const { data } = await response.json();
    sessions.push(soloGuessResponseSchema.parse(data).session);
  });

  await page.goto(`/play/solo?match=${match.id}`);
  await game.sideButton(match.home, 'home').click();
  // Its answer holds the round the mistakes are made in
  await game.nameNewPlayer(player.name);

  await game.guess('Zzz Nobody');
  await expect(game.toast('Not in this XI')).toBeVisible();
  await game.guess(player.name);
  await expect(game.toast('Already named')).toBeVisible();

  await expect(game.lives(3)).toBeVisible();
  await expect(game.emptySlots).toHaveCount(10);
  await expect.poll(() => sessions.length).toBe(3);
  const [{ round }] = sessions;
  expect(round).not.toBeNull();
  expect(sessions.map((session) => session.round)).toEqual([
    round,
    round,
    round,
  ]);
  expect(sessions.map(({ lives }) => lives)).toEqual([3, 3, 3]);
});

test('the clock alone ends a run, and the full XI can be revealed', async ({
  page,
  guest,
  scout,
}) => {
  test.setTimeout(120_000);
  const match = await newestMatch(guest.api);
  const xi = await learnXi(scout, match.id);
  const game = gameOf(page);
  await page.goto(`/play/solo?match=${match.id}`);
  await game.sideButton(match.home, 'home').click();

  await expect(game.lives(3)).toBeVisible();
  await expect(game.lives(2)).toBeVisible(ROUND_WAIT);
  await expect(game.lives(1)).toBeVisible(ROUND_WAIT);
  await expect(page.getByRole('heading', { name: 'Run over' })).toBeVisible(
    ROUND_WAIT,
  );
  await expect(page.getByText('You named 0 of 11.')).toBeVisible();
  await expect(game.emptySlots).toHaveCount(11);

  await page.getByRole('button', { name: 'Reveal the full XI' }).click();
  await expect(page.getByText('Showing the 11 you missed.')).toBeVisible();
  for (const { name } of xi) {
    await expect(game.slotOf(`${name}, missed`)).toBeAttached();
  }
});

test('no answer from the server gives away a player not yet named', async ({
  page,
  context,
  guest,
  scout,
}) => {
  const match = await newestMatch(guest.api);
  const xi = await learnXi(scout, match.id);
  const answers = recordAnswers(context);
  const game = gameOf(page);

  async function expectSecret(unnamed: RevealedPlayer[]) {
    for (const player of unnamed) {
      expect(await pathsNaming(answers, player), player.name).toEqual([]);
    }
  }

  await page.goto(`/play/solo?match=${match.id}`);
  await game.sideButton(match.home, 'home').click();
  // Live only once the side's answer is in
  await expect(game.input).toBeEditable();
  expect(answers.some(({ path }) => path.endsWith('/side'))).toBe(true);
  await expectSecret(xi);

  for (const index of [0, 1, 2]) {
    await game.nameNewPlayer(xi[index].name);
    // Proves the search below would see a name
    expect(await pathsNaming(answers, xi[index])).not.toEqual([]);
    await expectSecret(xi.slice(index + 1));
  }
});
