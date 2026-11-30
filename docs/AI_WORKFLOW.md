# Jak vzniká projekt s AI

Role popisuje [PROJECT_PLAN.md](PROJECT_PLAN.md), sekce 8. Zadání fází jsou v [prompts/](prompts/).

## Fáze 0

| Kdo | Co |
|---|---|
| Autor | dodal plán projektu, pravidla (`CLAUDE.md`) a zadání fáze; během fáze doplnil pravidlo „zastav se po otevření PR“ |
| Claude Code (Sonnet) | zjistil verze, prošel spuštěnou aplikaci, napsal veškerý kód, konfiguraci a dokumentaci fáze, spustil ověření |
| Review (Opus) | po otevření PR vzniklo zadání oprav, autor ho vložil do Claude Code |
| Claude Code (Sonnet), opravy | DB smoke testy, anglické názvy testů, `concurrency` v CI, úpravy dokumentace |

### Rozhodnutí, která udělala AI a autor je může změnit

- Port databáze na počítači `5433` (na `5432` běží místní PostgreSQL).
- Porty jsou dostupné jen z místního počítače (`127.0.0.1`).
- Projekty `api` i `ui-chromium` závisí na `setup`, ne na sobě navzájem.
- Žádné automatické opakování spadlých testů (`retries: 0`).
- TypeScript 6.0.3 místo 7 (nástroj pro lint zatím verzi 7 nepodporuje).
- V `LICENSE` je jako držitel práv uvedené jméno účtu `Srotrekl`.
- TC-SMK-05 zapisuje s `WHERE false`, aby test nemohl změnit data ani při chybných právech.
- Nové proměnné se jmenují `DB_TEST_HOST` a `DB_READONLY_USER`.

### Co ověřil autor sám

_Doplní autor po vlastním spuštění testů._
