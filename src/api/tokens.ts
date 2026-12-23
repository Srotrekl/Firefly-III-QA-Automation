// Personal access tokens. The REST API cannot create or revoke them, so these calls are the ones
// that the profile page sends: they need the logged-in browser session and its CSRF token.
import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';

import { expectStatus } from './responses';

const TOKENS = '/oauth/personal-access-tokens';

export interface PersonalToken {
  /** identifies the token when it is revoked */
  id: string;
  /** the secret that goes into the "Authorization" header */
  secret: string;
}

/** One row of the token list, as the profile page loads it. */
export interface ListedToken {
  id: string;
  name: string;
}

interface CreatedToken {
  accessTokenId: string;
  accessToken: string;
}

export class TokenManager {
  private constructor(
    private readonly web: APIRequestContext,
    private readonly csrfToken: string,
  ) {}

  /** "web" must carry the session cookies of a logged-in user. */
  static async open(web: APIRequestContext): Promise<TokenManager> {
    const page = await web.get('/profile/oauth', { maxRedirects: 0 });
    expect(page.status(), 'the saved session is not logged in').toBe(200);
    const csrfToken = /name="csrf-token" content="([^"]+)"/.exec(await page.text())?.[1];
    if (!csrfToken) {
      throw new Error('No CSRF token on the profile page');
    }
    return new TokenManager(web, csrfToken);
  }

  async create(name: string): Promise<PersonalToken> {
    const response = await this.web.post(TOKENS, { data: { name }, headers: this.headers() });
    await expectStatus(response, 200);
    const body = (await response.json()) as CreatedToken;
    return { id: body.accessTokenId, secret: body.accessToken };
  }

  /** The list the profile page loads on its own, separately from the page itself. */
  async list(): Promise<ListedToken[]> {
    const response = await this.web.get(TOKENS, { headers: { Accept: 'application/json' } });
    await expectStatus(response, 200);
    return (await response.json()) as ListedToken[];
  }

  revoke(id: string): Promise<APIResponse> {
    return this.web.delete(`${TOKENS}/${id}`, { headers: this.headers() });
  }

  private headers(): Record<string, string> {
    return { Accept: 'application/json', 'X-CSRF-TOKEN': this.csrfToken };
  }
}
