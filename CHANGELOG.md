# Historia zmian

Format według [Keep a Changelog](https://keepachangelog.com/pl/1.1.0/). Wersje przed 1.0 to etapy prototypu.

## [Nieopublikowane]

### Dodane
- Karta leada, szansy i projektu: panel **Zadania** na górze prawej kolumny, z odhaczaniem, szybkim dodawaniem (rodzaj i termin jednym kliknięciem) i umówionymi spotkaniami.
- **Właściciel** także przy firmach i kontaktach. Każdą listę (firmy, kontakty, leady, szanse, projekty) można sortować i filtrować według właściciela, a zaznaczonym rekordom zmienić go naraz. Filtr „Bez właściciela” pokazuje resztę.
- Sortowanie list na telefonie.

### Usunięte
- Osobne pole **„Następny krok”**. Plan klienta to jego otwarte zadania i spotkania. Dotychczasowe kroki otwartych rekordów zamieniają się w zadania z tą samą treścią i terminem przy pierwszym otwarciu aplikacji. Import nadal rozumie kolumnę „Następny krok”.
- Symulacja dialera równoległego, wybór trybu i przykładowa lista 40 firm. Leady z tej listy zostają w bazie, ale Hermes nie dodaje ich do dzwonienia.

### Zmienione
- **Dzwonienie** to prosta sesja z Twojego telefonu. Start otwiera połączenie z pierwszą osobą, a zapis wyniku od razu z kolejną. „Dzwoń po kolei” można wyłączyć.
- Ekran rozmowy: skrypt po lewej, duża notatka po prawej i jedna lista rozwijana z wynikiem. Zamiast 11 wyników jest 7. „Nie teraz” to „Oddzwonić” za 3 miesiące, „Zajęte” to „Nie odebrano”, a „Nie dzwonić więcej” to pole przy „Nie zainteresowany”.
- „Nie odebrano” zapisuje się jednym kliknięciem, a „Cofnij” przywraca stan sprzed zapisu.
- Przed zapisem widać, co Hermes zrobi. Propozycje spotkań są z różnych dni i pór, można też wpisać własny termin.
- Lista do dzwonienia pokazuje ostatni kontakt i licznik telefonów z dziś. Słuchawka przy osobie zaczyna sesję od niej.
- „Opiekun” nazywa się teraz **„Właściciel”**.
- Historia aktywności: co zrobiono, z jakim efektem, z kim i o której. Zadanie i jego wynik to jeden wpis, a zmiany etapu są mniej widoczne.
- „Produkty i oferta” w lewej kolumnie, pod firmą.
- Zmiana etapu pyta o zadanie tylko wtedy, gdy rekord żadnego nie ma albo brakuje wymaganych danych. W pozostałych przypadkach wystarczy „Cofnij”.
- Przegrana szansa i odrzucony lead zamykają swoje otwarte zadania. Konwersja przenosi zadania leada na szansę.
- Import nie tworzy już zadań na dziś dla każdego rekordu. Rekordy bez zadania w pliku czekają na Home.
- Serwer: zgłoszenie z formularza i odwołane spotkanie tworzą zadanie, a raport tygodniowy liczy szanse bez zadania.
- Usunięcie osoby z zespołu przekazuje administratorowi także jej firmy i kontakty.
- README, stan projektu, roadmapa i raport audytu opisują wersję 0.33.1.
- Nowsze biblioteki serwera (Fastify 5.12, TypeScript 7.1) i narzędzia testowe (jsdom 31). Znikają dwie zgłoszone luki w narzędziach testowych.

### Naprawione
- Kolejka zadań nie pomija już zadania po oknie „Co dalej?”.
- Powiadomienie z przyciskiem po zniknięciu nie przechwytuje już kliknięć na dole ekranu. Dotąd potrafiło zablokować np. „Utwórz szansę”.
- Zaakceptowana oferta przenosi szansę do ostatniego otwartego etapu i dodaje zadanie na dziś. Wygraną nadal zatwierdza człowiek.
- Hermes AI zna walutę każdej kwoty i dostaje skrót najważniejszych rekordów zamiast całej bazy. Liczby i sumy obejmują wszystko.
- Notatka głosowa na serwerze z włączonym AI korzysta z niego także bez klucza w przeglądarce.
- Serwer odrzuca rekordy z błędną kwotą, datą albo tekstem i sprawdza adresy webhooków oraz przekierowań formularza.
- Dzwonienie nie zapisuje już zmyślonych wyników przy prawdziwych leadach.
- Nieodebrany telefon wraca na listę najwyżej raz, a notatka przy nieodebranym nie ginie.
- „Nie dzwonić więcej” działa też wtedy, gdy ta sama osoba czeka w sesji przy innym leadzie.

## [0.33.1] · 23 grudnia 2026

### Zmienione
- Kalendarz Google i Gmail: do CRM trafiają tylko spotkania i emaile z klientami, czyli osobami lub firmami z otwartym leadem, szansą albo projektem. Dotąd wystarczał sam wpis w Kontaktach.
- Wydarzenie oznaczone w Google jako prywatne nie trafia do CRM, nawet gdy uczestniczy w nim klient. Blokuje tylko godziny.
- Automatyczni nadawcy (np. `noreply@`) z domeny klienta nie tworzą nowych kontaktów.

### Naprawione
- W Ustawieniach działają przyciski „Odłącz” i „Synchronizuj teraz” przy koncie Google oraz „Test” i „Usuń” przy webhookach. Dotąd kliknięcie nic nie robiło.
- Dostęp cofnięty w ustawieniach konta Google Hermes rozpoznaje przy najbliższej synchronizacji i proponuje ponowne połączenie.
- Odłączenie w trakcie synchronizacji zatrzymuje ją i nie zostawia zajętych godzin.
- Spotkanie, w którym klient nie był pierwszym zaproszonym gościem, było pomijane.

## [0.33.0] · 23 grudnia 2026

### Dodane
- Kalendarz Google: spotkania w obie strony, link Google Meet, zaproszenia wysyłane przez Google, zajęte godziny w linku do umawiania i przy planowaniu spotkania.
- Gmail: emaile z klientami z CRM zapisują się w historii kontaktu, a „Napisz wiadomość” wysyła z Gmaila zalogowanej osoby.
- Ustawienia: łączenie, synchronizacja i odłączenie konta Google. Integrację włączają `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` i `TOKEN_KEY`.
- Publiczna polityka prywatności pod `/prywatnosc`, wymagana przez Google. Kontakt ustawia `PRIVACY_CONTACT`.

### Naprawione
- Dane doczytywane w tle nie kasują tekstu wpisywanego właśnie w Ustawieniach, na przykład nowego hasła.
- Bez internetu otwiera się aplikacja także wtedy, gdy ostatnio odwiedzoną stroną był link do umawiania albo polityka prywatności.

## [0.32.0] · 23 grudnia 2026

Połączenie dwóch linii rozwoju: wersji z serwera (0.31.0 z późniejszymi poprawkami) i wersji „Zaufanie” z GitHuba.

**Uwaga o numerach:** numer 0.30.0 nadano dwa razy. Na serwerze oznaczał zadania wzorem Todoist, na GitHubie wydanie „Zaufanie”. Oba wpisy są niżej, a od 0.32.0 jest jedna linia.

### Łączenie zmian
- Zmiany dwóch osób w różnych polach tego samego rekordu łączą się także wtedy, gdy jedna z nich czekała w kolejce niewysłanych zmian. Odłożona zostaje tylko zmiana tego samego pola.
- Kolejka niewysłanych zmian w IndexedDB zastępuje kopię w `localStorage` z wydania „Zaufanie”.
- Zmiana odrzucona, bo dane usunięto na podstawie RODO, znika z kolejki i nie zostaje na urządzeniu.

### Bezpieczeństwo
- Nazwa etapu nie może już uruchomić kodu na karcie leada i szansy. Nazwy etapów i faz z importu są skracane do 60 znaków, puste odpadają, a kolor pochodzi tylko z palety.
- Limity prób działają na konto i na adres: logowanie, rejestracja, reset hasła, zaproszenia, zmiana hasła i 2FA. Serwer wierzy nagłówkowi `X-Forwarded-For` tylko od sieci z `TRUST_PROXY`.
- Logowanie i prośba o reset hasła nie zdradzają, czy konto istnieje. Logowanie hasłem na konto założone przez Google lub Microsoft daje zwykłą odmowę zamiast błędu serwera.
- Docker Compose wystawia port 3000 tylko lokalnie. Z internetu wchodzi się przez Caddy.
- Aktualizacja `nodemailer` do 11.1 i `semver`.

### Dodane
- Kolejka niewysłanych zmian w przeglądarce. Notatka zostaje po wygaśnięciu sesji, braku sieci i przeładowaniu karty, a po zalogowaniu wraca na serwer. Każda karta pilnuje własnych wpisów. Odłożoną zmianę można pobrać albo odrzucić.
- Licencja MIT (`LICENSE`).
- `docs/przewodnik-techniczny.md`: wprowadzenie dla programisty (architektura, uruchomienie, dług techniczny, pierwsze zadania).
- `tools/screenshots.js`: odtwarza wszystkie 33 zrzuty z `docs/img` w headless Chrome, bez dodatkowych zależności. Zastępuje `tools/screenshots.py` (Playwright).
- Dependabot: cotygodniowe aktualizacje zależności aplikacji i serwera, comiesięczne GitHub Actions i obrazu Docker.

### Naprawione
- Ustawienia: opisy przy polach wyboru („Wysyłaj mi plan dnia”, zdarzenia webhooków) nie nachodzą na siebie. Panele wszystkich zakładek mają tę samą szerokość.
- Wykres MRR ma widoczne słupki we właściwych proporcjach. W Analityce na telefonie miesiące stoją pod swoimi słupkami.
- Tryb ciemny: przyciski z ikoną i wybór waluty nie mają szarego tła systemowego, a pasek o konflikcie zapisu zasłania treść pod spodem. Na telefonie pasek nie przykrywa menu.
- Średnie szerokości okna: dostępność w kalendarzu, zakładki listy projektów, znaczniki na kartach, zmiany MRR, źródła leadów i pole wyszukiwania mieszczą się w swoich ramkach.

### Zmienione
- Wskaźnik synchronizacji pokazuje liczbę niewysłanych zmian. Przy konflikcie zostaje nowsza wersja z serwera, a lokalna zmiana jest do pobrania.
- Przycisk zamknięcia w oknie zadania ma ten sam wygląd co w pozostałych oknach, z większym polem kliknięcia na telefonie.
- Link w `CONTRIBUTING.md` prowadzi do aktualnej sekcji zasad w roadmapie.
- Wersja serwera zrównana z aplikacją. `npm run check` porównuje obie wersje.
- **Nowe okno zadania.** Tytuł duży i bez ramki, pod nim jedna linijka opisu. Typ na jednym pasku, termin z szybkich przycisków (Dziś, Jutro, Za 3 dni robocze, poniedziałek) albo z kalendarza, godzina wpisywana lub wybierana z listy (rozumie 9, 930, 14.30). Priorytet zmieniany kliknięciem, odpowiedzialny, powtarzanie i powiązanie jako pigułki bez etykiet. Przełączniki „Dodaj kolejne” (po zapisie otwiera puste okno dla tego samego klienta) i „Już zrobione”, zapis klawiszem ⌘ albo Ctrl z Enter.
- Metadane pakietów (licencja, repozytorium, Node.js 22), aktualny stan projektu i roadmapy.
- Dokumentacja opisuje wersję 0.26: Home, sekcje panelu, Lista / Pipeline, Profil i ustawienia, nowe nazwy z audytu językowego. Wszystkie zrzuty ekranu odświeżone.
- Audyty i raporty przeniesione do `docs/raporty/`, z wersją w nazwie pliku.

## [0.30.0 „Zaufanie”] · 23 grudnia 2026

Wydanie tylko na GitHubie: naprawione problemy P0 z audytu `docs/raporty/audyt-0.29.3.md`.

### Poprawione
- Zmiany dwóch osób w różnych polach tego samego rekordu łączą się. Wcześniej późniejszy zapis kasował wcześniejszy. Gdy obie osoby zmienią to samo pole, autor późniejszego zapisu widzi komunikat.
- Zmiany zrobione bez połączenia przetrwają odświeżenie, zamknięcie karty i wygaśnięcie sesji. Trafiają na serwer po ponownym otwarciu.
- Zapis z otwartego formularza nie cofa zmiany, którą ktoś zrobił w międzyczasie.
- SQLite: błąd jednego żądania nie wycofuje już potwierdzonego zapisu innego.
- Hermes AI: więcej miejsca na odpowiedź, ostrzeżenie przy uciętej, podany powód przy pustej lub odmownej.
- Oferta online pokazuje wartość pozycji w walucie szansy, nie zawsze w złotych.
- Dane usunięte na podstawie RODO nie wracają ze starej, otwartej karty.
- Serwer podaje właściwy numer wersji w `/health` (0.29.3 zamiast 0.21.0).
- Test animacji nie zależy już od dnia miesiąca.

### Bezpieczeństwo
- Serwer nie ufa już domyślnie nagłówkowi `X-Forwarded-For`, więc nie da się nim obejść limitu prób. **Za Caddy lub innym proxy ustaw `TRUST_PROXY`** (`docs/wdrozenie.md`).

### Dodane
- Audyt wersji 0.29.3: `docs/raporty/audyt-0.29.3.md`.

## [0.31.0] · 18 grudnia 2026

Kolejka zadań jak w HubSpocie: prowadzi ekran po ekranie przez karty rekordów.

### Dodane
- Zadanie leada, szansy albo projektu otwiera w kolejce pełną kartę tego rekordu (historia, kontakty, pole wpisu), a kolejne zadanie przełącza ekran automatycznie.
- Pasek kolejki nad kartą: pozycja „Zadanie 3 z 7”, postęp, treść zadania z typem, priorytetem, terminem i notatką, Zrobione i dalej, Pomiń, Przełóż (jutro, 3 dni, tydzień), Edytuj, Poprzednie, Zakończ oraz podgląd następnego zadania. Po przewinięciu pasek robi się zwarty i zostaje u góry.
- Bieżące zadanie jest wyróżnione na karcie (lista zadań albo blok „Następny krok”).
- Klawisz ← wraca do poprzedniego zadania i cofa jego licznik w podsumowaniu.
- Otwarcie innego rekordu w trakcie kolejki: pasek proponuje „Wróć do zadania”. Zadanie zamknięte kółkiem na karcie: pasek proponuje „Dalej”, a podsumowanie je liczy.

### Zmienione
- Zadania bez leada, szansy ani projektu (bez rekordu, przy firmie albo kontakcie) zostają na dotychczasowym ekranie kolejki z kontekstem.
- Esc i „Zakończ” wracają do Zadań, a nie do ostatniej karty.
- Enter na przycisku nie zamyka już zadania w kolejce.

## [0.30.1] · 18 grudnia 2026

Przegląd CTO i UX/UI zadań: `docs/raporty/przeglad-cto-ux-zadania-0.30.md`.

### Dodane
- Rozpoznane fragmenty szybkiego dodawania są wyróżnione kolorem w samym polu, w tych samych kolorach co pigułki pod nim.
- Gesty na liście Zadań na telefonie: w prawo zrobione, w lewo przełóż (zaległe na dziś, pozostałe na jutro).
- „Wszystkie na dziś” w sekcji Zaległe na ekranie Home.
- Podpowiedź „Upuść na dzień, aby przełożyć” przy przeciąganiu zadania.

### Zmienione
- Termin zadania jest w linii pod tytułem, a nie w prawej kolumnie.
- Przyciski przełożenia po najechaniu leżą nad wierszem i nie przestawiają tekstu.
- Na telefonie nagłówek „Po terminie” pokazuje same przyciski.
- Bez tekstu pomocy pod polem szybkiego dodawania na stronie Zadania (podpowiedź jest w samym polu i w pigułkach).

### Poprawione
- Pierścień „Cel dnia” znów pokazuje postęp (brakowało koloru linii).
- Klawisz Q nie przejmuje skrótów w trakcie sesji dzwonienia.
- „w piątek” wpisane w piątek oznacza przyszły piątek, a nie dziś.

## [0.30.0] · 18 grudnia 2026

Zadania wzorem Todoist. Analiza i decyzje: `docs/raporty/zadania-wzorem-todoist-0.30.md`.

### Dodane
- Kolory terminów jak w Todoist: po terminie czerwony, dziś zielony, jutro bursztynowy, do tygodnia fioletowy z nazwą dnia.
- „Przełóż wszystkie: Na dziś / Na jutro” w sekcji Po terminie, z Cofnij.
- Klawisz Q: szybkie dodawanie zadania z każdego ekranu (na karcie rekordu zadanie trafia do niego).
- Klik w rozpoznany element szybkiego dodawania zostawia go w treści jako zwykły tekst.
- Nowe wyrażenia: rano, w południe, po południu, wieczorem, za 2 h, w przyszłym tygodniu, przyszły piątek, w weekend, koniec miesiąca, bez terminu.
- Powtarzanie: w dni robocze, co 2 tygodnie, co poniedziałek / w każdy piątek.
- Przeciąganie zadania na dzień w pasku tygodnia.

### Zmienione
- Zaległe zadanie ma w wierszu przycisk „Dziś” zamiast „+3 dni”.
- Rozpoznane elementy szybkiego dodawania mają wygląd pigułek (wcześniej bez tła i odstępów).

## [0.29.3] · 16 grudnia 2026

Test QA umawiania spotkań: raport w `docs/raporty/testy-qa-umawianie-0.29.md`.

### Poprawione
- Strona dla klienta na telefonie przewija do listy godzin po wyborze dnia i do początku karty po „Dalej” oraz po potwierdzeniu. Wcześniej godziny pojawiały się pod krawędzią ekranu.
- Podgląd strony dla klienta nie wychodzi już 30 px poza ekran.
- Błąd w formularzu klienta pokazuje się przy polu (czerwona ramka, komunikat pod spodem), kursor trafia do błędnego pola, a poprawianie od razu zdejmuje błąd.
- Miesiąc bez wolnych terminów pokazuje komunikat zamiast godzin z innego miesiąca.
- Link telefonu w karcie spotkania ma numer kierunkowy.

### Dodane
- Podpowiedź literówki w popularnej domenie emaila („Czy chodziło o jan@gmail.com?”), poprawka jednym kliknięciem.
- „Cofnij” po odwołaniu spotkania i po oznaczeniu „Nie odbyło się”. Odwołanie rezerwacji z linku (z serwerem) wymaga drugiego kliknięcia, bo wysyła email do klienta.
- Fokus na nagłówku „Spotkanie umówione” dla czytników ekranu.

## [0.29.2] · 16 grudnia 2026

### Poprawione
- Podgląd strony dla klienta: po wyborze terminu karta z formularzem zwijała się do paska wysokiego na 36 px. Przyczyną była klasa `in` karty, którą CRM stylował jak pole tekstowe. Klasy stanu strony klienta mają teraz prefiks `bkp-`. Strona na serwerze nie miała tego błędu.
- Formularz klienta jest krótszy: imię i nazwisko, email, telefon i krótki opis (opcjonalnie). Telefon jest wymagany przy każdym typie spotkania, w aplikacji i na serwerze. Pole Firma zniknęło z formularza (API dalej je przyjmuje).

### Dodane
- `tools/podglad.py`: lokalny podgląd z nagłówkiem `Cache-Control: no-store`. Przeglądarka nie trzyma już starej wersji `index.html` po zmianach.

## [0.29.1] · 16 grudnia 2026

### Poprawione
- „Umów spotkanie” w Kalendarzu nie wymaga już istniejącej szansy ani leada. W pustym CRM okno od razu proponuje nową osobę: imię, firma, email, telefon. Hermes zakłada kontakt, firmę i leada ze źródłem „Kalendarz”, a ten sam email nie tworzy duplikatu.
- Na liście „Z kim” są teraz szanse, leady i wszystkie kontakty. Kontakt z otwartą szansą albo leadem dostaje spotkanie przy tym rekordzie, kontakt bez nich przy sobie.
- Komunikat przy braku wyboru mówi wprost, czego brakuje, i ustawia kursor w polu.

## [0.29.0] · 16 grudnia 2026

Kalendarz jak w prawdziwym kalendarzu: tydzień na siatce godzin, przekładanie spotkań i dopracowany proces umawiania po testach z perspektywy handlowca i klienta. Spotkania zapisują się w Kalendarzu Hermesa; synchronizacja z Kalendarzem Google to kolejny etap.

### Dodane
- **Widok tygodnia** w zakładce Spotkania: siatka godzin z Twoimi godzinami pracy w tle, spotkania jako bloki (umówione przez link na zielono, odbyte wyszarzone), linia „teraz”, święta w nagłówku dnia. Kliknięcie wolnego miejsca otwiera „Umów spotkanie” na tę godzinę, a podgląd pod kursorem pokazuje, jaka to godzina. Przełącznik Tydzień / Lista; na telefonie domyślnie lista.
- **Karta spotkania**: kliknięcie spotkania pokazuje termin, miejsce, osobę z emailem i telefonem oraz działania: Przełóż, Zaproszenie, Odwołaj, Otwórz kartę, a po terminie Odbyło się / Nie odbyło się.
- **Przełóż spotkanie**: nowy termin z Twojej dostępności albo dowolny. Następny krok przesuwa się razem ze spotkaniem, w historii zostaje wpis, a zaproszenie `.ics` ma ten sam identyfikator i wyższy numer wersji, więc kalendarz klienta przesuwa wpis zamiast dodać nowy. Na serwerze klient spotkania z linku dostaje mailem nowe zaproszenie (`POST /api/bookings/:id/move`, webhook `meeting.moved`).
- **Święta**: dni wolne od pracy w Polsce (z Wielkanocą, Bożym Ciałem i Wigilią od 2025) są zamknięte na stronie klienta i w podpowiedziach. Przełącznik „Bez świąt” w zasadach rezerwacji.
- Test `tests/kalendarz-0.29.test.js` i test serwera dla świąt, telefonu i przełożenia. Zrzuty `kalendarz-tydzien`, `kalendarz-spotkanie`, `kalendarz-przeloz`.

### Zmienione
- „Umów spotkanie” zaczyna od rodzaju spotkania: typ wypełnia nazwę, czas i miejsce, „Inne” zostawia pola wolne. Doszło pole Temat. Zmiana czasu nie gubi wybranej godziny.
- Ostrzeżenia przy wyborze terminu: kolizja z innym spotkaniem, dzień wolny, poza godzinami pracy. Termin z przeszłości nie zapisuje się.
- Strona klienta: przy rozmowie telefonicznej numer jest wymagany i stoi na pierwszym miejscu; serwer też go sprawdza. Niepełny numer jest odrzucany.
- Lista spotkań ma przycisk Przełóż i nie powtarza nazwy, gdy lead nazywa się tak samo jak osoba.
- Teksty potwierdzeń nie odmieniają imion (zamiast „do kalendarza Marta”: „Marta Lis dostanie plik .ics”).

## [0.28.0] · 16 grudnia 2026

Meeting scheduler w Kalendarzu, jak w Cal.com: kilka rodzajów spotkań, godziny na każdy dzień i nowa strona dla klienta.

### Dodane
- **Typy spotkań**: każdy ma nazwę, czas (15 do 90 min), miejsce (wideo, telefon, na miejscu), opis i własny adres `/umow/<id>/<typ>`. Typ można ukryć, skopiować jego link albo obejrzeć jak klient. Na start są dwa: „Rozmowa wstępna” i „Spotkanie online”.
- **Dostępność**: godziny pracy osobno na każdy dzień tygodnia, z kopiowaniem godzin na pozostałe dni. Zasady rezerwacji (przerwa, wyprzedzenie, ile dni naprzód, włączenie umawiania) wspólne dla wszystkich typów. Zmiany zapisują się od razu.
- **Strona dla klienta**: wybór rodzaju spotkania, kalendarz miesiąca z dniami, w których są wolne terminy, lista godzin z przyciskiem „Dalej” przy wybranej, krótki formularz i potwierdzenie z dodaniem do kalendarza. Działa na telefonie, w czasie polskim, z obsługą klawiatury i ograniczonym ruchem.
- Ten sam kod strony klienta działa w podglądzie w CRM i na serwerze: serwer wycina blok `<booking-view>` z `index.html`.
- Testy `tests/scheduler-0.28.test.js` i dwa nowe testy serwera. Zrzuty `kalendarz-typy`, `kalendarz-dostepnosc`, `strona-klienta`, `strona-klienta-termin`, `strona-klienta-telefon`.

### Zmienione
- Kalendarz ma trzy zakładki: Spotkania, Typy spotkań i Dostępność. Okno „Dostępność” zastąpiła zakładka.
- Spotkanie z linku dostaje nazwę, długość i miejsce wybranego typu. Zaproszenie `.ics` i odwołanie biorą je z wpisu w CRM.
- Stare ustawienia (jeden rodzaj spotkania, wspólne godziny) przechodzą na nowy układ automatycznie, w aplikacji i na serwerze.

## [0.27.0] · 16 grudnia 2026

Nawigacja wstecz i czytelniejszy pipeline.

### Dodane
- Przycisk **‹ Wstecz** w górnym pasku: wraca do poprzedniej karty albo widoku, razem z miejscem przewinięcia. Podpowiedź mówi, dokąd prowadzi. Skróty `⌘[`, `Alt+←` i boczny przycisk myszy. Usunięte rekordy są w historii pomijane. Na telefonie strzałka na karcie wraca do poprzedniej karty, jeśli z niej przyszedłeś.
- Test `tests/nawigacja-0.27.test.js`.

### Zmienione
- Pipeline: kolumna jest przyciemnioną tacką, a karta leży na niej jasna, z cienką ramką i delikatnym cieniem. W trybie ciemnym karty są jaśniejsze od kolumn.

### Naprawione
- Strefy „Wygrana” i „Przegrana” zostawały na ekranie po upuszczeniu karty na kolumnę i zasłaniały powiadomienie. Teraz znikają przy każdym upuszczeniu, a w razie czego przy pierwszym ruchu myszy lub kliknięciu.

## [0.26.0] · 16 grudnia 2026

Ruch w codziennej pracy: dyskretne, krótkie animacje, które pokazują, co się właśnie stało. Audyt i zasady są w `docs/raporty/animacje-0.26.md`.

### Dodane
- Zmiana ekranu na komputerze: treść lekko się podnosi i pojawia (180 ms), a paski celu i postępu rosną od zera.
- Zamykane okno, panel boczny i arkusz na telefonie gasną płynnie, a nie w jednej klatce. Logika nie czeka na animację.
- Menu „⋯” i rozwijane sekcje wysuwają się, przyciski lekko reagują na wciśnięcie.
- Zapisana komórka tabeli błyska kolorem akcentu.
- Jedna skala czasu ruchu (120, 180 i 240 ms) i test `tests/ruch-0.26.test.js`. Przy systemowym „ogranicz ruch” wszystko jest natychmiastowe.

## [0.25.0] · 16 grudnia 2026

Audyt językowy: prosty, spójny język i teksty, które mieszczą się w układzie. Zasady pisania są w `docs/jezyk-interfejsu.md`.

### Zmienione
- Bez form zależnych od płci: „Nie odebrano” zamiast „Nie odebrał(a)”, „Wygrane w tym miesiącu” zamiast „wygrałeś”. Zapisane wcześniej wyniki rozmów zmieniają nazwę przy wczytaniu danych.
- Komunikaty systemu są bezosobowe („Przywrócono wersję z serwera”), a pierwszej osoby używa tylko Hermes AI w rozmowie.
- Żargon po polsku: uruchomienie zamiast go-live, faza „Start” zamiast „Kick-off”, utracony MRR zamiast churn, „do poprzedniego miesiąca” zamiast „vs”.
- Jedna nazwa dla jednej rzeczy: następny krok, zaległe, email, przykładowe dane, „Bez kontaktu 30+ dni”, „Profil i ustawienia”.
- Kafelek „Na dziś” i podsumowanie Hermes AI liczą zaległe tak samo jak podtytuł Home.
- Bez wykrzykników w komunikatach; „follow-up” zawsze z łącznikiem.

### Naprawione
- „Zmiana netto w grudzień” → „Zmiana netto w tym miesiącu”.
- Pipeline: nazwy w kolumnie „Wygrana” nie są już ucinane do trzech liter, „9 dni w etapie” i opiekun mieszczą się w jednej linii, ostrzeżenie o braku kroku nie jest ucinane.
- Home na telefonie: stopki kafelków nie rozpadają się na kolumny, a „Cel dnia: 0/5” nie dzieli się między linie.

### Dodane
- Test `tests/jezyk-0.25.test.js` pilnuje zasad języka.

## [0.24.0] · 16 grudnia 2026

Sekcja „Teraz” z audytu `docs/raporty/audyt-crm-0.23.md`: bezpieczniejszy zapis, szybsze listy i mniej szumu na ekranie.

### Naprawione
- Nieudany zapis w przeglądarce nie jest już cichy: Hermes pokazuje alarm z przyciskiem „Pobierz kopię”, a od 80% zajętego miejsca ostrzega wcześniej. W Profilu widać zajęte miejsce.
- Okruszki na rekordzie nie powtarzają już „Szanse / Szanse”.

### Zmienione
- Listy rysują wiersze po 100 („Pokaż jeszcze”), a historia i powiązania są liczone z indeksu. Przy 3 000 szans lista otwiera się w 0,2 s zamiast 6 s.
- Rekord szansy: Wygrana i Przegrana na końcu paska etapów (zamiast „Zamknięcie”), usuwanie w menu „⋯”.
- Pipeline: opis tylko przy pustym lejku, opiekun w jednym polu, „Edytuj etapy” i przegrane w menu „⋯”, alert w jednej linii.
- Home: zaległe zebrane w grupie na górze, na czerwono tylko termin.
- Słownik pojęć: `docs/slownik.md`.

### Poprawki z testów użytkownika (`docs/raporty/testy-uzytkownika-0.24.md`)
- Zmiana etapu na taki, który wymaga danych, od razu pyta o brakującą datę zamknięcia lub wartość.
- Konwersja leada przenosi jego następny krok i termin do szansy; brak zaznaczeń podświetla warunki.
- Po pierwszej rozmowie podpowiedź nie powtarza właśnie zrobionego kroku.
- „Planowane zamknięcie” na karcie szansy jest klikalne („Ustaw datę”); zamknięta szansa pokazuje datę wygranej lub przegranej.
- Lead: Konwertuj i Odrzuć na końcu paska statusów, tak jak Wygrana i Przegrana w szansie.
- Po wygranej jeden przycisk „Rozpocznij projekt” zamiast trzech.
- Kontakty na karcie leada i szansy pokazują email i telefon jako klikalne linki z kopiowaniem; brakujące dane mają skrót „Dodaj email” lub „Dodaj telefon”.
- Podtytuł Home liczy zaległe, dzisiejsze i bez planu tak samo jak lista.
- Komunikat „Czysta lista” bez „Seria: 0 dni”.
- Kanban mieści pięć kolumn na ekranie 1280 px; alert lejka zawija się na telefonie.
- `npm run check` sprawdza wszystkie bloki skryptu; wcześniej sprawdzał tylko pierwszy, jednolinijkowy skrypt motywu, a główny kod aplikacji pomijał.

## [0.23.0] · 16 grudnia 2026

Lżej i szybciej: wdrożone punkty audytu (`docs/raporty/audyt-crm-0.22.md`), które upraszczają codzienną pracę, bez rozbudowanych funkcji.

### Zmienione
- Panel boczny bez bloku „Moja firma”. Imię i firma są w Profilu i ustawieniach; status synchronizacji (tryb serwera) jest nad profilem.
- Leady mają własną ikonę (tarcza); iskra jest zarezerwowana dla Hermes AI. Automatyzacje mają ikonę błyskawicy.
- Ostrzejsze pismo: Inter z osią optyczną i pełnym zakresem grubości, bez sztucznych pogrubień, rozmiary w całych pikselach (zamiast 12,5 i 13,5 px), `text-rendering: optimizeLegibility`.
- Home: kafel „Cel miesiąca” z brakującą kwotą i pokryciem (prognoza ważona do brakującej kwoty) zamiast samej wartości lejka.
- Nowa szansa nie dostaje już sztucznej daty zamknięcia za 30 dni.
- Notatka nie liczy się jako kontakt z klientem (ostatni kontakt, czas oczekiwania leada).

### Dodane
- Pipeline: wskaźnik aktywności na karcie (po terminie, na dziś, zaplanowany, brak), karty kompaktowe, „Pokaż jeszcze” w kolumnach powyżej 25 kart.
- Edytor etapów: alarm „za długo w etapie” per etap, wymagane dane (wartość i data zamknięcia) z flagą na karcie i w przeglądzie lejka, podpowiedź prawdopodobieństwa z historii zamkniętych szans.
- Listy: edycja w komórce (ołówek po najechaniu, Enter zapisuje, Esc anuluje, Cofnij w komunikacie) i szybkie filtry „Wymaga uwagi”.
- Czas reakcji na nowego leada w minutach i godzinach.
- Kontakt z adresem w domenie firmy sam przypina się do tej firmy (bez skrzynek publicznych).
- Przypomnienia o zadaniach z godziną i 10 minut przed spotkaniem, opcjonalnie jako powiadomienie systemowe.
- Lista „Pierwsze kroki” w Profilu oraz „Wczytaj dane demo” w pustym Home.
- Test `tests/lekkosc-0.23.test.js`.

## [0.22.0] · 16 grudnia 2026

### Zmienione
- **Home zamiast Pulpitu.** Ekran startowy to powitanie po imieniu, lista „Na dziś” i podstawowe wskaźniki sprzedaży. Usunięta lista „Zacznij tutaj”; dane demo wczytasz w Profilu i ustawieniach.
- **Nowy panel boczny.** Home na górze, oddzielony mocniejszą linią, potem sekcje: CRM (Kontakty, Firmy, Leady, Szanse), Sales Activities (Zadania, Kalendarz, Dzwonienie) i Projects (Projekty, Abonamenty). Pozycje „Tablice” i „Ustawienia” zniknęły z menu.
- **Ustawienia w profilu.** Kliknięcie swojego imienia na dole panelu otwiera ekran profilu (karta z wynikami) z ustawieniami pod spodem.
- **Leady, Szanse i Projekty: Lista albo Pipeline.** Każdy obiekt ma przełącznik widoku, a wybór jest zapamiętany. Domyślnie otwiera się pipeline (kanban).

### Dodane
- **Edycja etapów prosto z pipeline** (wzorem HubSpot): zmiana nazwy, kolejność, prawdopodobieństwo, podpowiedź kroku, dodawanie i usuwanie etapów. Rekordy idą razem z etapem; z usuniętego etapu trafiają do etapu powyżej. Zmianę można cofnąć.
- Etapy leadów są edytowalne (`settings.leadStages`, synchronizowane z serwerem). „Skonwertowany” i „Odrzucony” zostają systemowe. Logika pierwszego kontaktu działa na pierwszym i drugim etapie, niezależnie od nazw.
- Test `tests/etapy-pipeline.test.js`.

## [0.21.0] · 3 grudnia 2026

### Zmienione
- **Nowy wygląd: Modern Precision.** Neutralne szarości (grafit, łupek, złamana biel), jeden akcent marki Electric Violet `#6757F5`, cienkie linie zamiast cieni i mniej kart. Jedna rodzina pisma (Inter), tytuły stron 26 px bez szeryfu.
- Jasny panel boczny 236 px (64 px po zwinięciu) z aktywną pozycją jako białą pigułką. Górny pasek 56 px, wskaźniki jako jeden pasek z podziałami, tabele z wierszami 44 px.
- Wszystkie kolory w arkuszu są tokenami (429 wpisanych wartości zamienionych narzędziem `tools/tokenize-colors.py`). Opis w `docs/design-system.md`.

### Dodane
- **Tryb ciemny** zaprojektowany jako osobny zestaw tokenów. Wybór Jasny, Ciemny albo Systemowy w Ustawieniach (Ogólne, Wygląd) i w palecie poleceń, zapamiętany na urządzeniu, bez błysku przy starcie.
- Paleta poleceń pokazuje sekcję „Polecenia” (motyw, zwinięcie panelu, pomoc), a „Przejdź do” obejmuje Kalendarz i Dzwonienie.
- Test `tests/modern-precision.test.js`: tokeny obu motywów, kontrast WCAG AA liczony z tokenów, limit luźnych kolorów, przełącznik motywu, polecenia palety.

### Naprawione
- Kontrast: biały tekst na przyciskach głównych i przycisku wygranej w trybie ciemnym, etykiety drugiego planu i kolory priorytetów zadań spełniają AA.
- Raport tygodniowy i oferty liczą kwoty w walucie firmy z kursami z ustawień (dokończenie scalenia 0.20).

## [0.20.0] · 3 grudnia 2026

### Zmienione
- **Połączenie dwóch linii rozwoju.** Od wersji 0.10 Hermes rozwijał się równolegle w dwóch miejscach. Wersja 0.20 łączy obie: z linii GitHub dialer, umawianie spotkań, oferty, automatyzacje, importy z innych CRM, panel boczny i wersję mobilną, a z linii lokalnej Projekty (wdrożenia i abonamenty z MRR), moduł Zadania z kolejką, nawyki, waluty, telefony z kierunkowym i animacje postępu.
- Jeden moduł Zadania: model z linii lokalnej (typ, priorytet, godzina, powtarzanie, powiązanie z projektem, firmą i kontaktem). Zadania zapisane wcześniej w formacie z datą wykonania są przeliczane przy wczytaniu. Automatyzacje, lista „Na dziś” i gest przesunięcia na telefonie korzystają z nowego modelu.
- Panel boczny: Zadania, Tablice (lejek leadów, szans i tablica projektów), Kalendarz, Dzwonienie, menu CRM z projektami, Abonamenty.
- Menu „Dodaj” ma też projekt i zadanie. Pomoc pod klawiszem „?” pokazuje pogrupowane skróty.
- Ustawienia firmy łączą klucze obu linii (fazy projektów, waluty, kursy, kierunkowy oraz reguły, produkty, oferta, szablony).

## [0.19.1] · 3 grudnia 2026

### Naprawione
- Na telefonie nie dało się przewijać strony palcem. Przyczyną była reguła wyłączająca odbicie strony (overscroll-behavior na body), która blokowała przewijanie. Reguła usunięta, a test pilnuje, żeby nie wróciła.

## [0.19.0] · 3 grudnia 2026

### Dodane
- Wersja mobilna na telefon (do 600 px szerokości). Zamiast panelu bocznego jest lekki nagłówek ze szkła: logo albo przycisk powrotu, a po przewinięciu tytuł strony. Nagłówek chowa się przy przewijaniu w dół i wraca przy ruchu w górę.
- Dolny pasek ze wskaźnikiem w kształcie pigułki i pływającym plusem. Plus otwiera wybór: lead, szansa, firma, kontakt, spotkanie albo dodawanie głosem. Pasek ustępuje miejsca klawiaturze ekranowej.
- Okna, Hermes AI i karty firm oraz kontaktów otwierają się jako arkusze od dołu. Arkusz zamyka się gestem w dół, a przyciski zapisu są zawsze widoczne na dole.
- Listy leadów, szans, firm i kontaktów jako karty z wartością, etapem i następnym krokiem zamiast szerokiej tabeli.
- Lejek: kolumny przewijane jedna po drugiej i przypięte skróty do etapów z licznikami. Przytrzymanie karty otwiera szybką zmianę etapu, bo przeciąganie na telefonie jest niewygodne.
- Na dziś: przesunięcie zadania w prawo oznacza je jako zrobione.
- Przejścia między stronami (wejście do karty z prawej, powrót z lewej), reakcja przycisków na dotyk i lekkie wibracje przy ważnych akcjach. Ruch wyłącza się, gdy system prosi o ograniczenie animacji.
- Wskaźniki jako przewijane kafelki, przewijane rzędy przycisków i etapów na karcie rekordu, pola o rozmiarze 16 px bez powiększania w iOS, obsługa wcięcia ekranu (viewport-fit).
- Test `tests/mobile.test.js`.

## [0.18.2] · 2 grudnia 2026

### Zmienione
- Przycisk zwijania panelu przeniesiony na górę, obok nazwy Hermes. Jest dyskretny i wyraźniejszy po najechaniu na panel; po zwinięciu stoi pod logo.

## [0.18.1] · 2 grudnia 2026

### Zmienione
- Panel boczny w barwach Hermesa: rama w odcieniu iris z delikatną poświatą, nazwa Hermes szeryfem z kropką jak w tytułach stron, aktywna pozycja z paskiem i tłem iris, pasek celu w gradiencie Hermes AI.

## [0.18.0] · 2 grudnia 2026

### Zmienione
- Panel boczny w stylu HubSpot: ciemna, spokojna rama, większe pozycje z ikonami, obszar roboczy jako jasna karta. Zamiast nagłówków sekcji są cienkie separatory.
- Leady, szanse, firmy i kontakty są w rozwijanym menu CRM z licznikami. Menu otwiera się po najechaniu, kliknięciu albo strzałką i działa z klawiatury (strzałki, Esc).

### Dodane
- Zwijanie panelu do samych ikon przyciskiem „Zwiń panel” albo klawiszem [. Po zwinięciu nazwy pokazują się w podpowiedziach, a wybór zostaje zapamiętany.
- Test `tests/panel.test.js`.

## [0.17.0] · 2 grudnia 2026

### Dodane
- Strona Dzwonienie z dialerem równoległym: Hermes wybiera od 1 do 5 numerów naraz i łączy handlowca z pierwszą osobą, która odbierze. Pozostałe linie rozłącza, zanim ktoś odbierze, a te leady wracają na początek kolejki.
- Lista do dzwonienia z otwartych leadów z numerem telefonu (na dziś, nowe, wszystkie otwarte), z pomijaniem leadów, do których już dziś dzwoniono, i możliwością odznaczenia pojedynczych osób.
- Karta rozmowy: skrypt z polami {imie}, {firma}, {ja}, {moja_firma}, ostatnie kontakty, notatka i wynik pod klawiszami 1 do 7 (umówione spotkanie z terminami z dostępności, wyślij informacje, oddzwonić, nie teraz, nie zainteresowany, nie ta osoba, nie dzwonić więcej). Zapis klawiszem Enter albo ⌘↵.
- Każde połączenie trafia do historii leada z wynikiem; status, następny krok i spotkanie w Kalendarzu ustawiają się same. Nieodebrane wracają na koniec listy (najwyżej dwie próby), poczta głosowa z nagraną wiadomością, zły numer i prośba o niedzwonienie wykluczają osobę z kolejnych sesji.
- Statystyki sesji na żywo: wybrane numery, odebrane, rozmowy, spotkania, porzucone połączenia, tempo na godzinę i podsumowanie po zakończeniu.
- Tryb „Z mojego telefonu”: jedna osoba po drugiej, kliknięcie otwiera połączenie (`tel:`), wynik zapisuje się tak samo. Klawisze Q, W, E, R dla nieodebranych.
- Przykładowa lista 40 firm do nauki i pokazu oraz źródło leada „Cold calling”.
- Przypomnienie o wymogu wcześniejszej zgody na telefon z ofertą (art. 398 Prawa komunikacji elektronicznej).

### Uwagi
- Bez operatora telefonii dialer równoległy działa jako symulacja. Prawdziwe połączenia z przeglądarki wymagają serwera i operatora (bloker w roadmapie).

## [0.16.2] · 31 października 2026

### Dodane
- Instalator dla macOS (`tools/build-installer.sh`, `installer/macos`): aplikacja Hermes CRM w Programach z własnym Node.js, serwer w jednym pliku, usługa w tle startująca po zalogowaniu, dane w `~/Library/Application Support/Hermes CRM`, kopia bazy przy aktualizacji, deinstalator z zachowaniem danych.

## [0.16.1] · 31 października 2026

### Zmienione
- Górny przycisk „Dodaj” jest uniwersalny: menu z leadem, szansą, firmą, kontaktem, spotkaniem i głosem, z klawiszami i wyróżnieniem obiektu z bieżącej strony. Szerokość paska nie zmienia się już między stronami.
- Pasek nad listami w dwóch stałych rzędach: tytuł i akcje u góry, filtry i wyszukiwanie pod spodem.

### Naprawione
- Przyciski dodawania z mikrofonem jako jedna bryła, bez szpary między częściami.

## [0.16.0] · 31 października 2026

### Dodane
- Umawianie spotkań przez link (jak Calendly): strona `/umow/<id>` z wolnymi terminami w czasie polskim, rezerwacja z imieniem, emailem, firmą i tematem.
- Rezerwacja sama trafia do CRM: kontakt i firma bez duplikatów, spotkanie przy otwartej szansie lub leadzie (albo nowy lead ze źródłem „Kalendarz”), następny krok na dzień spotkania.
- Potwierdzenia mailem z zaproszeniem `.ics` dla klienta i handlowca, odwołanie z linku w mailu, zdarzenia `meeting.booked` i `meeting.cancelled` dla webhooków.
- Strona Kalendarz: nadchodzące spotkania, spotkania do podsumowania, link do umawiania, najbliższe wolne terminy, ustawienia dostępności.
- „Umów” na kartach rekordów: wybór terminu z dostępności i zaproszenie mailem.
- Spotkania dziś nad listą „Na dziś”, „Odbyło się” z pytaniem o kolejny krok, szablon „Wybór terminu” z polem `{link_kalendarza}`.

## [0.15.1] · 31 października 2026

### Zmienione
- Lista „Na dziś”: każdy wiersz ma akcję w tym samym miejscu, „Zrobione” albo „Ustal krok” w kolorze uwagi, więc kolumny przycisków się wyrównują.
- Karty lejka: następny krok w dwóch liniach z terminem pod spodem zamiast uciętego tekstu.
- Pasek etapów na karcie szansy jako płaskie segmenty zamiast strzałek.
- Górny pasek przyklejony przy przewijaniu, z rozmyciem tła.

## [0.15.0] · 31 października 2026

Design system 2.0 po audycie designu: lżej, spokojniej, wygodniej do czytania.

### Zmienione
- Typografia: Inter do czytania (wysoka wysokość x, pełne polskie znaki, warianty odróżniające „l” i „I”), Source Serif 4 w tytułach stron, rekordów i okien.
- Etykiety, menu i nagłówki kolumn pisane zdaniem zamiast rozstrzelonych wersalików.
- Kolorystyka: chłodne szarości dostrojone do akcentu iris zamiast oliwkowych, trzy poziomy powierzchni, cieńsze linie, obszar roboczy bez wzoru w tle.
- Układ: krótszy dystans od nagłówka do treści, nagłówki paneli bez numerów, gęstsze tabele (56 px), mniejsze kafelki wskaźników, przyciski list po prawej stronie.
- Szybkie akcje na liście „Na dziś” bez ramek do chwili najechania, na telefonie zostają telefon i „Zrobione”.
- Przyciski 38 px bez podskakiwania, panele i okna z promieniem 16 px, wyłączanie animacji przy `prefers-reduced-motion`.

### Naprawione
- Nazwy w tabelach łamały się na kilka linii, bo skrót `text-wrap` resetował `white-space: nowrap`.
- Przycisk Hermes AI na telefonie znowu pokazuje samą ikonę, menu na wąskim ekranie zajmuje mniej miejsca.

## [0.14.0] · 31 października 2026

Wdrożenie audytu użyteczności dla foundera, handlowca i managera sprzedaży.

### Dodane
- Szybkie akcje na liście „Na dziś”: telefon, wiadomość z szablonu, „Zrobione”.
- Szablony wiadomości z imieniem, formą „Pan” lub „Pani”, firmą i podpisem; wysyłka przez własną pocztę z wpisem w historii; edycja w Ustawieniach.
- „Jak poszło?” przy zamykaniu kroku: rodzaj kontaktu, wynik i notatka w jednym oknie; „To zamyka krok” w historii.
- Przegląd lejka: szanse do decyzji jedna po drugiej, przypomnienie raz w tygodniu.
- Strona Zespół: prognoza miesiąca z kategoriami Lejek, Możliwe, Pewne, lejek na osobę, aktywność tygodniowa wobec celu.
- Dolny pasek nawigacji z przyciskiem „+” na telefonie.

### Zmienione
- Pulpit zaczyna się od listy „Na dziś”, wskaźniki są niżej.
- Ustawienia mają pięć zakładek; automatyzacje, produkty i pola są w zakładce Zaawansowane.
- Kwoty w trybie edycji mają separatory tysięcy, zamknięte kolumny lejka są węższe, pusta sekcja produktów na karcie jest zwinięta.
- Import przeniesiony z górnego paska na listy obiektów.

## [0.13.0] · 31 października 2026

### Dodane
- Produkty i oferty: katalog z ceną netto i VAT, pozycje w szansie z rabatem, wartość szansy z pozycji, oferta do druku i PDF, link dla klienta z akceptacją online i powiadomieniem.
- Automatyzacje: zadania po wejściu w etap, wygranej i przegranej, przydział nowych leadów wybranej osobie albo po kolei, gotowe szablony reguł.
- Masowe akcje na listach: zmiana opiekuna, etapu i statusu, usuwanie, wszystko z cofaniem.
- Zapisane widoki list dla każdej osoby i scalanie duplikatów firm i kontaktów.
- Webhooki wychodzące dla Zapiera i Make z podpisem HMAC.
- Raport zespołu: eksport CSV z Analityki i cotygodniowe podsumowanie mailem dla administratorów.

## [0.12.0] · 31 października 2026

### Dodane
- Import z Pipedrive, HubSpot i Livespace: rozpoznanie eksportu, automatyczne dopasowanie kolumn, mapowanie etapów, statusy wygranej i przegranej, imię i nazwisko z dwóch kolumn.
- Maile w historii przez adres BCC firmy: odbiór z Postmark lub z prostego JSON, nowe kontakty i firmy po domenie, bez duplikatów.
- Seria powitalna: mail po rejestracji, w dniu 2 i w dniu 5, zależna od stanu konta.
- Pomoc w aplikacji: najczęstsze pytania z wyszukiwaniem, skróty klawiszowe, klawisz „?”.

### Zmienione
- Po imporcie otwarte leady i szanse dostają następny krok i wpis w historii.

## [0.11.0] · 31 października 2026

### Dodane
- Wysyłka maili przez SMTP: zaproszenia, link do nowego hasła, poranny plan dnia.
- Logowanie Google i Microsoft (OpenID Connect z PKCE), łączenie kont w Ustawieniach, 2FA także po logowaniu przez dostawcę.
- Zadania: wiele na leada i szansę, z terminem i osobą; w liście „Na dziś” i w porannym mailu.
- Dane firmy po NIP z Białej listy MF w formularzu nowej firmy.
- Formularz leada na stronę i webhook dla Zapiera i Make, z deduplikacją firm i kontaktów.
- Aplikacja do zainstalowania na telefonie i komputerze (PWA) i układ dla ekranów telefonu.
- Monitoring: numer zgłoszenia przy błędach, alerty na webhook, błędy z przeglądarki w logu.
- Szyfrowane kopie bazy co noc i HTTPS przez Caddy w Docker Compose.

## [0.16.0 linia lokalna] · 1 grudnia 2026 (rozwijana równolegle, włączona w 0.20.0)

### Dodane
- **Strefy „Wygrana” i „Przegrana” przy przeciąganiu szansy** (wzorem Pipedrive): gdy chwycisz otwartą kartę w lejku, na dole ekranu wysuwają się dwie strefy. Upuszczenie na „Wygrana” zamyka szansę ze świętowaniem, na „Przegrana” pyta o powód. Kolumna „Wygrana” nie musi być widoczna na ekranie.
- **Postęp, który widać:** po wygranej pasek celu miesiąca w menu rośnie od starej wartości, a procent odlicza się do nowej. Po zamknięciu zadania pierścień i pasek celu dnia domykają się płynnie, licznik „Zadania” w menu pulsuje, a seria dni (płomień) zapala się, gdy rośnie.
- **„+1” przy odhaczonym zadaniu** i po zamknięciu następnego kroku: mały znacznik unosi się nad zadaniem i znika (0,8 s).
- **Potwierdzenie dobrego nawyku:** zapisany następny krok jest krótko podświetlony na karcie w lejku i na karcie rekordu.
- **Powiadomienie o wygranej podaje postęp celu**, np. „61% celu na grudzień”, a po jego przekroczeniu „Cel na grudzień osiągnięty!” z dodatkowym, małym konfetti przy celu w menu.
- **Pasek etapów na karcie szansy** wypełnia się od lewej przy zmianie etapu i przy wygranej, baner wygranej łagodnie się pojawia.

### Zmienione
- Lżejsze świętowanie: mniej konfetti (wygrana 24 zamiast 34 elementów, cel dnia 16 zamiast 22, projekt, koniec kolejki i konwersja leada proporcjonalnie mniej).
- Konfetti wygranej startuje z widocznego miejsca (karta, pasek etapów albo strefa upuszczenia), a nie z karty przewiniętej poza ekran.
- Testy: `tests/animacje.test.js` ma 27 asercji (było 19).

## [0.15.0 linia lokalna] · 29 listopada 2026 (rozwijana równolegle, włączona w 0.20.0)

### Dodane
- **Animacje, które potwierdzają działanie:** odhaczenie zadania (kółko wypełnia się kolorem priorytetu, rysuje się ptaszek, tytuł zostaje przekreślony, wiersz przygasa), przejście do następnego zadania w kolejce, płynny pasek postępu kolejki, „lądowanie” karty po przeciągnięciu na tablicy.
- **Świętowanie sukcesów:** krótka animacja przy wygranej szansie (wzorem Pipedrive), zakończonym projekcie, konwersji leada, osiągniętym celu dnia, czystej liście i końcu kolejki. Powiadomienie o wygranej jest zielone.
- Przełącznik **„Świętowanie sukcesów”** w Ustawieniach → Ogólne (preferencja użytkownika, synchronizowana z serwerem).
- Okna dialogowe: fokus przechodzi do pierwszego pola, Tab nie wychodzi poza okno, po zamknięciu fokus wraca do przycisku, który je otworzył; okno ma nazwę z nagłówka (`aria-labelledby`).
- Raport: `docs/raporty/animacje-0.16.md`. Testy: `tests/animacje.test.js`.

### Zmienione
- Menu: „Lejek” → **„Tablice”** (sekcja obejmuje lejek leadów, lejek szans i tablicę projektów). Nazwy samych widoków („Lejek szans”, „Lejek leadów”) bez zmian.
- CSS: usunięto 485 deklaracji i 91 reguł nadpisanych później przez ten sam selektor (arkusz mniejszy o 12 KB). Obliczone style 20 438 elementów na 22 ekranach w 2 szerokościach są identyczne przed i po zmianie.
- Wszystkie animacje są wyłączone przy systemowym ograniczeniu ruchu; logika nigdy nie czeka na animację dłużej niż 0,42 s.

## [0.14.0 linia lokalna] · 29 listopada 2026 (rozwijana równolegle, włączona w 0.20.0)

### Dodane
- **Design system:** tokeny kolorów (powierzchnie, obramowania, tekst, akcent, semantyka), typografii, odstępów, promieni, cieni i wysokości kontrolek w jednej warstwie; stare zmienne wskazują na tokeny.
- **Panel skrótów klawiszowych** pod klawiszem `?` (wszystkie skróty w jednym miejscu), podpowiedź w wyszukiwarce.
- „Zwiń” dla listy „Zacznij tutaj” w każdym momencie.
- Raport audytu UX/UI: `docs/raporty/audyt-ux-ui-0.14.md`.
- Testy: `tests/design-system.test.js`.

### Zmienione
- Jaśniejszy, spokojniejszy interfejs: tło bez siatki, płaskie awatary, wykresy i przycisk AI bez gradientów, karty bez unoszenia, jeden kształt etykiet, dwie wysokości przycisków, spójne pola, tabele, przełączniki, modale i powiadomienia.
- Nagłówki stron: podsumowanie liczb zwykłą pisownią zamiast wersalików, mniejszy tytuł.
- Dostępność: kontrast tekstu pomocniczego 5,1:1 i ostrzeżeń 5,9:1 (WCAG AA), jeden pierścień focusu, obsługa `prefers-reduced-motion`.
- Responsywność: na telefonie i tablecie strona nie przewija się już w poziomie; górny pasek się zawija, wyszukiwarka zajmuje całą szerokość, przycisk AI jest ikoną, przełączniki przewijają się w poziomie, modale mieszczą się w ekranie.
- Lejek: łagodne wygaszenie prawej krawędzi sygnalizuje kolejne kolumny.

## [0.13.0 linia lokalna] · 29 listopada 2026 (rozwijana równolegle, włączona w 0.20.0)

### Dodane
- **Waluty:** PLN, EUR, GBP i USD. Lead, szansa i projekt mają pole „Waluta”, formularze mają wybór waluty obok kwoty, a konwersje (lead → szansa → wdrożenie → abonament) przenoszą walutę.
- **Waluta podstawowa i kursy** w Ustawieniach → Ogólne. Cel, lejek, prognoza, analityka i MRR są liczone w walucie podstawowej po kursach ustawionych ręcznie; karta rekordu w obcej walucie pokazuje przeliczenie, np. „≈ 8 925 zł (1 EUR = 4,25 PLN)”. Zmiana waluty podstawowej nie zmienia walut istniejących rekordów.
- **Numery telefonów z numerem kierunkowym:** zapis i wyświetlanie w formacie +48 531 349 225, rozpoznawanie +, 00 i 48, numery zagraniczne, domyślny numer kierunkowy w Ustawieniach, linki `tel:` z numerem kraju. Istniejące numery są przeliczane przy wczytaniu danych, import CSV i Hermes Voice też zapisują numery z kierunkowym.
- Testy: `tests/waluty-telefony.test.js` (31 przypadków).

### Zmienione
- **Format kwot:** grupy po trzy cyfry, grosze tylko gdy są, znak minus „−”, twarda spacja przed walutą. W kafelkach, kartach, tabelach i wskaźnikach liczba jest wyraźna, a symbol waluty mniejszy. Skróty „tys.” mają walutę, karta szansy pokazuje też MRR („+ 900 zł / mies.”).
- Import CSV rozpoznaje kolumnę „Waluta”.

## [0.12.0 linia lokalna] · 29 listopada 2026 (rozwijana równolegle, włączona w 0.20.0)

### Dodane
- **Nawyki sprzedażowe:** dzienny cel zadań (Ustawienia → Ogólne), pierścień postępu na Pulpicie i w Zadaniach, seria dni z osiągniętym celem, komunikat „Czysta lista” i „Cel dnia osiągnięty”.
- **Tydzień** w stylu kalendarza aktywności Pipedrive: 7 dni z liczbą zadań, klik filtruje listę do dnia.
- **Pętla follow-up** jak w Pipedrive: gdy po zamknięciu zadania rekord zostałby bez planu, Hermes otwiera „Zrobione. Co dalej?” z wynikiem rozmowy, notatką, czasem pracy i kolejnym działaniem. W pozostałych przypadkach powiadomienie ma przycisk „Wynik i follow-up”.
- Okno zamykania następnego kroku zapisuje wynik rozmowy i notatkę w historii; „Nie odebrał(a)” podpowiada ponowny telefon jutro.
- **Nowy formularz zadania:** kafle typu, tytuł z imieniem kontaktu, terminy jednym kliknięciem (dziś, jutro, za 3 dni robocze, poniedziałek), sloty godzin, czas trwania spotkania, wyszukiwanie rekordu, priorytety P1 do P4 i opcja „Już zrobione”.
- Szybkie przekładanie w wierszu zadania: Jutro, +3 dni, Poniedziałek.
- **Kolejka:** skróty D, S, 1, 3, 7 i Esc; wynik rozmowy, notatka i czas pracy zapisywane przy „Zrobione i dalej”; follow-up, gdy rekord zostaje bez planu.
- **Projekty dla firmy usługowej:** rodzaje Wdrożenie i Abonament. Wdrożenie: opłata wdrożeniowa, MRR po go-live, budżet godzin z ostrzeżeniem, gdy godziny palą się szybciej niż postęp. Abonament: MRR, pakiet, start rozliczeń, okres umowy, odnowienie, godziny w pakiecie miesięcznym.
- „Uruchom abonament” po zakończeniu wdrożenia (z MRR z szansy), szansa ma pole „Abonament miesięczny (MRR)”.
- **Logowanie czasu pracy** na projektach („Zaloguj czas”, w kolejce i w follow-upie), filtr „Czas pracy” na osi czasu.
- **Widok Abonamenty:** MRR, ARR, klienci, zmiana netto miesiąca (nowy, ekspansja, kontrakcja, churn), wykres MRR z 6 miesięcy, odnowienia w 60 dni, klienci do uwagi, tabela abonamentów.
- **Odnowienia:** zadanie 30 dni przed terminem, okno decyzji (przedłużenie, zmiana MRR, rezygnacja z powodem), historia MRR.
- Moduł Analityki „MRR i abonamenty”.
- Testy: `tests/uslugi-nawyki.test.js` (60 przypadków).

### Zmienione
- Tablica w Lejku pokazuje tylko wdrożenia; abonamenty mają własny widok.
- Lista projektów: kolumny Rodzaj, Etap i postęp, Przychód; filtry Wdrożenia i Abonamenty.
- Powiadomienia mogą mieć dwie akcje (np. „Wynik i follow-up” oraz „Cofnij”).
- Serwer zapisuje dzienny cel jako preferencję osoby.

## [0.11.0 linia lokalna] · 28 listopada 2026 (rozwijana równolegle, włączona w 0.20.0)

### Dodane
- **Projekty** (delivery, wzór: Pipedrive): tablica kanban z edytowalnymi fazami (Kick-off, Planowanie, Realizacja, Odbiór i własne), kolumna Zakończone, karta projektu z paskiem faz, budżetem, terminem, kondycją, postępem zadań i osią czasu, lista projektów z filtrami i statystykami.
- Start projektu z wygranej szansy: przycisk „Rozpocznij projekt” na karcie szansy i w powiadomieniu po wygranej. Projekt przejmuje firmę, kontakty, budżet i opiekuna, a szansa i projekt są powiązane.
- Ustawienia → Tablica projektów: nazwa, kolor, podpowiedź kroku, kolejność, dodawanie i usuwanie faz z przeniesieniem projektów. Fazę można też dodać z tablicy.
- **Zadania** (wzór: HubSpot i Todoist): jedno miejsce na zadania i następne kroki leadów, szans i projektów, widoki Na dziś, Po terminie, Nadchodzące, Wszystkie otwarte i Zakończone, filtry typu, źródła i osoby odpowiedzialnej.
- Kolejka zadań jak w HubSpocie: zadanie po zadaniu z kontekstem rekordu, telefonem i mailem kontaktu, zapisem rozmowy w historii, akcjami Zrobione i dalej, Przełóż, Pomiń oraz podsumowaniem.
- Szybkie dodawanie jak w Todoist: termin, godzina, priorytet p1 do p4, powtarzanie i rekord po `#nazwa` rozpoznawane z jednego zdania, z podglądem.
- Zadania na kartach leada, szansy i projektu oraz w panelu firmy i kontaktu; zadania na Pulpicie w „Na dziś”, licznik w menu, zadania i projekty w wyszukiwarce.
- Zadania cykliczne (codziennie, co tydzień, co miesiąc).
- Serwer: typy rekordów `project` i `task`, fazy jako ustawienie firmy, widoczność „tylko swoje” dla projektów i zadań, przekazanie projektów i zadań przy usunięciu osoby, zadania i projekty w eksporcie RODO.
- Testy: `tests/projekty-zadania.test.js` (91 przypadków) i test API projektów i zadań.

### Zmienione
- Lejek ma trzy widoki: Leady, Szanse i Projekty.
- Okno „Co dalej?” obsługuje projekty i pozwala zakończyć projekt.

## [0.10.0] · 30 października 2026

### Dodane
- Serwer w `server/` (Node.js 22, Fastify, TypeScript) z bazą PostgreSQL albo SQLite i migracjami.
- Konta: rejestracja firmy, logowanie, weryfikacja dwuetapowa TOTP, reset hasła, zmiana hasła, kilka firm na jednym koncie.
- Zespół: zaproszenia z linkiem, role administrator, handlowiec i podgląd, widoczność „tylko swoje”, cele i stanowiska, dziennik zmian.
- Tryb serwera w `index.html`: ekran logowania, synchronizacja zmian z serwerem i od innych osób, stan synchronizacji w menu, Ustawienia konta i zespołu.
- Hermes AI przez serwer: klucz Claude API tylko na serwerze, dzienny limit zapytań na firmę.
- RODO: pobranie i trwałe usunięcie danych osoby na karcie kontaktu.
- Dockerfile, `docker-compose.yml` z PostgreSQL, `.env.example`.
- Testy API i aplikacji w trybie serwera, CI na SQLite i PostgreSQL, budowanie obrazu Docker.

### Zmienione
- Identyfikatory rekordów zawierają losową część, żeby nie powtarzały się między osobami.

## [0.9.0] · 30 października 2026

### Dodane
- Pełna dokumentacja w `docs/`, zrzuty ekranu, testy w `tests/` uruchamiane przez `npm test`, CI w GitHub Actions, szablony zgłoszeń i PR.
- Hermes Voice: dodawanie firmy, kontaktu, leada i szansy głosem, także wszystko naraz, z podglądem przed zapisem i dopracowaniem pól przez Claude.
- Dyktowanie w notatkach, formularzach dodawania i polu Hermes AI.

### Zmienione
- Mikrofon jest częścią przycisku dodawania w górnym pasku i na listach zamiast osobnego przycisku.

## [0.8.0] · 30 października 2026

### Dodane
- Profile handlowców z rolą i celem, opiekun w formularzach, filtry opiekuna w lejku, listach i analityce.
- Edytowalne etapy lejka: nazwa, prawdopodobieństwo, podpowiedź kroku, dodawanie, usuwanie z przeniesieniem szans, kolejność.
- Prosty lejek leadów z przeciąganiem i konwersją z kanbana.
- Analityka na siatce modułów: przeciąganie, szerokość, dodawanie i usuwanie, trzy nowe moduły.
- Wyszukiwarka z grupowanymi wynikami, podświetleniem, zakresami, klawiaturą i szukaniem w historii.

### Zmienione
- Teksty bez myślników i półpauz; automatyczne twarde spacje i łamanie bez wdów i sierot.

## [0.7.0] · 30 października 2026

### Dodane
- Okresy w analityce: dzień, tydzień, miesiąc, kwartał, rok, z nawigacją i porównaniem z poprzednim okresem.
- Pasek aktywności handlowej i wykres „Wygrane i prognoza”.

## [0.6.0] · 30 października 2026

### Dodane
- Osobne obiekty lead i szansa, konwersja z checklistą ICP, odrzucenie z powodem.
- Pełnoekranowe karty leada i szansy z paskiem etapów, powiązaniami wielu kontaktów i osią czasu.
- Pominięcie następnego kroku krzyżykiem; mechanizm kroków także dla leadów.
- Filtry i sortowanie list, prognoza ważona, czas reakcji na nowe leady, ostatnio otwierane w wyszukiwarce.
- Migracja danych z wersji 2.

## [0.5.0] · 30 października 2026

### Dodane
- Pusta wersja startowa z listą „Zacznij tutaj” i danymi demo na żądanie.

### Zmienione
- Spokojna paleta iris zamiast limonki, ciepłe, wyśrodkowane monogramy.

## [0.4.0] · 30 października 2026

### Dodane
- Wymuszanie następnego kroku po zamknięciu zadania i zmianie etapu.
- Ask Hermes AI: tryb lokalny i połączenie z Claude API.

## [0.3.0] · 30 października 2026

### Dodane
- Następne kroki, historia kontaktów, zapis danych w przeglądarce, kopia zapasowa, cofanie operacji.

## [0.1.0] · 30 października 2026

### Dodane
- Pierwszy klikalny prototyp: firmy, kontakty, leady, szanse, lejek, import i eksport CSV, analityka.
