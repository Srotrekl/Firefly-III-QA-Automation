# Otevřené otázky

Věci, které nevíme jistě nebo které je potřeba rozhodnout. Ověřeno na Firefly III 6.7.14.

## Otevřené

### OQ-01 Jak založit druhého uživatele pro testy oprávnění (SEC)?
- **Zjištěno:** po registraci prvního uživatele je registrace zablokovaná (single user mode).
  Stránka `/register` ukáže „Registration is currently not available. If you are the administrator,
  you can enable this in the administration.“ API `GET /api/v1/configuration/configuration.single_user_mode`
  vrací `value: true`.
- **Podle dokumentace** (how-to „multi-user“) může první uživatel („owner“) registrace povolit na
  stránce `/settings`: odškrtnout „Disable user registration“.
- **Neověřeno:** že tento postup v naší verzi funguje. V kódu aplikace existují i zvací kódy.
- **Doporučení pro fázi 2:** povolit registraci přes `/settings`, založit uživatele B a registraci
  zase zakázat.

### OQ-02 Bude úvodní průvodce (tour) překážet UI testům?
- Po prvním nastavení se na dashboardu objeví okno průvodce s tlačítkem „Close Tour“ / „Next“.
- Smoke testu nevadí. **Neověřeno:** jestli překryje klikání v dalších UI testech a jestli se po
  zavření už neukáže. Prověřit ve fázi 3.

### OQ-03 K prozkoumání ve fázi 1 (zatím to nejsou nálezy)
- Dokumentace (how-to „API“) popisuje tokeny v „Options > Profile > OAuth“. V aplikaci jsou v nabídce
  uživatele pod „Remote access and tokens“ (`/profile/oauth`).
- Pole „Balance“ v prvním nastavení a pole „Name“ v okně pro nový token nemají přístupný název
  (popisek není s polem propojený). Čtečka obrazovky je nepojmenuje a test je musí hledat podle pořadí.
- Zablokovaná registrace se zobrazí jako chybová stránka s textem „Firefly III broke“, přestože jde
  o očekávané chování.

## Ověřená fakta (fáze 0)

| Co | Hodnota | Jak ověřeno |
|---|---|---|
| Výchozí měna | Euro (`EUR`, `€`), 2 desetinná místa | `GET /api/v1/currencies/primary` |
| Formát částky v UI | `€1,000.00` (symbol vpředu, čárka po tisících, tečka pro desetiny) | dashboard, jazyk `en_US` |
| Heslo při registraci | aspoň 16 znaků | hláška formuláře |
| Kontrola hesla proti únikům | volitelné zaškrtávátko, ve výchozím stavu vypnuté | formulář registrace |
| První nastavení | povinné: „Bank name“ a „Balance“; vzniknou účty banky, spořicí a „Cash wallet“ | UI + `GET /api/v1/accounts` |
| Platnost tokenu | 1 rok | text na stránce a `expiresIn` v odpovědi |
