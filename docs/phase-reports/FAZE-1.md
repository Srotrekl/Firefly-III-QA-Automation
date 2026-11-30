# Report – Fáze 1 (analýza)

Datum: 2026-11-30 · Větev: `phase-1-analysis` · PR #2

## Co je hotové

- [REQUIREMENTS.md](../REQUIREMENTS.md): 54 požadavků se zdrojem, prioritou a zdůvodněním.
- [TEST_CASES.md](../TEST_CASES.md): 78 scénářů (5 už automatizovaných smoke).
- [TRACEABILITY.md](../TRACEABILITY.md): každý požadavek má aspoň jeden scénář.
- [TEST_STRATEGY.md](../TEST_STRATEGY.md) a [TEST_PLAN.md](../TEST_PLAN.md) ve stručné podobě.
- [Tahák pro explorativní testování](../EXPLORATORY/SESSION-01.md).

Pro fázi 2 je připraveno **56 API scénářů**: 45 ve stavu `připraven`, ostatní ve stavu `ověřit` nebo
`čeká OQ-xx`.

## Co hotové není

- **Explorativní testování** bylo ukončeno předčasně: proběhla příprava a tři pokusy s částkou výdaje.
  U bloků AUTH, ACC, TRF, BUD, HIS a u postřehů A–D není zapsaný žádný výsledek. Požadavky se podle
  sezení neměnily.
- **`docs/EXPLORATORY/screenshots/`**: žádný screenshot uložen nebyl.
- **Nové automatické testy** do této fáze nepatří.
- Rozhodnutí k OQ-01 a OQ-04 až OQ-08.

## Pozorování s částkou -5 (neověřeno)

Po odmítnutí prázdné částky a nuly se třetí odeslání uložilo jako výdaj 5,00 €. Zadaná hodnota není
potvrzená, pokus se neopakoval. Zapsáno jako [OQ-10](../OPEN_QUESTIONS.md), scénář TC-TRX-13.
Ve `FINDINGS.md` nález není.

## Ověření

- Z čistého stavu `env:down` → `env:up` → `lint`, `typecheck`, `test`: 7 testů prošlo (2 setup + 5 smoke).
  `env:down` smazal i data z ručního sezení; potřebné údaje jsou zapsané v OQ-10.
- Shoda dokumentů zkontrolována skriptem: bez duplicitních ID, každý odkaz na požadavek existuje, každý
  požadavek má scénář, priority souhlasí, názvy automatických testů souhlasí s `TEST_CASES.md`.
- **Test musí spadnout:** nové testy nevznikly, krok se neprováděl.
- Chování ve stavu `připraven` bylo ve fázi 1A vyzkoušeno na verzi 6.7.14 přes API nebo UI
  (jednorázovými skripty, které nejsou v repu). Přesné volání potvrdí až automatické testy.

## Nové a změněné soubory

- Nové: `docs/REQUIREMENTS.md`, `docs/TRACEABILITY.md`, `docs/TEST_STRATEGY.md`,
  `docs/EXPLORATORY/SESSION-01.md`, `docs/prompts/FAZE-1A.md`, `docs/prompts/FAZE-1B.md`,
  `docs/phase-reports/FAZE-1.md`
- Změněné: `docs/TEST_CASES.md`, `docs/TEST_PLAN.md`, `docs/OPEN_QUESTIONS.md`, `docs/LEARNING.md`,
  `docs/AI_WORKFLOW.md`, `README.md`
- Kód testů, Docker ani CI se neměnily.

## Nové závislosti

Žádné.

## Otázky a rizika

- **OQ-01 (druhý uživatel)** blokuje nejdůležitější bezpečnostní scénáře TC-SEC-01 a 02. Doporučení:
  rozhodnout v zadání fáze 2.
- **OQ-04, 05, 06** blokují TC-TRX-11, 12 a TC-HIS-11. Doporučení: ve fázi 2 je neautomatizovat,
  dokud se neurčí očekávané chování.
- Požadavky se zdrojem jen „ověřeno v aplikaci“ popisují současné chování. Test podle nich nepozná,
  jestli je to chování zamýšlené.
- `PROJECT_PLAN.md`, sekce 5, má pořád český příklad názvu testu, pravidlo v `CLAUDE.md` chce angličtinu.
- `PROJECT_PLAN.md` uvádí jako reviewera Claude (Opus). Review podle autora probíhá v Claude Desktop.
- `TC-TRF-03` odpovídá příkladu z plánu (nulová částka), zahrnuje i zápornou.

## 3 kontrolní otázky pro autora

1. Jaký je rozdíl mezi požadavkem a testovacím scénářem a k čemu je matice pokrytí?
2. Proč se u částky zkouší právě `0`, `-5`, text a prázdné pole?
3. Proč zatím není pozorování s částkou `-5` zapsané jako nález?

Místo pro odpovědi je v [LEARNING.md](../LEARNING.md).
