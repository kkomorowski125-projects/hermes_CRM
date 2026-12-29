# Serwer

Serwer w folderze `server/` zamienia prototyp w aplikację dla zespołu. Dane firmy są w bazie danych, każdy loguje się własnym kontem, a role decydują, kto co widzi i zmienia. Interfejs to ten sam `index.html`: gdy serwuje go serwer Hermesa, aplikacja sama przechodzi w tryb serwera.

## Dwa tryby aplikacji

| Tryb | Kiedy | Dane | Konta |
| --- | --- | --- | --- |
| Lokalny | `index.html` otwarty z dysku, z GitHub Pages albo jako artefakt | `localStorage` tej przeglądarki | Brak, profile handlowców są tylko etykietami |
| Serwer | Aplikacja pod adresem serwera Hermesa | Baza PostgreSQL albo SQLite | Logowanie, 2FA, zaproszenia, role |

Przy starcie aplikacja pyta `GET /api/session`. Odpowiedź JSON 200 lub 401 oznacza serwer Hermesa: 401 pokazuje ekran logowania, 200 wczytuje dane firmy. Każda inna odpowiedź (404 na hostingu statycznym, brak `fetch`, plik z dysku) zostawia tryb lokalny bez zmian. W trybie serwera dane nie są zapisywane w `localStorage`.

## Technologia

| Element | Wybór |
| --- | --- |
| Środowisko | Node.js 22.13 lub nowszy, TypeScript (ESM) |
| Framework HTTP | Fastify 5 z `@fastify/cookie` |
| Baza produkcyjna | PostgreSQL 16 (`DATABASE_URL`) |
| Baza lokalna i testowa | Wbudowany `node:sqlite`, gdy `DATABASE_URL` jest puste |
| Testy | `node:test`, SQLite w pamięci albo PostgreSQL z `TEST_DATABASE_URL` |

Migracje są tablicą zapytań SQL w `src/migrations.ts`, zapisywaną w tabeli `schema_migrations`. Schemat używa tylko typów TEXT i INTEGER, dzięki czemu te same migracje działają w obu bazach.

## Uruchomienie lokalne

```bash
cd server
npm install
npm run dev          # http://localhost:3000, dane w server/data/hermes.db
```

Pierwsza osoba zakłada firmę na ekranie logowania („Załóż konto”) i zostaje administratorem. Kolejne osoby dołączają przez zaproszenia z Ustawień → Zespół. Z ustawionym `SMTP_URL` zaproszenia i linki do zmiany hasła wychodzą mailem. Bez niego link trzeba skopiować i przekazać samodzielnie; w trybie deweloperskim serwer zapisuje go też w logu.

| Polecenie | Działanie |
| --- | --- |
| `npm run dev` | Serwer z przeładowaniem po zmianach |
| `npm run build` i `npm start` | Kompilacja do `dist/` i uruchomienie produkcyjne |
| `npm run migrate` | Same migracje bazy |
| `npm run typecheck` | Sprawdzenie typów |
| `npm test` | Testy API i aplikacji w trybie serwera |

Zmienne środowiskowe opisuje [`.env.example`](../.env.example), a wdrożenie [wdrozenie.md](wdrozenie.md).

## Moduły

| Plik | Odpowiedzialność |
| --- | --- |
| `src/config.ts` | Konfiguracja ze zmiennych środowiskowych |
| `src/db.ts` | Wspólny interfejs bazy (`all`, `one`, `run`, `tx`) dla PostgreSQL i SQLite |
| `src/migrations.ts` | Schemat bazy |
| `src/security.ts` | Hasła (scrypt), tokeny, TOTP, limity prób |
| `src/context.ts` | Sesja, role, błędy, dziennik zmian |
| `src/routes-auth.ts` | Rejestracja, logowanie, 2FA, reset hasła, profil, przyjęcie zaproszenia |
| `src/routes-org.ts` | Zespół, role, widoczność, zaproszenia, dziennik zmian |
| `src/routes-data.ts` | Stan, synchronizacja, zmiany, kopia, import, RODO |
| `src/routes-ai.ts` | Hermes AI przez serwer z limitem dziennym |
| `src/google.ts`, `src/routes-google.ts` | Kalendarz Google i Gmail: łączenie konta, synchronizacja, zaproszenia, wysyłka |
| `src/routes-oauth.ts` | Logowanie Google i Microsoft (OpenID Connect z PKCE), połączone konta |
| `src/routes-growth.ts` | Dane firmy po NIP, formularz leada na stronę, poranny plan dnia mailem |
| `src/mail.ts` | Wysyłka maili przez SMTP i szablon wiadomości |
| `src/routes-inbound.ts` | Maile w historii przez adres BCC firmy |
| `src/onboarding.ts` | Seria powitalna: mail po rejestracji, w dniu 2 i 5 |
| `src/webhooks.ts` | Webhooki wychodzące z podpisem HMAC |
| `src/outbound.ts` | Połączenia wychodzące tylko na adresy publiczne |
| `src/routes-offers.ts` | Oferty: numer, strona dla klienta, akceptacja |
| `src/reports.ts` | Raport tygodniowy dla administratorów |
| `src/monitor.ts` | Alerty o błędach na webhook, zgłoszenia błędów z przeglądarki |
| `src/routes-privacy.ts` | Publiczna polityka prywatności `/prywatnosc` |
| `src/app.ts` | Złożenie aplikacji, nagłówki bezpieczeństwa, serwowanie `index.html` |

