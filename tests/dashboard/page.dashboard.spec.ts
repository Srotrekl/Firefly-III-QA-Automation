// The dashboard built from the latest test run (folder site/). The tests must pass whatever the
// result of that run was, so they never expect a particular number or state.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { DashboardData } from '../../src/dashboard/model';
import { buildSample, earlierRun, greenTests } from './sample-build';

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Names of the elements that reach outside the screen, and how far the page scrolls sideways. */
function findOverflow(page: Page): Promise<{ scrolls: number; outside: string[] }> {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const outside = [...document.querySelectorAll('body *')]
      .filter((element) => {
        const box = element.getBoundingClientRect();
        // the skip link waits above the screen until it gets the focus
        return box.width > 1 && box.bottom > 0 && (box.right > width + 0.5 || box.left < -0.5);
      })
      .map((element) => `${element.tagName.toLowerCase()}.${element.getAttribute('class') ?? ''}`);
    return { scrolls: document.documentElement.scrollWidth - width, outside };
  });
}

/** Opens the closed parts. There are none when the dashboard has no history. */
async function openAll(page: Page): Promise<void> {
  for (const summary of await page.getByText('Show the runs as a table').all()) {
    await summary.click();
  }
}

const background = (page: Page): Promise<string> =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

const light = 'rgb(246, 248, 250)';
const dark = 'rgb(13, 17, 23)';

/**
 * The real dashboard of the latest run, and an invented one with enough history for the charts,
 * which the real one has only after a few runs.
 */
const pages: { name: string; address: () => string }[] = [
  { name: 'latest run', address: () => './' },
  {
    name: 'with a trend',
    address: () =>
      buildSample(test.info().outputPath('trend'), {
        documents: true,
        tests: greenTests,
        history: [1, 2, 3, 4].map(earlierRun),
      }).pageUrl,
  },
];

test.describe('Dashboard page', { tag: ['@regression', '@dashboard'] }, () => {
  test('TC-DSH-01 Key figures match data.json', async ({ page, request }) => {
    const response = await request.get('data.json');
    const data = (await response.json()) as DashboardData;

    await page.goto('./');

    expect(data.kpis.map((kpi) => kpi.id)).toEqual(['tests', 'pass-rate', 'duration', 'findings']);

    for (const kpi of data.kpis) {
      await expect(page.getByTestId(`kpi-${kpi.id}-value`)).toHaveText(kpi.value);
      await expect(page.getByTestId(`kpi-${kpi.id}`)).toContainText(kpi.caption);
    }

    await test.step('the figures agree with the detailed numbers', async () => {
      const inLayers = data.layers.reduce((sum, layer) => sum + layer.tests, 0);
      expect(inLayers).toBe(data.totals.tests);
      await expect(page.getByTestId('finding')).toHaveCount(data.findings?.length ?? 0);
    });
  });

  for (const { name, address } of pages) {
    for (const colorScheme of ['light', 'dark'] as const) {
      test(`TC-DSH-02 No accessibility violations: ${colorScheme} theme, ${name}`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
        await page.goto(address());
        // closed parts are checked too
        await openAll(page);

        const { violations } = await new AxeBuilder({ page }).analyze();

        expect(violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
      });
    }
  }

  test('TC-DSH-03 Missing data shows empty states without console errors', async ({
    page,
  }, testInfo) => {
    const empty = buildSample(testInfo.outputPath('empty'), {});
    const errors = collectErrors(page);

    await page.goto(empty.pageUrl);

    await expect(page.getByTestId('run-state')).toHaveText('No test results');
    await expect(page.getByTestId('firefly-version')).toHaveText('unknown');
    for (const id of ['tests', 'pass-rate', 'duration', 'findings']) {
      await expect(page.getByTestId(`kpi-${id}-value`)).toHaveText('—');
    }
    for (const message of [
      'No test results are available for the latest run.',
      'No coverage data is available.',
      'No security test results are available.',
      'The list of findings is not available.',
      'Trend appears after 3 runs, now: 0',
      'The roadmap is not available.',
    ]) {
      await expect(page.getByText(message)).toBeVisible();
    }
    await expect(page.getByRole('main')).not.toContainText(/NaN|undefined|null|Infinity/);
    expect(errors).toEqual([]);
  });

  for (const { name, address } of pages) {
    for (const width of [320, 390]) {
      test(`TC-DSH-04 Nothing overflows on a phone: ${width} px, ${name}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(address());
        await openAll(page);
        // also with the tooltip of a chart open
        for (const chart of await page.getByRole('group', { name: /^Pass rate/ }).all()) {
          await chart.focus();
        }

        expect(await findOverflow(page)).toEqual({ scrolls: 0, outside: [] });
      });
    }
  }

  test('TC-DSH-05 Theme follows the system by default', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('./');

    expect(await background(page)).toBe(dark);
    await expect(page.getByRole('button', { name: 'Light theme' })).toBeVisible();
  });

  test('TC-DSH-05 Chosen theme is applied and remembered', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('./');
    expect(await background(page)).toBe(light);

    await page.getByRole('button', { name: 'Dark theme' }).click();
    expect(await background(page)).toBe(dark);

    await page.reload();
    expect(await background(page)).toBe(dark);

    await test.step('and back to light, although the system could say otherwise', async () => {
      await page.getByRole('button', { name: 'Light theme' }).click();
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.reload();
      expect(await background(page)).toBe(light);
    });
  });
});
