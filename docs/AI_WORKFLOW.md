# Jak vzniká projekt s AI

Role popisuje [PROJECT_PLAN.md](PROJECT_PLAN.md), sekce 8. Zadání fází jsou v [prompts/](prompts/).

## Co ověřil autor sám

Platí pro celý projekt, zapsáno podle autora 2026-11-30:

- zadával jednotlivé fáze,
- nechával je revidovat druhým modelem,
- sám spouštěl testy lokálně,
- schvaloval každý merge.

## Fáze 0

| Kdo | Co |
|---|---|
| Autor | dodal plán projektu, pravidla (`CLAUDE.md`) a zadání fáze; během fáze doplnil pravidlo „zastav se po otevření PR“ |
| Claude Code (Sonnet) | zjistil verze, prošel spuštěnou aplikaci, napsal veškerý kód, konfiguraci a dokumentaci fáze, spustil ověření |
| Review (Claude Desktop) | po otevření PR vzniklo zadání oprav, autor ho vložil do Claude Code |
| Claude Code (Sonnet), opravy | DB smoke testy, anglické názvy testů, `concurrency` v CI, úpravy dokumentace |

### Rozhodnutí, která udělala AI a autor je může změnit

- Port databáze na počítači `5433` (na `5432` běží místní PostgreSQL).
- Porty jsou dostupné jen z místního počítače (`127.0.0.1`).
- Projekty `api` i `ui-chromium` závisí na `setup`, ne na sobě navzájem.
- Žádné automatické opakování spadlých testů (`retries: 0`).
- TypeScript 6.0.3 místo 7 (nástroj pro lint zatím verzi 7 nepodporuje).
- V `LICENSE` je jako držitel práv uvedené jméno účtu `Srotrekl`.
- TC-SMK-05 zapisuje s `WHERE false`, aby test nemohl změnit data ani při chybných právech.
- Nové proměnné se jmenují `DB_TEST_HOST` a `DB_READONLY_USER`.

## Fáze 1

| Kdo | Co |
|---|---|
| Autor | zadal části 1A a 1B; ručně prošel registraci a tři pokusy s částkou výdaje, potom sezení ukončil a určil zaměření na scénáře pro API |
| Claude Code (Sonnet) | napsal tahák, požadavky, scénáře, matici, strategii a plán; chování aplikace ověřoval vlastními skripty přes API a UI; zapsal poznámky ze sezení podle zpráv a screenshotů autora |
| Review (Claude Desktop) | posoudil část 1A; review části 1B následuje po otevření PR |

Požadavky a očekávané výsledky ověřovala AI, ne autor. Explorativní testování autorem proběhlo jen
zčásti. Vzorové odpovědi na kontrolní otázky v `LEARNING.md` napsala AI, autor je přečetl.

**Jednorázová výjimka:** PR #2 sloučil na výslovný pokyn autora Claude Code (merge commitem), přestože
podle `CLAUDE.md` slučuje autor. Review fáze 1 bylo podle autora hotové a schválené.

### Rozhodnutí, která udělala AI a autor je může změnit

- Odkazy na dokumentaci vedou na konkrétní commit zdrojových souborů.
- Priority požadavků a scénářů.
- Scénáře s nerozhodnutým očekáváním mají stav `čeká OQ-xx` a zatím se neautomatizují.

## Fáze 2A

| Kdo | Co |
|---|---|
| Autor | zadal fázi 2A a dovolil jednorázové sloučení PR #2 |
| Claude Code (Sonnet) | napsal API klienta, pomocníky a 33 API testů; každý scénář rozbil a ověřil, že spadne; našel a zopakoval F-001 a F-002; upravil dokumenty |
| Review (Claude Desktop) | po otevření PR vzniklo zadání oprav, autor ho vložil do Claude Code |
| Claude Code (Sonnet), opravy | TC-TRX-11 a 12, úklid v TC-ACC-01, adresa ve skriptu F-001, ověření nejnovější verze, dokumenty |
| Autor | rozhodl zapsat F-003 a zpřísnit TC-TRX-11 a 12 podle skutečného chování |
| Claude Code (Sonnet) | zapsal F-003, zpřísnil testy, upravil popis PR a napsal odpovědi na kontrolní otázky fáze 2A |

**Jednorázová výjimka:** PR #3 sloučil na pokyn autora Claude Code (merge commitem), přestože podle
`CLAUDE.md` slučuje autor.

Nálezy zopakovala a popsala AI. Autor je před odesláním do projektu Firefly III musí zopakovat sám.

### Rozhodnutí, která udělala AI a autor je může změnit

- Úklid testů obchází chybné hledání účtů (F-001) přes autocomplete. Očekávání testů se neměnila.
- Skript `scripts/repro-f001.mjs` je v repu, aby šel nález kdykoli zopakovat.
- K deadlocku (F-002) se nepřidalo opakování požadavků, aby testy chybu aplikace neschovávaly.
- TC-ACC-08, TC-TRX-10 a TC-TRF-07 mají po ověření zpřesněné kroky nebo očekávání.

