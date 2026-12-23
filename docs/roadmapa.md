# Roadmapa produktu

Hermes mówi solo founderowi, do kogo się teraz odezwać, i pilnuje, żeby żaden klient nie zniknął.

**Dla kogo:** jedna osoba, która sprzedaje własny produkt lub usługę B2B, ma od 10 do 1000 kontaktów i na sprzedaż mniej niż 2 godziny dziennie.

**Nie dla kogo:** zespoły handlowe, call center, e-commerce i firmy, które potrzebują raportów dla zarządu.

**Stan na 23 grudnia 2026:** wersja 0.33.1. Aktualny stan kodu: [stan-projektu.md](stan-projektu.md). Część zakresu Fazy 0 dotycząca zaufania do danych jest już zrobiona.

**Audyt (wersja 0.29.3):** proponowana kolejność to zaufanie do danych, prostota dla solo foundera, agent AI i automatyzacja bez ustawiania. Szczegóły: [`raporty/audyt-0.29.3.md`](raporty/audyt-0.29.3.md). Audyt powstał przed połączeniem z 0.31, więc część ustaleń jest już nieaktualna.

## Zasady

| Zasada | Co oznacza w praktyce |
| --- | --- |
| Jedna czynność naraz | Aplikacja prowadzi do jednej sprawy, nie do pulpitu z wieloma równymi listami |
| Nawyk przed funkcją | Funkcja wchodzi, gdy wzmacnia codzienny kontakt, zaplanowane zadanie, szybką odpowiedź, zapis od razu albo cotygodniowy przegląd lejka |
| Zero prowadzenia bazy | Najpierw automatyczny zapis, potem wartość domyślna, na końcu pytanie |
| Agent proponuje, człowiek decyduje | Praca AI jest widoczna, uzasadniona i odwracalna |
| Dane są święte | Żadna zmiana nie ginie. Eksport całości jest zawsze dostępny |

Rdzeń zostaje stały: firma, osoba, lead, szansa, zadanie, aktywność oraz zasada, że każda otwarta sprawa ma kolejny krok. Dopasowanie jest w siedmiu miejscach: etapy, pola własne, playbooki, przepisy, widoki, moduły i uprawnienia agentów.

## Co już działa w 0.33

- Pytanie o kolejne zadanie przy zmianie etapu i przy zamykaniu ostatniego zadania.
- Szybkie dodanie leada, kolejka zadań na kartach rekordów, skróty i tryb ciemny.
- Serwer z kontami, synchronizacją, importem CSV i umawianiem spotkań.
- Kalendarz Google i Gmail: spotkania i emaile z klientami trafiają do historii.
- Okno zadania z tytułem bez ramki, pigułkami i „Dodaj kolejne” (weszło z `main` 21 grudnia).

## Fazy

| Etap | Wersja | Co dostaje użytkownik | Okres |
| --- | --- | --- | --- |
| 0. Zaufanie | 0.32 | Dane nie giną, jest kopia lokalna, follow-up mieści się na ekranie, import rozumie prawdziwą bazę | I do II 2027 |
| 1. Jeden stan | 0.40 | Telefon i laptop razem, jedna liczba zadań | III do IV 2027 |
| 2. Dziś | 0.50 | Jedna najważniejsza czynność, follow-up w dwóch ruchach, pięć pozycji menu | V do VII 2027 |
| 3. Twoje 20% | 0.60 | Pakiety startowe, playbooki, przepisy, pola własne (kalendarz Google gotowy w 0.33) | VII do IX 2027 |
| 4. Agenci | 0.70 | Skrzynka propozycji, dostęp dla własnego agenta, trzech agentów wbudowanych | IX do XI 2027 |
| 5. Dla founderów | 1.0 | Hosting, samodzielny start, pierwsi testerzy | XI do XII 2027 |

Daty są szacunkiem, nie zobowiązaniem. Przed budową Fazy 2 Hermes ma być używany w codziennej sprzedaży.

### Najkrótsza droga do sprzedaży

