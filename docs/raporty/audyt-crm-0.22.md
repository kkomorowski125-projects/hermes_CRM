# Audyt CRM po wersji 0.22: perspektywa projektanta HubSpot, Pipedrive i Attio

Stan na 16 grudnia 2026, wersja 0.22.0. Odbiorca: sprzedający founder i zespół sprzedaży do 10 osób.

## Werdykt w trzech zdaniach

Hermes ma rzadką zaletę: jest zbudowany wokół **następnego kroku**, a nie wokół bazy danych. To ta sama filozofia, która zrobiła z Pipedrive produkt dla małych firm. Największe ryzyka to dziś nie brak funkcji, tylko **dwa obiekty sprzedażowe (lead i szansa), które robią prawie to samo**, **ręczne wpisywanie aktywności** do czasu integracji poczty oraz **dyscyplina danych** (daty zamknięcia, wartości, powody), od której zależy każdy raport.

## Co już jest na poziomie światowym (nie ruszać)

- Każdy otwarty rekord ma jeden następny krok z terminem, a zamknięcie kroku wymusza kolejny. To rdzeń Pipedrive i najlepszy nawyk sprzedażowy, jaki CRM może wymusić.
- Lista „Na dziś” z szybkimi akcjami (Zadzwoń, Napisz, Zrobione) na ekranie startowym.
- Strefy Wygrana i Przegrana przy przeciąganiu, wymagany powód przegranej, „dni w etapie” na karcie.
- Paleta poleceń ⌘K, skróty, cofanie zmian, scalanie duplikatów, zapisane widoki, masowe akcje.
- Prognoza ważona prawdopodobieństwem etapu i pokrycie celu.

## Usprawnienia według priorytetu

Legenda: **P1** zmienia codzienne używanie, **P2** podnosi jakość danych i raportów, **P3** dopracowanie.

### P1: codzienna praca

1. **Uprościć model lead i szansa.** Dziś lead ma firmę, kontakty, wartość, opiekuna i następny krok, czyli prawie wszystko, co szansa. Founder musi decydować „czy to już szansa?”, a dane dzielą się na dwie listy. Rekomendacja: lead jako **etap kwalifikacji** tego samego rekordu (Pipedrive Leads Inbox: jeden klik „Przenieś do pipeline” zachowuje całą historię), albo przynajmniej konwersja bez okna i bez duplikowania pól. Dla zespołów powyżej 3 osób z SDR podział ma sens; dla foundera to tarcie.
2. **Szybkość reakcji na leada liczona w godzinach, nie w dniach.** Etykieta „czeka 2 dni” jest za gruba. Przy leadach przychodzących szansa kontaktu spada bardzo szybko w pierwszej godzinie. Pokaż licznik w minutach i godzinach dla leadów ze źródeł przychodzących (formularz, strona) i wypchnij je na górę „Na dziś” z powiadomieniem.
3. **Edycja w tabeli jak w Attio i HubSpot.** Kliknięcie komórki (etap, wartość, data zamknięcia, opiekun, następny krok) powinno edytować na miejscu, bez otwierania rekordu. Dziś każdy wiersz otwiera kartę. To największa oszczędność czasu przy przeglądzie pipeline w poniedziałek.
4. **Filtry złożone zamiast samych przełączników.** Przełączniki Otwarte, Wszystkie wystarczą na start, ale zespół potrzebuje warunków typu „Etap jest Oferta i Wartość powyżej 10 tys. i brak aktywności od 14 dni”. Wzór: pasek filtrów Attio (pole, operator, wartość), zapisywany jako widok.
5. **Wskaźnik aktywności na karcie kanbanu (Pipedrive).** Mała ikona w rogu karty: czerwona gdy krok po terminie, zielona gdy zaplanowany, żółta gdy brak. Dziś ta informacja jest tekstem w środku karty, więc tablica z 30 kartami nie czyta się na pierwszy rzut oka. Do tego przełącznik gęstości kart (kompaktowa: firma, wartość, ikona aktywności).
6. **Przypomnienia o zadaniach z godziną.** Zadania z godziną istnieją od 0.20, ale nic nie dzwoni. Bez powiadomienia system nawyków traci siłę. Najpierw powiadomienia przeglądarki i PWA, potem poranny mail.
7. **Język interfejsu: jedna decyzja.** Po 0.22 menu miesza angielski (Home, Sales Activities, Projects, Pipeline) z polskim (Kontakty, Zadania). Dla polskich MŚP polecam polski w całości („Start”, „Aktywności sprzedażowe”, „Projekty”, „Tablica”), a angielską wersję zrobić jako przełącznik języka (faza 4 roadmapy). Mieszanka wygląda na niedokończoną.

