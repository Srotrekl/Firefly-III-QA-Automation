# Otevřené otázky

Věci, které nevíme jistě nebo které je potřeba rozhodnout. Ověřeno na Firefly III 6.7.14.

## Otevřené

### OQ-03 K prozkoumání ve fázi 1 (zatím to nejsou nálezy)
- Dokumentace (how-to „API“) popisuje tokeny v „Options > Profile > OAuth“. V aplikaci jsou v nabídce
  uživatele pod „Remote access and tokens“ (`/profile/oauth`).
- Pole „Balance“ v prvním nastavení a pole „Name“ v okně pro nový token nemají přístupný název
  (popisek není s polem propojený). Čtečka obrazovky je nepojmenuje a test je musí hledat podle pořadí.
- Zablokovaná registrace se zobrazí jako chybová stránka s textem „Firefly III broke“, přestože jde
  o očekávané chování.

Body OQ-06 a OQ-07 vznikly při ověřování požadavků (fáze 1A, přes API a UI). Dokumentace na ně
v prošlých stránkách neodpovídá. Rozhodnout po explorativním testování.

### OQ-06 Patří krajní hodnota do výsledku hledání? (uzavřeno ve fázi 7, viz F-014)
- Původně: `amount_more:2` vrátilo i částku `2`, `amount_less:2` také; `date_after` a `date_before`
  vrátily transakce z obou krajních dnů. Dokumentace mluví o „bigger than“ a „less than“.
- **Ověřeno automatickým testem TC-HIS-11** (`tests/api/history.api.spec.ts`): hodnota těsně pod,
  přesně na a těsně nad hranicí pro všechny čtyři filtry. Hraniční hodnota je ve výsledku vždy.
- **Odpověď:** v aplikaci hranice patří do výsledku. To je rozpor s popisem v dokumentaci,
  zapsáno jako nález [F-014](FINDINGS.md) (nízká závažnost). Test popisuje skutečné chování, ne
  doporučené; co je správně, rozhodují vlastníci aplikace.

### OQ-07 Smí zůstatek majetkového účtu klesnout pod nulu?
- Výdaj vyšší než zůstatek API přijalo (zůstatek `-890.00`).
- Požadavek na to zatím není. **Otázka:** má vzniknout, a s jakou prioritou?

### OQ-09 Požadavky zatím neověřené v aplikaci
- Celé: REQ-TRX-09, REQ-TRF-06, REQ-BUD-08, REQ-SEC-01, REQ-SEC-03, REQ-SEC-04, REQ-SEC-05, REQ-SEC-06.
- Z části: REQ-AUTH-07 (funkce 2FA), REQ-ACC-03 (výjimka pro IBAN), REQ-ACC-05 (zůstatek před datem),
  REQ-ACC-08 (samotný přesun transakcí), REQ-SEC-07 (samotné odhlášení relací).
- REQ-SEC-01 vyžaduje druhého uživatele (viz OQ-01).
- **Fáze 2B, ověřeno automatickými testy:** REQ-SEC-01, REQ-BUD-08, REQ-SEC-03 (jen nastavení přes
  API). Zdroje v `REQUIREMENTS.md` jsou doplněné.
- **Fáze 2A, ověřeno automatickými testy:** REQ-TRF-06, REQ-ACC-03 (výjimka pro IBAN), REQ-ACC-05
  (zůstatek před datem). REQ-TRX-09 jen pro výdaj, rozdělený příjem ověřený není.

### OQ-11 Má historie účtu jít zobrazit za jediný den?
- `GET /api/v1/accounts/{id}/transactions?start=2026-11-10&end=2026-11-10` vrací **422** „The start must
  be a date before end“.
- REQ-HIS-02 mluví jen o konci **před** začátkem. **Otázka:** je odmítnutí jednoho dne správně?
- Doporučení: ověřit v UI ve fázi 3, potom případně zapsat jako nález nízké závažnosti.

### OQ-12 Report s neznámým ID účtu ukáže všechny vlastní účty
- `GET /api/v1/insight/expense/asset?start=…&end=…&accounts[]=999999999` neznámé ID zahodí. Když
  žádné nezbude, odpoví za **všechny** účty volajícího, stejně jako bez parametru.
- Cizí data se neukážou (hlídá TC-SEC-15) a cizí ID se chová jako neexistující.
- **Otázka:** nemá být výsledek prázdný, nebo chyba? Volající může číslo pokládat za údaj o jednom účtu.

