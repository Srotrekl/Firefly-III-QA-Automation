# Požadavky

První verze (fáze 1A). Explorativní testování bylo ukončeno předčasně a požadavky se po něm neměnily.
Platí pro Firefly III 6.7.14. Scénáře k požadavkům jsou v [TEST_CASES.md](TEST_CASES.md).

Aplikace nemá vlastní zadání, proto jsou požadavky **odvozené** z oficiální dokumentace a z chování
spuštěné aplikace.

## Jak číst tabulky

**Zdroj**
- odkaz **Docs** vede na zdrojový soubor oficiální dokumentace (repo `firefly-iii/docs`, commit `200f83b`),
- **ověřeno v aplikaci (UI / API)** znamená, že chování bylo vyzkoušeno na verzi 6.7.14,
- **neověřeno** znamená, že požadavek zatím stojí jen na dokumentaci (přehled v
  [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md), OQ-09).

Požadavek, který má jako zdroj jen aplikaci, popisuje současné chování. Že je to chování **zamýšlené**,
dokumentace nepotvrzuje.

**Priorita**
- **vysoká:** chyba by poškodila peněžní údaje nebo bezpečnost,
- **střední:** chyba by způsobila nepořádek v datech nebo ztížila práci,
- **nízká:** okrajová funkce, chyba má malý dopad.

## AUTH – přihlášení

| ID | Požadavek | Zdroj | Priorita | Zdůvodnění priority |
|---|---|---|---|---|
| REQ-AUTH-01 | Správný e-mail a heslo uživatele přihlásí, nesprávné heslo přihlášení odmítne s chybovou hláškou. | ověřeno v aplikaci (UI) | vysoká | Základní ochrana finančních dat. |
| REQ-AUTH-02 | Nepřihlášený návštěvník je ze stránek aplikace přesměrován na přihlášení. | ověřeno v aplikaci (UI) | vysoká | Bez toho by data viděl kdokoli. |
| REQ-AUTH-03 | API přijme platný osobní token a požadavek bez tokenu nebo s neplatným tokenem odmítne kódem 401. | [Docs: API][d-api]; ověřeno v aplikaci (API) | vysoká | API dává přímý přístup ke všem datům. |
| REQ-AUTH-04 | Po odhlášení nejde chráněnou stránku znovu otevřít bez nového přihlášení. | ověřeno v aplikaci (UI) | vysoká | Chrání data na sdíleném počítači. |
| REQ-AUTH-05 | Opakované pokusy o přihlášení aplikace dočasně zablokuje. | [Docs: bezpečnost][d-sec]; ověřeno v aplikaci (UI) | vysoká | Brání hádání hesla hrubou silou. |
| REQ-AUTH-06 | Heslo při registraci musí mít aspoň 16 znaků. | ověřeno v aplikaci (UI) | střední | Ovlivňuje sílu hesel, uplatní se jen při zakládání účtu. |
| REQ-AUTH-07 | Uživatel si může v profilu zapnout dvoufázové ověření. | [Docs: ověřování][d-2fa]; odkaz v profilu ověřen, funkce neověřena | nízká | Volitelná funkce mimo hlavní rozsah testů. |

## ACC – účty

