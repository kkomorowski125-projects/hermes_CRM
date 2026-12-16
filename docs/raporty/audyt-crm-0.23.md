# Audyt Hermes CRM 0.23

16 grudnia 2026 · wersja 0.23.0 (gałąź `nawigacja-0.22`)

Trzy perspektywy: architekt CRM, aktywnie sprzedający founder, projektant UX/UI. Każda uwaga opiera się na kodzie, testach albo zrzutach ekranu z tej wersji. Pomiary wydajności zrobiłem w jsdom (wolniejszy niż Chrome, ale dobrze pokazuje proporcje).

## Werdykt w skrócie

Hermes jest dziś szybki, czytelny i ładny. Rdzeń, czyli „następny krok” przy każdym rekordzie, robi to, czego founder potrzebuje najbardziej. Największe ryzyka nie leżą w interfejsie, tylko pod nim:

- w trybie bez serwera zapis może się po cichu nie udać przy większej bazie;
- długie listy zwalniają;
- historia etapów jest zapisana jako tekst.

W interfejsie zostało niewiele do poprawy: jeden błąd w okruszkach, za dużo kontrolek nad pipeline'em, za dużo czerwieni na Home i niespójne nazwy.

**Co działa bardzo dobrze i nie wolno tego zepsuć:**
- Następny krok jest obowiązkowym odruchem. Po zapisaniu telefonu lub maila Hermes pyta „Co dalej?”.
- Home zaczyna się od listy „Na dziś”, nie od wykresów.
- Przegląd lejka i alarm „za długo w etapie” są ustawiane dla każdego etapu.
- Wpisywanie głosem, paleta poleceń ⌘K, edycja w komórce, szybkie filtry.
- Tryb ciemny działa bez poprawek. Design system jest spójny.

---

## A) Senior CRM architekt: technologia, architektura informacji, logika

### A1. Cicha utrata danych w trybie lokalnym (krytyczne)
- **Problem:**
  - `save()` zapisuje całą bazę jako jeden JSON do `localStorage`. Przeglądarki dają na to około 5 MB.
  - Przy 3 000 szans, 5 000 kontaktów i 30 000 wpisów historii zapis ma 4,8 MB, czyli jest tuż pod limitem.
  - Po przekroczeniu limitu `save()` łapie błąd i ustawia `saveOk = false`, ale **nic tego nie pokazuje**. Handlowiec pracuje dalej, a po odświeżeniu strony traci wszystko od ostatniego udanego zapisu.
- **Zalecenie:**
  - Teraz: komunikat „Nie udało się zapisać” z przyciskiem eksportu kopii zapasowej, plus licznik zajętego miejsca w Profilu.
  - Następnie: przejście na IndexedDB (setki MB, zapis rekordami zamiast całości).

### A2. Długie listy zwalniają
- **Pomiar przy 3 000 szans i 5 000 kontaktach:**
  - pipeline: 0,1 s (dzięki stronicowaniu kolumn);
  - lista szans: 6,1 s;
  - lista kontaktów: 9,3 s;
  - Home: 2,6 s.
- **Przyczyna:**
  - Lista renderuje wszystkie wiersze naraz.
  - Każdy wiersz liczy swoje dane od nowa: ostatni kontakt, wskaźniki i filtry przeszukują całą tablicę `db.activity`.
- **Zalecenie:**
  - Indeks historii po rekordzie (`Map` z `rid` na listę wpisów), przebudowywany przy zmianie.
  - Wiersze dorysowywane porcjami po 100, tak jak „Pokaż jeszcze” w kanbanie.
  - To dwie małe zmiany, a dają zysk rzędu kilkudziesięciu razy.

### A3. Synchronizacja zespołu: wygrywa ostatni zapis całego rekordu
- **Problem:**
  - Serwer (`routes-data.ts`) nadpisuje cały rekord bez sprawdzania wersji.
  - Jeśli Monika zmieni wartość szansy, a Kamil w tym samym czasie termin kroku, jedna z tych zmian zniknie bez śladu.
  - Przy 2–3 osobach zdarzy się to rzadko, ale zdarzy się na pewno.
