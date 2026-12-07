# TC-TRF-08: jediný zaznamenaný výskyt, nereprodukováno

Zachyceno 2026-12-05 během `--repeat-each=5` na projektech `setup`, `sessions-setup-chromium`,
`sessions-setup-firefox`, `api`, `ui-chromium`, `ui-firefox` (fáze 5a, po serializaci `api`/`db` proti
oběma prohlížečům). Playwrightův `error-context.md` z tohoto běhu, přepsáno sem po faktu — binární
`trace.zip` a `test-failed-1.png` z `test-results/` toho konkrétního běhu už nejsou k dispozici
(adresář byl mezitím smazaný dalším `Remove-Item` před dalším během, viz FAZE-5A.md).

## Chyba

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: 2000
Received: 0
```

Na řádku `expect(await balanceInCents(api, destination.id)).toBe(2000);` v
`tests/ui/e2e.ui.spec.ts` (TC-TRF-08).

## Stav stránky v okamžiku selhání (ui-firefox)

Snapshot ukazoval úspěšně vytvořenou transakci (journal `#4933`, popis
`qa-mxahdi59-565c5f-e2e-transfer`), hlášku „Success!“, a správně obě strany:
- Source account: `qa-mxahdi59-565c5f-source`
- Destination account: `qa-mxahdi59-565c5f-destination`
- Total amount: `-€20.00`

Tedy UI i (podle pozdější DB kontroly v tomtéž testu, která prošla) databáze souhlasily se správným
výsledkem. Jen tohle jedno čtení `balanceInCents(api, destination.id)` vrátilo 0 místo 2000.

## Co bylo ověřeno

1. **Pořadí čtení vs. zápisu** (vyžádáno při review): `NewTransactionPage.submitAndGetId()`
   (`src/pages/new-transaction.page.ts:87-109`) čeká na `route.fetch()` (řádek 94) — to je skutečný
   POST na server, který se vrátí až po dokončení zápisu (Laravel/PHP je na jeden request
   synchronní). Tělo i stav se uloží do `captured` (řádek 98) a `submitAndGetId()` se vrátí až poté,
   co `captured` má délku 1 (řádek 103). `balanceInCents` se v testu volá až po `await
   newTransaction.submitAndGetId()` se vrátí — čtení tedy prokazatelně probíhá až po dokončeném
   zápisu, ne souběžně s ním. Pořadí v testu je v pořádku, nejde o chybu testu.
2. **Přímá reprodukce cache lagu**: scratch test (`balanceInCents` zavolaný 20× hned po transferu),
   spuštěný pod stejnou zátěží (týž běh `api`+`ui-chromium`+`ui-firefox`, `--repeat-each=20`) — všech
   20 čtení vrátilo správně 2000. Žádný zpožděný/cachovaný zůstatek nenalezen.
3. **Opakování samotného TC-TRF-08**: `--repeat-each=30` na obou prohlížečích (60 běhů TC-TRF-08
   celkem) — všech 60 prošlo.
4. **Hledání cache v aplikaci**: `grep -rln 'Cache::remember' app/` v běžícím kontejneru nic nenašlo
   v cestě k výpočtu zůstatku účtu.

## Závěr

Jeden neopakovatelný výskyt z 559+ běhů kombinovaného `api`+`ui-chromium`+`ui-firefox` v této fázi,
nereprodukovaný přímým cíleným testem (20× po sobě) ani opakováním stejného scénáře (60×). Nejde o
chybu v pořadí testu ani o prokázaný lag na straně API. Do F-002 nezapisováno (jiný symptom – špatný
zůstatek bez chybové odpovědi, ne 500/deadlock). Pokud se objeví znovu (např. v nočních bězích fáze
5b), založit nový nález.
