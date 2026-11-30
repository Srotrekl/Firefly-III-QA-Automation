# Report – Fáze 2B (API testy: SEC, AUTH, BUD, HIS)

Datum: 2026-11-30 · Větev: `phase-2b-api` · Zadání: [FAZE-2B.md](../prompts/FAZE-2B.md)

## Co je hotové

- **Druhý uživatel B** v global setupu (token v `.auth/token-b.json`), fixtures `apiB`, `dataB`,
  `tokensOf`. OQ-01 uzavřena.
- **42 scénářů automatizováno jako 148 nových testů.**

| Oblast | Scénáře | Testy | Soubory v `tests/api/` |
|---|---|---|---|
| SEC | TC-SEC-01, 02, 09 až 26 | 125 | `security-isolation`, `-listing`, `-writes`, `-access` |
| AUTH | TC-AUTH-01, 02 | 2 | `auth` |
| BUD | TC-BUD-01 až 10 | 11 | `budgets` |
| HIS | TC-HIS-01 až 10 | 10 | `history` |

- Matice přístupu k cizím datům: 20 typů objektů a zvlášť účty ([owned-resources.ts](../../src/data/owned-resources.ts)).
- Tagy `@security` (SEC a AUTH), sekce „Security testing“ v README.
- Šest nových nálezů F-004 až F-009, otázky OQ-11 až OQ-14, požadavky REQ-SEC-08 až 10.

## Výsledek bezpečnostních testů

V testovaných požadavcích se uživatel B k datům A **nedostal**: nic nepřečetl, nezměnil, nesmazal ani
nepoužil, ani přes seznamy, hledání, našeptávače, reporty, exporty, `user_group_id` nebo pole navíc.
Poškozené, podvržené a zrušené tokeny byly odmítnuty. Platí jen pro to, co testy vyjmenovávají.

Odchylky od očekávání v zadání (data se při nich neukázala ani nezměnila):

- Webhooky, skupiny uživatelů a správa vracejí cizímu uživateli **401**, ne 404 nebo 403 (OQ-13).
- Report s cizím ID účtu ID zahodí a ukáže vlastní účty volajícího (OQ-12).
- `user_group_id` některé požadavky odmítnou a jiné ignorují (OQ-13).

### Bod 3 zadání (únik informací)
- `APP_ENV` a `APP_DEBUG` **už produkční byly**: nenastavujeme je a platí výchozí `production` a
  `false` (ověřeno v běžícím kontejneru). Prostředí se kvůli tomu neměnilo.
- F-002 byl znovu zopakován v tomto nastavení.
- **Posouzení bezpečnostní stránky chybových odpovědí v repu není.** Repo je veřejné; zápis dostal
  autor mimo git a rozhodne o něm.
- TC-SEC-26 ověřuje jen vyjmenované chyby (401, 404, 405, 406, 422 a dvě vyvolané 500). Neříká nic o
  ostatních chybových odpovědích.

## Co hotové není

- TC-HIS-11 (krajní hodnoty hledání) čeká na rozhodnutí OQ-06.
- UI scénáře SEC a AUTH patří do fáze 3. Povolení registrace na stránce `/settings` (TC-SEC-04)
  neověřeno, setup používá API.
- Matice neobsahuje společné číselníky (měny, typy vazeb) a nastavení uživatele, protože se neadresují
  číslem cizího objektu. Sdílené skupiny (víc uživatelů v jedné) se netestují.
- Dotazy `currencies/EUR/rules`, `…/recurrences` a export pokladniček nejsou v porovnávacích
  seznamech: vlastníkovi vracejí 500 (F-008, F-009), takže nejde udělat kladnou kontrolu.
- Výsledek CI v reportu není, je vidět v PR.

## Nálezy

| ID | Co | Typ |
|---|---|---|
| F-004 | Během změn směnných kurzů ostatní požadavky občas skončí 500 | bug |
| F-005 | Prázdná skupina pravidel: test i spuštění vrací 500 | bug |
| F-006 | `currencies/{code}/cer` vrací 500 | bug |
| F-007 | Neplatné znaky v našeptávači vrací 500 | bug |
| F-008 | Pravidla a opakované platby podle měny vracejí 500 | bug |
| F-009 | CSV export pokladniček vrací 500 | bug |

Reprodukce: `scripts/repro-f004.mjs`, `scripts/repro-500.mjs`. Podrobnosti ve
[FINDINGS.md](../FINDINGS.md). Nic nebylo odesláno.

## Stabilita

Při psaní testů se objevily náhodné pády. Příčiny a opatření:

| Příčina | Opatření |
|---|---|
| F-004: testy s kurzy shazovaly jiné testy | projekt `api-exclusive`: po jednom, po všech ostatních |
| F-002: deadlock při mnoha souběžných transakcích | testy seznamů běží v souboru po jednom |
| chyba testu: kontrola vlastníkem přejmenovala sdílenou skupinu uživatele | u skupiny se neopakuje |
| chyba testu: porovnávalo se pořadí objektů, které mění souběžné mazání | pole `order` a `updated_at` se neporovnávají |
| chyba testu: stejný název účtu v jednom testu, datum před rokem 1970 | opraveno |