### P2: jakość danych i raportów

8. **Kryteria wyjścia z etapu (HubSpot: wymagane pola etapu).** W edytorze etapów dodaj „Wymagane, żeby wejść do etapu”: np. Oferta wymaga wartości i daty zamknięcia, Negocjacje wymagają decydenta. Bez tego prognoza ważona liczy szanse z wartością 0 i bez daty.
9. **Daty zamknięcia jako dyscyplina, nie pole.** Otwarta szansa z datą zamknięcia w przeszłości to „szansa zombie” i najczęstsze źródło zawyżonych prognoz. Przegląd lejka już ją wyłapuje; brakuje oznaczenia na karcie kanbanu i w prognozie (np. „w tym 40 tys. z przeterminowaną datą”). Nowa szansa dostaje dziś domyślnie datę za 30 dni, co ukrywa brak prawdziwej daty: lepiej zostawić pole puste i wymagać go od etapu Oferta (punkt 8).
10. **Gnicie etapu ustawiane per etap (Pipedrive „rotting”).** Dziś próg „X dni w etapie” jest jeden dla wszystkich etapów (14 dni). Nowe może gnić po 3 dniach, Negocjacje po 21. Dodaj kolumnę „Alarm po X dniach” w edytorze etapów.
11. **Prawdopodobieństwa z historii, a nie z głowy.** Domyślne 10, 25, 50, 75% są zgadywane. Po około 30 zamkniętych szansach pokaż obok każdego etapu rzeczywisty odsetek wygranych z tego etapu i zaproponuj korektę. Founder dostaje prognozę opartą na własnych danych; tego nie ma ani HubSpot Starter, ani Pipedrive Essential.
12. **Powód wygranej i konkurent.** Powód przegranej już jest; powód wygranej i pole „konkurent” (lista) dają drugą połowę obrazu: dlaczego wygrywamy, z kim przegrywamy. Do tego kategoria „Brak decyzji” jako osobny powód przegranej, bo w małych firmach to zwykle najczęstszy powód i nie oznacza przegranej z konkurencją.
13. **Role kontaktów w szansie (komitet zakupowy).** Decydent, Champion, Użytkownik, Blokujący. Karta szansy powinna ostrzegać „brak decydenta” od etapu Oferta. To jeden z najprostszych sposobów na mniej przegranych w końcówce.
14. **Automatyczne powiązanie po domenie (HubSpot).** Kontakt z adresem `jan@firma.pl` powinien sam przypiąć się do firmy z domeną `firma.pl`, a nowa firma powinna dostać domenę z adresu. Mniej osieroconych kontaktów, lepsze scalanie duplikatów.
15. **Historia zmian pól (HubSpot „property history”).** Na karcie szansy: kto i kiedy zmienił wartość, etap, datę zamknięcia. Serwer ma dziennik zmian; wystarczy go pokazać przy polu. Bezcenne przy przeglądzie pipeline z zespołem („ta szansa spadła z 60 tys. do 20 tys. w zeszłym tygodniu”).
16. **„Ostatni kontakt” to nie „ostatnia aktywność”.** Notatka wpisana przez handlowca nie jest kontaktem z klientem. HubSpot rozróżnia „Last contacted” (rozmowa, mail, spotkanie) od „Last activity”. Kolumna `_last` powinna liczyć tylko kontakty dwustronne, inaczej rekord bez kontaktu od 2 miesięcy wygląda na aktywny.

