# Projekty i Zadania

Specyfikacja dwóch modułów z wersji 0.11. Hermes prowadzi teraz klienta przez trzy procesy, a zadania z całej firmy są w jednym miejscu.

```
Pozyskanie (Leady) ──konwersja──▶ Sprzedaż (Szanse) ──wygrana──▶ Delivery (Projekty)
        │                              │                               │
        └────────── następne kroki i zadania ──▶ Zadania (kolejka) ◀───┘
```

## Projekty

Wzór: Projekty w Pipedrive. Projekt to realizacja tego, co klient kupił: wdrożenie, dostawa, usługa.

### Skąd się biorą

- **Z wygranej szansy.** Po oznaczeniu szansy jako wygranej Hermes proponuje „Rozpocznij projekt”. Projekt dziedziczy firmę, kontakty, wartość, opiekuna i nazwę, a szansa i projekt są ze sobą powiązane (`deal.projectId` ↔ `project.dealId`).
- **Ręcznie**, z listy projektów, tablicy albo panelu firmy.

### Tablica (kanban)

- Kolumny to **fazy realizacji**. Domyślnie: Start, Planowanie, Realizacja, Odbiór. Na końcu stała kolumna **Zakończone**.
- Przeciągnięcie karty do innej fazy zapisuje zmianę w historii i pyta o następny krok, tak jak w lejku szans. Upuszczenie na „Zakończone” zamyka projekt.
- **Tablica jest edytowalna** tak samo jak lejek: w Profilu i ustawieniach, w zakładce Tablica projektów, zmieniasz nazwy faz, kolor, podpowiedź kroku i kolejność, dodajesz i usuwasz fazy (projekty z usuniętej fazy przechodzą do sąsiedniej). Fazę można też dodać przyciskiem „Dodaj fazę” na samej tablicy.
- Karta pokazuje: firmę, nazwę, kondycję, postęp zadań (np. 3 z 5), następny krok i termin końca.
- Filtry: opiekun, pokaż anulowane i wstrzymane.

### Pola projektu

| Pole | Opis |
| --- | --- |
| `name`, `company`, `contacts[]` | Nazwa, firma i osoby, jak w szansie |
| `phase`, `phaseAt` | Faza z ustawień tablicy i data wejścia do niej |
| `status` | Aktywny, Wstrzymany, Zakończony, Anulowany |
| `health` | Kondycja: Na torze, Zagrożony, Opóźniony |
| `value` | Budżet projektu |
| `start`, `end` | Start i planowany koniec; po terminie karta jest oznaczona |
| `owner` | Opiekun (kierownik projektu) |
| `nextStep`, `nextDate` | Następny krok, jak w leadach i szansach |
| `dealId`, `closedAt` | Szansa źródłowa i data zamknięcia |

### Karta projektu

Ten sam układ co karta szansy: pasek faz, kluczowe liczby (budżet, postęp zadań, termin, kondycja, opiekun), następny krok, **lista zadań projektu z postępem**, kontakty, firma, szczegóły, powiązana szansa i oś czasu.

## Zadania

Wzór: zadania i kolejki w HubSpocie oraz szybkie dodawanie i priorytety z Todoista.

### Co jest zadaniem

Moduł zbiera w jednym miejscu dwa źródła:

1. **Zadania** (`db.task`): dowolna liczba na rekord, z typem, priorytetem, terminem, godziną, osobą odpowiedzialną i powtarzaniem.
2. **Następne kroki** otwartych leadów, szans i projektów. Pokazują się jako zadania z etykietą „Następny krok”. Zamknięcie takiego zadania otwiera znane okno „Co dalej?”, więc zasada „każdy klient ma następny krok” nadal obowiązuje.

### Pola zadania

