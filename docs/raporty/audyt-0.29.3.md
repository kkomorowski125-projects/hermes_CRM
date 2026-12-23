# Audyt Hermes CRM 0.29.3

Data: 23 grudnia 2026. Zakres: aplikacja (`index.html`), serwer, dokumentacja, zgodność z celem produktu. Badana była wersja 0.29.3 połączona z nowym oknem zadania z `main`.

**Wniosek:** Hermes to szybki i stabilny CRM z dobrymi nawykami sprzedaży, ale jeszcze nie agentic. AI odpowiada na pytania i pisze teksty, a nie wykonuje pracy. Interfejs urósł ponad potrzeby jednej osoby. Zanim powstaną nowe funkcje, trzeba zamknąć ryzyka utraty danych.

## Ocena celów

| Cel | Ocena | Dlaczego |
| --- | --- | --- |
| Szybki | 5/5 | Start ok. 0,44 s, widoki 8 do 32 ms; przy 3 000 szans najwolniejszy widok 351 ms |
| Dobre nawyki | 4/5 | Obowiązkowy następny krok, „Na dziś” z zaległymi na górze, kolejka zadań; brakuje pytania o wynik po rozmowie |
| Intuicyjny | 3,5/5 | Dobre ⌘K, cofanie i telefon; menu miesza polski z angielskim, Lead i Szansa to dwa podobne pipeline’y |
| Prosty i minimalistyczny | 2,5/5 | 13 pozycji menu, w tym Zespół i symulowany dialer u jednej osoby |
| Automatyzacja | 2,5/5 | Reguły działają, ale trzeba je ustawić ręcznie; akceptacja oferty nie zmienia etapu ani następnego kroku |
| AI-native i agentic | 1,5/5 | Brak narzędzi, brak akcji z polecenia, cały CRM wysyłany przy każdym pytaniu |

Oceny są autorskie, oparte na testach i przeglądzie kodu, bez badań z użytkownikami.

## Wyniki testów

- 29 z 29 plików testów frontendu i 40 z 40 testów serwera (SQLite) przechodzi, składnia i typy bez błędów. PostgreSQL sprawdza CI.
- 15 widoków i 5 kart rekordów na komputerze i telefonie: 0 błędów JavaScript, brak poziomego przewijania.
- Wstrzyknięcie kodu w pola rekordów: 0 wykonań.
- Dostępność (axe, WCAG A i AA): przycisk `.side-tip` bez nazwy, 12 zagnieżdżonych kontrolek na liście zadań, 9 błędnych atrybutów ARIA w ustawieniach.
- `animacje.test.js` zależał od dnia miesiąca i 23 grudnia nie przechodził. Przyczyną były dane demo, nie aplikacja. Test jest poprawiony.

## Potwierdzone problemy

Stan w wersji 0.33.1: problemy P0 (1 do 5) są naprawione. Punkty 6 i 7 są nadal otwarte, punktów 8 i 9 nie sprawdzano ponownie.

| Nr | Problem | Skutek | Priorytet |
| --- | --- | --- | --- |
| 1 | Synchronizacja nadpisuje cały rekord | Zmiana kolegi w innym polu tej samej szansy znika bez ostrzeżenia | P0 |
| 2 | Praca offline w trybie z serwerem jest tylko w pamięci karty | Po odświeżeniu zmiany znikają (przeglądarka ostrzega przed zamknięciem) | P0 |
| 3 | Transakcje SQLite dzielą jedno połączenie | Błąd jednego żądania może wycofać zapis innego, już potwierdzony | P0 |
| 4 | Limit odpowiedzi AI obejmuje też myślenie, a powód zakończenia nie jest sprawdzany | Ucięty mail wygląda na gotowy, czasem przychodzi pusta odpowiedź | P0 |
| 5 | Pozycje oferty w EUR mają podpis „zł” | Klient widzi złą walutę obok sum w euro | P0 |
| 6 | AI dostaje kwoty w EUR jako złote; serwer ucina kontekst dużego CRM | Błędne odpowiedzi AI | P1 |
| 7 | Akceptacja oferty tylko dopisuje historię | Founder ręcznie zmienia etap i następny krok | P1 |
| 8 | `index.html` z serwera bez kompresji i ETag | 949 KB zamiast ok. 275 KB (Caddy kompresuje) | P2 |
| 9 | Dane lokalne mają limit ok. 5 MB | 3 000 szans z historią zajmuje 59% limitu | P2 |

Punkt 4 sprawdzono na atrapie API, bez prawdziwego klucza. Ustalenia dotyczące bezpieczeństwa są w osobnym raporcie dla właściciela, bo repozytorium jest publiczne.

## Kierunek rozwoju

Numery wersji są z dnia audytu. „Zaufanie” trafiło na serwer w 0.32.0, a synchronizacja Gmaila i Kalendarza z punktu 4 weszła w 0.33.0. Pozostałe etapy dostaną kolejne numery.

1. **Zaufanie (0.30):** punkty 1 do 5 i ustalenia bezpieczeństwa. Bramka: żaden potwierdzony zapis nie ginie.
2. **Prostota (0.31):** tryb solo z menu Dziś, Pipeline, Kontakty, Kalendarz, reszta włączana w ustawieniach; jeden język menu; Lead jako pierwszy etap zamiast osobnego pipeline’u (do decyzji).
3. **Agent (0.32):** AI z narzędziami (znajdź, dodaj zadanie, zmień etap, zaplanuj spotkanie, przygotuj mail). Każda zmiana jako propozycja do zatwierdzenia i z cofnięciem.
4. **Automatyzacja bez ustawiania (0.33):** gotowe follow-upy, pytanie o wynik po rozmowie, oferta zmienia etap, synchronizacja Gmaila i Kalendarza.

Nie teraz: dialer na żywo, rozbudowa projektów i abonamentów, funkcje dla dużych zespołów.

Roadmapa od 0.32.0 opisuje solo foundera, zgodnie z celem produktu.