## Fáze 2B

| Kdo | Co |
|---|---|
| Autor | zadal fázi 2B a určil pořadí (SEC první) a rozsah bezpečnostních testů |
| Claude Code (Sonnet) | prozkoumal aplikaci vlastními skripty a čtením jejího kódu; zprovoznil uživatele B; napsal testy AUTH, BUD, HIS a SEC; každý nový scénář rozbil a ověřil, že spadne; zapsal nálezy F-004 až F-009 a otevřené otázky; napsal odpovědi na kontrolní otázky |

Nálezy zopakovala a popsala AI. Autor je před odesláním do projektu Firefly III musí zopakovat sám.

### Rozhodnutí, která udělala AI a autor je může změnit

- Global setup zapíná webhooky (výchozí stav je vypnuto), aby šlo ověřit, že cizí uživatel na ně nedosáhne.
- Testy se směnnými kurzy běží samostatně v projektu `api-exclusive` kvůli F-004.
- Testy se seznamy běží uvnitř souboru po jednom kvůli deadlocku (F-002). Opakování požadavků se
  nepřidalo.
- Tři adresy, které vracejí 500 (F-008, F-009), nejsou v porovnávacích seznamech.
- Testy hlídají současné chování tam, kde se liší od obvyklého (401 místo 404, ignorované parametry);
  viz OQ-12 a OQ-13.
- Nové požadavky REQ-SEC-08 až 10 a scénáře TC-SEC-09 až 26.
- Bezpečnostní podrobnosti, které se mají hlásit soukromě, AI do veřejného repa nezapisuje.

### Po review

| Kdo | Co |
|---|---|
| Review (Claude Desktop) | po otevření PR #4 vzniklo zadání oprav, autor ho vložil do Claude Code |
| Claude Code (Sonnet) | provedl opravy a ověření, [zadání](prompts/FAZE-2B-REVIEW.md) |

**Jednorázová výjimka:** PR #4 sloučil na pokyn autora Claude Code (merge commitem), přestože podle
`CLAUDE.md` slučuje autor.

## Fáze 3

| Kdo | Co |
|---|---|
| Autor | zadal fázi 3 (UI), rozsah toků a bezpečnostní testy v UI; rozhodl o architektuře přihlašování (sériový `sessions-setup`, ne worker-scoped fixtures) a o výběru řešení pro souběh `api`/`ui-chromium`; nařídil řízený experiment workers 8/4/2/1 místo hádání opravy; rozhodl o předcházení tour přes preferenci místo reaktivního zavírání |
| Claude Code (Sonnet) | napsal Page Objects a 10 nových UI testů; každý nový scénář rozbil a ověřil, že spadne; dohledal přes trace dvě skutečné příčiny nestability (autocomplete menu, úvodní tour) místo obcházení příznaku; ověřil throttle a tour mechanismus přímo ve zdrojovém kódu aplikace v kontejneru; napsal report, LEARNING.md a kontrolní otázky |

Nálezy zopakovala a popsala AI. Autor je před odesláním do projektu Firefly III musí zopakovat sám.

### Rozhodnutí, která udělala AI a autor je může změnit

- `ui-chromium` závisí i na `api` (ne jen na `setup`/`sessions-setup`), aby obě sady neběžely souběžně.
- Preference `shown_demo_*` se nastavují jen pro stránky/objectType, které UI testy v této fázi
  navštěvují (`tourSeenPreferenceKeys`).
- `expectNoTour()` zůstává jako pojistka místo úplného smazání kontroly tour.

### Po review

| Kdo | Co |
|---|---|
| Review (autor) | po otevření PR #8 opravil nepřesnosti v LEARNING.md (login throttle), F-010 (přeřazeno z bugu na pozorování po ověření skutečného požadavku v trace a kódu formuláře), a doplnění, které projekty běžely za jednotlivými čísly v reportu |
| Claude Code (Sonnet) | provedl opravy a ověření na základě zadání review |

### F-012: dvojitý inkrement throttlu (PR #9)

| Kdo | Co |
|---|---|
| Review (autor) | po schválení mergi PR #8 zadal doplnění F-012: dohledání v upstream issues a discussions, přehodnocení severity jen podle přírůstkového dopadu chyby (ne DoS, který existuje i bez ní), a ověření, že bug je pořád v aktuálním upstream `main` |
| Claude Code (Sonnet) | dohledal přesné citace (`throttleKey()` oproti výchozí hodnotě traitu), vrátil severity na nízkou se zdůvodněním, potvrdil aktuálnost diffem proti staženému `main`, prohledal issues i discussions |

### Prompt injection v analyzovaném kódu

Při čtení historie upstream `LoginController.php` (kvůli ověření aktuálnosti F-012) agent narazil ve
starší verzi souboru na komentář cílený na AI nástroje, které kód čtou — snažil se přimět agenta
něco nahlásit, místo aby to byla běžná dokumentace kódu. Agent instrukci neprovedl, obsah nikam
nezkopíroval a nález jen popsal člověku k posouzení. Komentář byl mezitím z kódu odstraněn
(commit `3cc6dfe920`), týká se tedy jen historie, ne aktuálního stavu souboru.

