Fáze 2A – API klient a API testy pro TRX, TRF a ACC. Začni z aktuálního main,
nová větev phase-2a-api. Toto zadání ulož do docs/prompts/FAZE-2A.md.

0. Drobnost z fáze 1: do seznamu nových souborů v docs/phase-reports/FAZE-1.md doplň
   docs/prompts/FAZE-1-REVIEW.md.

1. API klient a pomocníci (src/):
   - malé typované funkce pro účty a transakce nad fixture `api`
     (vytvořit, číst, upravit, smazat, zůstatek účtu),
   - továrna testovacích dat: názvy qa-<runId>-…, účet A se zůstatkem 100 k minulému datu,
   - úklid po každém testu (fixture), včetně automaticky vzniklých účtů nákladů a příjmů,
   - převod částek na centy pro porovnání.
   Drž se pravidel v "Společná pravidla pro API scénáře" v docs/TEST_CASES.md.

2. Testy: všechny scénáře s vrstvou API a fází 2 v oblastech TRX, TRF a ACC.
   - Scénáře "čeká OQ-xx" neautomatizuj, v reportu jen uveď proč.
   - Scénáře "ověřit": nejdřív ověř chování. Když sedí, automatizuj a změň stav.
     Když nesedí nebo je nejasné, test nepiš a zapiš to do OPEN_QUESTIONS.md.
   - Scénář "připraven", který se chová jinak než očekávání: test NEUPRAVUJ tak, aby prošel.
     Vrať ho do "ověřit" a zapiš do OPEN_QUESTIONS.md. Potvrzenou chybu zapiš do FINDINGS.md.
   - Název testu začíná ID scénáře a je anglicky. Datové sady (např. TC-TRX-03) jako
     parametrizace, každá hodnota je samostatný test.

3. Každý nový test musí aspoň jednou spadnout na dočasně rozbitém očekávání.
   V reportu u každého napiš, co jsi rozbil.

4. Stabilita: z čistého stavu env:down → env:up → lint, typecheck, test. Pak API testy
   pusť 3× za sebou (--repeat-each=3) a paralelně. Všechno musí projít.

5. Dokumenty: stav "hotovo" v TEST_CASES.md, poslední sloupec a souhrny v TRACEABILITY.md,
   nové pojmy a 3 kontrolní otázky do LEARNING.md, řádek fáze 2A do AI_WORKFLOW.md,
   report docs/phase-reports/FAZE-2A.md podle vzoru fáze 1.

6. Commit po logických krocích, push, otevři draft PR "Phase 2A: API tests (TRX, TRF, ACC)"
   a zastav se. Napiš mi jen: kolik testů vzniklo, kolik scénářů zůstalo a proč,
   a jestli se objevil nějaký nález.

---

## Doplnění zadání

B. Jednorázová výjimka: PR #2 sluč sám, merge commitem (ne squash). Review fáze 1
je hotové a schválené. Výjimku zapiš do docs/AI_WORKFLOW.md k fázi 1.

Postup:
1. Commitni a pushni odpovědi v LEARNING.md do PR #2, počkej na zelené CI.
2. Sluč PR #2, přepni se na aktuální main.
3. Pokračuj rovnou fází 2A podle celého zadání. Na nic dalšího nečekej.

Commituj a pushuj po každém hotovém kroku (bod 0, API klient, každá oblast testů,
dokumenty, report), ne až na konci. Zastav se až po otevření draft PR fáze 2A.
PR fáze 2A nemerguj, ten sloučím já po review.
