import {
  attemptAccountInsert,
  attemptAccountUpdate,
  findAccountsByUserEmail,
} from '../../src/db/queries';
import { env } from '../../src/env';
import { expect, test } from '../../src/fixtures/db.fixtures';

/** PostgreSQL error code "insufficient_privilege". */
const INSUFFICIENT_PRIVILEGE = '42501';

test.describe('DB smoke', { tag: '@smoke' }, () => {
  test('TC-SMK-04 Read-only DB user can read Firefly III data', async ({ db }) => {
    // Act: the accounts were created by the first-time setup
    const accounts = await findAccountsByUserEmail(db, env.testUserEmail);

    // Assert
    expect(accounts.length).toBeGreaterThanOrEqual(1);
  });

  test('TC-SMK-05 Read-only DB user cannot write', async ({ db }) => {
    // Arrange
    const name = 'qa-must-not-be-written';

    // Act + Assert
    await test.step('INSERT is refused', async () => {
      await expect(attemptAccountInsert(db, name)).rejects.toMatchObject({
        code: INSUFFICIENT_PRIVILEGE,
      });
    });

    await test.step('UPDATE is refused', async () => {
      await expect(attemptAccountUpdate(db, name)).rejects.toMatchObject({
        code: INSUFFICIENT_PRIVILEGE,
      });
    });
  });
});
