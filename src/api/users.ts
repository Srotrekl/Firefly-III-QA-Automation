// Users of the application over the REST API.
import type { APIRequestContext } from '@playwright/test';
import { expectStatus, successBody } from './responses';
import type { AboutUserResponse, ListResponse, UserAttributes } from './types';

export type User = UserAttributes & { id: string };

/** The user whose token the client uses. */
export async function readCurrentUser(api: APIRequestContext): Promise<User> {
  const response = await api.get('/api/v1/about/user');
  const body = await successBody<AboutUserResponse>(response);
  return { id: body.data.id, ...body.data.attributes };
}

/** All users of the installation. Only the owner may ask. */
export async function listUsers(ownerApi: APIRequestContext): Promise<User[]> {
  const response = await ownerApi.get('/api/v1/users', { params: { limit: 100 } });
  const body = await successBody<ListResponse<UserAttributes>>(response);
  return body.data.map((user) => ({ id: user.id, ...user.attributes }));
}

/** The user with this e-mail address, or undefined. Only the owner may ask. */
export async function findUserByEmail(
  ownerApi: APIRequestContext,
  email: string,
): Promise<User | undefined> {
  return (await listUsers(ownerApi)).find((user) => user.email === email);
}

/** Deletes a user and everything the user owns. Only the owner may do this. */
export async function deleteUser(ownerApi: APIRequestContext, id: string): Promise<void> {
  const response = await ownerApi.delete(`/api/v1/users/${id}`);
  await expectStatus(response, 204);
}