## Role i widoczność

| Rola | Może |
| --- | --- |
| Administrator | Wszystko: dane, ustawienia firmy (cel, etapy, pola), zespół, zaproszenia, kopia i import, RODO, dziennik zmian |
| Handlowiec | Dodawać i zmieniać rekordy; ustawienia firmy widzi, ale ich nie zmienia |
| Podgląd | Tylko czytać; aplikacja pokazuje baner, a serwer odrzuca zapisy |

Preferencje osoby (układ Analityki, ukrycie listy startowej, dzienny cel zadań) zapisują się w `users.prefs`.

Widoczność „Tylko swoje” ukrywa leady, szanse i projekty innych właścicieli razem z ich historią. Zadanie jest widoczne, gdy jest przypisane do tej osoby albo dotyczy jej rekordu; cudze zadania można zmieniać tylko na własnych rekordach. Firmy i kontakty są wspólne. Próba zmiany cudzego rekordu kończy się odrzuceniem z powodem `not_owner`. Firma zawsze ma co najmniej jednego administratora. Usunięcie osoby z zespołu przekazuje jej leady, szanse, projekty i zadania administratorowi, który ją usuwa.

## Synchronizacja

Rekordy są w jednej tabeli `records` (firma, typ, identyfikator, dane JSON, właściciel, czas zmiany, autor, znacznik usunięcia). Interfejs dalej pracuje na obiekcie `db` w pamięci, a moduł serwera w `index.html` porównuje go z ostatnią wersją z serwera:

1. **Start:** `GET /api/state` zwraca wszystkie widoczne rekordy, ustawienia firmy i kursor czasu.
2. **Zapis:** każde `save()` od razu dopisuje różnicę do kolejki `hermes-outbox` w IndexedDB i planuje synchronizację po 450 ms. Klucz wpisu to firma, osoba, karta, typ i identyfikator. Karta wysyła i kasuje tylko wpisy, które sama zapisała albo przejęła przy wczytaniu. Przy wpisie jest wersja bazowa z serwera. Przy zmienionym rekordzie idą też poprzednie wartości zmienionych pól (`was`), dzięki czemu serwer zapisuje tylko te pola. Wysyłane są paczki do 1000 zmian (`POST /api/sync`). Ustawienia firmy (tylko zmienione) wysyła administrator, preferencje osoby każdy.
3. **Zmiany innych:** co 20 sekund i po powrocie do karty `GET /api/changes?since=kursor` zwraca rekordy zmienione od ostatniego razu. Zmiany w różnych polach łączą się z lokalną, niewysłaną zmianą. Gdy obie strony zmieniły to samo pole, na ekranie zostaje wersja z serwera, a lokalna trafia do odłożonych. Otwarte okno wstrzymuje pobieranie, żeby jego zapis nie cofnął cudzej zmiany.
4. **Po zalogowaniu:** aplikacja pobiera stan, ustawia punkt odniesienia z serwera i nakłada kolejkę tej osoby. Wpisy z zamkniętych kart są przejmowane. Starszy wpis idzie pierwszy. Gdy serwer ma to samo co baza, zmiana idzie na serwer. Gdy serwer ma już tę zmianę, wpis znika. Gdy serwer ma zmiany w innych polach, obie wersje się łączą. Gdy zmieniono to samo pole, zmiana nie nadpisuje serwera i trafia do odłożonych.
5. **To samo pole przy wysyłce:** jeśli ktoś zapisał to pole, zanim zmiana doszła na serwer, wygrywa późniejszy zapis, a jego autor widzi komunikat z nazwą pola (`conflicts` w odpowiedzi).
6. **Błędy:** 400 i 413 dzielą paczkę na pół, aż zostanie wadliwy rekord. 403 i nierozdzielny błąd odkładają zmianę. Zmiana rekordu usuniętego na podstawie RODO znika z kolejki. Odłożone nie są ponawiane. Można je pobrać albo odrzucić po potwierdzeniu. 429, 5xx i brak sieci są ponawiane. Gdy zapis do magazynu się nie uda, kolejka przechodzi do pamięci karty, zmiany są wysyłane, a zamknięcie karty ostrzega, jeśli coś zostało niewysłane.