| Pole | Opis |
| --- | --- |
| `title` | Treść |
| `type` | Do zrobienia, Telefon, Email, Spotkanie |
| `priority` | 1 Pilny, 2 Wysoki, 3 Średni, 4 Brak (jak p1–p4 w Todoist) |
| `due`, `time` | Termin i opcjonalna godzina |
| `owner` | Osoba odpowiedzialna |
| `obj`, `rid` | Powiązany rekord: lead, szansa, projekt, firma albo kontakt |
| `notes` | Notatka |
| `recur` | Powtarzanie: codziennie, co tydzień, co miesiąc |
| `done`, `doneAt` | Wykonanie |

### Widok Zadania

- **Szybkie dodawanie** w stylu Todoist: „Zadzwonić do Jana jutro 10:00 p1 #Meble” rozpoznaje termin (dziś, jutro, pojutrze, dni tygodnia, „za 3 dni”, 12.12), godzinę, priorytet `p1`–`p4`, typ (zadzwonić, mail, spotkanie) i rekord po `#nazwa`. Podgląd rozpoznanych pól pojawia się pod polem.
- **Widoki:** Na dziś (dziś i zaległe), Po terminie, Nadchodzące, Wszystkie otwarte, Zakończone.
- **Filtry:** typ zadania, osoba odpowiedzialna, źródło (zadania i/lub następne kroki).
- Lista pogrupowana według terminu: Po terminie, Dziś, Jutro, Ten tydzień, Później, Bez terminu. Kółko w kolorze priorytetu zamyka zadanie, klik w wiersz otwiera edycję, chip rekordu otwiera rekord.

### Kolejka (jak „Start tasks” w HubSpocie)

„Rozpocznij kolejkę” bierze zadania z bieżącego widoku i prowadzi przez nie po kolei:

- po lewej zadanie: treść, typ, priorytet, termin, notatka;
- po prawej kontekst rekordu: firma, kontakty z telefonem i mailem, następny krok, ostatnia aktywność i pole do szybkiego zapisu rozmowy, maila lub notatki w historii rekordu;
- akcje: **Zrobione i dalej**, **Przełóż** (jutro, za 3 dni, za tydzień), **Pomiń**, **Zakończ kolejkę**;
- pasek postępu „Zadanie 2 z 7” i podsumowanie na końcu (zrobione, przełożone, pominięte).

### Integracje z resztą Hermesa

- Lista „Na dziś” na ekranie Home pokazuje zadania na dziś i zaległe obok następnych kroków.
- Karta leada, szansy i projektu oraz panel firmy i kontaktu mają sekcję „Zadania” z dodawaniem.
- Zamknięte zadanie zapisuje się w historii powiązanego rekordu („Zrobione”).
- Zadanie powtarzalne po zamknięciu tworzy kolejne z nowym terminem.
- Menu pokazuje liczbę zadań na dziś i zaległych.

## Zapis i serwer

- Nowe kolekcje `db.project` i `db.task`, nowe ustawienie `settings.phases`. Starsze kopie i dane wczytują się bez zmian, brakujące pola uzupełnia `migrateDb()`.
- Serwer przyjmuje typy `project` i `task`. Widoczność „tylko swoje” obejmuje projekty (po opiekunie) i zadania (po osobie odpowiedzialnej i rekordzie, którego dotyczą). Fazy projektów są ustawieniem firmy.

## Poza zakresem tej wersji

Podzadania, przypomnienia push i mailowe, szablony projektów, wykres Gantta, własne kolejki zapisane przez użytkownika oraz moduł Projekty w Analityce. To kandydaci do kolejnych iteracji.

---

# Wersja 0.12: nawyki sprzedażowe i firma usługowa

## Zadania jak w Pipedrive i HubSpocie

### Dodawanie (wzór: „Schedule an activity” w Pipedrive)

- Duże kafle typu: Telefon, Email, Spotkanie, Do zrobienia. Wybór typu podpowiada tytuł z imieniem kontaktu, np. „Telefon: Jan Dąb”.
- Termin jednym kliknięciem: Dziś, Jutro, Za 3 dni robocze, Pon. przyszłego tygodnia; godzina z gotowych slotów (9:00, 11:00, 14:00, 16:00) i czas trwania przy spotkaniach.
- Pole „Dotyczy” z wyszukiwaniem po leadach, szansach, projektach, firmach i kontaktach.
- „Już zrobione”: zapisuje działanie od razu w historii (logowanie rozmowy po fakcie).

