import { expectMatch, openRoom, readTurn } from '@/e2e/support/duel';
import { lonelyMatches } from '@/e2e/support/squad';
import { expect, type Seat, test } from '@/e2e/support/test';

// Never given to a room: the server draws at random
const NO_ROOM = 'ZZZZZZ';
const REFUSED = "Couldn't join the room";

async function typeCode({ page }: Seat, code: string) {
  await page.goto('/play');
  const row = page.getByRole('region', { name: 'Have a room code?' });
  await row.getByRole('textbox', { name: 'Room code' }).fill(code);
  await row.getByRole('button', { name: 'Join' }).click();
}

for (const way of ['link', 'code'] as const) {
  test(`a friend joins with the ${way}, on the creator's filters`, async ({
    host,
    newRival,
    scout,
  }) => {
    const [{ match, team, filters }] = await lonelyMatches(scout, 1);
    const friend = await newRival();
    const code = await openRoom(host, filters);

    if (way === 'link') {
      await host.page
        .context()
        .grantPermissions(['clipboard-read', 'clipboard-write']);
      await host.page.getByRole('button', { name: 'Copy link' }).click();
      await expect(
        host.page.getByRole('button', { name: 'Copied' }),
      ).toBeVisible();
      const link = await host.page.evaluate(() =>
        navigator.clipboard.readText(),
      );
      await friend.page.goto(link);
    } else {
      await typeCode(friend, code);
    }

    // On screen for two seconds, on both at once
    await Promise.all([
      expect(host.game.gate('Playing your room')).toContainText(team.name),
      expect(friend.game.gate(`Playing ${host.handle}'s room`)).toContainText(
        team.name,
      ),
    ]);
    await readTurn(host, friend);
    await expectMatch([host, friend], match);
  });
}

test('a wrong code says so, and stays in the box', async ({ host }) => {
  await typeCode(host, NO_ROOM);
  const refused = host.game.gate(REFUSED);
  await expect(refused).toContainText('No open room has that code.');
  await refused.getByRole('button', { name: 'Back to play' }).click();
  await expect(
    host.page.getByRole('textbox', { name: 'Room code' }),
  ).toHaveValue(NO_ROOM);
});

test("a third player can't join a full room", async ({
  host,
  newRival,
  scout,
}) => {
  const [{ filters }] = await lonelyMatches(scout, 1);
  const [friend, third] = [await newRival(), await newRival()];
  const code = await openRoom(host, filters);
  await friend.page.goto(`/play/duel?room=${code}`);
  await readTurn(host, friend);

  await third.page.goto(`/play/duel?room=${code}`);
  await expect(third.game.gate(REFUSED)).toContainText(
    'It may have closed or filled up',
  );
  // The two who are playing notice nothing
  await readTurn(host, friend);
});
