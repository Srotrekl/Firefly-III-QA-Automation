# Report – Fáze 4 (DB + E2E)

Datum: 2026-12-05 · Větev: `phase-4-db-e2e`

## Proč tato fáze existuje

`docs/PROJECT_PLAN.md` definuje fázi 4 jako „DB helper, testy UI → API → SQL, kontroly integrity“ s
Definition of Done **aspoň 3 testy napříč vrstvami (E2E) + 2 integritní testy**. Plán vznikl v reportu
fáze 3b; autor ho opravil (původní návrh měl jen 2 E2E + 1 integritní, nesplňoval DoD) a schválil
implementaci.

## Co je hotové

| TC | Co | Vrstva | Soubor |
|---|---|---|---|
| TC-TRX-14 | Obě strany každé vlastní transakce (výdaj i převod) se v databázi sečtou na 0 | DB | `tests/db/integrity.db.spec.ts` |
| TC-TRX-18 | Zůstatek účtu z API se shoduje se součtem jeho transakcí v databázi (včetně počátečního zůstatku) | DB | `tests/db/integrity.db.spec.ts` |
| TC-TRX-15 | Výdaj vytvořený v UI souhlasí přes API i SQL | E2E | `tests/ui/e2e.ui.spec.ts` |
| TC-TRF-08 | Převod vytvořený v UI souhlasí přes API i SQL (obě strany) | E2E | `tests/ui/e2e.ui.spec.ts` |
| TC-TRX-17 | Transakce smazaná v UI zmizí z API (404) i z databáze (`deleted_at` na obou tabulkách) | E2E | `tests/ui/e2e.ui.spec.ts` |

**3 E2E + 2 integritní = DoD splněno.**

Nové soubory:
- `src/db/queries.ts`: `unbalancedJournals()`, `ownJournalCount()`, `sumOfOwnTransactions()`, `ownTransactionCount()`, `transactionDeletionState()`
- `src/fixtures/db-data.fixtures.ts` (DB + API/data, bez prohlížeče — pro DB-only testy)
- `src/fixtures/db-e2e.fixtures.ts` (DB + UI/API/data — pro E2E testy)
- `src/pages/delete-transaction.page.ts`
- `tests/db/integrity.db.spec.ts`, `tests/ui/e2e.ui.spec.ts`

