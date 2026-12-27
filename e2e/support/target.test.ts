import { describe, expect, it } from 'vitest';
import { STAGING_URL, targetOf } from '@/e2e/support/target';

describe('targetOf', () => {
  it.each([undefined, ''])('uses staging when nothing is set (%j)', (value) => {
    expect(targetOf(value)).toBe(STAGING_URL);
  });

  it.each([
    [STAGING_URL, STAGING_URL],
    [`${STAGING_URL}/play?mode=solo`, STAGING_URL],
    ['http://localhost:3000', 'http://localhost:3000'],
    ['http://localhost:3100/', 'http://localhost:3100'],
  ])('allows %s', (value, origin) => {
    expect(targetOf(value)).toBe(origin);
  });

  it.each([
    'https://play-lineup.vercel.app',
    'https://play-lineup.vercel.app/?from=https://play-lineup-staging.vercel.app',
    'https://play-lineup-staging.vercel.app@play-lineup.vercel.app',
    'https://play-lineup-staging.vercel.app.example.com',
    'http://play-lineup-staging.vercel.app',
    'https://play-lineup-git-main.vercel.app',
    'https://play-lineup-api-staging.onrender.com',
    'http://localhost.example.com',
    'play-lineup.vercel.app',
    'localhost:3000',
    'staging',
  ])('refuses %s', (value) => {
    expect(() => targetOf(value)).toThrow('E2E tests run on');
  });
});