### Zamykanie zadania (pętla follow-up)

- Klik w kółko zamyka zadanie natychmiast, jak w HubSpocie.
- Gdy rekord zostałby **bez zaplanowanego działania** (brak otwartych zadań i przyszłego kroku), Hermes od razu otwiera okno **„Zrobione. Co dalej?”** jak Pipedrive: wynik rozmowy, notatka, czas pracy (projekty) i kolejne zadanie z podpowiedzią terminu. Można je świadomie pominąć.
- W pozostałych przypadkach powiadomienie ma przycisk „Dodaj wynik i follow-up”.
- Wynik rozmowy i notatka trafiają do historii rekordu jako telefon, email albo spotkanie z wynikiem, a nie tylko „Zrobione”.

### Nawyki

- **Dzienny cel** (domyślnie 5 zamkniętych zadań i kroków, ustawiany w Profilu i ustawieniach) z postępem na ekranie Home i w Zadaniach.
- **Seria**: liczba kolejnych dni roboczych z osiągniętym celem.
- **Czysta lista**: komunikat, gdy wszystko na dziś jest zrobione.
- **Tydzień** w stylu kalendarza aktywności Pipedrive: 7 dni z liczbą zadań, klik filtruje listę do dnia.
- Szybkie przekładanie w wierszu: Jutro, +3 dni, Poniedziałek.

### Kolejka

- Skróty: `D` zrobione i dalej, `S` pomiń, `1` / `3` / `7` przełóż o tyle dni, `Esc` zakończ.
- Wynik rozmowy przy telefonach i notatka zapisują się w historii przy „Zrobione i dalej”.
- Przy projektach można dopisać przepracowany czas.

## Projekty dla firmy usługowej: wdrożenia i abonament (MRR)

Typowy klient: szansa sprzedaży z opłatą wdrożeniową i abonamentem → wdrożenie → uruchomienie abonamentu → odnowienia.

### Dwa rodzaje projektów

| Rodzaj | Do czego | Kluczowe pola |
| --- | --- | --- |
| **Wdrożenie** | Jednorazowa realizacja z fazami na tablicy | Opłata wdrożeniowa, budżet godzin, start, planowane uruchomienie |
| **Abonament** | Usługa cykliczna (opieka, licencja, retainer) | MRR, pakiet, start rozliczeń, okres umowy, data odnowienia, godziny w pakiecie miesięcznym |

- Szansa ma pola **Opłata wdrożeniowa** (`value`) i **Abonament miesięczny** (`mrr`).
- „Rozpocznij projekt” z wygranej szansy tworzy wdrożenie. Zakończenie wdrożenia proponuje **„Uruchom abonament”** z MRR z szansy.
- Abonament można też dodać bez wdrożenia.

### Czas pracy

- „Zaloguj czas” na karcie projektu (godziny i opis) zapisuje wpis w historii.
- Wdrożenie: godziny wykorzystane z budżetu i porównanie z postępem zadań (ostrzeżenie, gdy budżet godzin pali się szybciej niż postęp).
- Abonament: godziny wykorzystane w bieżącym miesiącu z pakietu.

### Widok Abonamenty

- Wskaźniki: MRR, ARR, liczba klientów, średni MRR na klienta, nowy MRR, ekspansja, utracony MRR i zmiana netto w tym miesiącu.
- Wykres MRR z 6 miesięcy, odnowienia w ciągu 60 dni, klienci zagrożeni (kondycja albo brak kontaktu od 45 dni).
- Tabela abonamentów.

### Odnowienia