Stan synchronizacji widać pod nazwą firmy w menu: „Zsynchronizowano”, „Niewysłane zmiany: 3”, „Brak połączenia, ponawianie…” albo „Tylko podgląd”. Licznik nie obejmuje zmian odłożonych.

SQLite ma jedno połączenie, więc w trakcie transakcji pozostałe zapytania czekają w kolejce (`server/src/db.ts`).

## API

Wszystkie zapytania zmieniające dane muszą mieć nagłówek `x-hermes: 1` (ochrona przed CSRF), a sesja jest w ciasteczku `hermes_session` (httpOnly, SameSite Lax). Błędy mają postać `{ "error": "kod", "message": "Komunikat po polsku." }`.

| Metoda i ścieżka | Kto | Działanie |
| --- | --- | --- |
| `GET /api/session` | zalogowany | Użytkownik, firma, rola, zespół, firmy użytkownika, stan AI |
| `POST /api/auth/register` | każdy (gdy `SIGNUP=open`) | Nowa firma i konto administratora |
| `POST /api/auth/login` | każdy | Logowanie; `code` przy 2FA; 10 prób na 15 minut |
| `POST /api/auth/logout`, `/switch-org` | zalogowany | Wylogowanie, zmiana firmy |
| `POST /api/auth/reset/request`, `/reset/confirm` | każdy | Link do nowego hasła (2 godziny, jednorazowy) |
| `POST /api/auth/password` | zalogowany | Zmiana hasła, wylogowanie innych urządzeń |
| `POST /api/auth/2fa/setup`, `/enable`, `/disable` | zalogowany | Weryfikacja dwuetapowa TOTP |
| `PATCH /api/me` | zalogowany | Imię i preferencje |
| `GET /api/invites/:token`, `POST …/accept` | każdy z linkiem | Podgląd i przyjęcie zaproszenia |
| `GET /api/org/members`, `PATCH`, `DELETE …/:id` | admin (odczyt: każdy) | Zespół, rola, widoczność, stanowisko, cel |
| `POST /api/org/members/:id/reset` | admin | Link do nowego hasła dla osoby (24 godziny) |
| `GET`, `POST`, `DELETE /api/org/invites` | admin | Zaproszenia ważne 7 dni |
| `PATCH /api/org` | admin | Nazwa firmy |
| `GET /api/audit` | admin | Dziennik zmian |
| `GET /api/state`, `GET /api/changes`, `POST /api/sync` | zalogowany | Synchronizacja (zapis bez roli podglądu) |
| `GET /api/export`, `POST /api/import` | admin | Kopia w formacie prototypu |
| `GET`, `DELETE /api/gdpr/contacts/:id` | admin | Dane osoby i ich trwałe usunięcie |
| `GET /api/ai/status`, `POST /api/ai/messages` | zalogowany | Hermes AI przez serwer |
| `GET /api/auth/oauth/providers` | każdy | Włączone logowania: Google, Microsoft |
| `GET /api/auth/oauth/:dostawca/start`, `…/callback` | każdy | Logowanie przez Google lub Microsoft; `?mode=link` łączy z zalogowanym kontem, `?invite=` przyjmuje zaproszenie |
| `POST /api/auth/oauth/complete`, `/totp` | w trakcie logowania | Nazwa nowej firmy, kod 2FA po logowaniu przez dostawcę |
| `GET`, `DELETE /api/me/identities` | zalogowany | Połączone konta logowania |
| `GET /api/nip/:nip` | zalogowany | Nazwa, adres i miasto firmy z Białej listy MF |
| `GET`, `POST`, `DELETE /api/org/forms` | admin | Formularze leada na stronę |
| `POST /api/public/forms/:id` | każdy (CORS) | Zgłoszenie z formularza lub webhooka: firma, kontakt, lead, notatka |
| `POST /api/client-errors` | każdy | Błąd JavaScript z przeglądarki do logu |
| `GET /api/org/mailbox`, `POST` | zalogowany (tworzy admin) | Adres BCC firmy |
| `POST /api/public/inbound/:sekret` | dostawca poczty | Wiadomość przychodząca do zapisania w historii |
| `GET`, `POST`, `DELETE /api/org/webhooks`, `POST …/:id/test` | admin | Webhooki wychodzące |
| `POST /api/offers`, `GET /api/offers?deal=`, `POST /api/offers/:id/withdraw` | zalogowany (bez podglądu) | Oferty do szansy |
| `GET /oferta/:id`, `POST /api/public/offers/:id/accept` | klient z linkiem | Strona oferty i akceptacja |
| `GET`, `PUT /api/booking` | zalogowany (zapis bez podglądu) | Moja strona umawiania: ustawienia dostępności i link |
| `POST /api/bookings/:id/cancel` | zalogowany (bez podglądu) | Odwołanie umówionego spotkania z maila do klienta |
| `GET /umow/:id`, `GET /api/public/booking/:id/slots`, `POST /api/public/booking/:id` | klient z linkiem | Strona umawiania, wolne terminy, rezerwacja |
| `GET /umow/anuluj/:token`, `POST /api/public/booking/cancel/:token`, `GET /api/public/booking/ics/:token` | klient z maila | Odwołanie i zaproszenie .ics |
| `GET /health` | każdy | Stan serwera i bazy |

