# Matice pokrytí (požadavek → scénář → automatický test)

Stav po fázi 1. Zdroj: [REQUIREMENTS.md](REQUIREMENTS.md) a [TEST_CASES.md](TEST_CASES.md). Při přidání
automatického testu se doplní poslední sloupec.

## Souhrn

- Požadavků: **54**, bez scénáře: **0**
- Scénářů: **78**, automatizovaných: **5**
- Požadavků s aspoň jedním automatickým testem: **2** z 54 (zatím jen smoke testy)

| Vrstva | Scénářů |
|---|---|
| API | 58 |
| UI | 13 |
| DB | 3 |
| ručně | 2 |
| E2E | 2 |

| Stav | Scénářů |
|---|---|
| hotovo | 5 |
| připraven | 51 |
| čeká na rozhodnutí | 8 |
| ověřit | 14 |

## Matice

| Požadavek | Priorita | Scénáře | Automatický test |
|---|---|---|---|
| REQ-AUTH-01 | vysoká | TC-SMK-03 (UI), TC-AUTH-03 (UI), TC-AUTH-04 (UI) | TC-SMK-03: `tests/ui/smoke.ui.spec.ts` |
| REQ-AUTH-02 | vysoká | TC-AUTH-05 (UI) | – |
| REQ-AUTH-03 | vysoká | TC-SMK-01 (API), TC-SMK-02 (API), TC-AUTH-01 (API), TC-AUTH-02 (API) | TC-SMK-01: `tests/api/smoke.api.spec.ts`<br>TC-SMK-02: `tests/api/smoke.api.spec.ts` |
| REQ-AUTH-04 | vysoká | TC-AUTH-06 (UI) | – |
| REQ-AUTH-05 | vysoká | TC-AUTH-07 (UI) | – |
| REQ-AUTH-06 | střední | TC-AUTH-08 (ručně) | – |
| REQ-AUTH-07 | nízká | TC-AUTH-09 (ručně) | – |
| REQ-ACC-01 | střední | TC-ACC-01 (API) | – |
| REQ-ACC-02 | střední | TC-ACC-02 (API) | – |
| REQ-ACC-03 | střední | TC-ACC-03 (API), TC-ACC-04 (API), TC-ACC-05 (API) | – |
| REQ-ACC-04 | střední | TC-ACC-06 (API) | – |
| REQ-ACC-05 | vysoká | TC-ACC-07 (API), TC-ACC-08 (API) | – |
| REQ-ACC-06 | střední | TC-ACC-09 (API) | – |
| REQ-ACC-07 | vysoká | TC-ACC-10 (API) | – |
| REQ-ACC-08 | střední | TC-ACC-11 (UI) | – |
| REQ-ACC-09 | nízká | TC-ACC-12 (API) | – |
| REQ-TRX-01 | vysoká | TC-TRX-01 (API), TC-TRX-14 (DB), TC-TRX-15 (E2E) | – |
| REQ-TRX-02 | vysoká | TC-TRX-02 (API), TC-TRX-14 (DB) | – |
| REQ-TRX-03 | vysoká | TC-TRX-03 (API), TC-TRX-11 (API), TC-TRX-12 (API), TC-TRX-13 (UI) | – |
| REQ-TRX-04 | střední | TC-TRX-04 (API), TC-TRX-05 (API) | – |
| REQ-TRX-05 | vysoká | TC-TRX-06 (API) | – |
| REQ-TRX-06 | vysoká | TC-TRX-07 (API) | – |
| REQ-TRX-07 | vysoká | TC-TRX-08 (API) | – |
| REQ-TRX-08 | střední | TC-TRX-09 (API) | – |
| REQ-TRX-09 | nízká | TC-TRX-10 (API) | – |
| REQ-TRF-01 | vysoká | TC-TRF-01 (API), TC-TRF-08 (E2E) | – |
| REQ-TRF-02 | vysoká | TC-TRF-02 (API) | – |
| REQ-TRF-03 | vysoká | TC-TRF-04 (API) | – |
| REQ-TRF-04 | vysoká | TC-TRF-03 (API) | – |
| REQ-TRF-05 | vysoká | TC-TRF-05 (API), TC-TRF-06 (API) | – |
| REQ-TRF-06 | nízká | TC-TRF-07 (API) | – |
| REQ-BUD-01 | střední | TC-BUD-01 (API), TC-BUD-02 (API) | – |
| REQ-BUD-02 | vysoká | TC-BUD-03 (API), TC-BUD-04 (API) | – |
| REQ-BUD-03 | vysoká | TC-BUD-05 (API) | – |
| REQ-BUD-04 | vysoká | TC-BUD-06 (API) | – |
| REQ-BUD-05 | střední | TC-BUD-07 (API) | – |
| REQ-BUD-06 | střední | TC-BUD-08 (API) | – |
| REQ-BUD-07 | vysoká | TC-BUD-09 (API) | – |
| REQ-BUD-08 | nízká | TC-BUD-10 (API) | – |
| REQ-HIS-01 | vysoká | TC-HIS-01 (API) | – |
| REQ-HIS-02 | nízká | TC-HIS-02 (API) | – |
| REQ-HIS-03 | střední | TC-HIS-03 (API) | – |
| REQ-HIS-04 | vysoká | TC-HIS-04 (API), TC-HIS-05 (API), TC-HIS-11 (API) | – |
| REQ-HIS-05 | střední | TC-HIS-06 (API), TC-HIS-07 (API), TC-HIS-11 (API) | – |
| REQ-HIS-06 | střední | TC-HIS-08 (API) | – |
| REQ-HIS-07 | střední | TC-HIS-09 (API) | – |
| REQ-HIS-08 | nízká | TC-HIS-10 (API) | – |
| REQ-SEC-01 | vysoká | TC-SEC-01 (API), TC-SEC-02 (API) | – |
| REQ-SEC-02 | vysoká | TC-SEC-03 (UI) | – |
| REQ-SEC-03 | střední | TC-SEC-04 (UI) | – |
| REQ-SEC-04 | střední | TC-SEC-05 (UI) | – |
| REQ-SEC-05 | vysoká | TC-AUTH-05 (UI), TC-SEC-06 (UI) | – |
| REQ-SEC-06 | vysoká | TC-SEC-07 (API) | – |
| REQ-SEC-07 | nízká | TC-SEC-08 (UI) | – |

TC-SMK-04 a TC-SMK-05 nejsou navázané na požadavek, ověřují testovací prostředí.
