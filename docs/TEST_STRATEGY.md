# Testovací strategie

## Co a proč

Testujeme Firefly III 6.7.14 jako hotovou aplikaci, neupravujeme ji. Nejdůležitější je, aby **peněžní
údaje byly správné** (zůstatky, převody, rozpočty) a aby se k nim **nedostal cizí člověk**.

## Vrstvy

| Vrstva | Podíl (cíl) | Co ověřuje | Proč |
|---|---|---|---|
| API | asi 60 % | pravidla, validace, výpočty | rychlé a stabilní |
| UI | asi 25 % | klíčové kroky uživatele, přihlášení | pomalejší a křehčí, jen to podstatné |
| DB a E2E | asi 15 % | že data v databázi opravdu sedí | málo testů, silný důkaz |

Aktuální rozdělení scénářů je v [TRACEABILITY.md](TRACEABILITY.md).

## Techniky návrhu

| Technika | Příklad scénáře |
|---|---|
| hraniční hodnoty | TC-TRX-06 (nejmenší částka), TC-TRX-12, TC-HIS-01, TC-HIS-11 |
| třídy ekvivalence | TC-TRX-03 (nula, záporná, text, prázdná) |
| negativní testy | TC-ACC-01, TC-TRF-02, TC-TRF-04 |
| stavové přechody | TC-TRX-07 a 08 (vytvořit, upravit, smazat), TC-AUTH-06 |
| oprávnění | TC-AUTH-01, TC-SEC-01, TC-SEC-09 až 25 |
| explorativní testování | [SESSION-01](EXPLORATORY/SESSION-01.md), zatím jen zahájeno |

## Priority

Pořadí automatizace v každé fázi: priorita V, potom S, potom N. Scénáře se stavem `čeká OQ-xx` se
neautomatizují, dokud se nerozhodne očekávání.

## Data a nezávislost

Každý test si data vytvoří přes API, pojmenuje je `qa-<runId>-…`, po sobě je smaže a ověřuje jen je.
Testy běží paralelně a v libovolném pořadí. Částky se porovnávají v centech. Do databáze se jen čte.

## Nálezy

Rozpor s očekáváním se nejdřív zopakuje. Potvrzený jde do [FINDINGS.md](FINDINGS.md) s kroky, verzí
a důkazem, nejasný do [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md). Test se kvůli nálezu neupraví tak, aby
prošel. Do projektu Firefly III nic neodesíláme sami.

## Co netestujeme

Výkon, Data Importer, e-maily, mobilní zobrazení, cizí měny nad rámec TC-BUD-10, instalaci aplikace.

## Rizika

| Riziko | Dopad | Opatření |
|---|---|---|
| Aplikace nemá vlastní zadání, požadavky jsou odvozené | test může potvrdit chybu jako správné chování | zdroj u každého požadavku, nejasnosti v OPEN_QUESTIONS |
| Explorativní testování proběhlo jen zčásti | mohou chybět scénáře | sezení lze kdykoli dokončit, scénáře doplnit |
| Test oprávnění projde jen proto, že adresa je špatně | falešný pocit bezpečí | nejdřív totéž ověří vlastník (kladná kontrola) |
| Změny kurzů ruší souběžné požadavky (F-004) | náhodné pády testů | tyto testy běží samostatně |
| Blokování po neúspěšných přihlášeních | padají nesouvisející testy | TC-AUTH-07 pouštět odděleně |
| Průvodce překrývá stránky | nestabilní UI testy | vyřešit ve fázi 3 (OQ-02) |
| Nová verze Firefly III změní texty nebo databázi | testy spadnou | připnutá verze, SQL jen doplňkově |
