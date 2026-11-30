// Shared checks of API answers.
import { expect, type APIResponse } from '@playwright/test';
import type { ValidationErrorResponse } from './types';

/**
 * Checks the status code. The server's text is added only to a failure: the text given to expect()
 * becomes the name of a step in the report, and answers can contain secrets, for example of a webhook.
 */
export async function expectStatus(response: APIResponse, status: number): Promise<void> {
  const answer = response.status() === status ? undefined : await response.text();
  expect(response.status(), answer).toBe(status);
}

/** Returns the body of a successful answer; fails with the server's text otherwise. */
export async function successBody<Body>(response: APIResponse): Promise<Body> {
  await expectStatus(response, 200);
  return (await response.json()) as Body;
}

/** The request was refused (422) because of the given field. Message texts are not checked. */
export async function expectValidationError(response: APIResponse, field: string): Promise<void> {
  await expectStatus(response, 422);
  const body = (await response.json()) as ValidationErrorResponse;
  expect(Object.keys(body.errors)).toContain(field);
}
