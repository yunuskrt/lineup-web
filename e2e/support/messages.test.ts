import type { Page } from '@playwright/test';
import { describe, expect, it } from 'vitest';
import {
  countOf,
  namedIn,
  recordMessages,
  SOCKET_SOURCE,
} from '@/e2e/support/messages';

const PIRLO = { name: 'Andrea Pirlo', directoryKey: 'k-pirlo' };

function fakePage() {
  const handlers: Record<string, (value: unknown) => void> = {};
  const on = (event: string, handler: (value: unknown) => void) => {
    handlers[event] = handler;
  };
  const respond = (path: string, type: string, body: string) =>
    handlers.response({
      url: () => `https://app.test${path}`,
      request: () => ({ resourceType: () => type }),
      text: async () => body,
    });
  const receive = (payload: string | Buffer) =>
    handlers.websocket({
      on: (_: string, onFrame: (frame: unknown) => void) =>
        onFrame({ payload }),
    });
  return { page: { on } as unknown as Page, respond, receive };
}

describe('recordMessages', () => {
  it('finds a name in an answer and in a socket message', async () => {
    const { page, respond, receive } = fakePage();
    const messages = recordMessages(page);
    respond('/api/solo/sessions', 'fetch', '{"name":"Andrea Pirlo"}');
    receive('42["playerRevealed",{"directoryKey":"k-pirlo"}]');
    receive(Buffer.from('Andrea Pirlo'));
    receive('42["roundStarted",{}]');
    expect(await namedIn(messages, PIRLO)).toEqual([
      '/api/solo/sessions',
      SOCKET_SOURCE,
      SOCKET_SOURCE,
    ]);
    expect(await countOf(messages, /"roundStarted"/)).toBe(1);
  });

  it('leaves out the list of all players and the files of the build', async () => {
    const { page, respond } = fakePage();
    const messages = recordMessages(page);
    respond('/api/catalog/players', 'fetch', 'Andrea Pirlo');
    respond('/_next/static/app.js', 'script', 'Andrea Pirlo');
    expect(messages).toEqual([]);
  });
});
