import { expect, test as setup } from '@playwright/test';

const WAKE_MS = 90_000;
const ASK_MS = 30_000;

setup('the server is awake', async ({ request }) => {
  setup.setTimeout(WAKE_MS + ASK_MS);
  await expect(async () => {
    const answer = await request.get('/api/health', { timeout: ASK_MS });
    expect(answer.status()).toBe(200);
  }).toPass({ timeout: WAKE_MS });
});
