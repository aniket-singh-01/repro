import { createHash } from 'node:crypto';

/** One captured interaction leading up to the complaint. */
export interface ClickStep {
  selector: string;
  text?: string;
  at: number;
}

export interface ConsoleError {
  message: string;
  stack?: string;
  at: number;
}

export interface FailedRequest {
  url: string;
  method: string;
  status: number;
  at: number;
}

export interface Evidence {
  consoleErrors: ConsoleError[];
  failedRequests: FailedRequest[];
  clickPath: ClickStep[];
  screenshotDataUrl?: string;
  viewport: { width: number; height: number };
  userAgent: string;
  appVersion?: string;
}

/**
 * Strips the parts of an error message that vary per occurrence (ids, numbers,
 * quoted values, hex) so the same underlying bug hashes identically across users.
 */
export function normaliseErrorMessage(message: string): string {
  return message
    .toLowerCase()
    .replace(/0x[0-9a-f]+/g, '<hex>')
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, '<uuid>')
    .replace(/["'`][^"'`]*["'`]/g, '<str>')
    .replace(/\d+/g, '<n>')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Only the shape of the path matters for grouping, not the labels users saw. */
function normaliseClickPath(clickPath: ClickStep[]): string {
  return clickPath
    .slice(-5)
    .map((step) => step.selector.replace(/:nth-child\(\d+\)/g, ''))
    .join('>');
}

/**
 * Groups reports that describe the same underlying failure. Deliberately ignores
 * the free-text complaint: two users describe one bug in two different ways, and
 * the machine-observable evidence is the reliable signal.
 */
export function fingerprintReport(pageUrl: string, evidence: Evidence): string {
  const path = safePathname(pageUrl);
  const topError = evidence.consoleErrors[0]?.message ?? '';
  const topFailure = evidence.failedRequests[0];
  const parts = [
    path,
    normaliseErrorMessage(topError),
    topFailure ? `${topFailure.method} ${safePathname(topFailure.url)} ${topFailure.status}` : '',
    normaliseClickPath(evidence.clickPath),
  ];
  return createHash('sha256').update(parts.join('|')).digest('hex').slice(0, 32);
}

function safePathname(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}
