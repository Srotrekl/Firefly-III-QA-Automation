# Prompt pro Claude Code – FÁZE 0 (prostředí a smoke testy)

> Zkopíruj všechno pod čarou do Claude Code (model Sonnet), otevřený ve složce repa.

---

Přečti si `CLAUDE.md` a `docs/PROJECT_PLAN.md`. Pracujeme na **Fázi 0 – Prostředí**. Nic dalšího nedělej.

Vytvoř větev `phase-0-environment`.

## Cíl
Jedním příkazem spustit Firefly III + PostgreSQL, automaticky si připravit testovacího uživatele a API token a mít 2 smoke testy, které projdou lokálně i v GitHub Actions.

## Úkoly

1. **Docker (`docker/`)**
   - Na Docker Hub zjisti nejnovější **stabilní** tag `fireflyiii/core:version-X.Y.Z` a připni ho. Postup podle oficiální dokumentace: https://docs.firefly-iii.org/how-to/firefly-iii/installation/docker/
   - Databáze PostgreSQL (připnutá hlavní verze), `DB_CONNECTION=pgsql`. Pozor na správný mount point volume podle verze Postgres (je to popsané v dokumentaci).
   - Healthcheck pro DB i aplikaci, aplikace čeká na zdravou DB (`depends_on: condition: service_healthy`). Aplikace má dostatečně dlouhý `start_period`, protože první start vytváří databázi.
   - Port aplikace `8080` (ne 80, na Windows bývá obsazený).
   - `docker/db-init/01-readonly-user.sql`: vytvoř DB uživatele `qa_readonly`, který smí jen `SELECT`. Tabulky vytvoří až Firefly při prvním startu, takže práva musí platit i pro budoucí tabulky (např. `ALTER DEFAULT PRIVILEGES FOR ROLE <vlastník tabulek> …`). Ověř to: po startu se připoj jako `qa_readonly`, `SELECT` musí projít a `INSERT` musí selhat. Postup popiš v reportu.
   - `.env.example` se všemi proměnnými: platný testovací `APP_KEY` (přesně 32 znaků, jen písmena a čísla), `APP_URL=http://localhost:8080`, DB údaje, `SEND_TELEMETRY=false`, `DEFAULT_LANGUAGE=en_US`, `TZ=Europe/Prague`, údaje testovacího uživatele (e-mail, dlouhé náhodné heslo). Do souboru napiš komentář, že jde jen o lokální testovací prostředí. Skutečný `.env` do `.gitignore`.

2. **Node projekt**
   - `package.json` s připnutými verzemi: `@playwright/test`, `typescript`, `pg`, `dotenv`, ESLint + Prettier.
   - Skripty: `env:up` (počká, až je aplikace zdravá), `env:down` (smaže i volumes = čistý stav), `env:logs`, `test`, `test:smoke`, `lint`, `typecheck`, `report`. Musí fungovat ve Windows (PowerShell) i v Linuxu.
   - `tsconfig.json` (strict), `eslint.config.mjs`, `.nvmrc`, `.gitattributes` (`* text=auto eol=lf`), `LICENSE` (MIT), `.gitignore` (node_modules, .env, .auth/, test-results/, playwright-report/).
   - Pre-commit kontrola přes `husky` + `lint-staged` (lint a formát změněných souborů).

3. **Global setup (`tests/setup/`)**
   - Firefly III vytváří Personal Access Token (PAT) jen přes UI (Options → Profile → OAuth → Personal Access Tokens). Proto global setup v Playwright:
     a) zaregistruje testovacího uživatele přes UI (údaje z `.env`), pokud už neexistuje,
     b) uloží přihlášení UI do `.auth/user.json` (storageState),
     c) vytvoří PAT přes UI a uloží ho do `.auth/token.json`.
   - Ověř skutečné kroky a texty ve spuštěné aplikaci, nehádej je. Pokud Firefly po registraci chce dokončit první nastavení (měna, první účet), vyřeš to v setupu a zapiš, jakou výchozí měnu a formát čísel aplikace používá.
   - Setup je idempotentní: na existující databázi nic nezakládá znovu a token jen ověří voláním API.
   - Druhého uživatele (pro budoucí testy oprávnění SEC) zatím nevytvářej. Jen zjisti, jestli Firefly po prvním uživateli blokuje registrace (single user mode), a zapiš to do `docs/OPEN_QUESTIONS.md`.

