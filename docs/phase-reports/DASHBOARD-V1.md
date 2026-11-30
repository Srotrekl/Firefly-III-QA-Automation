# Report – Dashboard v1 (veřejný QA dashboard)

Datum: 2026-11-30 · Větev: `dashboard-v1` · Zadání: [DASHBOARD-V1.md](../prompts/DASHBOARD-V1.md)

Adresa po nasazení: <https://srotrekl.github.io/Firefly-III-QA-Automation/> (vznikne až po merge do
`main`, dřív ukazuje 404).

| Desktop, světlý | Desktop, tmavý | Mobil |
|---|---|---|
| ![desktop světlý](img/dashboard-desktop-light.png) | ![desktop tmavý](img/dashboard-desktop-dark.png) | ![mobil](img/dashboard-mobile.png) |

Screenshoty jsou z místního běhu, proto v trendu je jen jeden běh a chybí odkaz na CI.

## Co je hotové

- **KROK 0:** v `CLAUDE.md` nové pravidlo pro merge a self-review checklist (samostatný commit).
- **Skript** [build-dashboard.ts](../../scripts/build-dashboard.ts) → `site/index.html`,
  `data.json`, `history.json`, `report/`. Čísla se počítají z JSON reportu, `TRACEABILITY.md`,
  `FINDINGS.md`, `docker-compose.yml` a historie. Chybějící zdroj = prázdný stav.
- **Stránka** se všemi devíti částmi zadání, světlý a tmavý režim, bez externích adres při
  načítání.
- **Roadmapa** v [roadmap.json](../roadmap.json).
- **Testy** TC-DSH-01 až 08 (21 testů), vlastní konfigurace `playwright.dashboard.config.ts`.
- **CI:** historie → sestavení → testy dashboardu → artefakt; nasazení na Pages jen z `main`.
- Odkaz na dashboard nahoře v README.

### Čísla z posledního místního běhu

| Co | Hodnota |
|---|---|
| `npm test` | 197 z 197 (z toho 5 kroků setup) |
| Testy na dashboardu | 192: API 189, UI 1, DB 2 |
| Požadavky s aspoň jedním testem | 45 z 57 |
| Testy s tagem `@security` | 127: izolace dat 83, mass assignment 14, tokeny 10, administrace 7, únik informací 13 |
| Nálezy | 9: 8 bugů, 1 pozorování |
| `npm run test:dashboard` | 21 z 21 |
| Velikost stránky bez reportu | 40 kB (limit zadání ~150 kB); obrázek pro náhled odkazu 38 kB zvlášť |

## Odchylka od zadání: plný report se nezveřejňuje vždy

Zadání chtělo plný Playwright report v `site/report/`. Report spadlého testu obsahuje celé
požadavky a odpovědi aplikace, proto autor rozhodl (**varianta A**): report jde na web jen z úplně
zeleného běhu, jinak je tam stránka s vysvětlením.

Při ověřování se ukázalo, že **to nestačí**: i zelený report obsahoval v názvech kroků odpovědi
aplikace, mezi nimi vytvořený API token testovacího prostředí. Doplněno:

- vytvoření tokenu už nepíše odpověď serveru do názvu kroku ([tokens.ts](../../src/api/tokens.ts)),
- před zveřejněním se obsah reportu zkontroluje; token, chyba databáze nebo vnitřní chyba aplikace
  znamenají, že se report nezveřejní ([report-content.ts](../../src/dashboard/report-content.ts)),
- vypnuté `captureGitInfo`: v CI by Playwright do reportu přidal údaje o commitu (i e-mail autora)
  a diff.

Po úpravě má zelený report z čistého běhu 0 tokenů, 0 chyb databáze a žádné údaje z gitu.

**V reportu zůstávají** hesla dvou testovacích uživatelů (kroky `Fill "…"` v setupu) a odpovědi
s daty testů. Hesla jsou jednorázová a veřejná už v `docker/.env.example`.

Kontrola hledá jen vyjmenované vzory. Nedokazuje, že v reportu nic citlivého být nemůže.

## Co hotové není

