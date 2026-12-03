// Resets the application's login throttle (finding F-011) again after the "ui-auth-throttle"
// project has finished, win or lose, so that a login right after the test run is not blocked.
import { test as teardown } from '@playwright/test';
import { clearApplicationCache } from '../../../src/docker';

teardown('login throttle is reset after the throttle tests', async () => {
  await clearApplicationCache();
});
