import type { Page, WebSocketRoute } from '@playwright/test';

// Before the page opens: only a new socket can be held
export async function connectionOf(page: Page) {
  let socket: WebSocketRoute | null = null;
  await page.routeWebSocket(/\/socket\.io\//, (opened) => {
    socket = opened;
    opened.connectToServer();
  });

  return {
    async cut() {
      if (!socket) throw new Error('No socket is open yet.');
      await socket.close();
      // Stops a new one, but would leave an open one alone
      await page.context().setOffline(true);
    },
    restore: () => page.context().setOffline(false),
  };
}
