// The state of an object as its owner sees it, for comparing before and after.
import type { APIRequestContext } from '@playwright/test';
import type { OwnedObject } from '../data/owned-resources';
import { balanceInCents } from './accounts';
import { successBody } from './responses';
import type { SingleResponse } from './types';

/**
 * These may differ between two readings although nobody touched the object:
 * "current_balance_date" is the time of the answer, and Firefly III renumbers "order" (which
 * also moves "updated_at") when a parallel test deletes another object of the same user.
 */
const VOLATILE_ATTRIBUTES = ['current_balance_date', 'order', 'object_group_order', 'updated_at'];

export interface Snapshot {
  attributes: Record<string, unknown>;
  balanceInCents?: number;
  fileContent?: string;
}

export async function takeSnapshot(
  owner: APIRequestContext,
  object: Pick<OwnedObject, 'url' | 'accountId' | 'fileUrl'>,
): Promise<Snapshot> {
  const body = await successBody<SingleResponse<Record<string, unknown>>>(
    await owner.get(object.url),
  );
  const attributes = Object.fromEntries(
    Object.entries(body.data.attributes).filter(([key]) => !VOLATILE_ATTRIBUTES.includes(key)),
  );
  return {
    attributes,
    balanceInCents: object.accountId ? await balanceInCents(owner, object.accountId) : undefined,
    fileContent: object.fileUrl ? await (await owner.get(object.fileUrl)).text() : undefined,
  };
}
