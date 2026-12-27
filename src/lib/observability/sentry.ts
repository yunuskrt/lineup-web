import { BrowserClient, makeFetchTransport } from '@sentry/browser';
import type { ErrorReport } from '@/lib/observability/error-report';
import { eventOf, onlyAllowed } from '@/lib/observability/sentry-event';

// Unset, version 11 collects all of these
const COLLECT_NOTHING = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  genAI: { inputs: false, outputs: false },
  databaseQueryData: false,
  graphQL: { document: false, variables: false },
  stackFrameVariables: false,
  frameContextLines: 0,
};

let client: BrowserClient | null = null;

function clientOf(dsn: string): BrowserClient {
  if (client) return client;
  client = new BrowserClient({
    dsn,
    environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT,
    release: process.env.NEXT_PUBLIC_RELEASE,
    transport: makeFetchTransport,
    // Our own reports carry their frames
    stackParser: () => [],
    integrations: [],
    dataCollection: COLLECT_NOTHING,
    sendClientReports: false,
    beforeSend: onlyAllowed,
  });
  client.init();
  return client;
}

export function sendReport(report: ErrorReport, dsn: string): void {
  clientOf(dsn).captureEvent(eventOf(report));
}
