# CappySimCoin

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [CappySimCoin na CappySoft.pl](https://cappysoft.pl/2026/12/26/cappysimcoin/)

Symulacja rynku na rzutniku. Klasa płaci wydrukowanymi kapibucksami za marchewki, nauczyciel może dodrukować pieniądze, a uczniowie widzą, co dzieje się z cenami i portfelami. Na lekcję WOS-u, przedsiębiorczości albo edukacji finansowej.

Wystarczy jeden komputer z rzutnikiem i drukarka. Aplikacja działa bez internetu, bez kont i po polsku lub angielsku. Telefony uczniów są tylko [dodatkiem](#telefony-uczniów-dodatek).

**Aplikacja:** https://app.cappysoft.pl/CappySimCoin/

## Jak zacząć

1. Otwórz `dist/CappySimCoin.html` w przeglądarce. To jeden plik, można go nosić na pendrivie.
2. Wybierz scenariusz, liczbę grup (4–8) i rund (4–8).
3. W **planerze druku** wydrukuj banknoty, żetony, zlecenia i karty, a potem potnij je po liniach.
4. Zacznij grę i prowadź ją klawiszem **N**.

| Klawisz | Co robi |
|---|---|
| N | następny krok |
| U | cofnij krok |
| T | pokaż lub ukryj panel nauczyciela |
| F | pełny ekran |
| K | pokaż lub ukryj kod pokoju (tylko z telefonami) |

**Dwa ekrany:** w panelu kliknij „Okno rzutnika” i przeciągnij nowe okno na rzutnik. Panel zostaje na laptopie. **Jeden ekran:** liczby wpisywane w zleceniach są zakryte zawsze trzema kropkami, więc nie widać nawet, ile mają cyfr.

**Próba bez klasy:** podczas zleceń kliknij „wpisz przykładowe zlecenia”. **Runda próbna z klasą:** zagrajcie rundę 1 i kliknij „Cofnij rundę”.

## Telefony uczniów (dodatek)

W grze może wziąć udział do 60 osób, każda ze swojego telefonu. Zaznacz „Uczniowie dołączą telefonami” przed startem albo kliknij „Otwórz pokój” w panelu w trakcie gry.

1. Klasa skanuje kod QR albo wpisuje kod z rzutnika. Pseudonim losuje aplikacja, każda osoba wybiera swoją grupę.
2. Podczas zleceń każda osoba wysyła propozycję albo popiera cudzą. **Zleceniem grupy zostaje propozycja z największym poparciem**, a przy remisie wcześniejsza.
3. Rozliczasz rynek klawiszem N. Telefon pokazuje, ile grupa kupiła i ile ma zapłacić. Banknoty i żetony krążą jak zawsze.

- Propozycje widzi tylko ta sama grupa. Nie ma ich na rzutniku ani w danych wysyłanych do innych telefonów, a w czasie zleceń nie można zmienić grupy.
- Zlecenie wpisane w panelu ma pierwszeństwo do końca rundy. Klawisz U oddaje decyzję grupie. Grupy z telefonami i na papierze mogą grać razem.
- Gdy zniknie internet, gra trwa, a zlecenia wpisujesz ręcznie. Odświeżenie strony po obu stronach niczego nie kasuje.
- Ktoś z drugim telefonem mógłby dołączyć do cudzej grupy. Po wejściu klasy kliknij „Zamknij wejście”.

Pokoje obsługuje [CappyRoom](https://github.com/thecappiestsoft/CappyRoom). Pomiar z 26.12.2026, jeden komputer, lokalny przekaźnik z opóźnieniem ok. 40 ms, 60 symulowanych telefonów: dołączenie najdłużej 0,4 s, 60 propozycji wysłanych w ciągu sekundy potwierdzonych najdłużej po 0,13 s. **Nie sprawdzono** 60 prawdziwych telefonów, sieci szkolnej ani Safari i Firefoksa.

## Scenariusze

| Scenariusz | Co się dzieje | Czego uczy |
|---|---|---|
| Stabilny rynek | bez dodruku | ceny ustalają się same |
| Pieniądze z helikoptera | po rundzie 3: +50% dla wszystkich po równo | wszyscy mają więcej, a nikt nie jest bogatszy |
| Duma kapibar | po rundach 3 i 5: +40% dla jednej grupy | zyskuje ten, kto pierwszy dostaje nowe pieniądze |
| Hiperinflacja | od rundy 3 podwojenie co rundę | ucieczka od pieniądza |
| Nieurodzaj | w rundach 4 i 5 połowa zbiorów, bez dodruku | ceny rosną także z braku towaru |
| Denominacja | dwa razy ×10, potem wymiana 100 : 1 | skreślenie zer nie zmienia wartości |

W grach na 4 i 5 rund wydarzenia są wcześniej.

## Jak działa model

- **Ceny nie są losowane.** Marchewki dostają najwyższe oferty, a wszyscy płacą jedną cenę: tyle, ile zaoferował ostatni, kto coś kupił. Los (z zapisanym ziarnem) rozstrzyga tylko, komu przypadnie sztuka przy idealnym remisie.
- **Pieniądz krąży w obiegu zamkniętym.** To, co grupy zapłaciły farmie, w następnej rundzie wraca do nich jako pensje, po równo, w dół do 1 KB. Suma gotówki grup i kasy farmy zmienia się tylko przy dodruku i denominacji. Program sprawdza to po każdej akcji.
- **Skąd pensja w rundzie 1?** Kwota startowa wszystkich grup leży na początku w kasie farmy, a pierwsza wypłata ją rozdaje. Grupa dostaje więc 100 KB raz, a nie 100 KB i jeszcze pensję. Dzięki temu pierwsza wypłata nie tworzy pieniędzy.
- **Spiżarnia.** Grupa zjada jedną marchewkę na rundę (+1), a bez marchewki traci punkt. Nadwyżka zostaje na później, więc w czasie inflacji opłaca się kupować na zapas.
- **Punkty na koniec:** zadowolenie + punkt za audyt + marchewki w spiżarni + oszczędności, czyli tyle marchewek, ile kupi gotówka po ostatniej cenie.
- **Wykres** pokazuje cenę i ilość pieniądza jako indeksy na jednej osi (start = 100). Po denominacji indeks jest przeliczany na stare KB, dlatego nie spada tylko od skreślenia zer.
- **Rozkład na banknoty** to podpowiedź. Jeśli grupa zapłaci innymi nominałami, kwoty dalej się zgadzają.

To uproszczenie. Prawdziwe ceny zależą też m.in. od kredytu, podatków, kursu walut i oczekiwań ludzi.

## Decyzje do otwartych pytań ze specyfikacji

| Pytanie | Decyzja |
|---|---|
| Czy klasa widzi ilość pieniądza od początku? | Tak, a nauczyciel może ją ukryć w panelu. Na podsumowaniu jest widoczna zawsze. |
| Runda to rok czy miesiąc? | Rok. |
| Nazwa „Pomnik dla rządu” | „Duma kapibar”: osada stawia pomnik kapibary, bez słowa „rząd”. |
| Które notki historyczne? | Niemcy 1923, Polska 1995, ropa 1973, Friedman i Cantillon. Zimbabwe pominięte: źródła różnie datują najwyższy banknot. |
| Ile trwa nieurodzaj? | Dwie rundy, potem zbiory wracają do normy (w krótkiej grze jedną). |

## Progi symulacji

Specyfikacja podaje progi dla automatycznych grup, które zawsze licytują 60% gotówki na 2 marchewki (6 grup, 8 rund):

| Próg | Wynik | |
|---|---|---|
| Stabilny rynek: wahania po rundzie 3 poniżej 10% | do 8,0% od średniej, ale do 16,0% z rundy na rundę | zależy od odczytania |
| Helikopter: wzrost o co najmniej 30% | 41,4% | spełniony |
| Hiperinflacja: co najmniej ×2 co rundę | od ×1,93 do ×2,05, średnio ×1,99 | **niespełniony** |

Identyczne grupy kupują na zmianę, raz jedne, raz drugie, więc cena drga wokół równowagi. Pieniądza jest dokładnie dwa razy więcej, dlatego mnożnik wypada raz tuż poniżej, raz tuż powyżej dwóch. Gdy grupy z czasem wydają coraz większą część gotówki (od 60% do 90%), jak w prawdziwej hiperinflacji, cena rośnie co rundę ponad dwukrotnie. `node tools/test.js` wypisuje te wyniki i ich nie ukrywa.

## Materiały do druku

Banknoty mają 100 × 50 mm, własny rysunek i na każdym napis „Pieniądz szkolny. Nie jest środkiem płatniczym.” Serie różnią się kolorem i wzorem tła, więc wystarczy czarno-biała drukarka. Drukuj na A4 jednostronnie, w skali 100% albo z opcją „dopasuj do strony”. Planer rozgrywa grę na próbę, liczy potrzebne banknoty razem z drobnymi do wymiany i dodaje 20% rezerwy.

## Zapis i prywatność

Gra zapisuje się w przeglądarce po każdym kroku i po odświeżeniu strony wraca do tego samego miejsca. Można ją też zapisać do pliku `.cappycoin.json` (zawiera zlecenia, więc nie pokazuj go klasie w trakcie gry). Bez otwartego pokoju nic nie jest wysyłane do internetu.

Z telefonami dane idą zaszyfrowane przez dwa publiczne serwery pośredniczące albo wprost między urządzeniami. Serwery nie widzą treści, ale widzą adresy IP. Aplikacja nie pyta o imiona, a pokój znika po jego zakończeniu lub zamknięciu karty nauczyciela.

## Dla programistów

Czysty HTML, CSS i JavaScript. Jedyna biblioteka to dołączony plik `js/kapi-room.js` (CappyRoom 1.1.0, bez zmian). Silnik to czysta funkcja `reduce(stan, akcja)`, a gra jest zawsze odtwarzalna z dziennika akcji.

```
node tools/test.js            # silnik, scenariusze, planer
node tools/bundle.js          # dist/CappySimCoin.html, limit 300 KB
node tools/browser-test.js    # cała gra w Chrome lub Edge bez okna
node tools/room-test.js       # telefony przez lokalny broker, także 60 naraz
```

| Katalog | Co zawiera |
|---|---|
| `js/engine/` | rynek, banknoty, scenariusze, wskaźniki, stan gry, automatyczne grupy |
| `js/print/` | rysunki, planer i arkusze A4 |
| `js/ui/` | rzutnik, panel nauczyciela, ekran startowy, podsumowanie, ekran telefonu |
| `js/room.js` | pokój: propozycje grup, tajność, powrót po odświeżeniu |

Na później: drugi towar i ceny względne, edytor scenariuszy, kredyt, audyt kamerą, tryb „fałszerz”.

## Źródła notek historycznych

- Niemcy 1923: [Bundestag, Hyperinflation](https://www.bundestag.de/parlament/geschichte/100-jahre-weimar/hyperinflation-970722)
- Polska 1995: [ustawa z 7 lipca 1994 r. o denominacji złotego](https://eli.gov.pl/api/acts/DU/1994/386/text.html)
- Ropa 1973: [Federal Reserve History, Oil Shock of 1973–74](https://www.federalreservehistory.org/essays/oil-shock-of-1973-74)
- Helikopter: Milton Friedman, „The Optimum Quantity of Money” (1969), za [Wikipedią](https://en.wikipedia.org/wiki/Helicopter_money)
- Efekt Cantillona: R. Cantillon, „Essai sur la nature du commerce en général” (wyd. 1755), za [Wikipedią](https://en.wikipedia.org/wiki/Richard_Cantillon)

## Program na Windows, macOS i Linux

Gotowe wersje, które działają bez internetu i przeglądarki, są w [wydaniach](https://github.com/thecappiestsoft/CappySimCoin/releases/latest). Nie mają płatnego podpisu, więc przy pierwszym uruchomieniu system pokaże ostrzeżenie.

Buduje je GitHub Actions z folderu [`desktop/`](desktop): podnieś wersję w `desktop/package.json`, scal zmianę i dodaj tag z tym samym numerem, np. `v1.0.1`. Paczki trafią do szkicu wydania.

## Licencja

MIT. © 2026 [CappySoft.pl](https://cappysoft.pl/)

## Dostępność

Stan dostępności (WCAG 2.2 AA) opisuje [DOSTEPNOSC.md](DOSTEPNOSC.md).
