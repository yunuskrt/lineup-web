import { type BrowserContext, test as base } from '@playwright/test';
import { type Api, apiOf, ORIGIN, unwrap } from '@/e2e/support/api';
import { newAccount, type Player, removePlayer } from '@/e2e/support/player';
import type { SignUpRequest } from '@/types/auth';

type Fixtures = {
  // Fails the test on a crash the page would hide
  noCrash: void;
  // Nobody yet; whoever the page becomes is deleted
  visitor: Player;
  guest: Player;
  account: Player & { account: SignUpRequest };
  // A guest with no browser, who looks up the answers
  scout: Api;
};

function watchForCrashes(context: BrowserContext): string[] {
  const crashes: string[] = [];
  context.on('weberror', (event) => {
    crashes.push(`Uncaught in the page: ${event.error().message}`);
  });
  context.on('response', (response) => {
    const url = new URL(response.url());
    if (response.status() < 500 || url.origin !== ORIGIN) return;
    crashes.push(`${response.status()} from ${url.pathname}`);
  });
  return crashes;
}

export const test = base.extend<Fixtures>({
  noCrash: [
    async ({ context }, provide) => {
      const crashes = watchForCrashes(context);
      await provide();
      expect(crashes).toEqual([]);
    },
    { auto: true },
  ],
  visitor: async ({ page }, provide) => {
    const player: Player = { api: apiOf(page.request), account: null };
    await provide(player);
    await removePlayer(player);
  },
  guest: async ({ visitor }, provide) => {
    unwrap(await visitor.api.guest());
    await provide(visitor);
  },
  account: async ({ visitor }, provide) => {
    const account = newAccount();
    visitor.account = account;
    unwrap(await visitor.api.signUp(account));
    await provide({ ...visitor, account });
  },
  scout: async ({ playwright, baseURL }, provide) => {
    const request = await playwright.request.newContext({ baseURL });
    const player: Player = { api: apiOf(request), account: null };
    unwrap(await player.api.guest());
    await provide(player.api);
    await removePlayer(player);
    await request.dispose();
  },
});

export const expect = test.expect;