### OQ-13 Odmítnutí cizího přístupu nemá všude stejný kód
- Většina objektů vrací cizímu uživateli **404**.
- Webhooky, skupiny uživatelů, správa uživatelů a nastavení vracejí **401**, i když je uživatel
  přihlášený (obvyklé by bylo 403 nebo 404). Webhook vrací 401 i vlastníkovi, když neexistuje.
- Parametr `user_group_id` s cizí skupinou: některé požadavky ho odmítnou (401), jiné ignorují. Nová
  transakce ho odmítne, úprava transakce ignoruje.
- Data se v žádném z případů neukázala ani nezměnila. Testy hlídají současné kódy.
- **Otázka:** zapsat 401 jako nález nízké závažnosti?

### OQ-15 Dočasné opatření: v CI se vypisují jen názvy spadlých testů
- **Dočasné opatření kvůli S-001.** V logu CI není u spadlého testu hláška, výstup testu ani odpověď
  aplikace, jen jeho název a souhrnné počty. Platí pro `npm test` i testy dashboardu, když je
  nastavená proměnná `CI` ([ci-reporter.ts](../src/ci-reporter.ts), TC-DSH-14).
- **Běžný výpis v CI se vrátí až po opravě S-001 ve vydané verzi Firefly III nebo po souhlasu autora
  se zveřejněním. Samotné nahlášení nestačí.**
- Co potom vrátit: v [console-reporter.ts](../src/console-reporter.ts) používat `list` i v CI. Zvážit
  i návrat výpisu logů kontejnerů při pádu.
- Chyba se do té doby hledá spuštěním testů na svém počítači.
- S-001 nahlášeno: 2026-12-01

## Uzavřené

### OQ-01 Jak založit druhého uživatele pro testy oprávnění? (uzavřeno ve fázi 2B)
- Po registraci prvního uživatele je registrace zablokovaná (`configuration.single_user_mode = true`).
- **Funguje:** owner (první uživatel) pošle `PUT /api/v1/configuration/configuration.single_user_mode`
  s `{"value": false}`, uživatel B se zaregistruje na stránce `/register` a owner registraci stejným
  požadavkem zase zakáže.
- Global setup to dělá jen tehdy, když B ještě neexistuje (zjistí to přes `GET /api/v1/users`), a pokaždé
  nakonec zajistí, že je registrace zakázaná. Token B je v `.auth/token-b.json`.
- **TC-SEC-04 (fáze 3b):** ověřeno přímo tím API požadavkem (`setRegistrationClosed`), ne přes
  zaškrtávátko na stránce `/settings` – to zůstává neověřené, UI k tomu test nemá.

### OQ-04 Smí mít částka víc desetinných míst než měna? (uzavřeno ve fázi 2A)
- API přijme `0.001` a uloží přesně `0.001000000000` (stejně v odpovědi po uložení i při čtení).
- **Obava se nepotvrdila:** zůstatek se počítá z přesných hodnot a jen se zobrazuje zaokrouhlený na
  2 místa. Po 1 až 5 výdajích po `0.001` ukazuje `100.00`, od šestého `99.99`, po deseti `99.99`.
- `0`, `0.00` a `0.0000000000001` (13 desetinných míst) odmítne: „must be more than zero“.
- Požadavek REQ-TRX-03 (částka větší než nula) je splněný, nález z toho není. Hlídá TC-TRX-11.

### OQ-05 Jaká je nejvyšší povolená částka? (uzavřeno ve fázi 2A)
- **Hranice:** `10019092019.99` se uloží přesně. `10019092020` a vše vyšší (zkoušeno až po číslo se
  100 číslicemi) vrací 422. Zápis `1e20` je odmítnut jako vědecký zápis. Chyba 500 nenastala.
- **Rozpor v hlášce:** text říká „less than or equal 10019092020“, ale právě `10019092020` je
  odmítnuto. Zapsáno jako [F-003](FINDINGS.md) (rozhodnutí autora).
- **Neznáme:** proč právě tato hodnota a jestli stejná hranice platí v UI, u počátečního zůstatku
  a u rozpočtu. Hlídá TC-TRX-12.

