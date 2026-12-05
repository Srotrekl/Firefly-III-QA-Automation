// All SQL of the tests. Values are always passed as parameters ($1), never glued into the text.
import type { Client, QueryResult } from 'pg';

export interface AccountRow {
  name: string;
}

/** Which accounts (not deleted) does the user with this e-mail own? */
export async function findAccountsByUserEmail(db: Client, email: string): Promise<AccountRow[]> {
  const result = await db.query<AccountRow>(
    `SELECT accounts.name
       FROM accounts
       JOIN users ON users.id = accounts.user_id
      WHERE users.email = $1
        AND accounts.deleted_at IS NULL`,
    [email],
  );
  return result.rows;
}

export interface JournalRow {
  description: string;
  journalId: number;
}

/**
 * TC-TRX-14: this test's own journals (by its description prefix, see TestData.name()) whose own
 * transaction rows (both sides) do not sum to zero. Scoped by prefix, not just by user, so a
 * failure cannot be caused by another test's data running in parallel (the project's "assert only
 * your own data" rule). A non-empty result is a data-integrity violation, not something a test
 * fixes up: it means double-entry bookkeeping is broken somewhere for this journal.
 */
export async function unbalancedJournals(
  db: Client,
  descriptionPrefix: string,
): Promise<JournalRow[]> {
  const result = await db.query<{ description: string; journal_id: number }>(
    `SELECT tj.description, tj.id AS journal_id
       FROM transaction_journals tj
       JOIN transactions t ON t.transaction_journal_id = tj.id
      WHERE tj.description LIKE $1
        AND tj.deleted_at IS NULL
        AND t.deleted_at IS NULL
      GROUP BY tj.id, tj.description
     HAVING SUM(t.amount) != 0`,
    [`${descriptionPrefix}%`],
  );
  return result.rows.map((row) => ({ description: row.description, journalId: row.journal_id }));
}

/**
 * How many of this test's own journals (by description prefix) exist, not deleted. A guard against
 * unbalancedJournals() returning "[]" because the prefix matched nothing at all (a scope bug, or a
 * typo), not because every journal is actually balanced — those two cases look identical otherwise.
 */
export async function ownJournalCount(db: Client, descriptionPrefix: string): Promise<number> {
  const result = await db.query<{ count: string }>(
    `SELECT COUNT(DISTINCT tj.id) AS count
       FROM transaction_journals tj
       JOIN transactions t ON t.transaction_journal_id = tj.id
      WHERE tj.description LIKE $1
        AND tj.deleted_at IS NULL
        AND t.deleted_at IS NULL`,
    [`${descriptionPrefix}%`],
  );
  return Number(result.rows[0].count);
}

/**
 * How many (non-deleted) transaction rows this account has. A guard against sumOfOwnTransactions()
 * returning a value because the account id is simply wrong (a scope bug), not because the real
 * account genuinely has rows that net to a total. SUM() over zero rows is already NULL, not "0",
 * so sumOfOwnTransactions()'s own null-check catches "no rows" too; this makes that explicit.
 */
export async function ownTransactionCount(db: Client, accountId: string): Promise<number> {
  const result = await db.query<{ count: string }>(
    `SELECT COUNT(*) AS count
       FROM transactions
      WHERE account_id = $1
        AND deleted_at IS NULL`,
    [accountId],
  );
  return Number(result.rows[0].count);
}

/**
 * TC-TRX-18: the sum of an account's own (non-deleted) transaction rows, as the database sees it.
 * The opening balance is a normal transaction against a hidden "Initial balance account"
 * (see docs/phase-reports/FAZE-4.md), so it is already included here, no separate handling needed.
 * Returned as a string, in the same decimal format as the API's "current_balance" (see src/money.ts).
 */
export async function sumOfOwnTransactions(db: Client, accountId: string): Promise<string | null> {
  const result = await db.query<{ total: string | null }>(
    `SELECT SUM(amount) AS total
       FROM transactions
      WHERE account_id = $1
        AND deleted_at IS NULL`,
    [accountId],
  );
  return result.rows[0].total;
}

export interface TransactionStateRow {
  journalDeletedAt: Date | null;
  transactionDeletedAt: Date | null;
}

/** TC-TRX-17: are a transaction's journal and its own transaction rows soft-deleted? */
export async function transactionDeletionState(
  db: Client,
  transactionGroupId: string,
): Promise<TransactionStateRow[]> {
  const result = await db.query<{
    journal_deleted_at: Date | null;
    transaction_deleted_at: Date | null;
  }>(
    `SELECT tj.deleted_at AS journal_deleted_at, t.deleted_at AS transaction_deleted_at
       FROM transaction_journals tj
       JOIN transactions t ON t.transaction_journal_id = tj.id
      WHERE tj.transaction_group_id = $1`,
    [transactionGroupId],
  );
  return result.rows.map((row) => ({
    journalDeletedAt: row.journal_deleted_at,
    transactionDeletedAt: row.transaction_deleted_at,
  }));
}

// The two statements below exist only to prove that the database refuses them.
// "WHERE false" matches no row: even with a wrong permission nothing would change.

/** Must be refused: may the read-only user insert an account? */
export function attemptAccountInsert(db: Client, name: string): Promise<QueryResult> {
  return db.query('INSERT INTO accounts (name) SELECT $1 WHERE false', [name]);
}

/** Must be refused: may the read-only user rename accounts? */
export function attemptAccountUpdate(db: Client, name: string): Promise<QueryResult> {
  return db.query('UPDATE accounts SET name = $1 WHERE false', [name]);
}
