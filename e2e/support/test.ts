import {
  type Browser,
  type BrowserContext,
  devices,
  type Page,
  test as base,
} from '@playwright/test';
import { type Api, apiOf, ORIGIN, unwrap } from '@/e2e/support/api';
import { type Game, gameOf } from '@/e2e/support/game';
import { newAccount, type Player, removePlayer } from '@/e2e/support/player';
import type { SignUpRequest } from '@/types/auth';

// A guest at a browser of their own
export type Seat = { page: Page; game: Game; api: Api; handle: string };

type Fixtures = {
  // Fails the test on a crash the page would hide
  noCrash: void;
  // Nobody yet; whoever the page becomes is deleted
  visitor: Player;
  guest: Player;
  account: Player & { account: SignUpRequest };
  // A guest with no browser, who looks up the answers
  scout: Api;
  host: Seat;
  // One more player each time, always on a computer
  newRival: () => Promise<Seat>;
};

type WorkerFixtures = { rivalBrowser: Browser };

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

async function seatOf(page: Page, api: Api): Promise<Seat> {
  const { user } = unwrap(await api.guest());
  return { page, game: gameOf(page), api, handle: user.handle };
}

export const test = base.extend<Fixtures, WorkerFixtures>({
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
  host: async ({ visitor, page }, provide) => {
    await provide(await seatOf(page, visitor.api));
  },
  // Chromium on the phone project too: one pool for both
  rivalBrowser: [
    async ({ playwright }, provide) => {
      const browser = await playwright.chromium.launch();
      await provide(browser);
      await browser.close();
    },
    { scope: 'worker' },
  ],
  newRival: async ({ rivalBrowser }, provide) => {
    const rivals: { context: BrowserContext; crashes: string[] }[] = [];
    await provide(async () => {
      const context = await rivalBrowser.newContext(devices['Desktop Chrome']);
      rivals.push({ context, crashes: watchForCrashes(context) });
      return seatOf(await context.newPage(), apiOf(context.request));
    });
    // Settled, so one failure leaves nobody else behind
    const removals = await Promise.allSettled(
      rivals.map(async ({ context }) => {
        await removePlayer({ api: apiOf(context.request), account: null });
        await context.close();
      }),
    );
    expect(removals.filter(({ status }) => status === 'rejected')).toEqual([]);
    expect(rivals.flatMap(({ crashes }) => crashes)).toEqual([]);
  },
});

export const expect = test.expect;
