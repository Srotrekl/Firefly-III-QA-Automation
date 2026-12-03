// The search results page (/search?search=...). The search is a GET request, so the result rows
// are what the test waits for: there is no loading spinner to watch.
import type { Page } from '@playwright/test';

export class SearchPage {
  constructor(private readonly page: Page) {}

  /** Goes straight to the results: the query box has no stable accessible name (its aria-label
   * becomes the typed text itself), so filling it in would need the same raw selector anyway. */
  async goto(query: string): Promise<void> {
    await this.page.goto(`/search?search=${encodeURIComponent(query)}`);
  }

  /** The description link of a result row, found by its own unique text. */
  resultLink(description: string) {
    return this.page.getByRole('link', { name: description, exact: true });
  }

  resultRows() {
    return this.page.getByRole('row');
  }
}
