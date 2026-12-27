import { z } from 'zod';
import type { ApiClient } from '@/lib/api/client';
import { createTransport } from '@/lib/api/http/transport';
import { gatewayTokenSchema, sessionSchema } from '@/lib/api/schemas/auth';
import {
  archivePageSchema,
  catalogOverviewSchema,
  filterOptionsSchema,
  playerDirectorySchema,
} from '@/lib/api/schemas/catalog';
import { appConfigSchema } from '@/lib/api/schemas/config';
import { historyPageSchema, profileSchema } from '@/lib/api/schemas/profile';
import {
  soloAllowanceSchema,
  soloGuessResponseSchema,
  soloMatchOfferSchema,
  soloSessionSchema,
  soloSummarySchema,
} from '@/lib/api/schemas/solo';
import type { ApiResult } from '@/types/api';

function toVoid(result: ApiResult<null>): ApiResult<void> {
  return result.success ? { success: true, data: undefined } : result;
}

const SOLO_SESSION = '/solo/sessions/:sessionId';

// Paths from context/docs/contract.md §4
export function createHttpApiClient(baseUrl: string): ApiClient {
  const request = createTransport(baseUrl);

  return {
    config: {
      getConfig: () => request('GET', '/config', appConfigSchema),
    },
    auth: {
      getSession: () =>
        request('GET', '/auth/session', sessionSchema.nullable()),
      signIn: (body) =>
        request('POST', '/auth/sign-in', sessionSchema, { body }),
      signUp: (body) =>
        request('POST', '/auth/sign-up', sessionSchema, { body }),
      continueAsGuest: () => request('POST', '/auth/guest', sessionSchema),
      upgradeGuest: (body) =>
        request('POST', '/auth/upgrade', sessionSchema, { body }),
      signOut: async () =>
        toVoid(await request('POST', '/auth/sign-out', z.null())),
      deleteAccount: async (body) =>
        toVoid(
          await request('POST', '/auth/delete-account', z.null(), { body }),
        ),
      getGatewayToken: (isInRun) =>
        request('GET', '/auth/token', gatewayTokenSchema, { isInRun }),
    },
    catalog: {
      getFilterOptions: () =>
        request('GET', '/catalog/filter-options', filterOptionsSchema),
      // Revalidated by ETag: ~300 bytes when unchanged
      getPlayerDirectory: () =>
        request('GET', '/catalog/players', playerDirectorySchema, {
          cache: 'no-cache',
        }),
      getOverview: () =>
        request('GET', '/catalog/overview', catalogOverviewSchema),
      getArchive: (query) =>
        request('GET', '/catalog/matches', archivePageSchema, { query }),
    },
    solo: {
      findMatch: (body) =>
        request('POST', '/solo/sessions', soloMatchOfferSchema, { body }),
      chooseSide: (sessionId, side) =>
        request('POST', `${SOLO_SESSION}/side`, soloSessionSchema, {
          params: { sessionId },
          body: { side },
          isInRun: true,
        }),
      guess: (body) =>
        request('POST', `${SOLO_SESSION}/guesses`, soloGuessResponseSchema, {
          params: { sessionId: body.sessionId },
          body,
          isInRun: true,
        }),
      syncSession: (sessionId) =>
        request('GET', SOLO_SESSION, soloSessionSchema, {
          params: { sessionId },
          isInRun: true,
        }),
      quit: (sessionId) =>
        request('POST', `${SOLO_SESSION}/quit`, soloSummarySchema, {
          params: { sessionId },
          isInRun: true,
        }),
      getSummary: (sessionId) =>
        request('GET', `${SOLO_SESSION}/summary`, soloSummarySchema, {
          params: { sessionId },
          isInRun: true,
        }),
      getAllowance: () =>
        request('GET', '/solo/allowance', soloAllowanceSchema),
    },
    profile: {
      getProfile: () => request('GET', '/profile', profileSchema),
      getHistory: ({ cursor, limit }) =>
        request('GET', '/profile/history', historyPageSchema, {
          query: { cursor, limit },
        }),
    },
  };
}
