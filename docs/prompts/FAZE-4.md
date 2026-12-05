Schváleno, mergni PR #11 a smaž větev.

Pak start fáze 4 („schváleno, začni"):
1. Nová větev z aktuálního main (např. phase-4-db-e2e).
2. `git stash pop` stashe „faze-4-plan-tc-17-18" do této větve.
3. Oprav popis TC-TRX-14 (sjednotit s původním „součet obou stran
   vlastních transakcí je 0") a doplň TC-TRX-18: deleted_at IS NULL
   + opening balance.
4. Implementuj podle schváleného plánu: TC-TRX-14, TC-TRX-18 (DB),
   TC-TRX-15, TC-TRF-08, TC-TRX-17 (E2E), DB/E2E fixture, nový
   Playwright projekt, roadmap.json (fáze 0-3b done).
5. Pouze read-only DB přístup (qa_readonly). U SQL čtení po UI akci
   použij toPass() místo pevných čekání.
6. Každý nový test aspoň jednou spadne. Kontrola TEST_CASES vs. DoD
   před PR (nové pravidlo z 3b).
7. Report FAZE-4.md, LEARNING.md otázky (bez odpovědí), AI_WORKFLOW.md.
   Lint, typecheck, čistý běh od env:down/env:up, PR, nemerguj.

(Poznámka: bod 4 zmiňuje „nový Playwright projekt“ pro E2E testy — po otázce autorovi
zůstaly TC-TRX-15/TRF-08/TRX-17 v existujícím projektu ui-chromium, nový projekt
nebyl funkčně nutný, viz FAZE-4.md a AI_WORKFLOW.md.)
