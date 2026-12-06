// fill() alone does not guarantee the value is still there once the next action runs: under load, a
// form field has been observed to read back empty right before its own form was submitted (found
// investigating TC-ACC-13/TC-TRF-08, see docs/FINDINGS.md). toHaveValue() only waits, it does not
// re-fill, so this retries the fill itself inside toPass() — the same pattern already used for the
// account-suggestion fields in new-transaction.page.ts.
import { expect, type Locator } from '@playwright/test';

export async function fillAndVerify(field: Locator, value: string): Promise<void> {
  await expect(async () => {
    await field.fill(value);
    await expect(field).toHaveValue(value, { timeout: 2000 });
  }).toPass({ timeout: 10_000 });
}
