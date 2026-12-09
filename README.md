# Firefly III QA Automation

[![CI](https://github.com/Srotrekl/Firefly-III-QA-Automation/actions/workflows/ci.yml/badge.svg)](https://github.com/Srotrekl/Firefly-III-QA-Automation/actions/workflows/ci.yml)
**[Live QA dashboard](https://srotrekl.github.io/Firefly-III-QA-Automation/)** ·
**[Latest HTML test report](https://srotrekl.github.io/Firefly-III-QA-Automation/report/)**

A real, end-to-end QA automation project against [Firefly III](https://www.firefly-iii.org/), an
open-source personal finance manager: requirements analysis, test design, API/UI/database
automation, security testing, CI and a public results dashboard — tested as-is, nothing in the
application under test is modified.

## At a glance

| | |
|---|---|
| Tests, last green run on `main` | **243** (0 failed, 0 flaky) — [latest CI run](https://github.com/Srotrekl/Firefly-III-QA-Automation/actions/workflows/ci.yml?query=branch%3Amain) |
| Browsers | Chromium + Firefox (UI tests run on both) |
| Test layers | API, UI, database (SQL checks), dashboard self-tests |
| Documented findings | 13 (`F-001`–`F-013`, see below) + 1 security issue under responsible disclosure |
| CI | runs on every push/PR to `main`, builds and publishes the dashboard, GitHub Actions |

The 243 is read straight from the [latest green CI run](https://github.com/Srotrekl/Firefly-III-QA-Automation/actions/workflows/ci.yml?query=branch%3Amain)'s own summary line, not estimated.

## What this demonstrates

- **Test design from analysis, not guesswork** — requirements and test cases come first
  ([docs/TEST_CASES.md](docs/TEST_CASES.md)), traced to coverage
  ([docs/TRACEABILITY.md](docs/TRACEABILITY.md)), not written ad hoc against the UI.
- **Real findings in a real application** — 13 reproducible bugs/observations found in Firefly III
  itself, each with steps, expected vs. actual behavior and evidence (see Findings below).
- **Flaky-test detection taken seriously** — a browser-dependency bug that silently hid an entire
  test suite's results behind a green build was found and fixed, not papered over (Phase 5a,
  [docs/LEARNING.md](docs/LEARNING.md)).
- **Cross-browser coverage** — the same UI suite runs on Chromium and Firefox, each browser's
  result independent of the other's.
- **CI as a quality gate, not a checkbox** — every push is linted, type-checked, tested on two
  browsers, and the public dashboard is rebuilt and verified even on a failing run.
- **Decisions are written down, not just made** — every non-obvious call (what to automate, what to
  escalate, what to leave as an open question) is recorded in
  [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md) with who decided it and why.

## Findings

13 reproducible findings in Firefly III, `F-001`–`F-013` — bugs and documented observations, each
with steps, expected vs. actual result, version and evidence. Full list:
[docs/FINDINGS.md](docs/FINDINGS.md). None have been submitted to the Firefly III project yet
(submission is the author's call, not automated).

One security issue was responsibly disclosed to the maintainer; details are withheld until a fix is
released.

## How I worked with AI

Claude Code wrote the test code and documentation in this repository. I wrote every task
assignment, reviewed every pull request line by line, made every non-obvious decision (what to
test, what counts as a real finding, when to stop and escalate), and verified the result — including
deliberately breaking new tests to confirm they actually catch the bug they claim to catch. The full,
unedited record of what I asked for and what Claude Code decided on its own is in
[docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md); the concepts I learned along the way are explained in
plain language in [docs/LEARNING.md](docs/LEARNING.md).

## Security testing

A finance application must never show or change somebody else's money data, so this is tested
with the highest priority. The setup creates two users: **A** owns the test data, **B** tries to
reach it. Security tests are tagged `@security`.

| What | How | Why |
|---|---|---|
| Data isolation (IDOR) | B reads, changes and deletes objects of A by their id, for 20 object types and accounts | changing an id in a request is the simplest attack on any API |
| Lists, search, reports, exports | B must not find anything of A in them | data leaks through side doors more often than through the front door |
| Using foreign objects | B puts A's account, budget or category into own requests, also in bulk updates | writing can be unprotected even when reading is protected |
| Mass assignment | extra `user_id` / `user_group_id` fields in requests | a client must not choose who owns the data |
| Administration | a regular user tries owner-only actions | prevents privilege escalation |
| Tokens | damaged, forged and revoked tokens | a token is the key to all data |
| Error answers | no stack trace, file path or SQL in the listed error cases | internal details help an attacker |

Every isolation test first checks that the owner **can** do the same request, so that a refusal
is not just a wrong address. These tests cover the requests listed in them; they are not a
security audit and do not prove that the application has no vulnerabilities. Vulnerabilities in
Firefly III are reported privately according to its
[security policy](https://github.com/firefly-iii/firefly-iii/security/policy).

## Versions

| Component | Version |
|---|---|
| Firefly III | `fireflyiii/core:version-6.7.14` |
| PostgreSQL | `postgres:18` |
| Node.js | 24 (see `.nvmrc`) |

## Run it locally

```bash
npm ci
npx playwright install chromium firefox
npm run env:up
npm test
```

`env:up` creates `docker/.env` from `docker/.env.example` (throw-away values for local testing only)
and waits until Firefly III is healthy. The application then runs on <http://localhost:8080>,
the database on port `5433`. Two test users and their API tokens are created automatically.
If `docker/.env` is older than `docker/.env.example`, delete it and run `env:up` again.
The setup also switches webhooks on, only in this local test environment, so that they can be tested.

Firefly III also throttles logins (5 per minute per client IP, regardless of account or outcome) —
intended behavior, not a bug. Since the test run logs several users in from one machine, the UI
projects clear that counter between batches of logins (`php artisan cache:clear` in the `app`
container) purely so the test run does not trip it on itself; this is a workaround for the test
environment only and is never done against a real deployment. The throttle's own behavior is still
exercised, deliberately without that workaround, by TC-AUTH-07 in the separate `ui-auth-throttle`
project.

| Command | What it does |
|---|---|
| `npm run env:down` | stops the containers and **deletes all test data** |
| `npm run env:logs` | shows the container logs |
| `npm run test:smoke` | runs the smoke tests |
| `npx playwright test --project=api --grep @security` | runs the security tests (the 4 `@exclusive` ones run only with the full suite) |
| `npm run report` | opens the HTML report |
| `npm run dashboard:build` | builds the dashboard from the latest test run into `site/` |
| `npm run dashboard:serve` | shows the built dashboard on <http://127.0.0.1:4173> |
| `npm run test:dashboard` | tests the built dashboard (does not need Firefly III) |
| `npm run lint` / `npm run typecheck` | code checks |

## Dashboard

[`scripts/build-dashboard.ts`](scripts/build-dashboard.ts) creates a static page from the Playwright
JSON report, [the traceability matrix](docs/TRACEABILITY.md), [the findings](docs/FINDINGS.md),
[the roadmap](docs/roadmap.json) and the history of the last 30 runs. No number on the page is typed
by hand. CI builds it after every run, also a failed one, tests it (accessibility, empty data, phone
width, dark theme) and publishes it from `main` to GitHub Pages.

The full Playwright report is published only when every test passed and an automatic check finds no
API token, webhook secret or server error in it, because a report can contain answers of the
application. CI artifacts pass the same check before they are uploaded, and container logs are not
printed to the public CI log. For now CI prints only the names of failed tests (a temporary measure,
see [open questions](docs/OPEN_QUESTIONS.md)).

## Roadmap

Planned next steps, not yet started:

- **Nightly run** — scheduled run independent of pushes, to catch issues between commits.
- **Dashboard coverage by layer and browser** — break the current pass/fail totals down by
  API/UI/database and by Chromium/Firefox on the dashboard itself.
- **TC-SEC-08** (log out all other sessions) — deliberately deferred UI security test case, see
  [docs/TEST_CASES.md](docs/TEST_CASES.md).

## Documentation

Start with the project plan (in Czech): [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md).

## License

The test code is under the [MIT license](LICENSE). Firefly III has its own license (AGPL-3.0);
none of its code is copied into this repository.
