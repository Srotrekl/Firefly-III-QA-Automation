# Report – Fáze 3 (UI)

Datum: 2026-12-03 · Větev: `faze-3-ui` · Zadání: [FAZE-3.md](../prompts/FAZE-3.md)

## Co je hotové

- **Page Objects** v `src/pages/`: `login.page.ts`, `accounts-list.page.ts`, `new-account.page.ts`,
  `account-detail.page.ts`, `new-transaction.page.ts`, `search.page.ts`, `tour.ts`. Žádné selektory
  přímo v testech; `getByRole`/`getByLabel`/`getByPlaceholder` všude, kde to stránka dovolí, CSS id jen
  u pole částky, které nemá label ani placeholder (OQ-03, komentář v kódu).
- **8 nových scénářů, 10 nových automatických UI testů** (TC-ACC-13, TC-TRX-16, TC-TRX-13, TC-TRF-09,
  TC-HIS-12, TC-SEC-29, TC-SEC-30, TC-AUTH-03, TC-AUTH-04, TC-AUTH-07) v `tests/ui/`, napojené na
  existující TC-xxx z TEST_CASES.md a doplněné do TRACEABILITY.md.
- **Bezpečnost v UI:** TC-SEC-29 (seznam účtů), TC-SEC-30 (přímá URL na cizí účet) — obě nejdřív ověří,
  že vlastník (A) svůj účet vidí, pak že uživatel B stejná data v UI nedostane. Tag `@security`.
- **Testovací data přes API**, UI jen pro to, co se testuje (`data.fixtures.ts`/`ui.fixtures.ts`).
- Žádné `waitForTimeout` ani pevná pauza; čekání přes `expect(...).toBeVisible()`,
  `waitForResponse`, `toPass()`.
- **Architektura přihlašování přepracována** (viz níže) a **dvě samostatná vyšetřování stability**
  (autocomplete menu, úvodní tour) dotažená až k ověřené příčině, ne jen k obejití příznaku.

## Poctivá poznámka: fáze 3 byla sloučena bez 6 vlastních scénářů