- Nasazení na Pages **není ověřené**: běží jen z `main`, takže se ukáže až po merge. Ověřit potom:
  úloha „Deploy the dashboard“, stránka, odkaz „Full report“, druhý běh přidá bod do trendu.
- Náhled odkazu na LinkedInu nešel zkusit bez veřejné adresy (po nasazení LinkedIn Post Inspector).
- Videa, UI testy a Codespaces přijdou podle zadání později.
- Lighthouse není v CI, změřen ručně.

## Lighthouse

Lighthouse 13.6.0, místní server, sestavený dashboard z čistého běhu:

| Režim | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| mobil | 100 | 100 | 100 | 100 |
| desktop | 100 | 100 | 100 | 100 |

Na GitHub Pages se mohou hodnoty mírně lišit.

## Ověření

- Z čistého stavu (`env:down` → `env:up`): `lint`, `typecheck`, `npm test` (197 z 197, s `CI=1`),
  `test:dashboard` (21 z 21). Potom už přibyla jen úprava tří řádků stylů; po ní znovu `lint`,
  sestavení, testy dashboardu a Lighthouse.
- Na vymyšlených datech (30 běhů, spadlé testy) ručním skriptem: stav „failed“, čáry grafů, nápověda
  přes šipky, Home, End i myš, šířka 360 px bez přetečení, axe bez nálezů.

## Test musí spadnout

Každý nový test spadl po dočasném rozbití kódu, který hlídá. Soubory se potom vrátily do původního
stavu (ověřeno kontrolním součtem) a všech 21 testů znovu prošlo.

| Scénář | Co se rozbilo | Spadlo | Čím spadl |
|---|---|---|---|
| TC-DSH-01 | k číslu na kartě přidán znak | 1 z 1 | čekáno `192`, na stránce `192x` |
| TC-DSH-02 | šedý text na šedém pozadí | 2 z 2 | axe našel porušení |
| TC-DSH-03 | skript stránky zapíše chybu do konzole | 1 z 1 | seznam chyb není prázdný |
| TC-DSH-04 | karty dostaly minimální šířku 500 px | 2 z 2 | prvky přesahují obrazovku |
| TC-DSH-05 (systém) | vypnuto sledování tmavého systému | 1 z 1 | čekáno tmavé pozadí, bylo světlé |
| TC-DSH-05 (volba) | volba se neukládá | 1 z 1 | po načtení světlé pozadí |
| TC-DSH-06 (zelený běh) | pojistka report nikdy nepustí | 1 z 1 | čekáno `published` |
| TC-DSH-06 (nezelený běh) | pojistka pustí report i po pádu | 5 z 5 | report se zveřejnil |
| TC-DSH-06 (bez výsledků) | jiný nadpis náhradní stránky | 1 z 1 | nadpis nenalezen |
| TC-DSH-06 (obsah) | kontrola nečte data uvnitř reportu | 2 z 2 | report s tokenem a chybou se zveřejnil |
| TC-DSH-07 (počty) | setup se počítá mezi testy | 1 z 1 | jiné součty |
| TC-DSH-07 (historie) | limit 31 běhů | 1 z 1 | čekáno 30, bylo 31 |
| TC-DSH-08 (500) | chyba serveru se bere jako „historie není“ | 1 z 1 | stažení neselhalo |
| TC-DSH-08 (404) | 404 se bere jako chyba | 1 z 1 | stažení selhalo |

První běh testů navíc našel skutečnou chybu ve skriptu: prázdná proměnná `GITHUB_RUN_ID` vynechala
běh z historie. Opraveno.

## Self-review před otevřením PR

