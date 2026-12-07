# Report – Fáze 5a (Firefox + kontrola flaky testů)

Datum: 2026-12-06 · Větev: `phase-5a-firefox-flaky` · Zadání: [FAZE-5A.md](../prompts/FAZE-5A.md)

## Proč tato fáze existuje

`PROJECT_PLAN.md`/`TEST_PLAN.md` definují fázi 5 jako „paralelní běh, 2 prohlížeče, report online,
noční běh, kontrola flaky testů“, DoD „CI zelené 3× za sebou, report je veřejný“. Autor rozdělil fázi
5 na 5a–5d (zadání k přípravě fáze 5); 5a je první část: druhý prohlížeč (Firefox) a kontrola flaky
testů.

## Co je hotové

| Co | Soubor |
|---|---|
| Projekty `sessions-setup-firefox`, `ui-firefox`, `ui-firefox-exclusive`, `ui-auth-throttle-firefox` | `playwright.config.ts` |
| Soubory relací klíčované i prohlížečem (`user-<a\|b>-<chromium\|firefox>-<slot>.json`) | `src/auth-files.ts`, `src/fixtures/session.fixtures.ts` |
| `sessions.setup.ts` přihlašuje pod `browserName`, ne jen pod slotem | `tests/ui/sessions/sessions.setup.ts` |
| `retries: 1` jen v CI; `flaky: …` řádek v CI logu | `playwright.config.ts`, `src/ci-reporter.ts` |
| Test a fail-once ověření pro „flaky“ řádek | `tests/dashboard/ci-log.dashboard.spec.ts` (TC-DSH-14) |
| `npx playwright install` i pro Firefox | `README.md`, `.github/workflows/ci.yml` |

**DoD splněno:** `--repeat-each=5` na obou prohlížečích (`setup`, `sessions-setup-chromium`,
`sessions-setup-firefox`, `api`, `ui-chromium`, `ui-firefox`) prošlo 255/255, 0 flaky, lint i
typecheck bez chyb (podrobnosti v „Ověření“ níže).

Nové soubory: žádné (jen úpravy existujících) kromě `docs/phase-reports/evidence-5a/` (důkaz
k jednomu neopakovanému výskytu, viz níže).

## Soutěž o PHP-FPM mezi Firefoxem a `api`/`db` (nález při psaní testů)

Fáze 4 už řešila, že `ui-chromium` nesmí běžet souběžně s `api` — appka na sdíleném PHP-FPM poolu
(max 20 procesů) nestíhala obojí najednou. Fáze 5a na to narazila znovu, jinak: `sessions-setup-firefox`
(16 reálných přihlášení přes prohlížeč) závisel jen na `sessions-setup-chromium`, ne na dokončení
`api`, takže Playwright pustil `api` souběžně s Firefoxovým přihlašováním. Při `--repeat-each=5`
na obou prohlížečích to způsobilo ojedinělé 500 chyby v `api` testech (`UndisclosedException`,
`Attempt to read property "data"/"code" on null`) — stejná rodina jako F-002 (souběžné
vytváření/mazání účtů), jen vyvolaná jinou kombinací souběžných požadavků.

**Ověřeno, než se cokoli opravilo:**
- `api` samotný při `--repeat-each=5` (bez Firefoxu) prošel čistě (932/932).
- Kombinace `api`+`ui-chromium`+`ui-firefox` při `--repeat-each=5` dvakrát spadla na různých
  endpointech (piggy bank, account delete) se stejnou chybovou hláškou.

**Oprava:** `api` a `db` teď závisí na obou `sessions-setup-*` projektech (`playwright.config.ts`),
takže žádné reálné přihlášení (Chromium ani Firefox) už neběží souběžně s testy, které appku
zatěžují requesty. Po opravě: `--repeat-each=5` na obou prohlížečích prošlo 2× po sobě bez chyby
(viz „Ověření“).

## Pozorováno jednou, nereprodukováno: TC-TRF-08

Při jednom z `--repeat-each=5` běhů (po výše uvedené opravě) selhalo `TC-TRF-08` na Firefoxu:
`expect(await balanceInCents(api, destination.id)).toBe(2000)` vrátilo `0`. UI stránka i navazující
databázová kontrola v tomtéž testu ukazovaly správný výsledek (transfer proběhl, journal `#4933`,
obě strany správně).

**Co bylo ověřeno, než se cokoli upravilo** (viz [evidence-5a/](evidence-5a/) pro plný zápis):
1. **Pořadí čtení vs. zápisu v kódu**: `submitAndGetId()` (`src/pages/new-transaction.page.ts:87-109`)
   čeká na dokončený `route.fetch()` (skutečný POST) a vrátí se až po něm — `balanceInCents` v testu
   se volá až po tomhle návratu. Čtení tedy prokazatelně neběží souběžně se zápisem.