## Logowanie Google i Microsoft

Gdy w konfiguracji są `GOOGLE_CLIENT_ID` i `GOOGLE_CLIENT_SECRET` (albo odpowiedniki `MICROSOFT_…`), na ekranie logowania pojawiają się przyciski „Kontynuuj z Google” i „Kontynuuj z Microsoft”. Przepływ to OpenID Connect z kodem autoryzacji i PKCE; `state` i `nonce` są jednorazowe i ważne 10 minut.

| Sytuacja | Co się dzieje |
| --- | --- |
| Konto Google lub Microsoft już połączone | Logowanie, a przy włączonej 2FA jeszcze kod z aplikacji |
| Google z potwierdzonym adresem, który ma konto w Hermesie | Połączenie kont i logowanie |
| Microsoft z adresem, który ma konto w Hermesie | Odmowa z prośbą o zalogowanie hasłem i połączenie konta w Profilu i ustawieniach, bo Microsoft nie zawsze potwierdza adres |
| Link z zaproszeniem | Przyjęcie, gdy potwierdzony adres Google zgadza się z zaproszeniem |
| Nowa osoba | Pytanie o nazwę firmy i założenie konta administratora (gdy `SIGNUP=open`) |

Konto założone przez Google lub Microsoft nie ma hasła; można je ustawić w Profilu i ustawieniach. Ostatniego sposobu logowania nie da się odłączyć.

## Kalendarz Google i Gmail

Każda osoba łączy własne konto (`google.ts`, `routes-google.ts`). Token odświeżania jest w bazie zaszyfrowany AES-256-GCM kluczem `TOKEN_KEY`. Zgodę musi dokończyć ta sama sesja, która ją zaczęła.

**Klient** to osoba, która sama albo przez firmę ma otwartego leada, szansę inną niż przegrana albo projekt inny niż anulowany. Nieznany adres z domeny takiej firmy tworzy nowy kontakt, chyba że to automat (np. `noreply@`). Sam wpis w Kontaktach nie wystarcza. Gdy ktoś zostaje klientem później, jego wcześniejsze, już sprawdzone maile się nie dopisują.