4. **Playwright config**
   - Projekty: `setup` → `api` → `ui-chromium` (UI používá storageState).
   - `baseURL` z `.env`, trace a screenshot při selhání, HTML report.

5. **Smoke testy** (a jejich TC zapiš do `docs/TEST_CASES.md`)
   - `tests/api/smoke.api.spec.ts`: `TC-SMK-01 API /api/v1/about vrátí 200 a verzi aplikace` (ověř, že verze odpovídá připnutému tagu). Tag `@smoke`.
   - `tests/api/smoke.api.spec.ts`: `TC-SMK-02 API bez tokenu vrátí 401`. Tag `@smoke`.
   - `tests/ui/smoke.ui.spec.ts`: `TC-SMK-03 přihlášený uživatel vidí dashboard`. Tag `@smoke`.
   - U každého proveď krok „test musí spadnout“ z CLAUDE.md.

6. **CI (`.github/workflows/ci.yml`)**
   - Spouští se na push a pull request do `main`.
   - Kroky: checkout → Node (připnutá verze, cache npm) → `npm ci` → lint + typecheck → `.env` z `.env.example` → `docker compose up -d` → čekání na healthcheck (s timeoutem, při selhání vypiš logy kontejneru) → instalace prohlížeče → `npm test` → upload HTML reportu jako artefakt (i při selhání).

7. **Dokumentace**
   - `README.md` (anglicky, krátce): co to je, připnutá verze Firefly III, požadavky (Docker, Node), 3 příkazy na spuštění, odkaz na `docs/PROJECT_PLAN.md`.
   - Založ prázdné kostry: `docs/TEST_CASES.md` (jen smoke TC), `docs/OPEN_QUESTIONS.md`, `docs/LEARNING.md`, `docs/AI_WORKFLOW.md`, `docs/FINDINGS.md`.
   - Ulož tento prompt do `docs/prompts/FAZE-0.md`.
   - `.github/ISSUE_TEMPLATE/bug_report.md`: shrnutí, prostředí/verze, kroky, očekávání, skutečnost, závažnost, priorita, důkazy.

8. **Konec fáze** podle sekce „Na konci každé fáze“ v CLAUDE.md: report `docs/phase-reports/FAZE-0.md`, LEARNING.md (vysvětli hlavně: Docker a docker compose, volume, healthcheck, PAT token, storageState, global setup, CI, smoke test), PR do `main`. Nemerguj.

## Hotovo, když
- Z čistého stavu projde `npm run env:down && npm run env:up && npm test` lokálně.
- CI na PR je zelené.
- V repu nejsou žádná tajemství.

---

## Doplnění během fáze

PRVNÍ KROK (ještě před fází 0): ve větvi phase-0-environment doplň do CLAUDE.md, do sekce „Na konci každé fáze (povinné)“, za bod 5 tyto dva body a commitni je jako „docs: add stop-and-review rule“:

6. **ZASTAV SE.** Po otevření PR už nic dalšího nedělej: žádné další úpravy, opravy ani začátek další fáze. Čekej na review. Opravy z review děláš jen podle zadání, které ti autor vloží, a jen do stejné větve.
7. Do `main` nikdy necommituj ani nepushuj přímo. Všechno jde přes větev a PR.

Toto pravidlo platí už pro tuto fázi.

---

## Opravy po review (PR #1)

