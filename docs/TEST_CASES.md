# Testovací scénáře

Požadavky jsou v [REQUIREMENTS.md](REQUIREMENTS.md), vazby v [TRACEABILITY.md](TRACEABILITY.md).
Nejpodrobnější jsou scénáře pro API, protože se automatizují jako první (fáze 2).

## Jak číst tabulky

- **P** = priorita: V vysoká, S střední, N nízká (přebírá se z požadavku).
- **Vrstva:** API, UI, DB, E2E (napříč vrstvami), ručně.
- **Fáze:** kdy se scénář automatizuje (2 API, 3 UI, 4 DB a E2E, – neautomatizuje se).
- **Stav:**
  - `připraven` = očekávání je ověřené v aplikaci (ověřeno AI ve fázi 1A, důkaz vznikne až
    automatickým testem),
  - `ověřit` = očekávání stojí jen na dokumentaci nebo je neznámý přesný kód odpovědi; potvrdit při psaní testu,
  - `čeká OQ-xx` = očekávání se musí nejdřív rozhodnout ([OPEN_QUESTIONS.md](OPEN_QUESTIONS.md)),
  - `hotovo` = automatizováno.

## Společná pravidla pro API scénáře

- **Předpoklad:** běží prostředí, global setup vytvořil uživatele A (owner) a uživatele B, každému token,
  a zapnul webhooky. Registrace dalších uživatelů je po setupu zase zakázaná.
- **A a B jako uživatelé (oblast SEC):** A vlastní data testu, B se k nim zkouší dostat. B si vlastní
  data vytváří a maže stejně jako A.
- **Data:** test si je vytvoří sám, názvy začínají `qa-<runId>-`, po testu se smažou (účty, rozpočty,
  kategorie; smazání účtu smaže i jeho transakce). Pozor: účty nákladů a příjmů vznikají samy, také se mažou.
- **Účty A a B:** nové majetkové účty testu; „A se zůstatkem 100“ má počáteční zůstatek `100`
  s datem v minulosti.
- **Částky:** porovnávat v centech (celé číslo). API vrací text s různým počtem desetinných míst.
- **Chyby:** ověřovat kód odpovědi a **název chybného pole** v `errors`, ne text hlášky.
- **Hledání:** každý dotaz omezit na vlastní data (`description_starts:qa-<runId>`).
- **Duplicity:** při vytváření transakcí posílat `error_if_duplicate_hash: false`.
- **Úklid:** účty testu se hledají přes `/api/v1/autocomplete/accounts`, ne přes hledání účtů
  ([F-001](FINDINGS.md)).

| Operace | Volání | Úspěch |
|---|---|---|
| účet: vytvořit, číst, upravit, smazat | `POST/GET/PUT/DELETE /api/v1/accounts[/{id}]` | 200, smazání 204 |
| transakce účtu za období | `GET /api/v1/accounts/{id}/transactions?start&end` | 200 |
| transakce | `POST/PUT/DELETE /api/v1/transactions[/{id}]` | 200, smazání 204 |
| rozpočet a částka na období | `POST /api/v1/budgets`, `POST /api/v1/budgets/{id}/limits` | 200 |
| čerpání rozpočtu | `GET /api/v1/budgets/{id}?start&end` (pole `spent`, záporná částka) | 200 |
| hledání | `GET /api/v1/search/transactions?query=` | 200 |

## Smoke

| ID | Název | REQ | P | Vrstva | Fáze | Kroky | Očekávání | Stav |
|---|---|---|---|---|---|---|---|---|
| TC-SMK-01 | API /api/v1/about returns 200 and the pinned version | REQ-AUTH-03 | V | API | 0 | `GET /api/v1/about` s platným tokenem. | 200, `data.version` = verze v `docker-compose.yml`. | hotovo |
| TC-SMK-02 | API without a token returns 401 | REQ-AUTH-03 | V | API | 0 | `GET /api/v1/about` bez tokenu a cookies. | 401. | hotovo |
| TC-SMK-03 | Logged-in user sees the dashboard | REQ-AUTH-01 | V | UI | 0 | S uloženým přihlášením otevřít `/`. | Adresa `/`, titulek „What's playing?“, odkaz „Net worth“. | hotovo |
| TC-SMK-04 | Read-only DB user can read Firefly III data | – | – | DB | 0 | Jako `qa_readonly` vybrat účty testovacího uživatele. | Aspoň 1 účet. | hotovo |
| TC-SMK-05 | Read-only DB user cannot write | – | – | DB | 0 | Jako `qa_readonly` zkusit `INSERT` a `UPDATE` (`WHERE false`). | Oba skončí kódem `42501`. | hotovo |

TC-SMK-04 a 05 ověřují testovací prostředí, ne požadavek na aplikaci.

