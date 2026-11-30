# Report – Fáze 2A (API testy: TRX, TRF, ACC)

Datum: 2026-11-30 · Větev: `phase-2a-api`

## Co je hotové

- API klient (`src/api/`), továrna testovacích dat a úklid po testu, převod částek na centy.
- **30 scénářů automatizováno jako 39 testů** (datové sady TC-TRX-03, TC-TRX-12, TC-TRF-03 a
  TC-TRF-07). TC-TRX-11 a 12 přibyly po review.

| Oblast | Scénáře | Testy | Soubor |
|---|---|---|---|
| TRX | TC-TRX-01 až 12 | 19 | `tests/api/transactions.api.spec.ts` |
| TRF | TC-TRF-01 až 07 | 9 | `tests/api/transfers.api.spec.ts` |
| ACC | TC-ACC-01 až 10 a 12 | 11 | `tests/api/accounts.api.spec.ts` |

- Čtyři scénáře ve stavu `ověřit` (TC-TRX-10, TC-TRF-07, TC-ACC-05, TC-ACC-08) se po vyzkoušení chovaly
  podle očekávání, proto jsou automatizované.
- Žádný scénář ve stavu `připraven` se nechoval jinak, než popisuje očekávání.
- Tři nálezy: **F-001** (bug), **F-002** (pozorování) a **F-003** (bug, přibyl po review), viz
  [FINDINGS.md](../FINDINGS.md).

## Co hotové není

- Všechny API scénáře oblastí TRX, TRF a ACC jsou automatizované.
- API scénáře oblastí AUTH, BUD, HIS a SEC (celkem 25) do této části nepatří.
- Scénáře TRX, TRF a ACC ve vrstvách UI, DB a E2E patří do fází 3 a 4.
- Výsledek CI po opravách v reportu není, je vidět v PR. Běh před opravami byl zelený.

## Nález F-001 a stabilita

Po oblastech všechny testy prošly. Při společném spuštění **spadl z čistého stavu 1 test ze 40** a při
`--repeat-each=3` 3 až 4 ze 107. Server při úklidu odpověděl 500 na hledání účtů.

1. Příčina nebyla v očekávání testů: v běhu se zachycenými výpisy byly všechny 4 pády v úklidu. V logu
   aplikace bylo 11 odpovědí 500, všechny na `GET /api/v1/search/accounts`, tedy stejně jako spadlých
   testů ve všech čtyřech bězích dohromady (1 + 3 + 3 + 4).
2. Samostatný skript chybu zopakoval: bez souběžného mazání 0 chyb, s mazáním 5 až 17 z 600.
3. Úklid teď používá `/api/v1/autocomplete/accounts`. Žádná očekávání se neměnila a nepřibylo
   opakování požadavků.

Po opravě, z čistého stavu `env:down` → `env:up`:

| Běh | Souběžně | Výsledek |
|---|---|---|
| `lint`, `typecheck`, `npm test` | 8 | 40 z 40 prošlo |
| API testy `--repeat-each=3`, 5 kol | 8 | 5× 107 z 107 |
| API testy `--repeat-each=3`, 4 kola | 16 | 4× 107 z 107 |

V logu aplikace žádná odpověď 500, v databázi žádný zbylý účet ani transakce s `qa-`.

## Test musí spadnout

Každý scénář byl jednou dočasně rozbit, spadl a soubor se vrátil do původního stavu. U datových sad
spadly všechny jejich testy.