Změněné soubory:
- `src/pages/new-transaction.page.ts`: nová metoda `submitAndGetId()`; `submit()` teď na ní staví (viz „Vedlejší zjištění“ níže, proč toto přepsání `submit()` bylo bezpečné)
- `playwright.config.ts`: projekt `db` dostal závislost na `sessions-setup` (integritní testy si data vytváří přes API)
- `docs/TEST_CASES.md`, `docs/TRACEABILITY.md`: 5 řádků fáze 4 na `hotovo`, odkazy na soubory
- `docs/roadmap.json`: fáze 3 opravena z `planned` na `done` (byla chybně zapsaná i po mergi PR #8/#11, fáze 4 zůstává `planned` do schválení)

## Jak jsem zjistil skutečné chování aplikace (ne odhad)

- **Double-entry bookkeeping:** ověřeno živě přes `psql` v běžícím kontejneru — vytvořený účet s
  počátečním zůstatkem 100 má v `transactions` dva řádky (+100 na účtu, -100 na skryté „Initial
  balance account“), ne jedno číslo. Proto `SUM(transactions.amount)` pro účet (TC-TRX-18) počáteční
  zůstatek automaticky zahrnuje, bez zvláštní logiky.
- **Mazání transakce v UI:** `routes/web.php` definuje `transactions/delete/{transactionGroup}` (GET,
  potvrzovací stránka) a `transactions/destroy/{transactionGroup}` (POST). Ověřeno skriptem v
  prohlížeči na reálně vytvořené transakci: stránka vrací tlačítko „Delete permanently“
  (`resources/views/transactions/delete.blade.php`, `trans('form.deletePermanently')`), POST vrací
  302, a `GET /api/v1/transactions/{id}` po tom vrací 404.
- **`pg` a typ `numeric`:** ověřeno skriptem, že `pg` vrací `SUM(numeric)` jako string
  (`"32.500000000000"`), ne jako JS number — stejný formát jako API vrací v `current_balance`, takže
  `toCents()` (existující helper) jde použít na obě strany beze změny.

## Vedlejší zjištění při psaní testů: proč původní `submit()` nikdy nic nerozbilo

**Upřesnění po review (přesně, bez zjednodušení):** `NewTransactionPage.submit()` na `main` (fáze 3)
nikdy nebyl rozbitý a žádný z 10 testů fáze 3 na `main` nikdy nespadl — 217/217 na `main` je toho
důkaz. `submit()` tam jen vracel `(await response).status()`, tělo odpovědi nikdy nečetl, takže na
tenhle problém nemohl narazit. „Bug“ popsaný níže vznikl výhradně **v mém vlastním rozpracovaném kódu
na této větvi**, nikdy nebyl commitnutý ani nebyl na `main`:

1. Psal jsem `submitAndGetId()` pro TC-TRX-15/TRF-08 (potřebuju i id vytvořené transakce, ne jen
   status). První návrh: `waitForResponse()` + `await response.json()` po kliknutí — stejný vzor jako
   `pickSuggestion()` jinde v souboru, jen s čtením těla navíc.
2. Protože `submit()` má teď vracet stejnou věc jako `submitAndGetId()` jen bez id, přepsal jsem
   `submit()`, aby interně volal `submitAndGetId()` — **to byla moje chyba**: tím začal i `submit()`
   (a skrz něj TC-TRX-13, TC-TRX-16, TC-TRF-09) procházet stejnou cestou čtení těla, ačkoliv ty tři
   testy tělo vůbec nepotřebují.
3. Spustil jsem ne jen 2 nové testy, ale i těch 2x opravdu existujících 3 (TC-TRX-13, TC-TRX-16,
   TC-TRF-09) — tohle byl krok navíc, žádný automatický mechanismus mě k tomu nenutil, udělal jsem to
   proto, že `submit()` se změnil. Všechny 3 spadly s `Protocol error (Network.getResponseBody): No
   resource with given identifier found` — formulář po úspěchu hned přesměruje, takže tělo přečtené
   až po `waitForResponse()` prohlížeč mezitím zahodí.
4. Tohle byl stav jen v mém editoru, nikdy commitnutý. Oprava (`page.route()`, popsáno níže) vznikla
   dřív, než jsem cokoli commitnul — proto na `main` i v historii této větve existuje jen jeden,
   správný commit (`18ab082`), bez mezikroku, který by tyhle 3 testy někdy rozbil ve skutečnosti.

**Živě doloženo na žádost review** (oba běhy uložené, žádost č. 1): zrekonstruoval jsem ten rozbitý
mezikrok (`submit()` volající starý vzor `waitForResponse()` + `.json()`), spustil TC-TRX-13/16,
TC-TRF-09 proti němu — všechny 3 spadly se stejnou chybou (`/tmp/broken-submit-demo.log`) — vrátil
soubor na opravenou verzi a spustil těch samých 6 testů (3 staré + 3 nové/TRX-17) znovu — všech 6
prošlo (`/tmp/fixed-submit-demo.log`, `198 passed`).

**Oprava:** `page.route()` v `submitAndGetId()` čte tělo uvnitř handleru, dřív než ho pustí dál přes
`route.fulfill({ response })` (beze změny) — navigace tak nemůže proběhnout dřív, než je tělo
přečtené. Podrobnosti ke kódu a bezpečnosti route handleru (jen pozoruje, nic nemění) jsou
v [LEARNING.md](../LEARNING.md) a [AI_WORKFLOW.md](../AI_WORKFLOW.md).

## Test musí spadnout

Každý z 5 nových testů byl dočasně rozbit (špatná očekávaná hodnota, nebo prohozená podmínka), spadl
se smysluplnou chybou, a vrácen do původního stavu:
- TC-TRX-14: `expect(unbalanced).toEqual([])` → nahrazeno falešnou hodnotou → spadlo.
- TC-TRX-18: `apiCents` → `apiCents + 1` → spadlo.
- TC-TRX-15: očekávaná částka → jiná hodnota → spadlo; DB kontrola → falešná hodnota → spadlo.
- TC-TRF-08: očekávaný zůstatek → jiná hodnota → spadlo.
- TC-TRX-17: `journalDeletedAt).not.toBeNull()` → `.toBeNull()` → spadlo.

**Ochrana proti prázdnému výsledku (žádost review č. 4):** `unbalancedJournals()` i
`sumOfOwnTransactions()` vrátí stejný "prázdný"/validní výsledek, ať prefix/account_id sedí na nic,
nebo opravdu žádná nesouhlasná data neexistují — bez samostatné kontroly nejde ty dva případy
rozlišit. Doplněny dvě nové funkce v `queries.ts` a kontrola v obou testech, než se hodnotí zbytek:
- TC-TRX-14: `expect(await ownJournalCount(db, data.prefix)).toBe(2)` – kontrola proběhla s úmyslně
  špatným prefixem (`'no-such-prefix-'`), test spadl (`Expected: 2, Received: 0`), vráceno zpět.
- TC-TRX-18: `expect(await ownTransactionCount(db, account.id)).toBeGreaterThan(0)` – kontrola
  proběhla s neexistujícím (ale platným) account id, test spadl (`Expected: > 0, Received: 0`),
  vráceno zpět.

## Ověření z čistého stavu

`env:down` → `env:up`, `rm -rf test-results .auth`, potom:

| Krok | Výsledek |
|---|---|
| `npm run lint` | bez chyb |
| `npm run typecheck` | bez chyb |
| `npx playwright test` (plný běh) | **222 z 222** (217 předchozích + 5 nových) |

## SQL dotazy a scope (žádost review č. 3)

Oba dotazy (`src/db/queries.ts`) se omezují jen na data vytvořená tímto konkrétním testem, ne na celou
databázi, a vylučují smazané řádky:

```sql
-- TC-TRX-14: unbalancedJournals() — scope: description LIKE '<prefix testu>%', ne celý uživatel
SELECT tj.description, tj.id AS journal_id
  FROM transaction_journals tj
  JOIN transactions t ON t.transaction_journal_id = tj.id
 WHERE tj.description LIKE $1          -- $1 = `${data.prefix}%`, např. "qa-mx...-3fa9c1-%"
   AND tj.deleted_at IS NULL
   AND t.deleted_at IS NULL
 GROUP BY tj.id, tj.description
HAVING SUM(t.amount) != 0
```

```sql
-- TC-TRX-18: sumOfOwnTransactions() — scope: account_id = vlastní účet tohoto testu
SELECT SUM(amount) AS total
  FROM transactions
 WHERE account_id = $1                 -- $1 = id účtu, který si test sám vytvořil
   AND deleted_at IS NULL
```

`description LIKE` s prefixem (`data.prefix`, jedinečný `qa-<runId>-<random>-` pro každou instanci
`TestData`, viz [test-data.ts](../../src/data/test-data.ts)) je zvoleno místo `user_id`/`email`,
protože testy sdílejí jednoho uživatele a běží paralelně (CLAUDE.md: „Asserty jen na vlastní data“) —
scope podle celého uživatele by chytil i transakce jiného, souběžně běžícího testu a způsobil by
nesouvisející pád. `account_id = $1` u TC-TRX-18 je už sám o sobě scope na jeden konkrétní, tímto
testem vytvořený účet, takže další filtr navíc nebyl potřeba. Obě podmínky `deleted_at IS NULL` platí
na obou stranách každého joinu, kde `deleted_at` existuje.

## `page.route()` je jen pozorovatel, ne mock (žádost review č. 2)

```ts
await this.page.route('**/api/v1/transactions', async (route) => {
  if (route.request().method() !== 'POST') {
    await route.fallback();          // GET a cokoliv jiného: beze změny dál, netýká se tohoto kódu
    return;
  }
  const response = await route.fetch();   // skutečný požadavek na server, žádné falšování
  const status = response.status();
  const body =
    status === 200 ? ((await response.json()) as SingleResponse<TransactionAttributes>) : null;
  captured.push({ status, body });
  await route.fulfill({ response });       // stejná odpověď dál beze změny — žádné pole nepřepsáno
});
```

- **`route.fetch()`** odešle reálný požadavek na server přesně tak, jak ho prohlížeč sestavil — nic
  není mockované.
- **`route.fulfill({ response })`** bez jakéhokoliv dalšího pole (`status`/`headers`/`body`) vrátí
  stránce přesně tu samou odpověď, kterou server poslal. Ověřeno živě: i po `response.json()`, který
  přečte tělo, `fulfill({ response })` pořád vrátí stránce plný, nezměněný obsah — odpověď nese svůj
  vlastní zachycený obsah, čtení `.json()` ho nespotřebuje jako datový proud (ověřeno tím, že všech
  198 testů na této cestě formuláře — včetně těch, co čtou vlastní flash zprávu ze session — prošlo
  beze změny chování).
- **Vzor URL `**/api/v1/transactions`**, ne `**`: Playwright `route()` neumí filtrovat podle metody
  přímo ve vzoru, takže nejužší možný vzor je cesta; metoda (POST, ne GET, který stránka sama volá při
  načtení formuláře) se kontroluje uvnitř a cokoliv jiného prochází nedotčené přes `route.fallback()`.
- **Proč ne `page.waitForResponse()`:** to je přesně to, co způsobilo chybu popsanou výše — čtení těla
  po `waitForResponse()` je samo o sobě asynchronní CDP volání, které může ztratit souboj s vlastní
  navigací formuláře. `route()` čte tělo *dřív*, než se odpověď vůbec vrátí do stránky, takže k té
  navigaci ještě nemohlo dojít.

## Read-only DB přístup

Všechny DB testy (nové i dřívější) čtou přes `qa_readonly` uživatele (`src/db/client.ts`), který
nemůže zapisovat (TC-SMK-05 to ověřuje). Nová data pro TC-TRX-14/18 vznikají přes API
(`data.accountWithBalance`, `createTransaction`), ne přímým zápisem do databáze.

## `toPass()` místo pevných čekání

E2E testy (`tests/ui/e2e.ui.spec.ts`) čtou databázi hned po akci v UI; čtení z odděleného read-only
spojení může (vzácně) vidět starší stav o zlomek sekundy. Místo `waitForTimeout` (zakázáno pravidlem
projektu) se SQL kontrola obaluje do `expect(async () => {...}).toPass({ timeout: 10_000 })` — zkouší
znovu, dokud neprojde nebo nevyprší čas, většinou uspěje na první pokus.

## Nové závislosti

Žádné.

## Otázky a rizika

- `db` projekt teď závisí i na `sessions-setup` (ne jen na `setup`), protože `integrity.db.spec.ts`
  vytváří data přes API jako přihlášený uživatel. `smoke.db.spec.ts` to nepotřebovalo, ale závislost
  je sdílená pro celý projekt — bez dopadu na jeho běh (smoke testy jen čtou existující data).
- E2E testy běží v `ui-chromium`, ne v novém samostatném projektu — zvážil jsem to (odlišení DB+E2E
  vrstvy v reportu/CI), ale autor zvolil jednodušší variantu, protože tyto testy nic nenarušují jako
  `@exclusive` testy a nový projekt by byl jen organizační, ne funkčně nutný.
- `docs/roadmap.json` fáze 4 zůstává `planned`, dokud nebude tato fáze schválená a mergnutá.

## 3 kontrolní otázky pro autora

1. TC-TRX-14 hledá nevyrovnané transakce jen podle `description LIKE '<prefix testu>%'`, ne podle
   celého uživatele. Proč by hledání podle celého uživatele mohlo způsobit, že test náhodně spadne, i
   když sám nic špatně neudělal?
2. `submitAndGetId()` v `new-transaction.page.ts` čte tělo odpovědi uvnitř `page.route()`, ne v
   `waitForResponse` jako původní `submit()`. Co přesně dělá `route.fetch()` a `route.fulfill()` za
   tebe, a proč musí odpověď „propustit“ dál, i když ji sám přečetl?
3. TC-TRX-18 sčítá `transactions.amount` pro účet a porovnává to s `current_balance` z API — žádná
   zvláštní logika pro „počáteční zůstatek“ tam není. Proč to funguje, i když testovaný účet měl při
   vytvoření nastavený `opening_balance`?

Odpovídá autor sám (žádné AI odpovědi, viz pravidlo workflow).
