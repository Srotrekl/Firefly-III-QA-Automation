S-001 a OQ-15. Pracuj z aktuálního main, nová větev s-001-disclosure.
Toto zadání ulož do docs/prompts/S-001-DISCLOSURE.md, ale bez jakýchkoli podrobností o zranitelnosti.

1. Soukromý koncept hlášení (NIKDY necommitovat):
   - Vytvoř složku private/ a přidej ji do .gitignore. Ověř `git check-ignore private/`,
     že je opravdu ignorovaná, ještě než do ní cokoli zapíšeš.
   - Do private/S-001-email.md napiš anglický e-mail pro james@firefly-iii.org podle
     jejich bezpečnostní politiky (github.com/firefly-iii/firefly-iii/security/policy):
     předmět, moje jméno (Štěpán Rotrekl, nezávislý QA tester, žádná firma),
     verze (6.7.14, Docker, PostgreSQL 18), kroky k zopakování, očekávání a skutečnost,
     dopad, potřebná nastavení a odhad, jak velkou plochu útok zasahuje.
     Věcně, bez přehánění závažnosti. Na konci uveď, že chybu zatím nikde nezveřejňuji
     a se zveřejněním počkám na opravu nebo jejich souhlas.
   - Do private/S-001-repro.md napiš postup, jak S-001 zopakuju ručně sám:
     očíslované kroky, co přesně mám vidět a co si vyfotit jako důkaz.

2. OQ-15 v docs/OPEN_QUESTIONS.md uprav takto:
   - Běžný výpis v CI se vrátí až po opravě S-001 ve vydané verzi Firefly III nebo
     po souhlasu autora se zveřejněním. Samotné nahlášení nestačí.
   - Přidej řádek "S-001 nahlášeno: _datum doplní autor_".
   - Žádné podrobnosti o S-001 do repa.

3. Před commitem projdi `git diff --cached` a ověř, že nic z private/ ani žádný
   popis zranitelnosti není ve změnách. Commitni, pushni, otevři PR a skonči.
   E-mail NEODESÍLEJ, to udělám já po vlastním zopakování. Napiš mi jen, kde jsou
   oba soukromé soubory a odkaz na PR.
