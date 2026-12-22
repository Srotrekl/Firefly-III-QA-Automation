# Pojmy a vysvětlení

## Fáze 0

### Docker
Program, který spouští aplikace v uzavřených „krabičkách“ (kontejnerech). Kontejner má v sobě vše,
co aplikace potřebuje, takže běží stejně u tebe i v CI.
**V kódu:** `image:` v [docker-compose.yml](../docker/docker-compose.yml).

### Docker Compose
Soubor, který popisuje víc kontejnerů najednou a jak spolu souvisí. U nás je to aplikace a databáze;
oba spustí jeden příkaz `npm run env:up`.
**V kódu:** [docker-compose.yml](../docker/docker-compose.yml).

### Volume
Úložiště mimo kontejner, kde přežijí data i po jeho vypnutí. `npm run env:down` volume smaže,
takže příště začínáme s prázdnou databází.
**V kódu:** `volumes:` v [docker-compose.yml](../docker/docker-compose.yml).

### Healthcheck
Pravidelná otázka „jsi v pořádku?“. Databázi se ptáme, jestli přijímá spojení, aplikace se ptáme na
adrese `/health`. Teprve „healthy“ znamená, že jde testovat.
**V kódu:** `healthcheck:` v [docker-compose.yml](../docker/docker-compose.yml).

### Proměnné prostředí a `.env`
Nastavení (adresa, hesla) je v souboru mimo kód. Skutečný `.env` se do gitu nedává, v repu je jen
vzor `.env.example` s hodnotami pro zkušební prostředí.
**V kódu:** [.env.example](../docker/.env.example), [env.ts](../src/env.ts).

### Read-only uživatel databáze
Účet do databáze, který smí jen číst. Test tak nemůže data omylem změnit.
**V kódu:** [01-readonly-user.sql](../docker/db-init/01-readonly-user.sql).

### pg klient
`pg` je knihovna, přes kterou program mluví s PostgreSQL. „Klient“ je jedno otevřené spojení: test se
připojí, pošle SQL dotaz, dostane řádky a spojení se zavře. Hodnoty se do dotazu posílají zvlášť
(`$1`), takže je databáze nikdy nečte jako příkaz.
**V kódu:** [client.ts](../src/db/client.ts), [queries.ts](../src/db/queries.ts), fixture `db` v
[db.fixtures.ts](../src/fixtures/db.fixtures.ts).

### Kód chyby 42501
Každá chyba v PostgreSQL má pětimístný kód. `42501` znamená „insufficient_privilege“, česky nemáš na to
právo. Přesně to čekáme, když se read-only uživatel pokusí zapisovat.
**V kódu:** `INSUFFICIENT_PRIVILEGE` v [smoke.db.spec.ts](../tests/db/smoke.db.spec.ts).

### Proč ověřujeme kód chyby a ne text
Text chyby se může změnit s verzí nebo jazykem databáze a test by spadl, i když je vše v pořádku. Kód
zůstává stejný. Zároveň odliší správný důvod od jiné chyby, třeba překlepu v SQL, který má jiný kód.
**V kódu:** TC-SMK-05 v [smoke.db.spec.ts](../tests/db/smoke.db.spec.ts).

### PAT token
„Personal Access Token“ je dlouhý tajný text, kterým se program prokazuje API místo jména a hesla.
Kdo ho má, má přístup k datům uživatele, proto je v `.auth/` mimo git.
**V kódu:** `createPersonalAccessToken` v [global.setup.ts](../tests/setup/global.setup.ts).

### storageState
Uložené přihlášení z prohlížeče (cookies). UI testy ho načtou a začínají už přihlášené.
**V kódu:** `storageState` v [global.setup.ts](../tests/setup/global.setup.ts) a
[playwright.config.ts](../playwright.config.ts).

### Global setup
Příprava, která proběhne před testy: uživatel, přihlášení, token. Co už existuje, to se znovu nezakládá
(říká se tomu „idempotentní“).
**V kódu:** [global.setup.ts](../tests/setup/global.setup.ts), projekt `setup` v
[playwright.config.ts](../playwright.config.ts).

### Fixture
Pomůcka, kterou Playwright testu připraví a po testu uklidí. U nás `api` (přihlášený klient),
`anonymousApi` (klient bez tokenu) a `db` (spojení do databáze).
**V kódu:** [api.fixtures.ts](../src/fixtures/api.fixtures.ts),
[db.fixtures.ts](../src/fixtures/db.fixtures.ts).

### Smoke test
Krátká kontrola, že základní věci vůbec fungují. Když spadne, nemá smysl pouštět zbytek.
**V kódu:** [smoke.api.spec.ts](../tests/api/smoke.api.spec.ts),
[smoke.ui.spec.ts](../tests/ui/smoke.ui.spec.ts),
[smoke.db.spec.ts](../tests/db/smoke.db.spec.ts).

### Odpověď 200 a 401
Čísla, kterými server říká, jak požadavek dopadl. 200 = v pořádku, 401 = nevím, kdo jsi (chybí nebo
neplatí přihlášení).
**V kódu:** [smoke.api.spec.ts](../tests/api/smoke.api.spec.ts).

### CI
„Continuous Integration“: GitHub po každém pull requestu sám na čistém počítači spustí kontroly a testy.
Zelená znamená, že vše prošlo.
**V kódu:** [ci.yml](../.github/workflows/ci.yml).

### Lint, typecheck a pre-commit
Lint hledá podezřelý zápis kódu, typecheck hlídá, že do sebe jednotlivé části pasují. Pre-commit je
spustí na změněných souborech ještě před uložením do gitu.
**V kódu:** [eslint.config.mjs](../eslint.config.mjs), [tsconfig.json](../tsconfig.json),
[pre-commit](../.husky/pre-commit).

## Kontrolní otázky – Fáze 0

Odpověz vlastními slovy.

1. Proč aplikace čeká na „zdravou“ databázi a čím se to liší od „spuštěné“ databáze?

   Spuštěná databáze znamená jen to, že kontejner běží, ale uvnitř se ještě může připravovat a dotazy nepřijímá. Zdravá znamená, že healthcheck (příkaz pg_isready) ověřil, že databáze opravdu odpovídá. Kdyby Firefly startoval dřív, databáze by nemusela být včas připravená a start by mohl selhat. Jeho startovací skript na databázi čeká až 60 sekund.

2. Co udělá global setup na prázdné databázi a co při druhém spuštění?

   Na prázdné databázi setup zaregistruje testovacího uživatele, dokončí první nastavení (první bankovní účet), uloží přihlášení prohlížeče a v UI vytvoří API token. Při dalším spuštění nic nového nezakládá: přihlásí se a ověří, že uložený token funguje. Nový token vytvoří jen tehdy, když uložený token chybí nebo neplatí.

3. Jak víme, že smoke testy opravdu dokážou odhalit chybu?

   Každý test jsme schválně rozbili (očekávanou hodnotu, vstup nebo nastavení) a ověřili, že spadne. Pak jsme změnu vrátili a test zase prošel. Test, který nikdy nespadne, nic nekontroluje.

## Fáze 1

### Požadavek
Jedna věta o tom, co má aplikace umět nebo dodržet. Bez požadavku nejde říct, jestli je chování správně.
**V dokumentech:** [REQUIREMENTS.md](REQUIREMENTS.md), například REQ-TRF-01.

### Testovací scénář (test case)
Konkrétní postup, jak požadavek ověřit: co udělat, s jakými daty a co se má stát.
**V dokumentech:** [TEST_CASES.md](TEST_CASES.md), například TC-TRF-01.

### Priorita
Říká, co testovat dřív. Vysokou má to, kde by chyba poškodila peníze nebo bezpečnost.
**V dokumentech:** sloupec „Priorita“ v [REQUIREMENTS.md](REQUIREMENTS.md).