Žádné opakování požadavků ani testů nepřibylo.

Očekávání, která byla v první verzi testů špatně a upravila se podle ověřeného chování: report s cizím
ID (čekán prázdný výsledek) a úprava transakce s cizí skupinou (čekáno 401, aplikace ji ignoruje;
ověřeno v API i databázi, že vše patří odesílateli).

## Ověření z čistého stavu

`env:down` → `env:up`, potom:

| Běh | Výsledek |
|---|---|
| `lint`, `typecheck` | bez chyb |
| `npm test` | 197 z 197 |
| `npx playwright test --project=api --repeat-each=3` | 560 z 560 |
| `npx playwright test --project=setup --project=api-exclusive --no-deps --workers=1 --repeat-each=3` | 27 z 27 |

V logu aplikace jen 500, které testy vyvolávají záměrně (F-006, F-007). V databázi žádná zbylá data
testů, registrace zakázaná.

Pozor: `--repeat-each=3` s oběma projekty v jednom příkazu zopakuje jen `api-exclusive` (projekt
`api` se bere jako jeho závislost a běží jednou). Proto dva příkazy.

## Test musí spadnout

Každý nový scénář byl jednou dočasně rozbit, spadly všechny jeho testy a soubory se vrátily do
původního stavu (ověřeno kontrolním součtem). U testů oprávnění rozbití napodobuje chybu aplikace:
požadavek cizího uživatele pošle vlastník, takže se data „ukážou“.

| Scénář | Co se rozbilo | Spadlo | Čím spadl |
|---|---|---|---|
| TC-SEC-01 | cizí požadavek poslán tokenem vlastníka | 1 z 1 | čekáno 404, přišlo 200 |
| TC-SEC-02 | úprava poslána tokenem vlastníka | 1 z 1 | čekáno 404, přišlo 200 |
| TC-SEC-09 | čtení posláno tokenem vlastníka | 20 z 20 | čekáno 404, přišlo 200 |
| TC-SEC-10 | změna poslána tokenem vlastníka | 18 z 18 | čekáno 404, přišlo 200 |
| TC-SEC-11 | mazání posláno tokenem vlastníka | 18 z 18 | čekáno 404, přišlo 204 |
| TC-SEC-12 | seznam čtený vlastníkem místo B | 2 z 2 | v seznamu B se objevila data A |
| TC-SEC-13 | hledání poslal vlastník | 1 z 1 | hledání vrátilo data A, čekán prázdný výsledek |
| TC-SEC-14 | našeptávač volal vlastník | 1 z 1 | našeptávač vrátil data A, čekáno `[]` |
| TC-SEC-15 | reporty volal vlastník | 1 z 1 | v reportu se objevila data A |
| TC-SEC-16 | požadavky poslal vlastník | 1 z 1 | čekáno 401, přišlo 200 |
| TC-SEC-17 | transakci s účtem A poslal A | 6 z 6 | čekáno 422, transakce se uložila (200) |
| TC-SEC-18 | odkaz na objekt A poslal A; u předplatného opačné očekávání | 11 z 11 | čekáno 422, požadavek uspěl; u předplatného `bill_id` bylo prázdné |
| TC-SEC-19 | očekáván nezměněný zůstatek bez výdaje | 2 z 2 | čekáno 10000, přišlo 7500 |
| TC-SEC-20 | prohozen vlastník a cizí uživatel | 7 z 7 | čekáno 200, přišlo 404 |
| TC-SEC-21 | prohozen vlastník a cizí uživatel | 7 z 7 | čekáno 200, přišlo 404 |
| TC-SEC-22 | očekáván úspěch (200) | 7 z 7 | čekáno 200, přišlo 401 |
| TC-SEC-23 | poslán pravý token | 6 z 6 | čekáno 401, přišlo 200 |
| TC-SEC-24 | zrušen neexistující token | 1 z 1 | čekáno 204, přišlo 404 |
| TC-SEC-25 | token ruší jeho vlastník | 1 z 1 | čekáno 404, přišlo 204 |
| TC-SEC-26 | do odpovědi přidán text SQL chyby | 13 z 13 | detektor našel SQL, čekán prázdný seznam |
| TC-AUTH-01 | očekáván úspěch (200) | 1 z 1 | čekáno 200, přišlo 401 |
| TC-AUTH-02 | účet zakládá uživatel s tokenem | 1 z 1 | čekáno 401, přišlo 200 |
| TC-BUD-01 | rozpočet poslán s názvem | 1 z 1 | čekáno 422, rozpočet vznikl (200) |
| TC-BUD-02 | druhý rozpočet s jiným názvem | 1 z 1 | čekáno 422, rozpočet vznikl (200) |
| TC-BUD-03 | poslána kladná částka | 2 z 2 | čekáno 422, limit vznikl (200) |
| TC-BUD-04 | poslána nulová částka | 1 z 1 | čekáno 200, přišlo 422 |
| TC-BUD-05 | výdaj o 1 nižší | 1 z 1 | čekáno −2500, přišlo −2400 |
| TC-BUD-06 | druhý výdaj uvnitř období | 1 z 1 | čekáno −1000, přišlo −3500 |
| TC-BUD-07 | místo příjmu poslán výdaj | 1 z 1 | čekáno prázdné `budget_id`, přišlo číslo rozpočtu |
| TC-BUD-08 | výdaj jen 50 | 1 z 1 | čekáno −20000, přišlo −5000 |
| TC-BUD-09 | smazána neexistující transakce | 1 z 1 | čekáno 204, přišlo 404 |
| TC-BUD-10 | očekávána započtená dolarová částka | 1 z 1 | čekána i dolarová částka, přišla jen eurová |
| TC-HIS-01 | den před posunut dovnitř období | 1 z 1 | ve výpisu navíc `day-before` |
| TC-HIS-02 | období ve správném pořadí | 1 z 1 | čekáno 422, přišlo 200 |
| TC-HIS-03 | hledán druhý popis | 1 z 1 | čekáno `coffee`, přišlo `bakery` |
| TC-HIS-04 | hledán jiný den | 1 z 1 | čekáno `that-day`, přišlo `earlier` |
| TC-HIS-05 | širší rozsah | 1 z 1 | ve výsledku navíc `after-range` |
| TC-HIS-06 | hledána jiná částka | 1 z 1 | čekáno `costs-2`, přišlo `costs-3` |
| TC-HIS-07 | jiná mez amount_more | 1 z 1 | ve výsledku navíc `costs-20` |
| TC-HIS-08 | kategorii dostaly oba výdaje | 1 z 1 | ve výsledku navíc `without-category` |
| TC-HIS-09 | vypuštěna podmínka na částku | 1 z 1 | ve výsledku navíc `category-only` |
| TC-HIS-10 | hledán existující popis | 1 z 1 | čekán prázdný výsledek, přišla transakce |

