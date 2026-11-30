Fáze 1A – příprava analýzy. Nová větev phase-1-analysis. Ulož toto zadání do docs/prompts/FAZE-1A.md.

1. docs/EXPLORATORY/SESSION-01.md – tahák pro ruční explorativní testování (autor ho bude plnit ručně, ~60 min):
   - Úvod 3 věty: co je explorativní testování a jak zapisovat (heslovitě, „Zkusil / Stalo se / Divné?“).
   - 6 bloků po ~10 minutách: AUTH, ACC, TRX, TRF, BUD, HIS. Každý blok:
     - cíl jednou větou,
     - kde v aplikaci (přesná cesta v menu, ověř v běžící 6.7.14),
     - 5–8 konkrétních věcí k vyzkoušení s hodnotami, např. částky 0 / 0.01 / -5 / 0.001 / 999999999999 / písmena / prázdné pole, datum v budoucnosti, převod na stejný účet, smazání účtu, který má transakce, filtr historie s krajním dnem,
     - prázdnou tabulku: | Zkusil | Stalo se | Divné? (ano/ne) | Screenshot |
   - Na konec seznam „Už známé postřehy“ z OQ-03 (pole bez přístupného názvu, zastaralá dokumentace tokenů, „Firefly III broke“ u registrace), ať je autor ověří vlastníma očima.
2. docs/REQUIREMENTS.md – první verze požadavků REQ-<OBLAST>-NN pro AUTH, ACC, TRX, TRF, BUD, HIS, SEC, odvozená z oficiální dokumentace Firefly III a z chování verze 6.7.14. U každého: popis 1 větou, zdroj (odkaz na docs nebo „ověřeno v aplikaci“), priorita (vysoká/střední/nízká) a zdůvodnění priority. Nic si nevymýšlej, nejistoty patří do OPEN_QUESTIONS.
3. Žádné testy ani TEST_STRATEGY/TEST_PLAN zatím nepiš, to je 1B po explorativním testování.
4. Commit, push, otevři draft PR „Phase 1: analysis“ a zastav se. Napiš mi jen: kde je tahák, kolik REQ vzniklo a co je otevřené.