- **Zalecenie:** numer wersji rekordu i scalanie po polach. Gdy dwie osoby zmienią to samo pole, wygrywa późniejsza zmiana, a druga osoba widzi komunikat.

### A4. Etapy po nazwie, historia etapów jako tekst
- **Problem:**
  - Szansa wskazuje etap jego nazwą.
  - Historia przejść jest zapisana jako tekst wpisu „Kontakt → Oferta”, który `histProb()` rozbiera wyrażeniem regularnym.
  - Zmiana nazwy etapu działa (edytor przenosi rekordy), ale stare wpisy historii mają już inną nazwę. Raporty „konwersja między etapami” i „czas w etapie” będą przez to coraz mniej dokładne.
- **Zalecenie:**
  - Stałe `id` etapu.
  - Osobne, strukturalne pole `stageLog: [{from, to, at}]` przy szansie.
  - Tekst w historii zostaje, ale tylko do czytania przez człowieka.
  - Dzięki temu raport konwersji i czasu w etapie to prosta funkcja, bez zgadywania.

### A5. Lead i szansa: dwa pipeline'y z tymi samymi polami (decyzja produktowa)
- **Problem:**
  - Lead i szansa mają wspólne pola: wartość, walutę, następny krok, termin, opiekuna, firmę i kontakty.
  - Founder prowadzi więc dwa lejki i musi pamiętać, kiedy kliknąć „Konwertuj”.
  - HubSpot ma ten podział, bo obsługuje działy marketingu i sprzedaży. Pipedrive i Attio dla małych zespołów prowadzą jeden lejek z etapem kwalifikacji na początku.
- **Zalecenie:** nie zmieniać przed rozmowami z pilotami. Jeśli piloci potwierdzą, że konwersja jest zbędnym krokiem, leady mogą stać się pierwszym etapem szansy, a obecny ekran „Leady” zamieni się w filtr. To największa zmiana architektury informacji, więc warto ją zrobić świadomie i raz.

### A6. Jeden plik 874 KB i 9 400 linii
To jest zaletą, dopóki pracuje jedna osoba: działa z dysku, bez budowania i jest szybki do zmian. Przy drugim programiście pojawią się konflikty w Git i trudno będzie znaleźć kod. **Zalecenie:** nie przepisywać. Gdy dołączy druga osoba, podzielić kod na moduły (np. widoki, dane, AI) i składać je prostym esbuild do jednego pliku. Aplikacja nadal będzie działać z dysku.

### A7. Zależności zewnętrzne i bezpieczeństwo
- **Font Inter z Google Fonts:**
  - zależność od zewnętrznego serwera;
  - przesyła adres IP użytkownika do Google, co w UE bywa podważane (wyrok sądu w Monachium z 2022 r.).
  - Zalecenie: trzymać font w projekcie. Wymaga jednorazowego pobrania pliku, czyli Twojej zgody.
- **Klucz Claude API w trybie lokalnym** leży w `localStorage` i jest wysyłany prosto z przeglądarki.
  - Dla jednej osoby na własnym komputerze to akceptowalne.
  - Tryb serwera robi to dobrze: klucz jest tylko w zmiennych środowiskowych.
  - Zalecenie: w trybie serwera dodać nagłówek Content-Security-Policy, który zezwala tylko na własny serwer, fonty i API. Reszta nagłówków bezpieczeństwa już jest.

---

## B) Senior Account Executive i solo founder: codzienna sprzedaż

### B1. Home pokazuje za dużo alarmów naraz
- **Problem:**
  - „Na dziś” ma 13 pozycji, z czego 7 czerwonych.
  - Każda pozycja po terminie jest czerwona w całej drugiej linii.
  - Rano founder widzi ścianę czerwieni, a „podstawowe statystyki sprzedaży”, o które prosiłeś, są dopiero pod listą, poza pierwszym ekranem.
