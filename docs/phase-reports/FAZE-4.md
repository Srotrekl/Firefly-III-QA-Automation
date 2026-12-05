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
- `src/db/queries.ts`: `unbalancedJournals()`, `sumOfOwnTransactions()`, `transactionDeletionState()`
- `src/fixtures/db-data.fixtures.ts` (DB + API/data, bez prohlížeče — pro DB-only testy)
- `src/fixtures/db-e2e.fixtures.ts` (DB + UI/API/data — pro E2E testy)
- `src/pages/delete-transaction.page.ts`
- `tests/db/integrity.db.spec.ts`, `tests/ui/e2e.ui.spec.ts`

Změněné soubory:
- `src/pages/new-transaction.page.ts`: nová metoda `submitAndGetId()` (viz „Skutečný bug“ níže); `submit()` teď na ní staví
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

## Skutečný bug nalezený při psaní testů (ne jen ve Firefly III)

`NewTransactionPage.submit()` z fáze 3 vracel jen stavový kód, nikdy tělo odpovědi. Pro TC-TRX-15 a
TC-TRF-08 jsem potřeboval i id vytvořené transakce, tak jsem napsal `submitAndGetId()` — a narazil na
to, že `response.json()` zavolané po `waitForResponse()` občas selže chybou „No resource with given
identifier found“ (CDP), protože formulář po úspěchu hned přesměruje a prohlížeč tělo odpovědi mezitím
zahodí. Stejný problém by rozbil i **existující** testy, které volaly `submit()` (TC-TRX-13, TC-TRX-16,
TC-TRF-09) — zjištěno tak, že jsem po úpravě spustil ne jen nové testy, ale i tyhle tři, a všechny tři
spadly se stejnou chybou. Oprava: `page.route()`, které tělo přečte a teprve pak odpověď vlastním
`route.fulfill()` propustí dál — navigace tak nemůže proběhnout dřív, než je tělo přečtené. Po opravě
všech 5 nových testů i všech 3 dřív existujících testů (TC-TRX-13/16, TC-TRF-09) prochází.

## Test musí spadnout

Každý z 5 nových testů byl dočasně rozbit (špatná očekávaná hodnota, nebo prohozená podmínka), spadl
se smysluplnou chybou, a vrácen do původního stavu:
- TC-TRX-14: `expect(unbalanced).toEqual([])` → nahrazeno falešnou hodnotou → spadlo.
- TC-TRX-18: `apiCents` → `apiCents + 1` → spadlo.
- TC-TRX-15: očekávaná částka → jiná hodnota → spadlo; DB kontrola → falešná hodnota → spadlo.
- TC-TRF-08: očekávaný zůstatek → jiná hodnota → spadlo.
- TC-TRX-17: `journalDeletedAt).not.toBeNull()` → `.toBeNull()` → spadlo.

## Ověření z čistého stavu

`env:down` → `env:up`, `rm -rf test-results .auth`, potom:

| Krok | Výsledek |
|---|---|
| `npm run lint` | bez chyb |
| `npm run typecheck` | bez chyb |
| `npx playwright test` (plný běh) | **222 z 222** (217 předchozích + 5 nových) |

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
