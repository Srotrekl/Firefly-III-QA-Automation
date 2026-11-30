## Opravy po review (PR #4)

Review fáze 2B (PR #4):

1. README: k sekci o setupu doplň jednu větu, že webhooky se zapínají jen v lokálním testovacím prostředí, aby šly testovat.
2. _(Ve veřejné kopii vynecháno: bod se týká lokální poznámky, která není v gitu.)_
3. Z čistého stavu lint, typecheck, npm test, push, zelené CI.
4. VÝJIMKA schválená autorem: po zeleném CI mergni `gh pr merge 4 --merge --delete-branch`, přepni na main, pull, ověř zelené CI na main. CLAUDE.md neměň.
5. Napiš 3 věty shrnutí a zastav se.

---

## Doplnění během oprav

Do CLAUDE.md přidej novou sekci (commitni jako „docs: add effort rule“ ve stejné větvi jako ostatní změny, nebo samostatně do main přes PR, pokud žádná větev není otevřená):

> ## Kdy říct autorovi o vyšší effort
> Běžná práce (testy, dokumentace, opravy z review) běží na medium. Když narazíš na jednu z těchto situací, ZASTAV SE a napiš autorovi přesně: „Přepni mě na high effort: <důvod jednou větou>.“ Pokračuj až po jeho potvrzení.
> - test nebo CI padá náhodně a příčina není jasná po prvním pokusu,
> - ladění prostředí: Docker, global setup, CI, Codespaces nepracují podle očekávání,
> - vyhodnocení bezpečnostního nálezu nebo rozhodnutí, jestli něco je bezpečnostní problém,
> - změna architektury frameworku (fixtures, struktura src/, konfigurace Playwright).
> Až je složitá část hotová, napiš: „Můžeš mě vrátit na medium.“
