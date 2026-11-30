// Reproduces findings F-005 to F-009 (docs/FINDINGS.md): five requests that answer 500.
// Uses user B and removes what it creates. Needs a running environment and .auth/token-b.json
// (created by "npm test"). Run: node scripts/repro-500.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// the address of the application comes from docker/.env, like in the tests
dotenv.config({ path: fileURLToPath(new URL('../docker/.env', import.meta.url)), quiet: true });
const BASE_URL = process.env.APP_URL;
if (!BASE_URL) {
  throw new Error('Missing APP_URL. Run "npm run env:up" first (it creates docker/.env).');
}

const { token } = JSON.parse(
  readFileSync(new URL('../.auth/token-b.json', import.meta.url), 'utf8'),
);
const prefix = `qa-repro${Date.now().toString(36)}-`;
const print = (text) => process.stdout.write(`${text}\n`);

async function call(method, path, body) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/vnd.api+json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body && JSON.stringify(body),
  });
  return { status: response.status, text: await response.text() };
}

/** Everything created here, deleted at the end in the opposite order. */
const created = [];

async function create(path, body) {
  const { status, text } = await call('POST', path, body);
  if (status !== 200) {
    throw new Error(`Could not create ${path}: ${status} ${text}`);
  }
  const { id } = JSON.parse(text).data;
  created.push(`${path}/${id}`);
  return id;
}

async function show(label, method, path) {
  const { status, text } = await call(method, path);
  print(`${label}\n  ${method} ${path}\n  ${status} ${text.slice(0, 200)}\n`);
}

try {
  const accountId = await create('/api/v1/accounts', {
    name: `${prefix}account`,
    type: 'asset',
    account_role: 'defaultAsset',
  });
  const emptyGroupId = await create('/api/v1/rule-groups', { title: `${prefix}empty` });
  await show('F-005 empty rule group', 'GET', `/api/v1/rule-groups/${emptyGroupId}/test`);
  await show('F-005 empty rule group', 'POST', `/api/v1/rule-groups/${emptyGroupId}/trigger`);

  await show('F-006 exchange rates of a currency', 'GET', '/api/v1/currencies/EUR/cer');
  await show('F-007 invalid characters', 'GET', '/api/v1/autocomplete/categories?query=%ff%fe');

  const groupId = await create('/api/v1/rule-groups', { title: `${prefix}group` });
  await create('/api/v1/rules', {
    title: `${prefix}rule`,
    rule_group_id: groupId,
    trigger: 'store-journal',
    triggers: [{ type: 'description_contains', value: `${prefix}never` }],
    actions: [{ type: 'add_tag', value: `${prefix}tag` }],
  });
  await show('F-008 rules of a currency, one rule exists', 'GET', '/api/v1/currencies/EUR/rules');
  await create('/api/v1/recurrences', {
    type: 'withdrawal',
    title: `${prefix}recurrence`,
    first_date: '2030-01-01',
    repeat_until: '2030-06-01',
    repetitions: [{ type: 'monthly', moment: '1' }],
    transactions: [
      {
        description: `${prefix}recurring`,
        amount: '3',
        source_id: accountId,
        destination_name: `${prefix}shop`,
      },
    ],
  });
  await show(
    'F-008 recurrences of a currency, one recurrence exists',
    'GET',
    '/api/v1/currencies/EUR/recurrences',
  );

  await create('/api/v1/piggy-banks', {
    name: `${prefix}piggy`,
    accounts: [{ account_id: accountId }],
    target_amount: '50',
    start_date: '2025-03-10',
    transaction_currency_code: 'EUR',
  });
  await show('F-009 export with one piggy bank', 'GET', '/api/v1/data/export/piggy-banks?type=csv');
} finally {
  for (const path of created.reverse()) {
    await call('DELETE', path);
  }
  // the account of the shop was created by the recurrence or not at all
  const { text } = await call('GET', `/api/v1/autocomplete/accounts?query=${prefix}`);
  for (const { id } of JSON.parse(text)) {
    await call('DELETE', `/api/v1/accounts/${id}`);
  }
}