| Co | Jak działa |
| --- | --- |
| Z Google do CRM | Spotkania z klientami (14 dni wstecz, 90 naprzód; cykliczne 14 dni naprzód). Pozostałe wydarzenia i te oznaczone w Google jako prywatne to tylko zajęte godziny, bez nazw, widoczne w Hermesie dla właściciela kalendarza |
| Z CRM do Google | Własne przyszłe spotkania, około 2 sekundy po zapisie. Miejsce „Google Meet” zamienia się w link do rozmowy |
| Zmiana po obu stronach | Wygrywa Hermes. Zmiana tylko w Google przenosi też rezerwację z linku |
| Zaproszenia | Klient dostaje email od Google po kliknięciu „Wyślij zaproszenie” albo po rezerwacji z linku. Odwołanie takiego spotkania też wysyła email, dlatego Hermes prosi o drugie kliknięcie |
| Usunięcie w CRM | Usuwa z Google wydarzenie utworzone przez Hermesa. Wydarzenie utworzone w Google zostaje i nie wraca do CRM |
| Gmail | Treść pobierana jest tylko dla wiadomości z klientami (pierwszy raz 14 dni wstecz) i trafia do historii kontaktu, widocznej dla zespołu. Bez załączników |
| Wysyłka | „Napisz wiadomość” wysyła z Gmaila zalogowanej osoby |
| Odłączenie | Cofa dostęp w Google i usuwa tokeny. Wpisy w historii zostają |

Usunięcie danych osoby (RODO) nie kasuje jej wydarzeń ani wiadomości z kont Google.

API: `GET /api/google`, `GET /api/google/connect?f=calendar,gmail`, `GET /api/google/callback`, `POST /api/google/sync`, `POST /api/google/invite`, `POST /api/google/gmail/send`, `DELETE /api/google`.

## Maile

Wysyłka idzie przez dowolny serwer SMTP (`SMTP_URL`, nadawca w `MAIL_FROM`): zaproszenia, link do nowego hasła (sam albo od administratora) i poranny plan dnia. Wiadomości mają wersję tekstową i prostą wersję HTML w kolorach Hermesa. Prośba o reset dla nieznanego adresu nie wysyła maila i nie zdradza, czy konto istnieje.

## Zadania i poranny plan

Zadania (`task`) synchronizują się jak pozostałe rekordy i podlegają tym samym zasadom widoczności co ich lead lub szansa. Codziennie o `DIGEST_HOUR` (domyślnie 7:00 czasu polskiego) każda osoba z rolą administratora lub handlowca dostaje mail z zadaniami i krokami z terminem na dziś lub wcześniej, jeśli takie ma. Plan wychodzi raz dziennie (tabela `digests`); każdy wyłącza go w Ustawieniach. Pusty `DIGEST_HOUR` wyłącza wysyłkę na serwerze.

## Formularz leada i webhook

Administrator tworzy formularz w Profilu i ustawieniach (zakładka Ogólne) i dostaje adres oraz gotowy kod HTML. Adres przyjmuje zwykły formularz HTML (z polem `redirect` przekierowuje po wysłaniu na stronę podziękowania w tej samej domenie co formularz) i JSON z Zapiera, Make czy własnego skryptu. Pola: `name`, `email`, `phone`, `company`, `message`, opcjonalnie `value` i `source`. Ukryte pole `website` odsiewa boty, a limit to 20 zgłoszeń na godzinę z jednego adresu IP. Zgłoszenie tworzy albo odnajduje firmę i kontakt (po nazwie i adresie email), zakłada leada ze źródłem „Strona www”, zadaniem na dziś i administratorem jako właścicielem oraz zapisuje wiadomość w historii.

## Maile w historii przez BCC

To droga do automatycznego zapisu maili bez czekania na weryfikację dostępu do Gmaila. Każda firma dostaje adres w postaci `hermes-<losowy ciąg>@INBOUND_DOMAIN`. Handlowiec dodaje go jako ukrytą kopię, gdy pisze do klienta, albo przekazuje na niego mail od klienta.

1. Dostawca poczty przychodzącej przyjmuje wiadomość dla domeny `INBOUND_DOMAIN` i wysyła ją na `POST /api/public/inbound/<INBOUND_SECRET>`.
2. Hermes rozpoznaje firmę po adresie skrzynki. Gdy nadawcą jest ktoś z zespołu, klientami są odbiorcy; w przeciwnym razie klientem jest nadawca.
3. Każdy klient dostaje wpis „Email” w historii kontaktu (widoczny też w jego szansach i firmie), z tematem i treścią bez cytowanej odpowiedzi. Ta sama wiadomość nie zapisze się drugi raz.
4. Nieznany adres tworzy nowy kontakt; firmę Hermes przypisuje po domenie strony, pomijając darmowe skrzynki (gmail.com, wp.pl, onet.pl i podobne).

