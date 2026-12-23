# Stan projektu i jak wrócić do pracy

Ostatnia aktualizacja: 23 grudnia 2026, wersja **0.33.1** (Kalendarz Google i Gmail). Poprzednia, 0.32.0, połączyła wersję z serwera (0.31.0) z wydaniem „Zaufanie” z GitHuba. Ten plik to punkt startowy dla kolejnej sesji pracy: co jest zrobione, gdzie co leży i od czego zacząć.

## Jak wznowić pracę

Otwórz nową rozmowę i napisz na przykład: „Kontynuujemy Hermes CRM, repozytorium kkomorowski125-projects/hermes_CRM. Przeczytaj AGENTS.md, docs/stan-projektu.md i docs/roadmapa.md”. To wystarczy, żeby odtworzyć kontekst bez starego czatu.

## Zasady projektu (stałe)

- Interfejs i dokumentacja po polsku.
- Bez myślników, półpauz i dywizów jako interpunkcji, także w odpowiedziach; bez wdów i sierot.
- Lekki, precyzyjny design (Modern Precision od 0.21: tokeny kolorów, Inter, akcent `#6757F5`, tryb ciemny), opis w `docs/design-system.md`.
- Hermes jest CRM dla jednej osoby, która sama sprzedaje swój produkt lub usługę. Obietnica: mówi, do kogo się teraz odezwać, i pilnuje, żeby żaden klient nie zniknął.
- Szybkość, przejrzystość i intuicyjność są ważniejsze niż liczba funkcji.
- Język interfejsu według `docs/jezyk-interfejsu.md`, ruch według `docs/raporty/animacje-0.26.md`.
- Większe zmiany powstają na gałęzi i trafiają do `main` przez pull request; każda wersja dostaje tag `vX.Y.Z` i wpis w `CHANGELOG.md`.
- Zasady dla agentów są w `AGENTS.md` i `.cursor/rules/`.

## Co jest gotowe

