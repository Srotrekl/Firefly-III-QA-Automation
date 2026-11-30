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

- **Předpoklad:** běží prostředí, global setup vytvořil uživatele a token.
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

## AUTH – přihlášení

| ID | Název | REQ | P | Vrstva | Fáze | Kroky | Očekávání | Stav |
|---|---|---|---|---|---|---|---|---|
| TC-AUTH-01 | API with an invalid token returns 401 | REQ-AUTH-03 | V | API | 2 | `GET /api/v1/accounts` s `Bearer abc.def.ghi`. | 401. | připraven |
| TC-AUTH-02 | API without a token cannot create an account | REQ-AUTH-03 | V | API | 2 | `POST /api/v1/accounts` bez tokenu; potom s tokenem hledat účet podle názvu. | 401 a účet neexistuje. | připraven |
| TC-AUTH-03 | Wrong password is rejected | REQ-AUTH-01 | V | UI | 3 | Přihlásit se špatným heslem. | Zůstane `/login` s chybovou hláškou. | připraven |
| TC-AUTH-04 | Valid credentials log the user in | REQ-AUTH-01 | V | UI | 3 | V novém prohlížeči se přihlásit. | Zobrazí se dashboard. | připraven |
| TC-AUTH-05 | Anonymous visitor is redirected to login | REQ-AUTH-02, REQ-SEC-05 | V | UI | 3 | Bez přihlášení otevřít `/accounts/asset`, `/budgets`, `/profile`. | Přesměrování na `/login`. | připraven |
| TC-AUTH-06 | Protected page is not accessible after logout | REQ-AUTH-04 | V | UI | 3 | Přihlásit, „Logout“, otevřít `/accounts/asset`. | Přesměrování na `/login`. | připraven |
| TC-AUTH-07 | Repeated failed logins are throttled | REQ-AUTH-05 | V | UI | 3 | Opakovaně špatné heslo. | Hláška „Too many login attempts“. Pouštět odděleně, blokuje ostatní přihlášení. | čeká OQ-08 |
| TC-AUTH-08 | Registration rejects a password shorter than 16 characters | REQ-AUTH-06 | S | ručně | – | Na prázdné databázi registrovat s heslem o 8 znacích. | Registrace neproběhne, hláška o délce. | připraven |
| TC-AUTH-09 | Two-factor authentication can be enabled | REQ-AUTH-07 | N | ručně | – | V profilu zapnout 2FA a potvrdit kód. | Přihlášení pak vyžaduje kód. | ověřit |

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
| TC-ACC-11 | Transactions can be moved when an account is deleted | REQ-ACC-08 | S | UI | 3 | Smazat účet s transakcemi, vybrat cílový účet. | Transakce jsou na cílovém účtu, zůstatek sedí. | ověřit |
| TC-ACC-12 | New destination name creates an expense account | REQ-ACC-09 | N | API | 2 | Výdaj s novým `destination_name`. | Existuje účet nákladů s tímto názvem. | hotovo |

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
| TC-TRX-11 | Amount below one cent is refused or saved exactly | REQ-TRX-03 | V | API | 2 | Z účtu A (100) uložit 10 výdajů po `0.001`. | Přijatelné: pokaždé 422 u `transactions.0.amount` (A = 100,00), nebo pokaždé uloženo přesně `0.001` (A = 99,99). Chyba: 500 nebo jiná uložená částka. | hotovo |
| TC-TRX-12 | Very large amount is refused or saved exactly | REQ-TRX-03 | V | API | 2 | Datová sada: `10019092019.99`, `10019092020`, `999999999999.99`, `9999999999999999.99`, `99999999999999999999.99`. | Přijatelné: 422 u `transactions.0.amount`, nebo uložená přesně stejná částka (porovnání v centech). Chyba: 500 nebo jiná uložená částka. | hotovo |
| TC-TRX-13 | Negative amount typed in the withdrawal form | REQ-TRX-03 | V | UI | 3 | Do pole částky zadat `-5`, odeslat; zkontrolovat pole, hlášku a uloženou částku. | Záporná částka se neuloží; zjistit, jestli ji formulář bez upozornění změní na kladnou. | čeká OQ-10 |
| TC-TRX-14 | Every transaction is balanced in the database | REQ-TRX-01, REQ-TRX-02 | V | DB | 4 | Pro vlastní transakce sečíst obě strany (SQL). | Součet je 0. | ověřit |
| TC-TRX-15 | Withdrawal created in the UI matches API and database | REQ-TRX-01 | V | E2E | 4 | Vytvořit výdaj v UI, přečíst přes API a SQL. | Stejná částka, účty a popis; zůstatek sedí. | ověřit |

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
| TC-TRF-08 | Transfer created in the UI matches API and database | REQ-TRF-01 | V | E2E | 4 | Převod v UI, ověřit oba zůstatky přes API a řádky přes SQL. | Stejná částka na obou stranách, součet 0. | ověřit |