### Testovací strategie a testovací plán
Strategie říká, **jak** testujeme a proč (vrstvy, techniky, rizika). Plán říká, **co, kdy a v jakém
prostředí**, a kdy je hotovo.
**V dokumentech:** [TEST_STRATEGY.md](TEST_STRATEGY.md), [TEST_PLAN.md](TEST_PLAN.md).

### Matice pokrytí (traceability)
Tabulka, která spojuje požadavek, scénář a automatický test. Je z ní vidět, co ještě nikdo netestuje.
**V dokumentech:** [TRACEABILITY.md](TRACEABILITY.md).

### Explorativní testování
Zkoušení bez předem napsaných očekávání: podle toho, co uvidíš, vymyslíš další pokus.
**V dokumentech:** [SESSION-01.md](EXPLORATORY/SESSION-01.md).

### Třídy ekvivalence a hraniční hodnoty
Vstupy, se kterými se aplikace má chovat stejně, tvoří jednu třídu a stačí z ní jeden zástupce.
Chyby bývají na hranici, proto se zkouší nejmenší a největší povolená hodnota a těsné okolí.
**V dokumentech:** TC-TRX-03 a TC-TRX-06 v [TEST_CASES.md](TEST_CASES.md).

### Negativní test
Ověřuje, že aplikace špatný vstup správně odmítne.
**V dokumentech:** TC-TRF-04 (převod na stejný účet).

## Kontrolní otázky – Fáze 1

(Vzorové odpovědi napsala AI, autor je přečetl.)

1. Jaký je rozdíl mezi požadavkem a testovacím scénářem a k čemu je matice pokrytí?

   Požadavek říká, CO má aplikace dělat (např. převod nesmí vytvořit ani ztratit peníze).
   Scénář říká, JAK to ověřím: kroky, data a očekávaný výsledek. Jeden požadavek může mít
   víc scénářů. Matice pokrytí je spojuje a ukazuje, který požadavek ještě nemá scénář
   nebo automatický test, takže vidím díry v testování.

2. Proč se u částky zkouší právě `0`, `-5`, text a prázdné pole?

   Každá hodnota zastupuje jednu třídu vstupů (třídy ekvivalence): 0 je hranice mezi
   povoleným a nepovoleným, -5 je záporné číslo, text není číslo vůbec a prázdné pole
   chybějící hodnotu. Aplikace se má ke všem chovat stejně a odmítnout je, ale chyba
   bývá právě na hranici nebo u jednoho typu vstupu.

3. Proč zatím není pozorování s částkou `-5` zapsané jako nález?

   Protože nevím, co jsem do pole skutečně napsal, a pokus jsem nezopakoval. Nález musí
   jít zopakovat a doložit (kroky, verze, důkaz). Do té doby je to jen pozorování
   v OPEN_QUESTIONS.

## Fáze 2A

### API klient
Sada krátkých funkcí, které posílají požadavky na API („vytvoř účet“, „smaž transakci“). Testy pak
neřeší adresy a čtou se jako popis kroků.
**V kódu:** [accounts.ts](../src/api/accounts.ts), [transactions.ts](../src/api/transactions.ts).

### Testovací data a továrna
Místo ručního chystání účtů v každém testu je jedno místo, které je vyrobí. Každé jméno začíná
`qa-<číslo běhu>-`, takže se testy nepletou a zbytky jdou najít.
**V kódu:** [test-data.ts](../src/data/test-data.ts).

### Úklid po testu
Po testu se smaže vše, co vytvořil, i když spadl. Zajišťuje to fixture: kód za `use(...)` běží vždy.
**V kódu:** [data.fixtures.ts](../src/fixtures/data.fixtures.ts), `cleanUp` v
[test-data.ts](../src/data/test-data.ts).

### Parametrizace (datová sada)
Jeden zapsaný test se spustí pro víc hodnot a každá se v reportu ukáže zvlášť.
**V kódu:** TC-TRX-03 v [transactions.api.spec.ts](../tests/api/transactions.api.spec.ts),
[invalid-amounts.ts](../src/data/invalid-amounts.ts).

### Částky v centech
Počítač desetinná čísla ukládá nepřesně (`0.1 + 0.2` není přesně `0.3`). Proto se částka převede na
celé centy: `99.99` je `9999`.
**V kódu:** [money.ts](../src/money.ts).

### Odpověď 422
Server požadavku rozumí, ale odmítá ho, protože data nejsou v pořádku. V odpovědi je napsané, které
pole vadí.
**V kódu:** `expectValidationError` v [responses.ts](../src/api/responses.ts).

### Paralelní běh a opakování
Testy běží současně (několik „workerů“). `--repeat-each=3` pustí každý třikrát, takže se ukážou chyby,
které nastanou jen někdy.

### Race condition (souběh)
Dva požadavky běží zároveň a výsledek záleží na tom, který stihne dřív. U F-001 jeden požadavek maže
účet a jiný ho v tu chvíli čte napůl smazaný, takže server odpoví chybou 500. Proto se to stane jen
někdy.
**V dokumentech:** F-001 ve [FINDINGS.md](FINDINGS.md),
[repro-f001.mjs](../scripts/repro-f001.mjs).

### Nestabilní (flaky) test
Test, který nad stejným kódem někdy projde a někdy spadne. Pustit ho znovu nestačí, je potřeba najít
příčinu: může být v testu, v prostředí nebo v aplikaci.

### test.fail()
Značka pro test, o kterém víme, že kvůli známé chybě spadne. Report ho počítá jako očekávaný pád, takže
CI zůstane zelené a chyba je vidět. Když test najednou projde, CI zčervená a upozorní, že chyba zmizela.
**V projektu:** zatím se nepoužívá. Byla připravená pro částku `0.001`, ale aplikace ji ukládá správně.

### Proč úklid nesmí záviset na hledání, které má chybu
Úklid běží po každém testu. Když se opírá o funkci s chybou, padají náhodně i testy, které s ní nemají
nic společného, a po spadlém úklidu zůstanou v databázi zbytky. Proto hledá účty jinou cestou a chybu
hlídá samostatný skript.
**V kódu:** `cleanUp` v [test-data.ts](../src/data/test-data.ts).

## Kontrolní otázky – Fáze 2A

(Odpovědi napsala AI na zadání autora.)

1. Proč si každý test vytváří vlastní účty se zvláštním názvem a po sobě je maže?

   Testy běží současně a všechny používají jednoho uživatele. S vlastními účty si navzájem nemění
   zůstatky. Jméno začíná `qa-<číslo běhu>-<kód testu>-`, takže úklid pozná, co patří právě tomuto
   testu. Po testu se účty smažou (i s transakcemi), aby v databázi nezůstávaly zbytky.

2. Proč se částky porovnávají v centech a ne jako desetinná čísla?

   Počítač ukládá desetinná čísla nepřesně (`0.1 + 0.2` není přesně `0.3`), takže by test mohl spadnout
   nebo projít omylem. API posílá částky jako text, ten se převede na celé centy (`99.99` je `9999`)
   a porovnávají se celá čísla. Výjimka je částka menší než cent (`0.001`), ta se porovná jako text.

3. Testy po jednotlivých oblastech prošly, ale všechny dohromady občas spadly. Jak se zjistilo, že
   chyba je v aplikaci, a ne v testu?

   V logu aplikace byly chyby 500 na hledání účtů a zachycené pády byly v úklidu, ne v kontrolách
   testů. Samostatný skript chybu zopakoval bez testů: bez současného mazání účtů žádná chyba, s mazáním
   ano. Kód aplikace ukázal pravděpodobnou příčinu; tu jsme opravou aplikace neověřovali.

## Fáze 2B

### Dva uživatelé v testech
Test oprávnění potřebuje někoho, kdo se k datům **nemá** dostat. Setup proto zakládá uživatele A
(majitel dat) a B (cizí). Registraci pro B owner na chvíli povolí a hned zase zakáže.
**V kódu:** [global.setup.ts](../tests/setup/global.setup.ts), `apiB` v
[api.fixtures.ts](../src/fixtures/api.fixtures.ts).

