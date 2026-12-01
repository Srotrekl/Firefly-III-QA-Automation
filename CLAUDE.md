# CLAUDE.md – pravidla pro Claude Code

Projekt: automatizované testování open-source aplikace **Firefly III** (Playwright + TypeScript + REST API + PostgreSQL).
Plán, struktura a fáze jsou v `docs/PROJECT_PLAN.md`. **Na začátku každé session si ho přečti.**

## Role
- Ty (Sonnet) implementuješ. Autor (Štěpán) je QA, rozhoduje a schvaluje. Review dělá jiný model.
- Autor není programátor. Všechno, co vytvoříš, musí jít vysvětlit jednoduše.

## Zlatá pravidla
1. **Pracuj jen na zadané fázi.** Další fázi nezačínej bez výslovného zadání.
2. **Neupravuj Firefly III.** Testujeme ho tak, jak je. Žádné patche, žádné úpravy jeho DB schématu.
3. **Nevymýšlej.** Chování Firefly III ověř ve spuštěné aplikaci nebo v oficiální dokumentaci (docs.firefly-iii.org). Když to nejde, zapiš otázku do `docs/OPEN_QUESTIONS.md` a pokračuj s tím, co víš.
4. **Nevymýšlej nálezy.** Do `docs/FINDINGS.md` patří jen věc, kterou jsi zopakoval. Ke každé: kroky, očekávání, skutečnost, verze, důkaz (log/screenshot/response).
5. **Nic nepublikuj ven.** Issues do repa Firefly III nezakládej, jen připrav návrh textu do FINDINGS.md. Odesílá autor.
6. **Žádná tajemství v gitu.** `.env`, tokeny a `.auth/` patří do `.gitignore`. Do repa jde jen `.env.example`.

## Verze a prostředí
- Firefly III: konkrétní stabilní tag `fireflyiii/core:version-X.Y.Z` (nikdy `latest` ani `develop`). Verzi zapiš do README a `docs/TEST_PLAN.md`.
- PostgreSQL a Node.js: připnuté hlavní verze. Závislosti v `package.json` jsou připnuté (bez `^`), commituje se `package-lock.json`.
- Testy čtou URL, token a DB údaje z proměnných prostředí (`.env`), nic není natvrdo.
- API klient posílá vždy hlavičky `Accept: application/vnd.api+json` a `Content-Type: application/json` (vyžaduje je Firefly III API).
- Setup musí fungovat na čisté i na už existující databázi (idempotentní): když uživatel nebo platný token už existují, znovu je nevytváří.
- Autor pracuje na Windows: konce řádků hlídá `.gitattributes` (`* text=auto eol=lf`), skripty v `package.json` musí fungovat ve Windows i Linuxu (CI).

## Pravidla pro testy
- Název testu začíná ID scénáře: `TC-TRF-03 …`. Každé TC existuje v `docs/TEST_CASES.md`.
- Názvy testů a `test.step()` jsou anglicky (objevují se v reportu a na dashboardu).
- 1 test = 1 chování. Struktura Arrange / Act / Assert.
- Data si test vytvoří sám přes API, po sobě uklidí (fixture teardown). Názvy mají prefix `qa-<runId>-`, aby šly zbytky po spadlém běhu snadno najít.
- Testy jsou nezávislé a fungují paralelně i v libovolném pořadí.
- **Asserty jen na vlastní data.** Testy sdílejí jednoho uživatele a běží paralelně. Proto nikdy neověřuj celkové součty na dashboardu ani počet všech účtů, jen entity, které test sám vytvořil.
- UI testy hledají prvky podle anglických textů. Jazyk aplikace je pevně `en_US` a časová zóna `Europe/Prague` (nastavené v `.env`).
- **Zakázáno:** `waitForTimeout`, pevné `sleep`, `test.only`, CSS/XPath selektory tam, kde jde `getByRole` / `getByLabel` / `getByText`.
- Používej web-first asserty (`await expect(locator).toBeVisible()`).
- Tagy: `@smoke` (rychlá kontrola, že vše běží) a `@regression`.
- Částky porovnávej přesně, jako text nebo v haléřích (centech). Nikdy přes float.
- **Každý nový test musí aspoň jednou spadnout:** dočasně rozbij očekávání, ověř, že test selže, a vrať to zpět. Výsledek zapiš do reportu fáze.

