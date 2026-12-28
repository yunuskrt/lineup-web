import type { APIRequestContext } from '@playwright/test';
import { z } from 'zod';
import { targetOf } from '@/e2e/support/target';
import { sessionSchema } from '@/lib/api/schemas/auth';
import {
  archivePageSchema,
  filterOptionsSchema,
} from '@/lib/api/schemas/catalog';
import { apiResultSchema } from '@/lib/api/schemas/result';
import {
  soloMatchOfferSchema,
  soloSessionSchema,
  soloSummarySchema,
} from '@/lib/api/schemas/solo';
import type { ApiResult } from '@/types/api';
import type { SignInRequest, SignUpRequest } from '@/types/auth';
import type { ArchiveQuery } from '@/types/catalog';
import type { SoloStartRequest } from '@/types/solo';
import type { Side } from '@/types/match';

export const ORIGIN = targetOf(process.env.E2E_URL);

export type Api = ReturnType<typeof apiOf>;

export function unwrap<T>(result: ApiResult<T>): T {
  if (result.success) return result.data;
  throw new Error(`${result.error.code}: ${result.error.message}`);
}

// Sends the cookies of whoever owns the request
export function apiOf(request: APIRequestContext) {
  async function call<S extends z.ZodType>(
    method: 'GET' | 'POST',
    path: string,
    dataSchema: S,
    options: { data?: unknown; params?: Record<string, string | number> } = {},
  ): Promise<ApiResult<z.output<S>>> {
    const answer = await request.fetch(`/api${path}`, {
      method,
      headers: { Origin: ORIGIN },
      ...options,
    });
    const body: unknown = await answer.json().catch(() => null);
    const parsed = apiResultSchema(dataSchema).safeParse(body);
    if (parsed.success) return parsed.data as ApiResult<z.output<S>>;

    // Field paths only: a body could hold player data
    const fields = parsed.error.issues.map((issue) => issue.path.join('.'));
    throw new Error(
      `${method} ${path} (${answer.status()}) doesn't match the contract: ${fields.join(', ')}`,
    );
  }

  return {
    session: () => call('GET', '/auth/session', sessionSchema.nullable()),
    guest: () => call('POST', '/auth/guest', sessionSchema),
    signUp: (data: SignUpRequest) =>
      call('POST', '/auth/sign-up', sessionSchema, { data }),
    signIn: (data: SignInRequest) =>
      call('POST', '/auth/sign-in', sessionSchema, { data }),
    deleteAccount: (password?: string) =>
      call('POST', '/auth/delete-account', z.null(), { data: { password } }),
    filterOptions: () =>
      call('GET', '/catalog/filter-options', filterOptionsSchema),
    matches: (params: ArchiveQuery) =>
      call('GET', '/catalog/matches', archivePageSchema, { params }),
    startSolo: (data: SoloStartRequest) =>
      call('POST', '/solo/sessions', soloMatchOfferSchema, { data }),
    pickSide: (sessionId: string, side: Side) =>
      call('POST', `/solo/sessions/${sessionId}/side`, soloSessionSchema, {
        data: { side },
      }),
    quit: (sessionId: string) =>
      call('POST', `/solo/sessions/${sessionId}/quit`, soloSummarySchema),
  };
}
