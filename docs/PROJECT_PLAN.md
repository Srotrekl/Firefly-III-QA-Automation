# Firefly III QA Automation – plán projektu

> Hlavní dokument projektu. Říká, **proč** projekt stavíme, **co** umí, **jak** je postavený a **v jakém pořadí** vzniká.
> Kdo v repu hledá orientaci, začne tady.

---

## 1. Proč projekt existuje

**Cíl:** ukázat, že umím dělat práci automatizačního testera v reálném týmu. Nejde jen o psaní testů, ale o celý postup:

1. převezmu aplikaci, kterou jsem nenapsal,
2. pochopím ji a sepíšu požadavky,
3. navrhnu testovací strategii a scénáře,
4. zautomatizuji je na 3 úrovních (API, UI, databáze),
5. testy pouštím v CI a výsledky reportuji,
6. nalezené problémy popíšu tak, aby je vývojář dokázal zopakovat.

**Proč Firefly III:** je to reálná open-source aplikace pro osobní finance (účty, transakce, převody, rozpočty). Má REST API, běží v Dockeru a ukládá data do PostgreSQL. Finanční doména odpovídá pozicím v bankách a pojišťovnách.

**Proč tyhle nástroje:** podle průzkumu českých inzerátů (11/2026) se u automatizačních pozic nejčastěji opakují Playwright, TypeScript, REST API, SQL, CI/CD a návrh testovacích scénářů.

**Co projekt NENÍ:** není to vývoj aplikace. Firefly III neupravujeme, jen ho testujeme.

---

## 2. Co projekt umí (cílový stav)

| Schopnost | Kde ji najdeš |
|---|---|
| Spustí Firefly III + PostgreSQL jedním příkazem | `docker/` |
| Sám si vytvoří testovacího uživatele a API token | `tests/setup/` |
| API testy (hlavní vrstva, nejvíc testů) | `tests/api/` |
| UI testy klíčových toků | `tests/ui/` |
| Testy napříč vrstvami: akce v UI → ověření přes API a SQL | `tests/e2e/` |
| Kontroly integrity dat v databázi | `tests/db/` |
| Testy běží při každém pushi a report je veřejně online | `.github/workflows/`, GitHub Pages |
| Testovací dokumentace: požadavky, strategie, scénáře, matice pokrytí | `docs/` |
| Skutečné nálezy a bug reporty | `docs/FINDINGS.md`, GitHub Issues |
| Vysvětlení pojmů a postupů pro autora | `docs/LEARNING.md` |
| Pravdivý popis práce s AI | `docs/AI_WORKFLOW.md` |

---

## 3. Architektura testů

```
            ┌──────────────────────────────┐
            │  Firefly III (Docker, pinned)│
            │   web UI   │   REST API      │
            └─────┬──────┴──────┬──────────┘
                  │             │
     Playwright UI│             │Playwright request (API)
                  │             │
            ┌─────┴─────────────┴─────┐
            │        TESTY (TS)       │──── SQL SELECT (read-only uživatel)
            └─────────────────────────┘          │
                                          ┌──────┴──────┐
                                          │ PostgreSQL  │
                                          └─────────────┘
```

**Testovací pyramida (proč je API nejvíc):**
- **API**: rychlé a stabilní, pokrývá logiku a validace. Cíl je ~60 % testů.
- **UI**: pomalé a křehčí, jen klíčové uživatelské toky. Cíl je ~25 %.
- **E2E napříč vrstvami + DB**: málo testů, ale jsou nejsilnější důkaz, že data opravdu sedí. Cíl je ~15 %.

**Pravidla pro data:**
- Každý test si svá data vytvoří sám přes API (unikátní název s náhodnou příponou) a po sobě uklidí.
- Testy na sobě nezávisí a dají se pouštět paralelně a v libovolném pořadí.
- V CI se pokaždé startuje čistá databáze.
- Žádná skutečná finanční data, všechno je vymyšlené.