| Bod | Výsledek |
|---|---|
| Žádná tajemství ani obsah `private/` v gitu | ✅ v commitech větve žádný soubor z `private/`, `.auth/` ani `.env`, žádný token a žádné heslo z `docker/.env` v přidaných řádcích |
| Každý nový test spadl po rozbití | ✅ 21 z 21, tabulka výše |
| Testy nenechaly data (prefix `qa-`) | ✅ v 44 sloupcích s názvy nic aktivního; jen v `oauth_access_tokens` 2 tokeny setupu a 2 zrušené tokeny z TC-SEC-24 a 25 (aplikace zrušené tokeny uchovává) |
| Čísla v reportu, README a popisu PR souhlasí | ✅ 197 = 5 setup + 192; README čísla testů neuvádí |
| `TEST_CASES.md` a `TRACEABILITY.md` odpovídají kódu | ✅ doplněny TC-DSH-01 až 08, součty požadavků a scénářů aplikace se neměnily |
| Nic mimo zadání | ⚠️ navíc oproti zadání: TC-DSH-06 až 08, kontrola obsahu reportu, úprava `tokens.ts`, `captureGitInfo` (důvody výše) |

## Nové a změněné soubory

- Nové: `scripts/build-dashboard.ts`, `scripts/fetch-history.ts`, `scripts/serve-site.ts`,
  `src/dashboard/` (data, vykreslení, styly, skripty, obrázek náhledu), `tests/dashboard/`,
  `playwright.dashboard.config.ts`, `docs/roadmap.json`, `docs/prompts/DASHBOARD-V1.md`, tento
  report a `img/`
- Změněné: `CLAUDE.md`, `.github/workflows/ci.yml`, `playwright.config.ts`, `package.json`,
  `package-lock.json`, `tsconfig.json`, `eslint.config.mjs`, `.gitignore`, `.prettierignore`,
  `src/pinned-version.ts`, `src/api/tokens.ts`, `README.md`, `docs/FINDINGS.md` (anglické názvy a
  sloupec „Nahlášeno“), `TEST_CASES.md`, `TRACEABILITY.md`, `LEARNING.md`, `AI_WORKFLOW.md`

## Nové závislosti

| Balíček | Proč |
|---|---|
| `@axe-core/playwright` 4.14.1 | kontrola přístupnosti v TC-DSH-02 (jmenovaná v zadání) |

Lighthouse se nespouští z projektu (`npx lighthouse@13.6.0`). Skripty `.ts` spouští přímo Node 24,
další nástroj není potřeba.

## Otázky a rizika

- **Věta v patičce „Built with AI assistance, designed and reviewed by me.“** je podle zadání.
  `AI_WORKFLOW.md` ale říká, že kód psala AI, review dělal jiný model a oddíl „Co ověřil autor sám“
  je prázdný. Než odkaz pošleš dál, projdi dashboard sám a oddíl doplň, nebo větu uprav.
- **Artefakt CI `playwright-report`** se nahrává po každém běhu, i spadlém (beze změny od fáze 0).
  Ve veřejném repu si ho může stáhnout přihlášený uživatel GitHubu. Doporučení: po spadlém běhu ho
  nenahrávat. Bez tvého rozhodnutí se neměnilo.
- Nálezy se na veřejné stránce ukazují jako „Not reported yet“, dokud je ve `FINDINGS.md` `ne`.
- Roadmapa nemá žádnou fázi „probíhá“. Fáze 5 obsahuje i veřejný report, který je teď z části
  hotový. Má být „probíhá“?
- Spadne-li lint nebo start prostředí na `main`, nasadí se dashboard se stavem „No test results“.
- Nepodaří-li se stáhnout historii (jiná chyba než 404), CI zčervená a nenasadí se, aby se historie
  nesmazala.
- Pyramida zatím nemá tvar pyramidy (DB 2 testy, UI 1). Odpovídá skutečnosti.
- Nové bezpečnostní testy je potřeba zařadit do tématu v `security-topics.ts`, jinak se ukážou jako
  „Other security checks“.
- `PROJECT_PLAN.md` (sekce 8) dál říká, že merguje autor; nové pravidlo je jen v `CLAUDE.md`.

## 3 kontrolní otázky pro autora

1. Odkud dashboard bere čísla a co ukáže, když některý zdroj chybí?
2. Proč se plný Playwright report nezveřejňuje vždy a proč nestačilo „jen zelený běh“?
3. Sekce Security ukazuje „Passed“. Co to znamená a co ne?
