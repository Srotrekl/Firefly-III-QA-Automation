## Opravy po review (PR #3)

Review fáze 2A (PR #3). Opravy ve stejné větvi, pak se zastav.

1. TC-TRX-11 a TC-TRX-12 už nečekají na rozhodnutí. Zautomatizuj je jako testy skutečného chování s těmito pravidly:
   - TC-TRX-11 (0.001): přijatelné je buď 422 s chybou u amount, nebo uložení přesně podle pravidla, které je vidět v odpovědi. Pokud API 0.001 přijme a uloží jako 0.00 (zatímco 0 odmítá, viz TC-TRX-03), test má selhat a zapiš to jako F-003 (nekonzistentní validace částky) se všemi důkazy. Pak test označ test.fail() s odkazem na F-003, aby CI zůstalo zelené a nález byl vidět v reportu.
   - TC-TRX-12 (velká částka): zkus 999999999999.99 a vyšší řády. Přijatelné je 422, nebo uložení přesně stejné částky (porovnej v centech, toCents). Nepřijatelné je 500 nebo uložená jiná částka. Hranici, kde se chování mění, zapiš do OPEN_QUESTIONS a OQ-04/OQ-05 uzavři.
2. TC-ACC-01: použij fixture data. Kdyby API účet bez jména nečekaně vytvořilo, test ho po sobě musí smazat podle id z odpovědi.
3. scripts/repro-f001.mjs: BASE_URL ber z docker/.env (APP_URL), ne natvrdo.
4. F-001 před nahlášením: ověř na Docker Hub a v GitHub releases firefly-iii/firefly-iii, že 6.7.14 je nejnovější stabilní verze, a projdi release notes novějších verzí (pokud existují), jestli neobsahují opravu hledání účtů nebo „Amount is NULL“. Výsledek zapiš do FINDINGS.md k F-001 (řádek „Ověřeno na nejnovější verzi“).
5. Aktualizuj TEST_CASES, TRACEABILITY, report FAZE-2A (sekce „Opravy po review“) a LEARNING.md (vysvětli: race condition, test.fail(), proč úklid nesmí záviset na hledání, které má bug).
6. Z čistého stavu: lint, typecheck, npm test, API testy --repeat-each=3. Push, zelené CI, nemerguj, zastav se a napiš shrnutí.

---

## Rozhodnutí k fázi 2A

1. F-003: zapiš do FINDINGS.md nález s nízkou závažností: validační hláška uvádí „≤ 10019092020“, ale aplikace tuto hodnotu odmítne (off-by-one mezi hláškou a validací). Kroky, očekávání, skutečnost, verze, důkaz (request + response). Připrav i anglický návrh textu issue. OQ k tomu uzavři s odkazem na F-003.
2. Zpřesni testy podle skutečného chování (už nepřijímat obě varianty):
   - TC-TRX-11: 0.001 se uloží přesně (ověř v odpovědi) a po 10 výdajích 0.001 klesne zůstatek přesně o 0.01.
   - TC-TRX-12: hraniční hodnoty: 10019092019.99 se uloží přesně (v centech), 10019092020 i vyšší hodnota → 422 s chybou u amount. Hranici měj jako jednu konstantu s komentářem, odkud je.
   - Proveď krok „test musí spadnout“.
3. Aktualizuj popis PR #3 (počty scénářů a testů, TC-TRX-11/12 automatizované, F-001 až F-003).
4. V LEARNING.md vyplň odpovědi na 3 kontrolní otázky fáze 2A: krátce, jednoduše, česky, pravdivě podle toho, jak projekt skutečně funguje.
5. Z čistého stavu lint, typecheck, npm test, API --repeat-each=3. Push, počkej na zelené CI.
6. VÝJIMKA schválená autorem i pro tento PR: po zeleném CI mergni `gh pr merge 3 --merge --delete-branch`, přepni na main, pull, ověř zelené CI na main. CLAUDE.md neměň.
7. Napiš 3 věty shrnutí a zastav se.