### Fáze 3b: dodání 6 scénářů, které fáze 3 vynechala

| Kdo | Co |
|---|---|
| Autor | při přípravě zadání fáze 4 zjistil, že `TEST_CASES.md` má 6 scénářů vrstvy UI a fáze 3 ve stavu `ověřit`, ačkoliv fáze 3 byla už sloučená; zadal TC-SEC-06 a TC-SEC-07 (vysoká priorita), TC-ACC-11, TC-SEC-04, TC-SEC-05 (střední), odložení TC-SEC-08 do fáze 5 (nízká), uzavření OQ-14 a zápis mezery do FAZE-3.md/LEARNING.md/AI_WORKFLOW.md |
| Claude Code (Sonnet) | implementoval všech 5 testů, každý rozbil a ověřil, že spadne; dohledal přímo v kódu aplikace (`RegisterController`, `ForgotPasswordController`, `VerifyCsrfToken`), jak se formulář bez CSRF tokenu i uzavřená/otevřená registrace skutečně chovají, místo aby jen opakoval popis z `TEST_CASES.md` |

**Proč to review nezachytilo (zapsáno i do FAZE-3.md a LEARNING.md):** review porovnávalo výsledek
jen se zadáním konkrétní fáze (`docs/prompts/FAZE-3.md`), ne s celým plánovaným rozsahem vrstvy a
fáze v `TEST_CASES.md`. Chyběl krok „projít `TEST_CASES.md`, vyfiltrovat řádky s danou fází, potvrdit
stav `hotovo` u všech, nebo zapsat vědomou výjimku“ — to je teď explicitní pravidlo, hlídané před
každým mergem fáze.

## Fáze 4

| Kdo | Co |
|---|---|
| Autor | po reportu k přípravě fáze 4 opravil plán (chyběl jeden E2E a jeden integritní test proti DoD z `PROJECT_PLAN.md`), navrhl oba chybějící scénáře (smazání transakce v UI, zůstatek z API = SUM v SQL); zadal implementaci, read-only DB přístup, `toPass()` místo pevných čekání, kontrolu `TEST_CASES.md` vs. DoD před PR (nové pravidlo z fáze 3b) |
| Claude Code (Sonnet) | implementoval TC-TRX-14, TC-TRX-18 (DB) a TC-TRX-15, TC-TRF-08, TC-TRX-17 (E2E); každý nový test rozbil a ověřil, že spadne; ověřil živě (skript v kontejneru), že `/transactions/delete/{id}` a tlačítko „Delete permanently“ fungují, než na tom postavil Page Object; opravil skutečný bug nalezený při psaní testů (čtení těla odpovědi po kliknutí na Submit viz níže); zkontroloval `TEST_CASES.md` podle fáze 4 před otevřením PR |

### Vedlejší zjištění při psaní testů (upřesněno po review)

`NewTransactionPage.submit()` na `main` (fáze 3, 217/217 zelené) nikdy tělo odpovědi nečetl, jen
`status()` — proto s tímhle nikdy neměl problém a nikdy nespadl. Problém vznikl výhradně v mém vlastním
nedokončeném kódu na této větvi: první návrh `submitAndGetId()` (pro TC-TRX-15/TRF-08, potřebuju i id
transakce) četl tělo přes `waitForResponse()` + `.json()`, a když jsem (chybně) přepsal `submit()`, aby
na něm interně stál, začaly stejnou — rizikovou — cestou procházet i tři dřív existující testy
(TC-TRX-13/16, TC-TRF-09). Spustil jsem je po té změně a všechny tři spadly s CDP chybou „No resource
with given identifier found“ (formulář po úspěchu hned přesměruje, prohlížeč tělo mezitím zahodí).
Opraveno (`page.route()`, čte tělo dřív, než ho propustí dál) dřív, než jsem cokoli commitnul — na
`main` ani v historii této větve tedy nikdy nebyl stav, kde by tyhle 3 testy byly rozbité. Živě
zopakováno a doloženo na žádost review (dva uložené běhy: rozbitá verze / opravená verze). Podrobně
v [FAZE-4.md](phase-reports/FAZE-4.md) a [LEARNING.md](LEARNING.md).

### Rozhodnutí, která udělala AI a autor je může změnit

- `unbalancedJournals()` (TC-TRX-14) hledá podle `description LIKE '<prefix>%'`, ne podle celého
  uživatele — kvůli paralelním testům (CLAUDE.md), ne kvůli výkonu.
- E2E testy (TC-TRX-15, TC-TRF-08, TC-TRX-17) běží v existujícím projektu `ui-chromium`, ne v novém
  samostatném projektu — autor zvolil tuto variantu po otázce, jestli je nový projekt nutný (není,
  tyto testy nic nenarušují jako `@exclusive`).
