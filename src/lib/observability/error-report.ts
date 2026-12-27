import { ApiRequestError } from '@/lib/api/unwrap';

// Page: an error screen. Window: nobody caught it.
// Contract: a bad answer. Hidden: shown as a vague message.
export type ReportSource = 'Page' | 'Window' | 'Contract' | 'Hidden';

export type Frame = { file: string; fn: string; line: number; column: number };

export type ContractProblem = { call: string; fields: string[] };

// Every field is safe to send: never the error's text
export type ErrorReport = {
  where: ReportSource;
  type: string;
  page: string;
  digest: string | null;
  contract: ContractProblem | null;
  frames: Frame[];
};

// Where the page is open: only read, never sent whole
export type PageAddress = { origin: string; pathname: string };

const ROUTES: readonly string[] = [
  '/',
  '/archive',
  '/credits',
  '/play',
  '/play/duel',
  '/play/solo',
  '/privacy',
  '/pro',
  '/profile',
  '/sign-in',
];

const NAME = /^[A-Za-z_$][\w$]{0,60}$/;
const FUNCTION = /^[\w$.<>#]{1,80}$/;
const DIGEST = /^[\w@;.-]{1,60}$/;
// Chrome: `at fn (url:1:2)`, or `at url:1:2`
const CHROME_FRAME =
  /^\s*at (?:(?:async |new )?(.+?)(?: \[as [^\]]+\])? \()?(https?:\/\/[^\s()]+):(\d+):(\d+)\)?$/;
// Firefox and Safari: `fn@url:1:2`
const FIREFOX_FRAME = /^(.*?)@(https?:\/\/[^\s@]+):(\d+):(\d+)$/;
const OWN_FILE = /^\/_next\/static\/[\w./~-]+$/;
const MAX_FRAMES = 30;
const MAX_FIELDS = 10;

export function pageOf(pathname: string): string {
  return ROUTES.includes(pathname) ? pathname : 'other';
}

function typeOf(error: unknown): string {
  if (!(error instanceof Error)) return typeof error;
  return NAME.test(error.name) ? error.name : 'Error';
}

function digestOf(error: unknown): string | null {
  if (!(error instanceof Error) || !('digest' in error)) return null;
  const { digest } = error;
  return typeof digest === 'string' && DIGEST.test(digest) ? digest : null;
}

// Only our own built files; an address can hold a room code
function ownFileOf(raw: string, origin: string): string | null {
  if (!URL.canParse(raw)) return null;
  const url = new URL(raw);
  if (url.origin !== origin || !OWN_FILE.test(url.pathname)) return null;
  return `${origin}${url.pathname}`;
}

function framesOf(error: unknown, origin: string): Frame[] {
  if (!(error instanceof Error) || typeof error.stack !== 'string') return [];
  // Chrome puts `Name: text` first; the text may look like a frame
  const text = `: ${error.message}`;
  const at = error.message ? error.stack.indexOf(text) : -1;
  const trace = at < 0 ? error.stack : error.stack.slice(at + text.length);

  const frames: Frame[] = [];
  for (const line of trace.split('\n')) {
    const match = CHROME_FRAME.exec(line) ?? FIREFOX_FRAME.exec(line);
    const file = match && ownFileOf(match[2], origin);
    if (!match || !file) continue;
    const fn = match[1] ?? '';
    frames.push({
      file,
      fn: FUNCTION.test(fn) ? fn : '?',
      line: Number(match[3]),
      column: Number(match[4]),
    });
  }
  return frames.slice(0, MAX_FRAMES);
}

function isExpected(error: unknown): boolean {
  // The server answered, or there was no connection
  if (error instanceof ApiRequestError) return true;
  // A new version replaced the files this page knows
  return error instanceof Error && error.name === 'ChunkLoadError';
}

// Null: nothing worth a report
export function reportOf(
  where: Exclude<ReportSource, 'Contract'>,
  error: unknown,
  address: PageAddress,
): ErrorReport | null {
  if (isExpected(error)) return null;
  const frames = framesOf(error, address.origin);
  // An extension's error, or "Script error."
  if (where === 'Window' && frames.length === 0) return null;
  return {
    where,
    type: typeOf(error),
    page: pageOf(address.pathname),
    digest: digestOf(error),
    contract: null,
    frames,
  };
}

// `matches.3.score` and `matches.7.score` are one problem
function fieldOf(path: string): string {
  return path.replace(/(^|\.)\d+(?=\.|$)/g, '$1*') || '(whole answer)';
}

export function contractReportOf(
  call: string,
  paths: readonly string[],
  address: PageAddress,
): ErrorReport {
  const fields = [...new Set(paths.map(fieldOf))].slice(0, MAX_FIELDS);
  return {
    where: 'Contract',
    type: 'ContractError',
    page: pageOf(address.pathname),
    digest: null,
    contract: { call, fields },
    frames: [],
  };
}

// One key per bug, wherever it was caught
export function reportKey(report: ErrorReport): string {
  const { type, digest, contract, frames } = report;
  const top = frames[0];
  const place = top ? `${top.file}:${top.line}:${top.column}` : null;
  return JSON.stringify([type, digest, contract, place]);
}

export const REPORT_EVERY_MS = 60 * 60_000;
export const MAX_REPORTS = 10;

// A failure that repeats would use up the free quota
export class ReportLimiter {
  private readonly sentAt = new Map<string, number>();
  private count = 0;

  allow(key: string, now: number): boolean {
    if (this.count >= MAX_REPORTS) return false;
    const last = this.sentAt.get(key);
    if (last !== undefined && now - last < REPORT_EVERY_MS) return false;
    this.sentAt.set(key, now);
    this.count += 1;
    return true;
  }
}