Obsługiwane formaty: Postmark Inbound (JSON), prosty JSON (`from`, `to`, `cc`, `subject`, `text`, `date`, `messageId`, np. z workera Cloudflare Email Routing) oraz formularz w stylu Mailgun. Nowy adres BCC unieważnia poprzedni.

## Webhooki (Zapier, Make)

Administrator dodaje w Profilu i ustawieniach adres `https://` i wybiera zdarzenia: `lead.created`, `lead.status_changed`, `deal.created`, `deal.stage_changed`, `deal.won`, `deal.lost`, `offer.accepted`, `meeting.booked`, `meeting.cancelled`. Zdarzenia powstają przy synchronizacji (porównanie poprzedniej i nowej wersji rekordu), przy leadach z formularza i przy akceptacji oferty. Treść to JSON z polami `event`, `label`, `at`, `org`, `data` (rekord z `company_name` i `contacts_detail`) oraz `previous` przy zmianach. Nagłówek `x-hermes-signature: sha256=…` to HMAC SHA 256 treści z sekretem pokazanym raz przy tworzeniu. Nieudana dostawa jest ponawiana raz, a wynik ostatniej widać w Ustawieniach. Firma ma najwyżej 10 webhooków. Adres musi być publiczny, a przekierowania nie są wykonywane.

## Oferty

Oferta zapisuje kopię pozycji z szansy (nazwa, ilość, jednostka, cena netto, rabat, VAT), dane sprzedawcy z Ustawień (`offer` w ustawieniach firmy), nabywcę i termin ważności. Numer ma postać `PREFIKS/RRRR/MM/NNN` z licznikiem w miesiącu. Link `/oferta/<id>` ma 24 losowe znaki i nie jest indeksowany. Pierwsze otwarcie przez klienta (bez sesji Hermesa) i akceptacja zapisują się w historii szansy; akceptacja wysyła też mail do autora i zdarzenie `offer.accepted`. Po terminie ważności albo po wycofaniu oferty nie da się zaakceptować.

## Umawianie spotkań

Każda osoba z rolą administratora lub handlowca ma własną stronę `/umow/<id>` (16 losowych znaków, bez indeksowania). Ustawienia (`booking_pages`): nazwa spotkania, czas (15 do 90 minut), dni tygodnia, godziny pracy, przerwa po spotkaniu, minimalne wyprzedzenie, liczba dni naprzód, miejsce lub link i opis. Godziny liczone są w czasie polskim, także w dniach zmiany czasu.

**Wolne terminy** to godziny pracy co 30 minut (co 15 przy spotkaniach 15 minutowych) z pominięciem potwierdzonych rezerwacji i spotkań zaplanowanych w CRM (wpisy `appt` tej osoby), z przerwą przed i po. Rezerwacja sprawdza termin ponownie, a unikalny indeks na `(user_id, start_at)` chroni przed podwójnym zapisem przy jednoczesnych kliknięciach.

**Rezerwacja w CRM:**
1. Kontakt po adresie email (bez względu na wielkość liter) albo nowy kontakt; firma po nazwie, po domenie adresu (z pominięciem darmowych skrzynek) albo nowa.
2. Spotkanie trafia do otwartej szansy tej osoby lub jej firmy, a gdy jej nie ma, do otwartego leada. Bez obu Hermes zakłada leada ze źródłem „Kalendarz”. Nowy lead, firma i kontakt mają za właściciela osobę, do której należy strona.
3. W historii powstaje wpis `appt` (umówione spotkanie z godziną końca, miejscem i `bookingId`) oraz notatka systemowa. Spotkanie jest planem rekordu, więc nie powstaje osobne zadanie.
4. Klient i handlowiec dostają potwierdzenie z zaproszeniem `.ics` (METHOD:REQUEST), a webhooki zdarzenie `meeting.booked`. Przełożenie przez handlowca wysyła klientowi zaktualizowane zaproszenie (ten sam UID, wyższy SEQUENCE) i zdarzenie `meeting.moved`.