| Obszar | Wersja | Najważniejsze |
| --- | --- | --- |
| Fundament | 0.10 | Serwer Fastify (PostgreSQL lub SQLite), konta, 2FA, role, synchronizacja, RODO, kopie, monitoring, CI |
| Maile i logowanie | 0.11 | SMTP, logowanie Google i Microsoft, zadania, poranny plan, NIP z Białej listy, formularz leada, PWA |
| Importy i poczta | 0.12 | Importy z Pipedrive, HubSpot, Livespace, maile przez BCC, seria powitalna, pomoc w aplikacji |
| Wzrost | 0.13 | Produkty i oferty z akceptacją online, automatyzacje, masowe akcje, widoki, duplikaty, webhooki, raport tygodniowy |
| Audyt użyteczności | 0.14 | Na dziś na górze, szybkie akcje, szablony wiadomości, przegląd lejka, strona Zespół z prognozą, dolny pasek na telefonie |
| Design system 2.0 | 0.15 | Nowa typografia i kolory, lżejsze panele i tabele, wyrównane akcje, płaski pasek etapów |
| Umawianie spotkań | 0.16, 0.28 | Link `/umow/<id>` jak Cal.com, typy spotkań z adresami `/umow/<id>/<typ>`, godziny na każdy dzień, rezerwacja zapisana w CRM, .ics, odwołanie, strona Kalendarz z zakładkami, „Umów” na kartach |
| Przycisk Dodaj | 0.16.1 | Uniwersalne menu dodawania z klawiszami, uporządkowany pasek list |
| Instalator macOS | 0.16.2 | `tools/build-installer.sh` buduje zip z aplikacją Hermes CRM, usługą w tle i deinstalatorem |
| Dialer równoległy | 0.17 | Strona Dzwonienie: 1 do 5 linii naraz, łączenie z pierwszą odebraną, skrypt, wyniki pod klawiszami, spotkania z dostępności, tryb z własnego telefonu, symulacja do czasu podłączenia operatora |
| Panel boczny | 0.18.2 | Ciemny panel jak w HubSpot w barwach iris, menu CRM z obiektami, zwijanie do ikon (klawisz [) |
| Wersja mobilna | 0.19 | Nagłówek z powrotem, dolny pasek z plusem, arkusze od dołu z gestem zamykania, karty zamiast tabel, lejek z przewijanymi kolumnami i zmianą etapu przytrzymaniem, przesuwanie zadań, przejścia i wibracje |
| Scalenie dwóch linii | 0.20 | Z linii lokalnej: Projekty (wdrożenia, abonamenty z MRR, tablica faz), moduł Zadania (priorytety, godziny, zadania cykliczne, kolejka), nawyki (cel dnia, seria), waluty PLN, EUR, GBP, USD, telefony z kierunkowym, animacje postępu. Jeden model zadań, poranny plan, oferty i raport tygodniowy rozumieją projekty i waluty |
| Modern Precision | 0.21 | Nowy design system na tokenach i tryb ciemny |
| Nawigacja | 0.22 | Home bez onboardingu, sekcje CRM, Sales Activities i Projects, przełącznik Lista / Pipeline, edycja etapów jak w HubSpocie, ustawienia w profilu |
| Lekkość | 0.23 | Alarm etapu i wymagane dane na etapach, prawdopodobieństwo z historii, szybkie filtry, edycja w tabeli, widok zwarty, cel na Home, przypomnienia |
| Audyt „Teraz” | 0.24 | Alarm nieudanego zapisu, lista 3 000 szans w 0,16 s zamiast 6,1 s, decyzja na końcu paska etapów, grupy Zaległe / Na dziś / Bez planu, testy z perspektywy handlowca |
| Język | 0.25 | Audyt językowy, zasady pisania, teksty dopasowane do układu |
| Ruch | 0.26 | Dyskretne animacje wejścia ekranu, zamykania okien, menu i zapisu w tabeli |
| Wstecz | 0.27 | Historia nawigacji z przyciskiem ‹ i ⌘[, czytelniejsze kolumny pipeline, naprawione strefy Wygrana / Przegrana |
| Meeting scheduler | 0.28, 0.29 | Typy spotkań, dostępność na każdy dzień, strona dla klienta wspólna dla podglądu i serwera, tydzień na siatce godzin, karta spotkania, przekładanie, polskie święta |
| Zadania | 0.30, 0.31 | Lista wzorem Todoist, kolory terminów, klawisz Q, gesty na telefonie. Kolejka otwiera kartę leada, szansy albo projektu i prowadzi przez zadania po kolei |
| Zaufanie | 0.32 (na GitHubie wcześniej jako 0.30) | Łączenie zmian dwóch osób, bezpieczne transakcje SQLite, rozpoznawanie uciętych odpowiedzi AI, waluta w ofercie |
| Połączenie linii | 0.32 | Kolejka niewysłanych zmian w IndexedDB, limity prób na konto i adres, nowe okno zadania, jedna wersja na serwerze i na GitHubie |
| Google | 0.33 | Kalendarz Google w obie strony, Google Meet, zaproszenia, Gmail w historii klienta, polityka prywatności |

Testy: 34 pliki jsdom w `tests/` i 103 testy serwera w `server/test/`, zielone na SQLite i PostgreSQL. CI powtarza je przy pull requeście. `npm run check` porównuje wersję aplikacji i serwera.

## Gdzie co leży

- Aplikacja: `index.html` (cały frontend), serwer: `server/src`, instalator: `installer/macos` i `tools/build-installer.sh`.
- Dokumentacja: `docs/` (przewodnik, serwer, wdrożenie, instalacja na Macu, design system, język, słownik, roadmapa z blokerami, testy); audyty i raporty z testów w `docs/raporty/`.
- Zrzuty ekranu: `node tools/screenshots.js` odtwarza wszystkie zrzuty w `docs/img` (wystarczy Chrome).
- Historia zmian: `CHANGELOG.md`.
- Artefakty na claude.ai: podgląd aplikacji (test), audyt użyteczności, audyt designu, podsumowanie postępów i minimalistyczna roadmapa.

## Otwarte sprawy

Priorytety na kolejne wersje wyznacza [audyt 0.29.3](raporty/audyt-0.29.3.md): ryzyka P0 są zamknięte w 0.32. Z audytu nadal otwarte są między innymi waluta w danych dla AI i akceptacja oferty, która nie zmienia etapu szansy. Dalej w kolejności są prostota i agent AI.

1. **Pierwsza instalacja na prawdziwym Macu.** Instalator przeszedł symulację na Linuksie; trzeba potwierdzić start w tle, ikonę i pobranie Node.js. W razie błędu potrzebny jest plik `~/Library/Application Support/Hermes CRM/hermes.log`.
2. **Codzienna sprzedaż jednej osoby.** Najbliższa praca to zaufanie do danych, kopia lokalna, wygodny follow-up i import bazy. Szczegóły są w `docs/roadmapa.md`.
3. **Z audytu designu (kolejne iteracje):** przypięta kolumna nazwy w tabelach, fonty serwowane lokalnie (RODO).
4. **Dialer na żywo** czeka na operatora telefonii (np. Twilio) i serwer; do tego czasu działa symulacja i tryb z własnego telefonu. Test `kalendarz.test.js` ustawia odbyte spotkanie na 0:00 dzisiaj, więc przechodzi o każdej porze (poza pierwszą minutą doby).
5. **Kalendarz Google i Gmail** działają od 0.33 (opis w `docs/serwer.md`). Weryfikacja aplikacji u Google nie jest potrzebna poniżej 100 osób, ale do tego czasu Google pokazuje ostrzeżenie.
6. **Zgodność danych.** Dane zapisane przez 0.20 i nowsze nie otworzą się w starszej wersji (brak typu `project`), więc powrót do 0.19 wymaga kopii sprzed aktualizacji. Od 0.25 wyniki rozmów „Nie odebrał(a)” zmieniają nazwę na „Nie odebrano” przy wczytaniu.
7. **Dane w przeglądarce** mieszczą ok. 5 MB (`localStorage`). Hermes ostrzega od 80%; następny krok to trwalszy zapis lokalny.
8. **Webhooki** obejmują tylko leady, szanse i oferty; projekty i zadania nie wysyłają zdarzeń.

## Blokery po stronie foundera

Pełna tabela jest w `docs/roadmapa.md`. Na start codziennej pracy wystarczy Mac. Telefon, kalendarz i praca poza domem wymagają serwera i domeny. Nadal czekają: dostawca SMTP, klucz Claude API na serwerze, klucze Microsoft, umowa powierzenia i regulamin.

## Proponowany następny krok

Używać Hermesa w codziennej sprzedaży i domykać Fazę 0 z `docs/roadmapa.md`. Priorytety porównać z audytem 0.29.3, bo część jego ustaleń zamknęły już wersje 0.31 do 0.33.

## Uruchomienie dla programisty

```bash
npm run check && npm test                  # składnia, zgodność wersji i testy frontendu (jsdom)
node tools/screenshots.js                  # zrzuty ekranu do docs/img
cd server && npm install && npm run dev    # serwer z SQLite na http://localhost:3000
npm test && npm run typecheck              # testy i typy serwera
bash tools/build-installer.sh              # instalator macOS w dist/
```