## DSH – dashboard (náš web, ne Firefly III)

Testují stránku v `site/`, kterou vytváří `scripts/build-dashboard.ts`. Spouštějí se zvlášť
(`npm run test:dashboard`), do výsledků na dashboardu ani do součtů v matici se nepočítají.

| ID | Název | Kroky | Očekávání | Stav |
|---|---|---|---|---|
| TC-DSH-01 | Key figures match data.json | Otevřít sestavený dashboard. | Čtyři hlavní čísla a jejich popisky se shodují s `data.json`; počet karet nálezů také. | hotovo |
| TC-DSH-02 | No accessibility violations | Nástroj axe zkontroluje stránku ve světlém i tmavém režimu, skutečnou i s vymyšlenou historií (grafy). | 0 porušení. | hotovo |
| TC-DSH-03 | Missing data shows empty states without console errors | Sestavit dashboard bez všech zdrojů a otevřít ho. | Srozumitelné prázdné stavy, žádná chyba v konzoli. | hotovo |
| TC-DSH-04 | Nothing overflows on a phone | Šířka 320 a 390 px, skutečná stránka i s vymyšlenou historií: otevřená tabulka a nápověda grafu. | Nic nepřetéká a stránka se neposouvá do stran. | hotovo |
| TC-DSH-05 | Theme follows the system and the choice is remembered | Tmavý systém; potom přepnout tlačítkem a načíst znovu. | Výchozí podle systému, volba vydrží po načtení. | hotovo |
| TC-DSH-06 | Full report is published only when it is safe | Sestavit z vymyšlených výsledků: zelený běh, spadlý, flaky, neproběhlý, očekávaný pád, spadlý setup, bez výsledků, zelený s tokenem, klíčem webhooku nebo chybou databáze v reportu. | Report je na webu jen u zeleného běhu s neškodným obsahem, jinak stránka s vysvětlením. | hotovo |
| TC-DSH-07 | Numbers and history come from the run results | Sestavit z vymyšlených výsledků a 30 starších běhů. | Počty po vrstvách a oblastech sedí, setup se nepočítá, historie má nejvýš 30 běhů. | hotovo |
| TC-DSH-08 | A failed history download stops the deployment | Server odpoví 404 a 500. | 404 = prázdná historie, 500 = chyba, CI pak nenasazuje. | hotovo |
| TC-DSH-09 | Pyramid goes from UI over database to API | Sestavit s 1 UI, 2 DB a 20 API testy. | Shora UI, Database, API s počty; pruhy vycentrované a dolů širší. | hotovo |
| TC-DSH-10 | Trend appears from three runs | Sestavit s 0, 2 a 3 běhy. | Do 3 běhů jen věta „Trend appears after 3 runs, now: N“ bez grafů a tabulky, od 3 běhů grafy. | hotovo |
| TC-DSH-11 | About the author shows the configured text and links | Otevřít dashboard. | Sekce před roadmapou s textem a odkazy ze `site-config.ts`; LinkedIn vede přesně na zakódovanou adresu. | hotovo |
| TC-DSH-12 | A finding is reported only with a link to the report | Sestavit s nálezem bez odkazu a s odkazem. | „Not reported yet“ bez odkazu, „Reported“ jako odkaz. | hotovo |
| TC-DSH-13 | Artifacts are uploaded only when they pass the content check | Spustit kontrolu nad zeleným, nezeleným a citlivým výstupem, nad chybějící složkou a nad `test-results/` (trace/screenshot/error-context.md) s čistým i citlivým obsahem. | Výstupy `report`, `dashboard` a `testResults` jsou správné, vynechaný artefakt se jen oznámí. | hotovo |
| TC-DSH-14 | CI log names failed and flaky tests without their details | Spustit malou sadu s vymyšlenou chybou a výstupem testu, s `CI` a bez něj, soubor, který nejde načíst, a (fáze 5a) test, co spadne poprvé a podruhé (na retry) projde. | S `CI` jen názvy spadlých a flaky testů a počty, žádný text chyby ani výstup; bez `CI` plný výpis. | hotovo |

## AUTH – přihlášení

