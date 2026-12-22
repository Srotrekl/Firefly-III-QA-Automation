// "userC" is a new one-off user for one test (see src/data/one-off-user.ts). Only the credentials are
// created here; the test registers the user itself, because registration is sometimes the thing
// under test. After the test, also when it failed, the registration is closed again and the user is
// deleted, and the fixture fails the test if the deletion did not work.
import { expect } from '@playwright/test';
import { setRegistrationClosed } from '../api/configuration';
import { deleteUser, findUserByEmail } from '../api/users';
import { newOneOffUser, type OneOffUser } from '../data/one-off-user';
import { test as apiTest } from './api.fixtures';

interface LifecycleFixtures {
  userC: OneOffUser;
}

export const test = apiTest.extend<LifecycleFixtures>({
  userC: async ({ api }, use) => {
    const user = newOneOffUser();
    try {
      await use(user);
    } finally {
      await setRegistrationClosed(api, true);
      const created = await findUserByEmail(api, user.email);
      if (created) {
        await deleteUser(api, created.id);
      }
      expect(await findUserByEmail(api, user.email), 'the one-off user was not deleted').toBe(
        undefined,
      );
    }
  },
});

export { expect } from '@playwright/test';
