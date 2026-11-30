# Firefly III QA Automation

[![CI](https://github.com/Srotrekl/Firefly-III-QA-Automation/actions/workflows/ci.yml/badge.svg)](https://github.com/Srotrekl/Firefly-III-QA-Automation/actions/workflows/ci.yml)

Test automation practice project for [Firefly III](https://www.firefly-iii.org/), an open-source
personal finance manager. The application is tested as it is: nothing in it is modified.

**Stack:** Playwright + TypeScript, REST API, PostgreSQL, Docker Compose, GitHub Actions.
The code is written with AI assistance, see [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md).

**Current state:** analysis done (requirements, test cases, coverage matrix); automated so far:
5 smoke tests (API, UI and database). Next: API tests.

## Versions

| Component | Version |
|---|---|
| Firefly III | `fireflyiii/core:version-6.7.14` |
| PostgreSQL | `postgres:18` |
| Node.js | 24 (see `.nvmrc`) |

## Requirements

- Docker with Docker Compose
- Node.js 24

## Run it

```bash
npm ci
npx playwright install chromium
npm run env:up
npm test
```

`env:up` creates `docker/.env` from `docker/.env.example` (throw-away values for local testing only)
and waits until Firefly III is healthy. The application then runs on <http://localhost:8080>,
the database on port `5433`. The test user and the API token are created automatically.

| Command | What it does |
|---|---|
| `npm run env:down` | stops the containers and **deletes all test data** |
| `npm run env:logs` | shows the container logs |
| `npm run test:smoke` | runs the smoke tests |
| `npm run report` | opens the HTML report |
| `npm run lint` / `npm run typecheck` | code checks |

## Documentation

Start with the project plan (in Czech): [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md).

## License

The test code is under the [MIT license](LICENSE). Firefly III has its own license (AGPL-3.0);
none of its code is copied into this repository.
