# Testovací scénáře

Zatím jen smoke scénáře z fáze 0. Požadavky (`REQ-`) a další scénáře vzniknou ve fázi 1.

**Společný předpoklad:** běží prostředí (`npm run env:up`) a proběhl global setup
(testovací uživatel existuje, je uložené přihlášení a API token).

## TC-SMK-01 API /api/v1/about returns 200 and the pinned version

| | |
|---|---|
| Vrstva | API |
| Tag | `@smoke` |
| Kroky | Poslat `GET /api/v1/about` s platným tokenem. |
| Očekávání | Odpověď 200. `data.version` se rovná verzi připnuté v `docker/docker-compose.yml`. |
| Automatizace | `tests/api/smoke.api.spec.ts` |

## TC-SMK-02 API without a token returns 401

| | |
|---|---|
| Vrstva | API |
| Tag | `@smoke` |
| Kroky | Poslat `GET /api/v1/about` bez tokenu a bez cookies. |
| Očekávání | Odpověď 401. |
| Automatizace | `tests/api/smoke.api.spec.ts` |

## TC-SMK-03 Logged-in user sees the dashboard

| | |
|---|---|
| Vrstva | UI (Chromium) |
| Tag | `@smoke` |
| Kroky | S uloženým přihlášením otevřít úvodní stránku `/`. |
| Očekávání | Adresa zůstane `/` (žádné přesměrování na přihlášení), titulek obsahuje „What's playing?“ a je vidět odkaz „Net worth“. |
| Automatizace | `tests/ui/smoke.ui.spec.ts` |

## TC-SMK-04 Read-only DB user can read Firefly III data

| | |
|---|---|
| Vrstva | DB |
| Tag | `@smoke` |
| Kroky | Připojit se do databáze jako `qa_readonly` a parametrizovaným `SELECT` najít účty testovacího uživatele. |
| Očekávání | Vrátí se aspoň 1 účet (účty z prvního nastavení). |
| Automatizace | `tests/db/smoke.db.spec.ts` |

## TC-SMK-05 Read-only DB user cannot write

| | |
|---|---|
| Vrstva | DB |
| Tag | `@smoke` |
| Kroky | Jako `qa_readonly` zkusit `INSERT` a potom `UPDATE` nad tabulkou `accounts`. Oba příkazy mají `WHERE false`, takže by nic nezměnily ani při chybně nastavených právech. |
| Očekávání | Oba příkazy databáze odmítne chybou s kódem `42501` (insufficient_privilege). |
| Automatizace | `tests/db/smoke.db.spec.ts` |
