import { describe, expect, it } from 'vitest';
import { isHiddenFromSearch, siteUrl } from '@/lib/site';

describe('siteUrl', () => {
  it('uses the address Vercel gives, over https', () => {
    expect(siteUrl('play-lineup.vercel.app').href).toBe(
      'https://play-lineup.vercel.app/',
    );
  });

  it('falls back to the dev address in a local build', () => {
    expect(siteUrl(undefined).href).toBe('http://localhost:3000/');
    expect(siteUrl('').href).toBe('http://localhost:3000/');
  });
});

describe('isHiddenFromSearch', () => {
  it('hides staging only', () => {
    expect(isHiddenFromSearch('staging')).toBe(true);
    expect(isHiddenFromSearch('production')).toBe(false);
    expect(isHiddenFromSearch(undefined)).toBe(false);
  });
});
