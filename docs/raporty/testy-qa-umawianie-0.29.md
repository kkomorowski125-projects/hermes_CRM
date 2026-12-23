# Test QA: umawianie spotkań (0.29.3)

Data: 16 grudnia 2026. Zakres: strona dla klienta (podgląd w CRM) i obsługa spotkań w Kalendarzu. Testy ręczne w przeglądarce na szerokości 1440 px i 375 px (telefon) oraz testy automatyczne.

## Wynik w skrócie

Główna ścieżka działa od początku do końca: typ spotkania, dzień, godzina, formularz, potwierdzenie, spotkanie w tygodniu i karta w CRM. Znalazłem 8 problemów: 2 blokujące lub mylące, 6 drobniejszych. Wszystkie są poprawione w 0.29.3 i pokryte testem `tests/umawianie-qa.test.js`.

## Przypadki testowe

| # | Scenariusz | Wynik przed | Po poprawce |
|---|---|---|---|
| 1 | Klient: typ, dzień, godzina, Dalej, formularz, Potwierdź | działa | działa |
| 2 | Dwie rezerwacje po sobie | druga dostaje kolejny wolny termin | bez zmian |
| 3 | Termin zajęty w trakcie wypełniania formularza | komunikat „Ten termin właśnie się zajął” | bez zmian, na telefonie przewija do komunikatu |
| 4 | Telefon: wybór dnia | **godziny pojawiały się pod krawędzią ekranu** | przewija do listy godzin |
| 5 | Telefon: Dalej i potwierdzenie | widok zostawał w połowie strony | przewija do początku karty |
| 6 | Podgląd: dół strony | **30 px strony wychodziło pod ekran**, przycisk mógł być ucięty | strona mieści się pod paskiem podglądu |
| 7 | Zły email albo brak telefonu | komunikat na górze, kursor zawsze w polu „Imię” | komunikat i czerwona ramka przy polu, kursor w błędnym polu |
| 8 | Literówka w domenie (gmial.com) | brak reakcji | podpowiedź „Czy chodziło o jan@gmail.com?”, klik poprawia |
| 9 | Miesiąc bez wolnych terminów | lista godzin z poprzedniego miesiąca | komunikat „W tym miesiącu nie ma już wolnych terminów” |
| 10 | Potwierdzenie dla czytników ekranu | fokus nigdzie | fokus na nagłówku „Spotkanie umówione” |
| 11 | CRM: odwołanie spotkania | jeden klik, bez cofnięcia | „Cofnij” w powiadomieniu przywraca spotkanie, krok i historię |
| 12 | CRM: odwołanie rezerwacji z linku (z serwerem) | jeden klik wysyłał email do klienta | drugi klik potwierdza: „Odwołać? Klient dostanie email” |
| 13 | CRM: przełożenie na zajętą godzinę | ostrzeżenie o kolizji, zapis możliwy | bez zmian (świadoma decyzja handlowca) |
| 14 | CRM: Odbyło się / Nie odbyło się | okno „Po spotkaniu: co dalej?” | bez zmian |
| 15 | CRM: telefon w karcie spotkania | link `tel:` bez numeru kierunkowego | link z +48 |
| 16 | Klawiatura: Escape zamyka podgląd, Dalej dostaje fokus | działa | działa |

## Co dalej (poza zakresem)

- Synchronizacja z Kalendarzem Google, żeby wolne terminy uwzględniały prywatne wydarzenia.
- Przypomnienie dla klienta dzień przed spotkaniem (email z serwera).
