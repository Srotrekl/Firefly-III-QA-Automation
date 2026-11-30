// Reads settings from environment variables. Locally they come from docker/.env.
// A variable that is already set in the shell or in CI wins over the file.
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../docker/.env'), quiet: true });

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Run "npm run env:up" first. ` +
        'If docker/.env is older than docker/.env.example, delete docker/.env and run it again.',
    );
  }
  return value;
}

export const env = {
  appUrl: required('APP_URL'),
  /** The test users, see UserKey in auth-files.ts. */
  users: {
    a: { email: required('TEST_USER_EMAIL'), password: required('TEST_USER_PASSWORD') },
    b: { email: required('TEST_USER_B_EMAIL'), password: required('TEST_USER_B_PASSWORD') },
  },
  /** Read-only database connection used by the tests. */
  db: {
    host: required('DB_TEST_HOST'),
    port: Number(required('DB_HOST_PORT')),
    database: required('DB_DATABASE'),
    user: required('DB_READONLY_USER'),
    password: required('DB_READONLY_PASSWORD'),
  },
};
