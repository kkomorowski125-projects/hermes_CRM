# Historia zmian

Format według [Keep a Changelog](https://keepachangelog.com/pl/1.1.0/). Wersje przed 1.0 to etapy prototypu.

## [0.16.0] · 1 grudnia 2026

### Dodane
- **Strefy „Wygrana” i „Przegrana” przy przeciąganiu szansy** (wzorem Pipedrive): gdy chwycisz otwartą kartę w lejku, na dole ekranu wysuwają się dwie strefy. Upuszczenie na „Wygrana” zamyka szansę ze świętowaniem, na „Przegrana” pyta o powód. Kolumna „Wygrana” nie musi być widoczna na ekranie.
- **Postęp, który widać:** po wygranej pasek celu miesiąca w menu rośnie od starej wartości, a procent odlicza się do nowej. Po zamknięciu zadania pierścień i pasek celu dnia domykają się płynnie, licznik „Zadania” w menu pulsuje, a seria dni (płomień) zapala się, gdy rośnie.
- **„+1” przy odhaczonym zadaniu** i po zamknięciu następnego kroku: mały znacznik unosi się nad zadaniem i znika (0,8 s).
- **Potwierdzenie dobrego nawyku:** zapisany następny krok jest krótko podświetlony na karcie w lejku i na karcie rekordu.
- **Powiadomienie o wygranej podaje postęp celu**, np. „61% celu na grudzień”, a po jego przekroczeniu „Cel na grudzień osiągnięty!” z dodatkowym, małym konfetti przy celu w menu.
- **Pasek etapów na karcie szansy** wypełnia się od lewej przy zmianie etapu i przy wygranej, baner wygranej łagodnie się pojawia.

### Zmienione
- Lżejsze świętowanie: mniej konfetti (wygrana 24 zamiast 34 elementów, cel dnia 16 zamiast 22, projekt, koniec kolejki i konwersja leada proporcjonalnie mniej).
- Konfetti wygranej startuje z widocznego miejsca (karta, pasek etapów albo strefa upuszczenia), a nie z karty przewiniętej poza ekran.
- Testy: `tests/animacje.test.js` ma 27 asercji (było 19).

## [0.15.0] · 29 listopada 2026

### Dodane
- **Animacje, które potwierdzają działanie:** odhaczenie zadania (kółko wypełnia się kolorem priorytetu, rysuje się ptaszek, tytuł zostaje przekreślony, wiersz przygasa), przejście do następnego zadania w kolejce, płynny pasek postępu kolejki, „lądowanie” karty po przeciągnięciu na tablicy.
- **Świętowanie sukcesów:** krótka animacja przy wygranej szansie (wzorem Pipedrive), zakończonym projekcie, konwersji leada, osiągniętym celu dnia, czystej liście i końcu kolejki. Powiadomienie o wygranej jest zielone.
- Przełącznik **„Świętowanie sukcesów”** w Ustawieniach → Ogólne (preferencja użytkownika, synchronizowana z serwerem).
- Okna dialogowe: fokus przechodzi do pierwszego pola, Tab nie wychodzi poza okno, po zamknięciu fokus wraca do przycisku, który je otworzył; okno ma nazwę z nagłówka (`aria-labelledby`).
- Raport: `docs/animacje.md`. Testy: `tests/animacje.test.js`.

### Zmienione
- Menu: „Lejek” → **„Tablice”** (sekcja obejmuje lejek leadów, lejek szans i tablicę projektów). Nazwy samych widoków („Lejek szans”, „Lejek leadów”) bez zmian.
- CSS: usunięto 485 deklaracji i 91 reguł nadpisanych później przez ten sam selektor (arkusz mniejszy o 12 KB). Obliczone style 20 438 elementów na 22 ekranach w 2 szerokościach są identyczne przed i po zmianie.
- Wszystkie animacje są wyłączone przy systemowym ograniczeniu ruchu; logika nigdy nie czeka na animację dłużej niż 0,42 s.

## [0.14.0] · 29 listopada 2026

### Dodane
- **Design system:** tokeny kolorów (powierzchnie, obramowania, tekst, akcent, semantyka), typografii, odstępów, promieni, cieni i wysokości kontrolek w jednej warstwie; stare zmienne wskazują na tokeny.
- **Panel skrótów klawiszowych** pod klawiszem `?` (wszystkie skróty w jednym miejscu), podpowiedź w wyszukiwarce.
- „Zwiń” dla listy „Zacznij tutaj” w każdym momencie.
- Raport audytu UX/UI: `docs/audyt-ux-ui.md`.
- Testy: `tests/design-system.test.js`.

### Zmienione
- Jaśniejszy, spokojniejszy interfejs: tło bez siatki, płaskie awatary, wykresy i przycisk AI bez gradientów, karty bez unoszenia, jeden kształt etykiet, dwie wysokości przycisków, spójne pola, tabele, przełączniki, modale i powiadomienia.
- Nagłówki stron: podsumowanie liczb zwykłą pisownią zamiast wersalików, mniejszy tytuł.
- Dostępność: kontrast tekstu pomocniczego 5,1:1 i ostrzeżeń 5,9:1 (WCAG AA), jeden pierścień focusu, obsługa `prefers-reduced-motion`.
- Responsywność: na telefonie i tablecie strona nie przewija się już w poziomie; górny pasek się zawija, wyszukiwarka zajmuje całą szerokość, przycisk AI jest ikoną, przełączniki przewijają się w poziomie, modale mieszczą się w ekranie.
- Lejek: łagodne wygaszenie prawej krawędzi sygnalizuje kolejne kolumny.

## [0.13.0] · 29 listopada 2026

### Dodane
- **Waluty:** PLN, EUR, GBP i USD. Lead, szansa i projekt mają pole „Waluta”, formularze mają wybór waluty obok kwoty, a konwersje (lead → szansa → wdrożenie → abonament) przenoszą walutę.
- **Waluta podstawowa i kursy** w Ustawieniach → Ogólne. Cel, lejek, prognoza, analityka i MRR są liczone w walucie podstawowej po kursach ustawionych ręcznie; karta rekordu w obcej walucie pokazuje przeliczenie, np. „≈ 8 925 zł (1 EUR = 4,25 PLN)”. Zmiana waluty podstawowej nie zmienia walut istniejących rekordów.
- **Numery telefonów z numerem kierunkowym:** zapis i wyświetlanie w formacie +48 531 349 225, rozpoznawanie +, 00 i 48, numery zagraniczne, domyślny numer kierunkowy w Ustawieniach, linki `tel:` z numerem kraju. Istniejące numery są przeliczane przy wczytaniu danych, import CSV i Hermes Voice też zapisują numery z kierunkowym.
- Testy: `tests/waluty-telefony.test.js` (31 przypadków).

### Zmienione
- **Format kwot:** grupy po trzy cyfry, grosze tylko gdy są, znak minus „−”, twarda spacja przed walutą. W kafelkach, kartach, tabelach i wskaźnikach liczba jest wyraźna, a symbol waluty mniejszy. Skróty „tys.” mają walutę, karta szansy pokazuje też MRR („+ 900 zł / mies.”).
- Import CSV rozpoznaje kolumnę „Waluta”.

## [0.12.0] · 29 listopada 2026

### Dodane
- **Nawyki sprzedażowe:** dzienny cel zadań (Ustawienia → Ogólne), pierścień postępu na Pulpicie i w Zadaniach, seria dni z osiągniętym celem, komunikat „Czysta lista” i „Cel dnia osiągnięty”.
- **Tydzień** w stylu kalendarza aktywności Pipedrive: 7 dni z liczbą zadań, klik filtruje listę do dnia.
- **Pętla follow-up** jak w Pipedrive: gdy po zamknięciu zadania rekord zostałby bez planu, Hermes otwiera „Zrobione. Co dalej?” z wynikiem rozmowy, notatką, czasem pracy i kolejnym działaniem. W pozostałych przypadkach powiadomienie ma przycisk „Wynik i follow-up”.
- Okno zamykania następnego kroku zapisuje wynik rozmowy i notatkę w historii; „Nie odebrał(a)” podpowiada ponowny telefon jutro.
- **Nowy formularz zadania:** kafle typu, tytuł z imieniem kontaktu, terminy jednym kliknięciem (dziś, jutro, za 3 dni robocze, poniedziałek), sloty godzin, czas trwania spotkania, wyszukiwanie rekordu, priorytety P1 do P4 i opcja „Już zrobione”.
- Szybkie przekładanie w wierszu zadania: Jutro, +3 dni, Poniedziałek.
- **Kolejka:** skróty D, S, 1, 3, 7 i Esc; wynik rozmowy, notatka i czas pracy zapisywane przy „Zrobione i dalej”; follow-up, gdy rekord zostaje bez planu.
- **Projekty dla firmy usługowej:** rodzaje Wdrożenie i Abonament. Wdrożenie: opłata wdrożeniowa, MRR po go-live, budżet godzin z ostrzeżeniem, gdy godziny palą się szybciej niż postęp. Abonament: MRR, pakiet, start rozliczeń, okres umowy, odnowienie, godziny w pakiecie miesięcznym.
- „Uruchom abonament” po zakończeniu wdrożenia (z MRR z szansy), szansa ma pole „Abonament miesięczny (MRR)”.
- **Logowanie czasu pracy** na projektach („Zaloguj czas”, w kolejce i w follow-upie), filtr „Czas pracy” na osi czasu.
- **Widok Abonamenty:** MRR, ARR, klienci, zmiana netto miesiąca (nowy, ekspansja, kontrakcja, churn), wykres MRR z 6 miesięcy, odnowienia w 60 dni, klienci do uwagi, tabela abonamentów.
- **Odnowienia:** zadanie 30 dni przed terminem, okno decyzji (przedłużenie, zmiana MRR, rezygnacja z powodem), historia MRR.
- Moduł Analityki „MRR i abonamenty”.
- Testy: `tests/uslugi-nawyki.test.js` (60 przypadków).

### Zmienione
- Tablica w Lejku pokazuje tylko wdrożenia; abonamenty mają własny widok.
- Lista projektów: kolumny Rodzaj, Etap i postęp, Przychód; filtry Wdrożenia i Abonamenty.
- Powiadomienia mogą mieć dwie akcje (np. „Wynik i follow-up” oraz „Cofnij”).
- Serwer zapisuje dzienny cel jako preferencję osoby.

## [0.11.0] · 28 listopada 2026

### Dodane
- **Projekty** (delivery, wzór: Pipedrive): tablica kanban z edytowalnymi fazami (Kick-off, Planowanie, Realizacja, Odbiór i własne), kolumna Zakończone, karta projektu z paskiem faz, budżetem, terminem, kondycją, postępem zadań i osią czasu, lista projektów z filtrami i statystykami.
- Start projektu z wygranej szansy: przycisk „Rozpocznij projekt” na karcie szansy i w powiadomieniu po wygranej. Projekt przejmuje firmę, kontakty, budżet i opiekuna, a szansa i projekt są powiązane.
- Ustawienia → Tablica projektów: nazwa, kolor, podpowiedź kroku, kolejność, dodawanie i usuwanie faz z przeniesieniem projektów. Fazę można też dodać z tablicy.
- **Zadania** (wzór: HubSpot i Todoist): jedno miejsce na zadania i następne kroki leadów, szans i projektów, widoki Na dziś, Po terminie, Nadchodzące, Wszystkie otwarte i Zakończone, filtry typu, źródła i osoby odpowiedzialnej.
- Kolejka zadań jak w HubSpocie: zadanie po zadaniu z kontekstem rekordu, telefonem i mailem kontaktu, zapisem rozmowy w historii, akcjami Zrobione i dalej, Przełóż, Pomiń oraz podsumowaniem.
- Szybkie dodawanie jak w Todoist: termin, godzina, priorytet p1 do p4, powtarzanie i rekord po `#nazwa` rozpoznawane z jednego zdania, z podglądem.
- Zadania na kartach leada, szansy i projektu oraz w panelu firmy i kontaktu; zadania na Pulpicie w „Na dziś”, licznik w menu, zadania i projekty w wyszukiwarce.
- Zadania cykliczne (codziennie, co tydzień, co miesiąc).
- Serwer: typy rekordów `project` i `task`, fazy jako ustawienie firmy, widoczność „tylko swoje” dla projektów i zadań, przekazanie projektów i zadań przy usunięciu osoby, zadania i projekty w eksporcie RODO.
- Testy: `tests/projekty-zadania.test.js` (91 przypadków) i test API projektów i zadań.

### Zmienione
- Lejek ma trzy widoki: Leady, Szanse i Projekty.
- Okno „Co dalej?” obsługuje projekty i pozwala zakończyć projekt.

## [0.10.0] · 30 października 2026

### Dodane
- Serwer w `server/` (Node.js 22, Fastify, TypeScript) z bazą PostgreSQL albo SQLite i migracjami.
- Konta: rejestracja firmy, logowanie, weryfikacja dwuetapowa TOTP, reset hasła, zmiana hasła, kilka firm na jednym koncie.
- Zespół: zaproszenia z linkiem, role administrator, handlowiec i podgląd, widoczność „tylko swoje”, cele i stanowiska, dziennik zmian.
- Tryb serwera w `index.html`: ekran logowania, synchronizacja zmian z serwerem i od innych osób, stan synchronizacji w menu, Ustawienia konta i zespołu.
- Hermes AI przez serwer: klucz Claude API tylko na serwerze, dzienny limit zapytań na firmę.
- RODO: pobranie i trwałe usunięcie danych osoby na karcie kontaktu.
- Dockerfile, `docker-compose.yml` z PostgreSQL, `.env.example`.
- Testy API i aplikacji w trybie serwera, CI na SQLite i PostgreSQL, budowanie obrazu Docker.

### Zmienione
- Identyfikatory rekordów zawierają losową część, żeby nie powtarzały się między osobami.

## [0.9.0] · 30 października 2026

### Dodane
- Pełna dokumentacja w `docs/`, zrzuty ekranu, testy w `tests/` uruchamiane przez `npm test`, CI w GitHub Actions, szablony zgłoszeń i PR.
- Hermes Voice: dodawanie firmy, kontaktu, leada i szansy głosem, także wszystko naraz, z podglądem przed zapisem i dopracowaniem pól przez Claude.
- Dyktowanie w notatkach, formularzach dodawania i polu Hermes AI.

### Zmienione
- Mikrofon jest częścią przycisku dodawania w górnym pasku i na listach zamiast osobnego przycisku.

## [0.8.0] · 30 października 2026

### Dodane
- Profile handlowców z rolą i celem, opiekun w formularzach, filtry opiekuna w lejku, listach i analityce.
- Edytowalne etapy lejka: nazwa, prawdopodobieństwo, podpowiedź kroku, dodawanie, usuwanie z przeniesieniem szans, kolejność.
- Prosty lejek leadów z przeciąganiem i konwersją z kanbana.
- Analityka na siatce modułów: przeciąganie, szerokość, dodawanie i usuwanie, trzy nowe moduły.
- Wyszukiwarka z grupowanymi wynikami, podświetleniem, zakresami, klawiaturą i szukaniem w historii.

### Zmienione
- Teksty bez myślników i półpauz; automatyczne twarde spacje i łamanie bez wdów i sierot.

## [0.7.0] · 30 października 2026

### Dodane
- Okresy w analityce: dzień, tydzień, miesiąc, kwartał, rok, z nawigacją i porównaniem z poprzednim okresem.
- Pasek aktywności handlowej i wykres „Wygrane i prognoza”.

## [0.6.0] · 30 października 2026

### Dodane
- Osobne obiekty lead i szansa, konwersja z checklistą ICP, odrzucenie z powodem.
- Pełnoekranowe karty leada i szansy z paskiem etapów, powiązaniami wielu kontaktów i osią czasu.
- Pominięcie następnego kroku krzyżykiem; mechanizm kroków także dla leadów.
- Filtry i sortowanie list, prognoza ważona, czas reakcji na nowe leady, ostatnio otwierane w wyszukiwarce.
- Migracja danych z wersji 2.

## [0.5.0] · 30 października 2026

### Dodane
- Pusta wersja startowa z listą „Zacznij tutaj” i danymi demo na żądanie.

### Zmienione
- Spokojna paleta iris zamiast limonki, ciepłe, wyśrodkowane monogramy.

## [0.4.0] · 30 października 2026

### Dodane
- Wymuszanie następnego kroku po zamknięciu zadania i zmianie etapu.
- Ask Hermes AI: tryb lokalny i połączenie z Claude API.

## [0.3.0] · 30 października 2026

### Dodane
- Następne kroki, historia kontaktów, zapis danych w przeglądarce, kopia zapasowa, cofanie operacji.

## [0.1.0] · 30 października 2026

### Dodane
- Pierwszy klikalny prototyp: firmy, kontakty, leady, szanse, lejek, import i eksport CSV, analityka.
