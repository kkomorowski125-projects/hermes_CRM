# Animacje i mikrointerakcje · Hermes CRM 0.16

Data: 29 listopada 2026, iteracja 0.16: 1 grudnia 2026. Zakres: momenty, w których użytkownik kończy pracę (zadanie, krok, kolejka) albo odnosi sukces (wygrana, zakończony projekt, cel dnia).

## 1. Podsumowanie

Hermes 0.14 potwierdzał każdą akcję tylko powiadomieniem. Odhaczone zadanie znikało z listy w jednej klatce, wygrana szansa wyglądała tak samo jak każda inna zmiana etapu, a w kolejce następne zadanie podmieniało się bez przejścia. W 0.15 doszły krótkie animacje, które potwierdzają działanie, oraz powściągliwe świętowanie sukcesów, które można wyłączyć.

Zasada: **ruch tłumaczy, co się stało, a nie dekoruje.** Animacja nie blokuje pracy (logika czeka najwyżej 0,42 s) i znika przy systemowym ograniczeniu ruchu.

## 2. Jak robią to Pipedrive i HubSpot

| Produkt | Co ustaliłem | Źródło | Pewność |
| --- | --- | --- | --- |
| Pipedrive | Po wygraniu szansy odtwarza krótką animację świętowania. Użytkownicy opisują sportowe motywy (strike w kręglach, trafiony putt). | [Społeczność Pipedrive, wątek „WIN Celebration”](https://community.pipedrive.com/discussion/13388/win-celebration) (z wyników wyszukiwania; sama strona przekierowuje, więc nie przeczytałem całości) | Średnia |
| Pipedrive | Animację można wyłączyć w preferencjach osobistych (sekcja interfejsu). | [Marks Group, 2021](https://www.marksgroup.net/blog/pipedrive-disable-the-animation-after-you-win-a-deal/) | Średnia: wpis z 2021 r., menu mogło się zmienić |
| Pipedrive | Osobno od animacji po wygranej może pojawić się okno zaplanowania działania (follow-up), które też da się wyłączyć. | [Pipedrive: pop-up po wygranej](https://community.pipedrive.com/discussion/14467/new-activity-pop-up-after-the-deal-is-won), [Pipedrive Support](https://support.pipedrive.com/uk/article/how-can-i-disable-the-follow-up-activity-pop-up) | Średnia |
| HubSpot | Zadanie zamyka się kliknięciem ikony „complete” obok tytułu; w widoku można zaznaczyć wiele naraz albo przejść przez zadania po kolei („Start [x] tasks”, potem „Complete” albo strzałka do następnego). Dokumentacja nie wspomina o animacji ani świętowaniu. | [HubSpot Knowledge Base: Complete tasks](https://knowledge.hubspot.com/tasks/complete-tasks) | Wysoka (dokumentacja) |
| HubSpot | Jeden użytkownik pisze, że HubSpot i Trello pokazują konfetti przy zamknięciu. Nie znalazłem potwierdzenia w oficjalnych źródłach. | [ClickUp Feedback](https://feedback.clickup.com/feature-requests/p/confetti-when-marking-something-complete) | Niska, niepotwierdzone |
| HubSpot, Pipedrive | Świętowanie wygranych zespoły często dokładają same, przez Slacka i GIF-y (Zapier, marketplace HubSpot), a nie w samym CRM. | [Zapier](https://zapier.com/templates/details/763e6ab6f5b9534d81c36a3f7f9216ef502791968ff273314b2c537ab5a1f3ec), [HubSpot Marketplace](https://ecosystem.hubspot.com/marketplace/listing/send-slack-notification) | Wysoka |

**Wnioski dla Hermesa:**
1. Świętowanie wygranej to sprawdzony wzorzec w CRM sprzedażowym (Pipedrive), ale musi dać się wyłączyć.
2. Zamykanie zadań ma być natychmiastowe, bez dodatkowego kroku (HubSpot), a animacja nie może spowalniać pracy w kolejce.
3. Ruch nie powinien konkurować z oknem „Co dalej?”: najpierw krótkie potwierdzenie, potem planowanie następnego kroku.

Czego nie zrobiłem: nie testowałem Pipedrive ani HubSpota na koncie, więc nie znam dokładnego czasu trwania, krzywych ani wyglądu ich animacji. Opieram się na dokumentacji i relacjach użytkowników.

## 3. Audyt: stan przed zmianą (0.14)

| # | Moment | Stan w 0.14 | Problem | Prio |
| --- | --- | --- | --- | --- |
| A1 | Odhaczenie zadania (lista, Pulpit, karta rekordu) | Wiersz znika w tej samej klatce, informacja tylko w powiadomieniu | Brak potwierdzenia w miejscu kliknięcia; użytkownik szuka wzrokiem, co się stało | P1 |
| A2 | Wygrana szansa | Takie samo powiadomienie jak przy innych zmianach | Najważniejszy moment w lejku nie różni się od rutynowej zmiany | P1 |
| A3 | Kolejka: „Zrobione i dalej”, „Pomiń” | Treść podmienia się bez przejścia, pasek postępu skacze | Trudno zauważyć, że to już kolejne zadanie | P2 |
| A4 | Przeciągnięcie karty na tablicy | Karta pojawia się w nowej kolumnie bez sygnału | Na szerokiej tablicy łatwo stracić kartę z oczu | P2 |
| A5 | Cel dnia, czysta lista, koniec kolejki | Tylko tekst w powiadomieniu | Słabe wzmocnienie nawyku, który Hermes celowo buduje | P2 |
| A6 | Ograniczony ruch | Globalnie skrócone animacje (0.14) | Bez zmian, warunek dla wszystkich nowych animacji | – |

## 4. Specyfikacja ruchu

Tokeny w CSS (warstwa „v0.15 MOTION”): `--ease-out` cubic-bezier(.2,.8,.2,1), `--ease-spring` cubic-bezier(.34,1.56,.64,1), `--dur-1` 120 ms (zmiana stanu), `--dur-2` 200 ms (wejście), `--dur-3` 320 ms.

| Moment | Animacja | Czas | Kiedy działa logika |
| --- | --- | --- | --- |
| Odhaczenie zadania | Kółko wypełnia się kolorem priorytetu z lekkim odbiciem i pierścieniem, rysuje się ptaszek, tytuł zostaje przekreślony, wiersz przygasa | 0,42 s | Po animacji. Przy kroku i odnowieniu po 0,23 s, bo otwiera się okno decyzji. Drugi klik w trakcie jest ignorowany |
| Kolejka | Zadanie wyjeżdża w lewo, następne wjeżdża z prawej, pasek postępu przesuwa się płynnie | 0,17 s + 0,24 s | Po wyjeździe (0,17 s); skróty D i S działają tak samo |
| Koniec kolejki | Ikona wskakuje, krótkie konfetti, gdy było coś zrobione | 1,1 s | Natychmiast |
| Karta po przeciągnięciu | „Lądowanie”: lekkie powiększenie i pierścień w kolorze akcentu | 0,6 s | Natychmiast |
| Wygrana szansa | Karta z zielonym pierścieniem, konfetti z miejsca karty (34 elementy), zielone powiadomienie | 0,9 s / 1,1 s | Natychmiast |
| Zakończony projekt, konwersja leada | Konfetti (26 i 18 elementów) | 1,1 s | Natychmiast |
| Cel dnia, czysta lista | Pulsujący pierścień celu i małe konfetti z pierścienia | 0,5 s / 1,1 s | Natychmiast |
| Powiadomienie | Wjazd z lekkim odbiciem, ikona wskakuje | 0,2–0,32 s | – |

Przegrana szansa, anulowany projekt i odrzucony lead nie mają świętowania, tylko neutralne „lądowanie” karty.

## 5. Dostępność i kontrola

- `prefers-reduced-motion: reduce`: żadna animacja się nie uruchamia, logika działa od razu, warstwa konfetti jest ukryta.
- Ustawienia → Ogólne → **Świętowanie sukcesów**: wyłącza konfetti i pulsowanie celu, mikroanimacje potwierdzające zostają. Przełącznik ma `role="switch"` i `aria-checked`, rozmiar 40 × 24 px.
- Konfetti ma `aria-hidden`, `pointer-events: none` i znika po 1,4 s. Treść komunikatów dla czytników ekranu bez zmian (powiadomienie `aria-live`).

## 6. Weryfikacja

- Testy jsdom: `tests/animacje.test.js` (19 asercji: kolejność logiki, podwójny klik, konfetti, przełącznik, cel dnia, kolejka, ograniczony ruch, fokus w oknach).
- Zrzuty klatek w headless Chrome (animacja zatrzymana w trakcie): wygrana na tablicy, odhaczone zadanie, koniec kolejki.
- Nie sprawdzono: płynności na słabszych komputerach i telefonach, Safari i Firefoksa, odbioru przez użytkowników (H: świętowanie wzmacnia nawyk zamykania zadań; do sprawdzenia w teście z użytkownikami i po danych z użycia, np. odsetek dni z osiągniętym celem).

### Klatki z weryfikacji

| | |
| --- | --- |
| ![Wygrana na karcie](../img/animacje-0.16/wygrana-na-karcie.png) Wygrana na karcie | ![Wygrana ze strefy](../img/animacje-0.16/wygrana-ze-strefy.png) Wygrana ze strefy przeciągania |
| ![Strefy przeciągania](../img/animacje-0.16/strefy-przeciagania.png) Strefy przeciągania | ![Cel dnia](../img/animacje-0.16/cel-dnia.png) Cel dnia |
| ![Plus jeden](../img/animacje-0.16/plus-jeden.png) „+1” przy odhaczeniu | |

## 7. Do rozważenia później

- Wybór stylu świętowania (konfetti, subtelny błysk, bez animacji) zamiast jednego przełącznika.
- Dźwięk przy wygranej (domyślnie wyłączony).
- Świętowanie zespołowe: wiadomość na Slacku po wygranej (integracja, osobna decyzja).

## 8. Iteracja 0.16: postęp i nawyki (1 grudnia 2026)

Cel: animacje mają być subtelne, ale budować przyjemność pracy i wzmacniać nawyki sprzedażowe. Wzór: Pipedrive.

### Co przeniesiono z Pipedrive

| Wzorzec Pipedrive | Źródło | Pewność | W Hermesie |
| --- | --- | --- | --- |
| Przeciągnięcie karty na dół ekranu odsłania strefy akcji (m.in. „Delete”) | [Pipedrive Support: usuwanie w widoku lejka](https://support.pipedrive.com/en/article/how-can-i-delete-a-deal-in-the-pipeline-view), [Pipeline view](https://support.pipedrive.com/en/article/pipeline-view) | Wysoka dla „Delete”; strefy Won/Lost w tym samym pasku znam z produktu, nie potwierdziłem ich w dokumentacji | Strefy „Wygrana” i „Przegrana”. Bez „Usuń”: usunięcie przeciągnięciem jest zbyt łatwe do zrobienia przez pomyłkę |
| Wygrane i przegrane znikają z aktywnego lejka, a wygrana ma krótkie świętowanie | [Pipedrive Support: Pipeline view](https://support.pipedrive.com/en/article/pipeline-view), raport 0.15 | Wysoka | Świętowanie zostaje, lżejsze |
| Karta „gnije” (czerwienieje), gdy długo nic się nie dzieje | [Pipedrive: The rotting feature](https://support.pipedrive.com/en/article/the-rotting-feature) | Wysoka | Hermes ma już „X dni w etapie”; w 0.16 dochodzi odwrotny sygnał: pochwała za zaplanowany krok |
| Cele (Goals) z paskiem postępu | [Pipedrive: Activities and goals](https://www.pipedrive.com/en/features/activities-goals) | Wysoka | Pasek celu miesiąca i dnia rośnie płynnie, powiadomienie podaje % celu |

### Zasady 0.16

1. **Nagradzaj zachowanie, nie tylko wynik.** Wygrana zdarza się rzadko; zaplanowany krok i odhaczone zadanie codziennie. Dlatego „+1” i podświetlenie kroku są w każdej sesji, a konfetti tylko przy rzadkich sukcesach.
2. **Pokaż drogę do celu.** Liczby rosną od starej do nowej wartości, więc widać, ile dała ta jedna akcja.
3. **Ciszej niż w 0.15.** Mniej konfetti, krótsze czasy, nic powyżej 0,8 s poza konfetti (1,1 s).
4. **Dane najpierw.** Wszystkie nowe animacje uruchamiają się po zapisaniu zmian i niczego nie blokują.

### Specyfikacja

| Moment | Animacja | Czas |
| --- | --- | --- |
| Chwycenie otwartej szansy | Strefy „Przegrana” i „Wygrana” wysuwają się z dołu; nad strefą: powiększenie 1,05 i kolor | 0,2 s |
| Wygrana (dowolną drogą) | Konfetti 24 elementy z widocznego miejsca; pasek celu w menu rośnie, procent odlicza się; powiadomienie z % celu | 1,1 s / 0,7 s |
| Przekroczenie celu miesiąca | Procent celu zielony, małe konfetti przy celu w menu | 1,1 s |
| Zmiana etapu na karcie szansy | Nowy etap wypełnia się od lewej | 0,45 s |
| Odhaczenie zadania | „+1” unosi się nad kółkiem; pierścień i pasek celu dnia domykają się; licznik w menu pulsuje | 0,8 s / 0,5 s / 0,42 s |
| Seria dni rośnie | Płomień kołysze się, liczba pulsuje | 0,7 s |
| Zapisany następny krok | Pierścień w kolorze akcentu wokół kroku na karcie i na rekordzie, wygasa | 1 s |

Ograniczony ruch w systemie: wszystkie powyższe animacje są wyłączone, liczby od razu pokazują nową wartość. Strefy przy przeciąganiu działają zawsze (to funkcja, nie ozdoba). Przełącznik „Świętowanie sukcesów” wyłącza konfetti; „+1”, rosnące paski i podświetlenia zostają.

### Weryfikacja

- `tests/animacje.test.js`: 27 asercji, w tym strefy (pojawienie, podświetlenie, upuszczenie na Wygrana i Przegrana, brak stref dla zamkniętej szansy), odliczanie procentu celu, „+1”, podświetlenie kroku, ograniczony ruch.
- Klatki w headless Chrome (1280 × 860): strefy podczas przeciągania, wygrana ze strefy (konfetti nad strefą, cel 50% → 61%), wygrana na karcie szansy (pasek etapów, konfetti z etapu „Wygrana”), odhaczenie zadania („+1”, pierścień, seria 0 → 1, licznik 12 → 11).
- Nie sprawdzono: Safari i Firefox, telefon (przeciąganie HTML5 nie działa dotykiem, więc strefy są tylko na komputerze), odbiór przez użytkowników.

### Do rozważenia później

- Dotykowe przeciąganie na telefonie (strefy wymagają własnej obsługi gestów).
- Tygodniowe podsumowanie nawyków („w tym tygodniu 4 z 5 dni z celem”) zamiast pojedynczych serii.
- Styl świętowania do wyboru (pełne, subtelne, wyłączone).