### IDOR
Zkratka pro „přístup k cizím datům změnou čísla“. Když si v adrese `/accounts/15` přepíšu 15 na 16 a
aplikace mi ukáže cizí účet, je to IDOR. Testy proto jako B zkoušejí čísla objektů uživatele A.
**V kódu:** [security-isolation.api.spec.ts](../tests/api/security-isolation.api.spec.ts).

### Datově řízená matice
Seznam všech typů objektů je na jednom místě a z něj se samy vyrobí testy „čti, změň, smaž“. Nový typ
znamená jeden nový řádek seznamu, ne tři nové testy.
**V kódu:** [owned-resources.ts](../src/data/owned-resources.ts).

### Kladná kontrola
Odmítnutí samo nic nedokazuje: 404 přijde i na překlep v adrese. Proto test nejdřív (nebo potom) ověří,
že majiteli stejný požadavek funguje.
**V kódu:** TC-SEC-09 až 11.

### Mass assignment
Do požadavku se přidají pole, která tam uživatel nemá co posílat, třeba `user_id` někoho jiného. Špatná
aplikace je slepě uloží a data přiřadí cizímu účtu. Správná je ignoruje, nebo požadavek odmítne.
**V kódu:** TC-SEC-20 a 21 v [security-writes.api.spec.ts](../tests/api/security-writes.api.spec.ts).

### Únik informací
Chybová odpověď má říct, co se nepovedlo, ale ne jak je aplikace uvnitř postavená. Zásobník volání,
cesty k souborům nebo SQL dotazy pomáhají útočníkovi naplánovat další krok.
**V kódu:** [leaks.ts](../src/data/leaks.ts), TC-SEC-26.

### Proč 404 místo 403
403 znamená „existuje to, ale nesmíš“. Tím aplikace prozradí, že číslo patří skutečnému objektu. 404
(„nenalezeno“) se tváří stejně pro cizí i neexistující objekt, takže se nedá zjistit, co existuje.
**V kódu:** sloupec `denied` v [owned-resources.ts](../src/data/owned-resources.ts).

### Token (JWT), podpis a zrušení
Token je klíč k API. Skládá se ze tří částí: typ, obsah (komu patří) a podpis. Kdo obsah přepíše, tomu
nesedí podpis a server ho odmítne. Zrušený token přestane platit, i když podpis sedí.
**V kódu:** [forged-tokens.ts](../src/data/forged-tokens.ts), [tokens.ts](../src/api/tokens.ts).

### Testy, které musí běžet samy (`@exclusive`)
Některá akce v aplikaci naruší požadavky, které běží ve stejnou chvíli (F-004). Takové testy se pustí
až nakonec a po jednom. Není to opakování po pádu, jen jiné pořadí.
**V kódu:** projekt `api-exclusive` v [playwright.config.ts](../playwright.config.ts).

## Kontrolní otázky – Fáze 2B

(Odpovědi napsala AI.)

1. Co je IDOR a jak testy poznají, že aplikace je proti němu v pořádku?

   IDOR je přístup k cizím datům tím, že v požadavku změním číslo objektu. Test jako uživatel B pošle
   požadavek na objekt uživatele A. Musí přijít odmítnutí, v odpovědi nesmí být nic z dat A a data A
   musí zůstat beze změny. Navíc se ověří, že A stejný požadavek provést může, takže adresa je správná.

2. Proč je lepší cizímu uživateli odpovědět 404 než 403?

   403 potvrzuje, že objekt existuje. Útočník by pak zkoušením čísel zjistil, kolik čeho v aplikaci je.
   404 vypadá stejně pro cizí i neexistující objekt a nic neprozradí.

3. Testy prošly. Znamená to, že je Firefly III bezpečný?

   Ne. Testy ověřují jen to, co je v nich vyjmenované: přístup mezi dvěma běžnými uživateli přes API,
   tokeny a několik druhů chyb. Neověřují například přihlašovací stránku, CSRF (to je fáze 3), sdílené
   skupiny uživatelů ani všechny adresy API.

## Dashboard v1

### Statická stránka a GitHub Pages
Stránka, která je hotová předem jako soubor a server ji jen pošle. GitHub Pages takové soubory
zdarma zveřejní na adrese projektu.
**V kódu:** složku `site/` vytváří [build-dashboard.ts](../scripts/build-dashboard.ts).

### JSON reporter
Playwright kromě webového reportu zapíše výsledky i jako soubor s daty, který umí číst program.
Z něj dashboard počítá všechna čísla.
**V kódu:** `reporter` v [playwright.config.ts](../playwright.config.ts),
[playwright-results.ts](../src/dashboard/playwright-results.ts).

### data.json
Všechno, co stránka ukazuje, uložené jako data. Test pak může porovnat, že stránka ukazuje totéž.
**V kódu:** [model.ts](../src/dashboard/model.ts), TC-DSH-01.

### Historie a trend
Dashboard si z nasazeného webu stáhne výsledky minulých běhů, přidá nový a nechá posledních 30.
Malý graf (sparkline) pak ukazuje, jestli se testy zhoršují nebo zpomalují.
**V kódu:** [history.ts](../src/dashboard/history.ts), [fetch-history.ts](../scripts/fetch-history.ts).

### Artefakt a nasazení (deploy)
Artefakt je soubor, který CI po běhu uloží ke stažení. Nasazení ho zveřejní na webu; u nás jen
z větve `main`.
**V kódu:** úloha `deploy` v [ci.yml](../.github/workflows/ci.yml).

### Přístupnost a axe
Přístupná stránka jde používat i klávesnicí, se čtečkou obrazovky a se slabším zrakem (dost velký
kontrast). Nástroj axe najde část takových chyb automaticky, ne všechny.
**V kódu:** TC-DSH-02 v [page.dashboard.spec.ts](../tests/dashboard/page.dashboard.spec.ts).

### Lighthouse
Nástroj od Googlu, který stránku ohodnotí od 0 do 100: rychlost, přístupnost, dobré zvyklosti a
dohledatelnost ve vyhledávači. Výsledky jsou v [reportu](phase-reports/DASHBOARD-V1.md).

### Pojistka před zveřejněním reportu
Playwright report může obsahovat odpovědi aplikace, token nebo podrobnosti chyby. Proto jde na web i
jako artefakt CI jen ze zeleného běhu a jen když v něm kontrola nic takového nenajde.
**V kódu:** [report-gate.ts](../src/dashboard/report-gate.ts),
[report-content.ts](../src/dashboard/report-content.ts), TC-DSH-06.

### Logaritmická stupnice
Stupnice, na které je rozdíl mezi 1 a 2 vidět stejně dobře jako mezi 100 a 200. Pyramida ji používá,
aby vrstva s jedním testem nezmizela vedle vrstvy se stovkami; přesná čísla jsou vedle pruhů.
**V kódu:** `pyramidBar` v [charts.ts](../src/dashboard/render/charts.ts).

### Reporter
Část Playwrightu, která rozhoduje, co se o běhu testů vypíše nebo uloží. Vlastní reporter v CI vypisuje
jen názvy spadlých testů, aby se do veřejného logu nedostaly odpovědi aplikace.
**V kódu:** [ci-reporter.ts](../src/ci-reporter.ts).

## Fáze 3

