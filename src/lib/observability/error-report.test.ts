import { globSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ApiRequestError } from '@/lib/api/unwrap';
import {
  contractReportOf,
  MAX_REPORTS,
  pageOf,
  REPORT_EVERY_MS,
  ReportLimiter,
  reportKey,
  reportOf,
} from '@/lib/observability/error-report';

const ORIGIN = 'https://play.example';
const CHUNK = `${ORIGIN}/_next/static/chunks/0a-b_c~1.js`;
const ADDRESS = { origin: ORIGIN, pathname: '/play/duel' };

const PRIVATE = [
  'dan@example.com',
  'eyJhbGciOi.token',
  'Paolo Maldini',
  'K7QM2X',
  'deadball_dan',
  '203.0.113.9',
];
const PRIVATE_TEXT = PRIVATE.join(' ');

function errorWith(stack: string, message = PRIVATE_TEXT, name = 'TypeError') {
  const error = new Error(message);
  error.name = name;
  error.stack = stack;
  return error;
}

const CHROME_STACK = [
  `TypeError: ${PRIVATE_TEXT}`,
  `    at t (${CHUNK}:1:4210)`,
  `    at async Object.send [as go] (${CHUNK}?dpl=K7QM2X:2:7)`,
  `    at ${CHUNK}:3:9`,
  `    at ${ORIGIN}/play/duel?room=K7QM2X:12:3`,
  '    at x (chrome-extension://abc/inject.js:1:1)',
  '    at y (https://cdn.example/_next/static/chunks/a.js:1:1)',
].join('\n');

const FIREFOX_STACK = [
  `t@${CHUNK}:1:4210`,
  `@${CHUNK}:3:9`,
  `Paolo Maldini@${CHUNK}:4:1`,
  `x@${ORIGIN}/play/duel?room=K7QM2X:12:3`,
  '',
].join('\n');

function expectNothingPrivate(report: unknown) {
  const sent = JSON.stringify(report);
  for (const text of PRIVATE) expect(sent).not.toContain(text);
}

describe('reportOf', () => {
  it('reads a Chrome stack, keeping only our own files', () => {
    const report = reportOf('Window', errorWith(CHROME_STACK), ADDRESS);
    expect(report).toEqual({
      where: 'Window',
      type: 'TypeError',
      page: '/play/duel',
      digest: null,
      contract: null,
      frames: [
        { file: CHUNK, fn: 't', line: 1, column: 4210 },
        { file: CHUNK, fn: 'Object.send', line: 2, column: 7 },
        { file: CHUNK, fn: '?', line: 3, column: 9 },
      ],
    });
    expectNothingPrivate(report);
  });

  it('reads a Firefox or Safari stack', () => {
    const report = reportOf('Window', errorWith(FIREFOX_STACK), ADDRESS);
    expect(report?.frames).toEqual([
      { file: CHUNK, fn: 't', line: 1, column: 4210 },
      { file: CHUNK, fn: '?', line: 3, column: 9 },
      { file: CHUNK, fn: '?', line: 4, column: 1 },
    ]);
    expectNothingPrivate(report);
  });

  it.each(['t', 'a', 'static'])('keeps a Firefox stack for "%s"', (text) => {
    const report = reportOf('Window', errorWith(FIREFOX_STACK, text), ADDRESS);
    expect(report?.frames[0]).toEqual({
      file: CHUNK,
      fn: 't',
      line: 1,
      column: 4210,
    });
  });

  it('never reads a frame out of the text', () => {
    const message = `x\n    at Maldini (${CHUNK}:9:9)`;
    const stack = `Error: ${message}\n    at t (${CHUNK}:1:2)`;
    const report = reportOf('Page', errorWith(stack, message), ADDRESS);
    expect(report?.frames).toEqual([
      { file: CHUNK, fn: 't', line: 1, column: 2 },
    ]);
  });

  it('drops a name or digest that could be text', () => {
    const error = errorWith(CHROME_STACK, 'x', PRIVATE_TEXT);
    Object.assign(error, { digest: PRIVATE_TEXT });
    const report = reportOf('Page', error, ADDRESS);
    expect(report).toMatchObject({ type: 'Error', digest: null });
    expectNothingPrivate(report);
  });

  it("keeps Next's digest", () => {
    const error = Object.assign(new Error('x'), { digest: '2338461201' });
    expect(reportOf('Page', error, ADDRESS)?.digest).toBe('2338461201');
  });

  it.each(['Page', 'Window', 'Hidden'] as const)(
    'leaves out what the player already heard about (%s)',
    (where) => {
      const codes = ['unauthorized', 'rate_limited', 'network'] as const;
      for (const code of codes) {
        const error = new ApiRequestError({
          code,
          message: 'x',
          retryAfterMs: null,
        });
        error.stack = CHROME_STACK;
        expect(reportOf(where, error, ADDRESS)).toBeNull();
      }
    },
  );

  it('leaves out a file that a new version replaced', () => {
    const error = errorWith(CHROME_STACK, 'x', 'ChunkLoadError');
    expect(reportOf('Page', error, ADDRESS)).toBeNull();
  });

  it('leaves out uncaught errors from outside our files', () => {
    const extension = 'Error\n    at x (chrome-extension://abc/a.js:1:1)';
    expect(reportOf('Window', errorWith(extension), ADDRESS)).toBeNull();
    // "Script error." has no error at all
    expect(reportOf('Window', null, ADDRESS)).toBeNull();
    expect(reportOf('Window', PRIVATE_TEXT, ADDRESS)).toBeNull();
  });

  it('reports a crashed page even without a frame', () => {
    const report = reportOf('Page', PRIVATE_TEXT, ADDRESS);
    expect(report).toMatchObject({ type: 'string', frames: [] });
    expectNothingPrivate(report);
  });
});

