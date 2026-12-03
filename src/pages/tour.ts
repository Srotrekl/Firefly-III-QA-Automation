// The first-time "Shepherd" tour overlay (OQ-02). UI tests do not test it; the "setup" project marks
// it as already seen for both users on every page a test visits (src/api/preferences.ts), so it should
// never appear. This is only a safety net: if it shows up anyway (a page/objectType pair missing from
// tourSeenPreferenceKeys, or a regression in the preference), fail with a clear message instead of
// hanging on a click the tour's overlay silently swallows for the rest of the test timeout. Checking
// the overlay itself, not just its "Close Tour" button, matters: a trace of a real failure showed the
// dimming overlay covering the page with no close button anywhere in the viewport (its popup must have
// failed to position itself), so the button alone is not a reliable sign that the tour is absent.
import { expect, type Page } from '@playwright/test';

export async function expectNoTour(page: Page): Promise<void> {
  await expect(
    page.locator('.shepherd-modal-overlay-container.shepherd-modal-is-visible'),
    'The first-time tour appeared. It should have been marked as seen by the "setup" project ' +
      '(src/api/preferences.ts) — check that this page/objectType is in tourSeenPreferenceKeys.',
  ).not.toBeVisible();
}
