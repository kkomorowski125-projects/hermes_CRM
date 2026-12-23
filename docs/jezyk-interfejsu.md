# Język interfejsu Hermes CRM

Audyt językowy wersji 0.24 i zasady, według których piszemy teksty w aplikacji od wersji 0.25.

## Wynik audytu

Przejrzane zostały wszystkie teksty interfejsu, około 1 000 unikalnych napisów: przyciski, nagłówki, podpowiedzi, komunikaty, puste stany, odpowiedzi Hermes AI i dane przykładowe.

Ocena ogólna: język jest prosty i konkretny, a większość tekstów mówi, co zrobić, a nie tylko, co się stało. Problemy były systemowe, nie pojedyncze:

| Problem | Przykład przed | Po |
|---|---|---|
| Formy zależne od płci | „Nie odebrał(a)”, „z którymi dawno nie rozmawiałeś”, „W tym miesiącu wygrałeś” | „Nie odebrano”, „z którymi dawno nie było kontaktu”, „Wygrane w tym miesiącu:” |
| Hermes mówi w pierwszej osobie w komunikatach systemu | „Przywróciłem wersję z serwera”, „Nic nie usłyszałem”, „Brak połączenia, ponowię” | „Przywrócono wersję z serwera”, „Nie słychać głosu”, „Brak połączenia, ponawianie…” |
| Żargon po angielsku | „go-live”, „Kick-off”, „tablica delivery”, „churn”, „vs poprzedni miesiąc” | „uruchomienie”, „Start”, „tablica projektów”, „utracony MRR”, „do poprzedniego miesiąca” |
| Jedna rzecz, kilka nazw | „dane demo” i „dane przykładowe”; „Cisza 30+ dni”, „Cisza od 30+ dni” i „Bez kontaktu 14+ dni”; „mail”, „maila”, „email” | „przykładowe dane”; „Bez kontaktu 30+ dni”; „email” |
| Następny krok nazwany na pięć sposobów | „Bez kolejnego działania”, „Zaplanuj kolejne działanie”, „Brak kroku, ustal co dalej”, „Rekord został bez zaplanowanego działania” | „Następny krok” wszędzie: „Zaplanuj następny krok”, „Brak następnego kroku”, „Rekord nie ma następnego kroku”. Od wersji 0.34 „zadanie”: „Brak zaplanowanego zadania” |
| Odesłania do nieistniejącego miejsca | „w Ustawieniach” (ustawienia są w profilu) | „w Profilu i ustawieniach, w zakładce …” |
| Niespójne liczenie | kafelek „7 pilnych”, podtytuł „5 zaległych” | wszędzie „zaległe”, liczone tak samo |
| Błąd odmiany | „Zmiana netto w grudzień” | „Zmiana netto w tym miesiącu” |
| Wykrzykniki | „Dobra robota! Czas na delivery.”, „Czysto!”, „Oby tak dalej!” | „Szansa wygrana. Czas na realizację.”, „Czysta lista” |
| Pisownia | „follow up” i „follow-up” | „follow-up” |

Łącznie zmienionych zostało około 100 tekstów w aplikacji.

## Teksty a układ

Wszystkie ekrany zostały sprawdzone na szerokości 1280 px (laptop) i 375 px (telefon). Szukaliśmy tekstów, które wychodzą poza swoje pole, łamią się w złym miejscu albo są ucinane tak, że tracą sens.

| Miejsce | Problem | Poprawka |
|---|---|---|
| Pipeline, kolumna „Wygrana” | nazwy firm ucięte do „Szp…”, „Ka…” | nazwa i kwota w dwóch liniach |
| Pipeline, karta szansy | „9 dni w etapie” w dwóch liniach, nazwisko opiekuna rozbite na dwie linie | etykieta w jednej linii, opiekun skracany wielokropkiem |
| Pipeline, karta szansy | „Brak następnego…” ucięte | ostrzeżenie mieści się w trzech liniach |
| Home na telefonie | stopki kafelków rozpadały się na kolumny („Brakuje / 71 000 zł / · pokrycie”) | stopka jest zwykłym tekstem i zawija się słowami |
| Home, kafelek „Na dziś” | „Cel / dnia:” rozdzielone | „Cel dnia: 0/5” zawsze w jednej linii |
| Analityka | „względem poprzedniego miesiąca” w trzech liniach | „do poprzedniego miesiąca”, najwyżej dwie linie |

