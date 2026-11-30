## Opravy po review (PR #2)

Review PR #2 (fáze 1). Oprav v téže větvi phase-1-analysis tyto body a nic jiného:

1. docs/PROJECT_PLAN.md
   - Sekce 5: příklad názvu testu přepiš do angličtiny podle CLAUDE.md,
     např. test('TC-TRF-03 transfer with zero amount is rejected', …).
   - Sekce 8 (role) a postup fáze: review dělá "Claude v Claude Desktop", ne "Claude (Opus)".
   - Pak z FAZE-1.md (Otázky a rizika) odstraň oba body, které tím budou vyřešené.

2. TC-SEC-07 (CSRF) je u vrstvy API a fáze 2, ale REST API používá token a CSRF nemá.
   Jde o webový formulář s přihlašovací cookie. Změň vrstvu na UI a fázi na 3,
   a přepočítej souhrny v TRACEABILITY.md i čísla v FAZE-1.md
   (API scénářů pro fázi 2 pak bude 55).

3. Stav "připraven" stojí na jednorázových skriptech z fáze 1A, které nejsou v repu.
   - Do TEST_PLAN.md, kritéria "Hotovo, když", přidej bod:
     "Scénář ve stavu připraven, který se při automatizaci chová jinak, než popisuje
     očekávání, se vrátí do stavu ověřit a rozdíl se zapíše do OPEN_QUESTIONS.md.
     Test se nepřizpůsobí aplikaci."
   - Do legendy stavů v TEST_CASES.md doplň u "připraven": "ověřeno AI ve fázi 1A,
     důkaz vznikne až automatickým testem".

4. OQ-04 (částka 0.001) je víc než otázka formátu: uložená částka se neprojevila
   v zůstatku, takže hrozí, že se zůstatek rozejde s uloženými transakcemi.
   - Do OQ-04 doplň tuto obavu.
   - Do kroků TC-TRX-11 přidej: "Uložit 10 výdajů po 0.001 a zkontrolovat, jestli
     zůstatek klesne o 0.01." Stav nech "čeká OQ-04".

Potom spusť ověření dokumentů (duplicitní ID, odkazy na požadavky, souhrny v matici),
commitni a pushni. Krátce mi napiš, co se změnilo. Nic dalšího neupravuj.

---

## Doplnění po opravách (PR #2)

Doplň do PR #2 ve větvi phase-1-analysis tyto drobnosti a nic dalšího:

1. Popis PR na GitHubu: oprav počet API scénářů pro fázi 2 na 55 (z toho 45 připravených).
2. docs/AI_WORKFLOW.md: u fáze 0 přepiš "Review (Opus)" na "Review (Claude Desktop)".
3. docs/PROJECT_PLAN.md, sekce 5: český popis TC-TRF-03 v tabulce příkladů přepiš anglicky,
   stejně jako příklad názvu testu.
4. docs/phase-reports/FAZE-1.md: do seznamu změněných souborů doplň PROJECT_PLAN.md.
5. Ulož obě zadání z review (opravy fáze 1 a toto doplnění) do docs/prompts/ podle CLAUDE.md,
   např. FAZE-1-REVIEW.md.

Ověř dokumenty stejně jako minule, commitni, pushni a skonči. Nemerguj.
