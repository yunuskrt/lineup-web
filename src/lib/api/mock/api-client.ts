import type { ApiClient } from '@/lib/api/client';
import { requireFixture, squadFor } from '@/lib/api/mock/data/fixtures';
import { PLAYER_DIRECTORY } from '@/lib/api/mock/directory';
import {
  createEngineState,
  namedInOrder,
  remainingCount,
  resolveRound,
  revealedPlayers,
  toRevealed,
  type EngineState,
} from '@/lib/api/mock/engine';
import { overviewFrom } from '@/lib/api/mock/overview';
import {
  filterOptionsFrom,
  PLAYABLE_FIXTURES,
  selectFixture,
} from '@/lib/api/mock/pool';
import {
  createIdentity,
  createSession,
  createStore,
  nextId,
  recordGame,
  type MockClock,
  type MockStore,
  type StoredSession,
} from '@/lib/api/mock/store';
import { archivePageOf } from '@/lib/api/mock/archive';
import { nextUtcMidnight, utcDayStart } from '@/lib/api/mock/clock';
import {
  ACK,
  dailyCap,
  emptyPool,
  fail,
  isGuessable,
  matchInPlayFor,
  ok,
  proRequired,
  SOLO_DAILY_RUNS,
  toGuessResult,
} from '@/lib/api/mock/shared';
import type { MockFixture } from '@/lib/api/mock/types';
import {
  deleteAccountRequestSchema,
  signInRequestSchema,
  signUpRequestSchema,
  upgradeGuestRequestSchema,
} from '@/lib/api/schemas/auth';
import { SQUAD_SIZE } from '@/lib/api/schemas/common';
import { historyQuerySchema } from '@/lib/api/schemas/profile';
import {
  soloGuessRequestSchema,
  soloStartRequestSchema,
} from '@/lib/api/schemas/solo';
import type { Session } from '@/types/auth';
import type { SoloEndReason } from '@/types/game';
import type { HistoryEntry, HistoryPage } from '@/types/profile';
import type { RevealedPlayer } from '@/types/player';
import type { SoloSession, SoloSummary } from '@/types/solo';
import type { Tier } from '@/types/user';

export type MockRateLimit = { max: number; windowMs: number };

const DEFAULT_RATE_LIMIT: MockRateLimit = { max: 12, windowMs: 3_000 };

// Deterministic rejections so auth errors show
export const MOCK_REJECTED_PASSWORD = 'wrong-password';
export const MOCK_TAKEN_HANDLE = 'taken';

const ARCHIVE_NEEDS_PRO = 'Browsing the match archive needs Pro.';
const PICKING_NEEDS_PRO = 'Picking a match needs Pro.';
const WRONG_PASSWORD = 'That password is incorrect.';
const PRACTICE_NEEDS_PRO = 'Practice needs Pro.';
const MATCH_NOT_IN_GAME = "That match isn't in the game.";

// The pool only: never the showcase (R13)
function pickedFixture(matchId: string): { fixture: MockFixture } | null {
  const fixture = PLAYABLE_FIXTURES.find((f) => f.identity.id === matchId);
  return fixture ? { fixture } : null;
}

// The backend's token lifetime
const GATEWAY_TOKEN_TTL_MS = 5 * 60_000;

const GUEST_HANDLE_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';
const GUEST_HANDLE_LENGTH = 8;

// The backend's shape: `guest-` + 8 base-36 chars
function guestHandle(random: () => number): string {
  let suffix = '';
  for (let i = 0; i < GUEST_HANDLE_LENGTH; i++) {
    const index = Math.floor(random() * GUEST_HANDLE_ALPHABET.length);
    suffix += GUEST_HANDLE_ALPHABET[index];
  }
  return `guest-${suffix}`;
}

function isTakenHandle(handle: string): boolean {
  return handle.toLowerCase() === MOCK_TAKEN_HANDLE;
}

export type MockApiOptions = {
  now?: MockClock;
  random?: () => number;
  // Shared with the duel mock, so duels reach the profile
  store?: MockStore;
  // Guesses allowed per window, per session
  rateLimit?: MockRateLimit;
  // The stored tier of new mock users; free by default
  tier?: Tier;
  // The backend's PRO_ENABLED; the split is on by default
  proEnabled?: boolean;
};

