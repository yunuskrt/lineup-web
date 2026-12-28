import { describe, expect, it } from 'vitest';
import { LOCAL_URL, targetOf } from '@/e2e/support/target';

describe('targetOf', () => {
  it.each([undefined, ''])('is local when nothing is set (%j)', (value) => {
    expect(targetOf(value)).toBe(LOCAL_URL);
  });

  it.each([
    [LOCAL_URL, LOCAL_URL],
    [`${LOCAL_URL}/play?mode=solo`, LOCAL_URL],
    ['http://localhost:3100/', 'http://localhost:3100'],
  ])('allows %s', (value, origin) => {
    expect(targetOf(value)).toBe(origin);
  });

  it.each([
    'https://play-lineup.vercel.app',
    'https://play-lineup.vercel.app/?from=http://localhost:3000',
    'http://localhost:3000@play-lineup.vercel.app',
    'https://play-lineup-staging.vercel.app',
    'https://play-lineup-git-main.vercel.app',
    'https://play-lineup-api.onrender.com',
    'http://localhost.example.com',
    'https://localhost:3000',
    'play-lineup.vercel.app',
    'localhost:3000',
    'staging',
  ])('refuses %s', (value) => {
    expect(() => targetOf(value)).toThrow('E2E tests run on');
  });
});
