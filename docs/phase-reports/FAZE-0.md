# Report – Fáze 0 (prostředí a smoke testy)

Datum: 2026-11-30 · Větev: `phase-0-environment`

## Co je hotové

- Docker: Firefly III `version-6.7.14` (nejnovější stabilní vydání) + `postgres:18`, healthcheck pro obě
  služby, aplikace čeká na zdravou databázi, porty `8080` a `5433`.
- Read-only uživatel `qa_readonly`.
- Node projekt s připnutými verzemi, lint, formát, typecheck, pre-commit.
- Global setup: uživatel, první nastavení, uložené přihlášení, API token.
- 5 smoke testů: 2 API, 1 UI, 2 databázové (DB testy přibyly po review).
- CI workflow, šablona bug reportu, dokumentace.

## Co hotové není

- **Výsledek CI po opravách** není v reportu: workflow se spustí až po pushi. Je vidět v PR na záložce
  „Checks“. Běh před opravami (commit `6b7a9d8`) byl zelený.
- Druhý uživatel pro SEC testy (podle zadání se nezakládá), viz `OPEN_QUESTIONS.md` OQ-01.
- Kontroly integrity dat a testy napříč vrstvami patří do fáze 4.

## Lokální ověření

Z čistého stavu `env:down` → `env:up` → `lint`, `typecheck`, `test`: 7 testů prošlo (2 setup + 5 smoke).

Tabulka situací setupu pochází z ověření před review (setup se opravami neměnil):

| Situace setupu | Výsledek | Uživatelé / tokeny v DB |
|---|---|---|
| prázdná databáze | prošel | 1 / 1 |
| druhé spuštění | prošel, token beze změny | 1 / 1 |
| nová databáze, starý `.auth/token.json` | prošel, vytvořil nový token | 1 / 1 |
| stejná databáze, smazaná složka `.auth` | prošel, vytvořil další token | 1 / 2 |

Poslední řádek: hodnotu starého tokenu aplikace podruhé neukáže, takže bez souboru nejde znovu použít.

### Read-only uživatel

Po startu proběhlo připojení jako `qa_readonly` heslem přes síť (ne přes lokální socket).
Příkaz je pro Git Bash:

```bash
docker compose -f docker/docker-compose.yml exec db sh -c \
  'PGPASSWORD="$DB_READONLY_PASSWORD" psql -h "$(hostname -i)" -U qa_readonly -d firefly -c "SELECT count(*) FROM users"'
```

Stejný příkaz s jiným SQL:

| Příkaz | Výsledek |
|---|---|
| `SELECT` | prošel |
| `INSERT INTO transaction_types (type) VALUES ('qa')` | `permission denied for table transaction_types` |
| `UPDATE users SET blocked = 1` | `permission denied for table users` |
| `DELETE FROM users` | `permission denied for table users` |
| `CREATE TABLE qa_x (id int)` | `permission denied for schema public` |
| `CREATE TEMP TABLE qa_t (id int)` | `permission denied to create temporary tables` |
| špatné heslo | `password authentication failed` |

Kontrola všech tabulek: 81 tabulek, `SELECT` na 81, zápis na 0.

## Test musí spadnout

Každá změna byla dočasná, po ní se soubory vrátily do původního stavu a vše znovu prošlo.

| Test | Dočasná změna | Výsledek |
|---|---|---|
| TC-SMK-01 | očekávaná verze `0.0.0` | spadl: `Expected "0.0.0"`, `Received "6.7.14"` |
| TC-SMK-02 | požadavek poslán s tokenem | spadl: `Expected 401`, `Received 200` |
| TC-SMK-03 | prohlížeč bez přihlášení | spadl: adresa `/login` místo `/` |
| TC-SMK-03 | hledán neexistující odkaz | spadl: prvek nenalezen |
| TC-SMK-04 | hledán neexistující uživatel | spadl: `Expected >= 1`, `Received 0` |
| TC-SMK-05 | `GRANT INSERT ON accounts TO qa_readonly` | spadl v kroku „INSERT is refused“: příkaz prošel |
| TC-SMK-05 | `GRANT UPDATE ON accounts TO qa_readonly` | spadl v kroku „UPDATE is refused“: příkaz prošel |
| TC-SMK-05 | očekávaný kód `00000` | spadl: skutečný kód `42501` |

Po pokusech byla práva odebrána (`REVOKE`): zápis na 0 z 81 tabulek, účty v databázi beze změny.

Global setup spadl i neplánovaně: první verze nevyplnila povinné pole „Balance“. Opraveno.

## Opravy po review

| Bod | Co se změnilo |
|---|---|
| 1 DB smoke testy | `src/db/client.ts`, `src/db/queries.ts`, fixture `db` v `src/fixtures/db.fixtures.ts`, `tests/db/smoke.db.spec.ts`, Playwright projekt `db`, proměnné `DB_TEST_HOST` a `DB_READONLY_USER` |
| 2 Anglické názvy | přejmenovány TC-SMK-01 až 03, nové pravidlo v `CLAUDE.md`, nadpisy v `TEST_CASES.md` |
| 3 CI | `concurrency`: nový běh na stejné větvi zruší starší |
| 4 README | odznak CI, `npx playwright install chromium` v bloku „Run it“ |
| 5 Dokumentace | tento report, README „Current state“, `LEARNING.md`, `AI_WORKFLOW.md`, `prompts/FAZE-0.md` |

- **`docker/.env`:** starší soubor nemá nové proměnné a nepřepisuje se. Je potřeba ho jednou smazat.
  Testy to jinak ohlásí hláškou „Missing environment variable DB_TEST_HOST“ s návodem (ověřeno).
