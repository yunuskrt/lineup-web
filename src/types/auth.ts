import type { z } from 'zod';
import type {
  deleteAccountRequestSchema,
  gatewayTokenSchema,
  sessionSchema,
  signInRequestSchema,
  signUpRequestSchema,
  upgradeGuestRequestSchema,
} from '@/lib/api/schemas/auth';

export type SignInRequest = z.infer<typeof signInRequestSchema>;
export type SignUpRequest = z.infer<typeof signUpRequestSchema>;
export type UpgradeGuestRequest = z.infer<typeof upgradeGuestRequestSchema>;
export type DeleteAccountRequest = z.infer<typeof deleteAccountRequestSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type GatewayToken = z.infer<typeof gatewayTokenSchema>;

export type AuthField = 'email' | 'password' | 'handle';
export type AuthFieldValues = Partial<Record<AuthField, string>>;
export type AuthFieldErrors = Partial<Record<AuthField, string>>;
export type SignUpTarget = 'signUp' | 'upgradeGuest';
// What the deleted notice names
export type DeletedAccount = { wasGuest: boolean };
export type AuthMode = 'sign-in' | 'sign-up';
