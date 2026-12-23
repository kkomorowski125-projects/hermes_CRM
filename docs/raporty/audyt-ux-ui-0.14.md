# Audyt UX/UI i design system · Hermes CRM 0.13 → 0.14

Data: 29 listopada 2026. Zakres: wszystkie ekrany `index.html` (Pulpit, Zadania i kolejka, Lejek: leady, szanse, wdrożenia, karty rekordów, panel firmy i kontaktu, listy, Abonamenty, Analityka, Ustawienia, okna dialogowe, wyszukiwarka) na szerokościach 1440, 900 i 390 px.

## 1. Executive summary

Hermes ma dojrzałą logikę produktu: zasadę „każdy klient ma następny krok”, cofanie prawie każdej operacji, kolejkę zadań, skróty klawiszowe i spójny język. Największe problemy nie leżą w przepływach, tylko w warstwie wizualnej i responsywnej:

1. **Na telefonie i wąskim tablecie strona wychodzi poza ekran** (szerokość dokumentu 551–632 px przy oknie 500 px). Akcje w górnym pasku i przełączniki widoków są ucięte. **P0.**
2. **Kontrast tekstu pomocniczego jest za niski**: kolor `--faint` ma 3,62:1, a tekst ostrzeżeń w kolorze bursztynowym 3,29:1. Wymagane jest 4,5:1, a dotyczy to dat, etykiet, podpisów i nagłówków tabel w rozmiarze 11–12 px. **P0.**
3. **Dług design systemu.** W CSS jest 194 kolorów hex, 51 wartości rgba, 56 różnych cieni, 31 gradientów, 25 promieni zaokrągleń i 16 rozmiarów fontu. Dwie nakładające się warstwy motywu (pierwotna ciemna i późniejsza „iris”) plus lokalne wyjątki z kolejnych wersji powodują, że ten sam komponent wygląda różnie w różnych miejscach. **P1.**
4. **Szum wizualny** stoi w sprzeczności z kierunkiem „light, minimal”: siatka w tle obszaru roboczego, gradientowe awatary, gradientowa ramka przycisku AI, gradienty w wykresach, uniesienie kart przy najechaniu i siedem odmian etykiet. **P1.**

W tej iteracji wdrożyłem: centralne tokeny (kolor, typografia, odstępy, promienie, cienie, wysokości kontrolek), ujednolicone komponenty, poprawki kontrastu i focusu, responsywny górny pasek i przełączniki, panel skrótów klawiszowych (`?`) oraz możliwość zwinięcia listy „Zacznij tutaj”. Logiki biznesowej i przepływów nie zmieniałem.

## 2. Discovery: produkt i kontekst

| Obszar | Ustalenia |
| --- | --- |
| Problem | Founder lub mały zespół sprzedaży B2B gubi klientów między leadem, szansą i delivery. Hermes pilnuje następnego kroku, zbiera zadania i pokazuje przychód (także MRR). |
| Użytkownicy | Founder, który sam sprzedaje, handlowiec, account manager, kierownik projektu w firmie usługowej. Praca codzienna, wiele krótkich sesji. |
| Kluczowe zadania (codziennie) | Przejście przez „Na dziś” i kolejkę, zapis rozmowy, ustalenie kroku, przeciągnięcie szansy w lejku, dodanie leada. |
| Kluczowe zadania (co tydzień/miesiąc) | Przegląd lejka i analityki, odnowienia abonamentów, rozliczenie godzin. |
| Najważniejsze informacje | Co zrobić teraz, co zalega, ile jest w lejku, który klient wymaga uwagi. |
| Technologia | Jeden plik `index.html`, czysty JavaScript, renderowanie z template stringów, delegacja zdarzeń przez `data-act`, CSS w jednym bloku `<style>`, zmienne CSS tylko częściowo. Bez frameworka i bibliotek UI. Serwer Fastify bez wpływu na UI. |
| Ograniczenia | Brak kroku budowania, więc design system to warstwa zmiennych CSS i klas. Testy jsdom sprawdzają DOM i teksty, nie CSS. |

**Mapa nawigacji:** Praca (Pulpit, Zadania, Lejek: Leady/Szanse/Projekty), Obiekty (Leady, Szanse, Projekty, Abonamenty, Firmy, Kontakty), Wgląd (Analityka, Ustawienia). Do tego globalnie: wyszukiwarka `⌘K`, Hermes AI `⌘J`, dodawanie głosem `V`, okna dialogowe, panel firmy i kontaktu, karta pełnoekranowa leada, szansy i projektu.