### `browser.newContext()` v Playwright Test dědí nastavení projektu
Očekávali jsme, že `browser.newContext()` zavolané přímo v kódu vytvoří čistý, nepřihlášený
prohlížeč — tak to dělá samostatný Playwright skript. V testovacím běhu (`@playwright/test`) ale
`newContext()` pořád dědí volby projektu z `playwright.config.ts`, včetně `storageState`. Ve
worker-scoped fixtures to znamenalo, že druhé přihlášení (uživatel B) dostalo kontext, který byl už
přihlášený jako A — ověřeno vypsáním `context.cookies()` hned po `newContext()`. Oprava: explicitně
předat `storageState: { cookies: [], origins: [] }`, kdykoli má kontext začínat prázdný.
**V kódu:** `signInAndSave` v [sessions.setup.ts](../tests/ui/sessions/sessions.setup.ts).

### `--repeat-each` opakuje jen zadaný projekt, ne jeho závislosti
Při `npx playwright test --project=X --repeat-each=5` se pětkrát spustí jen testy projektu `X`.
Projekty z jeho `dependencies` (např. `setup`) proběhnou jen jednou, bez ohledu na `--repeat-each`.
Celkový počet testů v reportu proto není násobkem 5 — skládá se z (testy X) × 5 + (testy všech
závislostí) × 1. Žádný test se nevynechává, jen se neopakuje to, co běží jen jako příprava.
**Ověřeno:** `npx playwright test --project=<jméno> --list` ukáže přesný rozpad po souborech.

### Login throttle Firefly III je záměrné chování, testy ho obcházejí
Firefly III po pár pokusech o přihlášení ze stejné IP (bez ohledu na účet) na minutu zablokuje další
přihlášení (`ThrottlesLogins`, Laravel) — to je žádoucí ochrana proti hádání hesla, ne chyba. Limit v
kódu je 5 navýšení čítače za minutu, ale `LoginController::login()` navyšuje čítač **dvakrát** za
každý neúspěšný pokus (jednou hned na začátku, před ověřením hesla, podruhé po neúspěšném pokusu) —
proto se zablokování zdánlivě projeví už po 2 neúspěšných pokusech (třetí pokus skončí zablokováním).
Úspěšné přihlášení svůj čítač smaže (`clearLoginAttempts()`), ale až po zápisu, takže souběžné pokusy
ze stejné IP ho mezitím stihnou navýšit. Podrobný mechanismus v [OQ-08](OPEN_QUESTIONS.md).

Testovací běh ale ze stejného počítače loguje desítky uživatelů najednou, takže by na vlastní limit
snadno narazil. `php artisan cache:clear` mezi dávkami přihlášení
([sessions.setup.ts](../tests/ui/sessions/sessions.setup.ts)) je **jen pomůcka testovacího
prostředí** — maže čítač, aby test prostředí neblokovalo sám sobě. V produkci se takhle throttle
nikdy nemaže. Limit samotný testuje `ui-auth-throttle` (TC-AUTH-07): ten si limit vynuluje
(`beforeEach`) před **každým** testem v souboru, aby start byl vždy stejný a nezávisel na tom, co
běželo předtím — chování throttlu samotného to neobchází, jen zajišťuje spolehlivý výchozí stav.
**V kódu:** [docker.ts](../src/docker.ts), [sessions.setup.ts](../tests/ui/sessions/sessions.setup.ts),
TC-AUTH-07 v [auth-throttle.ui.spec.ts](../tests/ui/throttle/auth-throttle.ui.spec.ts).

### Pozorování, které se nepodařilo zopakovat: TC-ACC-13 jednou vrátilo zůstatek 0
Při jednom běhu `ui-chromium --repeat-each=5 --workers=8` test TC-ACC-13 (založení účtu s počátečním
zůstatkem 100 v UI) jednou prošel formulářem (302) i nalezením účtu přes API, ale přečtený
`current_balance` byl `"0"` místo `"100.00"`. Opakovaný pokus o reprodukci (21× samostatně, 2×
`--repeat-each=10 --workers=8`, tedy 192 dalších běhů TC-ACC-13 pod podobnou i vyšší zátěží) chybu
nezopakoval. Oprava autocomplete menu (viz níže) tento běh neřešila přímo a nejde doložit, že
souvislost mezi oběma problémy existuje — proto se toto pozorování nepovažuje za vyřešené, jen za
nereprodukované.
**Hypotéza (neověřená):** `current_balance` čte test z API hned po 302 přesměrování formuláře, bez
čekání na dokončení. Pokud Firefly III zapisuje počáteční zůstatek jako samostatnou transakci po
vytvoření účtu, může při vysoké zátěži (8 souběžných workerů) nastat okno, kdy je účet už čitelný,
ale transakce s počátečním zůstatkem ještě ne — test by pak přečetl zůstatek `0`. Nebylo ověřeno
čtením zdrojového kódu aplikace ani opakovaným čekáním/retry v testu.
**Podmínky pozorování:** `ui-chromium --repeat-each=5 --workers=8`, celá sada testů spolu (ne
TC-ACC-13 samostatně) — možná souvislost se zatížením od souběžných testů transakcí/převodů, ne jen
od souběžných běhů TC-ACC-13 samotného.
**Další krok, pokud se to zopakuje:** zachytit trace a zkontrolovat, zda `readAccount` proběhlo dřív,
než se transakce počátečního zůstatku objeví v `/api/v1/transactions` daného účtu; případně zkusit
`toPass()`/krátký retry na čtení zůstatku, než se přidá do FINDINGS jako nález aplikace.

**Dodatek (vyšetření `investigate-zero-balance`/`fix-fill-verify`): skutečná příčina nalezena.**
Hypotéza výše (čtení zůstatku dřív, než se zapíše transakce) byla špatná. Skutečná příčina: `.fill()`
na poli „Opening balance“ (a stejně i na poli částky u transakcí) občas neudrží zadanou hodnotu do
odeslání formuláře — pod zátěží se do aplikace odešle prázdný `opening_balance`. Potvrzeno přímo v
auditním logu Firefly III (`"opening_balance":""` v odeslaném payloadu) a v databázi (žádný řádek v
`transactions` pro ten účet, ne pozdní zápis). Firefly III se zachovalo správně: bez zadaného
počátečního zůstatku žádnou transakci nevytvoří, zůstatek `0` je tedy správná odpověď na to, co bylo
opravdu odesláno. Mechanismus, proč `.fill()` hodnotu ztratí (focus stealing mezi souběžnými stránkami
vyloučeno — každý test má vlastní browser context, viz `ui.fixtures.ts`), se nepotvrdil; zůstává
neprokázaný. Oprava: `fillAndVerify()` v [fill.ts](../src/pages/fill.ts), použité na všech polích, kde
se vyplňuje a hned poté odesílá formulář.

**Pravidlo, které z toho plyne:** nereprodukovaný pád se nikdy neuzavírá jako vyřešený jen proto, že ho
způsobila jiná, související oprava (zde: oprava autocomplete menu). Dokud nejde ukázat přímá souvislost
s důkazem, zapisuje se jako nereprodukované pozorování s hypotézou — přesně jak je to výš — a čeká se
na další výskyt nebo cílenou reprodukci.

### Autocomplete menu se po odpovědi API může zavřít dřív, než ho test najde
Po vyplnění pole účtu v transakci/převodu vrátí Firefly III návrhy z API rychle (desítky až stovky
ms), ale otevřené menu s návrhy se znovu zavře samo, bez interakce uživatele, pokud nic nestihne
kliknout — potvrzeno v zachyceném stavu stránky při selhání: pole obsahovalo přesně napsaný text, ale
žádné menu v DOM nebylo. Delší čekání na viditelnost (`toBeVisible({ timeout: 15000 })`) tohle
neřešilo, protože menu v tu chvíli nebylo zavírající se, ale už dávno zavřené. Oprava: opakovat celé
vyplnění pole (ne jen klik), což návrhy znovu otevře.
**V kódu:** `pickSuggestion` v [new-transaction.page.ts](../src/pages/new-transaction.page.ts).

