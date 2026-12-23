# Roadmapa produktu

W 18 miesięcy zamieniamy klikalny prototyp Hermesa w płatny CRM dla 300 polskich firm MŚP, w których sprzedaje founder albo mały zespół.

**Obietnica sprzedażowa:** CRM, do którego nic nie wpisujesz. Maile, kalendarz i głos zapisują się same, a Hermes pilnuje, żeby każdy klient miał następny krok.

**Założenia planu:** founder jako właściciel produktu, 2 do 3 programistów, projektant na pół etatu od fazy 2. Stan na 30 października 2026.

**Audyt (wersja 0.29.3, 23 grudnia 2026):** proponowana kolejność to zaufanie do danych, prostota dla solo foundera, agent AI i automatyzacja bez ustawiania. Szczegóły i różnica względem założeń tej roadmapy: [`raporty/audyt-0.29.3.md`](raporty/audyt-0.29.3.md).

**Postęp (wersja 0.26, 16 grudnia 2026):** wersje 0.22 do 0.26 upraszczają codzienną pracę zamiast dokładać funkcje: nowa nawigacja (Home, CRM, Sales Activities, Projects, Lista / Pipeline), alarmy etapów i wymagane dane, szybsze listy, bezpieczny zapis, spójny język i dyskretny ruch. Następne kroki są w sekcji „Następnie” audytu [`raporty/audyt-crm-0.23.md`](raporty/audyt-crm-0.23.md).

**Wersja 0.21:** wersja 0.20 połączyła dwie linie rozwoju (Projekty, Zadania, abonamenty z MRR, waluty i animacje z dialerem, umawianiem spotkań, ofertami i wersją mobilną), a 0.21 wprowadziła design system Modern Precision z trybem ciemnym. Integracja z Kalendarzem Google i Gmailem jest w szkicu na gałęzi `google-integracja` i czeka na weryfikację aplikacji u Google. Aktualny stan: [stan-projektu.md](stan-projektu.md).

**Wersja 0.17:** wersja 0.17 dodaje stronę Dzwonienie z dialerem równoległym (symulacja do czasu podłączenia operatora) i trybem dzwonienia z własnego telefonu. Wersja 0.16 dodaje umawianie spotkań przez link z zapisem w CRM, co częściowo realizuje cel „kalendarz zapisuje się sam” bez czekania na integrację z Kalendarzem Google. Wersja 0.15 wprowadza design system 2.0 (Inter i Source Serif 4, chłodne neutralne barwy, lżejsze panele i tabele). Wersja 0.14 wdraża audyt użyteczności: szybkie akcje i szablony wiadomości, wynik kontaktu przy zamykaniu kroku, przegląd lejka, strona Zespół z prognozą i dolny pasek na telefonie. Fazę 1 zamyka technicznie komplet: backend, konta z 2FA, Google i Microsoft, maile, zespoły i role, AI na serwerze, RODO, dziennik zmian, szyfrowane kopie, HTTPS, monitoring, testy i CI. Z fazy 2 działa sześć z dziewięciu inicjatyw: zadania z porannym planem, dane po NIP, formularz leada, wersja na telefon, importy z innych CRM i onboarding; maile trafiają do historii przez BCC. Z fazy 3 działa pięć z ośmiu: produkty i oferty z akceptacją online, automatyzacje, masowe akcje i widoki ze scalaniem duplikatów, webhooki dla Zapiera i Make, raporty zespołu.

## Blokery: decyzje i konta po stronie foundera

Te prace czekają na decyzję albo dostęp, którego nie da się załatwić w kodzie. Wszystko, co dało się zrobić bez nich, jest gotowe.

| Bloker | Co blokuje | Co jest gotowe | Co trzeba zrobić |
| --- | --- | --- | --- |
| Serwer w UE i domena | Bramka fazy 1, piloci | Docker Compose, HTTPS z Caddy, kopie, monitoring | Wybrać dostawcę (np. Hetzner, OVHcloud), kupić domenę, uruchomić według `docs/wdrozenie.md` |
| Klucze Google i Microsoft | Logowanie jednym kliknięciem | Pełny przepływ OAuth z testami | Założyć aplikacje OAuth i wpisać klucze w `.env` |
| Dostawca maili (SMTP) i poczty przychodzącej | Zaproszenia mailem, poranny plan, seria powitalna, BCC | Wysyłka, szablony, odbiór Postmark i JSON | Założyć konto (np. Postmark), rekordy SPF, DKIM i MX |
| Weryfikacja aplikacji u Google | Synchronizacja Gmaila i Kalendarza (faza 2) | Plan awaryjny: BCC | Złożyć wniosek o zakresy Gmail i Calendar (trwa tygodniami) |
| Rejestracja aplikacji Microsoft z uprawnieniami do poczty | Synchronizacja Outlooka (faza 2) | Logowanie Microsoft, BCC | Zgoda administratora w Entra, decyzja o zakresie |
| Operator płatności i faktury VAT | Płatności i plany (faza 2, P0), program poleceń (faza 3) | Konta, firmy, role do powiązania z planem | Wybrać operatora (karta i BLIK) i sposób wystawiania faktur (np. Fakturownia, inFakt) |
| Klucze API systemów fakturowych | Integracje fakturowe (faza 3) | Oferty z pozycjami i VAT jako źródło faktury | Wybrać system i dać klucz API do konta testowego |
| Wysyłka z domeny handlowca | Sekwencje emailowe (faza 3) | Szablony maili w serwerze, zadania | Decyzja: wysyłka z Gmaila i Outlooka (po weryfikacji) albo z domeny firmy przez SMTP |
| Umowa powierzenia i regulamin | Piloci, sprzedaż | Eksport i usunięcie danych osoby, dziennik zmian | Wzór umowy powierzenia, regulamin i polityka prywatności od prawnika |
| Operator telefonii (np. Twilio) | Dialer równoległy na żywo, nagrania rozmów | Strona Dzwonienie z symulacją, tryb z własnego telefonu, zapis wyników w CRM | Wybrać operatora z numerami w Polsce, założyć konto i numer, zgoda prawnika na nagrywanie i komunikat o nagraniu |
| Klucz GUS (REGON) | Branża i wielkość firmy po NIP | Nazwa, adres i miasto z Białej listy | Wniosek o klucz do API BIR w GUS |
**Wersja 0.12:** nawyki sprzedażowe (cel dnia, seria, pętla follow-up), wdrożenia z budżetem godzin i abonamenty z MRR, odnowieniami i churnem. To przyspiesza część fazy 3 (raporty) dla firm usługowych.

