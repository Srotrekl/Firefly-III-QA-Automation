// Users of the application over the REST API.
import type { APIRequestContext } from '@playwright/test';
import { successBody } from './responses';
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
