Firefly-III-QA-Automation: začínáme FÁZI 3 (UI) podle docs/PROJECT_PLAN.md, sekce 7.

Před začátkem:
- Ulož tento prompt do docs/prompts/FAZE-3.md (stejně jako u předchozích fází).
- Přečti CLAUDE.md, PROJECT_PLAN.md, TEST_CASES.md, TRACEABILITY.md a report FAZE-2B.md.
- Založ větev faze-3-ui z aktuálního main.

Rozsah:
1. Page Objects v tests/ui/ pro stránky, které toky potřebují (login, účty, transakce, převod, filtr/hledání). Žádné selektory přímo v testech. Preferuj getByRole / getByLabel, CSS a XPath jen když jinak nejde (u každé výjimky komentář proč).
2. UI testy klíčových toků: login (úspěch + chybné heslo), založení účtu, založení transakce, převod mezi účty, filtr/hledání transakcí. Každý test navaž na existující TC-xxx z TEST_CASES.md a doplň TRACEABILITY.md. Když pro tok TC chybí, nepiš ho potichu: přidej TC a v reportu to uveď.
3. Bezpečnost v UI (oblast SEC): uživatel B v UI nevidí data uživatele A (seznam účtů, detail přes přímou URL s id A). Označ @security. Každý takový test nejdřív ověří, že A to vidí.
4. Testovací data připravuj přes API (rychlé a stabilní), přes UI jen to, co se testuje.
5. Žádné waitForTimeout ani pevné pauzy. Čekej na stav stránky.

Definition of Done:
- `npx playwright test --project=ui --repeat-each=5` projde bez flaky testu. Výsledek dej do reportu.
- lint + typecheck zelené, CI zelené, dashboard ukazuje UI testy.
- UI tvoří zhruba 25 % testů (cíl z plánu), napiš skutečný poměr.
- Pokud najdeš chybu aplikace, zapiš ji do docs/FINDINGS.md jako F-010+ stejným formátem. Pokud by šlo o bezpečnostní problém, NEZAPISUJ ho do repa ani do PR, zastav se a napiš mi.

Na konci:
- Report docs/phase-reports/FAZE-3.md (co je hotové, co ne a proč, výsledek repeat-each=5, odchylky od plánu).
- 3–5 kontrolních otázek do docs/LEARNING.md, na které odpovím já.
- Commit, push, otevři PR. NEMERGUJ, merguje autor.