- 30 dni przed datą odnowienia abonament pojawia się w Zadaniach jako zadanie „Odnowienie”.
- Okno odnowienia: przedłuż o okres umowy, zmień MRR (upsell lub downsell) albo zakończ z powodem (rezygnacja). Każda zmiana MRR trafia do historii MRR, z której liczą się wskaźniki.

### Moduł Analityki

„MRR i abonamenty” (do dodania w trybie edycji układu): MRR, zmiana netto i wykres 6 miesięcy.

---

# Wersja 0.30: zadania wzorem Todoist

Szczegóły i uzasadnienie: [raport](raporty/zadania-wzorem-todoist-0.30.md).

- **Kolory terminów:** po terminie czerwony, dziś zielony, jutro bursztynowy, 2 do 6 dni fioletowy z nazwą dnia, dalej szary (`dueTone`, `dueText`).
- **Przełóż wszystkie** w nagłówku „Po terminie” (`moveTasks`, akcja `task-move-late`), z Cofnij. Zaległe zadanie ma w wierszu przycisk „Dziś”.
- **Klawisz Q** otwiera okno szybkiego dodawania (`openQuickAdd`). Na karcie rekordu i w panelu zadanie trafia do otwartego rekordu.
- **Klikalne rozpoznanie:** klik w element podglądu dopisuje go do `form.dataset.ignore`, a `parseQuick(raw, { ignore })` zostawia go w treści.
- **Parser:** rano, w południe, po południu, wieczorem, za N h, w przyszłym tygodniu, przyszły {dzień}, w weekend, koniec miesiąca, bez terminu.
- **Powtarzanie:** nowe wartości `recur`: `workdays` i `biweekly`; „co poniedziałek” daje `weekly` z terminem w najbliższy poniedziałek.
- **Przeciąganie** wiersza zadania na dzień w pasku tygodnia zmienia termin.

## 0.30.1: po przeglądzie CTO i UX

- Wyróżnienie w polu: `quickMarks(input, hits)` rysuje warstwę `.tq-hl` pod przezroczystym polem (`.tq-in`); każde trafienie parsera ma trzeci element `raw` z dosłownym fragmentem.
- Termin w linii pod tytułem (`.tdue-m`); przyciski przełożenia leżą nad wierszem.
- Gesty na telefonie na liście Zadań: w prawo zrobione, w lewo pierwszy przycisk przełożenia (Dziś dla zaległych, Jutro dla pozostałych).
- Home: „Wszystkie na dziś” w sekcji Zaległe (akcja `home-move-late`).

---

# Wersja 0.31: kolejka na kartach rekordów (HubSpot)

„Rozpocznij kolejkę” działa jak „Start tasks” w HubSpocie: Hermes przechodzi ekran po ekranie przez karty rekordów, których dotyczą zadania.

- **Gdzie pokazuje zadanie:** `queueShow()` ustawia ekran według bieżącego zadania. Lead, szansa i projekt (`REC_OBJS`) otwierają kartę (`state.page = 'record'`); pozostałe zadania zostają na ekranie kolejki w Zadaniach (`renderQueue`).
- **Pasek kolejki** (`queueBar()`, klasa `.qbar`) jest pierwszym elementem karty i przykleja się pod górnym paskiem; po przewinięciu dostaje klasę `.stuck` i chowa notatkę oraz podgląd następnego zadania.
- **Akcje i skróty:** `D` lub Enter zrobione i dalej, `S` pomiń, `1` / `3` / `7` przełóż, `←` poprzednie (`queuePrev`), `Esc` zakończ (`queueExit`). Skróty działają tylko na karcie bieżącego zadania; na innej karcie Enter wraca do zadania (`queueBack`).
- **Liczniki:** `q.res` pamięta wynik każdego zadania (done, moved, skipped), więc „Poprzednie” cofa licznik, a zadanie zamknięte poza paskiem dolicza się przy „Dalej”.
- **Wyróżnienie:** bieżące zadanie na karcie ma klasę `.q-cur` (wiersz zadania albo blok „Następny krok”).
- Testy: `tests/kolejka-hubspot-0.31.test.js`.
