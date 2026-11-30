Nová fáze: 2B – API testy AUTH, BUD, HIS a SEC (s důrazem na ochranu dat).
Nejdřív si přečti CLAUDE.md, docs/PROJECT_PLAN.md, docs/phase-reports/FAZE-2A.md, docs/TEST_CASES.md a docs/OPEN_QUESTIONS.md. Ulož toto zadání do docs/prompts/FAZE-2B.md. Větev phase-2b-api.

Pořadí práce: SEC první (nejvyšší priorita), pak AUTH, BUD, HIS. Automatizuj jen scénáře s vrstvou API, UI scénáře patří do fáze 3.

1. Druhý uživatel (OQ-01)
   - Ověř a zprovozni spolehlivý postup: owner povolí registraci (UI /settings nebo API konfigurace, podle toho, co skutečně funguje), global setup zaregistruje uživatele B, vytvoří mu token (.auth/token-b.json) a registraci zase zakáže. Idempotentně, stejně jako u uživatele A.
   - Fixture `apiB` (klient uživatele B). Údaje B v .env.example.
   - OQ-01 uzavři.

2. SEC – izolace dat mezi uživateli (IDOR = přístup k cizím datům přes změnu ID)
   - Datově řízená matice: pro každý typ zdroje, který A vlastní (účet, transakce, rozpočet, kategorie a další, které API má), zkus jako B: GET, PUT, DELETE na ID patřící A.
   - Očekávání: B dostane 404 (nebo 403) a nic se nedozví. Po každém pokusu ověř tokenem A, že data A jsou beze změny (zůstatky v centech, název, existence).
   - Seznamy, hledání a autocomplete uživatele B nesmí obsahovat žádná data A (A má unikátní prefix, hledej ho).
   - Pokus vytvořit transakci B, která používá účet A (source_id/destination_id A) → odmítnuto, zůstatky A beze změny.
   - Mass assignment: pole navíc v POST/PUT (např. user_id, user_group_id) nesmí přiřadit data jinému uživateli.
   - Token: neplatný, poškozený a zrušený token → 401. Pokud jde token zrušit přes API nebo UI, ověř, že po zrušení přestane fungovat.

3. SEC – únik informací
   - Zjisti, jestli máme APP_DEBUG a APP_ENV nastavené jako produkce (výchozí hodnoty image). Pokud ne, nastav produkční hodnoty a znovu ověř F-002 (deadlock odpověď s detaily databáze). Zapiš, jestli únik SQL detailů nastává i v produkčním nastavení. Jen v tom případě je to bezpečnostní nález. Uprav F-002 podle výsledku.
   - Chybové odpovědi (404, 422, 401, 500, pokud ji umíme vyvolat) nesmí obsahovat stack trace, cesty k souborům ani SQL.

4. AUTH, BUD, HIS: zautomatizuj API scénáře podle TEST_CASES, stejná pravidla jako ve 2A (data přes fixture, asserty jen na vlastní data, částky v centech, hraniční hodnoty).

5. Tagy: bezpečnostní testy navíc @security. V README přidej krátkou sekci „Security testing“: co testujeme a proč.

6. Nálezy jen zopakované, s důkazy a anglickým návrhem issue. Bezpečnostní nález označ v FINDINGS jako „security“ a do návrhu issue napiš, že se má hlásit přes security policy projektu, ne veřejným issue (zjisti, jak to Firefly III chce).

7. Konec fáze podle CLAUDE.md: test musí spadnout, z čistého stavu lint, typecheck, npm test, API --repeat-each=3, report FAZE-2B.md, LEARNING.md (vysvětli: IDOR, mass assignment, únik informací, proč 404 místo 403) + 3 kontrolní otázky s odpověďmi označenými „napsala AI“. PR jako draft, zelené CI, nemerguj, zastav se a napiš shrnutí.
