import type { Page } from '@playwright/test';
import { expect } from '@/e2e/support/test';
import type { ClubRef, Side } from '@/types/match';

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// What a player sees and does in a game
export function gameOf(page: Page) {
  const input = page.getByRole('combobox', { name: 'Guess a player' });
  const pitch = page.getByRole('list', { name: 'Starting XI' });

  return {
    input,
    pitch,
    emptySlots: pitch.getByText('not yet named'),

    // To the end, so "Danilo" isn't "Danilo Pereira"
    slotOf: (name: string) =>
      pitch.getByText(new RegExp(`, ${escapeRegExp(name)}$`)),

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
