import { gameOf } from '@/e2e/support/game';
import { newestMatch } from '@/e2e/support/squad';
import { expect, test } from '@/e2e/support/test';
import { playMatchLabel } from '@/lib/archive';

test('a search finds a match, and Play starts that match', async ({
  page,
  visitor,
}) => {
  const match = await newestMatch(visitor.api);
  const { home, away } = match;

  await page.goto('/archive');
  await page
    .getByRole('searchbox', { name: 'Search the archive' })
    .fill(`${home.name} ${away.name}`);
  const rows = page
    .getByRole('list', { name: 'Matches, newest first' })
    .getByRole('listitem');
  await expect(rows.filter({ hasNotText: home.name })).toHaveCount(0);
  await expect(rows.filter({ hasNotText: away.name })).toHaveCount(0);
  await page
    .getByRole('button', { name: playMatchLabel(match), exact: true })
    .click();

  await expect(page).toHaveURL(new RegExp(`/play/solo\\?.*match=${match.id}`));
  const game = gameOf(page);
  await expect(game.sideButton(home, 'home')).toBeVisible();
  await expect(game.sideButton(away, 'away')).toBeVisible();
});
