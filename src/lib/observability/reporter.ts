import {
  contractReportOf,
  ReportLimiter,
  reportKey,
  reportOf,
  type ErrorReport,
  type ReportSource,
} from '@/lib/observability/error-report';

// Public by nature: it can only add reports
const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

const limiter = new ReportLimiter();

async function send(report: ErrorReport, dsn: string): Promise<void> {
  try {
    // Downloaded only once something broke
    const { sendReport } = await import('@/lib/observability/sentry');
    sendReport(report, dsn);
  } catch {
    // Offline or blocked: the player isn't affected
  }
}

function submit(build: () => ErrorReport | null): void {
  if (!SENTRY_DSN || typeof window === 'undefined') return;
  try {
    const report = build();
    if (!report || !limiter.allow(reportKey(report), Date.now())) return;
    void send(report, SENTRY_DSN);
  } catch {
    // A report must never cause a failure of its own
  }
}

export function reportError(
  where: Exclude<ReportSource, 'Contract'>,
  error: unknown,
): void {
  submit(() => reportOf(where, error, window.location));
}

// `call` is a route pattern or an event name, never a value
export function reportContract(call: string, paths: readonly string[]): void {
  submit(() => contractReportOf(call, paths, window.location));
}