Review fáze 0 (PR #1). Opravy dělej ve stejné větvi phase-0-environment, pak se zastav.

1. DB smoke test (knihovna pg je teď nevyužitá):
   - Do docker/.env.example a src/env.ts přidej proměnné pro připojení k DB z testů (host 127.0.0.1, port DB_HOST_PORT, databáze, uživatel qa_readonly, DB_READONLY_PASSWORD).
   - src/db/client.ts: připojení přes pg jako qa_readonly, src/fixtures: fixture `db`, která po testu spojení zavře.
   - tests/db/smoke.db.spec.ts, tag @smoke, nový Playwright projekt `db` (dependencies: setup):
     - TC-SMK-04 Read-only DB user can read Firefly III data: parametrizovaný SELECT vrátí aspoň 1 účet testovacího uživatele (účty z prvního nastavení).
     - TC-SMK-05 Read-only DB user cannot write: INSERT i UPDATE skončí chybou s kódem 42501 (insufficient_privilege). Ověřuj kód chyby, ne text.
   - Oba testy zapiš do docs/TEST_CASES.md, proveď krok „test musí spadnout“.
2. Názvy testů přepiš do angličtiny (ID zůstává na začátku), například:
   - TC-SMK-01 API /api/v1/about returns 200 and the pinned version
   - TC-SMK-02 API without a token returns 401
   - TC-SMK-03 Logged-in user sees the dashboard
   Do CLAUDE.md, sekce „Pravidla pro testy“, doplň: „Názvy testů a test.step() jsou anglicky (objevují se v reportu a na dashboardu).“ V docs/TEST_CASES.md nadpisy sjednoť se jmény testů.
3. CI: přidej `concurrency` (group podle workflow + ref, cancel-in-progress: true).
4. README: nahoru odznak stavu CI. Do bloku „Run it“ přidej `npx playwright install chromium` jako krok mezi npm ci a env:up a odstraň samostatnou větu pod ním.
5. Aktualizuj docs/phase-reports/FAZE-0.md (sekce „Opravy po review“), README „Current state“ (5 smoke testů) a LEARNING.md (vysvětli: co je pg klient, co je kód chyby 42501 a proč ověřujeme kód a ne text).
6. Z čistého stavu projdi lint, typecheck, npm test, pushni a ověř, že CI je zelené. Nemerguj, zastav se a napiš mi shrnutí.

---

## Doplnění: odpovědi na kontrolní otázky

7. V docs/LEARNING.md vyplň odpovědi na 3 kontrolní otázky fáze 0 těmito texty (místo „_Odpověď:_“):

1. Spuštěná databáze znamená jen to, že kontejner běží, ale uvnitř se ještě může připravovat a dotazy nepřijímá. Zdravá znamená, že healthcheck (příkaz pg_isready) ověřil, že databáze opravdu odpovídá. Kdyby Firefly startoval dřív, spadl by na chybě připojení k databázi.

2. Na prázdné databázi setup zaregistruje testovacího uživatele, dokončí první nastavení (první bankovní účet), uloží přihlášení prohlížeče a v UI vytvoří API token. Při dalším spuštění nic nového nezakládá: přihlásí se a ověří, že uložený token funguje. Nový token vytvoří jen tehdy, když starý neplatí (např. po env:down).

3. Každý test jsme jednou schválně rozbili (změnili očekávanou hodnotu) a ověřili, že spadne. Pak jsme změnu vrátili a test zase prošel. Test, který nikdy nespadne, nic nekontroluje.

---

## Doplnění: zpřesnění odpovědí

Odpovědi v LEARNING.md uprav podle tvé tabulky, použij tvé „přesnější věty“:
1. „Kdyby Firefly startoval dřív, databáze by nemusela být včas připravená a start by mohl selhat.“ (případně doplň, že jeho startovací skript čeká až 60 s)
2. „Nový token vytvoří jen tehdy, když uložený token chybí nebo neplatí.“
3. „Každý test jsme schválně rozbili (očekávanou hodnotu, vstup nebo nastavení) a ověřili, že spadne.“
Commitni, pushni, ověř zelené CI a zastav se.

---

## Doplnění: výjimka pro merge PR #1

Commitni a pushni. Počkej, až bude CI na PR #1 zelené.

VÝJIMKA z pravidla „merguje autor“, platí jen pro tento PR, autor ji schválil: po zeleném CI PR #1 mergni přes `gh pr merge 1 --merge --delete-branch` (zachová historii commitů). Pak lokálně přepni na main, `git pull` a ověř, že CI na main po merge je zelené.

Pravidlo v CLAUDE.md neměň. Na konci mi napiš 2 věty: co se stalo a stav CI na main. Pak se zastav.