Elementy, które na telefonie wychodzą poza ekran celowo, takie jak przewijany pasek etapów, przyciski w nagłówku karty i paski wskaźników, zostały sprawdzone. Przewijają się w poziomie i niczego nie zasłaniają.

## Zasady pisania

1. **Mów do użytkownika na „Ty”, bez form zależnych od płci.** Zamiast „gdy będziesz gotowy” pisz „kiedy zechcesz”. Zamiast „przeszedłeś przez 12 zadań” pisz „12 zadań za Tobą”. Wyniki rozmów są bezosobowe: „Nie odebrano”.
2. **Komunikaty systemu są bezosobowe albo mówi w nich Hermes w trzeciej osobie.** „Przywrócono dane”, „Hermes utworzy też szansę”. Pierwszej osoby używa tylko Hermes AI w rozmowie.
3. **Najpierw fakt, potem działanie.** „Brakuje daty zamknięcia. Ustaw ją przed przejściem do etapu Oferta.”
4. **Jedna rzecz, jedna nazwa.** Słownik pojęć jest w [`slownik.md`](slownik.md). Najczęstsze pułapki:
   - lead, szansa, projekt (nie „okazja”, „deal”, „wdrożenie” jako nazwa obiektu);
   - zadanie (nie „następny krok”, „kolejne działanie”; pole „następny krok” zniknęło w 0.34);
   - właściciel (nie „opiekun”);
   - zaległe (nie „pilne”, gdy chodzi o termin);
   - email (nie „mail”, „e-mail”);
   - przykładowe dane (nie „dane demo”);
   - Profil i ustawienia (nie „Ustawienia”).
5. **Po polsku, chyba że angielskie słowo jest nazwą własną albo branżowym standardem.** Zostają: Home, Pipeline, Sales Activities, Projects i Ask Hermes AI (decyzja właściciela produktu), MRR, ARR, ICP, SDR, follow-up. Odpadają: go-live, kick-off, delivery, churn, vs.
6. **Kropka bez wykrzyknika.** Gratulacje pokazuje animacja, a nie znak interpunkcyjny.
7. **Przyciski mówią, co się stanie:** czasownik w trybie rozkazującym i obiekt („Zapisz krok”, „Konwertuj na szansę”). Zadania w danych zapisujemy bezokolicznikiem („Zadzwonić i zbadać potrzebę”).
8. **Tekst musi się zmieścić.**
   - Etykieta przycisku ma najwyżej 3 słowa.
   - Nagłówek kafelka ma najwyżej 4 słowa.
   - Stopka kafelka ma najwyżej 2 linie na 375 px.
   - Liczba z jednostką i krótkie wyrażenia („Cel dnia: 0/5”) nie mogą się rozdzielać.
   - Jednoliterowe spójniki i przyimki nie zostają na końcu linii: pilnuje tego `nbspText`.
9. **Bez skrótów, których trzeba się domyślać.** Zamiast „Lejek ÷ brakujący cel” piszemy „Pokrycie celu”, a wyjaśnienie trafia do podpowiedzi.

Test `tests/jezyk-0.25.test.js` pilnuje zasad 1, 2, 4, 5 i 6, żeby błędy nie wróciły.

## Świadomie bez zmian

- **„Ask Hermes AI”, Home, Pipeline, Sales Activities, Projects.** To angielskie nazwy wybrane przez właściciela produktu. Jeśli interfejs ma być w całości po polsku, wystarczy zmienić je w jednym miejscu: w panelu bocznym.
- **Powód przegranej „Cisza / brak decyzji”.** To wartość zapisana w danych i statystykach. Zmiana nazwy rozbiłaby historię powodów na dwie pozycje.
- **Fazy i szablony zapisane przez użytkownika.** Nowe nazwy domyślne („Start”, „Follow-up po ofercie”) dostają nowi użytkownicy i świeże przykładowe dane. Istniejących ustawień nie nadpisujemy.
- **Wielokropek w długich nazwach na listach i kartach.** Pełna nazwa jest na karcie rekordu i w podpowiedzi.
