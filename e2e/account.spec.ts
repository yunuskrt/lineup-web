import type { Page } from '@playwright/test';
import { gameOf } from '@/e2e/support/game';
import { newAccount } from '@/e2e/support/player';
import { learnXi } from '@/e2e/support/squad';
import { expect, test } from '@/e2e/support/test';
import { soloMatchOfferSchema } from '@/lib/api/schemas/solo';
import type { SignInRequest } from '@/types/auth';

const WRONG_PASSWORD = 'not-the-password';

async function signIn(page: Page, { email, password }: SignInRequest) {
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('main').getByRole('button', { name: 'Sign in' }).click();
}

function historyOf(page: Page) {
  return page.getByRole('list', { name: 'History' }).getByRole('listitem');
}

test('a guest who creates an account keeps the run', async ({
  page,
  visitor,
  scout,
}) => {
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Continue as guest' }).click();
  await expect(page).toHaveURL('/play');

  // The card, as the radio itself is hidden
  await page.getByText('Solo', { exact: true }).click();
  await page.getByRole('button', { name: 'Next: start' }).click();
  const offered = page.waitForResponse(
    (answer) => new URL(answer.url()).pathname === '/api/solo/sessions',
  );
  await page.getByRole('button', { name: 'Start solo run' }).click();
  const { data } = await (await offered).json();
  const { match } = soloMatchOfferSchema.parse(data);

  const [player] = await learnXi(scout, match.id);
  const game = gameOf(page);
  await game.sideButton(match.home, 'home').click();
  await game.nameNewPlayer(player.name);
  await page.getByRole('button', { name: 'Quit' }).click();
  await page.getByRole('button', { name: 'Quit run' }).click();
  await expect(page.getByRole('heading', { name: 'Run ended' })).toBeVisible();

  await page.goto('/profile');
  await expect(historyOf(page)).toHaveCount(1);
  await expect(historyOf(page)).toContainText('1 of 11');

  const account = newAccount();
  visitor.account = account;
  await page.getByRole('link', { name: 'Create account' }).click();
  await page.getByRole('textbox', { name: 'Handle' }).fill(account.handle);
  await page.getByRole('textbox', { name: 'Email' }).fill(account.email);
  await page.getByLabel('Password').fill(account.password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/play');

  await page.getByRole('link', { name: account.handle }).click();
  await expect(
    page.getByRole('heading', { name: account.handle }),
  ).toBeVisible();
  // From the server, not from the page's memory
  await page.reload();
  await expect(historyOf(page)).toHaveCount(1);
  await expect(historyOf(page)).toContainText('1 of 11');
});

test(
  'sign out, a wrong password, sign in, and still signed in after a reload',
  { tag: '@phone' },
  async ({ page, account: { account } }) => {
    const handle = page.getByRole('link', { name: account.handle });
    await page.goto('/sign-in');
    await expect(handle).toBeVisible();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(handle).toBeHidden();

    await signIn(page, { ...account, password: WRONG_PASSWORD });
    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'Email or password is incorrect.',
    );

    await signIn(page, account);
    await expect(page).toHaveURL('/play');
    await expect(handle).toBeVisible();
    await page.reload();
    await expect(handle).toBeVisible();
  },
);

test('a deleted account is gone for good', async ({
  page,
  account: { account },
}) => {
  await page.goto('/profile');
  await page.getByRole('button', { name: 'Delete account' }).click();
  const dialog = page.getByRole('alertdialog', {
    name: 'Delete your account?',
  });
  const confirm = dialog.getByRole('button', { name: 'Delete account' });

  await dialog.getByLabel('Password').fill(WRONG_PASSWORD);
  await confirm.click();
  await expect(dialog.getByText('That password is incorrect.')).toBeVisible();

  await dialog.getByLabel('Password').fill(account.password);
  await confirm.click();
  await expect(
    page.getByRole('heading', { name: 'Your account is deleted.' }),
  ).toBeVisible();

  await page.goto('/sign-in');
  await signIn(page, account);
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Email or password is incorrect.',
  );
});
