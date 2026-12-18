# Zadania wzorem Todoist (0.30)

Data: 18 grudnia 2026. Zakres: logika i UX/UI zadań w Todoist oraz to, co z nich przenieść do Hermesa.

## Źródła

- https://www.todoist.com/pl i https://www.todoist.com/pl/features (widoki Dziś i Nadchodzące, filtry, minimalizm, szybkie dodawanie).
- Centrum pomocy Todoist: „Introduction to dates and time” (kolory terminów, przyciski „Reschedule”, wyrażenia typu „in the morning”, „next week”, „no date”) oraz „Use Task Quick Add” (klawisz Q, tokeny `p1`, `#projekt`, `@etykieta`, `{deadline}`, `!przypomnienie`, klikalne wyróżnienie rozpoznanej daty).
- Uwagi o zachowaniu przy odhaczaniu (kółko w kolorze priorytetu, Cofnij) pochodzą z mojej znajomości aplikacji, nie z tych stron.

## Najważniejsze zasady Todoist

1. **Zapis szybszy niż myśl.** Jedno pole i język naturalny zamiast formularza. Podgląd pokazuje, co zostało rozpoznane, a jeden klik cofa błędne rozpoznanie.
2. **Termin ma kolor.** Czerwony to po terminie, zielony dziś, bursztynowy jutro, fioletowy do tygodnia, dalej bez koloru. Listę czyta się bez czytania dat.
3. **Zaległe nie wiszą.** Sekcja „Overdue” ma przycisk „Reschedule” dla wszystkich naraz. Cel to pusta lista na koniec dnia (#TodoistZero).
4. **Nadchodzące to kalendarz.** Zadanie przeciąga się na inny dzień.
5. **Dodawanie z każdego miejsca.** Klawisz Q otwiera szybkie dodawanie nad bieżącym ekranem.
6. **Spokój.** Mało kolorów, jedna akcja na wierszu (kółko), reszta po najechaniu.

## Co Hermes już miał (od 0.11 do 0.12)

Szybkie dodawanie z językiem naturalnym, priorytety p1 do p4, kółko w kolorze priorytetu, grupy po terminie, przełożenie w wierszu, powtarzanie, Cofnij, dzienny cel i seria (odpowiednik Karmy), tydzień z liczbą zadań, kolejka.

## Co dodaje 0.30

| Mechanizm Todoist | W Hermesie |
| --- | --- |
| Kolory terminów | Po terminie czerwony, dziś zielony, jutro bursztynowy, 2 do 6 dni fioletowy z nazwą dnia („Piątek”), dalej szary. Pełna data w podpowiedzi. |
| Reschedule zaległych | Nagłówek „Po terminie”: „Przełóż wszystkie: Na dziś / Na jutro”, z Cofnij. Obejmuje też następne kroki i odnowienia. |
| Przełożenie zaległego | Przy zaległym zadaniu pierwszy przycisk to „Dziś” (zamiast „+3 dni”). |
| Klawisz Q | Okno szybkiego dodawania z każdego ekranu. Na karcie rekordu zadanie od razu do niego trafia. |
| Klikalne rozpoznanie | Klik w rozpoznany element (termin, godzina, priorytet, powtarzanie, rekord) zostawia go w treści jako zwykły tekst, np. „Wysłać raport jutro”. |
| Więcej języka naturalnego | `rano` 9:00, `w południe` 12:00, `po południu` 15:00, `wieczorem` 19:00, `za 2 h`, `w przyszłym tygodniu`, `przyszły piątek`, `w weekend`, `koniec miesiąca`, `bez terminu`. |
| Powtarzanie | `w dni robocze`, `co 2 tygodnie`, `co poniedziałek` / `w każdy piątek` (ustawia też termin). Nowe opcje w formularzu zadania. |
| Przeciąganie na dzień | Zadanie z listy przeciągasz na dzień w pasku tygodnia nad listą. |

## Czego celowo nie przeniosłem

- **Podzadania, sekcje, etykiety, filtry z zapytaniami.** CRM ma być lekki. Rolę projektu pełni rekord (`#nazwa`), a rolę filtrów widoki i typ zadania.
- **Przypomnienia push i deadline obok terminu.** Wymagają serwera powiadomień; w CRM handlowca termin i kolejka wystarczą.
- **Pełny kalendarz miesiąca w Nadchodzących.** Hermes ma osobny Kalendarz i pasek tygodnia.

## Kandydaci na kolejną iterację

- „Przełóż wszystkie” także w sekcji Zaległe na ekranie Home.
- Wyróżnienie rozpoznanych fragmentów kolorem bezpośrednio w polu (nakładka), jak w Todoist.
- Nawigacja po liście klawiszami (J/K, E jak edytuj).