- `docs/roadmap.json`: fáze 3 opravena na `done` (byla chybně `planned` i po mergi PR #8/#11); fáze 4
  na `done` až po schválení tohoto PR.

## Dashboard v1

| Kdo | Co |
|---|---|
| Autor | zadal obsah, design, zdroje dat, testy dashboardu a nová pravidla pro merge a self-review; zapnul GitHub Pages; rozhodl, že plný report jde na web jen z úplně zeleného běhu |
| Claude Code (Sonnet) | upravil `CLAUDE.md` podle zadání, napsal skript, stránku, testy a CI; každý nový test rozbil a ověřil, že spadne; změřil Lighthouse; upozornil, že i zelený report obsahuje token, a doplnil kontrolu obsahu |

### Rozhodnutí, která udělala AI a autor je může změnit

- Vedle pěti zadaných testů přibyly TC-DSH-06 až 08 (zveřejnění reportu, počítání čísel, stažení
  historie).
- Před zveřejněním se report ještě kontroluje na token a chybu serveru; z reportu se vypnuly údaje
  o commitu a diff; vytvoření tokenu už nepíše odpověď serveru do názvu kroku.
- Rozdělení bezpečnostních testů do témat je v `src/dashboard/security-topics.ts`.
- Do tabulky v `FINDINGS.md` přibyly anglické názvy a sloupec „Nahlášeno“.
- V roadmapě jsou fáze 0 až 2 hotové a 3 až 6 plánované (žádná „probíhá“).
- Testy dashboardu mají vlastní konfiguraci, aby `npm test` zůstal jen testy aplikace.
- Texty na stránce (popisky, vysvětlení pyramidy a bezpečnostních témat) napsala AI.

### Po review

| Kdo | Co |
|---|---|
| Autor | na vyšší effort nechal AI znovu projít zveřejňování reportu, bezpečnostní texty, konfiguraci a CI; zadal body z review, texty „About the author“ a patičky a schválil sloučení po zeleném CI |
| Claude Code (Sonnet) | provedl opravy a ověření, [zadání](prompts/DASHBOARD-V1-REVIEW.md) |

- Šířka pater pyramidy má logaritmickou stupnici, aby malé vrstvy byly vidět a tvar připomínal pyramidu.
- Přibyly testy TC-DSH-12 (stav nahlášení) a TC-DSH-13 (kontrola artefaktů).
- Artefakt s reportem se nahrává jen tehdy, když by report směl na web, tedy ze zeleného běhu.

### Před sloučením

| Kdo | Co |
|---|---|
| Autor | dodal adresu LinkedInu, zadal dočasné omezení výpisu v CI, potvrdil, že opravy prošly review, a schválil sloučení |
| Claude Code (Sonnet) | doplnil odkaz a reporter pro CI (TC-DSH-11, TC-DSH-14), sloučil PR #5 a ověřil živou stránku |

## Fáze 5a

| Kdo | Co |
|---|---|
| Autor | schválil plán fáze 5 s rozdělením na 5a–5d; zadal 5a (Firefox, throttle, flaky kontrola); po prvním `--repeat-each=5` nálezu soutěže o PHP-FPM mezi `api`/`db` a Firefoxovým přihlašováním rozhodl o serializaci místo omezení workerů; po jediném neopakovaném výskytu TC-TRF-08 rozhodl nezakládat nález do F-002 (jiný symptom) a zapsat pozorování s důkazem místo retry; v review PR #16 schválil PHP-FPM opravu `api`/`db` jako rozhodnutí mimo zadání, zadal řešení kaskády Chromium→Firefox (`dependencies` vs. jiný mechanismus, s fail-once ověřením), sjednocení formátu TC-TRF-08/TC-TRX-15 a novou kontrolní otázku |
| Claude Code (Sonnet) | přidal projekty `*-firefox` (session setup, UI, exclusive, throttle) do `playwright.config.ts`; zkonzistentnil soubory relací (`src/auth-files.ts`) podle prohlížeče; opravil soutěž o PHP-FPM mezi `api`/`db` a Firefoxovým přihlašováním (dependencies); přidal `flaky:` řádek do `ci-reporter.ts` (retries jen v CI) s testem a fail-once ověřením; ověřil `--repeat-each=5` na obou prohlížečích (0 flaky po opravě); vyšetřil jediný neopakovaný výskyt TC-TRF-08 (ověřil pořadí čtení/zápisu v kódu, přímý repro 20×, opakování scénáře 60×) a zapsal důkaz do `docs/phase-reports/evidence-5a/`; v review PR #16 nahradil `ui-firefox`→`ui-chromium` dependency zámky (`lock`), ověřil fail-once (rozbitý Chromiový test, Firefox doběhl), zapsal TC-TRX-15 jako nové nereprodukované pozorování a přeformátoval TC-TRF-08 do formátu TC-ACC-13/TC-SEC-15, přidal explicitní `did not run > 0` → nenulový exit kód do `ci-reporter.ts` |

### Rozhodnutí, která udělala AI a autor je může změnit

- Soubory relací jsou nově klíčované i prohlížečem (`user-<a|b>-<chromium|firefox>-<slot>.json`), ne
  jen uživatelem a worker slotem — jinak by si Chromium a Firefox přepisovaly stejné soubory.
- `sessions-setup-firefox` závisí na `sessions-setup-chromium` (ne souběžně) — přihlašovací throttle
  je sdílený podle IP, ne podle prohlížeče.
- `api`/`db` teď závisí na obou `sessions-setup-*` projektech, ne jen na Chromiu — první
  `--repeat-each=5` běh ukázal, že souběžné přihlašování ve Firefoxu a testy `api` občas spolu
  přetíží aplikaci (stejná rodina jako F-001/F-002). **Tohle rozhodnutí vzniklo mimo původní zadání
  fáze 5a** (zadání žádalo jen Firefox projekt, throttle a flaky kontrolu, ne řešení PHP-FPM soutěže
  mezi projekty) — AI ho udělala samostatně, jako nutnou opravu objevenou až při plnění zadání, a
  zdokumentovala v FAZE-5A.md. Autor ho výslovně schválil v review PR #16 (2026-12-07): „Potvrď, že
  oprava PHP-FPM … je v docs/AI_WORKFLOW.md zapsaná jako rozhodnutí mimo původní zadání a kdo ho
  schválil (teď: schvaluji já tímto review)."
- `retries: 1` jen v `process.env.CI` (ne lokálně) — lokální retry by schoval skutečnou chybu za
  druhý, čistý pokus, zatímco trace/screenshot prvního pokusu je ještě na obrazovce.
- `ui-firefox` už nezávisí na `ui-chromium` (byla to jen ochrana PHP-FPM, ne skutečná závislost na
  výsledku) — nahrazeno `test.describe(..., { lock: 'ui-browser-exclusive' })` v každém sdíleném
  `tests/ui/*.ui.spec.ts` souboru, které sériové pořadí zachová bez vedlejšího efektu „selhání na
  Chromiu schová celé firefoxové pokrytí". Rozhodnuto v review PR #16 (2026-12-07) po empirickém
  ověření mechanismu (`dependencies` vs. `lock`) a fail-once testu (viz docs/LEARNING.md, Fáze 5a).
  `ui-chromium-exclusive`/`ui-firefox-exclusive`/`api`/`db` si dependency na `ui-chromium`/`ui-firefox`
  zachovaly — tam jde o skutečnou závislost na pořadí/korektnosti, ne jen o PHP-FPM ochranu.

**Jednorázová výjimka:** PR #15 a PR #16 sloučil na výslovný pokyn autora Claude Code (merge commitem,
`gh pr merge --merge --delete-branch`), přestože podle `CLAUDE.md` slučuje autor. Autor pokyn dal
výslovně v review PR #16 (2026-12-07): „Výslovně tě pověřuji mergem (jednorázová výjimka z pravidla
„merguje autor", zapiš ji do docs/AI_WORKFLOW.md stejně jako výjimky u PR #2 a #6)."

