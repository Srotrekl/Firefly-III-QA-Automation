// Application settings over the REST API. Only the owner (the first user) may change them.
import { expect, type APIRequestContext } from '@playwright/test';
import { successBody } from './responses';

/** "single user mode" on means that nobody else can register. */
const SINGLE_USER_MODE = '/api/v1/configuration/configuration.single_user_mode';

interface ConfigurationResponse {
  data: {
    value: boolean;
  };
}

/** Webhooks are off by default. The tests switch them on so that a user can own one. */
export async function allowWebhooks(ownerApi: APIRequestContext): Promise<void> {
  const response = await ownerApi.put('/api/v1/configuration/configuration.allow_webhooks', {
    data: { value: true },
  });
  expect(response.status(), await response.text()).toBe(200);
}

export async function isRegistrationClosed(ownerApi: APIRequestContext): Promise<boolean> {
  const response = await ownerApi.get(SINGLE_USER_MODE);
  return (await successBody<ConfigurationResponse>(response)).data.value;
}

export async function setRegistrationClosed(
  ownerApi: APIRequestContext,
  closed: boolean,
): Promise<void> {
  const response = await ownerApi.put(SINGLE_USER_MODE, { data: { value: closed } });
  expect(response.status(), await response.text()).toBe(200);
  expect(await isRegistrationClosed(ownerApi)).toBe(closed);
}
