// Creates the data of one test and removes it afterwards.
import { randomBytes } from 'node:crypto';
import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { autocompleteAccounts, createAccount, deleteAccount, type Account } from '../api/accounts';
import type { NewSplit } from '../api/transactions';
import type { AccountAttributes, SingleResponse } from '../api/types';
import { dateFromToday } from './dates';
import { runId } from './run-id';

/** Opening balances are dated here, safely in the past. */
export const OPENING_DATE = '2025-01-15';
export const DAY_BEFORE_OPENING_DATE = '2025-01-14';

export class TestData {
  /** Every name created by this test starts with this text, e.g. "qa-<runId>-3fa9c1-". */
  readonly prefix = `qa-${runId}-${randomBytes(3).toString('hex')}-`;

  /** Accounts to delete by id, because their name may not start with the prefix. */
  private readonly accountIdsToDelete: string[] = [];

  constructor(private readonly api: APIRequestContext) {}

  name(label: string): string {
    return `${this.prefix}${label}`;
  }

  /**
   * For a request that is expected to be refused: if an account was created anyway, it is
   * deleted after the test, using the id from the answer.
   */
  async deleteLaterIfCreated(response: APIResponse): Promise<void> {
    if (response.ok()) {
      const body = (await response.json()) as SingleResponse<AccountAttributes>;
      this.accountIdsToDelete.push(body.data.id);
    }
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
   * Deletes every account of this test, found by the prefix. This also catches the expense and
   * revenue accounts that Firefly III creates by itself. Deleting an account deletes its
   * transactions.
   */
  async cleanUp(): Promise<void> {
    for (const id of this.accountIdsToDelete) {
      await this.remove(id, `account created by a request that should have been refused`);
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
