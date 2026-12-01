## Opravy po review (PR #5)

Oprav 1 a 2 podle svého návrhu. K tomu body z review:

_(Body přišly až následující zprávou.)_

Review dashboard v1 (PR #5):

1. Pyramida: pořadí shora UI → Database → API (nejméně testů nahoře), pruhy vycentrované, aby tvar připomínal pyramidu. Popisek vrstvy a počet zůstávají.
2. Trend: zobraz až od 3 běhů. Do té doby jen jeden řádek textu („Trend appears after 3 runs, now: N“), žádné prázdné grafy.
3. Findings: stav nahlášení čti z FINDINGS.md (sloupec Nahlášeno). Když je vyplněný odkaz na issue, zobraz „Reported“ s odkazem, jinak „Not reported yet“.
4. Nová sekce na konci před roadmapou, „About the author“: 2 věty – „Štěpán Rotrekl, QA tester with 2.5 years of manual testing in automotive (ECU testing), moving into test automation and security testing. Open to QA automation roles.“ + odkaz LinkedIn: <DOPLŇ_LINKEDIN> + GitHub. Hodnoty v site-config, ne natvrdo.
5. Patička: „Built with AI assistance under my direction. Every change was reviewed before merge.“ + odkaz na AI_WORKFLOW.md. V AI_WORKFLOW.md oddíl o ověření autorem vyplň pravdivě: autor zadával fáze, nechával je revidovat druhým modelem, sám spouštěl testy lokálně a schvaloval každý merge.
6. CI bezpečnost: výpis logů kontejnerů při pádu nedávej do veřejného logu a artefakty (report, dashboard) nahrávej jen tehdy, když projdou stejnou kontrolou obsahu jako report pro web. Když neprojdou, napiš do logu jen, že artefakt byl vynechán kvůli kontrole obsahu. _(Ve veřejné kopii zkráceno o odkaz na lokální poznámku, která není v gitu.)_
7. Testy dashboardu uprav a přidej: pořadí pyramidy, trend se skryje pod 3 běhy, sekce About the author s odkazy. Krok „test musí spadnout“.
8. Nové screenshoty do PR, self-review checklist, zelené CI.

Autor schvaluje: po opravách a zeleném CI „schváleno, mergni“. Po merge ověř živou stránku https://srotrekl.github.io/Firefly-III-QA-Automation/ a odkaz v README, napiš 3 věty a zastav se.

---

„1 a 2“ je návrh z kontroly, kterou AI udělala na vyšší effort před merge:

1. Úspěšné odpovědi aplikace nepsat do názvů kroků reportu; do kontroly obsahu přidat klíč webhooku.
2. Bezpečnostní texty na dashboardu netvrdí víc, než testy ověřují: „Information leaks“ přejmenovat na „Selected error answers“, zpřesnit popisy tokenů a administrace a větu u počtu testů izolace dat.

---

## Doplnění před sloučením (2026-12-01)

LinkedIn: https://www.linkedin.com/in/štěpán-rotrekl-41ba2b252
V HTML použij adresu s https:// a znaky s diakritikou zakóduj (https://www.linkedin.com/in/%C5%A1t%C4%9Bp%C3%A1n-rotrekl-41ba2b252), test ať ověří, že odkaz na stránce vede přesně na tuto adresu.
CI: dokud není S-001 vyřešené, vypisuj v logu jen názvy spadlých testů. Zapiš to do OPEN_QUESTIONS jako dočasné opatření s poznámkou, že se po vyřešení S-001 vrátí.
Opravy z tohoto kola prošly review. Schváleno, mergni.
