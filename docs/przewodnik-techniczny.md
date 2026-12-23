# Przewodnik techniczny

Wprowadzenie dla programisty, który pierwszy raz otwiera repozytorium Hermesa. Po 10 minutach czytania wiesz, jak zbudowana jest aplikacja, jak ją uruchomić, gdzie są słabe miejsca i od czego warto zacząć. Szczegóły są w dokumentach, do których prowadzą linki.

## Hermes w trzech zdaniach

Hermes to CRM dla małych firm, w których sprzedaje founder albo mały zespół. Prowadzi klienta przez trzy procesy: pozyskanie (leady), sprzedaż (szanse) i realizację (projekty i abonamenty), a każdy otwarty rekord musi mieć następny krok z terminem. Produkt jest na etapie zaawansowanego prototypu (0.26): funkcje fazy 1 i dużej części fazy 2 [roadmapy](roadmapa.md) są w kodzie, ale nie ma jeszcze wdrożenia produkcyjnego ani płacących użytkowników.

## Architektura w jednym obrazku

```
┌──────────────────────────── przeglądarka ────────────────────────────┐
│ index.html (ok. 9 100 linii: CSS + szkielet + JavaScript, bez builda)│
│   stan w pamięci: db, settings, state                                │
│   render…() → innerHTML, zdarzenia przez data-act na document        │
│   zapis: localStorage  ALBO  moduł SRV → API serwera                 │
└───────────────┬──────────────────────────────────────────────────────┘
                │ GET /api/state, POST /api/sync (różnice), GET /api/changes co 20 s
┌───────────────▼────────────── server/ (opcjonalny) ──────────────────┐
│ Node.js 22, Fastify 5, TypeScript (ESM), ok. 2 500 linii w 23 plikach│
│ konta, 2FA, role, zespoły, synchronizacja, AI proxy (Claude API),     │
│ maile SMTP, BCC, webhooki, oferty, umawianie spotkań, raporty, RODO   │
│ baza: PostgreSQL 16 albo wbudowany node:sqlite (te same migracje)     │
└──────────────────────────────────────────────────────────────────────┘
```

Najważniejsza decyzja projektowa: **frontend działa sam, bez serwera.** Ten sam `index.html` otwarty z dysku zapisuje dane w `localStorage`, a serwowany przez serwer przełącza się na konta i synchronizację (`GET /api/session` przy starcie decyduje o trybie). Dzięki temu prototyp dało się pokazywać i testować bez infrastruktury.

## Uruchomienie w 5 minut

Wymagany Node.js 22.13 lub nowszy (`node:sqlite` bez flagi). Docker jest potrzebny tylko do wariantu z PostgreSQL.

```bash
git clone https://github.com/kkomorowski125-projects/hermes_CRM.git && cd hermes_CRM

# Frontend bez serwera: po prostu otwórz index.html w Chrome
npm install && npm test                 # 18 zestawów testów w jsdom

# Serwer z SQLite (konta, synchronizacja) na http://localhost:3000
cd server && npm install && npm run dev
npm test && npm run typecheck           # testy API na SQLite w pamięci

# Całość z PostgreSQL i HTTPS-ready, jak na produkcji
cp .env.example .env && docker compose up -d --build
```

Na ekranie Home przycisk **„Wczytaj przykładowe dane”** wypełnia aplikację przykładowym lejkiem. Pierwsze konto założone na serwerze tworzy firmę i zostaje administratorem.

## Mapa repozytorium

| Ścieżka | Co tam jest | Zacznij od |
| --- | --- | --- |
| `index.html` | Cały frontend, podzielony komentarzami `/* ===== sekcja ===== */` | [architektura.md](architektura.md) |
| `server/src` | API: `app.ts` składa moduły, `routes-*.ts` to obszary, `db.ts` to wspólny interfejs dwóch baz | [serwer.md](serwer.md) |
| `server/src/migrations.ts` | Schemat bazy jako lista migracji SQL (tylko TEXT i INTEGER) | [model-danych.md](model-danych.md) |
| `tests/` | Testy frontendu: ładują `index.html` do jsdom i klikają jak użytkownik | [testy.md](testy.md) |
| `server/test/` | Testy API na `node:test` z SQLite w pamięci lub PostgreSQL | [testy.md](testy.md) |
| `installer/macos`, `tools/build-installer.sh` | Instalator „jak aplikacja” na Maca z usługą w tle | [instalacja-mac.md](instalacja-mac.md) |
| `Dockerfile`, `docker-compose.yml`, `ops/` | Obraz, PostgreSQL, Caddy z HTTPS, kopie bazy | [wdrozenie.md](wdrozenie.md) |
| `.github/workflows/tests.yml` | CI: testy frontendu, serwera na SQLite i PostgreSQL, build obrazu | |

## Kluczowe mechanizmy