### Reaktivní zavírání modálního okna nestačí, když aplikace nenabízí spolehlivý zavírací prvek
Po zavedení `sessions-setup` (každý worker slot má vlastní, čerstvě přihlášenou session) začaly
nekonzistentně padat čtyři UI testy na 30s timeoutu v `page.waitForResponse`. Experiment (viz report
fáze 3) nejdřív vyloučil zátěž/souběh jako příčinu (chyba se opakovala stejně při workers=8, 4, 2 i 1).
Trace ukázal skutečnou příčinu: úvodní „Shepherd“ tour, kterou aplikace ukazuje každému uživateli
poprvé na každé stránce zvlášť (`shown_demo_<route>_<objectType>` preference) — a čerstvá session ji
tedy vidí poprvé na každé navštívené stránce. `closeTourIfPresent()` kontrolovala viditelnost tlačítka
„Close Tour“ jen jednou hned po `goto()`, což neřešilo ani pozdější objevení tour (časový souboj), ani
případ, kdy se zobrazí jen ztmavovací překryv bez viditelného tlačítka vůbec (trace: Shepherd zřejmě
nedokázal umístit popup, ale překryv zůstal navždy blokovat kliknutí — 30s opakovaných neúspěšných
pokusů o klik v trace).
**Poučení:** když widget třetí strany (zde Shepherd.js) nemá spolehlivý, vždy přítomný způsob zavření,
není cesta ven zkoušet ho zavírat čím dál spolehlivěji (znovu před klikem, kontrolovat i překryv
místo tlačítka, …) — je lepší najít, jak si aplikace pamatuje „uživatel už tohle viděl“, a nastavit to
předem. Firefly III to dělá přes běžnou per-uživatelskou preferenci (`POST /api/v1/preferences`), bez
nutnosti cokoliv v aplikaci měnit.
**V kódu:** `src/api/preferences.ts`, krok v [global.setup.ts](../tests/setup/global.setup.ts),
`expectNoTour()` v [tour.ts](../src/pages/tour.ts) jako pojistka (viz OQ-02).

### „Definition of Done“ fáze není totéž co zadání fáze

Fáze 3 byla sloučená s 10 testy, přesně podle zadání v `docs/prompts/FAZE-3.md`. Jenže `TEST_CASES.md`
měl pro vrstvu UI a fázi 3 naplánováno víc scénářů, než zadání vyjmenovalo — 6 jich zůstalo ve stavu
`ověřit` i po mergi, a review si toho nevšimlo, protože kontrolovalo jen to, co zadání slibovalo, ne
celý rozsah podle `TEST_CASES.md`. Mezeru odhalil až autor při přípravě další fáze (fáze 4) a doplnila
ji fáze 3b.
**Poučení:** zadání jedné fáze je *podmnožina* skutečného rozsahu, který definuje `TEST_CASES.md`.
Před mergem fáze, která má podle plánu „uzavřít“ nějakou vrstvu, nestačí zkontrolovat, že hotové věci
procházejí — je potřeba přejít `TEST_CASES.md`, vyfiltrovat řádky se stejnou fází, a potvrdit, že
nic s jiným stavem než `hotovo` (nebo vědomě zdůvodněnou výjimkou) v tom rozsahu nezůstalo.

## Kontrolní otázky – Fáze 3

Odpověz vlastními slovy.

1. `browser.newContext()` v Playwright Test zdědí `storageState` z nastavení projektu, pokud ho
   výslovně nepřepíšeš. Proč to může být nebezpečné právě v testu, který si myslí, že dostává čistou,
   nepřihlášenou session?

2. Login throttle Firefly III váže limit jen na IP adresu klienta, ne na konkrétní účet, a jeden
   neúspěšný pokus navýší čítač dvakrát (OQ-08). Jaký je rozdíl mezi tím a limitem vázaným na
   kombinaci účet+IP, a proč na to testovací architektura (sériové přihlašování, vynulování limitu)
   musela brát ohled?

3. Oprava úvodní tour nezavírá dialog za běhu, ale předem nastaví serverovou preferenci
   (`shown_demo_*`) přes API. Proč je tohle spolehlivější než zkoušet dialog zavírat čím dál
   důmyslněji (znovu před klikem, kontrola překryvu místo tlačítka, …)?

## Kontrolní otázky – Fáze 3b

Odpověz vlastními slovy.

1. `RegisterPage.expectClosed()`/`expectFormVisible()` čte jen text stránky, ne HTTP status. Proč je
   pro tento konkrétní scénář (zavřená/otevřená registrace) čtení textu stránky spolehlivější
   kontrola než spoléhat na status kód?

2. TC-SEC-07 používá `page.request.post(...)`, ne samostatný `playwright.request.newContext`. Jaký je
   rozdíl v tom, jaké cookies/session každý z nich použije, a proč je pro tenhle test důležité, že
   požadavek jede ve stejném browser contextu jako přihlášená stránka?

3. `TestData.cleanUp()` maže účty podle prefixu jména, ne podle seznamu vytvořených id. Proč tohle
   fungovalo bez úpravy i pro TC-ACC-11, který účet (zdrojový) smaže sám uprostřed testu, dřív než by
   to udělal `cleanUp()`?

## Fáze 4

### Double-entry bookkeeping (podvojné účetnictví)
Každá transakce ve Firefly III je ve skutečnosti dva řádky v tabulce `transactions`: minus na jedné
straně, plus na druhé, které se vždy sečtou na 0. I počáteční zůstatek účtu je takhle uložen — jako
transakce proti skryté „Initial balance account“, ne jako samostatné číslo u účtu.
**V kódu:** `unbalancedJournals()` v [queries.ts](../src/db/queries.ts), TC-TRX-14.

### Read-only databázový uživatel jen pro čtení, data vznikají přes API
Testy ve `tests/db/` se nikdy nepokoušejí zapisovat přímo do databáze (read-only uživatel `qa_readonly`
to ani nedovolí, TC-SMK-05). Když DB test potřebuje vlastní data, vytvoří je přes API (stejně jako UI
testy) a do databáze se jen dívá, aby ověřil, že to, co API řeklo, souhlasí s tím, co se skutečně
zapsalo.
**V kódu:** [db-data.fixtures.ts](../src/fixtures/db-data.fixtures.ts), [integrity.db.spec.ts](../tests/db/integrity.db.spec.ts).

### `toPass()` pro čtení z databáze po akci v UI
Formulář v UI uloží transakci přes tu samou žádost, ve které databázi zapíše — čtení z READ-ONLY
spojení hned po odpovědi ale může (vzácně) vidět starší stav, protože jde o jiné spojení k databázi.
`toPass({ timeout })` celý blok (dotaz + kontrolu) zkouší znovu, dokud neprojde nebo nevyprší čas —
mnohem bezpečnější než `waitForTimeout` (zakázané pravidlem projektu), protože obvykle uspěje hned a
čeká jen tehdy, když je to skutečně potřeba.
**V kódu:** `tests/ui/e2e.ui.spec.ts`, např. TC-TRX-15.

### Proč `getResponseBody`/`response.json()` někdy selže po kliknutí na Submit
Formulář po úspěšném uložení transakce hned přesměruje na jinou stránku. Pokud se tělo odpovědi čte
*po* tom, co Playwright čeká na odpověď (`waitForResponse`, nebo i uvnitř vlastního posluchače události
„response“), může prohlížeč tělo už zahodit, protože mezitím proběhla navigace — Chrome DevTools
Protocol pak vrátí „No resource with given identifier found“. Řešením je zachytit a přečíst tělo uvnitř
`page.route()`, který odpověď sám propustí dál až po přečtení, takže navigace nemůže začít dřív.