**Odwołanie** z linku w mailu albo przez handlowca w Kalendarzu oznacza spotkanie jako odwołane, dodaje zadanie „Ustalić nowy termin spotkania”, wysyła drugiej stronie odwołanie `.ics` (METHOD:CANCEL) i zdarzenie `meeting.cancelled`. Limity: 10 rezerwacji na godzinę z jednego adresu IP na stronę, ukryte pole `website` przeciw botom. Usunięcie osoby na żądanie RODO czyści też jej dane w rezerwacjach.

## Raport tygodniowy

W poniedziałek około 8:00 administratorzy dostają podsumowanie poprzedniego tygodnia: wygrane i ich wartość, nowe leady i szanse, przegrane, otwarty lejek i szanse bez zadania, a do tego wiersz dla każdego właściciela z liczbą aktywności. Ten sam zestaw liczb dla dowolnego okresu pobierzesz w Analityce przyciskiem „Raport CSV” w module Zespół.

## Seria powitalna

Po założeniu firmy administrator dostaje mail powitalny z trzema pierwszymi krokami. W dniu 2 przychodzi podpowiedź zależna od stanu konta (import, gdy lejek jest pusty; formularz, BCC i NIP, gdy już są dane), a w dniu 5 zachęta do zaproszenia zespołu albo wskazówki pracy w zespole. Każdy krok wychodzi raz, około 10:00. `ONBOARDING_MAILS=false` wyłącza serię.

## Dane firmy po NIP

W formularzu nowej firmy przycisk „Pobierz dane z rejestru” sprawdza sumę kontrolną NIP i pobiera z Białej listy Ministerstwa Finansów nazwę (w czytelnej postaci, np. „Alfa Soft Sp. z o.o.”), adres i miasto. Na serwerze zapytanie idzie przez `/api/nip/:nip` z limitem 60 na godzinę na firmę; w trybie lokalnym przeglądarka pyta rejestr bezpośrednio, o ile na to pozwala.

## Aplikacja na telefon

Serwer udostępnia manifest, ikony i service worker, więc Hermesa można zainstalować na telefonie i komputerze („Dodaj do ekranu początkowego”). Szkielet aplikacji jest w pamięci podręcznej, a dane zawsze przychodzą z serwera; bez sieci zainstalowana aplikacja pokazuje komunikat o braku połączenia zamiast pustych danych lokalnych. Poniżej 600 px układ przechodzi na wersję telefonu: przewijane menu, kompaktowy górny pasek, panele jeden pod drugim.

## Monitoring

Każda odpowiedź ma nagłówek `x-request-id`, a komunikat o błędzie serwera podaje ten numer użytkownikowi. Błąd 500 wysyła alert na `ALERT_WEBHOOK_URL` (Slack, Teams, Discord; najwyżej jeden na minutę). Błędy JavaScript z przeglądarki trafiają do logu serwera z identyfikatorem firmy i osoby. `/health` zwraca stan bazy, czas działania, wersję i to, czy działa wysyłka maili. Logi nie zawierają ciasteczek ani nagłówka `authorization`.

## RODO

Na karcie kontaktu administrator ma sekcję „Dane osobowe (RODO)”:

- **Pobierz dane osoby** (art. 15 i 20): plik JSON z danymi kontaktu, nazwą firmy, leadami i szansami, w których występuje, oraz wpisami historii.
- **Usuń trwale** (art. 17): treść kontaktu i wpisy jego historii są zastępowane pustym znacznikiem, kontakt znika z leadów i szans, a z innych wpisów usuwane jest powiązanie z osobą.

Obie operacje, tak jak logowanie, eksport, import, zmiany rekordów i uprawnień, trafiają do dziennika zmian (Profil i ustawienia → Zespół → Dziennik zmian).

## Bezpieczeństwo

- Hasła: scrypt z solą, minimum 10 znaków; porównania w stałym czasie.
- Sesje: losowy token w ciasteczku, w bazie tylko jego skrót SHA 256; wygasają po `SESSION_DAYS`.
- 2FA: TOTP zgodne z RFC 6238 (aplikacje typu Google Authenticator), tolerancja jednego okna czasu.
- Ochrona przed CSRF nagłówkiem `x-hermes`, limit prób logowania, nagłówki `X-Content-Type-Options`, `X-Frame-Options` i `Referrer-Policy`.
- Klucz Claude API tylko w zmiennej środowiskowej serwera.

Szyfrowane kopie bazy i HTTPS opisuje [wdrożenie](wdrozenie.md).
