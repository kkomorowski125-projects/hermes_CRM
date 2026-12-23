# Przegląd CTO i UX/UI: zadania 0.30

Data: 18 grudnia 2026. Zakres: zmiany z 0.30.0 (zadania wzorem Todoist) na komputerze (ok. 930 px), telefonie (375 px), w trybie jasnym i ciemnym. Wynik: wersja 0.30.1.

## Przegląd CTO

| # | Znalezisko | Waga | Decyzja |
| --- | --- | --- | --- |
| 1 | Klawisz Q kolidował z modułem Dzwonienie (Q/W/E/R to wyniki połączenia). W trakcie połączenia wygrywał Dzwonienie, ale przy aktywnej sesji bez połączenia Q otwierało okno dodawania. | Średnia | Poprawione: Q nie działa w trakcie sesji dzwonienia. Test. |
| 2 | Na telefonie widok Zadania nie miał jak przełożyć zadania: przyciski przełożenia pokazują się tylko po najechaniu myszą, a gest przesunięcia działał wyłącznie na liście Home. | Wysoka (UX mobilny) | Poprawione: gesty na liście Zadań (opis niżej). |
| 3 | Pierścień „Cel dnia” był zawsze pusty: reguła CSS `.ring-fg` straciła kolor linii przy wcześniejszych porządkach w stylach. Błąd sprzed 0.30. | Średnia | Poprawione: postęp w kolorze akcentu, po osiągnięciu celu zielony. |
| 4 | Pigułki podglądu szybkiego dodawania nie miały tła ani odstępów. Błąd sprzed 0.30. | Niska | Poprawione w 0.30.0. |
| 5 | Wyróżnienia w polu: skrót `font` w stylach obliczonych przeglądarki bywa pusty, więc warstwa wyróżnień dostawała inną czcionkę i rozjeżdżała się z tekstem. | Wysoka (wykryte w trakcie) | Właściwości czcionki kopiowane osobno; wyrównanie sprawdzone także przy przewijaniu długiego tekstu. |
| 6 | Nowe wartości powtarzania (`workdays`, `biweekly`). Serwer nie sprawdza pola `recur`, więc synchronizacja je przyjmie. Starsze wersje aplikacji pokażą je jak „co miesiąc”. | Informacja | Bez zmian. |
| 7 | Przeciąganie na dzień nie ma odpowiednika z klawiatury. | Niska | Świadomie: z klawiatury działają przyciski przełożenia w wierszu i edycja terminu. |
| 8 | „w piątek” wpisane w piątek dawało dziś. Po polsku to przyszły piątek (dzisiejszy to „dziś”). | Średnia | Poprawione: nazwa dzisiejszego dnia oznacza ten dzień za tydzień; „co piątek” nadal zaczyna od dziś. Test. |

Testy: aplikacja 36 plików (nowe przypadki w `tests/todoist-0.30.test.js`, łącznie 32), składnia poprawna.

## Przegląd UX/UI i zmiany

1. **Wyróżnienie w samym polu (jak w Todoist).** Rozpoznane fragmenty są podkreślone kolorem bezpośrednio w tekście: termin i godzina w kolorze akcentu, priorytet czerwony, powtarzanie fioletowe, rekord zielony. Pigułki pod polem mają te same kolory, więc oko łączy jedno z drugim.
2. **Termin pod tytułem.** Data przeszła z prawej kolumny do linii pod tytułem, przed typem i priorytetem, jak w Todoist. Tytuł ma całą szerokość, a na telefonie nie jest już ściśnięty do 150 px.
3. **Przyciski przełożenia nie przestawiają wiersza.** Po najechaniu pojawiają się na wysokości tytułu, nad wierszem, z miękkim przejściem tła. Wcześniej zwężały tytuł i przenosiły tekst do kolejnej linii.
4. **Gesty na telefonie (jak w Todoist).** Przesunięcie w prawo oznacza zadanie jako zrobione (zielone tło „Zrobione”), w lewo przekłada je (bursztynowe tło „Przełóż”): zaległe na dziś, pozostałe na jutro. Zawsze z Cofnij.
5. **„Wszystkie na dziś” na ekranie Home** w sekcji Zaległe. Ten sam mechanizm co w Zadaniach.
6. **Podpowiedź przy przeciąganiu.** Podczas przeciągania zadania nad paskiem tygodnia pojawia się „Upuść na dzień, aby przełożyć”, a dni dostają przerywaną ramkę.
7. **Telefon:** nagłówek „Po terminie” pokazuje same przyciski, bez etykiety, która łamała się na dwie linie.

## Zasady, których się trzymałem

- Kolory tylko z tokenów design systemu (akcent, sukces, zagrożenie, bursztyn); jedyny nowy kolor to fiolet terminu w tym tygodniu, z wersją dla trybu ciemnego.
- Ruch zgodny z `docs/animacje-0.26.md`: krótkie przejścia, animacja tylko przy zmianie stanu.
- Każda zbiorcza zmiana terminu ma Cofnij.
