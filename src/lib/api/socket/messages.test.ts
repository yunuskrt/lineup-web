import { describe, expect, it, vi } from 'vitest';
import { BAD_RESPONSE_ERROR, NETWORK_ERROR } from '@/lib/api/http/transport';
import {
  ackResultOf,
  DUEL_EVENTS,
  handshakeRetryDelay,
  parseEvent,
  refusalOf,
} from '@/lib/api/socket/messages';
import { reportContract } from '@/lib/observability/reporter';
import type { ApiError } from '@/types/api';

vi.mock('@/lib/observability/reporter');

const OUT_OF_DATE: ApiError = {
  code: 'protocol_refused',
  message: 'This version of Lineup is out of date. Update to keep playing.',
  retryAfterMs: null,
};

// What socket.io-client hands to `connect_error`
function connectError(data?: unknown) {
  const error = new Error('refused');
  return data === undefined ? error : Object.assign(error, { data });
}

describe('a bad shape', () => {
  it('is reported by its event, never by its content', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    refusalOf(connectError({ success: false, error: { code: 'Xavi' } }));
    ackResultOf('duel:guess', { success: true, data: 'Xavi' });
    ackResultOf('duel:guess', { success: true, data: null });
    refusalOf(connectError());
    expect(vi.mocked(reportContract).mock.calls).toEqual([
      ['socket connect', ['error.code', 'error.message', 'error.retryAfterMs']],
      ['socket duel:guess ack', ['data']],
    ]);
    vi.restoreAllMocks();
  });
});

describe('refusalOf', () => {
  it('reads the error from the envelope in `data`', () => {
    const err = connectError({ success: false, error: OUT_OF_DATE });
    expect(refusalOf(err)).toEqual(OUT_OF_DATE);
  });

  it.each<ApiError['code']>(['unauthorized', 'server_error'])(
    'keeps %s as the server sent it',
    (code) => {
      const error: ApiError = { code, message: 'No.', retryAfterMs: null };
      expect(refusalOf(connectError({ success: false, error }))).toEqual(error);
    },
  );

  it('treats a transport failure, with no data, as network', () => {
    expect(refusalOf(connectError())).toBe(NETWORK_ERROR);
    expect(refusalOf('timeout')).toBe(NETWORK_ERROR);
  });

  it('treats a malformed envelope as a bad response', () => {
    expect(refusalOf(connectError({ code: 'nope' }))).toBe(BAD_RESPONSE_ERROR);
    expect(refusalOf(connectError({ success: true, data: null }))).toBe(
      BAD_RESPONSE_ERROR,
    );
  });
});

describe('ackResultOf', () => {
  it('turns a success with no data into an empty success', () => {
    expect(ackResultOf('queue:enter', { success: true, data: null })).toEqual({
      success: true,
      data: undefined,
    });
  });

  it('passes a refusal through', () => {
    const error: ApiError = {
      code: 'forbidden',
      message: "Duels aren't open yet.",
      retryAfterMs: null,
    };
    expect(ackResultOf('queue:enter', { success: false, error })).toEqual({
      success: false,
      error,
    });
  });

  it('treats any other shape as a bad response', () => {
    const bad = { success: false, error: BAD_RESPONSE_ERROR };
    expect(ackResultOf('queue:enter', undefined)).toEqual(bad);
    expect(
      ackResultOf('queue:enter', { success: true, data: { extra: 1 } }),
    ).toEqual(bad);
    expect(
      ackResultOf('queue:enter', { success: false, error: { code: 'x' } }),
    ).toEqual(bad);
  });
});

describe('parseEvent', () => {
  it('knows every event the duel screen listens to', () => {
    expect(DUEL_EVENTS).toHaveLength(17);
    expect(DUEL_EVENTS).toContain('roomCreated');
    expect(DUEL_EVENTS).toContain('roomExpired');
    expect(DUEL_EVENTS).toContain('error');
    expect(DUEL_EVENTS).toContain('matchReady');
  });

  it('passes a valid payload through', () => {
    expect(parseEvent('queued', { phase: 'queued', since: 1_000 })).toEqual({
      success: true,
      payload: { phase: 'queued', since: 1_000 },
    });
    expect(parseEvent('error', OUT_OF_DATE)).toEqual({
      success: true,
      payload: OUT_OF_DATE,
    });
  });

  // R6 always sends it; without it, it's drift
  it('drops a coin flip that has no source', () => {
    const flip = {
      winner: 'you',
      filters: {
        competitionIds: [],
        clubIds: [],
        era: { from: 2000, to: 2025 },
      },
    };
    expect(parseEvent('coinFlip', flip)).toEqual({
      success: false,
      paths: ['source'],
    });
    expect(parseEvent('coinFlip', { ...flip, source: 'room' }).success).toBe(
      true,
    );
  });

  it('parses the room events', () => {
    const room = {
      code: 'K7QM2X',
      filters: {
        competitionIds: [],
        clubIds: [],
        era: { from: 2000, to: 2025 },
      },
      expiresAt: 1_000,
    };
    expect(parseEvent('roomCreated', room)).toEqual({
      success: true,
      payload: room,
    });
    expect(parseEvent('roomExpired', { code: 'K7QM2X' }).success).toBe(true);
    expect(parseEvent('roomCreated', { ...room, code: 'oops' })).toEqual({
      success: false,
      paths: ['code'],
    });
  });

  it('drops an invalid payload, naming only the paths', () => {
    expect(parseEvent('queued', { phase: 'queued', since: 'soon' })).toEqual({
      success: false,
      paths: ['since'],
    });
  });
});

describe('handshakeRetryDelay', () => {
  it('retries an auth refusal once, at once', () => {
    expect(handshakeRetryDelay('unauthorized', 0)).toBe(0);
    expect(handshakeRetryDelay('unauthorized', 1)).toBeNull();
  });

  it('backs off a server error twice, then gives up', () => {
    expect(handshakeRetryDelay('server_error', 0)).toBe(1_000);
    expect(handshakeRetryDelay('server_error', 1)).toBe(2_000);
    expect(handshakeRetryDelay('server_error', 2)).toBeNull();
  });

  it.each<ApiError['code']>(['protocol_refused', 'network', 'forbidden'])(
    'never retries %s',
    (code) => {
      expect(handshakeRetryDelay(code, 0)).toBeNull();
    },
  );
});