## BUD – rozpočty

| ID | Název | REQ | P | Vrstva | Fáze | Kroky | Očekávání | Stav |
|---|---|---|---|---|---|---|---|---|
| TC-BUD-01 | Budget without a name is rejected | REQ-BUD-01 | S | API | 2 | `POST` rozpočet bez `name`. | 422, chyba u `name`. | připraven |
| TC-BUD-02 | Duplicate budget name is rejected | REQ-BUD-01 | S | API | 2 | Dva rozpočty se stejným názvem. | Druhý: 422, chyba u `name`. | připraven |
| TC-BUD-03 | Budget limit of zero or less is rejected | REQ-BUD-02 | V | API | 2 | Datová sada: `0`, `-1`. | 422, chyba u `amount`. | připraven |
| TC-BUD-04 | Positive budget limit can be set | REQ-BUD-02 | V | API | 2 | Částka `100` na aktuální měsíc. | 200. | připraven |
| TC-BUD-05 | Withdrawal in the period increases spent | REQ-BUD-03 | V | API | 2 | Výdaj `25` s rozpočtem, datum v období. | Čerpání 25,00 (`spent` = −25,00). | připraven |
| TC-BUD-06 | Withdrawal outside the period does not change spent | REQ-BUD-04 | V | API | 2 | Výdaj s rozpočtem, datum mimo období (ne krajní den). | Čerpání beze změny. | připraven |
| TC-BUD-07 | Deposit is not assigned to a budget | REQ-BUD-05 | S | API | 2 | Příjem s `budget_id`. | 200, `budget_id` prázdné, čerpání beze změny. | připraven |
| TC-BUD-08 | Overspending withdrawal is saved | REQ-BUD-06 | S | API | 2 | Částka `100`, výdaj `200`. | 200, čerpání 200,00. | připraven |
| TC-BUD-09 | Deleting a withdrawal lowers spent | REQ-BUD-07 | V | API | 2 | Výdaje `25` a `10`, smazat `25`. | Čerpání 10,00. | připraven |
| TC-BUD-10 | Foreign amount is not counted in the budget | REQ-BUD-08 | N | API | 2 | Výdaj v EUR s cizí částkou, rozpočet v cizí měně. | Čerpání v cizí měně 0. | ověřit |

## HIS – historie a vyhledávání

