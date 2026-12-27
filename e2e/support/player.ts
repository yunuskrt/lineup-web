import { randomBytes } from 'node:crypto';
import { type Api, unwrap } from '@/e2e/support/api';
import type { SignUpRequest } from '@/types/auth';

export type Player = {
  api: Api;
  // Set before an account is made, so it is always deleted
  account: SignUpRequest | null;
};

export function newAccount(): SignUpRequest {
  const id = randomBytes(6).toString('hex');
  return {
    handle: `e2e-${id}`,
    email: `e2e-${id}@example.com`,
    password: randomBytes(12).toString('base64url'),
  };
}

export async function removePlayer({ api, account }: Player) {
  let session = unwrap(await api.session());
  if (!session && account) {
    const signedIn = await api.signIn(account);
    // The test already deleted it, or it was never made
    if (!signedIn.success && signedIn.error.code === 'unauthorized') return;
    session = unwrap(signedIn);
  }
  if (!session) return;
  const password = session.user.isGuest ? undefined : account?.password;
  unwrap(await api.deleteAccount(password));
}
