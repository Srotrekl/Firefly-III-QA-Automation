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
