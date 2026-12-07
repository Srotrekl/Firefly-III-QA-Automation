Plán fáze 5 schválen s úpravami:

- Rozdělení: 5a (Firefox + flaky), 5b (noční běh), 5c (dashboard E2E
  vrstva), 5d (TC-SEC-08). Pořadí 5a → 5b → 5c → 5d, každé vlastní PR.
- OQ-15: žádný připravený vypnutý kód, jen poznámka v dokumentaci.
- 5c: E2E testy přesuň do tests/e2e/ (jak byl původní plán fáze 4)
  a vrstvu urči podle složky. Dashboard ať ukáže i rozpad podle
  prohlížeče.
- 5d: TC-SEC-08 v exclusive projektu, běží poslední, s vlastním čerstvým
  přihlášením – nesmí zneplatnit sdílené .auth/ pro ostatní testy.

Začni 5a:
1. Projekt firefox pro UI testy. Řeš throttle (IP-based, lockout po
   2 chybných pokusech, F-012): session soubory per prohlížeč,
   přihlášení sériově a throttle-aware jako u Chromia. Doložit, že
   dvojnásobek přihlášení nezpůsobí lockout.
2. Flaky: retries jen v CI (max 1). Test, který projde až na retry,
   musí být v CI summary výslovně označen jako flaky. DoD: 0 flaky.
3. DoD: --repeat-each=5 stabilní na obou prohlížečích, lint,
   typecheck, čistý běh. Každý nový test aspoň jednou spadne.
   Report FAZE-5A.md, PR, nemerguj.

(Poznámky k průběhu: bod 1 zmiňuje "lockout po 2 chybných pokusech" — throttle je sdílený podle
IP, ne podle prohlížeče (F-011), takže "dvojnásobek přihlášení" byl ověřen jako obě dávky
přihlášení dohromady přes sdílený throttle, ne jako dvě nezávislé dávky po 5. Během ověření DoD
(--repeat-each=5) se objevila soutěž o PHP-FPM mezi Firefoxovým přihlašováním a api/db projekty
(neplánovaná oprava, viz FAZE-5A.md) a jeden neopakovaný výskyt TC-TRF-08 (zdokumentováno jako
pozorování, ne nález — rozhodnutí autora po dotazu, viz FAZE-5A.md a AskUserQuestion odpovědi
v téže konverzaci).)
