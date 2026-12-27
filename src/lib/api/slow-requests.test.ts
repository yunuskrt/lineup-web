import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  isSlow,
  SLOW_AFTER_MS,
  subscribeSlow,
  trackSlow,
} from '@/lib/api/slow-requests';

describe('trackSlow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('says nothing about quick work', async () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSlow(listener);
    const work = Promise.withResolvers<string>();
    const result = trackSlow(work.promise);
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS - 1);
    work.resolve('done');
    expect(await result).toBe('done');
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS);
    expect(isSlow()).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('is slow from 4 seconds until the work ends', async () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSlow(listener);
    const work = Promise.withResolvers<string>();
    const result = trackSlow(work.promise);
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS);
    expect(isSlow()).toBe(true);
    work.resolve('done');
    await result;
    expect(isSlow()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it('stays slow until the last of two ends', async () => {
    const [first, second] = [
      Promise.withResolvers<string>(),
      Promise.withResolvers<string>(),
    ];
    const results = [trackSlow(first.promise), trackSlow(second.promise)];
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS);
    first.resolve('a');
    await results[0];
    expect(isSlow()).toBe(true);
    second.resolve('b');
    await results[1];
    expect(isSlow()).toBe(false);
  });

  it('ends on a failure, and passes it on', async () => {
    const work = Promise.withResolvers<string>();
    const result = trackSlow(work.promise);
    const failure = expect(result).rejects.toThrow('down');
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS);
    work.reject(new Error('down'));
    await failure;
    expect(isSlow()).toBe(false);
  });
});
