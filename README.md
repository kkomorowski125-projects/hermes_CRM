# Hermes CRM

[![Testy](https://github.com/kkomorowski125-projects/hermes_CRM/actions/workflows/tests.yml/badge.svg)](https://github.com/kkomorowski125-projects/hermes_CRM/actions/workflows/tests.yml)

Prosty, AI-native CRM dla małych firm, zaprojektowany dla foundera, który sam sprzedaje. Prowadzi klienta przez trzy procesy: pozyskanie (leady), sprzedaż (szanse) i realizację (projekty). Hermes pilnuje, żeby każdy klient miał zaplanowane zadanie, zbiera wszystkie zadania w jednej liście na dziś, a dane możesz dodawać głosem.

![Ekran Home z listą „Na dziś”](docs/img/pulpit.png)

<details>
<summary>Więcej zrzutów: pipeline, karta szansy, tryb ciemny, telefon</summary>

![Pipeline szans](docs/img/lejek-szans.png)

![Karta szansy](docs/img/karta-szansy.png)

![Pipeline szans w trybie ciemnym](docs/img/lejek-szans-ciemny.png)

<p><img src="docs/img/telefon-pulpit.png" alt="Home na telefonie" width="240"> <img src="docs/img/telefon-lejek.png" alt="Pipeline na telefonie" width="240"></p>

</details>

> **Status:** wersja 0.33.1, prototyp gotowy do codziennej pracy jednej osoby i do pilotażu z serwerem. Najnowsza funkcja to Kalendarz Google i Gmail (w trybie serwera). Ostatnie wersje upraszczają pracę zamiast dokładać funkcje: nowa nawigacja, bezpieczny zapis, szybkie listy, spójny język i dyskretny ruch. Szczegóły w [historii zmian](CHANGELOG.md), [stanie projektu](docs/stan-projektu.md) i [roadmapie](docs/roadmapa.md).

## Szybki start

1. Pobierz repozytorium albo sam plik [`index.html`](index.html).
2. Otwórz `index.html` w Chrome, Edge albo Safari, najlepiej na komputerze.
3. Na ekranie Home kliknij **„Wczytaj przykładowe dane”**, żeby zobaczyć Hermesa z lejkiem, historią i projektami, albo **„Dodaj leada”**, żeby zacząć od własnych danych.
4. Kliknij swoje imię na dole panelu bocznego i ustaw profil, firmę i cel sprzedaży na miesiąc.

Nie trzeba niczego instalować. Do pracy nad kodem i testów potrzebujesz Node.js 22 lub nowszego ([CONTRIBUTING.md](CONTRIBUTING.md)).

### Na Macu, jak zwykła aplikacja

Pobierz `Hermes-CRM-<wersja>-macOS.zip`, rozpakuj i uruchom w Terminalu `bash "Zainstaluj Hermes CRM.command"`. Instalator dodaje aplikację Hermes CRM, uruchamia ją w tle po zalogowaniu i trzyma dane tylko na tym komputerze. Szczegóły: [instalacja na Macu](docs/instalacja-mac.md); archiwum zbudujesz poleceniem `bash tools/build-installer.sh`.

### Z serwerem, dla zespołu

```bash
cp .env.example .env
docker compose up -d --build      # http://localhost:3000
```

Albo bez Dockera: `cd server && npm install && npm run dev` (baza SQLite w pliku). Pierwsze konto zakłada firmę i zostaje administratorem, resztę zespołu zapraszasz w Profilu i ustawieniach, w zakładce Zespół. Szczegóły: [serwer](docs/serwer.md) i [wdrożenie](docs/wdrozenie.md).

## Co potrafi

| Obszar | Najważniejsze funkcje |
| --- | --- |
| Leady i szanse | Osobne obiekty: lead to potencjalny klient, szansa to klient w procesie sprzedaży. Konwersja z checklistą ICP i zainteresowania, odrzucenie z powodem. Każdy obiekt w widoku Lista albo Pipeline. |
| Zadania przy kliencie | Zadania z terminem i osobą na karcie leada i szansy, z odhaczaniem i wynikiem w historii. Zamknięcie ostatniego pyta, co dalej. Do tego lista „Na dziś” z grupami Zaległe, Na dziś i Bez planu oraz poranny plan emailem. |
| Karty rekordów | Pełny ekran jak w HubSpocie czy Pipedrive: pasek etapów z decyzją Wygrana / Przegrana na końcu, kluczowe liczby, firma i wiele kontaktów z emailem i telefonem, zadania na górze, historia z efektem każdego działania i filtrami. |
| Oferty i automatyzacje | Katalog produktów, pozycje w szansie z rabatem i VAT, oferta z linkiem do akceptacji online, reguły tworzące zadania i przydzielające leady, webhooki dla Zapiera i Make. |
| Pipeline | Kanban szans z etapami edytowanymi jak w HubSpocie (prawdopodobieństwo, alarm po N dniach, wymagane dane), kanban leadów i tablica projektów, przeciąganie, widok zwarty, filtr właściciela. |
| Projekty | Wdrożenia na tablicy z edytowalnymi fazami i budżetem godzin, abonamenty z MRR, odnowieniami i pakietem godzin, logowanie czasu pracy. |
| Abonamenty | MRR, ARR, zmiana netto (nowy, ekspansja, utracony MRR), odnowienia z decyzją, klienci do uwagi. |
| Kalendarz i umawianie | Meeting scheduler jak Cal.com: typy spotkań z własnymi linkami, godziny pracy na każdy dzień, polskie święta, strona dla klienta z kalendarzem miesiąca. Tydzień na siatce godzin, karta spotkania, przekładanie z nowym zaproszeniem .ics. Rezerwacja trafia do CRM jako spotkanie przy szansie albo leadzie. |
| Zadania | Wszystkie zadania w jednym miejscu, kolejka ze skrótami jak w HubSpocie, pętla follow-up jak w Pipedrive, cel dnia i seria, szybkie dodawanie jak w Todoist. |
| Design | Modern Precision: tokeny kolorów, Inter, tryb jasny, ciemny i systemowy, dyskretny ruch, wersja mobilna (PWA), spójny język według [zasad pisania](docs/jezyk-interfejsu.md). |
| Hermes Voice | Dodawanie firmy, kontaktu, leada i szansy głosem, także wszystko naraz, z podglądem przed zapisem. |
| Hermes AI | Plan dnia, zagrożone szanse, kolejność leadów, podsumowania i szkice wiadomości. Działa lokalnie albo z kluczem Claude API. |
| Analityka | Okresy od dnia do roku, porównanie z poprzednim okresem, prognoza ważona, układ modułów do przeciągania. |
| Wyszukiwarka | Grupowane wyniki z podświetleniem, zakresy, klawiatura, szukanie po telefonach, emailach i historii. |
| Zespół | Konta z logowaniem (email, Google, Microsoft) i 2FA, zaproszenia emailem, role (administrator, handlowiec, podgląd), widoczność „tylko swoje”, cele, dziennik zmian. Bez serwera: profile handlowców jako etykiety. |
| Waluty i telefony | PLN, EUR, GBP, USD z kursami i przeliczaniem sum, czytelny format kwot, numery telefonów z kierunkowym (+48 531 349 225). |
| Dane | Emaile w historii przez BCC, import z Pipedrive, HubSpot i Livespace, formularz leada na stronę i webhook, dane firmy po NIP z rejestru MF, import i eksport CSV z dopasowaniem kolumn, kopia zapasowa JSON, alarm przy nieudanym zapisie, przykładowe dane, cofanie operacji. Na serwerze: synchronizacja zmian między osobami, eksport i usunięcie danych osoby (RODO). |

Szczegóły i zrzuty ekranu są w [przewodniku użytkownika](docs/przewodnik.md).

## Dokumentacja

| Dokument | Dla kogo |
| --- | --- |
| [Przewodnik użytkownika](docs/przewodnik.md) | Jak pracować w Hermesie, ekran po ekranie |
| [Przewodnik techniczny](docs/przewodnik-techniczny.md) | Dla programisty: architektura w 10 minut, uruchomienie, dług techniczny, od czego zacząć |
| [Stan projektu](docs/stan-projektu.md) | Co jest gotowe, otwarte sprawy i jak wrócić do pracy |
| [Roadmapa](docs/roadmapa.md) | Fazy, priorytety, blokery i metryki do wersji komercyjnej |
| [Architektura](docs/architektura.md) · [Model danych](docs/model-danych.md) | Budowa aplikacji, obiekty, relacje, migracje |
| [Serwer](docs/serwer.md) · [Wdrożenie](docs/wdrozenie.md) · [Instalacja na Macu](docs/instalacja-mac.md) | API, role, synchronizacja, RODO, Docker, HTTPS, instalator |
| [Design system](docs/design-system.md) · [Język interfejsu](docs/jezyk-interfejsu.md) · [Słownik](docs/slownik.md) | Kolory, typografia, komponenty, zasady pisania, pojęcia |
| [Hermes AI](docs/hermes-ai.md) · [Hermes Voice](docs/hermes-voice.md) · [Import i eksport](docs/import-eksport.md) | Funkcje specjalne |
| [Testy](docs/testy.md) | Jak uruchomić i pisać testy, jak odtworzyć zrzuty ekranu |
| [Raporty](docs/README.md#raporty-raporty) | Audyty UX, CRM, animacji i testy z perspektywy handlowca |
| [Historia zmian](CHANGELOG.md) | Co zmieniło się w kolejnych wersjach |

## Skróty klawiszowe

| Skrót | Akcja |
| --- | --- |
| `⌘K` / `Ctrl+K` / `/` | Wyszukiwarka |
| `⌘J` / `Ctrl+J` | Ask Hermes AI |
| `V` | Dodaj głosem |
| `N` | Nowy rekord (na liście i w pipeline dany obiekt, w pozostałych miejscach lead) |
| `⌘[` | Wstecz: poprzednia karta lub widok (także przycisk ‹ w górnym pasku) |
| `[` | Zwiń lub rozwiń panel boczny |
| `?` | Pomoc i skróty |
| `⌘↵` / `Ctrl+Enter` | Zapisz wpis w historii |
| `Esc` | Zamknij okno lub panel; na karcie rekordu wróć do listy |

## Struktura repozytorium

```
index.html          cała aplikacja: HTML, CSS i JavaScript
server/             serwer API (Fastify, TypeScript, PostgreSQL lub SQLite) i jego testy
Dockerfile          obraz z serwerem i aplikacją; docker-compose.yml dodaje PostgreSQL
docs/               dokumentacja, raporty (docs/raporty) i zrzuty ekranu (docs/img)
tests/              testy w jsdom, uruchamiane przez npm test
installer/macos/    skrypty instalatora i deinstalatora dla macOS z instrukcją
tools/              sprawdzenie składni, zrzuty ekranu (node tools/screenshots.js), budowanie instalatora
.github/            CI (GitHub Actions) i szablony zgłoszeń
ops/                Caddyfile (HTTPS) i skrypty kopii bazy
assets/             ikony i manifest PWA, service worker
```

## Technologia

Jeden plik HTML z czystym JavaScriptem, bez frameworka i bez zależności w przeglądarce. Dane w `localStorage`, font Inter z Google Fonts. Rozpoznawanie mowy przez Web Speech API przeglądarki. Serwer: Node.js 22, Fastify 5, TypeScript, PostgreSQL 16 albo wbudowany SQLite. Testy w Node.js z jsdom i `node:test`, uruchamiane w GitHub Actions przy każdym pushu na obu bazach.

## Ograniczenia

- Bez serwera dane są tylko w tej przeglądarce, a klucz Claude API jest trzymany lokalnie; to tryb prototypu.
- Brak płatności i integracji z Outlookiem (kolejne etapy roadmapy). Kalendarz Google i Gmail działają w trybie serwera.
- Bez serwera przeglądarka mieści około 5 MB danych; Hermes ostrzega przy 80% i proponuje kopię.
- Aplikację na telefon instaluje się z przeglądarki (PWA); natywna aplikacja jest w fazie 4.
- Rozpoznawanie mowy zależy od przeglądarki; Firefox go nie obsługuje.

## Licencja

[MIT](LICENSE).
