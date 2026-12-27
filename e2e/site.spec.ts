import { STAGING_URL } from '@/e2e/support/target';
import { expect, test } from '@/e2e/support/test';

test.describe('the site', { tag: '@phone' }, () => {
  test('the home page opens, with links to privacy and credits', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Lineup');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Know the XI.' }),
    ).toBeVisible();

    for (const name of ['Privacy', 'Credits']) {
      await page.goto('/');
      await page
        .getByRole('navigation', { name: 'About Lineup' })
        .getByRole('link', { name })
        .click();
      await expect(page).toHaveURL(`/${name.toLowerCase()}`);
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    }
  });

  test('a wrong address shows the 404 page', async ({ page }) => {
    const answer = await page.goto('/no-such-page');
    expect(answer?.status()).toBe(404);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Can not find the page' }),
    ).toBeVisible();
    await page.getByRole('main').getByRole('link', { name: 'Home' }).click();
    await expect(page).toHaveURL('/');
  });

  test('a shared link has its preview picture', async ({ page, baseURL }) => {
    await page.goto('/');
    const address = await page
      .locator('meta[property="og:image"]')
      .getAttribute('content');
    // Checked first: the picture must not come from production
    expect(new URL(address ?? '').origin).toBe(baseURL);

    const picture = await page.request.get(address ?? '');
    expect(picture.status()).toBe(200);
    expect(picture.headers()['content-type']).toBe('image/png');
  });

  test('search engines are asked to stay away from staging', async ({
    page,
    baseURL,
  }) => {
    test.skip(baseURL !== STAGING_URL, 'Only staging is hidden');
    await page.goto('/');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    );
  });
});
