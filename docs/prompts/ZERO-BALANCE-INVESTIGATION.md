Zastav se, přepni na high effort. Tohle už není jednorázová věc: stejný symptom (čekáme částku,
dostaneme 0) má TC-ACC-13 ve fázi 3, TC-TRF-08 v 5a a teď další testy na čistém main. To je vzorec.

Postup:
1. PR 5a zatím neotvírej. Vyšetření dělej v samostatné větvi (např. investigate-zero-balance), mimo
   scope 5a.
2. Najdi společného jmenovatele: které testy padají, jakým helperem čtou zůstatek
   (balanceInCents?), jaký endpoint/parametry (date?, start/end?), kdy přesně čtou vůči zápisu.
3. Ověř hypotézy, každou zvlášť a s důkazem:
   a) cache zůstatků ve Firefly III nevalidovaná při souběhu
   b) datum/timezone: transakce s datem „dnes" vs. čtení zůstatku k jinému datu (UTC vs.
      Europe/Prague)
   c) čtení před dokončením zápisu (pořadí v testu)
4. Zkus reprodukci cíleně: celá suite --repeat-each=10 --workers=8, zachyť trace u každého
   selhání.
5. Výsledek: pokud je to chyba aplikace → nový nález s reprodukcí. Pokud chyba testů → oprava v
   samostatném PR. Až pak dokončíme 5a.
Report mi pošli, než cokoli opravíš.

---

Po reportu (žádná hypotéza a)/b)/c) se nepotvrdila; skutečná příčina: `.fill()` na poli částky
občas neudrží hodnotu do odeslání formuláře), schváleno takto:

Schváleno, oprava v nové větvi (např. fix-fill-verify), samostatný PR:

1. Společný helper fillAndVerify(locator, value): fill + ověření toHaveValue(value), celé obalené
   v toPass() s krátkým timeoutem, aby se při ztrátě hodnoty pole vyplnilo znovu (samotné
   toHaveValue jen čeká, znovu nevyplní).
2. Použij ho ve VŠECH page objects, kde se pole vyplňuje a pak odesílá formulář – ne jen
   fillOpeningBalance() a fillAmount() (popis, datum, účty…). Seznam míst dej do reportu.
3. Ověř, jestli testy nesdílejí jeden browser context mezi souběžnými stránkami (focus stealing).
   Pokud ano, napiš to; pokud ne, mechanismus nech jako neprokázaný, nehádej.
4. Fail-once: scratch repro --repeat-each=40 --workers=8 před opravou (selhání) a po opravě
   (0 selhání). Výsledky do reportu.
5. Do LEARNING.md/AI_WORKFLOW.md: TC-ACC-13 ve fázi 3 označen „vyřešeno kolaterálně" bez důkazu –
   skutečná příčina nalezena až teď. Pravidlo: nereprodukovaný pád se nikdy neuzavírá jako
   vyřešený.
6. Scratch soubor po ověření opravy smaž, necommituj ho.
7. Lint, typecheck, plný běh, PR, nemerguj.

TC-SEC-15 až potom, jako samostatné vyšetření. Pak dokončíme 5a.