- **Pravidlo „jen SELECT“:** TC-SMK-05 posílá `INSERT` a `UPDATE`, protože ověřuje, že je databáze
  odmítne. Oba mají `WHERE false`, takže nemůžou nic změnit.
- **Odznak CI** ukazuje stav větve `main`. Dokud PR není sloučený a na `main` neproběhne CI, nemá
  zelený stav.
- **Plán projektu:** příklad názvu testu v `PROJECT_PLAN.md` (sekce 5) je pořád česky. Zadání ho
  neměnilo.

## Výchozí měna a formát čísel

Euro (`EUR`), 2 desetinná místa, v UI `€1,000.00`. Podrobnosti v `OPEN_QUESTIONS.md`.

## Nové soubory

- `docker/`: `docker-compose.yml`, `.env.example`, `db-init/01-readonly-user.sql`
- `tests/`: `setup/global.setup.ts`, `api/smoke.api.spec.ts`, `ui/smoke.ui.spec.ts`
- `src/`: `env.ts`, `auth-files.ts`, `pinned-version.ts`, `api/headers.ts`, `api/types.ts`, `fixtures/api.fixtures.ts`
- `scripts/ensure-env.mjs` (vytvoří `docker/.env`, pokud chybí)
- kořen: `package.json`, `package-lock.json`, `playwright.config.ts`, `tsconfig.json`, `eslint.config.mjs`,
  `.prettierrc.json`, `.prettierignore`, `.nvmrc`, `.gitattributes`, `.gitignore`, `LICENSE`, `README.md`,
  `.husky/pre-commit`
- `.github/`: `workflows/ci.yml`, `ISSUE_TEMPLATE/bug_report.md`
- `docs/`: `TEST_CASES.md`, `TEST_PLAN.md`, `OPEN_QUESTIONS.md`, `FINDINGS.md`, `LEARNING.md`,
  `AI_WORKFLOW.md`, `prompts/FAZE-0.md`, `phase-reports/FAZE-0.md`

Přibylo po review: `src/db/client.ts`, `src/db/queries.ts`, `src/fixtures/db.fixtures.ts`,
`tests/db/smoke.db.spec.ts`.

Změněné: `CLAUDE.md` (dva body o zastavení po PR, po review pravidlo o anglických názvech testů).

## Nové závislosti

| Balíček | Verze | Proč |
|---|---|---|
| `@playwright/test` | 1.65.1 | testy API i UI |
| `typescript` | 6.0.3 | jazyk; verzi 7 zatím nepodporuje `typescript-eslint` |
| `@types/node` | 24.19.4 | typy pro Node.js 24 |
| `dotenv` | 18.0.10 | načtení `docker/.env` |
| `pg` | 8.23.1 | připojení testů k PostgreSQL |
| `@types/pg` | 8.23.1 | typy pro `pg`, bez nich neprojde typecheck (přidáno po review) |
| `eslint`, `@eslint/js` | 10.16.0, 10.0.1 | kontrola kódu |
| `typescript-eslint` | 8.74.0 | kontrola kódu pro TypeScript |
| `eslint-plugin-playwright` | 2.12.2 | hlídá pravidla z CLAUDE.md (zákaz `waitForTimeout`, `test.only`, CSS selektorů); v zadání nebyl |
| `eslint-config-prettier` | 10.1.9 | aby si ESLint a Prettier neodporovaly |
| `prettier` | 3.10.1 | jednotný formát |
| `husky`, `lint-staged` | 9.1.7, 17.6.3 | pre-commit kontrola |

## Odchylky od zadání a dokumentace

- Web `docs.firefly-iii.org` odmítl automatické čtení (403). Použity zdrojové soubory téže dokumentace
  z repozitáře `firefly-iii/docs`.
- Tokeny nejsou v „Options → Profile → OAuth“, ale v nabídce uživatele „Remote access and tokens“.
- `CLAUDE.md` chce verzi i v `TEST_PLAN.md`, proto vznikla jeho krátká kostra (obsah patří do fáze 1).
- `.env.example` a `docker/.env` jsou ve složce `docker/` podle struktury v plánu.

## Otázky a rizika

- `.env.example` obsahuje `APP_KEY` a hesla. Je to záměr ze zadání: platí jen pro zkušební prostředí.
  Nikdy je nepoužívat jinde. Nástroje na hledání tajemství je mohou nahlásit.
- HTML report z CI (artefakt) může po pádu testu obsahovat zkušební heslo nebo token. Patří k databázi,
  která po běhu zanikne.
- Tři pole v setupu se hledají podle pořadí nebo obecně (`Balance`, jméno tokenu, tlačítko
  „Create new token“ je na stránce dvakrát). Po změně verze Firefly III je potřeba je zkontrolovat.
- `postgres:18` připíná jen hlavní verzi, drobné opravy se stáhnou samy.
- Existující `docker/.env` se nepřepisuje. Po změně vzoru ho smaž a spusť `npm run env:up`.

## 3 kontrolní otázky pro autora

1. Proč aplikace čeká na „zdravou“ databázi a čím se to liší od „spuštěné“ databáze?
2. Co udělá global setup na prázdné databázi a co při druhém spuštění?
3. Jak víme, že smoke testy opravdu dokážou odhalit chybu?

Místo pro odpovědi je v [LEARNING.md](../LEARNING.md).

## Jak si to vyzkoušet (PowerShell)

```powershell
npm ci
npx playwright install chromium
npm run env:down
Remove-Item docker\.env   # jen jednou, pokud je starší než vzor
npm run env:up
npm run lint
npm run typecheck
npm test
npm run report
```
