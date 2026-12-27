import type { ApiResult } from '@/types/api';
import type {
  DeleteAccountRequest,
  GatewayToken,
  Session,
  SignInRequest,
  SignUpRequest,
  UpgradeGuestRequest,
} from '@/types/auth';
import type {
  ArchivePage,
  ArchiveQuery,
  CatalogOverview,
  FilterOptions,
  PlayerDirectory,
} from '@/types/catalog';
import type { AppConfig } from '@/types/config';
import type { Side } from '@/types/match';
import type { HistoryPage, HistoryQuery, Profile } from '@/types/profile';
import type {
  SoloAllowance,
  SoloGuessRequest,
  SoloGuessResponse,
  SoloMatchOffer,
  SoloSession,
  SoloStartRequest,
  SoloSummary,
} from '@/types/solo';

export interface AuthApi {
  getSession(): Promise<ApiResult<Session | null>>;
  signIn(request: SignInRequest): Promise<ApiResult<Session>>;
  signUp(request: SignUpRequest): Promise<ApiResult<Session>>;
  continueAsGuest(): Promise<ApiResult<Session>>;
  upgradeGuest(request: UpgradeGuestRequest): Promise<ApiResult<Session>>;
  signOut(): Promise<ApiResult<void>>;
  // At once and for good, on every device
  deleteAccount(request: DeleteAccountRequest): Promise<ApiResult<void>>;
  // For the socket handshake only
  // In a run the server is awake: the short limit
  getGatewayToken(isInRun: boolean): Promise<ApiResult<GatewayToken>>;
}

export interface CatalogApi {
  getFilterOptions(): Promise<ApiResult<FilterOptions>>;
  // Once per match, for guess suggestions
  getPlayerDirectory(): Promise<ApiResult<PlayerDirectory>>;
  // Public: the landing page, before any session
  getOverview(): Promise<ApiResult<CatalogOverview>>;
  // Pro while the switch is on; public while off
  getArchive(query: ArchiveQuery): Promise<ApiResult<ArchivePage>>;
}

export interface SoloApi {
  // Filters always; `matchId` picks one (Pro)
  findMatch(request: SoloStartRequest): Promise<ApiResult<SoloMatchOffer>>;
  chooseSide(sessionId: string, side: Side): Promise<ApiResult<SoloSession>>;
  guess(request: SoloGuessRequest): Promise<ApiResult<SoloGuessResponse>>;
  // Re-read server state when the countdown hits 0
  syncSession(sessionId: string): Promise<ApiResult<SoloSession>>;
  quit(sessionId: string): Promise<ApiResult<SoloSummary>>;
  getSummary(sessionId: string): Promise<ApiResult<SoloSummary>>;
  // Today's runs; the web never counts its own
  getAllowance(): Promise<ApiResult<SoloAllowance>>;
}

export interface ProfileApi {
  getProfile(): Promise<ApiResult<Profile>>;
  getHistory(query: HistoryQuery): Promise<ApiResult<HistoryPage>>;
}

export interface ConfigApi {
  // Public: whether the Free/Pro split is on
  getConfig(): Promise<ApiResult<AppConfig>>;
}

export interface ApiClient {
  config: ConfigApi;
  auth: AuthApi;
  catalog: CatalogApi;
  solo: SoloApi;
  profile: ProfileApi;
}

let registeredClient: ApiClient | null = null;

export function setApiClient(client: ApiClient): void {
  registeredClient = client;
}

export function getApiClient(): ApiClient {
  if (!registeredClient) {
    throw new Error(
      'No API client registered. Call setApiClient() during app bootstrap.',
    );
  }

  return registeredClient;
}
