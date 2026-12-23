# Testy użytkownika Hermes CRM 0.24

16 grudnia 2026 · perspektywa: Account Executive i sprzedający solo founder

## Jak testowałem

Hermes działał w przeglądarce obok czatu, na lokalnym serwerze. Każdy scenariusz przeszedłem klikając tak jak handlowiec. Sprawdziłem trzy widoki: ekran 1280 × 820 px, telefon 375 × 812 px oraz pełny pomiar wydajności na bazie testowej z 3 000 szans. Każdy znaleziony problem poprawiłem, a poprawkę zabezpieczyłem testem automatycznym w `tests/scenariusze-handlowca.test.js` (14 sprawdzeń).

**Scenariusze:**
1. Pierwsze uruchomienie, pusty CRM, pierwszy lead z zapytania na stronie.
2. Pierwszy telefon do leada i zapisanie wyniku rozmowy.
3. Konwersja leada na szansę.
4. Przesunięcie szansy do etapu „Oferta”.
5. Wygrana szansa.
6. Poranek z pełnym lejkiem: Home, wyszukiwarka ⌘K, pipeline.
7. Telefon: Home i pipeline.

## Wynik w skrócie

Główna ścieżka handlowca działa płynnie i jest krótka.

| Ścieżka | Kroki | Ocena |
|---|---|---|
| Nowy lead z formularza | 1 okno, 6 pól, z czego wymagane tylko firma lub osoba i pierwszy krok | bardzo dobra |
| Telefon i zapis wyniku | „Zrobione”, potem jedno okno: wynik rozmowy, notatka, kolejny krok | bardzo dobra |
| Konwersja na szansę | 1 okno, 2 zaznaczenia, zapis | dobra po poprawkach |
| Zmiana etapu | klik w pasek etapów, potwierdzenie kroku | dobra po poprawkach |
| Wygrana | 1 klik | bardzo dobra |
| Znalezienie klienta | ⌘K, 3–6 liter, Enter | bardzo dobra |

**Co szczególnie dobrze działa:**
- Hermes nie pozwala zgubić klienta. Każde zamknięcie kroku od razu pyta „Co dalej?”.
- Po rozmowie lead sam przechodzi do statusu „W kontakcie”.
- Historia leada przechodzi na kartę szansy.
- Wyszukiwarka grupuje wyniki i podświetla dopasowanie.
- Na telefonie Home to lista z przyciskami Zadzwoń i Zrobione, czyli dokładnie to, czego potrzeba w terenie.

## Znalezione problemy i poprawki

| # | Problem | Waga | Status |
|---|---|---|---|
| 1 | Etap „Oferta” wymaga daty zamknięcia, ale okno zmiany etapu o nią nie pytało. Handlowiec dowiadywał się o tym z żółtej flagi na karcie, a pole było schowane na dole strony szansy. | wysoka | poprawione: okno pyta o brakujące dane |
| 2 | Pole „Planowane zamknięcie” było trudne do znalezienia: wartość „brak” w górnym pasku nie była klikalna. | średnia | poprawione: „Ustaw datę” prowadzi do pola |
| 3 | Konwersja leada ignorowała jego zaplanowany krok („Wysłać ofertę” za 3 dni) i proponowała inny krok z innym terminem. | średnia | poprawione: krok i termin przechodzą na szansę |
| 4 | Po pierwszej rozmowie podpowiedź proponowała krok, który handlowiec właśnie zrobił („Pierwszy telefon…”). | średnia | poprawione |
| 5 | Lead miał Konwertuj i Odrzuć w nagłówku, a szansa Wygrana i Przegrana przy pasku etapów. Dwa różne wzorce dla tej samej decyzji. | średnia | poprawione: oba na końcu paska |
| 6 | Po wygranej przycisk „Rozpocznij projekt” był w trzech miejscach naraz. | niska | poprawione: jeden w banerze |
| 7 | Wygrana szansa nadal pokazywała „Planowane zamknięcie: brak” zamiast daty wygranej. | niska | poprawione |
| 8 | Home mówił „13 rzeczy, w tym 7 pilnych”, a lista pokazywała „Zaległe 5”. Trzy różne liczby dla jednej sprawy. | średnia | poprawione: „5 zaległych, 6 na dziś, 2 bez planu” |
| 9 | Brak zaznaczeń przy konwersji blokował zapis, ale nie wskazywał, co poprawić. | niska | poprawione: podświetlenie warunków |
| 10 | Komunikat „Czysta lista na dziś! Seria: 0 dni” brzmiał jak porażka w chwili sukcesu. | niska | poprawione |
| 11 | Na ekranie 1280 px kolumna „Wygrana” była poza ekranem, więc przeciągnięcie karty wymagało przewijania w bok. | niska | poprawione |
| 12 | Na telefonie alert nad pipeline'em łamał się w wąską kolumnę na 5 linii. | niska | poprawione |
| 13 | `npm run check` sprawdzał składnię tylko pierwszego, jednolinijkowego skryptu. Błąd w głównym kodzie przechodził bez ostrzeżenia, a łapały go dopiero testy. | wysoka (proces) | poprawione |

## Do decyzji lub na później

- **Domyślny cel 100 000 zł.** Nowy użytkownik widzi „Brakuje 100 000 zł · pokrycie 0,0×”, choć celu nigdy nie ustawiał. Lepiej przy pierwszej wygranej zapytać o cel miesiąca albo ukryć kafel do czasu ustawienia.
- **Licznik „Zadania” w menu (12) różni się od Home (11 na dziś i zaległych).** Menu liczy zadania i kroki z terminem, Home dodatkowo pokazuje rekordy bez planu. Różnica jest uzasadniona, ale warto ujednolicić podpis.
- **Nazwa szansy z konwersji** to „Pracownia Lipa, nowa szansa”. Lepsza byłaby nazwa z potrzeby („Nowa strona www”), np. z notatki z rozmowy przez Hermes AI.
- **Na telefonie** brakuje Zadań na dolnym pasku (rekomendacja 12 z audytu 0.23, sekcja „Następnie”).
- **Home przy 3 000 szans** otwiera się w około 1,3 s w środowisku testowym. To akceptowalne, ale następne w kolejce do przyspieszenia.

## Pomiary wydajności (baza: 3 000 szans, 5 000 kontaktów, 30 000 wpisów historii)

| Ekran | 0.23 | 0.24 |
|---|---|---|
| Pipeline szans | 0,1 s | 0,1 s |
| Lista szans | 6,1 s | 0,16 s |
| Lista kontaktów | 9,3 s | 0,36 s |
| Home | 2,6 s | 1,3 s |

Pomiar w jsdom, który jest wolniejszy niż Chrome. Proporcje są wiarygodne.
