# Nálezy

Sem patří jen věci, které byly zopakované. Podezření a nápady k prověření patří do
[OPEN_QUESTIONS.md](OPEN_QUESTIONS.md). Do projektu Firefly III zatím nic odesláno nebylo.

Tabulku čte i veřejný dashboard: ke každému nálezu doplň anglický název. Ve sloupci „Nahlášeno“ nech
`ne`; po odeslání tam vlož odkaz na issue (`[#123](https://…)`). Dashboard ukáže „Reported“ jen
s odkazem.

| ID | Název | Title (EN) | Typ | Závažnost (návrh) | Nahlášeno |
|---|---|---|---|---|---|
| F-001 | Hledání účtů bez shody vrací 500, když se současně mažou účty | Account search with no match returns 500 while accounts are being deleted | bug | střední | ne |
| F-002 | Souběžné zakládání a mazání účtů občas skončí deadlockem (500) | Concurrent creating and deleting of accounts sometimes ends in a deadlock (500) | pozorování | nízká | ne |
| F-003 | Hláška slibuje „menší nebo rovno 10019092020“, ale tato hodnota je odmítnuta | Amount limit message says "less than or equal", but the limit value is rejected | bug | nízká | ne |
| F-004 | Během změn směnných kurzů ostatní požadavky občas skončí 500 | Other requests sometimes fail with 500 while exchange rates are being changed | bug | střední | ne |
| F-005 | Test nebo spuštění prázdné skupiny pravidel vrací 500 | Testing or triggering an empty rule group returns 500 | bug | nízká | ne |
| F-006 | `GET /api/v1/currencies/{code}/cer` vrací 500 | `GET /api/v1/currencies/{code}/cer` returns 500 | bug | nízká | ne |
| F-007 | Našeptávač s neplatnými znaky v dotazu vrací 500 | Autocomplete returns 500 for a query with invalid characters | bug | nízká | ne |
| F-008 | Pravidla a opakované platby podle měny vracejí 500, jakmile nějaké existují | Rules and recurring transactions by currency return 500 once any exist | bug | střední | ne |
| F-009 | CSV export pokladniček vrací 500, jakmile nějaká existuje | Piggy bank CSV export returns 500 once a piggy bank exists | bug | střední | ne |
| F-010 | Formulář nové transakce odstraní znaménko minus z pole částky za psaní | The new-transaction form strips a leading minus sign from the amount field while typing | pozorování | nízká | ne |
| F-011 | Zablokované přihlášení vrací 500 s cestou k souboru místo chybové hlášky | A throttled login returns 500 with a file path instead of a form error | bug | nízká | ne |
| F-012 | Přihlášení se zablokuje už po 2 neúspěšných pokusech, ne po zdokumentovaných 5 | Login locks out after 2 failed attempts, not the documented 5 | bug | nízká | ne |
| F-013 | Požadavek bez CSRF tokenu vrací 500 místo 419 | A request without a CSRF token returns 500 instead of 419 | bug | nízká | ne |
| F-014 | Filtry hledání před, po, víc než a méně než zahrnují hraniční hodnotu | Search filters date_before, date_after, amount_more and amount_less include the boundary value | bug | nízká | ne |
| F-015 | „Logout all other sessions“ ohlásí úspěch, ale ostatní relace zůstanou přihlášené (6.7.14) | "Logout all other sessions" reports success but leaves the other sessions signed in (6.7.14) | bug | střední | ne |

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
- **Doplněno ve fázi 2B:**
  - Zopakováno skriptem `scripts/repro-f001.mjs`: po jednom deadlocku ve 2 bězích ze 3.
  - Nastalo i při samotném testu: souběžné `POST /api/v1/transactions` skončilo deadlockem při
    `update "transaction_journals" set "completed" = 1`. Testy, které vytvářejí mnoho transakcí
    (`security-listing.api.spec.ts`), proto běží uvnitř souboru jeden po druhém.
  - Prostředí běží s výchozím produkčním nastavením (`APP_ENV=production`, `APP_DEBUG=false`).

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

## Nálezy z fáze 2B

Pro všechny platí: Firefly III 6.7.14 (`fireflyiii/core:version-6.7.14`), PostgreSQL 18, nejnovější
stabilní vydání (ověřeno 2026-11-30). Hledání v issues `firefly-iii/firefly-iii` stejné problémy
nenašlo. Odpovědi 500 mají tvar `{"message":"Internal Firefly III Exception: …","exception":"UndisclosedException"}`,
níže je jen text za dvojtečkou.

### F-004 Během změn směnných kurzů ostatní požadavky občas skončí 500
- **Typ:** bug (souběh)
- **Kroky:** `npm run env:up`, `npm test`, potom `node scripts/repro-f004.mjs`. Čtyři klienti zakládají
  majetkové účty (400 požadavků), pátý zároveň stále zakládá a maže směnný kurz.