- **Model danych.** Sześć typów rekordów: firma, kontakt, lead, szansa, projekt, zadanie, plus aktywności. Na serwerze wszystkie leżą w jednej tabeli `records` jako JSON z kolumnami do uprawnień (firma, opiekun, czas zmiany, znacznik usunięcia). Opis pól: [model-danych.md](model-danych.md).
- **Synchronizacja.** Klient wysyła tylko zmienione rekordy po 450 ms bezczynności i co 20 sekund pobiera zmiany innych. Zmiany w różnych polach rekordu łączą się, przy tym samym polu wygrywa późniejszy zapis z komunikatem. Niewysłane zmiany czekają w kolejce w IndexedDB (`hermes-outbox`).
- **Uprawnienia** (administrator, handlowiec, podgląd, widoczność „tylko swoje”) są sprawdzane na serwerze, nie tylko w interfejsie.
- **Bezpieczeństwo:** scrypt, sesje w ciasteczku httpOnly z hashem w bazie, TOTP, limity prób, nagłówek `x-hermes` przeciw CSRF, dziennik zmian, eksport i usunięcie danych osoby. Klucz Claude API tylko w zmiennych serwera, z dziennym limitem na firmę. Więcej: [SECURITY.md](../SECURITY.md).
- **AI.** Hermes AI działa lokalnie (reguły) albo przez Claude API. Hermes Voice używa Web Speech API przeglądarki i własnego parsera polskich zdań: [hermes-ai.md](hermes-ai.md), [hermes-voice.md](hermes-voice.md).

## Dług techniczny i ryzyka (szczerze)

| Obszar | Stan | Co proponuję |
| --- | --- | --- |
| Frontend w jednym pliku | Ok. 9 100 linii i 820 KB, globalny stan, renderowanie przez `innerHTML` z template stringów. Świetne do szybkiego prototypu, coraz droższe w rozwoju zespołowym | Przed pilotami zostawić. Docelowo komponenty (np. Preact lub Svelte) z tymi samymi ekranami, migracja ekran po ekranie, testy jsdom jako siatka bezpieczeństwa |
| Synchronizacja | Polling co 20 s, scalanie na poziomie pól | Wystarczy dla 1 do 5 osób w firmie; przy większych zespołach powiadomienia przez SSE lub WebSocket |
| Baza | Rekordy jako JSON w jednej tabeli, schemat tylko TEXT i INTEGER, żeby działał na SQLite i PostgreSQL | Przy raportach na dużych danych przenieść kluczowe pola do kolumn lub indeksów JSONB w PostgreSQL |
| Testy | Mocne testy logiki w jsdom i API; brak testów w prawdziwej przeglądarce i testów wizualnych | Dodać kilka scenariuszy Playwright (logowanie, lejek, karta szansy) |
| PostgreSQL po scaleniu 0.20 | Lokalnie sprawdzony tylko SQLite; PostgreSQL sprawdza CI | Pilnować zielonego CI |
| Integracje zewnętrzne | Dialer to symulacja, Gmail i Kalendarz Google w szkicu na gałęzi `google-integracja`, brak płatności | Zależne od decyzji biznesowych, patrz blokery w [roadmapie](roadmapa.md) |
| RODO w szczegółach | Fonty z Google Fonts | Serwować fonty lokalnie |

## Gałęzie i praca w repozytorium

- `main` to wydana wersja; zmiany powstają na gałęziach i wchodzą przez pull request. CI uruchamia się przy każdym pushu do `main` i przy pull requeście.
- `google-integracja` to szkic synchronizacji z Kalendarzem Google i Gmailem (WIP, nie do scalenia przed weryfikacją aplikacji u Google).
- Konwencje: gałęzie `funkcja/…` i `poprawka/…`, commity i interfejs po polsku, każda zmiana z testem i wpisem w [CHANGELOG.md](../CHANGELOG.md). Pełne zasady: [CONTRIBUTING.md](../CONTRIBUTING.md).
- Wersje są oznaczone tagami `v0.x.y` (od `v0.14.0`), lista w zakładce Tags na GitHubie.

## Dobre pierwsze zadania

1. Przejść aplikację z danymi demo i zapisać pierwsze wrażenia jako Issues.
2. Postawić serwer lokalnie przez `docker compose` i przejść rejestrację, zaproszenie drugiej osoby i synchronizację w dwóch oknach.
3. Przeczytać [serwer.md](serwer.md) i ocenić architekturę synchronizacji oraz uprawnień pod kątem pierwszych 10 pilotów.
4. Ocenić, kiedy i jak rozbić `index.html` na komponenty, zanim do zespołu dojdzie trzecia osoba.
5. Przejrzeć szkic na gałęzi `google-integracja` (szyfrowanie tokenów, model synchronizacji).

## Gdzie szukać dalej

[Stan projektu](stan-projektu.md) · [Roadmapa](roadmapa.md) · [Architektura frontendu](architektura.md) · [Serwer i API](serwer.md) · [Wdrożenie](wdrozenie.md) · [Testy](testy.md) · [Design system](design-system.md)