| ID | Požadavek | Zdroj | Priorita | Zdůvodnění priority |
|---|---|---|---|---|
| REQ-ACC-01 | Majetkový účet nejde založit bez názvu. | ověřeno v aplikaci (API) | střední | Účet bez názvu by nešel rozeznat. |
| REQ-ACC-02 | Dva majetkové účty nesmějí mít stejný název. | ověřeno v aplikaci (API) | střední | Duplicity vedou k záměně účtů. |
| REQ-ACC-03 | IBAN účtu musí být platný a jedinečný (výjimkou je dvojice účtu nákladů a účtu příjmů). | [Docs: účty][d-acc]; ověřeno v aplikaci (API) | střední | Chybný IBAN kazí párování plateb a import. |
| REQ-ACC-04 | Počáteční zůstatek jde uložit jen spolu s datem. | [Docs: účty][d-acc]; ověřeno v aplikaci (API) | střední | Bez data nejde spočítat historický zůstatek. |
| REQ-ACC-05 | Počáteční zůstatek se započítá od svého data, před tímto datem je zůstatek účtu nulový. | [Docs: účty][d-acc]; ověřeno v aplikaci (API) | vysoká | Přímo určuje zůstatky. |
| REQ-ACC-06 | Existující účet jde upravit, například přejmenovat. | ověřeno v aplikaci (API) | střední | Běžná údržba dat. |
| REQ-ACC-07 | Smazáním účtu se smažou i jeho transakce a zůstatky protiúčtů se přepočítají. | [Docs: správa účtů][d-acc-how]; ověřeno v aplikaci (API) | vysoká | Nevratná operace, která mění zůstatky jiných účtů. |
| REQ-ACC-08 | Při mazání účtu s transakcemi jde transakce přesunout na jiný účet. | [Docs: správa účtů][d-acc-how]; nabídka v UI ověřena, přesun neověřen | střední | Jediný způsob, jak o historii nepřijít. |
| REQ-ACC-09 | Účet nákladů nebo příjmů vznikne sám, když se v transakci zadá nový název. | [Docs: správa účtů][d-acc-how]; ověřeno v aplikaci (API, účet nákladů) | nízká | Pomocná funkce, účet lze založit i ručně. |

## TRX – výdaje a příjmy

| ID | Požadavek | Zdroj | Priorita | Zdůvodnění priority |
|---|---|---|---|---|
| REQ-TRX-01 | Výdaj sníží zůstatek zdrojového účtu o svou částku. | [Docs: typy transakcí][d-types]; ověřeno v aplikaci (API) | vysoká | Jádro aplikace. |
| REQ-TRX-02 | Příjem zvýší zůstatek cílového účtu o svou částku. | [Docs: typy transakcí][d-types]; ověřeno v aplikaci (API) | vysoká | Jádro aplikace. |
| REQ-TRX-03 | Částka transakce musí být číslo větší než nula. | [Docs: první transakce][d-first]; ověřeno v aplikaci (API) | vysoká | Záporná nebo nečíselná částka by poškodila zůstatky. |
| REQ-TRX-04 | Transakci nejde uložit bez popisu a bez data. | ověřeno v aplikaci (API) | střední | Bez nich nejde transakci dohledat. |
| REQ-TRX-05 | Nejmenší částka 0,01 EUR se uloží a přesně se projeví v zůstatku. | ověřeno v aplikaci (API) | vysoká | Hlídá chyby zaokrouhlení. |
| REQ-TRX-06 | Úprava částky přepočítá zůstatek účtu. | ověřeno v aplikaci (API) | vysoká | Chybný přepočet by tiše zkreslil data. |
| REQ-TRX-07 | Smazáním transakce se zruší její dopad na zůstatek. | ověřeno v aplikaci (API) | vysoká | Chybný přepočet by tiše zkreslil data. |
| REQ-TRX-08 | Transakce s budoucím datem se uloží, ale dnešní zůstatek nezmění. | ověřeno v aplikaci (API) | střední | Ovlivňuje, kolik peněz uživatel právě teď vidí. |
| REQ-TRX-09 | U rozděleného výdaje jde rozdělit jen cílové účty, u rozděleného příjmu jen zdrojové. | [Docs: transakce][d-trx]; neověřeno | nízká | Pokročilá funkce. |

## TRF – převody

| ID | Požadavek | Zdroj | Priorita | Zdůvodnění priority |
|---|---|---|---|---|
| REQ-TRF-01 | Převod mezi vlastními účty sníží zdrojový a zvýší cílový zůstatek o stejnou částku. | [Docs: transakce][d-trx]; ověřeno v aplikaci (API) | vysoká | Peníze nesmějí vzniknout ani zmizet. |
| REQ-TRF-02 | Převod jde vytvořit jen mezi existujícími majetkovými účty nebo závazky. | [Docs: typy transakcí][d-types]; ověřeno v aplikaci (API, účet nákladů odmítnut) | vysoká | Jinak by se z převodu stal skrytý výdaj. |
| REQ-TRF-03 | Zdrojový a cílový účet převodu nesmějí být stejné. | ověřeno v aplikaci (API) | vysoká | Nesmyslná operace, která by mohla zkreslit zůstatek. |
| REQ-TRF-04 | Částka převodu musí být větší než nula. | ověřeno v aplikaci (API) | vysoká | Záporný převod by obrátil směr peněz. |
| REQ-TRF-05 | Úprava nebo smazání převodu přepočítá oba zůstatky. | ověřeno v aplikaci (API) | vysoká | Chyba by rozhodila dva účty najednou. |
| REQ-TRF-06 | Všechny části rozděleného převodu mají stejný zdrojový i cílový účet. | [Docs: transakce][d-trx]; ověřeno v aplikaci (API) | nízká | Pokročilá funkce. |

