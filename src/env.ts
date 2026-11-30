// Reads settings from environment variables. Locally they come from docker/.env.
// A variable that is already set in the shell or in CI wins over the file.
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../docker/.env'), quiet: true });

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. Run "npm run env:up" first.`);
  }
  return value;
}

export const env = {
  appUrl: required('APP_URL'),
  testUserEmail: required('TEST_USER_EMAIL'),
  testUserPassword: required('TEST_USER_PASSWORD'),
};