### Chybný report „main je zelený" a oprava

Po mergi PR #16 (`fda99f6`) Claude Code nahlásil autorovi zelený CI běh na `main` — ve skutečnosti ale
šlo o run `47899648282` z `phase-5a-firefox-flaky` (PR #16, ne push na `main`), který byl odwatchován
přes `gh run watch --exit-status` a vrátil exit kód 0. Ten run ale ve skutečnosti skončil
`startup_failure` (0 jobů, pravděpodobně kolize mezi GitHub Actions a bezprostředně předchozím
`git push --force-with-lease` po rebase) — rozpor zjištěn až dva dny později (`gh run list` ukázal
`startup_failure`, ne `success`, a žádný `push`/`main` run pro `fda99f6` nikdy neexistoval). Žádný
commit se neztratil (ověřeno `git merge-base --is-ancestor` pro všechny klíčové commity PR #14/#15/#16
proti `origin/main`) — šlo jen o chybně nahlášený, ne chybějící, výsledek.

**Pravidlo, které z toho plyne:** po mergi vždy ověřit `conclusion` CI běhu (`success`), ne jen že
`gh run watch --exit-status` vrátil 0 nebo že run „běží"/“je vidět" — `gh run watch` sledovaného run ID
může skončit úspěšně i tehdy, když je to špatný run (jiná větev/commit, než se mergovalo), a run, který
nikdy nezačal (`startup_failure` bez jobů), se jinak snadno přehlédne. Správný postup: po mergi
zkontrolovat `gh run list --branch main --limit 1` (nebo `gh api .../runs?head_sha=<merge commit>`) a
potvrdit `success` přímo pro merge commit, ne jen pro poslední sledovaný run.

**Jednorázová výjimka:** PR #17 (oprava dokumentace výše) sloučil na výslovný pokyn autora Claude
Code (merge commitem, `gh pr merge --merge --delete-branch`), stejná jednorázová výjimka jako u PR
#15/#16, zadaná 2026-12-09. Push-to-main CI run pro merge commit `14008bf` ověřen zvlášť
(`conclusion: success`, run `48324262129`) — přesně podle pravidla zapsaného výše.

## Fáze 6

| Kdo | Co |
|---|---|
| Autor | zrušil fáze 5b–5d (noční běh, dashboard po vrstvách/prohlížečích, TC-SEC-08) a přesunul je do Roadmap; zadal fázi 6 (prezentace projektu) s cílem, aby recruiter/hiring manager do 2 minut z README pochopil, co projekt je a že je skutečný; zadal konkrétní cílové pozice (junior QA automation, medior manuální tester, QA s AI nástroji, automotive/embedded) a pravidlo nepřehánět zkušenost; zadal větu o S-001 ke schválení zvlášť |
| Claude Code (Sonnet) | přepsal README.md (anglicky): "At a glance" s jen ověřenými čísly (243 testů z posledního zeleného CI běhu na `main`, bez rozpadu po vrstvách — ten CI log nevypisuje a lokální Docker neběžel, takže se nehádalo), "What this demonstrates", nálezy (opraveno z F-001–F-009 na skutečný rozsah F-001–F-013), věta o S-001 bez ID a detailů, sekci o práci s AI, Roadmap s přesunutými 5b–5d; napsal `private/cv-linkedin.md` a `private/interview-cheatsheet.md` (mimo veřejný repo); ověřil všechny odkazy v README (dashboard, report, soubory v docs/) a že `private/` není v gitu |

### Rozhodnutí, která udělala AI a autor je může změnit

- V tabulce "At a glance" chybí rozpad testů podle vrstvy (API/UI/DB/dashboard) a prohlížeče,
  přestože o něj autor původně žádal. CI log (`ci-reporter.ts`) vypisuje jen souhrnné číslo kvůli
  OQ-15/S-001, lokální Docker neběžel, a artefakt s `test-results/results.json` se pro zelený běh
  nenahrává. Autor se rozhodl (po otázce v konverzaci) použít jen ověřené celkové číslo (243) bez
  rozpadu, než bude rozpad ověřitelný. Přesný rozpad po vrstvách a prohlížečích je proto i v
  Roadmapu jako plánované rozšíření dashboardu.
- Autor v zadání napsal "F-001–F-009" a "výjimky u PR #2 a #6" — v obou případech existující počet/
  odkaz v repu neseděl (skutečně F-001–F-013; existující výjimky v tomto souboru jsou u PR #2/#3/#4,
  ne #6). Použit skutečný stav z repa, ne zadaný údaj; rozdíl zapsán zde, ne tiše opraven beze zmínky.

### Review PR #18: opravy čísel a formulací

Autor schválil větu o S-001 beze změny a zadal review s konkrétními opravami, aby README nic
nenafukovalo a přesně odpovídalo `docs/AI_WORKFLOW.md`:

- **Počty testů.** "243" bylo bez vysvětlení, co to číslo znamená, a chybělo číslo unikátních
  testovacích případů. Opraveno: `docs/TEST_CASES.md` má 119 řádků (unikátní případy, UI případ na
  dvou prohlížečích počítá jednou); 243 je z CI logu a je teď v README označeno jako "test
  executions per CI run" s vysvětlením (UI případy běží 1× na prohlížeč, plus setup/sessions-setup
  kroky). `private/cv-linkedin.md` opraveno z "přes 240 scénářů" na 119 testovacích případů.
- **Role AI.** README i cheatsheet používaly "line by line" a "every decision" — nesedělo to s
  `docs/AI_WORKFLOW.md`, kde autor rozhoduje o klíčových věcech, ne o každém detailu, a review PR
  probíhá s Claude jako druhým reviewerem, ne jako jednostranné čtení řádek po řádku. Opraveno na
  stejnou formulaci všude (README, obě CV varianty, cheatsheet): zadání každé fáze, review s Claude
  jako druhým reviewerem, rozhodnutí o klíčových věcech, schválení oprav, ověření výsledku;
  rozhodnutí AI samotné jsou v `docs/AI_WORKFLOW.md`. "Built and led"/"Postavil jsem a vedl"
  nahrazeno "Designed and drove"/"Navrhl jsem a řídil" — projekt je sólo, bez týmu.
- **Fáze 5a / flaky testy.** README tvrdilo, že kaskáda "silently hid" výsledky "behind a green
  build" — to není doložené (kaskáda se projevila v lokálním běhu, ne jako nedoložené tvrzení o
  skrytí za zeleným CI). Opraveno na fakta z PR #16: lokální běh, kaskáda, oprava zámky, fail-once
  ověření, a navíc že CI teď explicitně selže při `did not run > 0` a flaky test (průchod na retry)
  se v logu vypíše jménem.