2. **Přímý repro**: scratch test čtoucí `balanceInCents` 20× po sobě hned po transferu, spuštěný pod
   stejnou zátěží (`api`+`ui-chromium`+`ui-firefox`, `--repeat-each=20`) — všech 20 čtení vrátilo
   správně 2000.
3. **Opakování scénáře**: `TC-TRF-08` samotné, `--repeat-each=30` na obou prohlížečích (60 běhů) —
   všech 60 prošlo.
4. **Hledání cache v appce**: `grep -rln 'Cache::remember' app/` v běžícím kontejneru nic nenašlo
   v cestě k výpočtu zůstatku.

**Závěr:** jeden neopakovatelný výskyt z 500+ běhů, nereprodukovaný cíleně. Nejde o chybu pořadí
v testu ani o prokázaný lag na API. Není zapsáno do F-002 (jiný symptom — špatná hodnota bez chybové
odpovědi, ne 500/deadlock). Testy zůstávají beze změny (žádný přidaný retry bez důkazu, že by něco
řešil). Pokud se objeví znovu (např. v nočních bězích fáze 5b), založí se nový nález.

## Kontrola flaky testů

- `retries: process.env.CI ? 1 : 0` — jen v CI, a jen jednou (lokální retry by schoval skutečnou
  chybu za druhý, čistý pokus).
- `src/ci-reporter.ts` nově vypíše `flaky: <jméno testu>` pro test, který spadl a až na retry prošel
  (`test.outcome() === 'flaky'`), navíc k existujícímu součtu `N flaky` na konci běhu.
- Ověřeno testem (`tests/dashboard/ci-log.dashboard.spec.ts`, TC-DSH-14): spuštěna vymyšlená sada
  s testem, co napoprvé spadne a na retry projde; log obsahuje `failed:` i `flaky:` řádek a součet
  `0 failed, 1 flaky`.
- DoD „0 flaky“: potvrzeno v žádném z `--repeat-each=5` běhů po opravě výše se žádný test neoznačil
  jako flaky.

## Test musí spadnout

| Co | Jak rozbito | Spadlo |
|---|---|---|
| Nový `flaky:` řádek v CI logu | dočasně `if (false && …)` okolo podmínky ve `ci-reporter.ts` | 1 z 1 |
| `ownJournalCount`/`ownTransactionCount` (fáze 4, znovu zkontrolováno) | beze změny v této fázi | – |

(Fáze 5a nepřidala nové testy proti Firefly III, jen upravila konfiguraci a CI reporter — jediný nový
test je `tests/dashboard/ci-log.dashboard.spec.ts`'s „flaky“ scénář výše, proti kterému se testovala
funkce reporteru, ne appka.)

## Ověření

1. `env:down` → `env:up` → `npm run lint` → `npx tsc --noEmit` → `npm test`: 243/243, bez chyb.
2. `npm run test:dashboard`: 41/41.
3. `--repeat-each=5` na `setup`, `sessions-setup-chromium`, `sessions-setup-firefox`, `api`,
   `ui-chromium`, `ui-firefox`: 255/255 (resp. 289/289 a 270/270 v mezikrokách při hledání příčiny
   soutěže o PHP-FPM výše), 0 flaky.
4. `--repeat-each=30` na `TC-TRF-08` (oba prohlížeče): 60/60.

## Nové závislosti

Žádné.

## Otázky a rizika

- `sessions-setup-firefox` i `ui-firefox` čekají na dokončení Chromiovy dávky — běh s oběma prohlížeči
  je tedy sériový, ne souběžný, a trvá úměrně déle (zhruba 2× čas jednoho prohlížeče navíc na
  přihlašování a UI testy). Zrychlení (např. souběžné přihlašování s odděleným throttle-clear oknem)
  by šlo zvážit později, pokud by délka běhu vadila.
- `db` projekt teď taky závisí na `api` (dřív jen na `sessions-setup`) — bez dopadu na jeho vlastní
  testy, jen posouvá jeho start až po `api` doběhne.
- `ui-firefox-exclusive`/`ui-auth-throttle-firefox` běží striktně po svých Chromiových protějšcích;
  stejné `workers: 1`/`fullyParallel: false` jako u Chromia.

## 3 kontrolní otázky pro autora

1. `sessions-setup-firefox` má v `dependencies` i `sessions-setup-chromium`, přestože firefoxová
   přihlášení s chromiovými nijak jinak nesouvisí. Proč tahle závislost existuje?
2. `api` a `db` projekty teď závisí na obou projektech `sessions-setup-*`, ne jen na jednom. Jaký
   problém se tím řešil a jak se na něj přišlo?
3. TC-TRF-08 jednou spadlo na čtení zůstatku přes API, ale nepodařilo se to zopakovat. Proč nestačilo
   jen přidat `toPass()` okolo toho čtení, aniž by se nejdřív ověřilo pořadí čtení a zápisu v kódu?

Odpovídá autor sám (žádné AI odpovědi, viz pravidlo workflow).