- **Zalecenie:**
  - Nad listą trzy liczby w jednym rzędzie: cel miesiąca z pokryciem, wygrane w tym tygodniu, kroki na dziś.
  - Pozycje po terminie zebrane w jedną grupę „Zaległe (4)” na górze listy, z czerwoną kropką zamiast czerwonego tekstu.
  - Jeden duży przycisk „Zacznij serię” uruchamia tryb kolejki, który już istnieje w Zadaniach: kolejne pozycje po kolei, telefon, wpis i następny krok.

### B2. Mail to główny kanał foundera, a Hermes go nie widzi
- **Problem:**
  - Maile trafiają do historii tylko przez BCC i tylko w trybie serwera.
  - Kto zapomni dodać BCC, ma w CRM dziurę. „Ostatni kontakt” i alarm „bez kontaktu 14+ dni” kłamią, bo nie widzą odpisanych maili.
  - To najczęstszy powód, dla którego handlowcy przestają ufać CRM.
- **Zalecenie:** połączenie Gmaila i Outlooka tylko do odczytu, które dopasowuje maile do kontaktów po adresie. Wystarczą metadane (kto, kiedy, temat), treść tylko na żądanie. To największa pojedyncza poprawa wiarygodności danych.

### B3. Telefon z komórki bez domknięcia
- **Problem:** link `tel:` otwiera połączenie, ale po powrocie do Hermesa nic się nie dzieje. Rozmowa nie trafia do historii, chyba że handlowiec sam o tym pamięta.
- **Zalecenie:** Hermes zapamiętuje, do kogo dzwoniłeś. Gdy wracasz do aplikacji (zdarzenie `visibilitychange`), pokazuje pytanie „Jak poszła rozmowa z Ewą Nowak?” z trzema przyciskami: Odebrała, Nie odebrała, Oddzwonić. Potem od razu pyta o następny krok. To mała zmiana, a w terenie oszczędza najwięcej.

### B4. Gotowe rytmy follow-upu zamiast pustych automatyzacji
- **Problem:**
  - Automatyzacje istnieją, ale founder nie będzie ich konfigurował od zera.
  - Najczęstszy scenariusz: wysłałem ofertę, klient milczy 3 dni, potem kolejne 7.
- **Zalecenie:**
  - 3 gotowe reguły do włączenia jednym kliknięciem:
    - po ofercie: przypomnienie po 3 dniach;
    - lead bez odpowiedzi: drugi kontakt po 2 dniach;
    - wygrana: zadanie „poproś o polecenie” po 30 dniach.
  - Bez edytora sekwencji i bez wysyłki maili za handlowca.

### B5. Dodawanie kontaktu z tego, co już masz
Founder dostaje kontakt w podpisie maila, na wizytówce albo na LinkedIn. **Zalecenie:** w oknie „Dodaj” pole „Wklej tekst”. Hermes AI rozpozna imię, firmę, stanowisko, email i telefon, a Ty tylko zatwierdzasz. Wpisywanie głosem już jest, więc to naturalne uzupełnienie.

### B6. Wygrana i Przegrana obok kosza
- **Problem:**
  - W nagłówku szansy przyciski stoją w kolejności Przegrana, Wygrana, Napisz, Umów, Zapytaj AI i kosz.
  - Przegrana jest pierwsza, a usunięcie leży w tym samym rzędzie co przyciski używane codziennie.
- **Zalecenie:** Wygrana i Przegrana na końcu paska etapów (wzorzec Pipedrive). Usuwanie w menu „⋯”.

---

## C) Senior UX/UI designer: design i przyjazność

### C1. Błąd: podwójne okruszki na rekordzie
Po wejściu w szansę z pipeline'u okruszki pokazują „Szanse / Szanse / Wyposażenie salonu”. Potwierdzone w teście. Powinno być „Szanse / Wyposażenie salonu”.

