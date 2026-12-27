import type { ErrorEvent } from '@sentry/browser';
import type { ErrorReport } from '@/lib/observability/error-report';

// `GET /profile: stats.accuracy`, made of our own names only
function valueOf({ contract }: ErrorReport): string | undefined {
  return contract
    ? `${contract.call}: ${contract.fields.join(', ')}`
    : undefined;
}

export function eventOf(report: ErrorReport): ErrorEvent {
  const { where, type, page, digest, contract, frames } = report;
  return {
    type: undefined,
    level: 'error',
    exception: {
      values: [
        {
          type,
          value: valueOf(report),
          stacktrace: frames.length
            ? {
                // Sentry reads the oldest call first
                frames: frames.toReversed().map((frame) => ({
                  filename: frame.file,
                  function: frame.fn,
                  lineno: frame.line,
                  colno: frame.column,
                  in_app: true,
                })),
              }
            : undefined,
        },
      ],
    },
    tags: { where, page, ...(digest ? { digest } : {}) },
    // No stack to group by, so the problem itself is the key
    fingerprint: contract
      ? ['contract', contract.call, ...contract.fields]
      : undefined,
  };
}

// The last step before sending: drops what Sentry added
export function onlyAllowed(event: ErrorEvent): ErrorEvent {
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: event.platform,
    level: event.level,
    environment: event.environment,
    release: event.release,
    exception: event.exception,
    tags: event.tags,
    fingerprint: event.fingerprint,
  };
}