- **Očekávání:** každé založení účtu vrátí 200.
- **Skutečnost:** část skončí **500**.
- **Důkaz** (`POST /api/v1/accounts`, počet odpovědí 500 ze 400):

  | Běh | bez změn kurzů | se změnami kurzů |
  |---|---|---|
  | 1 | 0 | 2 |
  | 2 | 0 | 10 |
  | 3 | 0 | 2 |

  Text: `FireflyIII\Support\Amount::getPrimaryCurrencyByUserGroup(): Return value must be of type …`.
  Během testů navíc `Attempt to read property "code" on null` a
  `file_put_contents(): Failed to open stream: No such file or directory` (i u transakcí).
- **Pravděpodobná příčina** (z kódu, neověřeno úpravou aplikace):
  `app/Listeners/Model/CurrencyExchangeRate/ProcessesExchangeRates.php` volá `Cache::clear()`, takže
  smaže celou souborovou cache, zatímco ji jiné požadavky čtou a zapisují. Řádek je i ve větvi `develop`.
- **Dopad:** požadavky, které s kurzy nesouvisejí, náhodně selžou, a to i požadavky jiných uživatelů
  (cache je společná). Pravidla projektu uvádějí vliv mazání cache na ostatní uživatele mezi věcmi,
  které se nehlásí jako bezpečnostní.
- **Obejití v testech:** testy, které mění kurzy, běží po jednom a až po ostatních (`@exclusive`).

**Návrh textu issue** (odesílá autor, po vlastním zopakování):

> **Requests fail with 500 while exchange rates are being changed**
>
> Version: 6.7.14 (Docker image), PostgreSQL 18, file cache.
>
> Steps: several clients create asset accounts (`POST /api/v1/accounts`) while another client repeatedly
> creates and deletes an exchange rate.
>
> Actual: 2 to 10 of 400 account requests return 500
> (`Amount::getPrimaryCurrencyByUserGroup(): Return value must be of type …`). Without rate changes: none.
>
> Possible cause: `ProcessesExchangeRates` calls `Cache::clear()`.

### F-005 Test nebo spuštění prázdné skupiny pravidel vrací 500
- **Kroky:** založit skupinu pravidel bez pravidel; `GET /api/v1/rule-groups/{id}/test` nebo
  `POST /api/v1/rule-groups/{id}/trigger`. Nebo `node scripts/repro-500.mjs`.
- **Očekávání:** prázdný výsledek, nebo 422 s vysvětlením.
- **Skutečnost:** **500**.
- **Důkaz:** `200023: No rules in this rule group.`

**Návrh textu issue** (odesílá autor, po vlastním zopakování):

> **Testing or triggering an empty rule group returns 500 instead of an empty result or 422**
> (`GET /api/v1/rule-groups/{id}/test`, `POST …/trigger`, 6.7.14).

### F-006 `GET /api/v1/currencies/{code}/cer` vrací 500
- **Kroky:** s platným tokenem `GET /api/v1/currencies/EUR/cer`.
- **Očekávání:** seznam kurzů, nebo 404.
- **Skutečnost:** **500**.
- **Důkaz:** `Method …\TransactionCurrency\ListController::cer does not exist.` Adresa je v
  `routes/api.php`, obsluha chybí.

**Návrh textu issue** (odesílá autor, po vlastním zopakování):

> **`GET /api/v1/currencies/{code}/cer` returns 500: controller method does not exist** (6.7.14).

### F-007 Našeptávač s neplatnými znaky v dotazu vrací 500
- **Kroky:** `GET /api/v1/autocomplete/categories?query=%ff%fe` (bajty, které nejsou platné UTF-8).
- **Očekávání:** prázdný seznam, nebo 422.
- **Skutečnost:** **500**.
- **Důkaz:** `PREG_BAD_UTF8_ERROR: Invalid UTF8 character`

**Návrh textu issue** (odesílá autor, po vlastním zopakování):

> **Autocomplete returns 500 for a query with invalid UTF-8** (`?query=%ff%fe`, 6.7.14).

### F-008 Pravidla a opakované platby podle měny vracejí 500, jakmile nějaké existují
- **Kroky:** mít aspoň jedno pravidlo a `GET /api/v1/currencies/EUR/rules`; mít aspoň jednu opakovanou
  platbu a `GET /api/v1/currencies/EUR/recurrences`. Nebo `node scripts/repro-500.mjs`.
- **Očekávání:** 200 se seznamem. Bez pravidel a plateb adresy vracejí 200 a prázdný seznam.
- **Skutečnost:** **500**.
- **Důkaz:** `array_any(): Argument #1 ($array) must be of type array, Illuminate\Database\Eloquent\Collection given`
- **Dopad na testy:** obě adresy nejsou v porovnávacích seznamech TC-SEC-12, protože nejde ověřit, že je
  vlastník vidí.

