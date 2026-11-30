// Reproduces finding F-001 (docs/FINDINGS.md): account search answers 500 when nothing matches
// while other accounts are being deleted. Needs a running environment and .auth/token.json
// (created by "npm test"). Run: node scripts/repro-f001.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// the address of the application comes from docker/.env, like in the tests
dotenv.config({ path: fileURLToPath(new URL('../docker/.env', import.meta.url)), quiet: true });
const BASE_URL = process.env.APP_URL;
if (!BASE_URL) {
  throw new Error('Missing APP_URL. Run "npm run env:up" first (it creates docker/.env).');
}
const READS = 600;
const WRITERS = 4;

const { token } = JSON.parse(readFileSync(new URL('../.auth/token.json', import.meta.url), 'utf8'));
const headers = {
  Accept: 'application/vnd.api+json',
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token}`,
};
const prefix = `qa-repro${Date.now().toString(36)}-`;
const print = (text) => process.stdout.write(`${text}\n`);

async function call(method, path, body) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body && JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
}

const createAccount = (name) =>
  call('POST', '/api/v1/accounts', {
    name: `${prefix}${name}`,
    type: 'asset',
    account_role: 'defaultAsset',
    opening_balance: '100',
    opening_balance_date: '2025-01-15',
  });

const search = (text) =>
  call('GET', `/api/v1/search/accounts?field=name&type=all&query=${encodeURIComponent(text)}`);

const readers = {
  'search with no match': () => search(`${prefix}does-not-exist`),
  'search with one match': () => search(`${prefix}stable`),
  'autocomplete with no match': () =>
    call('GET', `/api/v1/autocomplete/accounts?query=${prefix}does-not-exist`),
};

const stable = await createAccount('stable');
// account names must never repeat, so the counter runs over all rounds
let counter = 0;
const writerProblems = [];

for (const concurrentDeletes of [false, true]) {
  print(`\nother accounts being created and deleted at the same time: ${concurrentDeletes}`);
  for (const [name, read] of Object.entries(readers)) {
    let running = concurrentDeletes;
    const writer = async () => {
      while (running) {
        const created = await createAccount(`churn-${counter++}`);
        if (created.status !== 200) {
          writerProblems.push(`create ${created.status} ${JSON.stringify(created.body)}`);
          continue;
        }
        const deleted = await call('DELETE', `/api/v1/accounts/${created.body.data.id}`);
        if (deleted.status !== 204) {
          writerProblems.push(`delete ${deleted.status} ${JSON.stringify(deleted.body)}`);
        }
      }
    };
    const writers = concurrentDeletes ? Array.from({ length: WRITERS }, writer) : [];
    const statuses = {};
    let message = '';
    for (let i = 0; i < READS; i++) {
      const { status, body } = await read();
      statuses[status] = (statuses[status] ?? 0) + 1;
      if (status === 500) message = body.message;
    }
    running = false;
    await Promise.all(writers);
    print(`  ${name.padEnd(28)} ${JSON.stringify(statuses)} ${message}`);
  }
}

await call('DELETE', `/api/v1/accounts/${stable.body.data.id}`);

print(`\nfailed create/delete requests of the writers: ${writerProblems.length}`);
for (const problem of [...new Set(writerProblems)].slice(0, 5)) {
  print(`  ${problem.slice(0, 300)}`);
}