| ID | Název | REQ | P | Vrstva | Fáze | Kroky | Očekávání | Stav |
|---|---|---|---|---|---|---|---|---|
| TC-HIS-01 | Account history includes the first and last day of the period | REQ-HIS-01 | V | API | 2 | Výdaje: den před, první den 00:00, poslední den 23:59, den po. Výpis za období. | Jen dva krajní dny uvnitř období. Časy posílat s časovým posunem Europe/Prague. | připraven |
| TC-HIS-02 | Period ending before it starts is rejected | REQ-HIS-02 | N | API | 2 | `end` dřívější než `start`. | 422. | připraven |
| TC-HIS-03 | Search finds a transaction by its description | REQ-HIS-03 | S | API | 2 | Dva výdaje, hledat jedinečnou část popisu jednoho. | Jen hledaný. | připraven |
| TC-HIS-04 | date_on returns only that day | REQ-HIS-04 | V | API | 2 | Výdaje ve třech dnech, `date_on` prostřední. | Jen prostřední. | připraven |
| TC-HIS-05 | date_after and date_before select a range | REQ-HIS-04 | V | API | 2 | Výdaje zřetelně uvnitř a vně rozsahu (ne na hranici). | Jen vnitřní. | připraven |
| TC-HIS-06 | amount returns the exact amount | REQ-HIS-05 | S | API | 2 | Částky 1, 2, 3, `amount:2`. | Jen 2. | připraven |
| TC-HIS-07 | amount_more and amount_less filter by amount | REQ-HIS-05 | S | API | 2 | Částky 10, 20, 30; `amount_more:25`, `amount_less:15`. | 30; 10. | připraven |
| TC-HIS-08 | category_is returns only that category | REQ-HIS-06 | S | API | 2 | Dva výdaje, jeden s kategorií testu. | Jen ten s kategorií. | připraven |
| TC-HIS-09 | Several conditions are combined with AND | REQ-HIS-07 | S | API | 2 | Kategorie + částka, data splňující jen jednu podmínku i obě. | Jen splňující obě. | připraven |
| TC-HIS-10 | Search without a match returns an empty result | REQ-HIS-08 | N | API | 2 | Neexistující popis. | 200, prázdný seznam. | připraven |
| TC-HIS-11 | Boundary values of date and amount filters | REQ-HIS-04, REQ-HIS-05 | V | API | 2 | Hodnota přesně na hranici `date_before`, `date_after`, `amount_more`, `amount_less`. | Rozhodnout, jestli patří do výsledku. | čeká OQ-06 |

## SEC – oprávnění a bezpečnost

| ID | Název | REQ | P | Vrstva | Fáze | Kroky | Očekávání | Stav |
|---|---|---|---|---|---|---|---|---|
| TC-SEC-01 | Another user cannot read my account | REQ-SEC-01 | V | API | 2 | Uživatel B s vlastním tokenem čte účet uživatele A podle ID. | 404, žádná data A. | čeká OQ-01 |
| TC-SEC-02 | Another user cannot change or delete my account | REQ-SEC-01 | V | API | 2 | Uživatel B zkusí `PUT` a `DELETE` na účet A. | 404, účet A beze změny. | čeká OQ-01 |
| TC-SEC-03 | Registration is closed after the first user | REQ-SEC-02 | V | UI | 3 | Bez přihlášení otevřít `/register`. | Registrační formulář se neukáže, hláška o nedostupné registraci. | připraven |
| TC-SEC-04 | Owner can enable registration | REQ-SEC-03 | S | UI | 3 | První uživatel povolí registraci v nastavení, ověřit, vrátit zpět. | `/register` ukáže formulář. Mění nastavení pro všechny, pouštět odděleně. | čeká OQ-01 |
| TC-SEC-05 | Password reset does not reveal whether an account exists | REQ-SEC-04 | S | UI | 3 | Obnova hesla s existujícím a neexistujícím e-mailem. | Stejná odpověď. | ověřit |
| TC-SEC-06 | Guest pages show no personal data | REQ-SEC-05 | V | UI | 3 | Bez přihlášení projít přihlášení a obnovu hesla. | Žádný e-mail, účet ani částka uživatele. | ověřit |
| TC-SEC-07 | Form request without a CSRF token is rejected | REQ-SEC-06 | V | UI | 3 | S přihlašovací cookie poslat formulářový požadavek bez `_token`. | Odmítnuto, data beze změny (přesný kód ověřit). | ověřit |
| TC-SEC-08 | User can log out all other sessions | REQ-SEC-07 | N | UI | 3 | Dvě přihlášení, v prvním „Logout all other sessions“. | Druhé už nemá přístup. Zneplatní uložené přihlášení testů, pouštět odděleně. | ověřit |
