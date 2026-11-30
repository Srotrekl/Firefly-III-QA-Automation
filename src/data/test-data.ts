// Creates the data of one test and removes it afterwards.
import { randomBytes } from 'node:crypto';
import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { autocompleteAccounts, createAccount, deleteAccount, type Account } from '../api/accounts';
import { createResource } from '../api/resources';
import type { NewSplit } from '../api/transactions';
import type { SingleResponse } from '../api/types';
import { dateFromToday } from './dates';
import { runId } from './run-id';

/** Opening balances are dated here, safely in the past. */
export const OPENING_DATE = '2025-01-15';
export const DAY_BEFORE_OPENING_DATE = '2025-01-14';

export class TestData {
  /** Every name created by this test starts with this text, e.g. "qa-<runId>-3fa9c1-". */
  prefix = `qa-${runId}-${randomBytes(3).toString('hex')}-`;

  /** Objects to delete one by one, as API paths. */
  private pathsToDelete: string[] = [];

  constructor(private readonly api: APIRequestContext) {}

  /**
   * A helper with names of its own inside this test, for creating several similar objects.
   * Its prefix starts with this prefix, and this object cleans up what it creates.
   */
  child(): TestData {
    const child = new TestData(this.api);
    child.prefix = `${this.prefix}${randomBytes(2).toString('hex')}-`;
    child.pathsToDelete = this.pathsToDelete;
    return child;
  }

  name(label: string): string {
    return `${this.prefix}${label}`;
  }

  /**
   * For a request that is expected to be refused: if an object was created anyway, it is
   * deleted after the test, using the id from the answer.
   */
  async deleteLaterIfCreated(response: APIResponse, path = '/api/v1/accounts'): Promise<void> {
    if (response.ok()) {
      const body = (await response.json()) as SingleResponse<unknown>;
      this.deleteLater(`${path}/${body.data.id}`);
    }
  }

  /** The object is deleted after the test. The latest registered one goes first. */
  deleteLater(path: string): void {
    this.pathsToDelete.push(path);
  }

  /** Creates an object that is deleted after the test and returns its id. */
  async create(path: string, body: object): Promise<string> {
    const id = await createResource(this.api, path, body);
    this.deleteLater(`${path}/${id}`);
    return id;
  }

  budget(label: string): Promise<string> {
    return this.create('/api/v1/budgets', { name: this.name(label) });
  }

  category(label: string): Promise<string> {
    return this.create('/api/v1/categories', { name: this.name(label) });
  }

  /** A new asset account without money. */
  assetAccount(label: string): Promise<Account> {
    return createAccount(this.api, {
      name: this.name(label),
      type: 'asset',
      account_role: 'defaultAsset',
    });
  }

  /** A new asset account with an opening balance dated OPENING_DATE. */
  accountWithBalance(label: string, balance = '100'): Promise<Account> {
    return createAccount(this.api, {
      name: this.name(label),
      type: 'asset',
      account_role: 'defaultAsset',
      opening_balance: balance,
      opening_balance_date: OPENING_DATE,
    });
  }

  // The three methods below only describe a transaction, they do not send it.

  /** Money spent: from an asset account to a (new) expense account. */
  withdrawal(source: Account, amount: string, changes: Partial<NewSplit> = {}): NewSplit {
    return {
      type: 'withdrawal',
      date: dateFromToday(-1),
      amount,
      description: this.name('withdrawal'),
      source_id: source.id,
      destination_name: this.name('shop'),
      ...changes,
    };
  }

  /** Money received: from a (new) revenue account to an asset account. */
  deposit(destination: Account, amount: string): NewSplit {
    return {
      type: 'deposit',
      date: dateFromToday(-1),
      amount,
      description: this.name('deposit'),
      source_name: this.name('employer'),
      destination_id: destination.id,
    };
  }

  /** Money moved between two own accounts. */
  transfer(source: Account, destination: Account, amount: string): NewSplit {
    return {
      type: 'transfer',
      date: dateFromToday(-1),
      amount,
      description: this.name('transfer'),
      source_id: source.id,
      destination_id: destination.id,
    };
  }

  /**
   * First deletes the registered objects, then every account of this test, found by the prefix.
   * This also catches the expense and revenue accounts that Firefly III creates by itself.
   * Deleting an account deletes its transactions.
   */
  async cleanUp(): Promise<void> {
    for (const path of this.pathsToDelete.reverse()) {
      const response = await this.api.delete(path);
      // 404: it is gone already, for example together with the object it belonged to.
      // A missing webhook answers 401 instead.
      const gone = path.startsWith('/api/v1/webhooks/') ? [204, 401] : [204, 404];
      expect(gone, `could not delete ${path}`).toContain(response.status());
    }
    // asset accounts first: their hidden "initial balance" accounts disappear with them
    for (const account of await autocompleteAccounts(this.api, this.prefix)) {
      if (account.type === 'Asset account') {
        await this.remove(account.id, `${account.type} "${account.name}"`);
      }
    }
    for (const account of await autocompleteAccounts(this.api, this.prefix)) {
      await this.remove(account.id, `${account.type} "${account.name}"`);
    }
    expect(await autocompleteAccounts(this.api, this.prefix), 'test data left behind').toEqual([]);
  }

  private async remove(id: string, description: string): Promise<void> {
    const response = await deleteAccount(this.api, id);
    expect(response.status(), `could not delete ${description}`).toBe(204);
  }
}
