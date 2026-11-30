import { Client } from 'pg';
import { env } from '../env';

/** Opens a connection to the Firefly III database as the read-only user. */
export async function connectReadOnly(): Promise<Client> {
  const client = new Client({ ...env.db, connectionTimeoutMillis: 5000 });
  await client.connect();
  return client;
}