**Návrh textu issue** (odesílá autor, po vlastním zopakování):

> **`/api/v1/currencies/{code}/rules` and `/recurrences` return 500 (array_any() receives a
> Collection)** as soon as the user has at least one rule or recurrence (6.7.14).

### F-009 CSV export pokladniček vrací 500, jakmile nějaká existuje
- **Kroky:** založit pokladničku (piggy bank), potom
  `GET /api/v1/data/export/piggy-banks?type=csv`. Nebo `node scripts/repro-500.mjs`.
- **Očekávání:** CSV s pokladničkou. Bez pokladniček přijde 200 a hlavička CSV.
- **Skutečnost:** **500**.
- **Důkaz:** `[b] Piggy bank repetitions are EOL.`
- **Dopad:** pokladničky nejde přes API exportovat. Export není v porovnávacím seznamu TC-SEC-15.

**Návrh textu issue** (odesílá autor, po vlastním zopakování):

> **Piggy bank CSV export returns 500 "Piggy bank repetitions are EOL"** when the user has a
> piggy bank (6.7.14).

## Nálezy z fáze 3

### F-010 Formulář nové transakce odstraní znaménko minus z pole částky za psaní (pozorování, ne bug)
- **Typ:** pozorování
- **Verze:** Firefly III 6.7.14 (`fireflyiii/core:version-6.7.14`), PostgreSQL 18
- **Kroky:**
  1. Mít majetkový účet a přihlášení v prohlížeči.
  2. Otevřít `/transactions/create/withdrawal`.
  3. Vyplnit popis, zdrojový účet (vlastní), cílový účet (nový, libovolný název) a do pole částky
     zadat `-5`.
  4. Odeslat formulář (tlačítko „Submit“).
- **Očekáváno původně:** stejně jako při odeslání stejné hodnoty přímo přes API, transakce se odmítne
  s chybou 422 u pole částky.
- **Skutečnost, ověřeno trace z `tests/ui/transactions.ui.spec.ts` (TC-TRX-13):** skutečný požadavek
  `POST /api/v1/transactions`, který prohlížeč odešle, obsahuje už `"amount":"5"` — **ne** `"-5"`.
  Znaménko mizí dřív, než se formulář vůbec odešle, zapsáno do stavu formuláře hned při psaní.
- **Příčina nalezena přímo v kódu aplikace** (`public/build/assets/filter-foreign-currencies-*.js`,
  handler změny pole částky): `` n.charAt(0)===`-`&&(n=n.substring(1)) `` — kód výslovně zkontroluje, jestli
  zadaná hodnota začíná znaménkem mínus, a pokud ano, odstraní ho, ještě než hodnotu uloží do modelu
  formuláře. Pole částky má navíc atribut `min="0"`. Jde tedy o **záměrné** chování formuláře
  (zabránit zápornému vstupu hned při psaní), ne o neúmyslný vedlejší efekt nebo chybu — požadavek na
  API se zápornou částkou nikdy neodejde přes formulář.
- **Chování backendu ověřeno samostatně** (`TC-TRX-03`, `tests/api/transactions.api.spec.ts`,
  případ „negative“ z `INVALID_WITHDRAWAL_AMOUNTS`): doslovné `"amount":"-5"` poslané přímo na
  `POST /api/v1/transactions`, bez formuláře, dostane **422** na `transactions.0.amount` a zůstatek
  účtu se nezmění. Backend tedy zápornou částku neukládá ani jako absolutní hodnotu, ani záporně —
  odmítá ji. Obě vrstvy (formulář i API) tedy zápornou částku odmítají, jen formulář to dělá tišeji
  a dřív (bez chybové hlášky, prostě přepíše vstup), API s explicitní chybou.
- **Dopad:** uživatel, který omylem napíše zápornou částku (například zkopíruje číslo z výpisu
  z banky), uvidí v poli hodnotu bez znaménka ihned po napsání, bez jakéhokoliv upozornění, že se
  vstup změnil. Transakce se pak uloží s kladnou částkou, kterou uživatel nezadal — ne kvůli chybě v
  uložení, ale protože pole samo odmítlo minus přijmout.
- **Ověřeno na nejnovější verzi:** ne. Ověřeno na 6.7.14. Zápis z 2026-12-04 tvrdil, že 6.7.14 je nejnovější vydání, což neplatilo: 6.7.15 vyšla 2026-12-01 (opraveno ve fázi 7). Na novějších verzích nález znovu ověřen nebyl.
- **Související:** [OQ-10](OPEN_QUESTIONS.md) (uzavřena tímto pozorováním).