**Wersja 0.11:** gotowe są moduły Projekty (delivery z tablicą faz) i Zadania (kolejka, szybkie dodawanie, zadania cykliczne), czyli większość inicjatywy „Zadania i przypomnienia” z fazy 2. Zostały powiadomienia i poranny plan dnia mailem.

**Postęp fazy 1 (wersja 0.10):** gotowe są backend z bazą, konta z 2FA i resetem hasła, zespoły z rolami i widocznością, AI na serwerze z limitami, dziennik zmian, eksport i usunięcie danych osoby, testy, CI i Docker. Zostały logowanie Google i Microsoft, wysyłka maili, wdrożenie w UE z kopiami i monitoringiem oraz program pilotażowy.

## Fazy i bramki

| Faza | Okres | Zakres | Bramka wyjścia |
| --- | --- | --- | --- |
| 1. Fundament | listopad 2026 do stycznia 2027 | Serwer, konta, zespoły, bezpieczeństwo i RODO | 10 pilotów aktywnych co tydzień przez 4 tygodnie, zero utraconych danych |
| 2. Płatna beta | luty do kwietnia 2027 | Poczta, kalendarz, zadania, płatności, importy, wersja mobilna | 30 płacących firm, 6 z 10 pilotów płaci, ponad połowa aktywności zapisuje się automatycznie |
| 3. Wzrost | maj do września 2027 | Oferty, automatyzacje, sekwencje, integracje | 150 płacących firm, odejścia poniżej 3% miesięcznie, 3 użytkowników na firmę |
| 4. Skala | październik 2027 do marca 2028 | Telefonia z AI, API, aplikacja natywna, plan Business | 300 płacących firm, 20 na planie Business |

Gdy bramki nie osiągamy, zostajemy w fazie i poprawiamy produkt zamiast dokładać funkcje.

## Jak ustalamy priorytety

- **P0, warunek sprzedaży:** bez tego firma nie może bezpiecznie powierzyć nam danych albo zapłacić.
- **P1, powód zakupu:** realizuje obietnicę „nic nie wpisujesz” albo usuwa najczęstszy powód odrzucenia.
- **P2, wzrost i retencja:** zwiększa wartość konta, liczbę użytkowników w firmie lub cenę.
- **P3, skala:** potrzebne większym klientom albo partnerom, nie pierwszym 100 firmom.

Wewnątrz poziomu decyduje wpływ (1 do 5) do nakładu (tygodnie pracy jednego programisty). Oceny weryfikujemy co miesiąc.

## Faza 1: fundament komercyjny

| Inicjatywa | Priorytet | Nakład | Zakres |
| --- | --- | --- | --- |
| Backend i baza danych | P0 | 6 tyg. | Serwer z API i bazą danych, model z prototypu, import kopii JSON |
| Konta i logowanie | P0 | 2 tyg. | Email i hasło, Google, Microsoft, 2FA, reset hasła |
| Zespoły i uprawnienia | P0 | 3 tyg. | Zaproszenia, role admin, handlowiec i podgląd, widoczność rekordów |
| Bezpieczeństwo i RODO | P0 | 3 tyg. | Serwery w UE, szyfrowanie, kopie, log zmian, eksport i usunięcie danych osoby, umowa powierzenia |
| Hermes AI na serwerze | P0 | 1,5 tyg. | Klucz API po stronie serwera, limity zużycia na firmę |
| Jakość i monitoring | P0 | 2 tyg. | Testy, CI, środowisko testowe, monitoring błędów |
| Program pilotażowy | P0 | founder | 10 firm bez opłat, rozmowa co tydzień |

## Faza 2: płatna beta