### C2. Za dużo kontrolek nad pipeline'em
- **Problem:**
  - Nad pipeline'em są:
    - linia statystyk i tytuł;
    - dwuliniowy opis;
    - pasek z ośmioma kontrolkami: Lista/Pipeline, gęstość, trzy przyciski osób, Przegląd lejka, Edytuj etapy, Pokaż przegrane;
    - baner ostrzeżeń.
  - Pierwsza karta zaczyna się dopiero w 43% wysokości ekranu. Na telefonie przed pierwszą kartą jest prawie cały ekran nagłówka.
- **Zalecenie:**
  - Opis pokazywać tylko przy pustym lejku.
  - Trzy przyciski osób zamienić na jedno pole „Wszyscy ▾”.
  - „Edytuj etapy” i „Pokaż przegrane” przenieść do menu „⋯”.
  - Baner zmniejszyć do jednej linii nad kolumnami.
  - Efekt: karty widać o około 150 px wyżej.

### C3. Czerwień jest nadużywana
Czerwony oznacza dziś zarówno „po terminie”, jak i „pilne”, i zabarwia całe linie tekstu. Kiedy wszystko jest pilne, nic nie jest pilne. **Zalecenie:** czerwona tylko kropka i data, nazwa firmy w zwykłym kolorze. Pełna czerwień tylko dla jednego najważniejszego alarmu na ekranie.

### C4. Niespójne nazwy
- **Przykłady:**
  - Pasek etapów na rekordzie kończy się „Zamknięcie”, a kolumna w pipeline to „Wygrana”.
  - „Pipeline”, „Lejek” i „Przegląd lejka” oznaczają to samo.
  - Menu miesza angielskie nagłówki (CRM, Sales Activities, Projects) z polskimi pozycjami.
- **Zalecenie:**
  - Krótki słownik w `docs/` i jedno słowo na jedno pojęcie.
  - Decyzja o języku menu: albo wszystko po polsku, albo nagłówki po angielsku konsekwentnie, także w nazwach ekranów.

### C5. Nagłówek rekordu
- **Problem:**
  - Sześć przycisków i kosz w jednym rzędzie.
  - Sekcja „Produkty i oferta” zajmuje miejsce także wtedy, gdy jest pusta.
  - Najważniejszy element strony, następny krok, jest dobrze wyróżniony, ale konkuruje z rzędem przycisków.
- **Zalecenie:**
  - W nagłówku: Napisz, Umów, Zapytaj AI.
  - Wygrana i Przegrana przy pasku etapów (B6).
  - Pustą sekcję produktów zwinąć do jednej linii „Dodaj produkty”.

### C6. Karta w kanbanie: hierarchia
- **Problem:**
  - Odznaka „9 dni w etapie”, kropka aktywności i kwadrat z inicjałami walczą o uwagę w górnym rzędzie.
  - Kwota, czyli to, na co handlowiec patrzy najpierw, jest na dole karty.
- **Zalecenie:**
  - Kwota przy nazwie firmy w pierwszej linii.
  - Odznakę dni pokazywać tylko po przekroczeniu alarmu.
  - Kropka aktywności zostaje.

### C7. Telefon
- **Problem:**
  - Na telefonie górny pasek pipeline'u trzeba przewijać w bok.
  - Na dolnym pasku są Home, Szanse, Dodaj i Leady, a Zadań brakuje. Zadania to drugi najczęściej używany ekran w terenie.
- **Zalecenie:** Zadania zamiast Leadów na dolnym pasku (Leady zostają w menu „Więcej”) oraz zwarty nagłówek na telefonie (C2).
- **Uwaga:** Chrome bez okna nie renderuje węższych ekranów niż 500 px, więc widok 390 px warto potwierdzić na prawdziwym telefonie.

---

## Wnioski

1. **Fundament danych jest ważniejszy niż kolejne funkcje.**
   - Cicha utrata danych (A1) i wolne listy (A2) zniszczą zaufanie szybciej niż jakikolwiek brak funkcji.
   - Obie poprawki są małe.