Do codziennej pracy na prawdziwych leadach wystarczy Faza 0 w zakresie zaufania, kopii, okna follow-upu, zapisu kontaktu i importu. Reszta Fazy 0 może poczekać.

## Bramki

| Bramka | Pytanie | Jeśli nie |
| --- | --- | --- |
| A, po starcie sprzedaży | Czy Hermes jest używany w 8 z 10 dni roboczych? | Usuń przyczynę, nie buduj dalej |
| B, 30 dni po Fazie 2 | Czy follow-upy są na czas i żadna zmiana nie zginęła? | Popraw rdzeń, odłóż agentów |
| C, 30 dni z pięcioma founderami | Czy większość zostaje i część płaci? | Hermes zostaje narzędziem właściciela |

## Czego świadomie nie budujemy

| Nie | Zamiast tego |
| --- | --- |
| Kreator automatyzacji | Gotowe przepisy z parametrami |
| Własne obiekty i wiele lejków | Pola własne, widoki, moduły |
| Masowe sekwencje maili | Pojedyncze, przygotowane follow-upy |
| Dialer równoległy jako rdzeń | Telefon jednym kliknięciem |
| Kreator raportów | Kilka liczb i tygodniowe podsumowanie |
| Role i uprawnienia zespołu | Jedna osoba i jej agenci |
| Czat AI jako główny ekran | Propozycje tam, gdzie trwa praca |
| Aplikacja natywna | PWA |

Nowa funkcja wchodzi, gdy wzmacnia jeden z nawyków sprzedaży i działa bez ustawień.

## Blokery: decyzje i konta po stronie foundera

Te prace czekają na decyzję albo dostęp, którego nie da się załatwić w kodzie.

| Bloker | Co blokuje | Co jest gotowe | Co trzeba zrobić |
| --- | --- | --- | --- |
| Serwer w UE i domena | Praca z telefonu, kalendarz, testerzy | Docker Compose, HTTPS z Caddy, kopie, monitoring | Wybrać dostawcę, kupić domenę, uruchomić według `docs/wdrozenie.md` |
| Klucze Google i Microsoft | Logowanie jednym kliknięciem | Pełny przepływ OAuth z testami | Założyć aplikacje OAuth i wpisać klucze w `.env` |
| Dostawca maili (SMTP) | Zaproszenia, potwierdzenia spotkań, poranny plan | Wysyłka, szablony, odbiór Postmark i JSON | Założyć konto i rekordy SPF, DKIM oraz MX |
| Klucze Google dla Kalendarza i Gmaila | Synchronizacja na serwerze | Pełna integracja z testami | Projekt w Google Cloud według `docs/wdrozenie.md` |
| Weryfikacja aplikacji u Google | Udostępnienie integracji ponad 100 osobom | Do 100 osób nie jest wymagana | Wniosek o zakresy, a dla czytania Gmaila coroczny audyt |
| Umowa powierzenia i regulamin | Praca z danymi innych founderów | Eksport i usunięcie danych osoby, dziennik zmian | Dokumenty od prawnika |
| Klucz GUS (REGON) | Branża i wielkość firmy po NIP | Nazwa, adres i miasto z Białej listy | Wniosek o klucz do API BIR w GUS |

Na start na Macu te blokery nie zatrzymują codziennej sprzedaży.

## Ryzyka

- **Dwa produkty, jeden founder.** Do marca 2027 pierwszeństwo ma sprzedaż własnego produktu. Hermes dostaje tylko to, co pomaga tej sprzedaży.
- **Budowanie bez rozmów.** Przed Fazą 3 potrzebne są rozmowy z solo founderami o ostatnim utraconym follow-upie.
- **Koszt AI.** Limit na agenta, reguły wybierają sprawy, model pisze i wyciąga fakty.
- **Zgody na kontakt.** Status zgody i „nie kontaktować”, bez masowej wysyłki.

## Decyzje otwarte

1. Język menu: rekomendacja to całość po polsku.
2. Hosting: na start wystarczy Mac. Telefon i kalendarz wymagają serwera w UE.
