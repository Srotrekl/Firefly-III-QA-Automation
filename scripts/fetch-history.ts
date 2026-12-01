// Downloads history.json of the published dashboard, so that the new run can be added to it.
// Run: node scripts/fetch-history.ts [address] [file]
//
// A missing file (404) means there is no history yet. Any other problem ends with an error: CI must
// not publish a dashboard then, because that would replace the real history with an empty one.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { siteConfig } from '../src/dashboard/site-config.ts';

const address = process.argv[2] ?? `${siteConfig.siteUrl}history.json`;
const file = process.argv[3] ?? path.resolve(import.meta.dirname, '../test-results/history.json');
const attempts = 3;

async function download(): Promise<string | null> {
  // the query avoids an old copy from the cache of the web server
  const url = new URL(address);
  url.searchParams.set('time', String(Date.now()));
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`the server answered ${response.status}`);
  }
  const body = await response.text();
  if (!Array.isArray(JSON.parse(body))) {
    throw new Error('the answer is not a list of runs');
  }
  return body;
}

rmSync(file, { force: true });
for (let attempt = 1; ; attempt++) {
  try {
    const body = await download();
    if (body === null) {
      process.stdout.write(`No history at ${address} yet, starting with an empty one.\n`);
    } else {
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, body);
      process.stdout.write(`History saved to ${file}\n`);
    }
    break;
  } catch (error) {
    process.stderr.write(`Attempt ${attempt} of ${attempts}: ${(error as Error).message}\n`);
    if (attempt === attempts) {
      process.exitCode = 1;
      break;
    }
    await setTimeout(attempt * 3000);
  }
}