## 3. Integralność badań

Nie miałem dostępu do użytkowników, analityki ani nagrań sesji. Rozróżniam:

- **Potwierdzone w interfejsie**: zmierzone (szerokość dokumentu, kontrast, liczba wartości w CSS) albo widoczne na zrzutach.
- **Heurystyki**: wnioski z zasad Nielsena i WCAG.
- **Hipotezy do walidacji**: oznaczone „H”. Wymagają testów z użytkownikami albo danych z użycia.

## 4. Heuristic evaluation (Nielsen)

| # | Heurystyka | Ocena | Obserwacje |
| --- | --- | --- | --- |
| 1 | Widoczność stanu systemu | Dobra | Powiadomienia po każdej akcji, stan synchronizacji w menu, liczniki. Brak: wskazania, że lejek przewija się w poziomie (ostatnia kolumna ucięta bez sygnału). |
| 2 | Zgodność ze światem | Dobra | Język sprzedaży po polsku, waluty, telefony z kierunkowym. Etykieta „Lejek” obejmuje też tablicę wdrożeń, która lejkiem nie jest (H). |
| 3 | Kontrola i swoboda | Bardzo dobra | „Cofnij” przy usuwaniu, zmianach etapu i zamknięciach. Świadomie zablokowane okno „Co dalej?” (zasada produktu) ma krzyżyk „pomiń”. |
| 4 | Spójność i standardy | Słaba | 6 wysokości przycisków (26–42 px), 7 odmian etykiet, 25 promieni, różne cienie kart. Natywne selecty obok stylowanych. |
| 5 | Zapobieganie błędom | Dobra | Walidacja formularzy, potwierdzenie dwuklikiem przy usuwaniu etapów i czyszczeniu danych, wykrywanie duplikatów. |
| 6 | Rozpoznawanie zamiast pamiętania | Średnia | Składnia szybkiego dodawania jest opisana pod polem. Skróty klawiszowe są rozproszone po interfejsie i nie ma ich jednej listy. |
| 7 | Elastyczność i efektywność | Dobra | Skróty, kolejka, szybkie dodawanie, przeciąganie. Brak panelu skrótów (Raycast, Linear). |
| 8 | Estetyka i minimalizm | Średnia | Siatka w tle, gradienty, uppercase z rozstrzeleniem w nagłówkach stron (dane w eyebrow są trudniejsze do czytania), duża lista „Zacznij tutaj” spycha KPI poniżej linii przewijania. |
| 9 | Rozpoznawanie i naprawa błędów | Dobra | Komunikaty błędów konkretne, po polsku, przy polu. |
| 10 | Pomoc i dokumentacja | Średnia | Dobra dokumentacja w `docs/`, w aplikacji tylko podpowiedzi kontekstowe. |

## 5. Ścieżki użytkownika i obciążenie poznawcze

- **Poranny przegląd (Pulpit → Zadania → kolejka):** ścieżka krótka i dobrze prowadzona. Dla nowego konta lista „Zacznij tutaj” (ok. 450 px) przesuwa KPI i „Na dziś” poniżej pierwszego ekranu, a ukryć da się ją dopiero po ukończeniu (heurystyka 8).
- **Zapis rozmowy na karcie szansy:** 2 kliknięcia i tekst, dobrze. Wynik rozmowy dostępny tylko przy typie „Telefon”, co jest poprawne.
- **Telefon (390 px):** ścieżka przerwana. Przycisk „Ask Hermes AI” i część przełączników są poza ekranem, a strona przewija się w poziomie (P0).
- **Obciążenie poznawcze:** nagłówki stron dublują liczby z kafelków poniżej (eyebrow „10 otwartych szans · 234 000 zł · ważona 113,6 tys.” i kafelki z tymi samymi danymi). Jest to akceptowalne jako podsumowanie, ale tekst wersalikami z rozstrzeleniem utrudnia czytanie liczb.

## 6. Raport problemów i priorytety