describe('pageOf', () => {
  it('knows every page of the app', () => {
    const pages = globSync('src/app/**/page.tsx')
      .filter((file) => !file.includes('/dev/'))
      .map((file) =>
        file
          .replace('src/app', '')
          .replace(/\/\([^)]+\)/g, '')
          .replace(/\/page\.tsx$/, ''),
      )
      .map((path) => path || '/');
    expect(pages).toHaveLength(10);
    for (const page of pages) expect(pageOf(page)).toBe(page);
  });

  it('never passes on an address somebody typed', () => {
    expect(pageOf('/dan@example.com')).toBe('other');
    expect(pageOf('/play/duel/K7QM2X')).toBe('other');
  });
});

describe('contractReportOf', () => {
  it('names the call and each field once', () => {
    const report = contractReportOf(
      'GET /catalog/matches',
      ['data.matches.3.score', 'data.matches.12.score', '', '4.name'],
      ADDRESS,
    );
    expect(report).toMatchObject({
      where: 'Contract',
      contract: {
        call: 'GET /catalog/matches',
        fields: ['data.matches.*.score', '(whole answer)', '*.name'],
      },
    });
  });

  it('keeps the list short', () => {
    const paths = Array.from({ length: 40 }, (_, i) => `data.field${i}x`);
    expect(contractReportOf('x', paths, ADDRESS).contract?.fields).toHaveLength(
      10,
    );
  });
});

describe('reportKey', () => {
  it('is one key for one bug, however it was caught', () => {
    const error = errorWith(CHROME_STACK);
    const [page, hidden] = [
      reportOf('Page', error, ADDRESS),
      reportOf('Hidden', error, { ...ADDRESS, pathname: '/play' }),
    ];
    expect(reportKey(page!)).toBe(reportKey(hidden!));
  });

  it('differs by place and by field', () => {
    const other = CHROME_STACK.replace(':1:4210', ':1:4211');
    const first = reportKey(
      reportOf('Page', errorWith(CHROME_STACK), ADDRESS)!,
    );
    expect(first).not.toBe(
      reportKey(reportOf('Page', errorWith(other), ADDRESS)!),
    );
    expect(reportKey(contractReportOf('x', ['a'], ADDRESS))).not.toBe(
      reportKey(contractReportOf('x', ['b'], ADDRESS)),
    );
  });
});

describe('ReportLimiter', () => {
  it('sends the same problem once an hour', () => {
    const limiter = new ReportLimiter();
    expect(limiter.allow('a', 0)).toBe(true);
    expect(limiter.allow('a', REPORT_EVERY_MS - 1)).toBe(false);
    expect(limiter.allow('b', 1)).toBe(true);
    expect(limiter.allow('a', REPORT_EVERY_MS)).toBe(true);
  });

  it('stops after a fixed number for one page load', () => {
    const limiter = new ReportLimiter();
    const allowed = Array.from({ length: MAX_REPORTS + 5 }, (_, i) =>
      limiter.allow(`key-${i}`, i),
    );
    expect(allowed.filter(Boolean)).toHaveLength(MAX_REPORTS);
  });
});
