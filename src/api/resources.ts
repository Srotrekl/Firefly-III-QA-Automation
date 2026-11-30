// Generic calls for object types that need no helpers of their own (security tests).
import type { APIRequestContext } from '@playwright/test';
import { successBody } from './responses';
import type { ListResponse, SingleResponse } from './types';

/** Creates an object and returns its id. Fails with the server's text if it is refused. */
export async function createResource(
  api: APIRequestContext,
  path: string,
  body: object,
): Promise<string> {
  const response = await api.post(path, { data: body });
  const result = await successBody<SingleResponse<unknown>>(response);
  return result.data.id;
}

/** The objects of a list answer. */
export async function listResources<Attributes>(
  api: APIRequestContext,
  path: string,
  params: Record<string, string | number> = {},
): Promise<SingleResponse<Attributes>['data'][]> {
  const response = await api.get(path, { params: { limit: 500, ...params } });
  return (await successBody<ListResponse<Attributes>>(response)).data;
}

/** The id of the user group ("administration") of the client's user. */
export async function ownUserGroupId(api: APIRequestContext): Promise<string> {
  const groups = await listResources<unknown>(api, '/api/v1/user-groups');
  if (groups.length !== 1) {
    throw new Error(`Expected exactly one user group, got ${groups.length}`);
  }
  return groups[0].id;
}