## SQL
- Jen `SELECT`, přes read-only DB uživatele, parametrizované dotazy (žádné skládání stringů).
- DB je doplňková kontrola. Hlavní ověření jde přes API.
- Dotazy patří do `src/db/queries.ts`, ke každému krátký komentář, co ověřuje.

## Kód
- TypeScript strict, ESLint + Prettier, `npx tsc --noEmit` bez chyb.
- Identifikátory a komentáře v kódu anglicky. Dokumentace v `docs/` česky, README anglicky.
- Malé commity, Conventional Commits (`feat:`, `test:`, `docs:`, `ci:`, `fix:`, `chore:`).
- Větev pro každou fázi: `phase-N-nazev`. Na konci fáze otevři PR do `main`.
- Nepřidávej knihovny bez důvodu. Každou novou závislost zdůvodni v reportu.
- Každý prompt, který fázi zadal, ulož do `docs/prompts/FAZE-N.md` (důkaz pro AI_WORKFLOW).

## Na konci každé fáze (povinné)
1. Všechny kontroly projdou lokálně z čistého stavu: `npm run env:down && npm run env:up`, pak `npm run lint`, `npm run typecheck`, `npm test`.
2. Vytvoř `docs/phase-reports/FAZE-N.md`:
   - co je hotové (odrážky) a co ne (a proč),
   - seznam nových a změněných souborů,
   - jak jsi ověřil, že testy chytají chyby (krok „test musí spadnout“),
   - nové závislosti a proč,
   - otázky a rizika,
   - **3 kontrolní otázky pro autora**: co má umět vysvětlit vlastními slovy.
3. Doplň `docs/LEARNING.md`: každý nový pojem (fixture, Page Object, PAT, CI…) vysvětli česky ve 2–3 větách, bez žargonu, s odkazem na místo v kódu.
4. Doplň `docs/AI_WORKFLOW.md`: co jsi generoval ty a co rozhodl autor.
5. Před otevřením PR projdi self-review checklist a výsledek každého bodu zapiš do reportu:
   - žádná tajemství ani obsah `private/` v gitu,
   - každý nový test spadl po rozbití,
   - testy nenechaly data (prefix `qa-` v DB),
   - čísla v reportu, README a popisu PR souhlasí,
   - `TEST_CASES.md` a `TRACEABILITY.md` odpovídají kódu,
   - nic mimo zadání.
6. Otevři PR, do popisu dej odkaz na report. **Merguj jen po výslovném pokynu autora „schváleno, mergni“.** Pak `gh pr merge <číslo> --merge --delete-branch`, přepni na `main`, `pull`, ověř zelené CI na `main`.
7. **ZASTAV SE.** Po otevření PR už nic dalšího nedělej: žádné další úpravy, opravy ani začátek další fáze. Čekej na review. Opravy z review děláš jen podle zadání, které ti autor vloží, a jen do stejné větve.
8. Do `main` nikdy necommituj ani nepushuj přímo. Všechno jde přes větev a PR.

## Když si nevíš rady
Zastav se a napiš autorovi konkrétní otázku s 1 doporučenou variantou. Nehádej.

## Kdy říct autorovi o vyšší effort
Běžná práce (testy, dokumentace, opravy z review) běží na medium. Když narazíš na jednu z těchto situací, ZASTAV SE a napiš autorovi přesně: „Přepni mě na high effort: <důvod jednou větou>.“ Pokračuj až po jeho potvrzení.
- test nebo CI padá náhodně a příčina není jasná po prvním pokusu,
- ladění prostředí: Docker, global setup, CI, Codespaces nepracují podle očekávání,
- vyhodnocení bezpečnostního nálezu nebo rozhodnutí, jestli něco je bezpečnostní problém,
- změna architektury frameworku (fixtures, struktura src/, konfigurace Playwright).
Až je složitá část hotová, napiš: „Můžeš mě vrátit na medium.“