| ID | Název | REQ | P | Vrstva | Fáze | Kroky | Očekávání | Stav |
|---|---|---|---|---|---|---|---|---|
| TC-AUTH-01 | API with an invalid token returns 401 | REQ-AUTH-03 | V | API | 2 | `GET /api/v1/accounts` s `Bearer abc.def.ghi`. | 401. | hotovo |
| TC-AUTH-02 | API without a token cannot create an account | REQ-AUTH-03 | V | API | 2 | `POST /api/v1/accounts` bez tokenu; potom s tokenem hledat účet podle názvu. | 401 a účet neexistuje. | hotovo |
| TC-AUTH-03 | Wrong password is rejected | REQ-AUTH-01 | V | UI | 3 | Přihlásit se špatným heslem. | Zůstane `/login` s chybovou hláškou. Běží v projektu `ui-auth-throttle` spolu s TC-AUTH-07 (viz tam). | hotovo |
| TC-AUTH-04 | Valid credentials log the user in | REQ-AUTH-01 | V | UI | 3 | V novém prohlížeči se přihlásit. | Zobrazí se dashboard. | hotovo |
| TC-AUTH-05 | Anonymous visitor is redirected to login | REQ-AUTH-02, REQ-SEC-05 | V | UI | 3 | Bez přihlášení otevřít `/accounts/asset`, `/budgets`, `/profile`. | Přesměrování na `/login`. | hotovo |
| TC-AUTH-06 | Protected page is not accessible after logout | REQ-AUTH-04 | V | UI | 3 | Přihlásit, „Logout“, otevřít `/accounts/asset`. | Přesměrování na `/login`. | hotovo |
| TC-AUTH-07 | Repeated failed logins are throttled | REQ-AUTH-05 | V | UI | 3 | Tři pokusy se špatným heslem. | Třetí pokus: stránka „500 Internal Server Error“ s textem „Too many login attempts.“ ([F-011](FINDINGS.md)). Běží v samostatném projektu `ui-auth-throttle`, který limit před testy i po nich vynuluje (`php artisan cache:clear`), protože blokuje přihlášení všem klientům z tohoto počítače. | hotovo |
| TC-AUTH-10 | Lockout triggers after exactly 2 failed attempts, not the configured 5 | REQ-AUTH-05 | V | UI | 3 | Dva pokusy se špatným heslem (oba musí ještě projít normálně), pak třetí pokus se správným heslem. | Druhý pokus: normální chybová hláška. Třetí pokus (se správným heslem): stránka 500 „Too many login attempts“ — přihlášení neproběhne ani se správným heslem ([F-012](FINDINGS.md)). | hotovo |
| TC-AUTH-08 | Registration rejects a password shorter than 16 characters | REQ-AUTH-06 | S | UI | 7 | Na běžící instanci se zavřenou registrací ji dočasně otevřít a zkusit heslo o 8 a o 15 znacích. Potom heslo o 16 znacích. | Kratší heslo: registrace neproběhne a uživatel nevznikne. 16 znaků projde. Registrace se zavře a uživatel se smaže. | hotovo |
| TC-AUTH-09 | Two-factor authentication can be enabled | REQ-AUTH-07 | N | UI | 7 | Nový jednorázový uživatel zapne 2FA (kód se spočítá z tajného klíče, `node:crypto`). Nové přihlášení bez kódu, se špatným a se správným kódem. | Bez kódu a se špatným kódem není přístup, se správným kódem je. Uživatel se smaže. | hotovo |

## ACC – účty

| ID | Název | REQ | P | Vrstva | Fáze | Kroky | Očekávání | Stav |
|---|---|---|---|---|---|---|---|---|
| TC-ACC-01 | Asset account without a name is rejected | REQ-ACC-01 | S | API | 2 | `POST` účet `type: asset`, `account_role: defaultAsset`, bez `name`. | 422, chyba u `name`. | hotovo |
| TC-ACC-02 | Duplicate asset account name is rejected | REQ-ACC-02 | S | API | 2 | Vytvořit účet, vytvořit druhý se stejným názvem. | 422, chyba u `name`. | hotovo |
| TC-ACC-03 | Invalid IBAN is rejected | REQ-ACC-03 | S | API | 2 | Účet s `iban: XX00`. | 422, chyba u `iban`. | hotovo |
| TC-ACC-04 | Duplicate IBAN is rejected | REQ-ACC-03 | S | API | 2 | Dva majetkové účty se stejným platným IBAN. IBAN vygenerovat pro každý běh (s kontrolními číslicemi). | Druhý: 422, chyba u `iban`. | hotovo |
| TC-ACC-05 | Expense and revenue account can share an IBAN | REQ-ACC-03 | S | API | 2 | Účet nákladů a účet příjmů se stejným IBAN. | Oba 200. | hotovo |
| TC-ACC-06 | Opening balance without a date is rejected | REQ-ACC-04 | S | API | 2 | Účet s `opening_balance: 5` bez data. | 422, chyba u `opening_balance_date`. | hotovo |
| TC-ACC-07 | Opening balance is the account balance | REQ-ACC-05 | V | API | 2 | Účet se zůstatkem `100` a datem v minulosti. | `current_balance` = 100,00. | hotovo |
| TC-ACC-08 | Balance before the opening date is zero | REQ-ACC-05 | V | API | 2 | Jako TC-ACC-07, číst zůstatek s parametrem `date`: den před počátečním datem a v den počátečního data. | Před datem 0,00, v den data 100,00. | hotovo |
| TC-ACC-09 | Account can be renamed | REQ-ACC-06 | S | API | 2 | `PUT` nový název, potom `GET`. | 200, nový název. | hotovo |
| TC-ACC-10 | Deleting an account removes its transactions and restores the other balance | REQ-ACC-07 | V | API | 2 | Převod 20 z A (100) na B (0), smazat A. | 204; B = 0,00; transakce vrací 404. | hotovo |
| TC-ACC-11 | Transactions can be moved when an account is deleted | REQ-ACC-08 | S | UI | 3b | Smazat účet s transakcemi, vybrat cílový účet. | Transakce jsou na cílovém účtu, zůstatek sedí. | hotovo |
| TC-ACC-12 | New destination name creates an expense account | REQ-ACC-09 | N | API | 2 | Výdaj s novým `destination_name`. | Existuje účet nákladů s tímto názvem. | hotovo |
| TC-ACC-13 | Asset account with an opening balance can be created in the UI | REQ-ACC-05 | V | UI | 3 | Ve formuláři „New asset account“ vyplnit název a počáteční zůstatek s datem, odeslat. | Hláška o úspěchu; účet přes API má zadaný zůstatek. | hotovo |

