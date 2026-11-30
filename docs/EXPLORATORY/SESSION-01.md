# Explorativní testování – sezení 01

Explorativní testování je zkoušení aplikace bez předem napsaných očekávaných výsledků: zkoušíš, díváš se,
co se stane, a podle toho vymýšlíš další pokus. Zapisuj hned a heslovitě do tří sloupců
„Zkusil / Stalo se / Divné?“, celé věty nejsou potřeba. U všeho divného udělej screenshot a rozhodování,
jestli je to chyba, nech na později.

| Datum | Tester | Verze Firefly III | Prohlížeč | Čas od–do |
|---|---|---|---|---|
| | 2026-11-30 | | 6.7.14 | Chrome | od 14:20, ukončeno po několika minutách |

**Stav sezení: ukončeno předčasně.** Proběhla jen příprava a tři pokusy v bloku 3 (částka výdaje).
U ostatních bloků a u postřehů A–D není zapsaný žádný výsledek. Řádky v tabulce zapsal Claude Code podle zpráv
a screenshotů od autora; sloupec „Divné?“ autor nevyplnil.

Doporučení: [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md) a [REQUIREMENTS.md](../REQUIREMENTS.md) si přečti
**až po sezení**, ať tě předem neovlivní.

## Příprava (asi 5 minut, nepočítá se do 60)

1. V PowerShellu ve složce projektu spusť `npm run env:down` a potom `npm run env:up`.
   **Pozor:** `env:down` maže všechna data. Během sezení ho už nespouštěj.
2. Otevři <http://localhost:8080>. Zobrazí se registrace.
3. E-mail a heslo vezmi z `docker/.env` (`TEST_USER_EMAIL`, `TEST_USER_PASSWORD`).
   S nimi budou dál fungovat i automatické testy.
4. Na obrazovce „Getting started“ nejdřív zkontroluj postřeh A (dole). Potom vyplň „Bank name“
   `QA Bank`, „Balance“ `1000` a klikni „Submit“.
5. Okno s průvodcem zavři křížkem nebo „Close Tour“. Objevuje se i na dalších stránkách.

Screenshoty ukládej do `docs/EXPLORATORY/screenshots/` s názvem podle bloku, třeba `S01-TRX-1.png`.
Repo je veřejné: na screenshotu nesmí být heslo ani token.

---

## Blok 1 – AUTH: přihlášení (~10 min)

**Cíl:** zjistit, jestli se dovnitř dostane jen ten, kdo tam patří.

**Kde:**
- přihlášení: <http://localhost:8080/login>
- odhlášení: levé menu → **Logout**
- účet: ikona postavy vpravo nahoře → **Profile** → „Change your password“, „Logout all other sessions“,
  „Enable multi-factor authentication“

**Vyzkoušej:**
1. Špatné heslo jednou, potom pětkrát po sobě. Když tě aplikace dočasně nepustí, zapiš po kolikátém
   pokusu a na jak dlouho.
2. Prázdný e-mail i heslo → „Sign in“.
3. Neexistující e-mail s libovolným dlouhým heslem. Porovnej hlášku s bodem 1.
4. Správné údaje, ale e-mail VELKÝMI písmeny a s mezerou na konci.
5. Přihlas se, odhlas se přes „Logout“, stiskni v prohlížeči **Zpět** a potom **F5**.
6. Odhlášený otevři přímo <http://localhost:8080/accounts/asset> a <http://localhost:8080/profile>.
7. „I forgot my password“ s existujícím a s neexistujícím e-mailem. Porovnej.
8. „Change your password“: nové heslo `short123`, potom stejné jako staré.
   **Heslo nakonec nech původní**, jinak automatické testy uživatele nepřihlásí.

| Zkusil | Stalo se | Divné? (ano/ne) | Screenshot |
|---|---|---|---|
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |

---

## Blok 2 – ACC: účty (~10 min)

**Cíl:** ověřit, že účet jde založit, upravit a smazat a že zůstatky dávají smysl.

**Kde:**
- levé menu → **Accounts** → **Asset accounts** → tlačítko „Create a new asset account“
- u řádku účtu tlačítko **Actions** → „Edit“, „Delete“, „Reconcile this account“

