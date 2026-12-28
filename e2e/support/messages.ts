import type { Page } from '@playwright/test';
import type { RevealedPlayer } from '@/types/player';

export const SOCKET_SOURCE = 'socket';

const DIRECTORY_PATH = '/api/catalog/players';
// Files of the build are the same for every match
const READ_TYPES = ['document', 'fetch', 'xhr'];

export type Message = { source: string; text: Promise<string> };

// All a browser hears from the server, by any way
export function recordMessages(page: Page): Message[] {
  const messages: Message[] = [];
  page.on('response', (response) => {
    const source = new URL(response.url()).pathname;
    if (source === DIRECTORY_PATH) return;
    if (!READ_TYPES.includes(response.request().resourceType())) return;
    messages.push({ source, text: response.text() });
  });
  page.on('websocket', (socket) => {
    socket.on('framereceived', ({ payload }) => {
      const text = Promise.resolve(payload.toString());
      messages.push({ source: SOCKET_SOURCE, text });
    });
  });
  return messages;
}

// Where the server gave a player away
export async function namedIn(
  messages: readonly Message[],
  player: Pick<RevealedPlayer, 'name' | 'directoryKey'>,
): Promise<string[]> {
  const heard = [...messages];
  const texts = await Promise.all(heard.map(({ text }) => text));
  return heard
    .filter(
      (_, index) =>
        texts[index].includes(player.name) ||
        texts[index].includes(player.directoryKey),
    )
    .map(({ source }) => source);
}

export async function countOf(
  messages: readonly Message[],
  pattern: RegExp,
): Promise<number> {
  const texts = await Promise.all(messages.map(({ text }) => text));
  return texts.filter((text) => pattern.test(text)).length;
}