## TRX – výdaje a příjmy

| ID | Název | REQ | P | Vrstva | Fáze | Kroky | Očekávání | Stav |
|---|---|---|---|---|---|---|---|---|
| TC-TRX-01 | Withdrawal decreases the source balance | REQ-TRX-01 | V | API | 2 | A (100), výdaj `30.25`. | A = 69,75. | hotovo |
| TC-TRX-02 | Deposit increases the destination balance | REQ-TRX-02 | V | API | 2 | A (100), příjem `10`. | A = 110,00. | hotovo |
| TC-TRX-03 | Invalid withdrawal amount is rejected | REQ-TRX-03 | V | API | 2 | Datová sada: `0`, `-5`, `abc`, prázdná. Pro každou výdaj z A. | 422, chyba u `transactions.0.amount`; A beze změny. | hotovo |
| TC-TRX-04 | Withdrawal without a description is rejected | REQ-TRX-04 | S | API | 2 | Prázdné `description`. | 422, chyba u `transactions.0.description`. | hotovo |
| TC-TRX-05 | Withdrawal without a date is rejected | REQ-TRX-04 | S | API | 2 | Prázdné `date`. | 422, chyba u `transactions.0.date`. | hotovo |
| TC-TRX-06 | Smallest amount 0.01 changes the balance exactly | REQ-TRX-05 | V | API | 2 | A (100), výdaj `0.01`. | A = 99,99. | hotovo |
| TC-TRX-07 | Editing the amount recalculates the balance | REQ-TRX-06 | V | API | 2 | A (100), výdaj `30.25`, upravit na `40`. | A = 60,00. | hotovo |
| TC-TRX-08 | Deleting a withdrawal restores the balance | REQ-TRX-07 | V | API | 2 | A (100), výdaj `30.25`, smazat. | 204, A = 100,00. | hotovo |
| TC-TRX-09 | Future withdrawal does not change the current balance | REQ-TRX-08 | S | API | 2 | A (100), výdaj s datem za 6 měsíců. | 200, `current_balance` = 100,00. | hotovo |
| TC-TRX-10 | Split withdrawal with two source accounts is rejected | REQ-TRX-09 | N | API | 2 | Dělený výdaj, části mají různý zdrojový účet. | 422, chyba u `transactions.0.source_id`; oba zůstatky beze změny. | hotovo |
| TC-TRX-11 | Amount below one cent is saved exactly | REQ-TRX-03 | V | API | 2 | Z účtu A (100) uložit 10 výdajů po `0.001`. | Každá odpověď uvádí uloženou částku přesně `0.001`; po 10 výdajích A = 99,99. | hotovo |
| TC-TRX-12 | Amount limit | REQ-TRX-03 | V | API | 2 | Hodnota cent pod hranicí (`10019092019.99`) a datová sada od hranice výš: `10019092020`, `999999999999.99`, `9999999999999999.99`, `99999999999999999999.99`. | Pod hranicí uložena přesně (v centech). Od hranice 422 u `transactions.0.amount` a zůstatek beze změny. Hranice je v `src/data/amount-limit.ts` ([F-003](FINDINGS.md)). | hotovo |
| TC-TRX-13 | Negative amount typed in the withdrawal form | REQ-TRX-03 | V | UI | 3 | Do pole částky zadat `-5`, odeslat; zkontrolovat hlášku a uloženou částku přes API. | Formulář odstraní znaménko minus za psaní, uloží kladnou částku `5.00` — záměrné chování pole, ne chyba ([F-010](FINDINGS.md), OQ-10 uzavřena). | hotovo |
| TC-TRX-14 | Every transaction is balanced in the database | REQ-TRX-01, REQ-TRX-02 | V | DB | 4 | Vytvořit výdaj a převod přes API, sečíst obě strany každého vlastního journalu (SQL, `GROUP BY transaction_journal_id`, scope podle `description` prefixu testu, ne jen podle uživatele — testy běží paralelně, viz CLAUDE.md). | Součet obou stran vlastních transakcí je 0 pro každý journal. | hotovo |
| TC-TRX-15 | Withdrawal created in the UI matches API and database | REQ-TRX-01 | V | E2E | 4 | Vytvořit výdaj v UI, přečíst přes API (částka, popis, zůstatek) a SQL (obě strany journalu sečtou na 0). | Stejná částka, účty a popis; zůstatek sedí; databáze souhlasí. | hotovo |
| TC-TRX-16 | Withdrawal created in the UI decreases the source balance | REQ-TRX-01 | V | UI | 3 | Ve formuláři „New withdrawal“ vybrat zdrojový účet, zadat popis, cíl a částku, odeslat. | Hláška o úspěchu; zůstatek zdroje přes API klesl přesně o částku. | hotovo |
| TC-TRX-17 | Transaction deleted in the UI disappears from the API and the database | REQ-TRX-07 | V | E2E | 4 | Vytvořit výdaj přes API, smazat ho přes `/transactions/delete/{id}` → tlačítko „Delete permanently“ (ověřeno živě), ověřit přes API (404) a SQL (`deleted_at` vyplněné u `transaction_journals` i `transactions`). | API vrací 404; `deleted_at` vyplněné na obou tabulkách; zůstatek zdrojového účtu se vrátil na hodnotu před transakcí. | hotovo |
| TC-TRX-18 | Account balance from the API matches the sum of its own transactions in the database | REQ-TRX-01, REQ-TRX-02 | V | DB | 4 | Pro vlastní účet přečíst `current_balance` přes API a nezávisle spočítat `SUM(transactions.amount)` přes SQL (`account_id = ID`, jen `deleted_at IS NULL`). Počáteční zůstatek je v Firefly III normální transakce proti skryté „Initial balance account“, takže je v tomto součtu automaticky zahrnutý, žádná zvláštní logika není potřeba (ověřeno živě). | Obě hodnoty se shodují (v centech, ne přes float). | hotovo |