| Inicjatywa | Priorytet | Nakład | Zakres |
| --- | --- | --- | --- |
| Płatności i plany | P0 | 3 tyg. | 14 dni próby, karta i BLIK, faktury VAT, zmiana planu |
| Gmail i Kalendarz Google | P1 | 5 tyg. | Dwukierunkowa synchronizacja, maile i spotkania same w historii |
| Outlook i Microsoft 365 | P1 | 4 tyg. | To samo dla poczty i kalendarza Microsoft |
| Zadania i przypomnienia | P1 | 3 tyg. | Wiele zadań na rekord, przypisanie, powiadomienia, poranny plan dnia |
| Dane firmy po NIP | P1 | 1 tyg. | Nazwa, adres i branża z rejestru REGON |
| Importy od konkurencji | P1 | 3 tyg. | Pipedrive, HubSpot, Livespace, lepszy import CSV |
| Formularz leada na stronę | P1 | 1,5 tyg. | Wklejany formularz i webhook |
| Wersja mobilna | P1 | 3 tyg. | Pełna wersja na telefon (PWA) z głosem i listą „Na dziś” |
| Onboarding i pomoc | P1 | 2 tyg. | Przewodnik w produkcie, maile powitalne, baza wiedzy, czat |

**Hipoteza ceny:** 69 zł netto za użytkownika miesięcznie, do sprawdzenia z pilotami.

## Faza 3: wzrost

| Inicjatywa | Priorytet | Nakład | Zakres |
| --- | --- | --- | --- |
| Produkty i oferty | P2 | 4 tyg. | Katalog, pozycje w szansie, rabaty i VAT, oferta PDF z akceptacją online |
| Automatyzacje | P2 | 4 tyg. | Reguły na zmianę etapu, przydział leadów |
| Sekwencje emailowe | P2 | 4 tyg. | Szablony, kolejne wiadomości, zatrzymanie po odpowiedzi |
| Masowe akcje i widoki | P2 | 3 tyg. | Zmiany dla wielu rekordów, zapisane widoki, scalanie duplikatów |
| Integracje fakturowe | P2 | 2 tyg. | Fakturownia, inFakt, wFirma |
| Zapier, Make i webhooki | P2 | 2 tyg. | Zdarzenia i akcje dla narzędzi no code |
| Raporty zespołu | P2 | 2 tyg. | Cele per handlowiec, eksport raportów, poranny email |
| Program poleceń | P2 | 1 tyg. | Link polecający, miesiąc gratis dla obu stron |

## Faza 4: skala

| Inicjatywa | Priorytet | Nakład | Zakres |
| --- | --- | --- | --- |
| Telefonia z AI | P3 | 6 tyg. | Klik do dzwonienia, nagranie, transkrypcja i podsumowanie |
| Kilka lejków i własne obiekty | P3 | 5 tyg. | Osobne lejki, własne obiekty i relacje |
| Publiczne API | P3 | 4 tyg. | Dokumentowane API z kluczami i limitami |
| Natywna aplikacja mobilna | P3 | 8 tyg. | iOS i Android, powiadomienia, praca bez internetu |
| Plan Business | P3 | 4 tyg. | SSO, rozszerzone role, dziennik audytu, SLA |
| Wersja angielska | P3 | 3 tyg. | Tłumaczenie interfejsu i AI, waluty, formaty dat |

## Metryki sukcesu

| Faza | Metryka główna | Metryki kontrolne |
| --- | --- | --- |
| 1. Fundament | 7 z 10 pilotów aktywnych co tydzień | Zero utraconych danych, odpowiedź poniżej 300 ms |
| 2. Płatna beta | 30 płacących firm | Ponad 50% aktywności zapisane automatycznie, 60% konwersji pilotów |
| 3. Wzrost | 150 płacących firm | Odejścia poniżej 3% miesięcznie, 3 użytkowników na firmę |
| 4. Skala | 300 płacących firm | 20 firm na planie Business, 30% nowych klientów z poleceń |

Na co dzień śledzimy też odsetek otwartych szans z następnym krokiem.

## Ryzyka i plan awaryjny

- **Weryfikacja dostępu do Gmaila trwa tygodniami.** Wniosek składamy w fazie 1; do czasu akceptacji działa przekazywanie maili na adres w Hermesie (BCC).
- **Koszty AI rosną szybciej niż przychody.** Limity na firmę, tańszy model do prostych zadań, AI w wyższym planie.
- **Mały zespół, dużo integracji.** Każda integracja ma właściciela i testy; kolejną zaczynamy, gdy poprzednia jest stabilna.
- **Klienci nie chcą migrować danych.** Importy od konkurencji w fazie 2 i darmowa migracja dla pierwszych 50 firm.
- **Rozpoznawanie mowy zależy od przeglądarki.** W fazie 2 przenosimy je na serwer.

**Zależności:** synchronizacja poczty, płatności i wersja mobilna wymagają backendu i kont z fazy 1. Automatyzacje i sekwencje wymagają zadań i synchronizacji poczty z fazy 2.

**Świadomie nie robimy przed 300 firmami:** marketing automation, helpdesk, własnego modułu fakturowania, wdrożeń na serwerach klienta.