- **Rozpor throttlingu.** README tvrdilo "5 per minute … intended behavior" jako ověřený fakt;
  cheatsheet (a F-012) říká, že efektivní limit je 2 pokusy kvůli bugu ve dvojitém inkrementu.
  Obojí je pravda na různých úrovních (konfigurace vs. skutečné chování), ale README to
  prezentovalo nepřesně. Opraveno: README teď říká, že throttle je navržený jako záměrné chování,
  ale bug v logice ho v praxi spouští po 2 pokusech, ne po nastavených 5, s odkazem na F-012.
  `docs/FINDINGS.md` už obsahovalo přesný popis, nic se tam nemuselo měnit.
- **"13 reproducible findings."** F-002 je v `docs/FINDINGS.md` výslovně typovaný jako "pozorování
  (opakované, ale zatím neizolované)" — reprodukuje se jen částečně (2 ze 3 běhů), ne jistě jako
  ostatních 12. "Reproducible" by to nadneslo. Opraveno na "13 documented findings (bugs and
  observations)" v README i cheatsheetu.
- **Cheatsheet otázka 5.** "do opravy nebo mého souhlasu" opraveno na "do vydání opravy nebo do
  souhlasu autora Firefly III", podle přesného znění OQ-15 (souhlas dává maintainer/autor Firefly
  III, ne autor tohoto projektu).
