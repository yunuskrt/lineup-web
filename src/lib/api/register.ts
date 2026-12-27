import { setApiClient } from '@/lib/api/client';
import {
  API_MODE,
  apiUrl,
  MOCK_PRO_ENABLED,
  MOCK_TIER,
} from '@/lib/api/config';
import { setDuelClient } from '@/lib/api/duel-client';
import { createHttpApiClient } from '@/lib/api/http/api-client';
import { createMockApiClient } from '@/lib/api/mock/api-client';
import { createMockDuelClient } from '@/lib/api/mock/duel-client';
import { type DuelScenario, isDuelScenario } from '@/lib/api/mock/scenarios';
import { createStore } from '@/lib/api/mock/store';
import { API_PREFIX } from '@/lib/api/proxy-request';
import { createSocketDuelClient } from '@/lib/api/socket/duel-client';

export const SCENARIO_PARAM = 'scenario';

// Low enough to trip by typing
const SCENARIO_RATE_LIMIT = { max: 2, windowMs: 3_000 };

let isRegistered = false;

// Read once, on a full page load, outside production
export function scenarioFrom(search: string): DuelScenario | undefined {
  if (process.env.NODE_ENV === 'production') return undefined;
  const name = new URLSearchParams(search).get(SCENARIO_PARAM);
  return name !== null && isDuelScenario(name) ? name : undefined;
}

export function registerApiClient(): void {
  if (isRegistered) return;

  if (API_MODE === 'real') {
    // Read first, so a bad address stops the app
    const socketUrl = apiUrl();
    const api = createHttpApiClient(API_PREFIX);
    setApiClient(api);
    setDuelClient(
      createSocketDuelClient(socketUrl, (isInRun) =>
        api.auth.getGatewayToken(isInRun),
      ),
    );
    isRegistered = true;
    return;
  }

  const scenario =
    typeof window === 'undefined'
      ? undefined
      : scenarioFrom(window.location.search);
  // One store, so a finished duel reaches the profile
  const store = createStore();
  setApiClient(
    createMockApiClient({
      store,
      rateLimit: scenario === 'rateLimited' ? SCENARIO_RATE_LIMIT : undefined,
      tier: MOCK_TIER,
      proEnabled: MOCK_PRO_ENABLED,
    }),
  );
  setDuelClient(createMockDuelClient({ store, scenario }));
  isRegistered = true;
}