**Upřesnění:** tohle byl problém jen v rozpracovaném kódu této fáze (první návrh `submitAndGetId()`
použil `waitForResponse()` + čtení těla), nikdy ne na `main` — původní `submit()` z fáze 3 tělo
odpovědi nikdy nečetl (jen `status()`), takže na tenhle problém nemohl narazit a žádný z 217 testů na
`main` nikdy nespadl. Objevilo se to, až když jsem (chybně) přepsal `submit()`, aby interně volal nový
`submitAndGetId()` — tím začaly i staré testy (TC-TRX-13/16, TC-TRF-09) procházet stejnou rizikovou
cestou čtení těla, ačkoliv ho vůbec nepotřebují. Opraveno dřív, než jsem cokoli commitnul; podrobný
průběh a živě zopakovaný důkaz (rozbitý mezikrok vs. opravená verze) jsou v
[FAZE-4.md](phase-reports/FAZE-4.md).
**V kódu:** `submitAndGetId()` v [new-transaction.page.ts](../src/pages/new-transaction.page.ts).

## Kontrolní otázky – Fáze 4

Odpověz vlastními slovy.

1. TC-TRX-14 hledá nevyrovnané transakce jen podle `description LIKE '<prefix testu>%'`, ne podle
   celého uživatele. Proč by hledání podle celého uživatele mohlo způsobit, že test náhodně spadne, i
   když sám nic špatně neudělal?

2. `submitAndGetId()` v `new-transaction.page.ts` čte tělo odpovědi uvnitř `page.route()`, ne v
   `waitForResponse` jako původní `submit()`. Co přesně dělá `route.fetch()` a `route.fulfill()` za
   tebe, a proč musí odpověď „propustit“ dál, i když ji sám přečetl?

3. TC-TRX-18 sčítá `transactions.amount` pro účet a porovnává to s `current_balance` z API — žádná
   zvláštní logika pro „počáteční zůstatek“ tam není. Proč to funguje, i když testovaný účet měl při
   vytvoření nastavený `opening_balance`?

## Pozorování, které se nepodařilo zopakovat: TC-SEC-15 jednou vrátilo prázdný report

**ID testu:** TC-SEC-15 (`tests/api/security-listing.api.spec.ts`).
**Kdy a kde selhal:** při lokálním (ne CI) běhu `npm test` během závěrečné kontroly fáze 5a, datum
6. 12. 2026 — stejně jako u TC-ACC-13 (viz výš) jde o pozorování z interaktivní session, ne o
zaznamenaný CI run, žádný odkaz na konkrétní CI run tedy u tohoto zápisu není.
**Přesná chybová hláška:** `expect((await ask(api, path)).body).not.toBe('[]')` selhalo na
`insight/expense/asset?start=2025-03-01&end=2025-03-31&accounts[]=<id>` — tělo odpovědi bylo `'[]'`
místo očekávaného neprázdného seznamu.

**Co bylo vyzkoušeno:** 30 pokusů o reprodukci pod souběžnou zátěží (`--repeat-each=10` a
`--repeat-each=20`, 8 workerů, celý projekt `api` běžící spolu, ne TC-SEC-15 izolovaně) — **0 selhání**
TC-SEC-15. Stejná zátěž přitom **2×** zreprodukovala jiný, už známý problém (nález F-002, deadlock
`SQLSTATE[40P01]` v `security-isolation.api.spec.ts`), takže zátěž byla reálná a prostředí nebylo jen
tiše pod limitem — TC-SEC-15 samotné přesto neselhalo ani jednou.

**Hypotézy:**
- **(a) datum/timezone (report za jiné období než datum transakce):** vyloučeno konstrukcí, ne jen
  pozorováním — `createWorld()` vytváří transakci s pevným datem `2025-03-10`, `OWNED_PERIOD` je pevné
  `2025-03-01`–`2025-03-31`; transakce je vždy uvnitř rozsahu, bez ohledu na „dnešní“ datum nebo
  timezone.
- **(b) souběh s vytvářením/mazáním dat jiných testů:** nepotvrzeno. 30 pokusů pod reálnou souběžnou
  zátěží (viz výš) chybu nezopakovalo.
- **(c) chyba v logice testu:** bez důkazu. Test má stejnou strukturu jako sourozenecké testy
  TC-SEC-12/13/14 ve stejném souboru (založit jako A, ověřit, že A to vidí, ověřit, že B ne), které
  nejsou hlášené jako nestabilní.

**Stav:** OPEN – nereprodukované pozorování (ne vyřešeno).
**Spouštěč eskalace:** druhý výskyt. Při druhém výskytu už by měly existovat trace/screenshot/video z
CI (viz níže), ne jen textový popis.

**Diagnostika doplněna, aby příští výskyt měl důkazy:** `playwright.config.ts` měl `trace:
'retain-on-failure'` a `screenshot: 'only-on-failure'`, ale CI nikdy neuploadovalo `test-results/`
samotné — jen HTML report, a ten se (záměrně) nepublikuje, pokud celý běh není zelený, takže trace z
jediného selhání se po skončení joblistu ztratil. Doplněno: `video: 'retain-on-failure'`, nová kontrola
obsahu `test-results/` ([`checkTestResults()`](../src/dashboard/report-content.ts), stejný princip
jako u HTML reportu — hledá token, webhook secret nebo text chyby serveru), a nový krok CI, který
`test-results/` uploadne, pokud prošel touto kontrolou — bez ohledu na to, jestli byl celý běh zelený
(na rozdíl od HTML reportu je tohle přesně ten artefakt, který má smysl i ze spadlého běhu). Logika
žádného testu se neměnila, jen co se zachová pro diagnostiku.
**V kódu:** [report-content.ts](../src/dashboard/report-content.ts),
[artifacts.ts](../src/dashboard/artifacts.ts), [check-artifacts.ts](../../scripts/check-artifacts.ts),
krok „Upload test results“ v [ci.yml](../.github/workflows/ci.yml).

### Kontrolní otázky

Odpověz vlastními slovy (TODO — odpovědi doplní autor).

1. Proč neuzavíráme nezreprodukovanou chybu jako vyřešenou?

2. Proč jsme nezměnili test, i když selhal?

## Fáze 5a

### Playwright projekt a `dependencies`
Jeden `playwright.config.ts` může mít víc „projektů“ (skupin testů s vlastním nastavením, třeba
prohlížečem). `dependencies: ['x', 'y']` řekne Playwrightu, že tenhle projekt má počkat, až `x` a `y`
doběhnou celé, než začne — používá se to i jako způsob, jak dva projekty **nikdy** nepustit souběžně
(fáze 4 to používalo pro `api`/`ui-chromium`, fáze 5a totéž přidala pro Firefox).
**V kódu:** `playwright.config.ts`.

### Přihlašovací throttle je sdílený podle IP, ne podle prohlížeče
Firefly III počítá neúspěšné (i úspěšné) pokusy o přihlášení podle adresy klienta, ne podle toho, jaký
prohlížeč je poslal (nález F-011). Dva prohlížeče na jednom počítači se tedy pro throttle počítají
jako jeden klient — proto `sessions-setup-firefox` čeká, až Chromiova dávka přihlášení doběhne, místo
aby běžela souběžně s ní.
**V kódu:** `tests/ui/sessions/sessions.setup.ts`, `playwright.config.ts`.

### `browserName` fixture
Playwright dá každému testu (i fixture) vestavěnou proměnnou `browserName` (`'chromium'` nebo
`'firefox'`) podle toho, v jakém projektu právě běží. Použito k tomu, aby si Chromium a Firefox
nepřepisovaly stejné soubory s uloženou relací (`workerStateFile()`), bez nutnosti to ručně odvozovat
z názvu projektu.
**V kódu:** `src/fixtures/session.fixtures.ts`, `src/auth-files.ts`.

### Flaky test a `retries`
„Flaky“ test je ten, který jednou spadne a na další pokus (bez žádné změny kódu) projde — typicky kvůli
časování nebo síti, ne kvůli chybě v testu. `retries: 1` v CI dá takovému testu druhou šanci; Playwright
pak jeho výsledek označí jako „flaky“, ne „passed“, takže se takové testy dají dohledat a případně
opravit, i když CI jako celek zezelená.
**V kódu:** `playwright.config.ts`, `src/ci-reporter.ts` (řádek `flaky: …`).