## TRF – převody

| ID | Název | REQ | P | Vrstva | Fáze | Kroky | Očekávání | Stav |
|---|---|---|---|---|---|---|---|---|
| TC-TRF-01 | Transfer moves the same amount between two accounts | REQ-TRF-01 | V | API | 2 | A (100), B (0), převod `20`. | A = 80,00, B = 20,00. | hotovo |
| TC-TRF-02 | Transfer to an expense account is rejected | REQ-TRF-02 | V | API | 2 | Převod z A na účet nákladů. | 422, chyba u `transactions.0.destination_id`. | hotovo |
| TC-TRF-03 | Transfer with zero or negative amount is rejected | REQ-TRF-04 | V | API | 2 | Datová sada: `0`, `-5`. | 422, chyba u `transactions.0.amount`; zůstatky beze změny. | hotovo |
| TC-TRF-04 | Transfer to the same account is rejected | REQ-TRF-03 | V | API | 2 | Zdroj i cíl A. | 422, chyba u `transactions.0.destination_id`; A beze změny. | hotovo |
| TC-TRF-05 | Editing a transfer recalculates both balances | REQ-TRF-05 | V | API | 2 | Převod `20`, upravit na `50`. | A = 50,00, B = 50,00. | hotovo |
| TC-TRF-06 | Deleting a transfer restores both balances | REQ-TRF-05 | V | API | 2 | Převod `20`, smazat. | 204, A = 100,00, B = 0,00. | hotovo |
| TC-TRF-07 | Split transfer with different accounts is rejected | REQ-TRF-06 | N | API | 2 | Dělený převod; datová sada: druhá část má jiný zdrojový, nebo jiný cílový účet. | 422, chyba u účtu, který se liší; zůstatky beze změny. | hotovo |
| TC-TRF-08 | Transfer created in the UI matches API and database | REQ-TRF-01 | V | E2E | 4 | Převod v UI, ověřit oba zůstatky přes API a obě strany journalu přes SQL. | Stejná částka na obou stranách, součet 0. | hotovo |
| TC-TRF-09 | Transfer created in the UI moves the amount between two accounts | REQ-TRF-01 | V | UI | 3 | Ve formuláři „New transfer“ vybrat zdrojový a cílový účet (oba vlastní), zadat částku, odeslat. | Hláška o úspěchu; přes API zdroj klesl a cíl stoupl o stejnou částku. | hotovo |