## BUD – rozpočty

| ID | Požadavek | Zdroj | Priorita | Zdůvodnění priority |
|---|---|---|---|---|
| REQ-BUD-01 | Rozpočet musí mít název, který ještě žádný jiný rozpočet nemá. | ověřeno v aplikaci (API) | střední | Duplicity vedou k záměně rozpočtů. |
| REQ-BUD-02 | Rozpočtu jde pro dané období nastavit částku větší než nula. | [Docs: rozpočty][d-bud]; ověřeno v aplikaci (API) | vysoká | Bez částky nejde hlídat útraty. |
| REQ-BUD-03 | Výdaj přiřazený k rozpočtu s datem v období zvýší čerpání tohoto období. | [Docs: rozpočty][d-bud]; ověřeno v aplikaci (API) | vysoká | Hlavní účel rozpočtu. |
| REQ-BUD-04 | Výdaj s datem mimo období čerpání tohoto období nemění. | [Docs: rozpočty][d-bud]; ověřeno v aplikaci (API) | vysoká | Jinak by čísla za období nebyla pravdivá. |
| REQ-BUD-05 | K rozpočtu jde přiřadit jen výdaj, ne příjem. | [Docs: rozpočty][d-bud]; ověřeno v aplikaci (API, příjem se uloží bez rozpočtu) | střední | Příjem v rozpočtu by zkreslil čerpání. |
| REQ-BUD-06 | Výdaj, který rozpočet překročí, se přesto uloží. | [Docs: rozpočty][d-bud]; ověřeno v aplikaci (API) | střední | Aplikace eviduje skutečnost, nesmí ji blokovat. |
| REQ-BUD-07 | Smazáním výdaje se sníží čerpání rozpočtu. | ověřeno v aplikaci (API) | vysoká | Jinak by rozpočet ukazoval útratu, která neexistuje. |
| REQ-BUD-08 | Do rozpočtu v určité měně se počítá jen hlavní částka transakce v této měně. | [Docs: rozpočty][d-bud]; ověřeno v aplikaci (API) | nízká | Cizí měny nejsou v hlavním rozsahu. |

## HIS – historie a vyhledávání

| ID | Požadavek | Zdroj | Priorita | Zdůvodnění priority |
|---|---|---|---|---|
| REQ-HIS-01 | Výpis transakcí účtu za období obsahuje i transakce z prvního a posledního dne. | ověřeno v aplikaci (API) | vysoká | Chyba v krajních dnech zkreslí měsíční přehled. |
| REQ-HIS-02 | Období, jehož konec je před začátkem, API odmítne. | ověřeno v aplikaci (API) | nízká | Neobvyklý vstup, data nepoškodí. |
| REQ-HIS-03 | Hledání textu prohledává popisy transakcí. | [Docs: hledání][d-search]; ověřeno v aplikaci (API, `description_starts`) | střední | Hlavní způsob, jak transakci najít. |
| REQ-HIS-04 | Filtry `date_on`, `date_before` a `date_after` vyberou transakce podle data. | [Docs: hledání][d-search]; ověřeno v aplikaci (API) | vysoká | Chybný filtr vede k chybným závěrům o útratách. |
| REQ-HIS-05 | Hledání umí vybrat transakce s přesnou, vyšší a nižší částkou. | [Docs: hledání][d-search]; ověřeno v aplikaci (API, `amount`, `amount_more`, `amount_less`) | střední | Pomáhá dohledat platbu, data nemění. |
| REQ-HIS-06 | Filtr podle kategorie vrátí jen transakce s touto kategorií. | [Docs: hledání][d-search]; ověřeno v aplikaci (API) | střední | Ovlivňuje přehled útrat podle kategorií. |
| REQ-HIS-07 | Více podmínek v jednom dotazu platí současně (AND). | [Docs: hledání][d-search]; ověřeno v aplikaci (API) | střední | Jinak by výsledek obsahoval nechtěné transakce. |
| REQ-HIS-08 | Hledání bez shody vrátí prázdný výsledek bez chyby. | ověřeno v aplikaci (API) | nízká | Týká se jen zobrazení. |

