// Shared checks of API answers.
import { expect, type APIResponse } from '@playwright/test';
import type { ValidationErrorResponse } from './types';

/** Returns the body of a successful answer; fails with the server's text otherwise. */
export async function successBody<Body>(response: APIResponse): Promise<Body> {
  expect(response.status(), await response.text()).toBe(200);
  return (await response.json()) as Body;
}

/** The request was refused (422) because of the given field. Message texts are not checked. */
export async function expectValidationError(response: APIResponse, field: string): Promise<void> {
  expect(response.status(), await response.text()).toBe(422);
  const body = (await response.json()) as ValidationErrorResponse;
  expect(Object.keys(body.errors)).toContain(field);
}