### OQ-08 Jaký je přesný limit pokusů o přihlášení? (uzavřeno ve fázi 3)
- **Mechanismus ověřen přímo ve zdrojovém kódu** (`app/Http/Controllers/Auth/LoginController.php`,
  `vendor/laravel/ui/auth-backend/ThrottlesLogins.php` v kontejneru `app`):
  - `throttleKey()` vrací **jen IP klienta** (`Str::transliterate($request->ip())`) — žádnou
    kombinaci s e-mailem. Limit je tedy sdílený mezi všemi účty přihlašovanými ze stejného počítače.
  - Výchozí hodnoty Laravelu (aplikace je nepřepisuje): **5 pokusů / 1 minuta** (`maxAttempts() = 5`,
    `decayMinutes() = 1`).
  - `LoginController::login()` volá `incrementLoginAttempts()` **dvakrát** za každý neúspěšný pokus:
    jednou hned na začátku metody, ještě před ověřením hesla (i u správného hesla), a podruhé po
    neúspěšném `attemptLogin()`. Proto 2 neúspěšné pokusy = 4 navýšení čítače, a úvodní navýšení
    třetího pokusu (ještě před ověřením hesla) ho posune na 5 — limit se tedy zdánlivě projeví už po
    **2 neúspěšných pokusech** (třetí pokus skončí zablokováním), ačkoliv samotné číslo limitu v kódu
    zůstává 5.
  - Úspěšné přihlášení svůj vlastní pokus následně smaže (`clearLoginAttempts()` v
    `sendLoginResponse()`), ale až po zápisu — souběžné pokusy ze stejné IP tedy mezitím čítač
    navýší, než se stihne smazat.
- **Ověřeno (fáze 3):** v testu (2 neúspěšné pokusy, pak třetí) třetí pokus vrací „Too many login
  attempts“ jako chybovou stránku 500, ne jako hlášku na formuláři (zapsáno jako [F-011](FINDINGS.md)).
- **Dopad na testy:** dřívější architektura (worker-scoped fixtures, každý worker se při startu
  sám přihlašoval jako A i B) dávala při více workerech snadno přes 5 navýšení za minutu ze
  stejné IP a část z nich skončila zablokovaná (stejný symptom jako F-011, jen bez neúspěšného
  hesla). Opraveno přesunem přihlašování do `tests/ui/sessions/sessions.setup.ts` — přihlašuje
  sériově, jedno po druhém, a limit vynuluje před každou dávkou 4 přihlášení.
- **Řešení pro testy se špatným heslem:** TC-AUTH-07 a TC-AUTH-03 běží dál v odděleném, sériovém
  projektu `ui-auth-throttle`, který limit vynuluje před každým testem (`beforeEach`), aby test
  vždy začínal z čistého čítače a nezávisel na tom, co běželo před ním.

### OQ-02 Bude úvodní průvodce (tour) překážet UI testům? (uzavřeno ve fázi 3)
- Po prvním nastavení se na dashboardu objeví okno průvodce s tlačítkem „Close Tour“.
- **Příčina zjištěna (fáze 3, z trace tří padajících testů):** tour („Shepherd“) se zobrazuje
  samostatně pro každou dvojici (route, objectType) a aplikace si pro uživatele pamatuje, že ji už
  viděl, přes preferenci `shown_demo_<route>_<objectType>` (`RequestInformation::hasSeenDemo()`,
  `resources/views/layout/v3/session.blade.php`, `config/intro.php` v aplikaci). Architektura
  `sessions-setup` (OQ-08) dává každému slotu workeru vlastní, čerstvě přihlášenou session —
  a každá taková session proto tour vidí poprvé na každé stránce, kterou navštíví.
- **Dva různé projevy, oba v trace potvrzené:**
  1. Tour se objeví až po úvodní kontrole po `goto()` (časový souboj), takže dialog „Close Tour“
     leží nad tlačítkem Submit, které test chce kliknout.
  2. U TC-ACC-13 (`accounts_create_asset`, krok ukotvený na `#ffInput_opening_balance`) se objevilo
     jen ztmavení celé stránky (`svg.shepherd-modal-overlay-container.shepherd-modal-is-visible`)
     bez viditelného popup okna a tlačítka „Close Tour“ — Shepherd zřejmě nedokázal popup umístit,
     ale překryv zůstal a navždy blokoval kliknutí (trace: 30s opakovaných pokusů o klik, pořád
     stejná chyba „subtree intercepts pointer events“).
