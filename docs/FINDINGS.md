# Nálezy

Sem patří jen věci, které byly zopakované. Podezření a nápady k prověření patří do
[OPEN_QUESTIONS.md](OPEN_QUESTIONS.md). Do projektu Firefly III zatím nic odesláno nebylo.

| ID | Název | Typ | Závažnost (návrh) |
|---|---|---|---|
| F-001 | Hledání účtů bez shody vrací 500, když se současně mažou účty | bug | střední |
| F-002 | Souběžné zakládání a mazání účtů občas skončí deadlockem (500) | pozorování | nízká |
| F-003 | Hláška slibuje „menší nebo rovno 10019092020“, ale tato hodnota je odmítnuta | bug | nízká |

### F-001 Hledání účtů bez shody vrací 500, když se současně mažou účty
- **Typ:** bug
- **Verze:** Firefly III 6.7.14 (`fireflyiii/core:version-6.7.14`), PostgreSQL 18
- **Kroky:**
  1. `npm run env:up` a `npm test` (vznikne uživatel a token).
  2. `node scripts/repro-f001.mjs`. Skript dělá toto: čtyři souběžní klienti stále zakládají majetkový
     účet s počátečním zůstatkem a hned ho mažou; další klient 600× volá
     `GET /api/v1/search/accounts?field=name&type=all&query=<text, který nic nenajde>`.
- **Očekávání:** pokaždé 200 a prázdný seznam.
- **Skutečnost:** část požadavků skončí **500** s hláškou
  `Internal Firefly III Exception: Amount is NULL for a transaction in group #0, please investigate.`
- **Důkaz** (počet odpovědí 500 z 600 požadavků):

  | Běh skriptu | hledání bez shody, bez mazání | hledání bez shody, **s mazáním** | hledání s 1 shodou, s mazáním | autocomplete bez shody, s mazáním |
  |---|---|---|---|---|
  | 1 | 0 | 17 | 0 | 0 |
  | 2 | 0 | 12 | 0 | 0 |
  | 3 | 0 | 7 | 0 | 0 |
  | 4 | 0 | 5 | 0 | 0 |

  Výpis zásobníku z logu aplikace (zkráceno):
  `GroupCollector.php:1000 parseSums()` ← `AccountEnrichment.php:430 collectOpeningBalances()` ←
  `Api/V1/Controllers/Search/AccountController.php:87 search()`.
- **Pravděpodobná příčina** (z přečtení kódu, neověřeno úpravou aplikace):
  `AccountCollection::setAccounts()` přidá filtr na účty jen tehdy, když je seznam neprázdný. Když
  hledání nic nenajde, načtou se počáteční zůstatky **všech** účtů uživatele, tedy i účtu, který se právě
  maže a má smazanou jen část záznamů.
- **Dopad:** hledání účtu, který neexistuje, občas selže, když ve stejnou chvíli jiný požadavek maže účet.
  Naše testy kvůli tomu padaly v úklidu: 1 ze 40 při `npm test`, 3 až 4 ze 107 při `--repeat-each=3`.
- **Obejití v testech:** úklid hledá účty přes `/api/v1/autocomplete/accounts`. Očekávání testů se neměnila.
- **Už nahlášeno?** Hledání textu hlášky v issues `firefly-iii/firefly-iii` stejný problém nenašlo.
- **Ověřeno na nejnovější verzi:** ano (2026-11-30). 6.7.14 je nejnovější stabilní vydání: GitHub
  `releases/latest` je `v6.7.14` a na Docker Hub má tag `latest` stejný otisk obrazu jako
  `version-6.7.14`. Novější jsou jen vývojová sestavení `develop-20261129.2` a `develop-20261130`;
  jejich poznámky k vydání změny nevypisují. `changelog.md` ve větvi `develop` už má sekci v6.7.15
  (zatím nevydanou, uvádí jen opravu nastavení notifikací). O hledání účtů ani „Amount is NULL“ tam
  nic není. Tři dotčené soubory se v `develop` od vydání nezměnily a podmínka v `setAccounts()` tam
  pořád je. Na vývojovém sestavení jsme chybu nezkoušeli zopakovat.

**Návrh textu issue** (odesílá autor, po vlastním zopakování):

