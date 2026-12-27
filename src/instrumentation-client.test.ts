import { afterEach, expect, it, vi } from 'vitest';
import { reportError } from '@/lib/observability/reporter';

vi.mock('@/lib/observability/reporter');

afterEach(() => vi.unstubAllGlobals());

it('hands over the error itself, not the browser event', async () => {
  const page = new EventTarget();
  vi.stubGlobal('window', page);
  await import('@/instrumentation-client');

  const [thrown, rejected] = [new Error('thrown'), new Error('rejected')];
  page.dispatchEvent(Object.assign(new Event('error'), { error: thrown }));
  page.dispatchEvent(
    Object.assign(new Event('unhandledrejection'), { reason: rejected }),
  );

  expect(vi.mocked(reportError).mock.calls).toEqual([
    ['Window', thrown],
    ['Window', rejected],
  ]);
});
