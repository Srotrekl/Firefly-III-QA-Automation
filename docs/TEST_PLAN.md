# Testovací plán

Postup a techniky popisuje [TEST_STRATEGY.md](TEST_STRATEGY.md), scénáře [TEST_CASES.md](TEST_CASES.md).

## Rozsah a pořadí

Oblasti AUTH, ACC, TRX, TRF, BUD, HIS a SEC.

| Fáze | Co | Scénáře |
|---|---|---|
| 2 | API klient a API testy | všechny s vrstvou API a fází 2 |
| 3 | UI testy | vrstva UI |
| 4 | DB a testy napříč vrstvami | vrstvy DB a E2E |
| 5 | paralelní běh, 2 prohlížeče, report online, noční běh | – |

Doporučené pořadí ve fázi 2: TRX a TRF, potom ACC, AUTH, BUD, HIS, nakonec SEC (potřebuje OQ-01).
Ve fázi 2B se na zadání autora začalo oblastí SEC.

## Prostředí

| Součást | Verze |
|---|---|
| Firefly III | `fireflyiii/core:version-6.7.14` |
| PostgreSQL | `postgres:18` (připnutá hlavní verze) |
| Node.js | 24.14.0 (`.nvmrc`) |
| Playwright | 1.65.1 |

Adresa aplikace `http://localhost:8080`, jazyk `en_US`, časová zóna `Europe/Prague`.
Spuštění: `npm run env:up`, `npm test`. V CI vždy čistá databáze.

`APP_ENV` a `APP_DEBUG` se nenastavují, platí výchozí produkční hodnoty (`production`, `false`).
Uživatelé: A (owner) a B, oba zakládá global setup. Ten také zapíná webhooky, aby je šlo testovat.

Testy s `@exclusive` v názvu běží v projektu `api-exclusive`: po jednom a až po všech ostatních
([F-004](FINDINGS.md)).

## Vstupní a výstupní kritéria fáze

**Začínáme, když:** předchozí fáze je po review sloučená, CI na `main` je zelené a existuje zadání.

**Hotovo, když:**
- všechny scénáře fáze jsou automatizované nebo je u nich napsaný důvod, proč ne,
- každý nový test aspoň jednou spadl na dočasně rozbitém očekávání,
- z čistého stavu projde lint, typecheck a `npm test`, CI je zelené,
- scénáře se stavem `ověřit` jsou potvrzené nebo upravené,
- scénář ve stavu `připraven`, který se při automatizaci chová jinak, než popisuje očekávání, se vrátí
  do stavu `ověřit` a rozdíl se zapíše do `OPEN_QUESTIONS.md`. Test se nepřizpůsobí aplikaci,
- nálezy jsou zapsané a matice pokrytí aktualizovaná.

## Role

Autor zadává fáze, spouští testy, schvaluje a merguje. Claude Code implementuje. Review dělá Claude
v aplikaci Claude Desktop.
