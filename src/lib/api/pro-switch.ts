import {
  API_MODE,
  apiUrl,
  CONFIG_MAX_AGE_SECONDS,
  MOCK_PRO_ENABLED,
} from '@/lib/api/config';
import { appConfigSchema } from '@/lib/api/schemas/config';
import { apiResultSchema } from '@/lib/api/schemas/result';

// Off only when the server says so; unknown is not off
export function isSwitchOffIn(body: unknown): boolean {
  const parsed = apiResultSchema(appConfigSchema).safeParse(body);
  return parsed.success && parsed.data.success && !parsed.data.data.proEnabled;
}

// Server only: a failed fetch or a bad body keeps the split on, not a 404
export async function isProSwitchOff(): Promise<boolean> {
  if (API_MODE === 'mock') return !MOCK_PRO_ENABLED;
  try {
    const response = await fetch(`${apiUrl()}/config`, {
      // Else a sleeping Render may answer HTML
      headers: { accept: 'application/json' },
      next: { revalidate: CONFIG_MAX_AGE_SECONDS },
    });
    return isSwitchOffIn(await response.json());
  } catch {
    return false;
  }
}
