// Resets the application's login throttle (finding F-011) before the "ui-auth-throttle" project
// runs, in case an earlier, unrelated run left it blocked.
import { test as setup } from '@playwright/test';
import { clearApplicationCache } from '../../../src/docker';

setup('login throttle is reset before the throttle tests', async () => {
  await clearApplicationCache();
});