### P3: dopracowanie

17. **Nagłówek kolumny kanbanu z konwersją i czasem.** Obok sumy: średni czas w etapie i odsetek przejścia do następnego etapu (HubSpot board view). Pokazuje wąskie gardło bez otwierania Analityki.
18. **Pokrycie celu na Home zamiast samej wartości lejka.** Founder chce wiedzieć „czy dowiozę miesiąc”, a nie „ile mam w lejku”. Kafel: cel, wygrane, prognoza ważona, brakująca kwota i pokrycie (dobra praktyka: lejek około 3 razy większy od brakującej kwoty).
19. **Szansa rozszerzenia przy abonamencie.** Model wdrożenie plus MRR prosi o osobny typ szansy „upsell” lub „odnowienie” powiązany z abonamentem, z własnymi etapami. To pierwszy realny powód dla kilku pipeline’ów, wcześniej niż faza 4.
20. **Pierwsze uruchomienie po usunięciu „Zacznij tutaj”.** Home jest teraz czysty, ale nowa osoba w zespole widzi same zera. Proponuję listę startową w Profilu (ta sama, którą zdjęliśmy z Home) oraz jeden przycisk „Wczytaj dane demo” w pustym stanie listy „Na dziś”. Bez tego pilot traci pierwszy dzień.
21. **Szablony karty rekordu (Attio).** Pozwól wybrać, które pola są przypięte na górze karty szansy i leada (np. wartość, data zamknięcia, decydent, następny krok). Różne firmy patrzą na różne pola.
22. **Gęstość i liczba kart.** Przy 50 i więcej szansach w etapie kanban musi ładować karty partiami i pokazywać „i 30 więcej” z filtrem, inaczej przewijanie kolumny przestaje działać.

## Szczegóły, o których łatwo zapomnieć

- **Jedna definicja „otwartej szansy” wszędzie.** Licznik w menu, suma w nagłówku pipeline, Home i Analityka muszą liczyć to samo (te same filtry opiekuna i waluty). Rozjazd o jedną szansę niszczy zaufanie do raportów szybciej niż brak raportu.
- **Usuwanie etapu to operacja na danych, nie na wyglądzie.** W 0.22 rekordy z usuniętego etapu idą etap wyżej, a historia dostaje wpis. Przy imporcie z innego CRM trzeba mapować etapy po nazwie i pokazać rekordy bez dopasowania przed importem.
- **Zmiana nazwy etapu nie może psuć raportów historycznych.** Dziś historia zapisuje tekst „Oferta → Negocjacje”. Docelowo etapy powinny mieć stałe identyfikatory, a nazwa być tylko etykietą; inaczej raport „czas w etapie” po zmianie nazwy liczy dwa różne etapy.
- **Waluta szansy a cel.** Szansa w EUR wygrana po innym kursie niż dziś powinna zapisać kurs z dnia wygranej. Inaczej przychód z zeszłego kwartału zmienia się razem z kursem.
- **Strefa czasowa terminów.** „Dziś” i „po terminie” muszą liczyć się w strefie użytkownika, a nie serwera. Przy pracy po 23:00 kroki skaczą między dniami.
- **Właściciel rekordu po odejściu handlowca.** Usunięcie osoby z zespołu przekazuje rekordy (jest), ale trzeba też przekazać otwarte zadania i spotkania oraz zachować autora historii.

## Proponowana kolejność

1. Język interfejsu (decyzja, 1 dzień).
2. Wskaźnik aktywności i gęstość kart, gnicie per etap, wymagane pola etapu (rozszerzenie edytora z 0.22, około 1 tygodnia).
3. Edycja w tabeli i filtry złożone (około 2 tygodni).
4. Szybkość reakcji na leada i przypomnienia (około 1 tygodnia).
5. Decyzja o modelu lead i szansa, po rozmowach z pierwszymi pilotami.