## Opravy po review

- README: doplněno, že webhooky se zapínají jen v lokálním testovacím prostředí.
- Nový soubor [FAZE-2B-REVIEW.md](../prompts/FAZE-2B-REVIEW.md) se zadáním review.
- Na pokyn autora přibylo do `CLAUDE.md` pravidlo, kdy si říct o vyšší effort.
- Testy ani jejich očekávání se neměnily. Z čistého stavu po opravě znovu `lint`, `typecheck` a
  `npm test`.
- Sloučení PR #4 provede na pokyn autora Claude Code (jednorázová výjimka).

## Nové a změněné soubory

- Nové v `src/api/`: `budgets.ts`, `configuration.ts`, `history.ts`, `resources.ts`, `snapshot.ts`,
  `tokens.ts`, `users.ts`
- Nové v `src/data/`: `owned-resources.ts`, `owned-world.ts`, `cross-user-requests.ts`,
  `forged-tokens.ts`, `leaks.ts`
- Nové testy: `auth`, `budgets`, `history` a čtyři `security-*.api.spec.ts`
- Nové skripty: `scripts/repro-f004.mjs`, `scripts/repro-500.mjs`
- Změněné: `tests/setup/global.setup.ts`, `tests/db/smoke.db.spec.ts`, `playwright.config.ts`,
  `eslint.config.mjs`, `.gitignore`, `.prettierignore`, `docker/.env.example`, `src/auth-files.ts`,
  `src/env.ts`, `src/fixtures/`, `src/api/types.ts`, `src/api/transactions.ts`, `src/data/dates.ts`,
  `src/data/test-data.ts`, `README.md`, dokumenty v `docs/`

## Nové závislosti

Žádné.

## Otázky a rizika

- **Starší `docker/.env` nemá údaje uživatele B.** Smaž ho a spusť znovu `env:up`. Na tomto počítači
  už jsou doplněné.
- Setup zapíná webhooky, což není výchozí stav aplikace.
- Když spadne test v projektu `api`, `ui-chromium` nebo `db`, testy `api-exclusive` se nespustí
  (report je ukáže jako „did not run“).
- F-002 se může v CI projevit jako náhodný pád testu, který vytváří transakce.
- TC-SEC-10 pošle po uživateli B stejné požadavky i jako vlastník; u typů s akcí (spuštění pravidla,
  webhooku) ji tedy vlastník skutečně provede (jen na datech testu).
- Jen bezpečnostní testy: `npx playwright test --project=api --grep @security`. Bez `--project=api`
  běží celá sada, protože projekt `api-exclusive` má ostatní jako závislosti. Čtyři testy
  `@exclusive` běží jen s celou sadou.
- Dokument `REQUIREMENTS.md` dostal i zdroje „ověřeno“ pro požadavky ověřené ve fázi 2A (OQ-09).

## 3 kontrolní otázky pro autora

1. Co je IDOR a jak testy poznají, že aplikace je proti němu v pořádku?
2. Proč je lepší cizímu uživateli odpovědět 404 než 403?
3. Testy prošly. Znamená to, že je Firefly III bezpečný?

Odpovědi (**napsala AI**) jsou v [LEARNING.md](../LEARNING.md).
