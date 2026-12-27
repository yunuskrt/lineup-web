import { describe, expect, it } from 'vitest';
import { withoutParams } from '@/lib/observability/visits';

describe('withoutParams', () => {
  it.each([
    ['https://play.example/play/duel?room=K7QM2X', '/play/duel'],
    ['https://play.example/play?step=start&club=x#top', '/play'],
    ['https://play.example/', '/'],
  ])('keeps only the page of %s', (url, path) => {
    expect(withoutParams({ type: 'pageview', url })).toEqual({
      type: 'pageview',
      url: `https://play.example${path}`,
    });
  });
});