| # | Ekran / komponent | Kat. | Stan obecny | Problem | Wpływ | Rekomendacja | Prio | Wdrożenie |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Górny pasek, przełączniki `.seg`, ≤ 820 px | UX, A11y | Pasek akcji 388–411 px, grupy przełączników do 588 px | Strona przewija się w poziomie, akcje ucięte | Na telefonie nie da się wygodnie użyć aplikacji | Zawijanie paska, wyszukiwarka w osobnym wierszu, przycisk AI jako ikona, przewijane przełączniki | P0 | Wdrożone |
| 2 | Tekst pomocniczy (`--faint`) | A11y | #838693, 3,62:1 | Poniżej WCAG AA dla 11–12 px | Gorsza czytelność dat, etykiet, nagłówków tabel | Kolor 5,08:1 (#6B6E7A) | P0 | Wdrożone |
| 3 | Tekst ostrzeżeń (bursztyn) | A11y | #B98419, 3,29:1 | Poniżej AA | Ostrzeżenia trudne do odczytania | Token `--warning-text` 5,93:1 (#8A5A00) | P0 | Wdrożone |
| 4 | Placeholdery | A11y | #8A8D99, 3,3:1 | Słaby kontrast podpowiedzi | Trudniej zrozumieć oczekiwany format | #767985 | P2 | Wdrożone |
| 5 | Cały CSS | DS | 194 kolorów, 56 cieni, 31 gradientów, 25 promieni, 16 rozmiarów fontu | Brak jednego źródła prawdy | Niespójność, trudne zmiany | Tokeny i warstwa komponentów na końcu arkusza, stare zmienne zmapowane na tokeny | P1 | Wdrożone (warstwa nadrzędna) |
| 6 | Tło obszaru roboczego | UI | Siatka 1 px | Szum wizualny | Rozprasza, obniża kontrast kart | Neutralne tło bez wzoru | P1 | Wdrożone |
| 7 | Awatary, przycisk AI, wykresy | UI | Gradienty | Dekoracja bez funkcji | Wygląd szablonu | Płaskie kolory z tokenów | P1 | Wdrożone |
| 8 | Przyciski | DS | Wysokości 26, 30, 32, 34, 36, 42 px | Niespójność | Hierarchia akcji mniej czytelna | Dwie wysokości: 36 px i 30 px (sm), wspólne stany | P1 | Wdrożone |
| 9 | Etykiety i statusy | DS | 7 odmian | Brak jednego wzorca | Szum | Jeden kształt (22 px, promień 6 px), kolory semantyczne | P1 | Wdrożone |
| 10 | Karty kanbanu | UI | Uniesienie i cień przy najechaniu | Ruch bez funkcji | Niespokojny interfejs | Zmiana obramowania i delikatny cień, bez przesunięcia | P2 | Wdrożone |
| 11 | Nagłówek strony (eyebrow) | UI | Wersaliki z rozstrzeleniem, dane liczbowe | Gorsza czytelność liczb | Wolniejsze skanowanie | Zwykła pisownia, 13 px, kolor drugorzędny; tytuł 32 px | P2 | Wdrożone |
| 12 | Focus | A11y | Różne obrysy, część pól z `outline:0` | Niespójny lub słabo widoczny focus | Nawigacja klawiaturą | Jeden pierścień focusu (2 px w kolorze akcentu) i obwódka w polach | P1 | Wdrożone |
| 13 | Skróty klawiszowe | UX | Rozproszone podpowiedzi | Brak jednej listy | Mniejsza efektywność | Panel skrótów pod `?` | P2 | Wdrożone |
| 14 | Lista „Zacznij tutaj” | UX | Ukrywanie dopiero po ukończeniu | Zajmuje pierwszy ekran Pulpitu | KPI poniżej linii przewijania (H) | Przycisk „Zwiń” w każdym momencie | P2 | Wdrożone |
| 15 | Tablica w Lejku | IA | Etykieta „Lejek” obejmuje wdrożenia | Niezgodność nazwy z treścią (H) | Trudniej znaleźć wdrożenia | Zmiana na „Tablice” | P2 | Wdrożone w 0.15 |
| 16 | Kanban, ostatnia kolumna | UX | Kolumna ucięta bez sygnału | Ukryta treść | Można przeoczyć wygrane i zakończone | Cień krawędzi przewijania | P3 | Wdrożone |
| 17 | Animacje | A11y | Brak `prefers-reduced-motion` | Ruch dla osób wrażliwych | Komfort | Wyłączenie przejść przy ograniczonym ruchu | P3 | Wdrożone |
| 18 | Modale na telefonie | UX | Szerokość dopasowana do desktopu | Ryzyko ucięcia | Czytelność formularzy | Maks. szerokość ekranu minus 24 px, przewijanie treści | P2 | Wdrożone |
| 19 | Pasek boczny, liczniki | UI | Licznik przy każdej pozycji | Szum (H) | Mniejsza wartość sygnału „pilne” | Neutralne liczniki, kolor tylko dla zaległych zadań | P3 | Wdrożone |
| 20 | Pomoc w aplikacji | UX | Dokumentacja tylko w repozytorium | Brak pomocy w kontekście | Nowi użytkownicy | Link do przewodnika w panelu skrótów, docelowo centrum pomocy | P3 | Częściowo (panel) |