### Pozorování, které se nepodařilo zopakovat: TC-TRF-08 jednou vrátilo zůstatek 0 místo 2000

**ID testu:** TC-TRF-08 (`tests/ui/e2e.ui.spec.ts`).
**Kdy a kde selhal:** při lokálním (ne CI) běhu `--repeat-each=5` na projektech `setup`,
`sessions-setup-chromium`, `sessions-setup-firefox`, `api`, `ui-chromium`, `ui-firefox`, datum
2026-12-05 — jde o pozorování z interaktivní session, ne o zaznamenaný CI run, žádný odkaz na
konkrétní CI run tedy u tohoto zápisu není.
**Přesná chybová hláška:** `expect(await balanceInCents(api, destination.id)).toBe(2000)` selhalo,
vrátilo `0`. Podrobný snapshot stránky v okamžiku selhání (úspěšná transakce, „Success!“, obě strany
správně) je v [evidence-5a/TC-TRF-08-single-occurrence-error-context.md](phase-reports/evidence-5a/TC-TRF-08-single-occurrence-error-context.md).

**Co bylo vyzkoušeno:** ověření pořadí čtení/zápisu v kódu (`submitAndGetId()` čeká na dokončenou
odpověď serveru, než se vrátí — čtení zůstatku tedy prokazatelně neběží souběžně se zápisem), přímá
reprodukce stejného čtení 20× po sobě pod stejnou zátěží (0 selhání), opakování celého scénáře
TC-TRF-08 `--repeat-each=30` na obou prohlížečích, tedy 60 běhů (0 selhání), a hledání cache ve zdrojovém
kódu aplikace (`grep -rln 'Cache::remember' app/`, nic nenalezeno na cestě k výpočtu zůstatku). Jeden
neopakovatelný výskyt z 500+ běhů kombinovaného `api`+`ui-chromium`+`ui-firefox` v této fázi.

**Hypotézy:**
- **(a) chyba v pořadí testu (čtení dřív, než zápis doběhne):** vyloučeno přímo čtením kódu
  `submitAndGetId()`, ne jen pozorováním — čtení zůstatku se v testu volá až po vrácené, dokončené
  odpovědi na POST.
- **(b) zpožděný/cachovaný zůstatek na straně API:** nepotvrzeno. Přímý repro (20× čtení hned po
  transferu) i hledání cache ve zdrojovém kódu aplikace nic nenašly.
- **(c) chyba v logice testu:** bez důkazu, odkaz na sourozenecké testy TC-TRX-15/TC-TRX-17 ve stejném
  souboru (stejná struktura), které nejsou hlášené jako nestabilní.

**Stav:** OPEN – unreproduced observation (ne vyřešeno).
**Spouštěč eskalace:** druhý výskyt.

Do `F-002` (docs/FINDINGS.md) nezapisováno — jiný symptom (špatný zůstatek bez chybové odpovědi, ne
500/deadlock).
**V kódu:** [evidence-5a/](phase-reports/evidence-5a/), [FAZE-5A.md](phase-reports/FAZE-5A.md).

### Pozorování, které se nepodařilo zopakovat: TC-TRX-15 jednou spadlo na `Attempt to read property "code" on null`

**ID testu:** TC-TRX-15 (`tests/ui/e2e.ui.spec.ts`).
**Kdy a kde selhal:** při lokálním (ne CI) rerunu commitu `36a13c7`, datum 2026-12-07, na projektu
`ui-chromium`, při výpočtu rozpadu výsledků Chromium/Firefox pro přípravu PR #16 na review — ne jako
cílená reprodukce. Žádný odkaz na konkrétní CI run, protože v CI na tomtéž commitu se chyba
nevyskytla.
**Přesná chybová hláška:** `Attempt to read property "code" on null`. Žádný trace/screenshot/video z
tohoto konkrétního běhu se nezachoval (nebyl to běh určený k uchování; `test-results/` z něj byl
mezitím přepsán bezprostředně následujícím druhým rerunem). Plný popis podmínek v
[evidence-5a/TC-TRX-15-local-rerun-undisclosed-exception.md](phase-reports/evidence-5a/TC-TRX-15-local-rerun-undisclosed-exception.md).

**Co bylo vyzkoušeno:** bezprostřední druhý rerun stejného commitu a prostředí — 243/243 prošlo, 0
skipped, chyba se podruhé nezopakovala. CI run na stejném commitu: 243 passed / 0 failed / 0 flaky / 0
did not run. Žádná samostatná cílená reprodukce (`--repeat-each`) nebyla provedena — jde o první
zaznamenaný výskyt, ne eskalaci.