**Pravidla pro SQL:**
- Databáze je **doplňková** kontrola, nenahrazuje API. Interní struktura DB se může mezi verzemi měnit.
- Pro testy existuje zvláštní DB uživatel, který smí jen číst (`SELECT`).

---

## 4. Struktura repa

```
firefly-iii-qa-automation/
├── docker/
│   ├── docker-compose.yml      # Firefly III (připnutá verze) + PostgreSQL
│   ├── .env.example            # vzor proměnných, skutečný .env se necommituje
│   └── db-init/
│       └── 01-readonly-user.sql
├── tests/
│   ├── setup/                  # global setup: registrace uživatele, PAT token, přihlášení UI
│   ├── api/
│   ├── ui/
│   ├── e2e/
│   └── db/
├── src/
│   ├── api/                    # API klient (accounts, transactions…)
│   ├── pages/                  # Page Object Model
│   ├── db/                     # připojení k PostgreSQL, hotové dotazy
│   ├── fixtures/               # Playwright fixtures (api, db, testovací data)
│   └── data/                   # buildery a datové sady (hraniční hodnoty)
├── docs/
│   ├── PROJECT_PLAN.md         # tento soubor
│   ├── REQUIREMENTS.md         # požadavky REQ-xxx odvozené z dokumentace a průzkumu
│   ├── TEST_STRATEGY.md        # co, jak, proč, co ne, rizika
│   ├── TEST_PLAN.md            # rozsah, prostředí, kritéria hotovo
│   ├── TEST_CASES.md           # scénáře TC-xxx (i ruční)
│   ├── TRACEABILITY.md         # REQ → TC → automatický test
│   ├── EXPLORATORY/            # zápisy z explorativního testování
│   ├── FINDINGS.md             # skutečné nálezy (bug / otázka / pozorování)
│   ├── OPEN_QUESTIONS.md       # věci, které nevíme jistě
│   ├── LEARNING.md             # vysvětlení pojmů česky + kontrolní otázky
│   ├── AI_WORKFLOW.md          # jak vznikal kód s AI, co dělal autor
│   ├── phase-reports/          # FAZE-0.md, FAZE-1.md… (podklad pro review)
│   └── prompts/                # prompty, kterými se fáze zadávaly (transparentnost práce s AI)
├── .github/
│   ├── workflows/ci.yml
│   └── ISSUE_TEMPLATE/bug_report.md
├── CLAUDE.md
├── README.md                   # anglicky, krátce: co to je, jak spustit, odkaz na report
├── playwright.config.ts
├── package.json
├── tsconfig.json
├── eslint.config.mjs
├── .nvmrc                      # připnutá verze Node.js
├── .gitattributes              # jednotné konce řádků (Windows vs Linux)
├── .gitignore
└── LICENSE                     # MIT – jen pro náš testovací kód, Firefly III má vlastní licenci (AGPL) a jeho kód nekopírujeme
```

---

## 5. Identifikátory (aby se v tom dalo vyznat)

| Prefix | Význam | Příklad |
|---|---|---|
| `REQ-` | požadavek | `REQ-TRF-01` Převod mezi vlastními účty změní oba zůstatky |
| `TC-` | testovací scénář | `TC-TRF-03` transfer with zero amount is rejected |
| `F-` | nález | `F-002` Filtr historie nezahrne poslední den |

Název každého automatického testu začíná ID scénáře: `test('TC-TRF-03 transfer with zero amount is rejected', …)`.
Díky tomu jde z reportu dohledat scénář a z něj požadavek.

Oblasti: `AUTH` přihlášení, `ACC` účty, `TRX` transakce (příjem/výdaj), `TRF` převody, `BUD` rozpočty, `HIS` historie/vyhledávání, `SEC` oprávnění a bezpečnost.

---

## 6. Rozsah testování

