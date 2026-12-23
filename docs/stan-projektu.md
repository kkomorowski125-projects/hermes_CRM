# Stan projektu i jak wrócić do pracy

Ostatnia aktualizacja: 23 grudnia 2026, wersja **0.30.0**. Ten plik to punkt startowy dla kolejnej sesji pracy: co jest zrobione, gdzie co leży i od czego zacząć.

## Jak wznowić pracę z Claude

Otwórz nową rozmowę i napisz na przykład: „Kontynuujemy Hermes CRM, repozytorium kkomorowski125-projects/hermes_CRM. Przeczytaj docs/stan-projektu.md i docs/roadmapa.md”. To wystarczy, żeby odtworzyć kontekst bez starego czatu.

## Zasady projektu (stałe)

- Interfejs i dokumentacja po polsku.
- Bez myślników, półpauz i dywizów jako interpunkcji, także w odpowiedziach; bez wdów i sierot.
- Lekki, precyzyjny design (Modern Precision od 0.21: tokeny kolorów, Inter, akcent `#6757F5`, tryb ciemny), opis w `docs/design-system.md`.
- CRM ma być lekki: szybkość, przejrzystość i intuicyjność ważniejsze niż liczba funkcji.
- Język interfejsu według `docs/jezyk-interfejsu.md`, ruch według `docs/raporty/animacje-0.26.md`.
- Większe zmiany powstają na gałęzi i trafiają do `main` przez pull request; każda wersja dostaje tag `vX.Y.Z` i wpis w `CHANGELOG.md`.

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
| Zaufanie | 0.30 | Łączenie zmian dwóch osób, kopia niewysłanych zmian, bezpieczne transakcje SQLite, rozpoznawanie uciętych odpowiedzi AI, waluta w ofercie, szczelny limit logowania |

Testy: 30 plików jsdom w `tests/` i 55 testów serwera w `server/test/`, zielone na SQLite. PostgreSQL sprawdza CI przy pull requeście.

## Gdzie co leży

- Aplikacja: `index.html` (cały frontend), serwer: `server/src`, instalator: `installer/macos` i `tools/build-installer.sh`.
- Dokumentacja: `docs/` (przewodnik, serwer, wdrożenie, instalacja na Macu, design system, język, słownik, roadmapa z blokerami, testy); audyty i raporty z testów w `docs/raporty/`.
- Zrzuty ekranu: `node tools/screenshots.js` odtwarza wszystkie zrzuty w `docs/img` (wystarczy Chrome).
- Historia zmian: `CHANGELOG.md`.
- Artefakty na claude.ai: podgląd aplikacji (test), audyt użyteczności, audyt designu, podsumowanie postępów i minimalistyczna roadmapa.

## Otwarte sprawy

Priorytety na kolejne wersje wyznacza [audyt 0.29.3](raporty/audyt-0.29.3.md): ryzyka P0 są zamknięte w 0.30, następne w kolejności są prostota i agent AI.

1. **Pierwsza instalacja na prawdziwym Macu.** Instalator przeszedł symulację na Linuksie; trzeba potwierdzić start w tle, ikonę i pobranie Node.js. W razie błędu potrzebny jest plik `~/Library/Application Support/Hermes CRM/hermes.log`.
2. **Sekcja „Następnie” z audytu 0.23** (`docs/raporty/audyt-crm-0.23.md`): „Jak poszła rozmowa?” po powrocie z połączenia, gotowe reguły follow-upu, wklejanie tekstu w oknie Dodaj, Zadania na dolnym pasku w telefonie, stałe identyfikatory etapów. Do decyzji po rozmowach z pilotami: język menu (całość po polsku albo po angielsku).
3. **Z audytu designu (kolejne iteracje):** przypięta kolumna nazwy w tabelach, fonty serwowane lokalnie (RODO).
4. **Dialer na żywo** czeka na operatora telefonii (np. Twilio) i serwer; do tego czasu działa symulacja i tryb z własnego telefonu. Test `kalendarz.test.js` ustawia odbyte spotkanie na 0:00 dzisiaj, więc przechodzi o każdej porze (poza pierwszą minutą doby).
5. **Umawianie spotkań** nie sprawdza jeszcze zajętości w Kalendarzu Google; czeka na synchronizację z Google (bloker poniżej). Na gałęzi `google-integracja` leży niedokończony szkic integracji (`server/src/google.ts`, `routes-google.ts`, migracja 6, test), oznaczony jako WIP i nie do scalenia przed weryfikacją aplikacji u Google.
6. **Zgodność danych.** Dane zapisane przez 0.20 i nowsze nie otworzą się w starszej wersji (brak typu `project`), więc powrót do 0.19 wymaga kopii sprzed aktualizacji. Od 0.25 wyniki rozmów „Nie odebrał(a)” zmieniają nazwę na „Nie odebrano” przy wczytaniu.
7. **Dane w przeglądarce** mieszczą ok. 5 MB (`localStorage`). Hermes ostrzega od 80%; następny krok to IndexedDB (audyt 0.23, punkt 15).
8. **Webhooki** obejmują tylko leady, szanse i oferty; projekty i zadania nie wysyłają zdarzeń.

## Blokery po stronie foundera

Pełna tabela jest w `docs/roadmapa.md`. Najważniejsze: serwer w UE i domena, dostawca SMTP (bez niego nie wychodzą zaproszenia, potwierdzenia spotkań ani poranny plan), klucze Google i Microsoft, weryfikacja aplikacji u Google (Gmail i Kalendarz), operator płatności i faktury, umowa powierzenia i regulamin, klucz GUS.

## Proponowany następny krok

Według audytu 0.29.3 następna jest wersja 0.31 „Prostota”. Równolegle potwierdzić instalację na Macu i zebrać uwagi z codziennego używania. Potem, w zależności od decyzji o blokerach: wdrożenie na serwer w UE z domeną i SMTP (otwiera pilotaż), albo dalsze funkcje z otwartych spraw (przypomnienia, integracja z Google).

## Uruchomienie dla programisty

```bash
npm run check && npm test                  # składnia i testy frontendu (jsdom)
node tools/screenshots.js                  # zrzuty ekranu do docs/img
cd server && npm install && npm run dev    # serwer z SQLite na http://localhost:3000
npm test && npm run typecheck              # testy i typy serwera
bash tools/build-installer.sh              # instalator macOS w dist/
```