| Scénář | Co se rozbilo | Čím spadl |
|---|---|---|
| TC-TRX-01 | očekávaný zůstatek o cent vyšší | čekáno 6976, přišlo 6975 |
| TC-TRX-02 | očekáván nezměněný zůstatek | čekáno 10000, přišlo 11000 |
| TC-TRX-03 (4) | poslána platná částka | čekáno 422, přišlo 200 |
| TC-TRX-04 | očekávána chyba u jiného pole | chyba byla u `description` |
| TC-TRX-05 | očekávána chyba u jiného pole | chyba byla u `date` |
| TC-TRX-06 | očekáván nezměněný zůstatek | čekáno 10000, přišlo 9999 |
| TC-TRX-07 | očekáván zůstatek před úpravou | čekáno 6975, přišlo 6000 |
| TC-TRX-08 | očekáván zůstatek před smazáním | čekáno 6975, přišlo 10000 |
| TC-TRX-09 | datum v minulosti místo v budoucnosti | čekáno 10000, přišlo 6975 |
| TC-TRX-10 | obě části ze stejného účtu | čekáno 422, přišlo 200 |
| TC-TRF-01 | očekáván nezměněný cílový zůstatek | čekáno 0, přišlo 2000 |
| TC-TRF-02 | cílem majetkový účet | čekáno 422, přišlo 200 |
| TC-TRF-03 (2) | poslána platná částka | čekáno 422, přišlo 200 |
| TC-TRF-04 | očekávána chyba u jiného pole | chyba byla u cílového účtu |
| TC-TRF-05 | očekáván zůstatek před úpravou | čekáno 8000, přišlo 5000 |
| TC-TRF-06 | očekáván zůstatek před smazáním | čekáno 8000, přišlo 10000 |
| TC-TRF-07 (2) | obě části mezi stejnými účty | čekáno 422, přišlo 200 |
| TC-ACC-01 | očekávána chyba u jiného pole | chyba byla u `name` |
| TC-ACC-02 | druhý účet s jiným názvem | čekáno 422, přišlo 200 |
| TC-ACC-03 | poslán platný IBAN | čekáno 422, přišlo 200 |
| TC-ACC-04 | druhý účet s jiným IBAN | čekáno 422, přišlo 200 |
| TC-ACC-05 | dva účty nákladů se stejným IBAN | čekáno 200, přišlo 422 |
| TC-ACC-06 | doplněno datum | čekáno 422, přišlo 200 |
| TC-ACC-07 | očekáván nulový zůstatek | čekáno 0, přišlo 10000 |
| TC-ACC-08 | čten zůstatek v den otevření | čekáno 0, přišlo 10000 |
| TC-ACC-09 | očekáván starý název | přišel nový název |
| TC-ACC-10 | očekáván zůstatek před smazáním | čekáno 2000, přišlo 0 |
| TC-ACC-12 | výdaj na jiný název | hledaný účet nákladů nevznikl |

Rozbití proběhla před úpravou úklidu. Úprava neměnila žádný test ani jeho očekávání.

## Opravy po review

| Bod | Co se změnilo |
|---|---|
| 1 | TC-TRX-11 a TC-TRX-12 automatizovány jako testy skutečného chování; OQ-04 a OQ-05 uzavřeny |
| 2 | TC-ACC-01 používá fixture `data`; nečekaně vytvořený účet se smaže podle id z odpovědi |
| 3 | `scripts/repro-f001.mjs` bere adresu z `APP_URL` v `docker/.env` |
| 4 | k F-001 doplněno „Ověřeno na nejnovější verzi“ |
| 5 | `TEST_CASES.md`, `TRACEABILITY.md`, `OPEN_QUESTIONS.md`, `LEARNING.md`, `AI_WORKFLOW.md` |

**F-003 nevznikl.** Review počítalo s možností, že se `0.001` uloží jako `0.00`. Neděje se to: ukládá se
přesně a po deseti výdajích klesne zůstatek o 0,01. TC-TRX-11 proto prochází bez `test.fail()`.

**K rozhodnutí:** hláška u velkých částek říká „less than or equal 10019092020“, ale právě tato hodnota
je odmítnuta (OQ-05). Doporučení: zapsat jako nález nízké závažnosti.

**Pozor na sílu testů:** TC-TRX-11 a 12 přijímají odmítnutí i přesné uložení. Neohlídají tedy, kdyby se
hranice změnila; ohlídají chybu 500 a uloženou jinou částku.

Test musí spadnout:

| Scénář | Co se rozbilo | Čím spadl |
|---|---|---|
| TC-TRX-11 | očekávána uložená částka `0.002` | přišlo `0.001` |
| TC-TRX-11 | očekáván nezměněný zůstatek | čekáno 10000, přišlo 9999 |
| TC-TRX-12 (5 z 5) | platná částka, prázdný popis | chyba byla u popisu, ne u částky |
| TC-TRX-12 (1 z 5, jen přijatá částka) | porovnání s částkou `1` | čekáno 100, přišlo 1001909201999 |
| TC-ACC-01 | účet se zadaným názvem bez prefixu | čekáno 422, přišlo 200; účet se po testu smazal |

První pokus o rozbití TC-TRX-12 (prázdný popis u velké částky) spadl jen u přijaté hodnoty: u ostatních
server hlásil chybu popisu i částky, takže test prošel právem. Rozbití bylo upraveno.

