// "data" creates test data over the API and removes it after the test, also when the test fails.
// "dataB" does the same for user B.
import { TestData } from '../data/test-data';
import { test as apiTest } from './api.fixtures';

interface DataFixtures {
  data: TestData;
  dataB: TestData;
}

export const test = apiTest.extend<DataFixtures>({
  data: async ({ api }, use) => {
    const data = new TestData(api);
    await use(data);
    await data.cleanUp();
  },
  dataB: async ({ apiB }, use) => {
    const data = new TestData(apiB);
    await use(data);
    await data.cleanUp();
  },
});

export { expect } from '@playwright/test';
