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
| Automated test cases | **112 of 119 designed** (7 are manual-only, not yet automated, deferred or blocked on a decision, see below) |
| Test executions, last green run on `main` | **237** (0 failed, 0 flaky), setup steps not counted — [live dashboard](https://srotrekl.github.io/Firefly-III-QA-Automation/) |
| Requirements covered | **52 of 57** (same latest run) |
| Browsers | Chromium + Firefox (UI tests run on both) |
| Test layers | API, UI, database (SQL checks), dashboard self-tests |
| Documented findings | 13 (`F-001`–`F-013`, bugs and observations, see below) + 1 security issue under responsible disclosure |
| CI | runs on every push/PR to `main`, builds and publishes the dashboard, GitHub Actions |

All of these are read from the repository, not estimated: 112/119 is counted directly from
[docs/TEST_CASES.md](docs/TEST_CASES.md) by its `Stav` and `Vrstva` columns (112 rows are
`Stav: hotovo`, each with a matching implemented test; the other 7 are manual, not-yet-automated,
deferred or blocked, see below). 237 tests and 52/57 requirements are the dashboard's own numbers
for the
[latest green CI run](https://github.com/Srotrekl/Firefly-III-QA-Automation/actions/workflows/ci.yml?query=branch%3Amain),
read from its published `data.json`, so the README and the dashboard never say something different.

Of the 119 designed test cases: 112 are automated (`docs/TEST_CASES.md`, status `hotovo`), 2 are
manual-only by design (2FA setup, a password-length check that needs an empty database), 3 are
written but not yet automated, 1 (`TC-SEC-08`, log out all other sessions) is deliberately deferred
to a later phase, and 1 is blocked on an open question about an inclusive/exclusive date boundary
(see [docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md)).

## What this demonstrates

- **Test design from analysis, not guesswork** — requirements and test cases come first
  ([docs/TEST_CASES.md](docs/TEST_CASES.md)), traced to coverage
  ([docs/TRACEABILITY.md](docs/TRACEABILITY.md)), not written ad hoc against the UI.
- **Real findings in a real application** — 13 documented findings (bugs and observations) in
  Firefly III itself, each with steps, expected vs. actual behavior and evidence (see Findings
  below).
- **Flaky-test detection taken seriously** — a local run surfaced a browser-dependency bug where one
  browser's failure skipped the other browser's entire UI suite as "did not run" rather than
  failing it; found, root-caused and fixed with an explicit fail-once check (Phase 5a,
  [docs/LEARNING.md](docs/LEARNING.md)). CI now fails outright on any "did not run", and a test that
  only passes on retry is still named as flaky in the log, not silently counted as a pass.
- **Cross-browser coverage** — the same UI suite runs on Chromium and Firefox, each browser's
  result independent of the other's.
- **CI as a quality gate, not a checkbox** — every push is linted, type-checked, tested on two
  browsers, and the public dashboard is rebuilt and verified even on a failing run.
- **Decisions are written down, not just made** — key calls (what to test, what counts as a finding,
  what to escalate) and every decision Claude Code made on its own are recorded in
  [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md) with who made it and why.

## Findings

13 documented findings in Firefly III, `F-001`–`F-013` — bugs and observations, each with steps,
expected vs. actual result, version and evidence. Full list:
[docs/FINDINGS.md](docs/FINDINGS.md). None have been submitted to the Firefly III project yet
(submission is the author's call, not automated).

One security issue was responsibly disclosed to the maintainer; details are withheld until a fix is
released.

## How I worked with AI

Claude Code wrote the test code and documentation in this repository. I assigned every phase, every
pull request went through review with Claude as a second reviewer, I decided the key things (what
to test, what counts as a finding, what to escalate), approved every fix, and verified the result —
including deliberately breaking new tests to confirm they actually catch the bug they claim to
catch. Decisions Claude Code made on its own are recorded in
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

Firefly III also throttles logins per client IP, regardless of account or outcome — intended
behavior, not a bug, though a bug in that logic means it locks out after 2 failed attempts in
practice, not the 5 it is configured for ([F-012](docs/FINDINGS.md)). Since the test run logs
several users in from one machine, the UI projects clear that counter between batches of logins
(`php artisan cache:clear` in the `app` container) purely so the test run does not trip it on
itself; this is a workaround for the test environment only and is never done against a real
deployment. The throttle's own behavior is still exercised, deliberately without that workaround,
by TC-AUTH-07 and TC-AUTH-10 in the separate `ui-auth-throttle` project.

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

## Related project

[QA Learning Hub](https://github.com/Srotrekl/QA-Learning-Hub) ([live site](https://qa-learning-hub.vercel.app))
is a separate project of mine: a static web app with seven testing topics and three practice labs
(SQL, bug reporting, test design). It was also built with Claude Code from my instructions. This
repository tests a real application; the Learning Hub is where I practise and explain testing
topics.

## License

The test code is under the [MIT license](LICENSE). Firefly III has its own license (AGPL-3.0);
none of its code is copied into this repository.