**Vyzkoušej:**
1. Nový účet s prázdným názvem.
2. Účet s názvem `QA Bank` (už existuje), potom `qa bank` a `QA Bank ` (mezera na konci).
3. „Opening balance“ `100` bez data, potom s datem, potom s datem v budoucnosti.
4. „Opening balance“: `-5`, `0.001`, `999999999999`, `abc`.
5. Název o 300 znacích, název `<script>alert(1)</script>`, název s emoji a diakritikou.
6. Dva účty se stejným IBAN `CZ6508000000192000145399`, potom IBAN `XX00`.
7. Založ účet `Smazat`, udělej z něj převod na `QA Bank`, přejmenuj ho a zkontroluj, co ukazuje převod.
8. Smaž účet `Smazat` (má transakce). Co stránka nabízí? Jak se změnil zůstatek `QA Bank`?

| Zkusil | Stalo se | Divné? (ano/ne) | Screenshot |
|---|---|---|---|
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |

---

## Blok 3 – TRX: výdaje a příjmy (~10 min)

**Cíl:** zjistit, jaké hodnoty aplikace přijme a jestli po každé změně sedí zůstatek.

**Kde:**
- ikona **⊕** vpravo nahoře → „Create new withdrawal“ (výdaj) / „Create new deposit“ (příjem)
- seznamy: levé menu → **Transactions** → **Expenses** / **Revenue / income**
- u řádku **Actions** → „Edit“, „Delete“, „Clone“, „Clone and edit“

**Vyzkoušej:**
1. Výdaj s částkou `0`, `0.01`, `-5`.
2. Částky `0.001`, `1.005`, `999999999999`.
3. Částky `abc`, `10,50` (s čárkou), prázdné pole.
4. Prázdný „Description“, prázdný „Source account“, prázdný „Destination account“.
5. Datum v budoucnosti (zkontroluj dnešní zůstatek). Datum starší než založení účtu.
6. Výdaj vyšší, než je zůstatek účtu.
7. Zapiš si zůstatek, udělej výdaj, uprav částku, smaž ho. Po každém kroku spočítej zůstatek ručně.
8. Dvakrát rychle klikni na „Submit“. Potom vytvoř stejnou transakci přes „Clone“.

| Zkusil | Stalo se | Divné? (ano/ne) | Screenshot |
|---|---|---|---|
| Výdaj z QA Bank, pole částky prázdné (šedé „0.00“) | Neuloženo, hláška „The transaction amount field is required.“ | | |
| Výdaj z QA Bank, částka `0` | Hláška, že částka musí být víc než nula | | |
| Další pokus podle zadání měl být s částkou `-5`; skutečně zadaná hodnota nepotvrzena | „Success! Successfully created new transaction "Test 1"“; v databázi je výdaj 5,00 € | neověřeno ([OQ-10](../OPEN_QUESTIONS.md)) | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |

---

## Blok 4 – TRF: převody (~10 min)

**Cíl:** ověřit, že převod změní správně oba účty a nejde zneužít.

**Kde:**
- **⊕** → „Create new transfer“
- levé menu → **Transactions** → **Transfers**
- zůstatky: **Accounts** → **Asset accounts**

**Vyzkoušej:**
1. Převod `20` z `QA Bank` na `QA Bank savings account`. Zapiš oba zůstatky před a po.
2. Převod, kde zdroj i cíl je stejný účet.
3. Jako cíl napiš obchod z některého výdaje a potom úplně nový vymyšlený název.
4. Částky `0`, `-5`, `0.01`, `0.001`.
5. Převod vyšší, než je zůstatek zdrojového účtu.
6. Uprav hotový převod: změň částku, potom prohoď zdroj a cíl.
7. Smaž převod a zkontroluj oba zůstatky.
8. Převod s datem v budoucnosti.

| Zkusil | Stalo se | Divné? (ano/ne) | Screenshot |
|---|---|---|---|
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |

---

## Blok 5 – BUD: rozpočty (~10 min)

**Cíl:** zjistit, jestli rozpočet správně počítá, kolik je utraceno a kolik zbývá.