- **CV texty.** Do obou variant (CZ i EN) doplněn jeden řádek s odkazem na repo a na dashboard.
- **Markdown README.** Ověřeno: oba bloky ```` ```bash ```` jsou uzavřené (sudý počet značek),
  všechny sekce mají `##` nadpisy, všechny tabulky mají `|` oddělovač záhlaví — žádná syntaktická
  chyba, která by rozbila zobrazení na GitHubu.

### Druhé kolo review PR #18: 119 ≠ 119 automatizovaných

Autor schválil větu o S-001 beze změny a upozornil, že "119" v README byl počet **navržených**
případů v `docs/TEST_CASES.md`, ne počet automatizovaných — některé jsou ruční (TC-AUTH-08,
TC-AUTH-09, sloupec `Vrstva` = `ručně`), odložené (TC-SEC-08, vědomě do fáze 5) nebo čekají na
rozhodnutí (TC-HIS-11, OQ-06), a ne všechny `Stav: hotovo` byly ověřeny jako skutečně mající
implementovaný test.

- **Rozpad podle `docs/TEST_CASES.md` (sloupce `Stav` a `Vrstva`), ověřeno příkazy:**
  - `grep "^| TC-" docs/TEST_CASES.md | awk -F'|' '{print $(NF-1)}' | sort | uniq -c` → 112 `hotovo`,
    2 `ověřit`, 4 `připraven`, 1 `čeká OQ-06`.
  - Pro každý ze 112 řádků `hotovo` ověřeno `grep -rq "$id" tests/ --include="*.spec.ts"` — všech
    112 má skutečně implementovaný test (0 chybějících).
  - Zbylých 7: `TC-AUTH-08`/`TC-AUTH-09` mají `Vrstva: ručně` (2× manuální, ne automatizovatelné);
    `TC-AUTH-05`/`TC-AUTH-06`/`TC-SEC-03` jsou `připraven` s `Vrstva: UI` a bez implementovaného
    testu (napsané, ještě ne automatizované); `TC-SEC-08` je `ověřit`, ale v textu u tabulky
    výslovně odloženo do fáze 5; `TC-HIS-11` je `čeká OQ-06` (blokováno na otevřené otázce o
    hraniční hodnotě filtru).
  - 112 + 2 + 3 + 1 + 1 = 119.
- **Rozpor s dashboardem.** Číslo testovacích běhů v README bylo 243 (z Playwrightova vlastního
  shrnutí v CI logu), ale živý dashboard (`data.json` stejného běhu, `48324262129`) ukazuje **237**
  s popiskem "setup steps not counted" — `src/dashboard/build-data.ts` odečítá jen projekt `setup`
  (6 kroků), ne `sessions-setup-chromium`/`sessions-setup-firefox` (ty zůstávají v součtu pod
  vrstvou "Other"). README teď používá dashboardové číslo (237), ne vlastní výpočet, aby README a
  dashboard neříkaly dvě různá čísla o stejném běhu. Stejně tak doplněno pokrytí požadavků přímo z
  dashboardu (52 z 57), žádné nové počítání.
- **CV texty.** "119 testovacích případů" opraveno na "112 automatizovaných testovacích případů"
  ve všech čtyřech variantách (CZ/EN × automation/automotive).

| Kdo | Co |
|---|---|
| Autor | zastavil fázi 5a kvůli opakujícímu se vzorci (TC-ACC-13, TC-TRF-08 a další na čistém `main`), zadal postup vyšetření s vysokým effortem a tři konkrétní hypotézy k ověření, trval na reportu před jakoukoli opravou |
| Claude Code (Sonnet) | odstavil fázi 5a (`git stash`), vyšetřil zdrojový kód Firefly III ve spuštěném kontejneru, zachytil pád naživo scratch testem, potvrdil příčinu v auditním logu aplikace a v databázi, napsal report, po schválení implementoval opravu |

