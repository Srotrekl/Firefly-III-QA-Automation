// Looks into the Playwright HTML report before it is published, as a second safety net: the text
// given to expect() becomes the name of a step, so a careless test could put a whole answer of the
// server into a green report. A report that cannot be checked is treated like one with a problem.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { isPlaywrightJson, readTests } from './playwright-results.ts';

export type ReportContent = 'missing' | 'clean' | 'sensitive';

const sensitive: RegExp[] = [
  // an API token (JWT)
  /eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/,
  // the signing key of a webhook; inside the report data the quotes are escaped
  /\\*"secret\\*"\s*:\s*\\*"[^"\\]/,
  // details of a server error
  /SQLSTATE\[/,
  /Internal Firefly III Exception/,
];

export function isSensitive(text: string): boolean {
  return sensitive.some((pattern) => pattern.test(text));
}

/** The files of a zip archive as text. Only what the report needs: stored and deflated entries. */
function unzip(archive: Buffer): string[] {
  // the "end of central directory" record is at the end of the archive
  const end = archive.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end === -1) {
    throw new Error('not a zip archive');
  }
  const files: string[] = [];
  let entry = archive.readUInt32LE(end + 16);
  for (let index = 0; index < archive.readUInt16LE(end + 10); index++) {
    const method = archive.readUInt16LE(entry + 10);
    const size = archive.readUInt32LE(entry + 20);
    const header = archive.readUInt32LE(entry + 42);
    const start =
      header + 30 + archive.readUInt16LE(header + 26) + archive.readUInt16LE(header + 28);
    const content = archive.subarray(start, start + size);
    if (method !== 0 && method !== 8) {
      throw new Error(`unknown compression ${method}`);
    }
    files.push((method === 8 ? inflateRawSync(content) : content).toString('utf8'));
    entry +=
      46 +
      archive.readUInt16LE(entry + 28) +
      archive.readUInt16LE(entry + 30) +
      archive.readUInt16LE(entry + 32);
  }
  return files;
}

/** Did a test tagged "security" fail, also only on a first attempt? Throws when that cannot be read. */
function securityTestFailed(folder: string): boolean {
  const report: unknown = JSON.parse(readFileSync(path.join(folder, 'results.json'), 'utf8'));
  if (!isPlaywrightJson(report)) {
    throw new Error('results.json is not a Playwright JSON report');
  }
  return readTests(report).some(
    (test) => test.tags.includes('security') && ['failed', 'flaky'].includes(test.outcome),
  );
}

/**
 * Looks into test-results/ (traces, screenshots, videos, error-context.md of failed tests) before
 * it is uploaded as a CI artifact, the same way the HTML report is checked: a trace contains
 * complete requests and answers of the application, so it needs the same safety net, but on a
 * different gate — unlike the HTML report, this must be checked (and ideally uploaded) even when
 * the run failed, since that is exactly when there is something in it to look at.
 *
 * The text search below cannot see into screenshots and videos (they are skipped), and a trace holds
 * whole answers of the application. For a failed security test those answers are exactly the data
 * the test was about (another user's objects, tokens), so when any test tagged "security" failed
 * (or failed once and passed on a retry), nothing in test-results/ is uploaded at all. Which test
 * failed is read from results.json; without that file there is no way to tell, so nothing is
 * uploaded either.
 */
export function checkTestResults(folder: string): ReportContent {
  if (!existsSync(folder)) {
    return 'missing';
  }
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
  if (files.length === 0) {
    return 'missing';
  }
  try {
    if (securityTestFailed(folder)) {
      return 'sensitive';
    }
    const texts = files.flatMap((file) => {
      if (file.endsWith('.png') || file.endsWith('.webm')) {
        return [];
      }
      const buffer = readFileSync(file);
      return file.endsWith('.zip') ? unzip(buffer) : [buffer.toString('utf8')];
    });
    return texts.some(isSensitive) ? 'sensitive' : 'clean';
  } catch {
    return 'sensitive';
  }
}

export function checkHtmlReport(folder: string): ReportContent {
  const page = path.join(folder, 'index.html');
  if (!existsSync(page)) {
    return 'missing';
  }
  // a green run stores no attachments, so the report is a single file
  if (readdirSync(folder).length !== 1) {
    return 'sensitive';
  }
  try {
    const html = readFileSync(page, 'utf8');
    const data = /data:application\/zip;base64,([A-Za-z0-9+/=]+)/.exec(html);
    if (!data) {
      return 'sensitive';
    }
    const texts = [html, ...unzip(Buffer.from(data[1], 'base64'))];
    return texts.some(isSensitive) ? 'sensitive' : 'clean';
  } catch {
    return 'sensitive';
  }
}