2. **CRM jest tak dobry, jak kompletna jest jego historia.**
   - Bez maili (B2) i bez domknięcia telefonów (B3) wskaźniki „ostatni kontakt” i „bez kontaktu” są niepewne.
   - To podważa najmocniejszą część Hermesa: listę „Na dziś” i przegląd lejka.
3. **Interfejs wymaga odejmowania, nie dodawania.**
   - Mniej kontrolek nad pipeline'em, mniej czerwieni, krótszy nagłówek rekordu i jeden słownik nazw.
   - Każda z tych zmian upraszcza Hermesa, zgodnie z zasadą „lekko i przejrzyście”.
4. **Jedna decyzja produktowa czeka na pilotów:** czy lead i szansa to dwa obiekty, czy jeden lejek (A5).

## Rekomendowane usprawnienia

### Teraz (małe zmiany, duży efekt, około 1–2 dni)
| # | Usprawnienie | Perspektywa | Wysiłek |
|---|---|---|---|
| 1 | Widoczny błąd zapisu, eksport kopii zapasowej, licznik miejsca | A1 | S |
| 2 | Indeks historii po rekordzie i porcjowanie wierszy list | A2 | S |
| 3 | Poprawka podwójnych okruszków | C1 | XS |
| 4 | Odchudzony nagłówek pipeline'u: opis tylko przy pustym, pole „Wszyscy ▾”, menu „⋯” | C2 | S |
| 5 | Czerwień tylko na kropce i dacie; grupa „Zaległe” na Home | B1, C3 | S |
| 6 | Wygrana i Przegrana przy pasku etapów, kosz w „⋯” | B6, C5 | S |
| 7 | Spójne nazwy: „Wygrana” zamiast „Zamknięcie”, jeden termin dla lejka | C4 | XS |

### Następnie (najwyższa wartość dla sprzedającego)
| # | Usprawnienie | Perspektywa | Wysiłek |
|---|---|---|---|
| 8 | „Jak poszła rozmowa?” po powrocie z połączenia | B3 | S |
| 9 | Trzy liczby nad „Na dziś” i przycisk „Zacznij serię” | B1 | S |
| 10 | Trzy gotowe reguły follow-upu do włączenia jednym kliknięciem | B4 | S |
| 11 | „Wklej tekst” w oknie Dodaj (AI rozpoznaje kontakt) | B5 | S |
| 12 | Zadania na dolnym pasku w telefonie, kwota w pierwszej linii karty | C6, C7 | XS |
| 13 | Stałe `id` etapów i strukturalna historia etapów | A4 | M |

### Później (fundament pod zespół i skalę)
| # | Usprawnienie | Perspektywa | Wysiłek |
|---|---|---|---|
| 14 | Synchronizacja Gmail i Outlook (tylko odczyt, metadane) | B2 | L |
| 15 | IndexedDB zamiast `localStorage` | A1 | M |
| 16 | Wersje rekordów i scalanie po polach na serwerze | A3 | M |
| 17 | Font w projekcie i nagłówek CSP w trybie serwera | A7 | XS |
| 18 | Podział kodu na moduły z prostym budowaniem, gdy dołączy druga osoba | A6 | M |

### Decyzja po rozmowach z pilotami
- Jeden lejek z etapem kwalifikacji czy osobne leady (A5).
- Język menu: całość po polsku czy konsekwentnie po angielsku (C4).

### Świadomie nie robimy
Te funkcje są typowe dla dużych CRM, ale nie pasują do lekkiego narzędzia dla foundera:
- edytor sekwencji mailowych;
- historia zmian każdego pola;
- role kontaktów w szansie;
- własne układy karty rekordu;
- osobne lejki dla upsellu;
- rozbudowane raporty.

Wysiłek: XS do 2 godzin, S do dnia, M kilka dni, L tydzień lub więcej.
