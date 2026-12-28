import { describe, expect, it } from 'vitest';
import { startStep } from '@/e2e/support/duel';
import { filtersFromParams } from '@/lib/filters';
import type { FilterOptions } from '@/types/catalog';

describe('startStep', () => {
  it('opens the last step with filters the app reads back', () => {
    const filters = {
      competitionIds: ['euro'],
      clubIds: ['spain'],
      era: { from: 2004, to: 2004 },
    };
    const options = {
      competitions: [
        { id: 'euro', clubIds: ['spain'], seasonStarts: [2000, 2004, 2008] },
      ],
      clubs: [{ id: 'spain' }],
      era: { from: 2000, to: 2025 },
    } as unknown as FilterOptions;

    const url = new URL(startStep(filters), 'https://app.test');
    expect(url.pathname).toBe('/play');
    expect(url.searchParams.get('mode')).toBe('duel');
    expect(url.searchParams.get('step')).toBe('start');
    expect(filtersFromParams(url.searchParams, options)).toEqual(filters);
  });
});
