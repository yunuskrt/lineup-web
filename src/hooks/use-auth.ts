import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { getApiClient } from '@/lib/api';
import { isSessionLost } from '@/lib/api/session-loss';
import { ApiRequestError, apiErrorOf, unwrap } from '@/lib/api/unwrap';
import { signUpTarget } from '@/lib/auth';
import { playerChangedError, SIGNED_OUT_ERROR } from '@/lib/delete-account';
import { reportError } from '@/lib/observability/reporter';
import { clearOpenRun } from '@/lib/practice';
import {
  HISTORY_QUERY_KEY,
  PROFILE_QUERY_KEY,
  SOLO_ALLOWANCE_QUERY_KEY,
} from '@/lib/query-keys';
import type { ApiError } from '@/types/api';
import type {
  DeleteAccountRequest,
  DeletedAccount,
  Session,
  SignInRequest,
  SignUpRequest,
} from '@/types/auth';

export const SESSION_QUERY_KEY = ['session'] as const;

// Mutations write the session, so rarely stale
const SESSION_STALE_TIME_MS = 5 * 60_000;

function currentSession(queryClient: QueryClient): Session | null {
  return queryClient.getQueryData<Session | null>(SESSION_QUERY_KEY) ?? null;
}

function useSessionWriter() {
  const queryClient = useQueryClient();
  return (session: Session | null) =>
    queryClient.setQueryData(SESSION_QUERY_KEY, session);
}

const sessionQuery = queryOptions({
  queryKey: SESSION_QUERY_KEY,
  queryFn: async () => unwrap(await getApiClient().auth.getSession()),
  staleTime: SESSION_STALE_TIME_MS,
});

export function useSession() {
  return useQuery(sessionQuery);
}

export function useSignIn() {
  const writeSession = useSessionWriter();
  return useMutation({
    mutationFn: async (request: SignInRequest) =>
      unwrap(await getApiClient().auth.signIn(request)),
    onSuccess: writeSession,
    meta: { isCredentialCheck: true },
  });
}

export function useSignUp() {
  const queryClient = useQueryClient();
  const writeSession = useSessionWriter();
  return useMutation({
    mutationFn: async (request: SignUpRequest) => {
      const { auth } = getApiClient();
      const target = signUpTarget(currentSession(queryClient));
      const result =
        target === 'upgradeGuest'
          ? await auth.upgradeGuest(request)
          : await auth.signUp(request);
      return unwrap(result);
    },
    onSuccess: writeSession,
  });
}

export function useContinueAsGuest() {
  const writeSession = useSessionWriter();
  return useMutation({
    mutationFn: async () => unwrap(await getApiClient().auth.continueAsGuest()),
    onSuccess: writeSession,
  });
}

// A signed-out player starts as a guest, no wall
export async function ensureSession(
  queryClient: QueryClient,
): Promise<Session> {
  // Never the cache: another tab may have changed it
  const session = await queryClient.query({ ...sessionQuery, staleTime: 0 });
  if (session) return session;
  return unwrap(await getApiClient().auth.continueAsGuest());
}

export function useEnsureSession() {
  const queryClient = useQueryClient();
  const writeSession = useSessionWriter();
  return useMutation({
    mutationFn: () => ensureSession(queryClient),
    onSuccess: writeSession,
  });
}

// Forgets the user: their session and their numbers
export function clearSession(queryClient: QueryClient): void {
  queryClient.setQueryData(SESSION_QUERY_KEY, null);
  queryClient.removeQueries({ queryKey: PROFILE_QUERY_KEY });
  queryClient.removeQueries({ queryKey: HISTORY_QUERY_KEY });
  queryClient.removeQueries({ queryKey: SOLO_ALLOWANCE_QUERY_KEY });
}

// Calls outside TanStack still apply its 401 rule
export function failureOf(queryClient: QueryClient, error: unknown): ApiError {
  reportError('Hidden', error);
  if (isSessionLost(error)) clearSession(queryClient);
  return apiErrorOf(error);
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => unwrap(await getApiClient().auth.signOut()),
    onSuccess: () => clearSession(queryClient),
  });
}

// Another tab may have changed who is signed in
async function assertStillSignedIn(shown: Session | null): Promise<void> {
  const session = unwrap(await getApiClient().auth.getSession());
  if (!session) throw new ApiRequestError(SIGNED_OUT_ERROR);
  const { id, isGuest, handle } = session.user;
  if (id !== shown?.user.id || isGuest !== shown.user.isGuest) {
    throw new ApiRequestError(playerChangedError(handle));
  }
}

// A lost answer: with no session left, it did work
async function isSessionGone(): Promise<boolean> {
  const result = await getApiClient().auth.getSession();
  return result.success && result.data === null;
}

export async function deleteAccount(
  queryClient: QueryClient,
  request: DeleteAccountRequest,
): Promise<DeletedAccount> {
  const shown = currentSession(queryClient);
  await assertStillSignedIn(shown);

  const result = await getApiClient().auth.deleteAccount(request);
  const isLost = !result.success && result.error.code === 'network';
  if (!isLost || !(await isSessionGone())) unwrap(result);

  clearSession(queryClient);
  clearOpenRun();
  return { wasGuest: shown?.user.isGuest ?? false };
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: DeleteAccountRequest) =>
      deleteAccount(queryClient, request),
  });
}
