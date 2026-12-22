# Report – Fáze 7 (úplné pokrytí a opravy testů)

Datum: 2026-12-22 · Větev: `phase-7-complete-coverage`

## Proč tato fáze existuje

Audit repozitáře ukázal sedm míst, kde test zelený byl, ale nic neprokazoval, a sedm scénářů, které
nebyly automatizované. Cíl: opravit slabé testy a automatizovat, co jde, bez zeslabení testů a bez
změny počtu 119 jen kvůli hezčímu číslu.

## Co je hotové

| Bod | Co | Soubor |
|---|---|---|
| 1 | TC-SEC-07: token se ověří přes `GET /oauth/personal-access-tokens`, pozitivní kontrola s CSRF, vytvořené tokeny se smažou | `tests/ui/security.ui.spec.ts`, `src/api/tokens.ts` |
| 2 | TC-SEC-29: B je prokazatelně přihlášen a vidí svůj účet | `tests/ui/security.ui.spec.ts` |
| 3 | TC-SEC-30: vlastník vidí název účtu | `tests/ui/security.ui.spec.ts` |
| 4 | TC-TRX-15, TC-TRF-08: `ownJournalCount = 1` uvnitř `toPass` | `tests/ui/e2e.ui.spec.ts` |
| 5 | `checkTestResults`: spadlý `@security` test zakáže nahrání výsledků, test TC-DSH-13 | `src/dashboard/report-content.ts` |
| 6 | TC-AUTH-05, TC-AUTH-06, TC-SEC-03 | `tests/ui/auth.ui.spec.ts`, `tests/ui/lifecycle/sessions.ui.spec.ts`, `tests/ui/security.ui.spec.ts` |
| 7 | TC-AUTH-08, TC-AUTH-09 s jednorázovým uživatelem C | `tests/ui/lifecycle/registration.ui.spec.ts`, `tests/ui/lifecycle/mfa.ui.spec.ts` |
| 8 | TC-HIS-11 (hranice filtrů), nález F-014, uzavřená OQ-06 | `tests/api/history.api.spec.ts`, `docs/FINDINGS.md` |
| 9 | Počty v README, TEST_CASES.md, TRACEABILITY.md a na dashboardu jsou z jednoho skutečného běhu | viz níže |

Body 2 a 3 jsou v jednom commitu.

Nové soubory: `src/data/one-off-user.ts`, `src/fixtures/lifecycle.fixtures.ts`, `src/pages/app-shell.ts`,
`src/pages/mfa.page.ts`, `src/totp.ts`, adresář `tests/ui/lifecycle/`. Nové projekty v
`playwright.config.ts`: `ui-lifecycle` a `ui-lifecycle-firefox` (jeden test po druhém, před throttle
testy, protože všechno, co se přihlašuje, sdílí limit přihlášení podle IP).

## Co hotové není

**TC-SEC-08 (odhlášení ostatních relací) není automatizovaný.** Pokus proběhl, test v repozitáři není
a scénář zůstává ve stavu `ověřit`. Počet automatizovaných případů je proto 118 ze 119, ne 119. Důvod
a důkaz byly předány autorovi k rozhodnutí.

## Jak jsem ověřil, že testy umí selhat

Každý nový nebo upravený test jsem schválně rozbil, ukázal, že spadl, a vrátil.

- TC-SEC-07: token projde po odmítnutí (spadl na seznamu názvů); název kontrolního tokenu změněn.
- TC-SEC-29 / 30: B odhlášen; vlastník na jiné adrese.
- TC-TRX-15 / TC-TRF-08: očekávané `2`; špatný prefix.
- TC-DSH-13: vypnutá kontrola `@security` (spadlo 5 případů); jen `failed` bez `flaky` (spadl případ flaky).
- TC-AUTH-05: návštěvník s cookies uživatele A. TC-SEC-03: registrace otevřená.
- TC-AUTH-06: bez odhlášení; místo odhlášení jen obnovení stránky.
- TC-AUTH-08: kontrola serveru posílá 16 znaků; přijatá kontrola s 15 znaky.
- TC-AUTH-09: 2FA nepotvrzeno; špatný kód ve skutečnosti platný; správný kód špatný.
- TC-HIS-11: očekávání bez hraniční hodnoty (spadlo u `amount_more` i `date_after`).
- Oprava dashboardu (požadavek je pokrytý jen s pojmenovaným testem): stará podmínka vrací u
  REQ-SEC-07 `true`, nový test TC-DSH-07 spadne.

Dvě sabotáže jsem musel opravit: první sabotáž TC-SEC-07 padala na jiné kontrole, než kterou chtěla
ověřit, a sabotáž TC-SEC-03 nechala registraci otevřenou, protože chyba nastala před obnovením. Registraci
jsem hned zavřel přes API a ověřil. Skutečné testy proto zavírají registraci ve `finally` a ve fixture.

## Čísla ze skutečného běhu

Celá sada dvakrát po sobě proti běžícímu prostředí (`npm test`): **254 passed** (4,8 min a 4,6 min), 0
failed, 0 flaky. Z toho projekt `setup` 6 kroků, který dashboard nepočítá, takže dashboard ukazuje
**248** (`npm run dashboard:build`). V těch 248 jsou 4 kroky přípravy a úklidu (2× relace, 2× throttle),
takže skutečných testů je 244. Dříve README psalo 237 a „setup steps not counted“, což platilo jen pro
projekt `setup`. Věta v README i popisek na dashboardu jsou opravené.

- Případů ze 119 automatizovaných: **118** (105 pro Firefly III, z toho 104 hotovo, a 14 testů dashboardu).
- Požadavků pokrytých testem: **56 z 57** (dřív 52 z 57; REQ-SEC-07 se dřív počítal jako pokrytý
  kvůli poznámce za pomlčkou v matici, dashboard to teď nepočítá).
- Nálezů: **14** (F-001 až F-014).
- Dashboard `npm run test:dashboard`: 49 passed. `npm run lint`, `npm run typecheck`: čisté.

## Závislosti

Žádné nové. TOTP se počítá přes `node:crypto` (RFC 6238, ověřeno proti testovacím vektorům z RFC).

## Otázky, které zůstaly otevřené

- TC-SEC-08: co s ním (nález, očekávané selhání, nebo nechat). Rozhoduje autor.
- F-014: je hranice včetně záměr? Rozhodují vlastníci Firefly III, test popisuje skutečné chování.

## Kontrolní otázky

1. Proč test TC-AUTH-09 počítá kód z tajného klíče přes `node:crypto` a proč se kód použitý při zapnutí
   2FA při přihlášení nesmí použít znovu?
2. TC-HIS-11 popisuje skutečné chování, které je v rozporu s dokumentací. Proč je to lepší než ho
   nechat selhat, a co by se stalo, kdyby se chování aplikace změnilo?
3. Proč se uživatel C maže ve `finally` a ve fixture, a ne na konci testu?