Tato fáze byla sloučena (PR #8) s 10 novými UI testy, ale `TEST_CASES.md` ve skutečnosti měla pro
fázi 3 naplánováno víc scénářů vrstvy UI. Šest z nich zůstalo ve stavu `ověřit` i po mergi a nikdo si
toho při review nevšiml: **TC-SEC-06 a TC-SEC-07** (obě vysoká priorita), **TC-ACC-11, TC-SEC-04,
TC-SEC-05** (střední) a **TC-SEC-08** (nízká). Mezeru odhalil až autor při přípravě zadání fáze 4,
kdy šel znovu přes `TEST_CASES.md` a hledal, co zůstalo nehotové.

**Proč to review nezachytilo:** review fáze 3 porovnávalo report a diff s tím, co bylo *zadané v
promptu fáze 3* (`docs/prompts/FAZE-3.md`), ne s celým rozsahem, který pro vrstvu UI a fázi 3
definuje `TEST_CASES.md`. Zadání fáze vyjmenovalo jen 8 scénářů/10 testů a review ověřilo, že
přesně tyhle vznikly a procházejí — chybějící "Definition of Done" krok byl projít si `TEST_CASES.md`
samo, filtrovat podle vrstvy a fáze a zkontrolovat, že nic se stavem `ověřit`/`připraven` v daném
rozsahu nezůstalo.

**Pravidlo pro příště:** před mergem PR, který uzavírá fázi, projít `TEST_CASES.md`, vyfiltrovat
řádky s odpovídající fází (sloupec „Fáze“), a potvrdit, že žádný z nich nemá stav jiný než `hotovo`
(nebo vědomě zdůvodněný jiný stav, zapsaný do reportu). Doplněno i do `AI_WORKFLOW.md` a
`LEARNING.md`.

**Řešení:** fáze 3b (tento report pokračuje touto větví/PR) dodala TC-SEC-06, TC-SEC-07 (uzavírá
OQ-14), TC-ACC-11, TC-SEC-04 a TC-SEC-05. TC-SEC-08 je vědomě odložené do fáze 5 (důvod v
`TEST_CASES.md`), fáze 4 (DB + E2E) tedy může začít na skutečně úplném, ne jen domněle úplném,
základu z fáze 3.

## Architektura: přihlašování přesunuto ze sdílených fixtures do `sessions-setup`

Přihlašování dřív probíhalo líně ve worker-scoped fixture, jakmile worker poprvé potřeboval session
daného uživatele. Pod `--workers=8` to znamenalo až 16 POST `/login` z jednoho počítače během pár
vteřin — Firefly III to počítá do limitu 5 pokusů/minutu podle IP adresy klienta (bez ohledu na účet
nebo výsledek, F-011/OQ-08), takže si test běh sám sobě zablokoval přihlášení.

**Dodatek (2. review):** limit 5 pokusů/minutu v kódu (`ThrottlesLogins::maxAttempts()`,
`vendor/laravel/ui/auth-backend/ThrottlesLogins.php:110`, `decayMinutes()` tamtéž řádek 120) zůstává
neupravený, ale `LoginController::login()` (Firefly III 6.7.14,
`app/Http/Controllers/Auth/LoginController.php`, metoda od řádku 88) ho při neúspěšném pokusu zvyšuje
**dvakrát**: jednou nepodmíněně na řádku 94, ještě před ověřením hesla, a znovu na řádku 149 po
neúspěšném `attemptLogin()`. Standardní Laravel (`AuthenticatesUsers::login()` ve stejném balíčku)
counter zvyšuje jen jednou, až po neúspěšném pokusu. Dva neúspěšné pokusy tak dají čtyři zvýšení a
páté (nepodmíněné, na začátku třetího pokusu) limit vyčerpá — proto je appka v praxi zablokovaná už po
2 neúspěšných pokusech, ne po 5. Zapsáno jako nález **F-012** (bug, viz FINDINGS.md) a OQ-08; nový
regresní test TC-AUTH-10 (`tests/ui/throttle/auth-throttle.ui.spec.ts`) tvrdě ověřuje, že 3. pokus je
zablokovaný i se správným heslem.

**Řešení:** nový sériový projekt `tests/ui/sessions/sessions.setup.ts`, který běží před `api` i
`ui-chromium`. Pro každý slot 0..(workers-1) a oba uživatele vytvoří čistou session
(`storageState: { cookies: [], origins: [] }` — `browser.newContext()` v Playwright Test jinak dědí
`storageState` z nastavení projektu, což byla první příčina, kterou jsme takhle odhalili) a uloží ji do
`.auth/workers/user-<a|b>-<slot>.json`, klíčováno podle `testInfo.parallelIndex` (ne `workerIndex`,
který při pádu workeru dál roste a soubor pro něj by nikdy nevznikl). Před každou dávkou 4 přihlášení
se limit vynuluje (`php artisan cache:clear`). Worker fixture (`session.fixtures.ts`) teď jen čte
hotový soubor, nepřihlašuje se vůbec.

## Vyšetřování nestability (dvě samostatné příčiny)

### 1. Autocomplete menu se po odpovědi API zavře dřív, než ho test najde

Při vyplňování účtu v transakci/převodu Firefly III vrátí návrhy rychle, ale otevřené menu se samo
zavře, pokud nic nestihne kliknout — potvrzeno v zachyceném stavu stránky (text v poli, žádné menu v
DOM). Oprava: `pickSuggestion()` v `new-transaction.page.ts` opakuje celé vyplnění pole (ne jen klik),
což návrhy znovu otevře. Detaily a dřívější, zavržený pokus (`pressSequentially`) v LEARNING.md.

### 2. Souběh `api` + `ui-chromium` a následně: úvodní tour

Po přepracování přihlašování se objevily nekonzistentní 30s timeouty v `page.waitForResponse` u čtyř
UI testů (TC-ACC-13, TC-TRX-16, TC-TRX-13, TC-TRF-09).

**První vrstva (vyřešena):** `api` a `ui-chromium` neměly mezi sebou závislost, takže běžely souběžně.
PHP-FPM poolu aplikace (`pm.max_children=20`, mimo náš vliv) pod kombinovanou zátěží obou sad stačilo
nestíhat odpovídat na odeslání formuláře v UI testu do 30s. Řešení: `ui-chromium` dostalo `api` jako
další závislost (`dependencies: ['setup', 'sessions-setup', 'api']`), takže obě sady už neběží
souběžně. Dopad na čas CI: `api` (asi 1–1.5 min) a `ui-chromium` (asi 2 min) se teď sčítají místo
překryvu — běh `npm test` je o zhruba 1 minutu delší než při souběhu, ale bez náhodných pádů.

**Druhá vrstva, zjištěná řízeným experimentem (vyřešena):** stejné čtyři testy padaly dál i po opravě
závislosti. Aby se nehádalo, jestli jde znovu o zátěž, proběhl kontrolovaný test: `ui-chromium` (po
`api`) spuštěný s `workers` 8, 4, 2 a 1, každé 3×:

| workers | běh 1 | běh 2 | běh 3 | padající testy |
|---|---|---|---|---|
| 8 | fail | fail | fail | TC-TRF-09, TC-TRX-13, TC-TRX-16 (3 testy, 9/9 pádů) |
| 4 | fail | fail | fail | + TC-ACC-13 (4 testy, 12/12 pádů) |
| 2 | fail | fail | fail | stejné 4 testy (12/12 pádů) |
| 1 | fail | fail | fail | stejné 4 testy (12/12 pádů) |

I při `workers=1` (žádný souběh uvnitř `ui-chromium`) testy padaly stejně — **nejde o zátěž**. Trace
selhávajícího TC-TRX-16 ukázal, že klik na „Submit“ nikdy neproběhl: kliknutí blokoval úvodní
„Shepherd“ tour, kterou aplikace zobrazí uživateli poprvé na každé dvojici (route, objectType) zvlášť
(`shown_demo_<route>_<objectType>` preference, `RequestInformation::hasSeenDemo()` v aplikaci). Nová
architektura `sessions-setup` dává každému workeru vlastní, čerstvě přihlášenou session — a ta tedy
tour vidí poprvé na každé navštívené stránce.

U TC-ACC-13 šlo o ještě skrytější projev: trace ukázal jen ztmavovací překryv
(`svg.shepherd-modal-overlay-container.shepherd-modal-is-visible`) bez viditelného tlačítka „Close
Tour“ kdekoliv ve viewportu (krok tour je ukotvený na `#ffInput_opening_balance`, který se zřejmě
nepodařilo najít/umístit) — 30s opakovaných neúspěšných pokusů o klik v trace, stále stejná chyba
„subtree intercepts pointer events“.

**Řešení (nahrazuje dřívější `closeTourIfPresent()`):** krok v `tests/setup/global.setup.ts` po
přihlášení obou uživatelů nastaví přes `POST /api/v1/preferences` (`src/api/preferences.ts`)
`shown_demo_*` na `true` pro každou stránku/objectType, kterou UI testy navštěvují — aplikace se
vůbec nemění, jen se jí přes běžné rozhraní řekne, že uživatel tour už viděl. `tour.ts`'s
`expectNoTour()` zůstává jako pojistka: pokud by se tour přesto objevila, test selže srozumitelnou
hláškou mířící na chybějící klíč, místo 30s timeoutu jinde ve formuláři.

## Ověření z čistého stavu

`env:down` → `env:up`, potom (bez `.auth/`, úplně čerstvé):

| Běh | Projekty (včetně závislostí) | Výsledek |
|---|---|---|
| `lint`, `typecheck` | – | bez chyb |
| `npx playwright test --project=ui-chromium --project=ui-auth-throttle --repeat-each=5` (1. běh, čerstvé prostředí, bez `.auth/`) | `setup`, `sessions-setup`, `api`, `ui-chromium`, `ui-auth-throttle-setup`, `ui-auth-throttle`, `ui-auth-throttle-teardown` | 219 z 219 |
| `npx playwright test --project=ui-chromium --project=ui-auth-throttle --repeat-each=5` (2. běh, stejné `.auth/` znovu použité) | tytéž | 219 z 219 |
| `npm test` (bez argumentů, výchozí nastavení jako v CI) | všech 9 projektů: `setup`, `sessions-setup`, `api`, `ui-chromium`, `db`, `api-exclusive`, `ui-auth-throttle-setup`, `ui-auth-throttle`, `ui-auth-throttle-teardown` | 211 z 211 |

Dřívější experiment (tabulka výše) proběhl ještě před opravou tour a je zdokumentovaný jako důkaz
příčiny, ne jako finální stav.

**Vysvětlení 219 vs. 211 (2. review):** nejde o rozpor, ale o dva různé příkazy. 219/219 je
`--repeat-each=5` na 2 projektech (`ui-chromium`, `ui-auth-throttle` + jejich závislosti) — každý test
v nich běží 5×, proto vyšší počet. 211/211 je jeden průchod (`--repeat-each` bez zadání = 1×) přes
všech 9 projektů v `npm test`, včetně `db` a `api-exclusive`, které v tabulce 219/219 vůbec neběžely.
Obě čísla jsou tedy správná pro to, co měřila; nejde o pokles mezi dvěma stejnými běhy. Po doplnění
TC-AUTH-10 (2. review) se čerstvá čísla z nového ověření (viz níže) liší od obou výše — ta jsou teď
zastaralá a zůstávají v tabulce jen jako historický důkaz příčiny nestability tour, popsané výše.

**Finální ověření (2. review, 2026-12-05):** čisté prostředí (`env:down` → `env:up`, bez `.auth/` a
`test-results/`), jeden průchod (bez `--repeat-each`):

| Krok | Výsledek |
|---|---|
| `npm run lint` (`eslint --max-warnings=0` + `prettier --check`) | bez chyb |
| `npm run typecheck` (`tsc --noEmit`) | bez chyb |
| `npx prettier --check .` | bez chyb |
| `npx playwright test --project=ui-chromium --project=ui-auth-throttle` | **212 z 212** (projekty `setup`, `sessions-setup`, `db`, `api`, `api-exclusive`, `ui-chromium`, `ui-auth-throttle-setup`, `ui-auth-throttle`, `ui-auth-throttle-teardown` — plná závislostní strom obou zadaných projektů) |

212 (dřív 211) = +1 za nový test TC-AUTH-10. Obsaženo: nový regresní test TC-AUTH-10 (projde) a
existující TC-TRX-03 "negative" (API test, který posílá `"amount":"-5"` přímo na endpoint a ověřuje
422 + nezměněný zůstatek — odpověď na bod 2 review).

## Poměr UI testů

| Vrstva | Scénářů |
|---|---|
| API | 75 |
| UI | 20 |
| DB | 3 |
| ručně | 2 |
| E2E | 2 |

UI tvoří **20 ze 102** scénářů, tedy **~19,6 %** — blízko cíli ~25 % z plánu, ne přesně na něm. Počet
se počítá podle scénářů (TC-xxx), ne podle jednotlivých spuštění testu v Playwrightu: API scénáře mají
často datové sady s mnoha vstupy v jednom scénáři, takže počet skutečných spuštění (`npm test`: 185 API
vs. 11 UI) tenhle poměr silně zkresluje opačným směrem a nepoužívá se tu jako míra.

## Nálezy

| ID | Co | Typ |
|---|---|---|
| F-010 | Formulář nové transakce odstraní znaménko minus z pole částky za psaní | pozorování |
| F-011 | Zablokované přihlášení vrací 500 s cestou k souboru místo chybové hlášky | bug |

F-010 byl ve zprávě po prvním vyšetřování (TC-TRX-13 obdrží 200 a uloženou kladnou částku) nejdřív
zapsán jako bug s předpokladem, že formulář posílá API zápornou hodnotu, kterou si API samo "opraví".
Trace skutečného požadavku to vyvrátil: tělo, které prohlížeč odešle, obsahuje už `"amount":"5"`.
Příčina je v JS formuláře (`n.charAt(0)==='-'&&(n=n.substring(1))` v handleru pole částky) — znaménko
minus se odstraní záměrně, hned při psaní, dřív než se o API vůbec uvažuje. Přeřazeno na pozorování.

Podrobnosti ve [FINDINGS.md](../FINDINGS.md). Nic nebylo odesláno. Žádný nález z vyšetřování
souběhu/tour se do FINDINGS nezapsal — jde o zatížení/chování testovacího prostředí a časování vlastní
testovací architektury, ne o chybu Firefly III.

## Loose endy z review před pokračováním fáze (vyřešeny)

1. **Počty testů u `--repeat-each=5`** nebyly násobkem 5, protože `--repeat-each` opakuje jen zadaný
   projekt, ne jeho závislosti (`setup`, `sessions-setup`, `api` běží jednou). Ověřeno `--list`
   rozpadem po projektech.
2. **TC-ACC-13 (jednou pozorovaný zůstatek 0 místo 100.00)** se nepodařilo zopakovat ani po 21+192
   dalších bězích. Nebylo tiše smazáno ani prohlášeno za opravené bez důkazu — zapsáno do LEARNING.md
   jako nereprodukované pozorování s hypotézou. (Toto je jiný, starší problém než 30s timeout výše —
   oba se týkají TC-ACC-13, ale projevují se jinak a v jiné fázi vyšetřování.)
3. **`cache:clear` kvůli throttlu** je jasně označeno v README a LEARNING.md jako workaround jen pro
   testovací prostředí; throttling samotný je záměrné chování a TC-AUTH-07 ho dál ověřuje bez tohoto
   obcházení, v odděleném projektu `ui-auth-throttle`.

## Test musí spadnout

Každý z 10 nových testů byl jednou dočasně rozbit, spadl, a soubor se vrátil do původního stavu
(ověřeno `git status`/diffem beze změny). U bezpečnostních testů rozbití simulovalo chybu aplikace
(data uživatele A se objevila u B).

## Co hotové není

- TC-AUTH-05, TC-AUTH-06, TC-ACC-11 zůstávají „připraven“/„ověřit“ — mimo rozsah zadaných toků této
  fáze (přesměrování anonyma, odhlášení, přesun transakcí při mazání účtu).
- TC-HIS-11 čeká na rozhodnutí OQ-06 (beze změny z fáze 2B).
- Dashboard: žádná úprava zobrazení nebyla potřeba, UI běhy se v něm objevují automaticky přes
  `results.json`.

## Nové a změněné soubory

- Nové v `src/pages/`: `login.page.ts`, `accounts-list.page.ts`, `new-account.page.ts`,
  `account-detail.page.ts`, `new-transaction.page.ts`, `search.page.ts`, `tour.ts`
- Nové v `src/api/`: `preferences.ts`
- Nové: `src/fixtures/session.fixtures.ts`, `src/fixtures/ui.fixtures.ts`, `src/docker.ts`
- Nové testy: `tests/ui/accounts.ui.spec.ts`, `auth.ui.spec.ts`, `history.ui.spec.ts`,
  `security.ui.spec.ts`, `transactions.ui.spec.ts`, `transfers.ui.spec.ts`, `smoke.ui.spec.ts`,
  `tests/ui/sessions/sessions.setup.ts`, `tests/ui/throttle/` (setup, teardown, spec)
- Změněné: `playwright.config.ts`, `eslint.config.mjs`, `src/auth-files.ts`,
  `src/fixtures/api.fixtures.ts`, `tests/setup/global.setup.ts`, `README.md`, dokumenty v `docs/`

## Nové závislosti

Žádné.

## Otázky a rizika

- `ui-chromium` teď závisí i na `api`; pád `api` zablokuje i UI běh (report ho ukáže jako „did not
  run“), stejně jako to dřív platilo pro `db`.
- Preference `shown_demo_*` se nastavují jen pro stránky/objectType, které UI testy v této fázi
  navštěvují (`tourSeenPreferenceKeys` v `src/api/preferences.ts`). Nová UI stránka v budoucí fázi,
  která tour ještě neřeší, spadne na pojistce `expectNoTour()` se srozumitelnou hláškou — nebude to
  tichý 30s timeout.
- `ui-auth-throttle` zůstává jediný projekt, který se přihlašuje přes skutečný formulář se špatným
  heslem; všechny ostatní UI testy používají uložené session ze `sessions-setup`.

## 3 kontrolní otázky pro autora

1. `browser.newContext()` v Playwright Test zdědí `storageState` z nastavení projektu, pokud ho
   výslovně nepřepíšeš. Proč to může být nebezpečné právě v testu, který si myslí, že dostává čistou,
   nepřihlášenou session?
2. Login throttle Firefly III počítá do limitu i úspěšná přihlášení a váže ho jen na IP adresu
   klienta, ne na konkrétní účet. Jaký je rozdíl mezi tím a limitem vázaným na kombinaci účet+IP, a
   proč na to testovací architektura (sériové přihlašování, vynulování limitu) musela brát ohled?
3. Oprava úvodní tour nezavírá dialog za běhu, ale předem nastaví serverovou preferenci
   (`shown_demo_*`) přes API. Proč je tohle spolehlivější než zkoušet dialog zavírat čím dál
   důmyslněji (znovu před klikem, kontrola překryvu místo tlačítka, …)?

Odpovědi (**napsala AI**) jsou v [LEARNING.md](../LEARNING.md).