## BUD – rozpočty

| ID | Název | REQ | P | Vrstva | Fáze | Kroky | Očekávání | Stav |
|---|---|---|---|---|---|---|---|---|
| TC-BUD-01 | Budget without a name is rejected | REQ-BUD-01 | S | API | 2 | `POST` rozpočet bez `name`. | 422, chyba u `name`. | hotovo |
| TC-BUD-02 | Duplicate budget name is rejected | REQ-BUD-01 | S | API | 2 | Dva rozpočty se stejným názvem. | Druhý: 422, chyba u `name`. | hotovo |
| TC-BUD-03 | Budget limit of zero or less is rejected | REQ-BUD-02 | V | API | 2 | Datová sada: `0`, `-1`. | 422, chyba u `amount`. | hotovo |
| TC-BUD-04 | Positive budget limit can be set | REQ-BUD-02 | V | API | 2 | Částka `100` na aktuální měsíc. | 200. | hotovo |
| TC-BUD-05 | Withdrawal in the period increases spent | REQ-BUD-03 | V | API | 2 | Výdaj `25` s rozpočtem, datum v období. | Čerpání 25,00 (`spent` = −25,00). | hotovo |
| TC-BUD-06 | Withdrawal outside the period does not change spent | REQ-BUD-04 | V | API | 2 | Výdaj s rozpočtem, datum mimo období (ne krajní den). | Čerpání beze změny. | hotovo |
| TC-BUD-07 | Deposit is not assigned to a budget | REQ-BUD-05 | S | API | 2 | Příjem s `budget_id`. | 200, `budget_id` prázdné, čerpání beze změny. | hotovo |
| TC-BUD-08 | Overspending withdrawal is saved | REQ-BUD-06 | S | API | 2 | Částka `100`, výdaj `200`. | 200, čerpání 200,00. | hotovo |
| TC-BUD-09 | Deleting a withdrawal lowers spent | REQ-BUD-07 | V | API | 2 | Výdaje `25` a `10`, smazat `25`. | Čerpání 10,00. | hotovo |
| TC-BUD-10 | Foreign amount is not counted in the budget | REQ-BUD-08 | N | API | 2 | Výdaj v EUR s cizí částkou, rozpočet v cizí měně. | Čerpání v cizí měně 0. | hotovo |

## HIS – historie a vyhledávání

| ID | Název | REQ | P | Vrstva | Fáze | Kroky | Očekávání | Stav |
|---|---|---|---|---|---|---|---|---|
| TC-HIS-01 | Account history includes the first and last day of the period | REQ-HIS-01 | V | API | 2 | Výdaje: den před, první den 00:00, poslední den 23:59, den po. Výpis za období. | Jen dva krajní dny uvnitř období. Časy posílat s časovým posunem Europe/Prague. | hotovo |
| TC-HIS-02 | Period ending before it starts is rejected | REQ-HIS-02 | N | API | 2 | `end` dřívější než `start`. | 422. | hotovo |
| TC-HIS-03 | Search finds a transaction by its description | REQ-HIS-03 | S | API | 2 | Dva výdaje, hledat jedinečnou část popisu jednoho. | Jen hledaný. | hotovo |
| TC-HIS-04 | date_on returns only that day | REQ-HIS-04 | V | API | 2 | Výdaje ve třech dnech, `date_on` prostřední. | Jen prostřední. | hotovo |
| TC-HIS-05 | date_after and date_before select a range | REQ-HIS-04 | V | API | 2 | Výdaje zřetelně uvnitř a vně rozsahu (ne na hranici). | Jen vnitřní. | hotovo |
| TC-HIS-06 | amount returns the exact amount | REQ-HIS-05 | S | API | 2 | Částky 1, 2, 3, `amount:2`. | Jen 2. | hotovo |
| TC-HIS-07 | amount_more and amount_less filter by amount | REQ-HIS-05 | S | API | 2 | Částky 10, 20, 30; `amount_more:25`, `amount_less:15`. | 30; 10. | hotovo |
| TC-HIS-08 | category_is returns only that category | REQ-HIS-06 | S | API | 2 | Dva výdaje, jeden s kategorií testu. | Jen ten s kategorií. | hotovo |
| TC-HIS-09 | Several conditions are combined with AND | REQ-HIS-07 | S | API | 2 | Kategorie + částka, data splňující jen jednu podmínku i obě. | Jen splňující obě. | hotovo |
| TC-HIS-10 | Search without a match returns an empty result | REQ-HIS-08 | N | API | 2 | Neexistující popis. | 200, prázdný seznam. | hotovo |
| TC-HIS-11 | Boundary values of date and amount filters belong to the result | REQ-HIS-04, REQ-HIS-05 | V | API | 2 | Hodnota těsně pod, přesně na a těsně nad hranicí `date_before`, `date_after`, `amount_more`, `amount_less`. | Hranice patří do výsledku (skutečné chování, rozpor s dokumentací: F-014). | hotovo |
| TC-HIS-12 | Search in the UI finds a transaction by its description | REQ-HIS-03 | S | UI | 3 | Dva výdaje s různým popisem (vytvořeny přes API), otevřít `/search` s jedinečnou částí popisu jednoho. | Ve výsledcích je jen hledaná transakce. | hotovo |

