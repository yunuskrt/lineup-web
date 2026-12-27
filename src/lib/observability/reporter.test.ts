import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sendReport = vi.fn();
vi.mock('@/lib/observability/sentry', () => ({ sendReport }));

const DSN = 'https://key@sentry.example/1';
const LOCATION = {
  origin: 'https://play.example',
  pathname: '/play',
  search: '?room=K7QM2X',
};

async function load(dsn: string) {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', dsn);
  return import('@/lib/observability/reporter');
}

function settled() {
  return new Promise((resolve) => setTimeout(resolve, 20));
}

describe('reporter', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { location: LOCATION });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    sendReport.mockReset();
  });

  it('sends a safe report', async () => {
    const { reportError } = await load(DSN);
    reportError('Page', new TypeError('Paolo Maldini'));
    await vi.waitFor(() => expect(sendReport).toHaveBeenCalledOnce());
    expect(sendReport).toHaveBeenCalledWith(
      expect.objectContaining({ where: 'Page', type: 'TypeError' }),
      DSN,
    );
    const sent = JSON.stringify(sendReport.mock.calls);
    expect(sent).not.toContain('Maldini');
    expect(sent).not.toContain('K7QM2X');
  });

  it('sends the same problem once', async () => {
    const { reportContract } = await load(DSN);
    reportContract('GET /profile', ['data.name']);
    // Vitest hands a second import at once the real module
    await vi.waitFor(() => expect(sendReport).toHaveBeenCalledOnce());
    reportContract('GET /profile', ['data.name']);
    await settled();
    expect(sendReport).toHaveBeenCalledOnce();
    reportContract('GET /profile', ['data.other']);
    await vi.waitFor(() => expect(sendReport).toHaveBeenCalledTimes(2));
    await settled();
    expect(sendReport).toHaveBeenCalledTimes(2);
  });

  it('does nothing without an address to send to', async () => {
    const { reportError, reportContract } = await load('');
    reportError('Page', new Error('x'));
    reportContract('GET /profile', ['data.name']);
    await settled();
    expect(sendReport).not.toHaveBeenCalled();
  });

  it('does nothing on the server', async () => {
    vi.stubGlobal('window', undefined);
    const { reportError } = await load(DSN);
    reportError('Page', new Error('x'));
    await settled();
    expect(sendReport).not.toHaveBeenCalled();
  });

  it('never throws, even on an unreadable error or a failed send', async () => {
    const { reportError } = await load(DSN);
    const unreadable = new Error('x');
    Object.defineProperty(unreadable, 'stack', {
      get() {
        throw new Error('no stack');
      },
    });
    expect(() => reportError('Page', unreadable)).not.toThrow();

    sendReport.mockImplementation(() => {
      throw new Error('blocked');
    });
    reportError('Page', new Error('y'));
    // An unhandled rejection here would fail the run
    await vi.waitFor(() => expect(sendReport).toHaveBeenCalled());
    await settled();
  });
});