| Oblast | Hlavní scénáře |
|---|---|
| AUTH | platné/neplatné přihlášení, odhlášení, API bez tokenu → 401 |
| ACC | vytvoření účtu, počáteční zůstatek, úprava, smazání, povinná pole |
| TRX | výdaj a příjem, úprava, smazání, dopad na zůstatek |
| TRF | převod mezi účty: oba zůstatky, nedovolené kombinace účtů |
| BUD | rozpočet a výdaj, který ho čerpá |
| HIS | filtr podle data (krajní dny!), částky, kategorie, prázdný výsledek |
| SEC | uživatel B nevidí ani nezmění data uživatele A (UI i API) |

**Techniky návrhu:** hraniční hodnoty (0, 0,01, záporné číslo, velmi velké číslo, víc desetinných míst), třídy ekvivalence, stavové přechody, negativní testy, oprávnění.

**Mimo rozsah:** výkon, data importer, e-maily, mobilní zobrazení (případně později).

**Známá rizika (ověřit v praxi):**
- **Druhý uživatel pro SEC testy:** Firefly III po registraci prvního uživatele může další registrace zablokovat (single user mode). Řešení najít ve fázi 2: přepnout nastavení jako admin, nebo uživatele založit jinak. Zapsat do OPEN_QUESTIONS.
- **První start trvá:** při prvním spuštění Firefly III vytváří databázi, takže healthcheck potřebuje delší `start_period`.
- **Měna a formát čísel:** výchozí měnu a formát částek ověřit hned ve fázi 0. Hraniční testy na desetinná místa na tom závisí.
- **Změna DB schématu mezi verzemi:** proto je verze připnutá a SQL je jen doplňková kontrola.

---

## 7. Fáze

Každá fáze = 1 větev + 1 Pull Request + 1 report v `docs/phase-reports/`. Další fáze začne až po review a schválení.

| Fáze | Obsah | Hotovo (Definition of Done) |
|---|---|---|
| **0 Prostředí** | Docker (připnutá verze), read-only DB uživatel, global setup (uživatel + token), 1 smoke test API + 1 smoke UI, CI, lint | `npm run env:up && npm test` projde lokálně i v CI |
| **1 Analýza** | Explorativní testování (dělá autor), REQUIREMENTS, TEST_STRATEGY, TEST_PLAN, TEST_CASES, TRACEABILITY | každý REQ má aspoň 1 TC, prioritu a zdroj |
| **2 API** | API klient + testy ACC, TRX, TRF, AUTH, SEC, validace | všechny TC s vrstvou API jsou zautomatizované nebo zdůvodněné |
| **3 UI** | Page Objects + klíčové toky (login, účet, transakce, převod, filtr) | UI testy jsou stabilní při `--repeat-each=5` |
| **4 DB + E2E** | DB helper, testy UI → API → SQL, kontroly integrity | aspoň 3 testy napříč vrstvami + 2 integritní |
| **5 Kvalita a CI** | paralelní běh, 2 prohlížeče, report na GitHub Pages, noční běh, kontrola flaky testů | CI zelené 3× za sebou, report je veřejný |
| **6 Prezentace** | README (nahoře odznak CI, odkaz na živý report, tabulka „co projekt pokrývá“ s počty testů po vrstvách, GIF z běhu UI testu), FINDINGS, AI_WORKFLOW, text do CV a LinkedIn, tahák na pohovor | repo projde kontrolou „recruiter za 2 minuty“ |

---

## 8. Jak spolupracujeme

| Role | Kdo | Co dělá |
|---|---|---|
| Autor / QA | Štěpán | zadává fáze, testuje ručně, spouští testy, rozumí jim, schvaluje a merguje PR |
| Implementace | Claude Code (Sonnet) | píše kód a dokumentaci podle CLAUDE.md, na konci fáze napíše report |
| Review | Claude v Claude Desktop | kontroluje PR a report, vrací opravy jako hotový prompt pro Sonnet |

Postup fáze: prompt → Sonnet pracuje ve větvi → report + PR → Štěpán si testy pustí sám → review (Claude v Claude Desktop) → opravy → Štěpán odpoví na kontrolní otázky v LEARNING.md → merge.