// As the backend: with the split off, all are Pro
function effectiveTier(stored: Tier, proEnabled: boolean): Tier {
  return proEnabled ? stored : 'pro';
}

export function createMockApiClient(options: MockApiOptions = {}): ApiClient {
  const now = options.now ?? (() => Date.now());
  const random = options.random ?? Math.random;
  const store: MockStore = options.store ?? createStore();
  const rateLimit = options.rateLimit ?? DEFAULT_RATE_LIMIT;
  const proEnabled = options.proEnabled ?? true;
  const tier = effectiveTier(options.tier ?? 'free', proEnabled);

  function requireIdentity() {
    return store.identity;
  }

  function signedInSession(): Session {
    if (!store.identity) throw new Error('No identity');
    return { user: store.identity.user };
  }

  function fixtureOf(session: StoredSession): MockFixture {
    return requireFixture(session.fixtureId);
  }

  function toSoloSession(session: StoredSession): SoloSession {
    const engine = session.engine;
    if (!engine) throw new Error('Session has no engine state');

    return {
      sessionId: session.id,
      status: engine.status,
      match: matchInPlayFor(fixtureOf(session), session.side ?? 'home'),
      lives: engine.lives.you,
      found: revealedPlayers(engine),
      round: engine.round,
      practice: session.practice,
    };
  }

  function missedPlayers(engine: EngineState): RevealedPlayer[] {
    const foundIds = new Set(engine.found.map((item) => item.playerId));
    return engine.squad
      .filter((entry) => !foundIds.has(entry.playerId))
      .map(toRevealed);
  }

  function recordRoundTime(
    session: StoredSession,
    previous: EngineState,
    current: EngineState,
    at: number,
  ): void {
    const previousStart = previous.round?.startedAt ?? null;
    const currentStart = current.round?.startedAt ?? null;
    if (previousStart === null || previousStart === currentStart) return;

    session.roundTimesMs.push(
      Math.max(0, (currentStart ?? at) - previousStart),
    );
  }

  function finalize(session: StoredSession, reason: SoloEndReason): void {
    if (session.isFinalized || !session.engine) return;

    session.isFinalized = true;
    session.endReason = reason;

    // Practice: the gaps between finds, never saved
    if (session.practice) {
      const gaps = session.engine.found.map((item) => item.elapsedMs);
      const tail = reason === 'quit' ? [now() - session.engine.since] : [];
      session.roundTimesMs = [...gaps, ...tail];
      return;
    }

    const identity = store.identity;
    if (!identity) return;

    const fixture = fixtureOf(session);
    recordGame(identity, {
      entry: {
        id: nextId(store, 'history'),
        playedAt: new Date(now()).toISOString(),
        mode: 'solo',
        match: fixture.identity,
        outcome: reason,
        foundCount: session.engine.found.length,
        livesRemaining: session.engine.lives.you,
      },
      club: session.side ? fixture.identity[session.side] : null,
      guesses: session.totalGuesses,
      hits: session.correctGuesses,
      bestStreak: session.bestStreak,
    });
  }

  function accuracyOf(session: StoredSession): number {
    if (session.totalGuesses === 0) return 0;
    return session.correctGuesses / session.totalGuesses;
  }

  function settleIfOver(session: StoredSession): void {
    const engine = session.engine;
    if (!engine || engine.status !== 'over' || session.isFinalized) return;

    finalize(
      session,
      engine.found.length >= SQUAD_SIZE ? 'perfect_clear' : 'lives_out',
    );
  }

  // Applies any expiry the clock has already caused
  function tick(session: StoredSession, at: number): void {
    if (!session.engine) return;

    const previous = session.engine;
    const step = resolveRound(previous, { kind: 'tick' }, at);
    session.engine = step.state;
    recordRoundTime(session, previous, step.state, at);
    // A life lost to the clock breaks the streak
    if (step.state.lives.you < previous.lives.you) session.currentStreak = 0;
    settleIfOver(session);
  }

  function isRateLimited(session: StoredSession, at: number): number | null {
    session.recentGuessTimes = session.recentGuessTimes.filter(
      (time) => at - time < rateLimit.windowMs,
    );

    if (session.recentGuessTimes.length < rateLimit.max) {
      session.recentGuessTimes.push(at);
      return null;
    }

    const oldest = session.recentGuessTimes[0];
    return rateLimit.windowMs - (at - oldest);
  }

  // Side picks since UTC midnight, runs in play too
  function runsUsedToday(userId: string, at: number): number {
    const dayStart = utcDayStart(at);
    return [...store.sessions.values()].filter(
      (session) =>
        session.userId === userId &&
        !session.practice &&
        session.roundStartedAt !== null &&
        session.roundStartedAt >= dayStart,
    ).length;
  }

  function soloLimit(): number | null {
    return store.identity?.user.tier === 'free' ? SOLO_DAILY_RUNS : null;
  }

  function isCapped(userId: string, at: number): boolean {
    const limit = soloLimit();
    return limit !== null && runsUsedToday(userId, at) >= limit;
  }

  function summaryOf(session: StoredSession): SoloSummary {
    const engine = session.engine;
    if (!engine) throw new Error('Session has no engine state');

    const isPro = store.identity?.user.tier === 'pro';
    const missed = missedPlayers(engine);

    return {
      match: fixtureOf(session).identity,
      found: namedInOrder(engine).map(({ player, order, elapsedMs }) => ({
        ...player,
        order,
        elapsedMs,
      })),
      missedCount: remainingCount(engine),
      missed: isPro ? missed : null,
      livesRemaining: engine.lives.you,
      endReason: session.endReason ?? 'quit',
      accuracy: accuracyOf(session),
      bestStreak: session.bestStreak,
      roundTimesMs: session.roundTimesMs,
      practice: session.practice,
    };
  }

  return {
    config: {
      async getConfig() {
        return ok({ proEnabled });
      },
    },
    auth: {
      async getSession() {
        return ok(store.identity ? { user: store.identity.user } : null);
      },

      async continueAsGuest() {
        const id = nextId(store, 'guest');
        store.identity = createIdentity({
          id,
          handle: guestHandle(random),
          isGuest: true,
          emailVerified: false,
          tier,
        });
        return ok(signedInSession());
      },

      async signIn(request) {
        const parsed = signInRequestSchema.safeParse(request);
        if (!parsed.success) {
          return fail('invalid_input', 'Check your email and password.');
        }

        if (parsed.data.password === MOCK_REJECTED_PASSWORD) {
          return fail('unauthorized', 'Email or password is incorrect.');
        }

        const id = nextId(store, 'user');
        store.identity = createIdentity({
          id,
          handle: parsed.data.email.split('@')[0],
          isGuest: false,
          // An existing account, confirmed earlier
          emailVerified: true,
          tier,
        });
        return ok(signedInSession());
      },

      async signUp(request) {
        const parsed = signUpRequestSchema.safeParse(request);
        if (!parsed.success) {
          return fail('invalid_input', 'Check the form and try again.');
        }

        if (isTakenHandle(parsed.data.handle)) {
          return fail('invalid_input', 'That handle is taken.');
        }

        const id = nextId(store, 'user');
        store.identity = createIdentity({
          id,
          handle: parsed.data.handle,
          isGuest: false,
          emailVerified: false,
          tier,
        });
        return ok(signedInSession());
      },

      async upgradeGuest(request) {
        const parsed = upgradeGuestRequestSchema.safeParse(request);
        if (!parsed.success) {
          return fail('invalid_input', 'Check the form and try again.');
        }

        if (isTakenHandle(parsed.data.handle)) {
          return fail('invalid_input', 'That handle is taken.');
        }

        const identity = requireIdentity();
        if (!identity) {
          return fail('unauthorized', 'Start a session before upgrading.');
        }

        if (!identity.user.isGuest) {
          return fail('forbidden', 'This account is already registered.');
        }

        // Same identity object, so stats and history survive
        identity.user = {
          ...identity.user,
          handle: parsed.data.handle,
          isGuest: false,
          emailVerified: false,
        };
        return ok(signedInSession());
      },

      async signOut() {
        store.identity = null;
        return ACK;
      },

      async deleteAccount(request) {
        const identity = requireIdentity();
        if (!identity) {
          return fail('unauthorized', 'Sign in or continue as a guest first.');
        }

        const parsed = deleteAccountRequestSchema.safeParse(request);
        if (!parsed.success) {
          return fail('invalid_input', 'Check your password.');
        }

        const { password } = parsed.data;
        const isWrong = !password || password === MOCK_REJECTED_PASSWORD;
        if (!identity.user.isGuest && isWrong) {
          return fail('invalid_input', WRONG_PASSWORD);
        }

        for (const session of store.sessions.values()) {
          if (session.userId === identity.user.id) {
            store.sessions.delete(session.id);
          }
        }
        store.identity = null;
        return ACK;
      },

      async getGatewayToken() {
        if (!store.identity) {
          return fail('unauthorized', 'Sign in or continue as a guest first.');
        }
        return ok({
          token: `mock-token-${nextId(store, 'token')}`,
          expiresAt: now() + GATEWAY_TOKEN_TTL_MS,
        });
      },
    },

    catalog: {
      async getFilterOptions() {
        return ok(filterOptionsFrom());
      },

      async getPlayerDirectory() {
        if (!store.identity) {
          return fail('unauthorized', 'Sign in or continue as a guest first.');
        }
        return ok(PLAYER_DIRECTORY);
      },

      async getOverview() {
        return ok(overviewFrom());
      },

      // As R12: public with the switch off
      async getArchive(query) {
        if (proEnabled) {
          const identity = requireIdentity();
          if (!identity) {
            return fail(
              'unauthorized',
              'Sign in or continue as a guest first.',
            );
          }
          if (identity.user.tier === 'free') {
            return proRequired(ARCHIVE_NEEDS_PRO);
          }
        }
        return archivePageOf(query);
      },
    },

    solo: {
      async findMatch(request) {
        const identity = requireIdentity();
        if (!identity) {
          return fail('unauthorized', 'Sign in or continue as a guest first.');
        }

        // As R13 and R14: before the cap, practice first
        if (identity.user.tier === 'free') {
          if (request.practice) return proRequired(PRACTICE_NEEDS_PRO);
          if (request.matchId) return proRequired(PICKING_NEEDS_PRO);
        }

        // First, as R11: it wins over empty_pool
        const at = now();
        if (isCapped(identity.user.id, at)) {
          return dailyCap(nextUtcMidnight(at) - at);
        }

        const parsed = soloStartRequestSchema.safeParse(request);
        if (!parsed.success) {
          return fail('invalid_input', 'Those filters are not valid.');
        }

        const { matchId, practice = false, ...filters } = parsed.data;
        const selection = matchId
          ? pickedFixture(matchId)
          : selectFixture(filters, random);
        if (!selection) return fail('not_found', MATCH_NOT_IN_GAME);
        if ('emptyBecause' in selection) {
          return emptyPool(selection.emptyBecause);
        }

        const { identity: match } = selection.fixture;
        const session = createSession(
          store,
          identity.user.id,
          match.id,
          practice,
        );
        return ok({
          sessionId: session.id,
          match,
          home: match.home,
          away: match.away,
        });
      },

      async chooseSide(sessionId, side) {
        const session = store.sessions.get(sessionId);
        if (!session) return fail('not_found', 'That run no longer exists.');

        if (session.engine) {
          return fail('forbidden', 'A side has already been chosen.');
        }

        // Checked and counted in one step, as R11
        const at = now();
        if (!session.practice && isCapped(session.userId, at)) {
          return dailyCap(nextUtcMidnight(at) - at);
        }

        session.side = side;
        session.engine = createEngineState(
          'solo',
          squadFor(fixtureOf(session), side),
          at,
          session.practice,
        );
        session.roundStartedAt = at;

        return ok(toSoloSession(session));
      },

      async guess(request) {
        const parsed = soloGuessRequestSchema.safeParse(request);
        if (!parsed.success) {
          return fail('invalid_input', 'Type a name before submitting.');
        }

        const session = store.sessions.get(parsed.data.sessionId);
        if (!session) return fail('not_found', 'That run no longer exists.');
        if (!session.engine) {
          return fail('invalid_input', 'Choose a side before guessing.');
        }

        const at = now();
        tick(session, at);

        if (session.engine.status === 'over') {
          return fail('session_over', 'This run has already finished.');
        }

        const retryAfterMs = isRateLimited(session, at);
        if (retryAfterMs !== null) {
          return fail(
            'rate_limited',
            'Too many guesses at once. Wait a moment.',
            retryAfterMs,
          );
        }

        const previous = session.engine;
        const step = resolveRound(
          previous,
          { kind: 'guess', actor: 'you', guess: parsed.data.guess },
          at,
        );

        session.engine = step.state;
        recordRoundTime(session, previous, step.state, at);

        if (!isGuessable(step.outcome)) {
          return fail('session_over', 'That round had already ended.');
        }

        const result = toGuessResult(step.outcome);
        session.totalGuesses += 1;

        if (result.outcome === 'correct_new') {
          session.correctGuesses += 1;
          session.currentStreak += 1;
          session.bestStreak = Math.max(
            session.bestStreak,
            session.currentStreak,
          );
        } else {
          session.currentStreak = 0;
        }

        settleIfOver(session);
        return ok({ result, session: toSoloSession(session) });
      },

      async syncSession(sessionId) {
        const session = store.sessions.get(sessionId);
        if (!session) return fail('not_found', 'That run no longer exists.');
        if (!session.engine) {
          return fail('invalid_input', 'Choose a side first.');
        }

        tick(session, now());
        return ok(toSoloSession(session));
      },

      async quit(sessionId) {
        const session = store.sessions.get(sessionId);
        if (!session) return fail('not_found', 'That run no longer exists.');
        if (!session.engine) {
          return fail('invalid_input', 'Choose a side first.');
        }

        const at = now();
        tick(session, at);

        if (!session.isFinalized) {
          session.engine = { ...session.engine, status: 'over', round: null };
          finalize(session, 'quit');
        }

        return ok(summaryOf(session));
      },

      async getSummary(sessionId) {
        const session = store.sessions.get(sessionId);
        if (!session) return fail('not_found', 'That run no longer exists.');
        if (!session.engine) {
          return fail('invalid_input', 'Choose a side first.');
        }

        tick(session, now());

        if (session.engine.status !== 'over') {
          return fail('forbidden', 'This run is still in progress.');
        }

        return ok(summaryOf(session));
      },

      async getAllowance() {
        const identity = requireIdentity();
        if (!identity) {
          return fail('unauthorized', 'Sign in or continue as a guest first.');
        }

        const at = now();
        return ok({
          limit: soloLimit(),
          used: runsUsedToday(identity.user.id, at),
          resetsAt: nextUtcMidnight(at),
        });
      },
    },

    profile: {
      async getProfile() {
        const identity = requireIdentity();
        if (!identity) {
          return fail('unauthorized', 'Sign in to see your profile.');
        }

        return ok({ user: identity.user, stats: identity.stats });
      },

      async getHistory(query) {
        const identity = requireIdentity();
        if (!identity) {
          return fail('unauthorized', 'Sign in to see your history.');
        }

        const parsed = historyQuerySchema.safeParse(query);
        if (!parsed.success) {
          return fail('invalid_input', 'That history query is not valid.');
        }

        return ok(pageOf(identity.history, parsed.data));
      },
    },
  };
}

function pageOf(
  entries: readonly HistoryEntry[],
  query: { cursor: string | null; limit: number },
): HistoryPage {
  const start = query.cursor
    ? entries.findIndex((entry) => entry.id === query.cursor)
    : 0;
  const from = start < 0 ? 0 : start;
  const slice = entries.slice(from, from + query.limit);
  const next = entries[from + query.limit];

  return { entries: slice, nextCursor: next ? next.id : null };
}
