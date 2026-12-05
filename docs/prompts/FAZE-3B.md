Rozhodnutí k reportu:

A) Fáze 3b – PŘED fází 4, vlastní větev a PR:
   - Implementuj TC-SEC-06, TC-SEC-07 (V), TC-ACC-11, TC-SEC-04,
     TC-SEC-05 (S). TC-SEC-07 uzavírá OQ-14 – aktualizuj ji.
   - TC-SEC-08 (N) vědomě odlož do fáze 5, zapiš důvod do TEST_CASES.md.
   - Do FAZE-3.md doplň poctivou poznámku: fáze 3 byla sloučena bez
     těchto 6 TC, mezera zjištěna při přípravě fáze 4, řeší ji 3b.
     Doplň i do LEARNING.md/AI_WORKFLOW.md, proč to review nezachytilo
     (chyběla kontrola TEST_CASES vs. DoD před mergem) a jaké pravidlo
     to příště hlídá.
   - Pravidlo „každý nový test aspoň jednou spadne“ platí.
   - Report + PR, nemerguj.

B) Plán fáze 4 – oprav, ale zatím neimplementuj:
   - PROJECT_PLAN DoD = aspoň 3 E2E + 2 integritní testy. Tvůj plán má
     2 E2E + 1 integritní → nesplňuje. Navrhni 1 další E2E (např. smazání
     transakce v UI → zmizí v API → v SQL deleted_at / řádky) a 1 další
     integritní test (např. každý transaction_journal má právě 2 řádky
     v transactions, nebo zůstatek účtu z API = SUM(amount) v SQL).
     Přidej je do TEST_CASES.md a TRACEABILITY.md jako nové TC.
   - roadmap.json oprav až v rámci fáze 4, jak navrhuješ.
   - Upravený plán mi pošli spolu s reportem 3b.

Začni bodem A.