### F-011 Zablokované přihlášení vrací 500 s cestou k souboru místo chybové hlášky
- **Typ:** bug
- **Verze:** Firefly III 6.7.14 (`fireflyiii/core:version-6.7.14`), PostgreSQL 18
- **Kroky:**
  1. Otevřít `/login` a odeslat formulář se správným e-mailem a špatným heslem. Zopakovat ještě
     jednou (jiné špatné heslo).
  2. Odeslat formulář potřetí (správný e-mail, špatné heslo).
- **Očekávání:** aplikace po překročení limitu pokusů odpoví srozumitelnou chybou na stránce
  přihlášení (nebo kódem 429), bez vnitřních podrobností.
- **Skutečnost:** třetí (a každý další) pokus vrátí **500 Internal Server Error** se stránkou „Whoops!
  An error occurred.“, textem „Too many login attempts. Please try again in 58 seconds.“ a cestou
  `This error occurred in file /var/www/html/app/Http/Controllers/Auth/LoginController.php on line
  108 with code 0.“ Běžná „These credentials do not match our records.“ hláška z prvních dvou pokusů
  se už nezobrazí.
- **Důkaz:** `tests/ui/throttle/auth-throttle.ui.spec.ts`, TC-AUTH-07.
- **Potvrzeno v kódu (viz F-012 a OQ-08):** limit se neváže na zadaný e-mail, jen na IP adresu klienta
  (`throttleKey()` vrací jen `$request->ip()`) — proto blokuje i přihlášení jiného uživatele ze
  stejného počítače.
- **Dopad na testy:** protože všechny testy běží z jednoho počítače, mohl by jeden spadlý pokus o
  přihlášení zablokovat i `global setup` (přihlašuje uživatele A i B) a další UI testy. Testy, které
  posílají špatné heslo, proto běží v samostatném projektu `ui-auth-throttle`, úplně na konci a po
  jednom; před nimi i po nich se limit vynuluje (`php artisan cache:clear` v kontejneru). Ostatní
  testy se nepřihlašují přes formulář vůbec, používají uložené přihlášení ze setupu.
- **Ověřeno na nejnovější verzi:** ano (2026-12-01). 6.7.14 je nejnovější stabilní vydání.
- **Už nahlášeno?** Hledání v issues `firefly-iii/firefly-iii` nic odpovídajícího nenašlo.
- **Související:** [OQ-08](OPEN_QUESTIONS.md) (uzavřena tímto nálezem).

**Návrh textu issue** (odesílá autor, po vlastním zopakování):

> **A throttled login returns 500 with an internal file path, instead of 429 or a form message (6.7.14)**
>
> Steps: on `/login`, submit the form with a correct e-mail and a wrong password twice, then a third
> time.
>
> Actual: the third attempt returns HTTP 500, a "Whoops! An error occurred." page with "Too many
> login attempts. Please try again in N seconds." and a file path
> (`app/Http/Controllers/Auth/LoginController.php` line 108). The first two attempts show a normal
> "These credentials do not match our records." message on the login form instead.
>
> Expected: a throttled attempt should not look like an application crash, and should not disclose a
> server file path. A 429 response, or the same login-form message, would not do either.
>
> Observation, not fully verified: two failed attempts with different e-mail addresses (from the same
> client) were enough to trigger the block on the third attempt, which suggests the limit may be
> keyed by client address rather than by account.

### F-012 Přihlášení se zablokuje už po 2 neúspěšných pokusech, ne po zdokumentovaných 5
- **Typ:** bug
- **Severity:** nízká (zvažováno i „střední“ po úvaze o DoS, vráceno zpět — zdůvodnění viz
  „Posouzení severity“ níže)
- **Verze:** Firefly III 6.7.14 (`fireflyiii/core:version-6.7.14`), PostgreSQL 18
- **Kroky:**
  1. Otevřít `/login` a odeslat formulář se správným e-mailem a špatným heslem. Zopakovat ještě
     jednou (jiné špatné heslo) — oba pokusy proběhnou normálně, s hláškou „These credentials do not
     match our records.“.
  2. Odeslat formulář potřetí (správný e-mail, libovolné heslo, i správné).
- **Očekávání:** `ThrottlesLogins::maxAttempts()` v `vendor/laravel/ui/auth-backend/ThrottlesLogins.php`
  (řádek 110) vrací `5` a aplikace tuto hodnotu nikde nepřepisuje — tedy zablokování po 5 neúspěšných
  pokusech, ne dřív.
- **Skutečnost:** třetí pokus je už zablokovaný (viz F-011), bez ohledu na to, jestli je heslo u
  třetího pokusu správné nebo špatné — tedy po jen **2** neúspěšných pokusech, ne po 5.
- **Příčina nalezena přímo v kódu** (`app/Http/Controllers/Auth/LoginController.php`,
  verze 6.7.14):
  - Řádek 94: `$this->incrementLoginAttempts($request);` — voláno hned na začátku metody `login()`
    (začíná na řádku 88), **před** ověřením přihlašovacích údajů, u každého pokusu bez ohledu na
    výsledek.
  - Řádek 149: `$this->incrementLoginAttempts($request);` — voláno znovu, pokud selže
    `attemptLogin()` (tedy jen u neúspěšného pokusu).
  - Jeden neúspěšný pokus tedy navýší čítač **dvakrát** (řádek 94 i 149), ne jednou. Po 2 neúspěšných
    pokusech je čítač na 4; úvodní navýšení (řádek 94) třetího pokusu ho posune na 5, a kontrola na
    řádku 100 (`hasTooManyLoginAttempts`) zablokuje požadavek ještě dřív, než se přihlašovací údaje
    třetího pokusu vůbec zkontrolují.
  - Porovnáno se stock Laravel `Illuminate\Foundation\Auth\AuthenticatesUsers::login()`
    (`vendor/laravel/ui/auth-backend/AuthenticatesUsers.php`), ze kterého je `LoginController::login()`
    podle vlastního komentáře zkopírovaný („Copied directly from AuthenticatesUsers, but with logging
    added“): originál volá `incrementLoginAttempts()` **jen jednou**, až po neúspěšném pokusu o
    přihlášení (ekvivalent řádku 149), a `hasTooManyLoginAttempts()` kontroluje **bez** jakéhokoliv
    navýšení před tím. Navýšení na začátku metody (řádek 94) v originálu neexistuje — jde o přidaný
    kód, který originální logiku duplikuje.
- **Posouzení (bug, ne záměr):** nic v kódu ani komentářích nenaznačuje, že duplicitní navýšení je
  úmyslné zpřísnění limitu. Vypadá jako vedlejší efekt kopírování logiky z Laravelu do dvou míst,
  která se v originále nikdy nesejdou (originál increment na začátku vůbec nemá). Hodnota
  `maxAttempts()=5` zůstává nedotčená a nikde se nezdvojnásobuje úmyslně vedle ní, takže efektivní
  limit (2 neúspěšné pokusy) neodpovídá deklarovanému (5) nikde v kódu ani v uživatelské zprávě.
- **Throttle key je ověřeně jen IP adresa klienta, ne účet** (doklad, ne odhad):
  `app/Http/Controllers/Auth/LoginController.php:286-289` (verze 6.7.14):
  ```php
  protected function throttleKey(Request $request): string
  {
      return Str::transliterate($request->ip());
  }
  ```
  Tohle je **přepsaná** metoda — výchozí implementace ve standardním Laravel traitu
  `vendor/laravel/ui/auth-backend/ThrottlesLogins.php:90-93` je `username|ip`, ne jen `ip`:
  ```php
  protected function throttleKey(Request $request)
  {
      return Str::transliterate(Str::lower($request->input($this->username())).'|'.$request->ip());
  }
  ```
  Firefly III tedy záměrně odstraňuje uživatelské jméno z klíče a klíčuje jen podle IP — to je
  potvrzeno přímo v kódu, ne odvozeno z pozorování se dvěma e-maily. `LoginController` používá oba
  traity (`use AuthenticatesUsers; use ThrottlesLogins;`, řádky 62-63) a nepřepisuje `maxAttempts()`
  ani `decayMinutes()` — ty tedy zůstávají na výchozích hodnotách z traitu
  (`vendor/laravel/ui/auth-backend/ThrottlesLogins.php:110-113` → `maxAttempts()=5`,
  řádky 120-123 → `decayMinutes()=1`, obojí ověřeno `grep` přímo v běžícím kontejneru, ne odhadem).
- **Dopad:** uživatel má ve skutečnosti méně pokusů o zadání hesla, než kolik by odpovídalo nastavení
  `maxAttempts()=5` v knihovně, kterou aplikace používá — citelnější omezení, než autor pravděpodobně
  zamýšlel, bez odpovídajícího zdokumentovaného chování.
- **Posouzení severity (přírůstkový dopad chyby, ne DoS obecně):** DoS na přihlášení ze sdílené IP
  (viz throttle key výše) existuje **i bez tohoto bugu** — s nepřepisovaným `maxAttempts()=5` by stačilo
  5 neúspěšných pokusů ze stejné IP a efekt by byl stejný (zablokování přihlášení všem na té IP na
  `decayMinutes()=1` minutu). Tento nález tu věc nezpůsobuje, jen ji **zrychluje** (5 → 2 pokusy) a navíc
  matoucí pro legitimního uživatele, který si jen dvakrát spletl heslo a čeká ještě 3 pokusy, které
  dokumentace/knihovna slibuje. Bez silnějšího argumentu než zrychlení existujícího chování nejde o
  kvalitativně nový bezpečnostní problém, proto zůstává severity **nízká**; DoS na sdílené IP je uveden
  jako kontext/vysvětlení dopadu, ne jako důvod ke zvýšení.
- **Důkaz:** `tests/ui/throttle/auth-throttle.ui.spec.ts`, TC-AUTH-10 (nový test, viz níže) — ověřuje
  přesně, že 2. pokus (špatné heslo) ještě projde normálně a 3. pokus (i se správným heslem) je už
  zablokovaný stránkou 500.
- **Ověřeno na nejnovější verzi:** ne. Ověřeno na 6.7.14. Zápis z 2026-12-05 tvrdil, že 6.7.14 je nejnovější vydání, což neplatilo: 6.7.15 vyšla 2026-12-01 (opraveno ve fázi 7). Shipnutý
  soubor je byte-identický s aktuálním `main` upstream repozitáře k tomuto datu (`diff` proti
  `app/Http/Controllers/Auth/LoginController.php` staženém přes GitHub API, žádný rozdíl). Bug tedy
  **není opraven** ani na nejnovějším `main` (poslední commit dotýkající se souboru:
  `1b0d38daa6`, 2026-09-18 „Fix phpstan issue.“ — nic, co by se týkalo dvojitého inkrementu).
  Dvojité volání `incrementLoginAttempts()` zavedl commit `7945066fde2d1c45b7457748d54d9bf5789c0e13`
  (2026-07-01, „Check locked out status before validation, not after.“) — do té doby metoda
  `login()` volala throttle-kontrolu jinak a tento bug neměla. `throttleKey()` override přibyl později,
  v commitu `3cc6dfe9205528e71babcb139a159bf0d13477ab` (2026-09-18, „Clean up login attempt routine.“).
- **Už nahlášeno?** Upstream nenahlášeno k 2026-12-05.
  - **Issues** (`gh search issues --repo firefly-iii/firefly-iii`, otevřené i zavřené) podle: „login
    throttle“, „too many login attempts“, „incrementLoginAttempts“, „maxAttempts login“, „login
    lockout“, „5 login attempts“, „brute force login“, „account lockout“, „login attempts blocked“ —
    žádný odpovídající issue nenalezen.
  - **Discussions** (`gh api graphql`, `search(type: DISCUSSION)` nad `firefly-iii/firefly-iii`) podle:
    „login throttle“, „too many login attempts“, „incrementLoginAttempts“, „login lockout“,
    „throttleKey“, „5 attempts“, „throttled“, „blocked after“, „rate limit login“, „sleep login“ —
    nalezené diskuze se týkají jiných témat (reset hesla bez e-mailu, zapomenuté heslo, zablokovaný
    administrátor jiným způsobem, délka hesla) — žádná odpovídá tomuto dvojitému inkrementu.
- **Související:** [F-011](FINDINGS.md), [OQ-08](OPEN_QUESTIONS.md).

**Návrh textu issue** (odesílá autor, po vlastním zopakování):

> **Login lockout triggers after 2 failed attempts, not the configured 5 (6.7.14)**
>
> `LoginController::login()` calls `incrementLoginAttempts()` twice per failed attempt: once
> unconditionally at the start of the method (before credentials are even validated), and once again
> after a failed `attemptLogin()`. Stock Laravel's `AuthenticatesUsers::login()`, which this method is
> copied from, only calls it once, after a failed attempt.
>
> Steps: submit the login form with a correct e-mail and a wrong password twice, then submit a third
> time (with any password, including the correct one).
>
> Actual: the third attempt is already locked out (HTTP 500, "Too many login attempts").
>
> Expected: `ThrottlesLogins::maxAttempts()` returns 5 and is not overridden, so the lockout should
> only trigger after 5 failed attempts, not 2.
>
> Impact: `throttleKey()` is keyed only by client IP, not by account (an explicit override of the
> trait's own `username|ip` default — see `ThrottlesLogins::throttleKey()`), so a lockout from this
> bug affects every user logging in from that IP, not just the one making the failed attempts. That
> IP-wide lockout already exists without this bug, at the documented 5 attempts; this bug only halves
> how many attempts it takes to trigger it (5 → 2) and is confusing for a legitimate user who expects
> 5 tries, not 2.
>
> Suggested fix: remove the `incrementLoginAttempts()` call at the top of `login()` (before
> `hasTooManyLoginAttempts()` is checked) and keep only the one after a failed `attemptLogin()`,
> matching the original `AuthenticatesUsers` trait.

### F-013 Požadavek bez CSRF tokenu vrací 500 místo 419
- **Typ:** bug
- **Severity:** nízká — bezpečnostně v pořádku (požadavek je odmítnut, žádná data se neuloží), jde
  jen o špatný stavový kód a vystavenou interní výjimku.
- **Verze:** Firefly III 6.7.14 (`fireflyiii/core:version-6.7.14`), PostgreSQL 18
- **Kroky:**
  1. Přihlásit se v prohlížeči.
  2. Poslat `POST /oauth/personal-access-tokens` se stejnými cookies, ale bez `_token` pole i bez
     `X-CSRF-TOKEN` hlavičky.
- **Očekávání:** Laravelův `VerifyCsrfToken` middleware obvykle vrací **419** (`TokenMismatchException`)
  u chybějícího/neplatného CSRF tokenu, bez vystavení interní výjimky.
- **Skutečnost:** **500** s tělem
  `{"message":"Internal Firefly III Exception: CSRF token mismatch.","exception":"UndisclosedException"}`.
  Žádný token se přitom neuloží (profilová stránka ho neobsahuje) — požadavek je odmítnutý správně,
  jen s nesprávným/matoucím stavovým kódem a vystavenou zprávou výjimky namísto standardní 419.
- **Příčina** (z kódu, neověřeno úpravou aplikace): `app/Http/Middleware/VerifyCsrfToken.php` má
  `protected $except = ['oauth/token'];` — nevyjímá `/oauth/personal-access-tokens`. Výjimka
  `TokenMismatchException` z Laravelu je zřejmě zachycená globálním handlerem aplikace a převedená na
  obecnou 500 odpověď, místo aby ji Laravel sám ošetřil jako 419.
- **Dopad:** klient (třeba vlastní frontend formulář bez platného tokenu, nebo cizí stránka zkoušející
  CSRF útok) dostane matoucí 500 s textem interní výjimky místo standardní 419 — útok samotný ale
  neprojde, token nevznikne.
- **Důkaz:** `tests/ui/security.ui.spec.ts`, TC-SEC-07 — test ověřuje bezpečnostní vlastnost
  (`expect(response.ok()).toBe(false)` + token se neuložil), skutečný status/text je zaznamenaný jako
  anotace (`test.info().annotations`), ne jako tvrdý `expect`, aby test nepinoval konkrétní špatný kód
  jako "správné" chování.
- **Ověřeno na nejnovější verzi:** ne. Ověřeno na 6.7.14. Zápis z 2026-12-05 tvrdil, že 6.7.14 je nejnovější vydání, což neplatilo: 6.7.15 vyšla 2026-12-01 (opraveno ve fázi 7). Na novějších verzích nález znovu ověřen nebyl.
- **Už nahlášeno?** Nehledáno zvlášť — jde o stejnou třídu nálezu jako F-011 (interní výjimka místo
  srozumitelné HTTP odpovědi), issue draft níže je samostatný.
- **Související:** [OQ-14](OPEN_QUESTIONS.md) (uzavřena tímto nálezem).

**Návrh textu issue** (odesílá autor, po vlastním zopakování):

> **A request without a CSRF token returns 500 instead of 419 (`/oauth/personal-access-tokens`, 6.7.14)**
>
> Steps: while logged in, `POST /oauth/personal-access-tokens` without a `_token` field or
> `X-CSRF-TOKEN` header.
>
> Actual: HTTP 500, `"message":"Internal Firefly III Exception: CSRF token mismatch."`. No token is
> created — the request is correctly rejected, just with the wrong status code and an exposed
> internal exception message instead of Laravel's usual 419.
>
> Expected: 419 (`TokenMismatchException`), as Laravel handles it by default, without an internal
> exception message.
>
> Not a security issue by itself — the request is rejected either way — but the 500/exception text is
> confusing and may be unintentional.

## Nálezy z fáze 7

### F-014 Filtry hledání „před“, „po“, „víc než“ a „méně než“ zahrnují hraniční hodnotu
- **Typ:** bug (rozpor s dokumentací, vstupní podmínka není jasně stanovená)
- **Severity:** nízká — výsledek je jen o jednu hraniční položku širší, než název filtru slibuje;
  žádná data se nemění.
- **Verze:** Firefly III 6.7.14 (`fireflyiii/core:version-6.7.14`), PostgreSQL 18
- **Kroky:**
  1. Vytvořit tři výdaje s datem `2025-03-09`, `2025-03-10` a `2025-03-11` a tři výdaje s částkou
     `1.99`, `2` a `2.01`.
  2. Zavolat `GET /api/v1/search/transactions?query=date_after:2025-03-10` a stejně
     `date_before:2025-03-10`, `amount_more:2` a `amount_less:2` (dotazy zúžené na vlastní data
     předponou popisu).
- **Očekáváno:** dokumentace ([Docs: hledání](https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/references/firefly-iii/search.md)) popisuje „before“ a „after“ u dat a
  „bigger than“ a „less than“ u částek. Takový popis se obvykle čte jako přísné porovnání, tedy bez
  hraniční hodnoty.
- **Skutečnost** (zachycená testem TC-HIS-11, `tests/api/history.api.spec.ts`):

  | Dotaz | Vrácené transakce |
  |---|---|
  | `date_after:2025-03-10` | 10. a 11. března |
  | `date_before:2025-03-10` | 9. a 10. března |
  | `amount_more:2` | částky `2` a `2.01` |
  | `amount_less:2` | částky `1.99` a `2` |

  Hodnota přesně na hranici je ve výsledku u všech čtyř filtrů. `amount_more:2.00` dopadne stejně
  jako `amount_more:2`.
- **Dopad:** kdo hledá „útraty po 10. březnu“, dostane i útraty z 10. března. Může jít o záměr
  (hranice včetně), ale dokumentace to neříká.
- **Rozhodnutí v testu:** TC-HIS-11 popisuje **skutečné chování** (hranice patří do výsledku), ne
  doporučené. Pokud se chování změní, test spadne a je třeba rozhodnout, jestli je změna úmyslná.
  Rozhodnutí o tom, co je správně, patří vlastníkům aplikace.
- **Ověřeno na nejnovější verzi:** ano. TC-HIS-11 prošel beze změny na 6.7.23 (nejnovější vydání k 2026-12-22, vyšlo 2026-12-21) i na 6.7.14, tedy chování je stejné.
- **Už nahlášeno?** Nehledáno zvlášť. Do projektu Firefly III nic odesláno nebylo.
- **Související:** [OQ-06](OPEN_QUESTIONS.md) (uzavřena tímto nálezem).

**Návrh textu issue** (odesílá autor, po vlastním zopakování):

> **Search filters `date_after`, `date_before`, `amount_more` and `amount_less` include the boundary value (6.7.14)**
>
> Steps: create transactions dated 2025-03-09, 2025-03-10 and 2025-03-11, then search
> `date_after:2025-03-10`. The same with `date_before:2025-03-10`, and with amounts 1.99, 2 and 2.01
> for `amount_more:2` and `amount_less:2`.
>
> Actual: the value on the boundary is part of every result (10 and 11 March; 9 and 10 March;
> 2 and 2.01; 1.99 and 2).
>
> Expected: the documentation describes "before", "after", "bigger than" and "less than", which reads
> as exclusive. Either the filters should exclude the boundary, or the documentation should say that
> the boundary is included.

### F-015 „Logout all other sessions“ v 6.7.14 ohlásí úspěch, ale ostatní relace zůstanou přihlášené
- **Typ:** bug
- **Severity:** střední. Kdo má ukradenou nebo cizí relaci uživatele, toho uživatel touto funkcí
  neodhlásí, přestože mu aplikace napíše, že se to stalo.
- **Verze:** Firefly III 6.7.14 (`fireflyiii/core:version-6.7.14`), PostgreSQL 18. **Opraveno v novější
  verzi, ověřeno na 6.7.23.** Changelog:
  [v6.7.16](https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.16) uvádí „Fixed session
  security issues“.
- **Kroky:**
  1. Přihlásit jednoho uživatele ve dvou oddělených prohlížečových relacích (relace 1 a 2).
  2. V relaci 1 otevřít `/profile`, zvolit „Logout all other sessions“, zadat aktuální heslo a odeslat.
  3. V relaci 2 otevřít `/accounts/asset`.
- **Očekáváno:** relace 2 už nemá přístup a aplikace ji přesměruje na `/login`.
- **Skutečnost (6.7.14):** relace 1 dostane hlášku „All your other sessions have been logged out.“,
  ale relace 2 dál otevře `/accounts/asset` i `/profile`. Zůstane přihlášená i po několika sekundách.
  Nové přihlášení stejným heslem také funguje, to je v pořádku.
- **Příčina** (z kódu kontejneru 6.7.14): `ProfileController` volá
  `Auth::logoutOtherDevices($request->input('password'))`, ale v `app/` ani `bootstrap/` není
  middleware `AuthenticateSession`, bez kterého ta funkce v Laravelu nemá na ostatní relace účinek.
- **Dopad:** uživatel, který má podezření na ukradenou relaci, nemá funkční způsob, jak ji ukončit.
- **Důkaz:** `tests/ui/lifecycle/sessions.ui.spec.ts`, TC-SEC-08. Test zachycuje známou chybu: druhá
  relace má po odhlášení ostatních relací dál přístup a zelený výsledek neznamená, že funkce ve 6.7.14
  funguje. Na 6.7.23 jsem tehdejší verzí testu, která očekávala, že druhá relace přístup ztratí,
  ověřil, že chování je opravené.
- **Související:** [OQ-09](OPEN_QUESTIONS.md) (REQ-SEC-07).