## 7. Design system: fundamenty

Tokeny są zdefiniowane w `:root` w warstwie „v0.14 design system” na końcu arkusza. Stare zmienne (`--ink`, `--mute`, `--faint`, `--line`, `--accent…`) wskazują teraz na tokeny, więc istniejące reguły korzystają z nowych wartości bez przepisywania.

| Grupa | Tokeny |
| --- | --- |
| Kolor: powierzchnie | `--bg` #F7F7F8, `--surface` #FFFFFF, `--surface-2` #FAFAFB, `--surface-3` #F2F2F4 |
| Kolor: obramowania | `--border` #E6E6EA, `--border-strong` #D2D3D9 |
| Kolor: tekst | `--text-1` #16171B, `--text-2` #4A4C56, `--text-3` #6B6E7A (5,08:1), `--placeholder` #767985 |
| Kolor: akcent | `--accent` #5B61B8, `--accent-hover` #4C52A6, `--accent-soft` #F1F2FB, `--accent-text` #3D4290 |
| Kolor: semantyka | success #2F7A55 / #EDF7F1, warning #8A5A00 / #FBF4E4, danger #B9442F / #FCEEEA, info = akcent |
| Typografia | DM Sans dla interfejsu, Space Grotesk tylko dla tytułów i dużych liczb. Skala 12, 13, 14, 16, 20, 24, 32 px. Wagi 400, 500, 600. Liczby tabelaryczne. |
| Odstępy | 4, 8, 12, 16, 20, 24, 32, 40 px (`--s-1` … `--s-10`) |
| Promienie | 6 px (etykiety, małe kontrolki), 8 px (przyciski, pola), 10 px (karty), 12 px (modale, obszar roboczy) |
| Cienie | `--shadow-1` (karty, prawie niewidoczny), `--shadow-pop` (menu, powiadomienia), `--shadow-modal`. Separatory zamiast cieni tam, gdzie się da. |
| Kontrolki | `--h-sm` 30 px, `--h-md` 36 px, `--h-lg` 40 px. Focus: 2 px w kolorze akcentu z odstępem 2 px. |

**Stany komponentów:** default, hover (obramowanie `--border-strong` albo tło `--surface-3`), focus-visible (pierścień), active (tło o ton ciemniejsze), disabled (40% krycia, kursor domyślny), error (obramowanie i tekst `--danger`), success (kolor `--success`). Stan ładowania istnieje tylko przy Hermes AI i synchronizacji, bez zmian.

## 8. Wdrożone zmiany w kodzie

Wszystkie zmiany są w `index.html` (CSS i drobny JavaScript). Logika danych, serwer i API pozostały bez zmian.

1. Warstwa tokenów i komponentów (CSS, na końcu `<style>`): tło, panele, karty, przyciski, pola, selecty, tabele, etykiety, segmenty, modale, powiadomienia, pasek boczny, kanban, awatary, wykresy, focus, reduced motion.
2. Responsywność ≤ 820 px i ≤ 480 px: zawijany górny pasek, wyszukiwarka w pełnej szerokości, przycisk AI jako ikona, przewijane w poziomie przełączniki, modale dopasowane do ekranu, obszar roboczy bez marginesów.
3. Panel skrótów klawiszowych (`?`): lista skrótów globalnych, kolejki i list.
4. „Zwiń” dla listy „Zacznij tutaj” (preferencja `onboardingCollapsed`, zapisywana jak inne preferencje).

## 9. Visual QA i testy

**Metoda:** headless Chrome ze zrzutami przed i po (1440, 900 i 500 px; 500 px to najmniejsza szerokość okna, jaką renderuje headless Chrome) oraz skrypt mierzący szerokość dokumentu i elementy wychodzące poza ekran.