> **GET /api/v1/search/accounts returns 500 ("Amount is NULL") when nothing matches while accounts are being deleted**
>
> Version: 6.7.14 (Docker image), PostgreSQL 18.
>
> Steps: while several clients repeatedly create an asset account with an opening balance and delete it,
> call `GET /api/v1/search/accounts?field=name&type=all&query=<no match>` many times.
>
> Expected: 200 with an empty list. Actual: some requests (5 to 17 out of 600 in our runs) return 500
> `Amount is NULL for a transaction in group #0, please investigate.` Without concurrent deletes, and for
> queries with a match, we saw no errors.
>
> Possible cause: in `AccountEnrichment::collectOpeningBalances()` the collector gets an empty account
> collection, and `setAccounts()` then applies no account filter, so opening balances of all accounts are
> read, including ones that are being deleted.

### F-002 Souběžné zakládání a mazání účtů občas skončí deadlockem (500)
- **Typ:** pozorování (opakované, ale zatím neizolované)
- **Verze:** Firefly III 6.7.14, PostgreSQL 18
- **Kroky:** stejné jako u F-001 (čtyři souběžní klienti zakládají a mažou účty).
- **Očekávání:** každé založení účtu uspěje, nebo vrátí srozumitelnou chybu.
- **Skutečnost:** `POST /api/v1/accounts` občas vrátí **500** s textem
  `SQLSTATE[40P01]: Deadlock detected`. Text odpovědi obsahuje podrobnosti z databáze.
- **Důkaz:** ve třech bězích skriptu se zaznamenáváním chyb zapisovatelů: 0, 2 a 1 výskyt.
- **Neznáme:** které dva požadavky se zablokují a jestli stačí samotné souběžné zakládání.
- **Dopad na testy:** při ověření stability (9 kol po 107 testech) se neprojevilo. Může ale způsobit
  občasný pád testu.

### F-003 Hláška slibuje „menší nebo rovno 10019092020“, ale tato hodnota je odmítnuta
- **Typ:** bug (hláška a validace se liší o jedničku, „off-by-one“)
- **Závažnost:** nízká (týká se jen extrémně vysoké částky, data se nepoškodí)
- **Verze:** Firefly III 6.7.14 (`fireflyiii/core:version-6.7.14`), PostgreSQL 18
- **Kroky:**
  1. Mít majetkový účet a API token.
  2. Poslat `POST /api/v1/transactions` s výdajem o částce `10019092020`.
- **Očekávání:** podle hlášky „must be less than or equal 10019092020“ je tato hodnota povolená a
  transakce se uloží. (Pokud povolená být nemá, hláška má říkat „less than“.)
- **Skutečnost:** odpověď **422** s právě touto hláškou. Hodnota o cent nižší se uloží.
- **Důkaz** (zopakováno dvakrát se stejným výsledkem; hlavičky `Accept`, `Content-Type` a `Authorization`
  vynechány):

  Request:
  ```http
  POST /api/v1/transactions
  {"error_if_duplicate_hash":false,"transactions":[{"type":"withdrawal","date":"2026-11-15","amount":"10019092020","description":"qa-f003-mx3ix6i8-w","source_id":"97","destination_name":"qa-f003-mx3ix6i8-shop"}]}
  ```
  Response:
  ```http
  422
  {"message":"The transaction amount must be less than or equal 10019092020.","errors":{"transactions.0.amount":["The transaction amount must be less than or equal 10019092020."]}}
  ```

  | Poslaná částka | Odpověď |
  |---|---|
  | `10019092019.99` | 200, uloženo `10019092019.990000000000` |
  | `10019092020` | 422 |
  | `10019092020.00` | 422 |
  | `10019092020.01` | 422 |

- **Příčina** (z kódu aplikace, `app/Support/Validation/ValidatesAmountsTrait.php`):
  `moreThanLots()` vrací `true` i pro hodnotu **rovnou** `BIG_AMOUNT = '10019092020'`.
- **Ověřeno na nejnovější verzi:** ano (2026-11-30). 6.7.14 je nejnovější stabilní vydání a stejná
  podmínka je i ve větvi `develop`.
- **Už nahlášeno?** Dvě hledání v issues `firefly-iii/firefly-iii` nic nenašla.
- **Test:** TC-TRX-12 hlídá současné chování (od `10019092020` výš odmítnuto). Když se validace opraví
  tak, že hodnotu přijme, test spadne a upraví se.

**Návrh textu issue** (odesílá autor, po vlastním zopakování):

> **Amount validation message says "less than or equal 10019092020", but that value is rejected**
>
> Version: 6.7.14 (Docker image).
>
> Steps: `POST /api/v1/transactions` with a withdrawal of amount `10019092020`.
>
> Actual: 422 `The transaction amount must be less than or equal 10019092020.`
> `10019092019.99` is accepted.
>
> Expected: either `10019092020` is accepted, or the message says "less than".
>
> Cause: `ValidatesAmountsTrait::moreThanLots()` returns true when the value equals `BIG_AMOUNT`.
