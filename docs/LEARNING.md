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
