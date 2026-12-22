# Matice pokrytí (požadavek → scénář → automatický test)

Stav po fázi 7. Zdroj: [REQUIREMENTS.md](REQUIREMENTS.md) a [TEST_CASES.md](TEST_CASES.md). Při přidání
automatického testu se doplní poslední sloupec. Scénáře TC-DSH-xx (dashboard tohoto projektu, ne
Firefly III) se do součtů nepočítají, viz [TEST_CASES.md](TEST_CASES.md).

## Souhrn

- Požadavků: **57**, bez scénáře: **0**
- Scénářů: **105**, automatizovaných: **105**
- Požadavků s aspoň jedním automatickým testem: **56** z 57

| Vrstva | Scénářů |
|---|---|
| API | 75 |
| UI | 23 |
| DB | 4 |
| E2E | 3 |

| Stav | Scénářů |
|---|---|
| hotovo | 105 |

## Matice

| Požadavek | Priorita | Scénáře | Automatický test |
|---|---|---|---|
| REQ-AUTH-01 | vysoká | TC-SMK-03 (UI), TC-AUTH-03 (UI), TC-AUTH-04 (UI) | TC-SMK-03: `tests/ui/smoke.ui.spec.ts`<br>TC-AUTH-03: `tests/ui/throttle/auth-throttle.ui.spec.ts`<br>TC-AUTH-04: `tests/ui/auth.ui.spec.ts` |
| REQ-AUTH-02 | vysoká | TC-AUTH-05 (UI) | TC-AUTH-05: `tests/ui/auth.ui.spec.ts` |
| REQ-AUTH-03 | vysoká | TC-SMK-01 (API), TC-SMK-02 (API), TC-AUTH-01 (API), TC-AUTH-02 (API), TC-SEC-23 (API) | TC-SMK-01: `tests/api/smoke.api.spec.ts`<br>TC-SMK-02: `tests/api/smoke.api.spec.ts`<br>TC-AUTH-01: `tests/api/auth.api.spec.ts`<br>TC-AUTH-02: `tests/api/auth.api.spec.ts`<br>TC-SEC-23: `tests/api/security-access.api.spec.ts` |
| REQ-AUTH-04 | vysoká | TC-AUTH-06 (UI) | TC-AUTH-06: `tests/ui/lifecycle/sessions.ui.spec.ts` |
| REQ-AUTH-05 | vysoká | TC-AUTH-07 (UI) | TC-AUTH-07: `tests/ui/throttle/auth-throttle.ui.spec.ts` |
| REQ-AUTH-06 | střední | TC-AUTH-08 (UI) | TC-AUTH-08: `tests/ui/lifecycle/registration.ui.spec.ts` |
| REQ-AUTH-07 | nízká | TC-AUTH-09 (UI) | TC-AUTH-09: `tests/ui/lifecycle/mfa.ui.spec.ts` |
| REQ-ACC-01 | střední | TC-ACC-01 (API) | TC-ACC-01: `tests/api/accounts.api.spec.ts` |
| REQ-ACC-02 | střední | TC-ACC-02 (API) | TC-ACC-02: `tests/api/accounts.api.spec.ts` |
| REQ-ACC-03 | střední | TC-ACC-03 (API), TC-ACC-04 (API), TC-ACC-05 (API) | TC-ACC-03: `tests/api/accounts.api.spec.ts`<br>TC-ACC-04: `tests/api/accounts.api.spec.ts`<br>TC-ACC-05: `tests/api/accounts.api.spec.ts` |
| REQ-ACC-04 | střední | TC-ACC-06 (API) | TC-ACC-06: `tests/api/accounts.api.spec.ts` |
| REQ-ACC-05 | vysoká | TC-ACC-07 (API), TC-ACC-08 (API), TC-ACC-13 (UI) | TC-ACC-07: `tests/api/accounts.api.spec.ts`<br>TC-ACC-08: `tests/api/accounts.api.spec.ts`<br>TC-ACC-13: `tests/ui/accounts.ui.spec.ts` |
| REQ-ACC-06 | střední | TC-ACC-09 (API) | TC-ACC-09: `tests/api/accounts.api.spec.ts` |
| REQ-ACC-07 | vysoká | TC-ACC-10 (API) | TC-ACC-10: `tests/api/accounts.api.spec.ts` |
| REQ-ACC-08 | střední | TC-ACC-11 (UI) | TC-ACC-11: `tests/ui/accounts.ui.spec.ts` |
| REQ-ACC-09 | nízká | TC-ACC-12 (API) | TC-ACC-12: `tests/api/accounts.api.spec.ts` |
| REQ-TRX-01 | vysoká | TC-TRX-01 (API), TC-TRX-14 (DB), TC-TRX-15 (E2E), TC-TRX-16 (UI), TC-TRX-18 (DB) | TC-TRX-01: `tests/api/transactions.api.spec.ts`<br>TC-TRX-14: `tests/db/integrity.db.spec.ts`<br>TC-TRX-15: `tests/ui/e2e.ui.spec.ts`<br>TC-TRX-16: `tests/ui/transactions.ui.spec.ts`<br>TC-TRX-18: `tests/db/integrity.db.spec.ts` |
| REQ-TRX-02 | vysoká | TC-TRX-02 (API), TC-TRX-14 (DB), TC-TRX-18 (DB) | TC-TRX-02: `tests/api/transactions.api.spec.ts`<br>TC-TRX-14: `tests/db/integrity.db.spec.ts`<br>TC-TRX-18: `tests/db/integrity.db.spec.ts` |
| REQ-TRX-03 | vysoká | TC-TRX-03 (API), TC-TRX-11 (API), TC-TRX-12 (API), TC-TRX-13 (UI) | TC-TRX-03: `tests/api/transactions.api.spec.ts`<br>TC-TRX-11: `tests/api/transactions.api.spec.ts`<br>TC-TRX-12: `tests/api/transactions.api.spec.ts`<br>TC-TRX-13: `tests/ui/transactions.ui.spec.ts` |
| REQ-TRX-04 | střední | TC-TRX-04 (API), TC-TRX-05 (API) | TC-TRX-04: `tests/api/transactions.api.spec.ts`<br>TC-TRX-05: `tests/api/transactions.api.spec.ts` |
| REQ-TRX-05 | vysoká | TC-TRX-06 (API) | TC-TRX-06: `tests/api/transactions.api.spec.ts` |
| REQ-TRX-06 | vysoká | TC-TRX-07 (API) | TC-TRX-07: `tests/api/transactions.api.spec.ts` |
| REQ-TRX-07 | vysoká | TC-TRX-08 (API), TC-TRX-17 (E2E) | TC-TRX-08: `tests/api/transactions.api.spec.ts`<br>TC-TRX-17: `tests/ui/e2e.ui.spec.ts` |
| REQ-TRX-08 | střední | TC-TRX-09 (API) | TC-TRX-09: `tests/api/transactions.api.spec.ts` |
| REQ-TRX-09 | nízká | TC-TRX-10 (API) | TC-TRX-10: `tests/api/transactions.api.spec.ts` |
| REQ-TRF-01 | vysoká | TC-TRF-01 (API), TC-TRF-08 (E2E), TC-TRF-09 (UI) | TC-TRF-01: `tests/api/transfers.api.spec.ts`<br>TC-TRF-08: `tests/ui/e2e.ui.spec.ts`<br>TC-TRF-09: `tests/ui/transfers.ui.spec.ts` |
| REQ-TRF-02 | vysoká | TC-TRF-02 (API) | TC-TRF-02: `tests/api/transfers.api.spec.ts` |
| REQ-TRF-03 | vysoká | TC-TRF-04 (API) | TC-TRF-04: `tests/api/transfers.api.spec.ts` |
| REQ-TRF-04 | vysoká | TC-TRF-03 (API) | TC-TRF-03: `tests/api/transfers.api.spec.ts` |
| REQ-TRF-05 | vysoká | TC-TRF-05 (API), TC-TRF-06 (API) | TC-TRF-05: `tests/api/transfers.api.spec.ts`<br>TC-TRF-06: `tests/api/transfers.api.spec.ts` |
| REQ-TRF-06 | nízká | TC-TRF-07 (API) | TC-TRF-07: `tests/api/transfers.api.spec.ts` |
| REQ-BUD-01 | střední | TC-BUD-01 (API), TC-BUD-02 (API) | TC-BUD-01: `tests/api/budgets.api.spec.ts`<br>TC-BUD-02: `tests/api/budgets.api.spec.ts` |
| REQ-BUD-02 | vysoká | TC-BUD-03 (API), TC-BUD-04 (API) | TC-BUD-03: `tests/api/budgets.api.spec.ts`<br>TC-BUD-04: `tests/api/budgets.api.spec.ts` |
| REQ-BUD-03 | vysoká | TC-BUD-05 (API) | TC-BUD-05: `tests/api/budgets.api.spec.ts` |
| REQ-BUD-04 | vysoká | TC-BUD-06 (API) | TC-BUD-06: `tests/api/budgets.api.spec.ts` |
| REQ-BUD-05 | střední | TC-BUD-07 (API) | TC-BUD-07: `tests/api/budgets.api.spec.ts` |
| REQ-BUD-06 | střední | TC-BUD-08 (API) | TC-BUD-08: `tests/api/budgets.api.spec.ts` |
| REQ-BUD-07 | vysoká | TC-BUD-09 (API) | TC-BUD-09: `tests/api/budgets.api.spec.ts` |
| REQ-BUD-08 | nízká | TC-BUD-10 (API) | TC-BUD-10: `tests/api/budgets.api.spec.ts` |
| REQ-HIS-01 | vysoká | TC-HIS-01 (API) | TC-HIS-01: `tests/api/history.api.spec.ts` |
| REQ-HIS-02 | nízká | TC-HIS-02 (API) | TC-HIS-02: `tests/api/history.api.spec.ts` |
| REQ-HIS-03 | střední | TC-HIS-03 (API), TC-HIS-12 (UI) | TC-HIS-03: `tests/api/history.api.spec.ts`<br>TC-HIS-12: `tests/ui/history.ui.spec.ts` |
| REQ-HIS-04 | vysoká | TC-HIS-04 (API), TC-HIS-05 (API), TC-HIS-11 (API) | TC-HIS-04: `tests/api/history.api.spec.ts`<br>TC-HIS-05: `tests/api/history.api.spec.ts`<br>TC-HIS-11: `tests/api/history.api.spec.ts` |
| REQ-HIS-05 | střední | TC-HIS-06 (API), TC-HIS-07 (API), TC-HIS-11 (API) | TC-HIS-06: `tests/api/history.api.spec.ts`<br>TC-HIS-07: `tests/api/history.api.spec.ts`<br>TC-HIS-11: `tests/api/history.api.spec.ts` |
| REQ-HIS-06 | střední | TC-HIS-08 (API) | TC-HIS-08: `tests/api/history.api.spec.ts` |
| REQ-HIS-07 | střední | TC-HIS-09 (API) | TC-HIS-09: `tests/api/history.api.spec.ts` |
| REQ-HIS-08 | nízká | TC-HIS-10 (API) | TC-HIS-10: `tests/api/history.api.spec.ts` |
| REQ-SEC-01 | vysoká | TC-SEC-01 (API), TC-SEC-02 (API), TC-SEC-09 (API), TC-SEC-10 (API), TC-SEC-11 (API), TC-SEC-12 (API), TC-SEC-13 (API), TC-SEC-14 (API), TC-SEC-15 (API), TC-SEC-16 (API), TC-SEC-17 (API), TC-SEC-18 (API), TC-SEC-19 (API), TC-SEC-20 (API), TC-SEC-21 (API), TC-SEC-25 (API), TC-SEC-29 (UI), TC-SEC-30 (UI) | TC-SEC-01: `tests/api/security-isolation.api.spec.ts`<br>TC-SEC-02: `tests/api/security-isolation.api.spec.ts`<br>TC-SEC-09: `tests/api/security-isolation.api.spec.ts`<br>TC-SEC-10: `tests/api/security-isolation.api.spec.ts`<br>TC-SEC-11: `tests/api/security-isolation.api.spec.ts`<br>TC-SEC-12: `tests/api/security-listing.api.spec.ts`<br>TC-SEC-13: `tests/api/security-listing.api.spec.ts`<br>TC-SEC-14: `tests/api/security-listing.api.spec.ts`<br>TC-SEC-15: `tests/api/security-listing.api.spec.ts`<br>TC-SEC-16: `tests/api/security-listing.api.spec.ts`<br>TC-SEC-17: `tests/api/security-writes.api.spec.ts`<br>TC-SEC-18: `tests/api/security-writes.api.spec.ts`<br>TC-SEC-19: `tests/api/security-writes.api.spec.ts`<br>TC-SEC-20: `tests/api/security-writes.api.spec.ts`<br>TC-SEC-21: `tests/api/security-writes.api.spec.ts`<br>TC-SEC-25: `tests/api/security-access.api.spec.ts`<br>TC-SEC-29: `tests/ui/security.ui.spec.ts`<br>TC-SEC-30: `tests/ui/security.ui.spec.ts` |
| REQ-SEC-02 | vysoká | TC-SEC-03 (UI) | TC-SEC-03: `tests/ui/security.ui.spec.ts` |
| REQ-SEC-03 | střední | TC-SEC-04 (UI) | TC-SEC-04: `tests/ui/security.ui.spec.ts` |
| REQ-SEC-04 | střední | TC-SEC-05 (UI) | TC-SEC-05: `tests/ui/security.ui.spec.ts` |
| REQ-SEC-05 | vysoká | TC-AUTH-05 (UI), TC-SEC-06 (UI) | TC-AUTH-05: `tests/ui/auth.ui.spec.ts`<br>TC-SEC-06: `tests/ui/security.ui.spec.ts` |
| REQ-SEC-06 | vysoká | TC-SEC-07 (UI) | TC-SEC-07: `tests/ui/security.ui.spec.ts` |
| REQ-SEC-07 | nízká | TC-SEC-08 (UI) | TC-SEC-08: `tests/ui/lifecycle/sessions.ui.spec.ts` (ve 6.7.14 očekávané selhání, F-015) |
| REQ-SEC-08 | vysoká | TC-SEC-24 (API) | TC-SEC-24: `tests/api/security-access.api.spec.ts` |
| REQ-SEC-09 | vysoká | TC-SEC-22 (API) | TC-SEC-22: `tests/api/security-access.api.spec.ts` |
| REQ-SEC-10 | střední | TC-SEC-26 (API) | TC-SEC-26: `tests/api/security-access.api.spec.ts` |

TC-SMK-04 a TC-SMK-05 nejsou navázané na požadavek, ověřují testovací prostředí.

TC-DSH-01 až 14 testují [dashboard](TEST_CASES.md), ne Firefly III. Nejsou v matici ani v součtech
nahoře.

Tuto matici čte i dashboard: požadavek se počítá jako pokrytý, když má v posledním sloupci aspoň
jeden test.
