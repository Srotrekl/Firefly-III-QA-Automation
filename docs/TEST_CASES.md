# Testovací scénáře

Zatím jen smoke scénáře z fáze 0. Požadavky (`REQ-`) a další scénáře vzniknou ve fázi 1.

**Společný předpoklad:** běží prostředí (`npm run env:up`) a proběhl global setup
(testovací uživatel existuje, je uložené přihlášení a API token).

## TC-SMK-01 API /api/v1/about vrátí 200 a verzi aplikace

| | |
|---|---|
| Vrstva | API |
| Tag | `@smoke` |
| Kroky | Poslat `GET /api/v1/about` s platným tokenem. |
| Očekávání | Odpověď 200. `data.version` se rovná verzi připnuté v `docker/docker-compose.yml`. |
| Automatizace | `tests/api/smoke.api.spec.ts` |

## TC-SMK-02 API bez tokenu vrátí 401

| | |
|---|---|
| Vrstva | API |
| Tag | `@smoke` |
| Kroky | Poslat `GET /api/v1/about` bez tokenu a bez cookies. |
| Očekávání | Odpověď 401. |
| Automatizace | `tests/api/smoke.api.spec.ts` |

## TC-SMK-03 přihlášený uživatel vidí dashboard

| | |
|---|---|
| Vrstva | UI (Chromium) |
| Tag | `@smoke` |
| Kroky | S uloženým přihlášením otevřít úvodní stránku `/`. |
| Očekávání | Adresa zůstane `/` (žádné přesměrování na přihlášení), titulek obsahuje „What's playing?“ a je vidět odkaz „Net worth“. |
| Automatizace | `tests/ui/smoke.ui.spec.ts` |