## SEC – oprávnění a bezpečnost

| ID | Název | REQ | P | Vrstva | Fáze | Kroky | Očekávání | Stav |
|---|---|---|---|---|---|---|---|---|
| TC-SEC-01 | Another user cannot read my account | REQ-SEC-01 | V | API | 2 | Uživatel B s vlastním tokenem čte účet uživatele A podle ID. | 404, žádná data A. | hotovo |
| TC-SEC-02 | Another user cannot change or delete my account | REQ-SEC-01 | V | API | 2 | Uživatel B zkusí `PUT` a `DELETE` na účet A. | 404, účet A beze změny. | hotovo |
| TC-SEC-03 | Registration is closed after the first user | REQ-SEC-02 | V | UI | 3 | Bez přihlášení otevřít `/register`. | Registrační formulář se neukáže, hláška o nedostupné registraci. | hotovo |
| TC-SEC-04 | Owner can enable registration | REQ-SEC-03 | S | UI | 3b | První uživatel povolí registraci v nastavení, ověřit, vrátit zpět. | `/register` ukáže formulář. Mění nastavení pro všechny, pouštět odděleně. | hotovo |
| TC-SEC-05 | Password reset does not reveal whether an account exists | REQ-SEC-04 | S | UI | 3b | Obnova hesla s existujícím a neexistujícím e-mailem. | Stejná odpověď. | hotovo |
| TC-SEC-06 | Guest pages show no personal data | REQ-SEC-05 | V | UI | 3b | Bez přihlášení projít přihlášení a obnovu hesla. | Žádný e-mail, účet ani částka uživatele. | hotovo |
| TC-SEC-07 | Form request without a CSRF token is rejected | REQ-SEC-06 | V | UI | 3b | S přihlašovací cookie poslat formulářový požadavek bez `_token`. | Odmítnuto (500 „CSRF token mismatch“, ne čistě 419/422 – OQ-14), data beze změny. | hotovo |
| TC-SEC-08 | User can log out all other sessions | REQ-SEC-07 | N | UI | 7 | Jednorázový uživatel C má dvě relace. Obě mají přístup. V první „Logout all other sessions“. | První relace hlásí úspěch a má přístup dál, druhá už přístup nemá. **Ve verzi 6.7.14 selhává** (F-015), test je označen jako očekávané selhání. | hotovo |

