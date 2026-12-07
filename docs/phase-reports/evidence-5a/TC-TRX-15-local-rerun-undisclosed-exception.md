# TC-TRX-15: jediný zaznamenaný výskyt při lokálním ověřovacím běhu, nereprodukováno

Zachyceno 2026-12-07 při lokálním rerunu commitu `36a13c7` (`npx playwright test`, celá sada, bez
`--repeat-each`), prováděném jen pro výpočet rozpadu výsledků Chromium/Firefox pro přípravu PR #16 na
review — ne jako cílená reprodukce. Žádný trace/screenshot/video z tohoto konkrétního běhu nebyl
zachycen ani uložen (nebyl to běh určený k uchování, `test-results/` z něj byl mezitím přepsán druhým
rerunem stejného commitu); zápis je tedy jen podle textu chybové hlášky vypsané do terminálu, stejně
jako je to u TC-TRF-08 výše otevřeně uvedeno pro ztracené binární artefakty.

## Chyba

```
Attempt to read property "code" on null
```

Na projektu `ui-chromium`, testu TC-TRX-15 (`tests/ui/e2e.ui.spec.ts`, „Withdrawal created in the UI
matches API and database“).

## Podmínky

- Lokální běh (ne CI), commit `36a13c7`, celá sada (`setup`, `sessions-setup-*`, `api`, `ui-chromium`,
  `ui-firefox`, `db`, `*-exclusive`, `ui-auth-throttle*` — všechny projekty najednou), výchozí
  `workers` (ne vynuceně 1).
- Druhý lokální rerun **stejného** commitu, stejné prostředí, bezprostředně po prvním: 243/243 prošlo,
  0 skipped — chyba se podruhé nezopakovala.
- CI run na tomtéž commitu (https://github.com/Srotrekl/Firefly-III-QA-Automation/actions, viz
  FAZE-5A.md pro odkaz): 243 passed / 0 failed / 0 flaky / 0 did not run — chyba se v CI neobjevila.

## Vazba na F-002 / rodinu PHP-FPM

Chybová hláška `Attempt to read property "code" on null` je stejná rodina jako `UndisclosedException`
/ `Attempt to read property "data"/"code" on null`, kterou FAZE-5A.md (oddíl „Soutěž o PHP-FPM mezi
Firefoxem a `api`/`db`") i FINDINGS.md (`F-002`, PHP-FPM pool `pm.max_children=20`) už dokumentují jako
důsledek vyčerpané kapacity PHP-FPM poolu při souběžné zátěži. Tento zápis **nezakládá nový nález** —
jen odkazuje na existující `F-002` (docs/FINDINGS.md) jako nejpravděpodobnější rodinu příčin. Žádný
přímý důkaz (trace, log z aplikace), že šlo skutečně o PHP-FPM a ne o něco jiného, k tomuto
konkrétnímu výskytu neexistuje — proto se nezapisuje jako potvrzená instance F-002, jen jako
pozorování s pravděpodobnou vazbou.

## Co bylo vyzkoušeno

- Žádná cílená reprodukce (`--repeat-each`) nebyla pro TC-TRX-15 provedena samostatně — na rozdíl od
  TC-TRF-08 a TC-SEC-15 výše, kde šlo o opakovaný/eskalovaný nález. Toto je první zaznamenaný výskyt.
- Bezprostřední druhý rerun stejného commitu/prostředí (viz výš) chybu nezopakoval.

## Hypotézy

- **(a) PHP-FPM kapacita (rodina F-002):** nepotvrzeno přímým důkazem u tohoto výskytu, ale
  nejpravděpodobnější vzhledem ke shodě chybové hlášky s již dokumentovanou rodinou (FAZE-5A.md,
  F-002).
- **(b) chyba v pořadí/logice testu:** nepotvrzeno. Druhý rerun stejného kódu na stejném commitu
  prošel bez úpravy testu.
- **(c) nestabilita lokálního Docker prostředí v okamžiku prvního běhu:** bez důkazu, nelze vyloučit
  ani potvrdit zpětně (žádný zachycený stav kontejnerů z té chvíle).

**Stav:** OPEN – nereprodukované pozorování (ne vyřešeno).
**Spouštěč eskalace:** druhý výskyt. Při druhém výskytu zachytit trace/screenshot/video z toho
konkrétního běhu (viz `playwright.config.ts`, `trace: 'retain-on-failure'`), ne jen textovou hlášku.

**V kódu:** `tests/ui/e2e.ui.spec.ts` (TC-TRX-15), `docs/FINDINGS.md` (F-002),
[FAZE-5A.md](../FAZE-5A.md).