**Hypotézy:**
- **(a) PHP-FPM kapacita (rodina F-002):** nepotvrzeno přímým důkazem u tohoto výskytu, ale
  nejpravděpodobnější — chybová hláška je stejná rodina jako `UndisclosedException`/`Attempt to read
  property "data"/"code" on null`, kterou FAZE-5A.md (oddíl „Soutěž o PHP-FPM mezi Firefoxem a
  `api`/`db`") i `F-002` (docs/FINDINGS.md) už dokumentují jako důsledek vyčerpané kapacity PHP-FPM
  poolu (`pm.max_children=20`) při souběžné zátěži.
- **(b) chyba v pořadí/logice testu:** nepotvrzeno. Druhý rerun stejného kódu na stejném commitu
  prošel bez jakékoli úpravy testu.
- **(c) nestabilita lokálního Docker prostředí v okamžiku prvního běhu:** bez důkazu, nelze vyloučit
  ani potvrdit zpětně.

**Stav:** OPEN – unreproduced observation (ne vyřešeno).
**Spouštěč eskalace:** druhý výskyt.

Do `F-002` (docs/FINDINGS.md) nezapisováno jako potvrzená instance — jen odkaz na něj jako
nejpravděpodobnější rodinu příčin, bez přímého důkazu pro tento konkrétní výskyt.
**V kódu:** [evidence-5a/](phase-reports/evidence-5a/), [FAZE-5A.md](phase-reports/FAZE-5A.md),
`docs/FINDINGS.md` (F-002).

### Selhání jednoho prohlížeče nesmí skrýt pokrytí druhého (`dependencies` vs. `lock`)

`ui-firefox` měl v `dependencies` i `ui-chromium` (ne jen `sessions-setup-firefox`/`api`) — záměr byl
jen sériové pořadí kvůli sdílené kapacitě PHP-FPM poolu (stejný důvod jako u `api`/`db` výš), ne
závislost na tom, že Chromium projde. Vedlejší efekt, který s tím přišel zdarma a nebyl zamýšlený:
Playwrightova `dependencies` znamená i „pokud `x` má jediný neúspěšný test, celé `y` se vynechá“ (`did
not run`), ne jen „počkej, až `x` doběhne“. Jeden spadlý test na Chromiu tak schoval kompletní
firefoxové pokrytí — potvrzeno empiricky scratch reprodukcí dvou projektů se závislostí (`1 did not
run` po jediném selhání v závislosti), nezávisle na tomto projektu.

Oprava: `dependencies: ['setup', 'sessions-setup-firefox', 'api']` (bez `ui-chromium`) na `ui-firefox`,
a místo toho `test.describe(..., { lock: 'ui-browser-exclusive' }, ...)` na top-level `describe()` v
každém souboru `tests/ui/*.ui.spec.ts` (a `tests/ui/smoke.ui.spec.ts`), který běží jak na `ui-chromium`,
tak na `ui-firefox`. `lock` (Playwright 1.64+) zaručuje, že testy se stejným názvem zámku nikdy neběží
souběžně — ani mezi různými projekty — ale na rozdíl od `dependencies` NEváže běh na výsledek: selhání
jednoho zamčeného testu nijak nezabrání druhému doběhnout. Ověřeno fail-once (dočasně rozbitý
`TC-SMK-03` na Chromiu): Chromiova verze spadla, ale všech 16 firefoxových UI testů doběhlo do konce
(15 prošlo, 1 — firefoxová verze téhož TC-SMK-03 — spadla nezávisle na stejné upravené asserci, ne
kvůli skip) — `0 did not run` mezi `ui-chromium` a `ui-firefox`.

`ui-chromium-exclusive`/`ui-firefox-exclusive` naopak dependency na `ui-chromium`/`ui-firefox`
ZACHOVÁVAJÍ — tam je to skutečná závislost na pořadí/korektnosti („po všem ostatním, co by mohlo číst
nebo spoléhat na konfiguraci“), ne jen ochrana PHP-FPM, takže skip po selhání je tam žádoucí, ne vedlejší
efekt. `api`/`db` mají strukturně podobné riziko (dependency na obou `sessions-setup-*`, ne na
`ui-chromium`/`ui-firefox`), ale žádný konkrétní případ skrytého pokrytí tam nebyl nahlášen ani
pozorován — zámek se tam v této revizi nepřidával, jen UI.

Protože `dependencies`-based skip vždy vzniká až po reálném selhání (Playwright jinak testy nevynechává),
Playwrightův vlastní exit code je v tomto případě už nenulový i bez dalšího zásahu. `ci-reporter.ts`
přesto nastavuje `process.exitCode = 1` výslovně i při `did not run > 0`, a vypíše to jako samostatný
`FAIL:` řádek — jde o explicitní, čitelný signál do CI logu (žádost z review PR #16), ne o nový
mechanismus, který by sám o sobě měnil, jestli build prošel.
**V kódu:** `playwright.config.ts` (projekt `ui-firefox`, komentáře u `ui-chromium-exclusive`),
`tests/ui/*.ui.spec.ts`, `tests/ui/smoke.ui.spec.ts`, `src/ci-reporter.ts`.

## Kontrolní otázky – Fáze 5a

Odpověz vlastními slovy.

1. `sessions-setup-firefox` má v `dependencies` i `sessions-setup-chromium`, přestože firefoxová
   přihlášení s chromiovými nijak jinak nesouvisí. Proč tahle závislost existuje?

2. `api` a `db` projekty teď závisí na obou projektech `sessions-setup-*`, ne jen na jednom. Jaký
   problém se tím řešil a jak se na něj přišlo?

3. TC-TRF-08 jednou spadlo na čtení zůstatku přes API, ale nepodařilo se to zopakovat. Proč nestačilo
   jen přidat `toPass()` okolo toho čtení, aniž by se nejdřív ověřilo pořadí čtení a zápisu v kódu?

4. Proč je nebezpečné, když selhání jednoho prohlížeče způsobí, že testy druhého vůbec neběží, a
   přitom CI zůstane zelené? (TODO — odpověď doplní autor.)

## Fáze 6

Fáze 6 nepsala nový testovací kód — přepsala, jak projekt vypadá navenek (README, CV/LinkedIn text,
pohovorová příprava), a formálně zavřela fázi 5: 5a je hotová, 5b–5d (noční běh, dashboard po
vrstvách a prohlížečích, TC-SEC-08) se nerealizují jako samostatná fáze a místo toho jsou v
Roadmapu jako možné další kroky.

**Co je "ověřené číslo" a proč na tom repo trvá.** V README je jen jedno číslo o počtu testů (243),
a je k němu napsáno přesně odkud je — z vlastního shrnutí posledního zeleného CI běhu na `main`
(`243 passed, 0 failed, 0 flaky, 0 did not run`). Rozpad podle vrstvy (API/UI/DB) nebo prohlížeče
do README nešel, protože CI log ho kvůli OQ-15 (dočasné opatření okolo S-001) nevypisuje a lokální
ověření přes `test-results/results.json` nebylo v tu chvíli možné (Docker neběžel). Místo odhadu
("zhruba polovina jsou UI testy") zůstalo v README jen to jedno ověřené číslo — i nehotová, ale
pravdivá informace je lepší než hotová, ale vymyšlená.

**V kódu:** README.md, `docs/roadmap.json`, `private/` (mimo git, viz `.gitignore`).

## Kontrolní otázky – Fáze 6

Odpověz vlastními slovy.

1. V README je věta o bezpečnostním nálezu bez ID, popisu nebo jakéhokoli detailu. Proč je důležité
   tohle dodržet i v neformální řeči (třeba na pohovoru), ne jen v psaném textu repa?

2. Proč je v "At a glance" jen jedno ověřené číslo (243) a ne rozpad po vrstvách, přestože by rozpad
   vypadal lépe? Co by se mohlo stát, kdyby se ten rozpad jen odhadl?

3. README popisuje projekt jako "medior v manuálním testování, junior v automatizaci". Co konkrétně
   by bylo nepřesné tvrdit navíc, a proč by to při pohovoru spíš uškodilo než pomohlo?

## Fáze 7

Fáze 7 opravila testy, které byly zelené, ale málo dokazovaly, a automatizovala většinu scénářů, které
čekaly. Největší poučení je, že zelený test nestačí, dokud neuvidíš, že umí spadnout.

**Pozitivní kontrola.** Test „B nevidí data A“ je k ničemu, když B vůbec není přihlášen: nevidí nic
z jakéhokoli důvodu. Proto TC-SEC-29 nejdřív ukáže, že B vidí svůj vlastní účet, a až potom, že nevidí
cizí. Stejně TC-SEC-07 nejdřív vytvoří token s platným CSRF a ověří ho v seznamu, a teprve pak ukáže,
že požadavek bez CSRF žádný nevytvořil.

**Jednorázový uživatel.** Test, který mění uživatele (heslo, 2FA, relace), se nesmí dotknout uživatelů A
a B, na kterých stojí zbytek sady. Vzniká proto uživatel C, který se smaže ve `finally`. Registrace se
otevře jen na dobu testu a zavře také ve `finally`. Při sabotáži testu SEC-03 jsem to zažil: chyba
nastala před obnovením a registrace zůstala otevřená, dokud jsem ji neuzavřel ručně přes API.

**TOTP.** Kód pro dvoufaktorové přihlášení je HMAC-SHA1 z tajného klíče a čísla 30sekundového kroku.
Stačí `node:crypto`, žádná knihovna. Firefly nepřijme znovu kód, který se použil při zapnutí, proto se
při přihlášení bere další krok. Tajný klíč se nesmí dostat do trace ani reportu, test má vypnuté
trace, screenshot i video.

**Co popisuje test.** TC-HIS-11 ukázal, že filtry „před“ a „po“ zahrnují hraniční hodnotu, ačkoli
dokumentace říká „before“ a „after“. Test popisuje skutečné chování a rozpor je v nálezu F-014. Dokud
nikdo nerozhodne, co je správně, test nesmí tvrdit ani jednu stranu jako pravdu o záměru.

**Čísla.** README psalo 237 a „setup steps not counted“. Skutečný běh ukázal, že 4 kroky přípravy a
úklidu v tom počtu jsou, jen společný projekt `setup` ne. Věta je opravená a čísla se čtou z běhu.
Dashboard navíc počítal požadavek jako pokrytý i tehdy, když v matici stála jen poznámka za pomlčkou;
oprava a test jsou v této fázi.

## Kontrolní otázky – Fáze 7

Odpověz vlastními slovy.

1. Proč test „B nevidí data A“ potřebuje pozitivní kontrolu, a co by se stalo bez ní?
2. Proč se uživatel C maže ve `finally`, a proč se registrace zavírá na dvou místech (test a fixture)?
3. Dashboard počítal požadavek jako pokrytý podle toho, že buňka není jen pomlčka. Proč je to špatné a
   jak jsi poznal, že nová podmínka je správná?
