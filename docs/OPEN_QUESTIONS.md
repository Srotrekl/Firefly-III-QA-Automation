# Otevřené otázky

Věci, které nevíme jistě nebo které je potřeba rozhodnout. Ověřeno na Firefly III 6.7.14.

## Otevřené

### OQ-02 Bude úvodní průvodce (tour) překážet UI testům?
- Po prvním nastavení se na dashboardu objeví okno průvodce s tlačítkem „Close Tour“ / „Next“.
- **Ověřeno (fáze 1A):** na dashboardu průvodce překryje stránku a blokuje klikání, dokud se nezavře.
  Ukazuje se i na formuláři nové transakce.
- Smoke testu nevadí. **Neověřeno:** jestli se po zavření už neukáže. Vyřešit ve fázi 3.

### OQ-03 K prozkoumání ve fázi 1 (zatím to nejsou nálezy)
- Dokumentace (how-to „API“) popisuje tokeny v „Options > Profile > OAuth“. V aplikaci jsou v nabídce
  uživatele pod „Remote access and tokens“ (`/profile/oauth`).
- Pole „Balance“ v prvním nastavení a pole „Name“ v okně pro nový token nemají přístupný název
  (popisek není s polem propojený). Čtečka obrazovky je nepojmenuje a test je musí hledat podle pořadí.
- Zablokovaná registrace se zobrazí jako chybová stránka s textem „Firefly III broke“, přestože jde
  o očekávané chování.

Body OQ-06 až OQ-08 vznikly při ověřování požadavků (fáze 1A, přes API a UI). Dokumentace na ně
v prošlých stránkách neodpovídá. Rozhodnout po explorativním testování.

### OQ-06 Patří krajní hodnota do výsledku hledání?
- `amount_more:2` vrátilo i částku `2`, `amount_less:2` také.
- `date_after:2026-10-01 date_before:2026-10-31` vrátilo transakce z obou krajních dnů.
- Dokumentace mluví o „bigger than“ a „less than“. **Otázka:** mají být hranice včetně?

### OQ-07 Smí zůstatek majetkového účtu klesnout pod nulu?
- Výdaj vyšší než zůstatek API přijalo (zůstatek `-890.00`).
- Požadavek na to zatím není. **Otázka:** má vzniknout, a s jakou prioritou?

### OQ-08 Jaký je přesný limit pokusů o přihlášení?
- Při zkoušce přišla hláška „Too many login attempts. Please try again in 58 seconds.“ už u třetího
  špatného pokusu, krátce po úspěšném přihlášení.
- **Neznáme:** počet pokusů, délku okna a jestli se počítají i úspěšná přihlášení. Může to ovlivnit
  automatické testy přihlášení.

### OQ-09 Požadavky zatím neověřené v aplikaci
- Celé: REQ-TRX-09, REQ-TRF-06, REQ-BUD-08, REQ-SEC-01, REQ-SEC-03, REQ-SEC-04, REQ-SEC-05, REQ-SEC-06.
- Z části: REQ-AUTH-07 (funkce 2FA), REQ-ACC-03 (výjimka pro IBAN), REQ-ACC-05 (zůstatek před datem),
  REQ-ACC-08 (samotný přesun transakcí), REQ-SEC-07 (samotné odhlášení relací).
- REQ-SEC-01 vyžaduje druhého uživatele (viz OQ-01).
- **Fáze 2B, ověřeno automatickými testy:** REQ-SEC-01, REQ-BUD-08, REQ-SEC-03 (jen nastavení přes
  API). Zdroje v `REQUIREMENTS.md` jsou doplněné.
- **Fáze 2A, ověřeno automatickými testy:** REQ-TRF-06, REQ-ACC-03 (výjimka pro IBAN), REQ-ACC-05
  (zůstatek před datem). REQ-TRX-09 jen pro výdaj, rozdělený příjem ověřený není.

