Nová fáze: Dashboard v1 – veřejný QA dashboard na GitHub Pages.
Nejdřív si přečti CLAUDE.md, docs/PROJECT_PLAN.md, docs/phase-reports/FAZE-2B.md a docs/FINDINGS.md. Ulož toto zadání do docs/prompts/DASHBOARD-V1.md. Větev dashboard-v1.

KROK 0 – úprava pravidel v CLAUDE.md (samostatný commit „docs: improve workflow rules“):
1. Nahraď pravidlo „Nemerguj, merguje autor“: „Merguj jen po výslovném pokynu autora „schváleno, mergni“. Pak gh pr merge <číslo> --merge --delete-branch, přepni na main, pull, ověř zelené CI na main.“
2. Do „Na konci každé fáze“ přidej před otevření PR self-review checklist (výsledek zapiš do reportu): žádná tajemství ani obsah private/ v gitu · každý nový test spadl po rozbití · testy nenechaly data (prefix qa- v DB) · čísla v reportu, README a popisu PR souhlasí · TEST_CASES a TRACEABILITY odpovídají kódu · nic mimo zadání.

CÍL
Jeden odkaz pro recruitera. Do 30 sekund musí pochopit: co se testuje, jak to dopadlo, jak důkladné to je a kde jsou detaily. Dashboard poroste s dalšími fázemi (UI testy, videa, Codespaces přidáme později), teď stav po fázi 2.

DATA (nejdůležitější pravidlo: žádné číslo natvrdo)
- Zdroje: Playwright JSON reporter (přidej vedle HTML), docs/TRACEABILITY.md, docs/FINDINGS.md, history.json z nasazeného webu (v CI stáhni, připoj nový běh, max 30 běhů; když neexistuje, začni prázdný).
- Vrstva podle projektu/složky (API, UI, DB, setup se nepočítá), oblast podle ID v názvu testu, tag @security pro bezpečnostní sekci.
- Chybějící data = srozumitelný prázdný stav, nikdy pád ani vymýšlení.
- Skript scripts/build-dashboard.ts → site/index.html + site/data.json, plný Playwright report do site/report/.

OBSAH STRÁNKY (anglicky)
1. Hlavička: „Firefly III – QA Automation“, 1 věta co to je, stav posledního běhu (ikona + text), datum, testovaná verze Firefly III, odkazy GitHub a Full report, přepínač světlý/tmavý režim.
2. 4 KPI dlaždice: tests · pass rate · duration · findings (každá s popiskem, co znamená).
3. Testovací pyramida jako skutečný vizuál (šířka pater podle počtu testů, u patra počet a úspěšnost) + 2 věty proč je API nejvíc.
4. Coverage by area: AUTH, ACC, TRX, TRF, BUD, HIS, SEC → požadavky, pokryté testy, progress bar, výsledek.
5. Security: kolik testů izolace dat, co pokrývají (IDOR, mass assignment, tokeny, únik informací) jednoduchými slovy, výsledek. Nic z private/.
6. Findings: karty F-xxx (ID, název, typ, závažnost jako štítek s textem, stav nahlášení).
7. Trend: sparkline úspěšnosti a doby běhu (tooltip s datem a commitem).
8. Project roadmap: fáze 0–6 se stavem (hotovo / probíhá / plánováno) – čte z jednoho datového souboru, ne natvrdo v HTML.
9. Patička: autor Štěpán Rotrekl, odkaz na repo a docs/AI_WORKFLOW.md (věta: „Built with AI assistance, designed and reviewed by me.“).

DESIGN (musí vypadat profesionálně)
- Čistý „engineering dashboard“ (styl GitHub / Linear / Vercel): hodně místa, jasná hierarchie, žádné efekty pro efekt.
- Statické HTML + CSS + minimum vanilla JS, grafy jako inline SVG ze skriptu, žádný framework, žádné CDN ani externí fonty (system-ui), čísla tabular-nums.
- Světlý i tmavý režim (výchozí podle systému, volba se pamatuje), 1 akcentní barva, stav nikdy jen barvou.
- Responzivní mobil / tablet / desktop (max ~1200 px), animace jen jemné a s prefers-reduced-motion.
- Favicon a Open Graph meta (pěkný náhled odkazu na LinkedInu).
- Přístupnost: sémantické HTML, grafy s textovou alternativou, klávesnice, kontrast WCAG AA. Stránka bez reportu do ~150 kB.

CI
- Build dashboardu po testech i když něco spadne. Nasazení přes actions/deploy-pages jen z main, v PR jen artefakt.
- Pokud GitHub Pages v repu není zapnuté (Settings → Pages → Source: GitHub Actions), zastav se a napiš autorovi přesně, kam kliknout.

DASHBOARD SE TESTUJE TAKY (tests/dashboard/, vlastní projekt, proti vygenerovanému site/)
TC-DSH-01 KPI odpovídají data.json · TC-DSH-02 0 porušení přístupnosti (@axe-core/playwright) · TC-DSH-03 prázdná data → prázdné stavy, žádná chyba v konzoli · TC-DSH-04 mobil: nic nepřetéká · TC-DSH-05 tmavý režim funguje a pamatuje si volbu. Lighthouse ≥ 95 ve všech kategoriích (zapiš do reportu).

KONEC
Screenshoty (desktop světlý, desktop tmavý, mobil) do docs/phase-reports/img/, odkaz na dashboard nahoru do README, report podle CLAUDE.md, draft PR se screenshoty v popisu, zelené CI, zastav se.