| Sprawdzenie | Przed | Po |
| --- | --- | --- |
| Szerokość dokumentu przy oknie 500 px: Pulpit, Zadania, karta szansy | 551, 632, 567 px | 500, 500, 500 px |
| To samo dla Lejka, tablicy wdrożeń, list (kontakty, szanse, projekty), Abonamentów, Analityki, Ustawień, okna zadania, panelu firmy, wyszukiwarki, kolejki | nie mierzone | 500 px na wszystkich 15 ekranach |
| Kontrast tekstu pomocniczego | 3,62:1 | 5,08:1 |
| Kontrast tekstu ostrzeżeń | 3,29:1 | 5,93:1 |
| Placeholdery | 3,3:1 | ok. 4,5:1 |

**Znalezione i poprawione w trakcie QA:**
- Ukryte etykiety dla czytników ekranu (`.sr`) w ostatniej kolumnie tabel wychodziły poza kontener przewijania i rozpychały stronę do 1034 px. Kontenery przewijania dostały `position:relative`.
- Pole tytułu na karcie rekordu dostało niechcianą ramkę z nowej reguły pól. Ramka pojawia się teraz tylko przy najechaniu i focusie.

**Testy automatyczne:** frontend 324 z 324 (w tym nowy `tests/design-system.test.js`: panel skrótów, zwijanie listy, obecność tokenów, kontrast, ograniczony ruch), serwer 16 z 16, typecheck bez błędów.

**Nie wykonano:** testów z czytnikiem ekranu, na fizycznych telefonach i tabletach ani w Safari i Firefoksie. Wymagają one ręcznej weryfikacji.

**Ograniczenie techniczne:** nowa warstwa design systemu nadpisuje stare reguły zamiast je usuwać. Liczba unikalnych wartości w pliku nie spadła, ale wartości stosowane w komponentach pochodzą z tokenów. Usunięcie martwych reguł to rekomendacja nr 2.

## 10. Rekomendacje na kolejną iterację

1. Zmiana etykiety „Lejek” na „Tablice” albo osobne pozycje menu (po akceptacji).
2. Usunięcie starych, nadpisanych reguł CSS (pierwotny ciemny motyw) i scalenie stylów w jedną warstwę. Teraz działa warstwa nadrzędna, co jest bezpieczne, ale zostawia martwy kod.
3. Test użyteczności z 5 użytkownikami: poranny przegląd, zapis rozmowy w kolejce, start wdrożenia z szansy (walidacja hipotez H).
4. Tryb ciemny na tych samych tokenach.
5. Audyt z czytnikiem ekranu (VoiceOver, NVDA): kolejność focusu w modalach i komunikaty `aria-live`.
6. Centrum pomocy w aplikacji (podpowiedzi przy pierwszym użyciu kolejki i szybkiego dodawania).

## 11. Iteracja 0.15: co z rekomendacji wdrożono

| Rekomendacja | Status | Szczegóły |
| --- | --- | --- |
| 1. „Lejek” → „Tablice” | Wdrożone | Menu, wyszukiwarka, okruszki „wróć”. Nazwy widoków („Lejek szans”, „Lejek leadów”) bez zmian, bo to faktycznie lejki. |
| 2. Usunięcie martwego CSS | Wdrożone częściowo | Usunięto 485 deklaracji i 91 reguł, które później nadpisuje ten sam selektor (skrypt z dowodem: identyczne obliczone style 20 438 elementów na 22 ekranach w 1440 i 500 px). Zostały reguły nadpisywane przez inne selektory i ok. 300 kolorów wpisanych na sztywno w starszych warstwach. |
| 3. Test z 5 użytkownikami | Niewykonane | Wymaga udziału ludzi. |
| 4. Tryb ciemny | Niewykonane | Blokuje go ok. 300 kolorów wpisanych na sztywno poza tokenami. Najpierw trzeba je przenieść na tokeny, inaczej tryb ciemny miałby nieczytelne miejsca. |
| 5. Dostępność okien dialogowych | Wdrożone, bez testu z czytnikiem | Fokus do pierwszego pola, pułapka Tab, powrót fokusu, `aria-labelledby`. VoiceOver i NVDA nadal nie były użyte. |
| 6. Pomoc w aplikacji | Bez zmian | Kolejka i szybkie dodawanie już pokazują podpowiedzi przy polu. Centrum pomocy wymaga decyzji o treści i miejscu. |
| Nowe: animacje | Wdrożone | Osobny raport: [`animacje-0.16.md`](animacje-0.16.md). |