### OQ-10 Uloží formulář záporně zadanou částku jako kladnou? (NEOVĚŘENO)
- **Pozorování z ručního testování** (2026-11-30, formulář „Create new withdrawal“): po dvou odmítnutých
  odesláních (prázdná částka, částka `0`) měl následovat pokus s částkou `-5`. Aplikace ohlásila
  „Success! Successfully created new transaction "Test 1"“.
- **Zjištěno z logu a databáze:** tři požadavky `POST /api/v1/transactions` s výsledky 422, 422, 200.
  Uložený výdaj má částku 5,00 € (zdrojový účet −5, cílový +5, což je u výdaje běžné).
- **Neznáme:** jakou hodnotu autor do pole skutečně zadal. Nejde proto říct, jestli aplikace znaménko
  odstranila, nebo bylo zadáno `5`. Pokus nebyl zopakován.
- **Souvislost:** API zápornou částku `-5` odmítá (422, ověřeno ve fázi 1A).
- **Prověřit:** TC-TRX-13 (UI). Do `FINDINGS.md` až po zopakování.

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

### OQ-14 Formulářový požadavek bez CSRF tokenu vrací 500 (k fázi 3)
- `POST /oauth/personal-access-tokens` s přihlašovací cookie, bez CSRF tokenu: odmítnuto kódem **500**.
- Ověřeno jen jednou, vlastním skriptem. Prověřit v TC-SEC-07.

### OQ-15 Dočasné opatření: v CI se vypisují jen názvy spadlých testů
- **Dočasné opatření kvůli S-001.** V logu CI není u spadlého testu hláška, výstup testu ani odpověď
  aplikace, jen jeho název a souhrnné počty. Platí pro `npm test` i testy dashboardu, když je
  nastavená proměnná `CI` ([ci-reporter.ts](../src/ci-reporter.ts), TC-DSH-14).
- **Běžný výpis v CI se vrátí až po opravě S-001 ve vydané verzi Firefly III nebo po souhlasu autora
  se zveřejněním. Samotné nahlášení nestačí.**
- Co potom vrátit: v [console-reporter.ts](../src/console-reporter.ts) používat `list` i v CI. Zvážit
  i návrat výpisu logů kontejnerů při pádu.
- Chyba se do té doby hledá spuštěním testů na svém počítači.
- S-001 nahlášeno: _datum doplní autor_

## Uzavřené

### OQ-01 Jak založit druhého uživatele pro testy oprávnění? (uzavřeno ve fázi 2B)
- Po registraci prvního uživatele je registrace zablokovaná (`configuration.single_user_mode = true`).
- **Funguje:** owner (první uživatel) pošle `PUT /api/v1/configuration/configuration.single_user_mode`
  s `{"value": false}`, uživatel B se zaregistruje na stránce `/register` a owner registraci stejným
  požadavkem zase zakáže.
- Global setup to dělá jen tehdy, když B ještě neexistuje (zjistí to přes `GET /api/v1/users`), a pokaždé
  nakonec zajistí, že je registrace zakázaná. Token B je v `.auth/token-b.json`.
- **Neověřeno:** zaškrtávátko na stránce `/settings` (UI, TC-SEC-04).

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

## Ověřená fakta (fáze 0)

| Co | Hodnota | Jak ověřeno |
|---|---|---|
| Výchozí měna | Euro (`EUR`, `€`), 2 desetinná místa | `GET /api/v1/currencies/primary` |
| Formát částky v UI | `€1,000.00` (symbol vpředu, čárka po tisících, tečka pro desetiny) | dashboard, jazyk `en_US` |
| Heslo při registraci | aspoň 16 znaků | hláška formuláře |
| Kontrola hesla proti únikům | volitelné zaškrtávátko, ve výchozím stavu vypnuté | formulář registrace |
| První nastavení | povinné: „Bank name“ a „Balance“; vzniknou účty banky, spořicí a „Cash wallet“ | UI + `GET /api/v1/accounts` |
| Platnost tokenu | 1 rok | text na stránce a `expiresIn` v odpovědi |