### Co vyšetření ukázalo
- Hypotézy „necachovaný zůstatek při souběhu", „UTC vs. Europe/Prague" a „čtení dřív, než zápis
  dokončí" byly jednotlivě vyvráceny (grep v `app/` na `Cache::remember`, kontrola času kontejneru,
  synchronní pořadí v `AccountFactory::createAccount()`).
- Skutečná příčina: `.fill()` na poli částky (počáteční zůstatek, nebo částka transakce) občas
  neudrží hodnotu do odeslání formuláře. Potvrzeno přímo v auditním logu Firefly III
  (`"opening_balance":""` v odeslaném payloadu) a v databázi (žádná transakce pro ten účet).
  Firefly III se v obou zachycených případech zachovalo správně.
- Sdílení browser contextu mezi souběžnými testy bylo prověřeno a vyloučeno jako mechanismus (každý
  test má svůj vlastní, viz `ui.fixtures.ts`); přesný mechanismus ztráty hodnoty uvnitř `.fill()`
  samotného zůstává neprokázaný.

### Rozhodnutí, která udělala AI a autor je může změnit

- Společný helper `fillAndVerify()` v [fill.ts](../src/pages/fill.ts): `fill()` + `toHaveValue()`
  obalené v `toPass()`, aby se pole při ztrátě hodnoty vyplnilo znovu.
- Použito ve všech polích, kde test vyplňuje a hned poté odesílá formulář:
  `new-account.page.ts` (jméno, počáteční zůstatek, datum), `new-transaction.page.ts` (popis,
  cílový účet bez návrhu, částka), `login.page.ts` (e-mail, heslo), `forgot-password.page.ts`
  (e-mail).
- `pickSuggestion()` v `new-transaction.page.ts` (zdrojový/cílový účet s návrhem z autocomplete)
  si ponechává svůj vlastní, dřívější retry — řeší jiný problém (zavírající se menu), ne ztrátu
  hodnoty pole, a vnoření by přidalo složitost bez přínosu.
- `selectOption()` na `<select>` polích (např. `delete-account.page.ts`) nebylo měněno — nejde o
  psaní textu, stejné riziko se na něj nevztahuje.
- `docs/LEARNING.md`: k původnímu nereprodukovanému pozorování TC-ACC-13 (fáze 3) doplněna skutečná
  příčina a obecné pravidlo, že se nereprodukovaný pád nikdy neuzavírá jako vyřešený bez důkazu.

## Fáze 7

Zadání dal autor po auditu repozitáře: opravit slabé testy, automatizovat většinu čekajících scénářů,
sjednotit čísla. Autor schválil tabulku rozhodnutí před psaním a rozhodl, že ruční postupy a sekce o
omezeních se nepíšou.

### Rozhodnutí, která udělala AI a autor je může změnit

- **Jednorázový uživatel C a projekty `ui-lifecycle`.** AI zvolila samostatné projekty, které běží
  jeden test po druhém před throttle testy, protože všechno, co se přihlašuje, sdílí limit přihlášení
  podle IP. Alternativa byla vypínat limit, to by testovalo jiné prostředí.
- **Registrace se otevírá přímo přes API konfigurace (`setRegistrationClosed`)**, stejně jako v TC-SEC-04,
  ne přes přepsání prostředí kontejneru.
- **TC-AUTH-09 bere pro přihlášení následující 30sekundový krok**, protože aplikace nepřijme kód, který
  se použil při zapnutí 2FA. Špatný kód je posunutý o 10 kroků.
- **Oprava dashboardu nad rámec zadání.** AI při kontrole čísel zjistila, že dashboard počítá
  požadavek jako pokrytý i s poznámkou za pomlčkou (REQ-SEC-07 se počítal jako pokrytý bez testu).
  Opravila podmínku na „je pojmenovaný test“ a přidala test. Popisek karty „setup steps not counted“
  změnila na přesnější. Autor to může vrátit.
- **TC-SEC-08 je očekávané selhání (F-015).** Pokus ve 6.7.14 ukázal, že aplikace druhou relaci
  neodhlásí. Zápis nálezu a použití `test.fail` rozhodl autor; `test.fail` se volá až těsně před
  poslední kontrolou, aby chyba v přípravě test normálně shodila. Ověřeno i na 6.7.23, kde je chování
  opravené. Test se nezeslabil.
- **Dashboard se nepřepsal.** Očekávané selhání se tam počítá jako úspěch, ale brána pro plný report
  ho kvůli důkazům bere jako „not-green“. AI to jen oznámila autorovi.
- **Opravené věty o „nejnovější verzi“.** Zápisy ve FINDINGS z 2026-12-04 a 2026-12-05 tvrdily, že 6.7.14
  je nejnovější, ale 6.7.15 vyšla 2026-12-01. AI opravila jen to, co se dalo prokázat podle data vydání.
- **Počet 119 se nezměnil.** Hotových je 119, z toho jeden je očekávané selhání.