- **Řešení:** `closeTourIfPresent()` (reaktivní zavírání za běhu) nahrazeno předcházením tomu, aby se
  tour vůbec zobrazila: krok v `tests/setup/global.setup.ts` po přihlášení obou uživatelů nastaví
  přes `POST /api/v1/preferences` (`src/api/preferences.ts`) `shown_demo_*` na `true` pro každou
  stránku/objectType, kterou UI testy navštěvují. `tour.ts`'s `expectNoTour()` zůstává jen jako
  pojistka — pokud by se tour přesto objevila (např. chybějící klíč pro novou stránku), test selže
  srozumitelnou hláškou místo 30s timeoutu na jiném místě.

### OQ-10 Uloží formulář záporně zadanou částku jako kladnou? (uzavřeno ve fázi 3)
- **Zopakováno automatickým testem (TC-TRX-13, fáze 3):** do pole částky formuláře „Create new
  withdrawal“ zadáno přesně `-5`, formulář odeslán.
- **Potvrzeno z trace (skutečné tělo požadavku, ne jen předpoklad):** požadavek, který prohlížeč
  skutečně odešle na `POST /api/v1/transactions`, obsahuje už `"amount":"5"` — formulář znaménko
  odstraní **dřív**, než se požadavek sestaví, ne až po odpovědi API. API samotné zápornou částku
  nikdy neuvidí.
- **Chování backendu při přímém volání API ověřeno samostatným testem, ne jen dřívější poznámkou:**
  TC-TRX-03 (`tests/api/transactions.api.spec.ts`, datová sada `INVALID_WITHDRAWAL_AMOUNTS`, případ
  „negative“) posílá přímo `POST /api/v1/transactions` s doslovným `"amount":"-5"`, bez formuláře a
  bez jakékoliv úpravy v testovacím kódu (`data.withdrawal()` předá `amount` beze změny). API
  odpovídá **422** s chybou u `transactions.0.amount` a zůstatek účtu zůstává beze změny — ne 200,
  ne uložení absolutní hodnoty. Tento test běží v každém spuštění `api` projektu (součást 185 API
  testů), takže ověření není jednorázové.
- Srovnání obou vrstev: formulář zápornou částku vůbec nepošle (odstraní ji dřív), API ji odmítne,
  pokud jí dorazí — obě vrstvy zápornou částku odmítají, jen jinak a v jiný okamžik.
- **Příčina ověřena v kódu aplikace** (`public/build/assets/filter-foreign-currencies-*.js`):
  `` n.charAt(0)===`-`&&(n=n.substring(1)) `` v handleru změny pole částky výslovně odstraní úvodní
  mínus. Jde o záměrné chování formuláře, ne o chybu — zapsáno jako pozorování
  [F-010](FINDINGS.md), ne jako bug.

### OQ-14 Formulářový požadavek bez CSRF tokenu vrací 500 (uzavřeno ve fázi 3b, viz F-013)
- `POST /oauth/personal-access-tokens` s přihlašovací cookie, bez CSRF tokenu (`X-CSRF-TOKEN` i
  `_token`): odmítnuto kódem **500**, tělo `"message":"Internal Firefly III Exception: CSRF token
  mismatch."`, místo standardní **419**. Zapsáno jako nález **[F-013](FINDINGS.md)** — bezpečnostně
  v pořádku (token nevznikne), jde jen o chybný stavový kód.
- **Ověřeno automatickým testem TC-SEC-07** (`tests/ui/security.ui.spec.ts`), ne jen vlastním
  skriptem jako dřív: test ověřuje bezpečnostní vlastnost (požadavek není 2xx, token se neuložil);
  skutečný status/text 500/„CSRF token mismatch“ je zaznamenaný jako anotace testu, ne jako tvrdý
  `expect`, protože jde o known-bad chování zachycené v F-013, ne o správné chování, které by měl test
  vynucovat.

## Ověřená fakta (fáze 0)

| Co | Hodnota | Jak ověřeno |
|---|---|---|
| Výchozí měna | Euro (`EUR`, `€`), 2 desetinná místa | `GET /api/v1/currencies/primary` |
| Formát částky v UI | `€1,000.00` (symbol vpředu, čárka po tisících, tečka pro desetiny) | dashboard, jazyk `en_US` |
| Heslo při registraci | aspoň 16 znaků | hláška formuláře |
| Kontrola hesla proti únikům | volitelné zaškrtávátko, ve výchozím stavu vypnuté | formulář registrace |
| První nastavení | povinné: „Bank name“ a „Balance“; vzniknou účty banky, spořicí a „Cash wallet“ | UI + `GET /api/v1/accounts` |
| Platnost tokenu | 1 rok | text na stránce a `expiresIn` v odpovědi |