## SEC – oprávnění a bezpečnost

| ID | Požadavek | Zdroj | Priorita | Zdůvodnění priority |
|---|---|---|---|---|
| REQ-SEC-01 | Uživatel nevidí ani nezmění data jiného uživatele. | [Docs: bezpečnost][d-sec], [Docs: více uživatelů][d-multi]; ověřeno v aplikaci (API) | vysoká | Únik nebo změna cizích finančních dat je nejhorší možná chyba. |
| REQ-SEC-02 | Po registraci prvního uživatele je další registrace zablokovaná. | [Docs: bezpečnost][d-sec]; ověřeno v aplikaci (UI) | vysoká | Brání cizím lidem založit si účet. |
| REQ-SEC-03 | Registraci dalších uživatelů může povolit správce (první uživatel) v nastavení. | [Docs: více uživatelů][d-multi]; ověřeno v aplikaci (API nastavení; stránka `/settings` neověřena) | střední | Správcovská funkce používaná výjimečně. |
| REQ-SEC-04 | Obnova hesla neprozradí, jestli účet s daným e-mailem existuje. | [Docs: bezpečnost][d-sec]; neověřeno | střední | Prozrazení účtů usnadňuje cílené útoky. |
| REQ-SEC-05 | Nepřihlášenému návštěvníkovi aplikace neukáže žádné osobní údaje. | [Docs: bezpečnost][d-sec]; neověřeno (ověřeno jen přesměrování, viz REQ-AUTH-02) | vysoká | Přímý únik osobních údajů. |
| REQ-SEC-06 | Formuláře jsou chráněné tokenem proti podvrženým požadavkům z jiných stránek (CSRF). | [Docs: bezpečnost][d-sec]; neověřeno | vysoká | Cizí stránka by mohla měnit data přihlášeného uživatele. |
| REQ-SEC-07 | Uživatel může odhlásit všechna ostatní svá přihlášení. | [Docs: bezpečnost][d-sec]; odkaz v profilu ověřen, funkce neověřena | nízká | Doplňková ochrana. |
| REQ-SEC-08 | Zrušený osobní token přestane fungovat. | ověřeno v aplikaci (API profilu) | vysoká | Jediný způsob, jak odebrat přístup po úniku tokenu. |
| REQ-SEC-09 | Správu uživatelů a nastavení instalace smí jen první uživatel (owner). | [Docs: více uživatelů][d-multi]; ověřeno v aplikaci (API) | vysoká | Jinak by kdokoli ovládl celou instalaci. |
| REQ-SEC-10 | Chybové odpovědi API neobsahují vnitřní podrobnosti (zásobník volání, cesty k souborům, SQL). | požadavek ze zadání fáze 2B | střední | Podrobnosti pomáhají útočníkovi. |

[d-api]: https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/how-to/firefly-iii/features/api.md
[d-sec]: https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/explanation/more-information/security.md
[d-2fa]: https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/how-to/firefly-iii/advanced/authentication.md
[d-acc]: https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/explanation/financial-concepts/accounts.md
[d-acc-how]: https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/how-to/firefly-iii/finances/accounts.md
[d-types]: https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/references/firefly-iii/transaction-types.md
[d-first]: https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/tutorials/finances/first-accounts.md
[d-trx]: https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/explanation/financial-concepts/transactions.md
[d-bud]: https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/explanation/financial-concepts/budgets.md
[d-search]: https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/references/firefly-iii/search.md
[d-multi]: https://github.com/firefly-iii/docs/blob/200f83ba32712609643ac0a4fb4771f8f67c242f/docs/docs/how-to/firefly-iii/features/multi-user.md