**Kde:**
- levé menu → **Budgets** → „Create a budget“ (první) nebo „New budget“
- částka rozpočtu: pole ve sloupci **Budgeted** v řádku rozpočtu
- období: šipky v části „Period navigator“
- přiřazení: ve formuláři výdaje nabídka „(no budget)“

**Vyzkoušej:**
1. Rozpočet bez názvu. Dva rozpočty se stejným názvem.
2. „Budgeted“: `0`, `-5`, `0.01`, `999999999999`, `abc`, smazat pole.
3. „Budgeted“ `100`, výdaj `25` s tímto rozpočtem. Zkontroluj „Spent“ a „Left“.
4. Výdaj s datem poslední den měsíce `23:59` a první den dalšího měsíce `00:00`. Kam se započítají?
5. Výdaj `200`, kterým rozpočet překročíš.
6. Zkus přiřadit rozpočet k příjmu a k převodu.
7. U výdaje změň částku, potom odeber rozpočet, potom výdaj smaž.
8. Smaž rozpočet, na kterém jsou výdaje. Co se stane s výdaji?

| Zkusil | Stalo se | Divné? (ano/ne) | Screenshot |
|---|---|---|---|
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |

---

## Blok 6 – HIS: historie a vyhledávání (~10 min)

**Cíl:** ověřit, že filtry ukážou přesně ty transakce, které mají.

**Kde:**
- období: datum v horní liště → **Custom range** → „Submit“
- seznam: **Transactions** → **All transactions** → odkaz „Show everything“
- hledání: pole „Search...“ v levém menu (otevře stránku hledání)
- reporty: **Reports** → „Report type“, „Included accounts“, „Date range“ → „Submit“

**Nejdřív založ tři výdaje:** `1` s datem poslední den minulého měsíce `23:59`, `2` s datem první den
tohoto měsíce `00:00` a `3` s datem poslední den tohoto měsíce `23:59`. Trojce dej kategorii `Test`.

**Vyzkoušej** (datum v hledání piš `RRRR-MM-DD`):
1. „Custom range“ od prvního do posledního dne měsíce. Které z částek 1, 2, 3 vidíš?
2. „Custom range“ jen na jeden den (první den měsíce).
3. Hledání `date_on:`, `date_before:`, `date_after:` s krajním dnem.
4. Hledání `amount:2`, `more:2`, `less:2`.
5. Hledání `category_is:Test`, potom spolu s `amount:2`.
6. Hledání části popisu, popisu s diakritikou a stejného slova jinou velikostí písmen.
7. Prázdný výsledek: nesmyslné slovo a období bez transakcí.
8. Neplatné dotazy: `date_on:2026-13-45`, `amount:abc`, prázdné hledání.

| Zkusil | Stalo se | Divné? (ano/ne) | Screenshot |
|---|---|---|---|
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |

---

## Už známé postřehy – ověř vlastníma očima

Pocházejí z [OQ-03](../OPEN_QUESTIONS.md). Zatím to nejsou potvrzené nálezy.

| | Postřeh | Jak ověřit | Vidím to? | Poznámka |
|---|---|---|---|---|
| A | Pole „Balance“ v prvním nastavení nemá přístupný název. | V přípravě (krok 4) klikni na nápis „Balance“. Skočí kurzor do pole? Porovnej s nápisem „Bank name“. | | |
| B | Pole „Name“ v okně pro nový token nemá přístupný název. | Ikona postavy → **Remote access and tokens** → „Create new token“, klikni na nápis „Name“. Token vytvářet nemusíš. | | |
| C | Dokumentace popisuje tokeny na jiném místě. | [Návod k API](https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/how-to/firefly-iii/features/api.md) uvádí „Options > Profile > OAuth“. Najdi to tak v aplikaci. | | |
| D | Zablokovaná registrace vypadá jako pád aplikace („Firefly III broke“). | Odhlas se a otevři <http://localhost:8080/register>. | | |

## Shrnutí po sezení

- Nejzajímavější 3 věci:
- Co zbylo nebo chci prozkoumat víc:
- Otázky, na které neznám odpověď:
