# Report – Dashboard v1 (veřejný QA dashboard)

Datum: 2026-11-30, doplněno 2026-12-01 · Větev: `dashboard-v1` · Zadání: [DASHBOARD-V1.md](../prompts/DASHBOARD-V1.md),
[review](../prompts/DASHBOARD-V1-REVIEW.md)

Adresa po nasazení: <https://srotrekl.github.io/Firefly-III-QA-Automation/> (vznikne až po merge do
`main`, dřív ukazuje 404).

| Desktop, světlý | Desktop, tmavý | Mobil |
|---|---|---|
| ![desktop světlý](img/dashboard-desktop-light.png) | ![desktop tmavý](img/dashboard-desktop-dark.png) | ![mobil](img/dashboard-mobile.png) |

Screenshoty jsou z místního běhu: v historii je jen jeden běh (proto místo grafů věta) a chybí odkaz
na CI.

## Co je hotové

- **KROK 0:** v `CLAUDE.md` nové pravidlo pro merge a self-review checklist (samostatný commit).
- **Skript** [build-dashboard.ts](../../scripts/build-dashboard.ts) → `site/index.html`,
  `data.json`, `history.json`, `report/`. Čísla se počítají z JSON reportu, `TRACEABILITY.md`,
  `FINDINGS.md`, `docker-compose.yml` a historie. Chybějící zdroj = prázdný stav.
- **Stránka** se všemi částmi zadání a nová sekce „About the author“, světlý a tmavý režim, bez
  externích adres při načítání.
- **Roadmapa** v [roadmap.json](../roadmap.json).
- **Testy** TC-DSH-01 až 14 (40 testů), vlastní konfigurace `playwright.dashboard.config.ts`.
- **CI:** historie → sestavení → testy dashboardu → kontrola obsahu → artefakty; nasazení na Pages
  jen z `main`.
- Odkaz na dashboard nahoře v README.

### Čísla z posledního místního běhu (2026-12-01)

| Co | Hodnota |
|---|---|
| `npm test` | 197 z 197 (z toho 5 kroků setup) |
| Testy na dashboardu | 192: API 189, UI 1, DB 2 |
| Požadavky s aspoň jedním testem | 45 z 57 |
| Testy s tagem `@security` | 127: izolace dat 83, mass assignment 14, tokeny 10, administrace 7, vybrané chybové odpovědi 13 |
| Nálezy | 9: 8 bugů, 1 pozorování |
| `npm run test:dashboard` | 40 z 40 |
| Velikost stránky bez reportu | 39 kB (limit zadání ~150 kB); obrázek pro náhled odkazu 38 kB zvlášť |

## Opravy po review

| Bod | Co se udělalo |
|---|---|
| Návrh 1: odpovědi v reportu | text odpovědi se do `expect` dává jen při selhání ([responses.ts](../../src/api/responses.ts)); do kontroly obsahu přibyl klíč webhooku |
| Návrh 2: bezpečnostní texty | „Information leaks“ → „Selected error answers“; popisy tokenů a administrace říkají jen to, co se zkouší; upravená věta u testů izolace dat |
| 1 Pyramida | shora UI → Database → API, pruhy vycentrované, logaritmická stupnice (popsaná pod grafem), přesná čísla vedle |
| 2 Trend | do 3 běhů jen „Trend appears after 3 runs, now: N“ |
| 3 Nálezy | „Reported“ s odkazem jen když je ve sloupci „Nahlášeno“ adresa, jinak „Not reported yet“ |
| 4 About the author | text a odkazy v `site-config.ts`, LinkedIn doplněn před sloučením (adresa se zakódovanou diakritikou) |
| 5 Patička a AI_WORKFLOW | nová věta; doplněn oddíl „Co ověřil autor sám“ podle autora |
| 6 CI | logy kontejnerů se nevypisují; report i dashboard se nahrají jen po kontrole obsahu, jinak jen hláška o vynechání |
| 7 Testy | upravené TC-DSH-02, 03, 04 a 06, nové TC-DSH-09 až 13 |
| 8 | screenshoty, self-review, CI v PR |

## Doplnění před sloučením

- **LinkedIn:** TC-DSH-11 ověřuje, že odkaz vede přesně na zadanou adresu.
- **Výpis v CI (dočasné opatření, [OQ-15](../OPEN_QUESTIONS.md)):** s proměnnou `CI` se vypisují jen
  názvy spadlých testů a počty ([ci-reporter.ts](../../src/ci-reporter.ts), TC-DSH-14). Varování
  sestavení dashboardu v CI necitují text chyby. Na vlastním počítači se nic nemění. Ověřeno i na
  skutečném pádu: když neběžel Docker, `CI=1 npm test` vypsal jen název spadlého kroku setupu.
- Autor potvrdil, že opravy po review prošly review, a schválil sloučení. Tyto dvě poslední úpravy
  vznikly až potom.

## Odchylka od zadání: plný report se nezveřejňuje vždy

Zadání chtělo plný Playwright report v `site/report/`. Report spadlého testu obsahuje požadavky a
odpovědi aplikace, proto autor rozhodl (**varianta A**): report jde na web jen z úplně zeleného běhu,
jinak je tam stránka s vysvětlením. Stejné pravidlo teď platí pro artefakt CI.

Ani zelený report nebyl neškodný: v názvech kroků byly celé odpovědi aplikace, mezi nimi API token a
klíče testovacích webhooků. Proto:

- úspěšné odpovědi se do reportu nepíšou,
- před zveřejněním se obsah zkontroluje; token, klíč webhooku, chyba databáze nebo vnitřní chyba
  aplikace znamenají, že se report nezveřejní ([report-content.ts](../../src/dashboard/report-content.ts)),
- vypnuté `captureGitInfo`: v CI by Playwright do reportu přidal údaje o commitu (i e-mail autora)
  a diff.

V reportu z čistého běhu: 0 odpovědí aplikace v názvech kroků, 0 klíčů webhooků, 0 polí s e-mailem,
0 tokenů, 0 chyb databáze, žádné údaje z gitu.

**V reportu zůstávají** hesla dvou testovacích uživatelů (12 kroků `Fill "…"` v setupu). Jsou
jednorázová a veřejná už v `docker/.env.example`.

Kontrola hledá jen vyjmenované vzory. Nedokazuje, že v reportu nic citlivého být nemůže.

## Co hotové není

- Nasazení na Pages **není ověřené**: běží jen z `main`, takže se ukáže až po merge. Ověřit potom:
  úloha „Deploy the dashboard“, stránka, odkaz „Full report“ a odkaz v README.
- Nasazení po spadlých testech se ověří až prvním takovým během na `main`. Dokumentace GitHubu
  výslovně neříká, že výstupy spadlé úlohy jsou pro další úlohu dostupné.
- Náhled odkazu na LinkedInu nešel zkusit bez veřejné adresy (po nasazení LinkedIn Post Inspector).
- Videa, UI testy a Codespaces přijdou podle zadání později.
- Lighthouse není v CI, změřen ručně.

## Lighthouse

Lighthouse 13.6.0, místní server, sestavený dashboard po opravách:

| Režim | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| mobil | 100 | 100 | 100 | 100 |
| desktop | 100 | 100 | 100 | 100 |

Na GitHub Pages se mohou hodnoty mírně lišit.

## Ověření

- Z čistého stavu (`env:down` → `env:up`) po posledních úpravách: `lint`, `typecheck`, `npm test`
  (197 z 197, s `CI=1`), `test:dashboard` (40 z 40).
- Dočasně rozbité očekávání v TC-ACC-01: hláška selhání dál obsahuje odpověď serveru.
- Před opravami po review: ruční kontrola na vymyšlených datech (30 běhů, spadlé testy) a testy
  stránky v sedmi stavech bez dat nebo se spadlými testy.

## Test musí spadnout

Každý test spadl po dočasném rozbití kódu, který hlídá, na kódu po opravách. Soubory se potom vrátily
do původního stavu (ověřeno kontrolním součtem).

| Scénář | Co se rozbilo | Spadlo |
|---|---|---|
| TC-DSH-01 | k číslu na kartě přidán znak | 1 z 1 |
| TC-DSH-02 | šedý text na šedém pozadí | 4 z 4 |
| TC-DSH-03 | chyba v konzoli; jiný text u trendu | 1 z 1 |
| TC-DSH-04 | karty široké 500 px; zvlášť graf široký 600 px | 4 z 4; graf 2 z 2 |
| TC-DSH-05 (systém) | vypnuto sledování tmavého systému | 1 z 1 |
| TC-DSH-05 (volba) | volba se neukládá | 1 z 1 |
| TC-DSH-06 (zelený běh) | pojistka report nikdy nepustí | 1 z 1 |
| TC-DSH-06 (nezelený běh) | pojistka pustí report i po pádu; jiný nadpis náhradní stránky | 6 z 6 |
| TC-DSH-06 (obsah) | kontrola nečte data uvnitř reportu; zvlášť vzor pro klíč webhooku | 3 z 3 |
| TC-DSH-07 | setup se počítá mezi testy; limit 31 běhů | 2 z 2 |
| TC-DSH-08 | chyba 500 se bere jako „historie není“; 404 se bere jako chyba | 2 z 2 |
| TC-DSH-09 | prohozené vrstvy; pruhy u levého okraje | 1 z 1 |
| TC-DSH-10 | grafy od 0 běhů; grafy až od 4 běhů | 3 z 3 |
| TC-DSH-11 | chybí odkaz na GitHub; sekce za roadmapou; jiná adresa LinkedInu | 1 z 1 |
| TC-DSH-12 | vždy „Not reported yet“; bez adresy; odkaz i bez nahlášení | 1 z 1 |
| TC-DSH-13 | kontrola pustí vše, nepustí zelený běh, nebo při chybě povolí | 5 z 5 |
| TC-DSH-14 | reporter vypíše text chyby; Playwright přidá vlastní výpis; chyba mimo test se vypíše; zkrácený výpis i mimo CI | 3 z 3 |

Test musí spadnout dvakrát pomohl: TC-DSH-12 napoprvé **nespadl** (hledání odkazu „Reported“ našlo i
„Not reported yet“) a byl zpřísněn. První běh testů dřív našel chybu ve skriptu: prázdná proměnná
`GITHUB_RUN_ID` vynechala běh z historie.

## Self-review před otevřením PR

| Bod | Výsledek |
|---|---|
| Žádná tajemství ani obsah `private/` v gitu | ✅ v commitech větve žádný soubor z `private/`, `.auth/` ani `.env`, žádný token a žádné heslo z `docker/.env` v přidaných řádcích |
| Každý nový test spadl po rozbití | ✅ 40 z 40, tabulka výše |
| Testy nenechaly data (prefix `qa-`) | ✅ v 44 sloupcích s názvy nic aktivního; jen v `oauth_access_tokens` 2 tokeny setupu a 2 zrušené tokeny z TC-SEC-24 a 25 (aplikace zrušené tokeny uchovává) |
| Čísla v reportu, README a popisu PR souhlasí | ✅ 197 = 5 setup + 192; 40 testů dashboardu; README čísla testů neuvádí |
| `TEST_CASES.md` a `TRACEABILITY.md` odpovídají kódu | ✅ TC-DSH-01 až 14; součty požadavků a scénářů aplikace se neměnily |
| Nic mimo zadání | ⚠️ navíc oproti zadání: TC-DSH-06 až 08, 12 a 13, kontrola obsahu reportu, `captureGitInfo`, logaritmická stupnice pyramidy |

## Nové a změněné soubory

- Nové: `scripts/build-dashboard.ts`, `scripts/fetch-history.ts`, `scripts/serve-site.ts`,
  `scripts/check-artifacts.ts`, `src/ci-reporter.ts`, `src/console-reporter.ts`, `src/dashboard/` (data, vykreslení, styly, skripty, obrázek náhledu,
  kontrola artefaktů), `tests/dashboard/`, `playwright.dashboard.config.ts`, `docs/roadmap.json`,
  `docs/prompts/DASHBOARD-V1.md`, `docs/prompts/DASHBOARD-V1-REVIEW.md`, tento report a `img/`
- Změněné: `CLAUDE.md`, `.github/workflows/ci.yml`, `playwright.config.ts`, `package.json`,
  `package-lock.json`, `tsconfig.json`, `eslint.config.mjs`, `.gitignore`, `.prettierignore`,
  `src/pinned-version.ts`, `src/api/responses.ts`, `src/api/configuration.ts`, `src/api/tokens.ts`,
  `tests/api/accounts.api.spec.ts`, `README.md`, `docs/FINDINGS.md` (anglické názvy a sloupec
  „Nahlášeno“), `TEST_CASES.md`, `TRACEABILITY.md`, `LEARNING.md`, `AI_WORKFLOW.md`, `OPEN_QUESTIONS.md`

## Nové závislosti

| Balíček | Proč |
|---|---|
| `@axe-core/playwright` 4.14.1 | kontrola přístupnosti v TC-DSH-02 (jmenovaná v zadání) |

Lighthouse se nespouští z projektu (`npx lighthouse@13.6.0`). Skripty `.ts` spouští přímo Node 24,
další nástroj není potřeba.

## Otázky a rizika

- Patička říká, že každá změna prošla review před merge. Poslední dvě úpravy (LinkedIn, výpis v CI)
  schválil autor spolu se sloučením.
- Po spadlém běhu v CI není ke stažení Playwright report a nejsou logy kontejnerů. V logu je jen
  název spadlého testu, chyba se hledá spuštěním testů na svém počítači. Dočasné, viz OQ-15.
- Spadne-li lint nebo start prostředí na `main`, nasadí se dashboard se stavem „No test results“.
- Nepodaří-li se stáhnout historii (jiná chyba než 404), CI zčervená a nenasadí se, aby se historie
  nesmazala.
- Pyramida má pevné pořadí vrstev. Bude-li mít UI víc testů než databáze, tvar přestane být pyramida.
- Nové bezpečnostní testy je potřeba zařadit do tématu v `security-topics.ts`, jinak se ukážou jako
  „Other security checks“.
- `PROJECT_PLAN.md` (sekce 8) dál říká, že merguje autor; nové pravidlo je jen v `CLAUDE.md`.

## 3 kontrolní otázky pro autora

1. Odkud dashboard bere čísla a co ukáže, když některý zdroj chybí?
2. Proč se plný Playwright report nezveřejňuje vždy a proč nestačilo „jen zelený běh“?
3. Sekce Security ukazuje „Passed“. Co to znamená a co ne?
