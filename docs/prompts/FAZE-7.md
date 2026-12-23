# Prompt – Fáze 7

Zadání autora (zkráceno, bez přihlašovacích údajů):

Opravit slabé testy a doplnit chybějící, aby projekt působil jako dokončený. Pravidla: nic nezeslabovat
a nemazat, počet 119 neměnit kvůli hezčímu číslu, nic nedokončeného nevydávat za hotové, všechny počty
přepsat jen ze skutečného běhu, po každém bodu commit, u bodů 1 až 6 test schválně rozbít a ukázat, že
spadl.

1. TC-SEC-07: ověřit přes `GET /oauth/personal-access-tokens`, přidat pozitivní kontrolu s CSRF, smazat
   vytvořený token.
2. TC-SEC-29: prokázat, že B je přihlášen a vidí svůj účet.
3. TC-SEC-30: vlastník vidí název účtu.
4. TC-TRX-15 a TC-TRF-08: `ownJournalCount = 1` uvnitř `toPass`.
5. `checkTestResults`: při spadlém `@security` testu nenahrávat výsledky, přidat test.
6. Automatizovat TC-AUTH-05, TC-AUTH-06, TC-SEC-03.
7. Automatizovat TC-AUTH-08, TC-AUTH-09 a TC-SEC-08 s jednorázovým uživatelem C (nikdy A nebo B):
   registraci otevřít jen na dobu testu a zavřít ve `finally`, spouštět odděleně a po sobě, C smazat i
   při selhání. AUTH-08 bez prázdné databáze (krátké heslo odmítnuto, 16 znaků projde). AUTH-09: TOTP přes
   `node:crypto`, tajný klíč se nesmí dostat do logu, reportu ani trace. SEC-08: dvě relace C.
8. TC-HIS-11 jako API test (těsně pod, na, těsně nad hranicí pro `amount_more`, `amount_less`,
   `date_after`, `date_before`), test popisuje skutečné chování, rozpor s dokumentací zapsat jako F-014
   (nízká), uzavřít OQ-06.
9. Opravit README (237 vs. skutečný počet, věta „setup steps not counted“), sjednotit počty v README,
   TEST_CASES.md a TRACEABILITY.md. README jen skutečné výsledky a jedna věta o rozsahu s odkazem na
   `docs/TEST_CASES.md`.
10. Když případ opravdu nejde, ukázat pokus a chybu, nezapisovat ho jako hotový a neoslabovat ho.
11. Na konci celá sada dvakrát po sobě, jeden PR, a stop.
