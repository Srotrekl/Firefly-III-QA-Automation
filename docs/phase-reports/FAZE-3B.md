# Report – Fáze 3b (doplnění mezery z fáze 3)

Datum: 2026-12-05 · Větev: `phase-3b-ui-gaps` · Zadání: [FAZE-3B.md](../prompts/FAZE-3B.md)

## Proč tato fáze existuje

Při přípravě zadání fáze 4 autor znovu přešel `docs/TEST_CASES.md` a zjistil, že fáze 3 (sloučená
jako PR #8) ve skutečnosti nedodala celý svůj plánovaný rozsah vrstvy UI. Šest scénářů zůstalo ve
stavu `ověřit`/`připraven` i po mergi: **TC-SEC-06, TC-SEC-07** (vysoká priorita), **TC-ACC-11,
TC-SEC-04, TC-SEC-05** (střední), **TC-SEC-08** (nízká). Podrobnosti a poučení jsou zapsané i v
[FAZE-3.md](FAZE-3.md) (sekce „Poctivá poznámka“), [LEARNING.md](../LEARNING.md) a
[AI_WORKFLOW.md](../AI_WORKFLOW.md).

## Co je hotové

| TC | Co | Soubor |
|---|---|---|
| TC-SEC-04 | Vlastník může povolit registraci (a zase ji zakázat) | `tests/ui/security.ui.spec.ts` |
| TC-SEC-05 | Obnova hesla odpovídá stejně, ať e-mail existuje, nebo ne | `tests/ui/security.ui.spec.ts` |
| TC-SEC-06 | Stránky bez přihlášení (login, obnova hesla) neukazují e-mail, účet ani částku uživatele | `tests/ui/security.ui.spec.ts` |
| TC-SEC-07 | Formulářový požadavek bez CSRF tokenu je odmítnut (uzavírá OQ-14) | `tests/ui/security.ui.spec.ts` |
| TC-ACC-11 | Transakce se při mazání účtu přesunou na vybraný cílový účet | `tests/ui/accounts.ui.spec.ts` |

Nové Page Objects: `src/pages/register.page.ts`, `src/pages/forgot-password.page.ts`,
`src/pages/delete-account.page.ts`. Žádné CSS/XPath selektory v testech; pole bez přístupného popisku
(`move_account_before_delete`, stejná mezera jako u pole částky, OQ-03) je v Page Objectu hledané
podle `id`, s komentářem proč.

**TC-SEC-08 vědomě odloženo do fáze 5** — důvod zapsán přímo do `TEST_CASES.md`: nízká priorita a
scénář vyžaduje zneplatnění testovacích přihlášení (`.auth/`), což patří spíš k fázi 5 (paralelní
běh, kontrola flaky testů) než do malého doplnění fáze 3.

## Jak jsem zjistil skutečné chování aplikace (ne odhad)

- **TC-SEC-04:** `app/Http/Controllers/Auth/RegisterController.php` — `showRegistrationForm()`
  vrací obecnou stránku `errors.error` s textem „Registration is currently not available…“, když
  `single_user_mode` je `true`. Test přepíná nastavení přímo přes existující
  `src/api/configuration.ts` (`setRegistrationClosed`/`isRegistrationClosed`, už použité v
  `global.setup.ts`), ne přes checkbox na `/settings` (ten zůstává neověřený, zapsáno do OQ-01).
- **TC-SEC-05:** `app/Http/Controllers/Auth/ForgotPasswordController.php` —
  `sendResetLinkEmail()` vždy vrací stejný text (`firefly.forgot_password_response`), bez ohledu na
  to, jestli `User::query()->where('email', …)->first()` někoho najde. Ověřeno i živě (skript v
  prohlížeči) pro neexistující e-mail i pro reálný účet A — identický text.
- **TC-SEC-07:** `app/Http/Middleware/VerifyCsrfToken.php` nemá pro `/oauth/personal-access-tokens`
  žádnou výjimku (`$except = ['oauth/token']`, ne cesta k PAT). Ověřeno skriptem i testem: požadavek
  s platnou přihlašovací cookie, ale bez `_token`/`X-CSRF-TOKEN`, dostane **500**
  `"Internal Firefly III Exception: CSRF token mismatch."` — přesně jak popisovala OQ-14, teď
  potvrzeno automatickým testem, ne jen jednorázovým skriptem. Žádný token přitom nevznikl (profilová
  stránka ho neobsahuje).
- **TC-ACC-11:** `app/Http/Controllers/Account/DeleteController.php` — formulář `/accounts/delete/{id}`
  má `<select name="move_account_before_delete">` bez labelu; `destroy()` přesune transakce na
  `move_account_before_delete`, pokud je vyplněné. Ověřeno živě (skript v prohlížeči), že select
  skutečně nemá přístupný popisek, než jsem napsal Page Object podle `id`.

## Test musí spadnout

Každý z 5 nových testů byl jednou dočasně rozbit (špatná očekávaná hodnota/status/text), spadl se
smysluplnou chybou, a soubor se vrátil do původního stavu (ověřeno `git diff` beze změny po
vrácení). U TC-SEC-04 rozbití navíc potvrdilo, že `finally` blok vrací registraci zpět na zavřenou i
při neúspěchu testu (ověřeno přes API hned po pádu).

## Ověření z čistého stavu

`env:down` → `env:up`, `rm -rf test-results .auth`, potom:

| Krok | Výsledek |
|---|---|
| `npm run lint` | bez chyb |
| `npm run typecheck` | bez chyb |
| `npx playwright test` (plný běh, bez `.auth/`, všech 10 projektů) | **217 z 217** (212 předchozích + 5 nových: TC-SEC-04, TC-SEC-05, TC-SEC-06, TC-SEC-07, TC-ACC-11; TC-SEC-04 od review opravy běží ve vlastním projektu `ui-chromium-exclusive`, viz níže) |

## Nové a změněné soubory

- Nové: `src/pages/register.page.ts`, `src/pages/forgot-password.page.ts`,
  `src/pages/delete-account.page.ts`
- Nové prompty/zadání: `docs/prompts/FAZE-3B.md`
- Změněné testy: `tests/ui/security.ui.spec.ts` (TC-SEC-04/05/06/07), `tests/ui/accounts.ui.spec.ts`
  (TC-ACC-11)
- Změněná dokumentace: `docs/TEST_CASES.md` (5× `ověřit` → `hotovo`, TC-SEC-08 odloženo s důvodem),
  `docs/TRACEABILITY.md` (odkazy na soubory), `docs/OPEN_QUESTIONS.md` (OQ-14 uzavřena, OQ-01
  upravena), `docs/phase-reports/FAZE-3.md` (poctivá poznámka o mezeře), `docs/LEARNING.md` (nový
  pojem o DoD vs. zadání fáze), `docs/AI_WORKFLOW.md` (nová sekce „Fáze 3b“)

## Nové závislosti

Žádné.

## Otázky a rizika

- TC-AUTH-05 a TC-AUTH-06 (REQ-SEC-05, REQ-AUTH-02 – přesměrování anonyma) zůstávají stejně
  nedořešené jako v původní fázi 3 — nebyly součástí zadání fáze 3b. Stejná mezera jako TC-ACC-11
  předtím; stojí za zvážení, jestli nepatří do další podobné kontroly.
- TC-SEC-03 (registrace je po prvním uživateli zavřená) je v `TEST_CASES.md` ve stavu `připraven`
  (očekávání ověřené, ale bez automatického testu) — TC-SEC-04 ji fakticky ověřuje jako svůj první
  krok (`expectClosed()` před otevřením registrace), ale samostatný test pro ni nevznikl. Zapsáno
  jako poznámka, ne jako nový nález.
- OQ-14 je uzavřená: 500 místo 419 u chybějícího CSRF tokenu je zapsáno jako nález
  [F-013](../FINDINGS.md) (severity nízká, bezpečnostně v pořádku). TC-SEC-07 ověřuje bezpečnostní
  vlastnost (požadavek odmítnut, token nevznikl) tvrdým assertem; skutečný status/text 500 je
  zaznamenaný jako anotace testu, ne jako tvrdý `expect`, aby test nepinoval known-bad chování jako
  „správné“.

## Oprava po review (před schválením)

- **TC-SEC-04 souběh:** `ui-chromium` běží s `fullyParallel: true`, ale TC-SEC-04 mění globální
  `single_user_mode`. Přidán nový projekt `ui-chromium-exclusive` (zrcadlí `api-exclusive`, finding
  F-004), `@exclusive` tag na TC-SEC-04, `workers: 1`. Ověřeno
  `npx playwright test --list --project=ui-chromium | grep SEC-04` → prázdné.
- **TC-SEC-07 nepinuje chybu:** hlavní assert je teď `expect(response.ok()).toBe(false)` (bezpečnostní
  vlastnost), ne tvrdé `toBe(500)` + text. Skutečný status/text je zapsaný jako nález **F-013** a
  zaznamenaný testem jako anotace (`test.info().annotations`), ne jako assert.

## 3 kontrolní otázky pro autora

1. `RegisterPage.expectClosed()`/`expectFormVisible()` čte jen text stránky, ne HTTP status. Proč je
   pro tento konkrétní scénář (zavřená/otevřená registrace) čtení textu stránky spolehlivější
   kontrola než spoléhat na status kód?
2. TC-SEC-07 používá `page.request.post(...)`, ne samostatný `playwright.request.newContext`. Jaký je
   rozdíl v tom, jaké cookies/session každý z nich použije, a proč je pro tenhle test důležité, že
   požadavek jede ve stejném browser contextu jako přihlášená stránka?
3. `TestData.cleanUp()` maže účty podle prefixu jména, ne podle seznamu vytvořených id. Proč tohle
   fungovalo bez úpravy i pro TC-ACC-11, který účet (zdrojový) smaže sám uprostřed testu, dřív než by
   to udělal `cleanUp()`?

Odpovídá autor sám (žádné AI odpovědi, viz pravidlo workflow).
