import { expect, type Page } from '@playwright/test';
import type { DuelActor } from '@/types/duel';
import type { ClubRef, Side } from '@/types/match';

const FINDERS: Record<DuelActor, string> = {
  you: ', named by you',
  opponent: ', named by your opponent',
};

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 15 s a round, and time for the server's answer
export const ROUND_WAIT = { timeout: 25_000 };

export type Game = ReturnType<typeof gameOf>;

// What a player sees and does in a game
export function gameOf(page: Page) {
  const input = page.getByRole('combobox', { name: 'Guess a player' });
  const pitch = page.getByRole('list', { name: 'Starting XI' });

  return {
    input,
    pitch,
    emptySlots: pitch.getByText('not yet named'),

    // To the end, so "Danilo" isn't "Danilo Pereira"
    // A duel's slot also says who named the player
    slotOf: (name: string, finder?: DuelActor) =>
      pitch.getByText(
        new RegExp(`, ${escapeRegExp(name)}${finder ? FINDERS[finder] : ''}$`),
      ),

    // Exact: the line for screen readers ends in a dot
    turn: (actor: DuelActor) =>
      page.getByText(actor === 'you' ? 'Your turn' : 'Their turn', {
        exact: true,
      }),

    // Every wait and every lobby step is titled
    gate: (title: string | RegExp) =>
      page.getByRole('group', { name: title, exact: true }),

    result: (title: string) =>
      page.getByRole('region', { name: title, exact: true }),

    // Exact, so a toast isn't mixed up with other lines
    toast: (text: string) =>
      page.getByRole('status').getByText(text, { exact: true }),

    lives: (count: number) =>
      page.getByRole('img', { name: `${count} of 3 lives left` }),

    sideButton: (club: ClubRef, side: Side) =>
      page.getByRole('button', {
        name: `Name ${club.name}'s starting XI, ${side} side`,
      }),

    async guess(name: string) {
      await expect(input).toBeEditable();
      await input.fill(name);
      await input.press('Enter');
    },

    async nameNewPlayer(name: string) {
      await this.guess(name);
      await expect(this.slotOf(name)).toBeAttached();
      // The next name must not meet the old one
      await expect(input).toHaveValue('');
    },
  };
}
