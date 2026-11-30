// Reproduces finding F-004 (docs/FINDINGS.md): while exchange rates are being changed, other
// requests sometimes answer 500. Needs a running environment and .auth/token.json
// (created by "npm test"). Run: node scripts/repro-f004.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// the address of the application comes from docker/.env, like in the tests
dotenv.config({ path: fileURLToPath(new URL('../docker/.env', import.meta.url)), quiet: true });
const BASE_URL = process.env.APP_URL;
if (!BASE_URL) {
  throw new Error('Missing APP_URL. Run "npm run env:up" first (it creates docker/.env).');
}
const REQUESTS = 400;
const CLIENTS = 4;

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

// account names must never repeat, so the counter runs over all rounds
let counter = 0;

for (const concurrentRateChanges of [false, true]) {
  const statuses = {};
  const messages = new Set();
  const created = [];
  let running = concurrentRateChanges;
  let rateChanges = 0;

  // one client creates and deletes an exchange rate again and again
  const rateWriter = async () => {
    while (running) {
      const rate = await call('POST', '/api/v1/exchange-rates', {
        date: '1989-06-15',
        from: 'EUR',
        to: 'USD',
        rate: '1.5',
      });
      if (rate.status === 200) {
        rateChanges++;
        await call('DELETE', `/api/v1/exchange-rates/${rate.body.data.id}`);
      }
    }
  };

  // the other clients do ordinary work: they create asset accounts
  let remaining = REQUESTS;
  const client = async () => {
    while (remaining-- > 0) {
      const { status, body } = await call('POST', '/api/v1/accounts', {
        name: `${prefix}${counter++}`,
        type: 'asset',
        account_role: 'defaultAsset',
      });
      statuses[status] = (statuses[status] ?? 0) + 1;
      if (status === 200) created.push(body.data.id);
      if (status === 500) messages.add(body.message.slice(0, 120));
    }
  };

  const writer = concurrentRateChanges ? rateWriter() : undefined;
  await Promise.all(Array.from({ length: CLIENTS }, client));
  running = false;
  await writer;

  print(`\nexchange rates changed at the same time: ${concurrentRateChanges} (${rateChanges}x)`);
  print(`  POST /api/v1/accounts ${JSON.stringify(statuses)}`);
  for (const message of messages) print(`  ${message}`);
  // one by one, deleting in parallel could trigger other findings
  for (const id of created) await call('DELETE', `/api/v1/accounts/${id}`);
}