Z čistého stavu po opravách: `lint`, `typecheck`, `npm test` 46 ze 46, API testy `--repeat-each=3`
125 ze 125. V logu aplikace žádná odpověď 500, v databázi žádná zbylá data.

## Rozhodnutí autora po review

- **F-003** zapsán: hláška „less than or equal 10019092020“ neodpovídá validaci. OQ-05 na něj odkazuje.
- **TC-TRX-11 a 12 už nepřijímají obě varianty.** Tím nahrazují testy popsané výše, včetně jejich
  tabulky „Test musí spadnout“ a poznámky o jejich síle.
  - TC-TRX-11: `0.001` se uloží přesně (podle odpovědi) a po 10 výdajích je zůstatek o 0,01 nižší.
  - TC-TRX-12: `10019092019.99` se uloží přesně, od `10019092020` výš 422. Hranice je jediná konstanta
    v `src/data/amount-limit.ts`.
- TC-TRX-12 tak hlídá současné chování, které je podle F-003 v rozporu s hláškou. Pokud se validace
  v nové verzi změní, test spadne a je potřeba ho upravit.
- Odpovědi na kontrolní otázky fáze 2A napsala AI na zadání autora.

| Scénář | Co se rozbilo | Čím spadl |
|---|---|---|
| TC-TRX-11 | očekáváno uložení jako `0` | přišlo `0.001` |
| TC-TRX-11 | očekáván nezměněný zůstatek | čekáno 10000, přišlo 9999 |
| TC-TRX-12 pod hranicí | očekávána částka o cent jiná | čekáno 1001909201998, přišlo 1001909201999 |
| TC-TRX-12 pod hranicí | poslána hranice `10019092020` | čekáno 200, přišlo 422 |
| TC-TRX-12 od hranice (4 ze 4) | poslána částka pod hranicí | čekáno 422, přišlo 200 |

## Nové a změněné soubory

- Nové: `src/money.ts`, `src/api/accounts.ts`, `src/api/transactions.ts`, `src/api/responses.ts`,
  `src/data/` (`run-id.ts`, `dates.ts`, `iban.ts`, `test-data.ts`, `invalid-amounts.ts`,
  `amount-limit.ts`),
  `src/fixtures/data.fixtures.ts`, tři soubory testů v `tests/api/`, `scripts/repro-f001.mjs`,
  `docs/prompts/FAZE-2A.md`, `docs/prompts/FAZE-2A-REVIEW.md`, `docs/phase-reports/FAZE-2A.md`
- Změněné: `src/api/types.ts`, `playwright.config.ts`, `eslint.config.mjs`, `docs/TEST_CASES.md`,
  `docs/TRACEABILITY.md`, `docs/FINDINGS.md`, `docs/OPEN_QUESTIONS.md`, `docs/LEARNING.md`,
  `docs/AI_WORKFLOW.md`, `docs/phase-reports/FAZE-1.md`

## Nové závislosti

Žádné.

## Otázky a rizika

- **F-002 (deadlock)** se v testech neprojevil, ale může způsobit občasný pád. Doporučení: nechat bez
  opakování požadavků a sledovat v CI.
- **Chyba F-001 se týká každého, kdo hledá účty přes `searchAccounts`.** Používá ho už jen TC-ACC-12,
  kde hledání účet najde. Kdyby účet nevznikl, test může místo srozumitelné chyby dostat 500.
- Úklid vidí jen aktivní účty. Test, který by účet deaktivoval, ho musí smazat sám.
- `REQUIREMENTS.md` má u REQ-TRF-06, REQ-ACC-03 a REQ-ACC-05 pořád „neověřeno“ (viz OQ-09).
- REQ-TRX-09 je pokrytý jen z poloviny: rozdělený příjem žádný scénář neověřuje.
- `README.md` v části „Current state“ ještě uvádí jen smoke testy. Zadání ho neměnilo.

## 3 kontrolní otázky pro autora

1. Proč si každý test vytváří vlastní účty se zvláštním názvem a po sobě je maže?
2. Proč se částky porovnávají v centech a ne jako desetinná čísla?
3. Testy po jednotlivých oblastech prošly, ale všechny dohromady občas spadly. Jak se zjistilo, že chyba
   je v aplikaci, a ne v testu?

Místo pro odpovědi je v [LEARNING.md](../LEARNING.md).