| TC-SEC-09 | Another user cannot read my object | REQ-SEC-01 | V | API | 2 | Datová sada 20 typů ([owned-resources.ts](../src/data/owned-resources.ts)): A vytvoří objekt, B čte jeho adresu i podřízené adresy. Nejdřív totéž přečte A (musí dostat 200). | 404 (webhook a skupina uživatele 401), v odpovědi žádný text z dat A. | hotovo |
| TC-SEC-10 | Another user cannot change my object | REQ-SEC-01 | V | API | 2 | Typy, které jdou měnit: B pošle `PUT`, nahrání souboru, spuštění pravidla nebo webhooku. Potom stejné požadavky pošle A (kromě sdílené skupiny uživatele). | B: 404 / 401. Po každém pokusu jsou data A (i zůstatek a soubor) beze změny. A uspěje. | hotovo |
| TC-SEC-11 | Another user cannot delete my object | REQ-SEC-01 | V | API | 2 | Typy, které jdou mazat: B pošle `DELETE`, potom A. | B: 404 / 401 a data beze změny. A: 204. | hotovo |
| TC-SEC-12 | Lists of another user contain none of my data | REQ-SEC-01 | V | API | 2 | A vytvoří po jednom objektu od každého typu, B projde seznamy. A musí svá data v každém seznamu najít. | V seznamech B nic z A. | hotovo |
| TC-SEC-13 | Search of another user finds none of my data | REQ-SEC-01 | V | API | 2 | Hledání podle popisu, ID účtu a transakce, kategorie, rozpočtu, štítku a názvu účtu. | B: prázdný výsledek. A: najde. | hotovo |
| TC-SEC-14 | Autocomplete of another user suggests none of my data | REQ-SEC-01 | V | API | 2 | Našeptávače s prefixem dat A. | B: `[]`. A: najde. | hotovo |
| TC-SEC-15 | Reports and exports of another user contain none of my data | REQ-SEC-01 | V | API | 2 | Přehledy výdajů s ID účtu A, grafy a CSV exporty. | V odpovědi B nic z A ([OQ-12](OPEN_QUESTIONS.md)). | hotovo |
| TC-SEC-16 | Naming my user group in a request does not open my data | REQ-SEC-01 | V | API | 2 | B přidá `user_group_id` skupiny A k seznamům, hledání a účtu A. | 401, nebo se parametr ignoruje; nic z A. Účet A: 404. | hotovo |
| TC-SEC-17 | Another user cannot use my account | REQ-SEC-01 | V | API | 2 | Datová sada: výdaj z účtu A a na účet A, příjem na účet A, převod z účtu A a na účet A, přesun vlastní transakce na účet A. | 422 u pole s účtem A; zůstatek a transakce A beze změny. | hotovo |
| TC-SEC-18 | Another user cannot connect own data to mine | REQ-SEC-01 | V | API | 2 | Datová sada: transakce s rozpočtem, kategorií a účtem za služby A, pokladnička a opakovaná platba na účtu A, příloha, vazba transakcí, pravidlo ve skupině A, účet ve skupině A, předplatné A. | 422 a u A nic nepřibylo; pole `subscription_id` se tiše ignoruje. | hotovo |
| TC-SEC-19 | Another user cannot move transactions in bulk | REQ-SEC-01 | V | API | 2 | Hromadná úprava z účtu A na účet B a obráceně. | 422, oba zůstatky beze změny. | hotovo |
| TC-SEC-20 | Extra owner fields in a new object do not give it away | REQ-SEC-01 | V | API | 2 | B vytváří objekty a přidává `user_id`, `user_group_id` uživatele A (v těle i v adrese). | Objekt patří B, A ho nevidí. U transakce cizí `user_group_id` vrací 401. | hotovo |
| TC-SEC-21 | Extra owner fields in a change do not give the object away | REQ-SEC-01 | V | API | 2 | Totéž při úpravě vlastního objektu B. | Změna se uloží, vlastník zůstává B. U transakce se cizí skupina při úpravě ignoruje. | hotovo |
| TC-SEC-22 | A regular user cannot administer the installation | REQ-SEC-09 | V | API | 2 | B zkusí vypsat, číst, blokovat a smazat uživatele, udělat ze sebe ownera, založit uživatele a zapnout registraci. | 401; uživatelé i nastavení beze změny. | hotovo |
| TC-SEC-23 | A damaged or forged token is rejected | REQ-AUTH-03 | V | API | 2 | Datová sada: náhodný text, prázdný, uříznutý, změněný podpis, přepsané číslo uživatele, nepodepsaný (`alg: none`). | 401. | hotovo |
| TC-SEC-24 | A revoked token stops working | REQ-SEC-08 | V | API | 2 | B založí token, ověří ho, zruší (stejným požadavkem jako stránka profilu) a použije znovu. | Zrušení 204, potom 401; jiný token B funguje. | hotovo |
| TC-SEC-25 | Another user cannot revoke my token | REQ-SEC-01 | V | API | 2 | A založí token, B ho zkusí zrušit. | 404 a token funguje. | hotovo |
| TC-SEC-26 | An error answer reveals no internal details | REQ-SEC-10 | S | API | 2 | Datová sada chyb 401, 404, 405, 406, 422 a dvou vyvolaných 500 (F-006, F-007). | Očekávaný kód; v těle žádný zásobník volání, cesta k souboru ani SQL. Platí jen pro uvedené případy. | hotovo |
| TC-SEC-29 | Another user's account list in the UI contains none of my data | REQ-SEC-01 | V | UI | 3 | A vytvoří účet (přes API), B otevře `/accounts/asset`. Nejdřív totéž ověří A (musí účet vidět). | V seznamu B se název účtu A neobjeví. | hotovo |
| TC-SEC-30 | Direct URL to my account shows "not found" to another user | REQ-SEC-01 | V | UI | 3 | A vytvoří účet (přes API), B otevře `/accounts/show/{id}` s ID účtu A. Nejdřív totéž ověří A (musí účet vidět). | Stránka „404 Page not found“, žádná data A. | hotovo |

Poznámka k TC-SEC-08: test ověřuje správné chování a ve 6.7.14 je to očekávané selhání (`test.fail`), protože funkce ohlásí úspěch, ale druhou relaci neodhlásí ([F-015](FINDINGS.md), opraveno v novější verzi, ověřeno na 6.7.23). Stav `hotovo` znamená, že test je napsaný a v CI běží, ne že funkce ve 6.7.14 funguje.
