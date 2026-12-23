# Design system: Modern Precision (od 0.21)

Hermes ma wyglądać jak precyzyjne narzędzie: neutralne szarości, jeden akcent marki, cienkie linie zamiast cieni i dużo powietrza. Kolor pojawia się tylko tam, gdzie coś znaczy. Źródłem prawdy są tokeny w warstwie „0.21 · MODERN PRECISION” na końcu arkusza w `index.html`. Ta warstwa jest ostatnia i nadpisuje starsze.

## Zasady

1. **Ramki zamiast cieni.** Panele, tabele i karty oddziela linia `--border`. Cień mają tylko warstwy pływające: menu, okna, powiadomienia.
2. **Jeden akcent.** Electric Violet `#6757F5` oznacza akcję główną, zaznaczenie i fokus. Kolory semantyczne (sukces, uwaga, błąd, informacja) zawsze idą w parze z tekstem albo ikoną.
3. **Mniej kart.** Wskaźniki to jeden pasek z podziałami, a nie osobne kafelki. Nagłówki paneli bez numeracji.
4. **Jedna rodzina pisma.** Inter we wszystkich rolach, także w tytułach. Szeryf z wersji 2.0 został usunięty.
5. **Ciemny tryb projektowany, nie odwracany.** Osobny zestaw tokenów z własnymi tłami, akcentem i kolorami stanów, sprawdzony pod kątem kontrastu.
6. **Spokojny ruch.** Przejścia 120 do 200 ms, pełne wyłączenie przy `prefers-reduced-motion`.

## Kolory

Nowe style korzystają wyłącznie ze zmiennych. Narzędzie `tools/tokenize-colors.py` jednorazowo zamieniło 429 wpisanych kolorów w starszych warstwach na tokeny. Test pilnuje, żeby luźnych kolorów w arkuszu było najwyżej 20 (obecnie 5).

| Token | Jasny | Ciemny | Użycie |
| --- | --- | --- | --- |
| `--bg` | `#F7F7F5` | `#0C0D10` | Tło aplikacji i panelu bocznego |
| `--surface` | `#FFFFFF` | `#131418` | Obszar roboczy, panele, okna |
| `--surface-2` do `--surface-4` | `#FAFAF9` do `#EAEAE7` | `#16181C` do `#24262C` | Wiersze przy najechaniu, pola, tła drugiego planu |
| `--border` | `#E4E6EA` | `#2A2C33` | Obramowania paneli i tabel |
| `--border-2` | `#EDEEF0` | `#212328` | Linie podziału wewnątrz paneli |
| `--border-strong` | `#D2D5DB` | `#383B44` | Pola i przyciski drugorzędne |
| `--text-1` | `#111318` | `#ECEDF0` | Tytuły i tekst główny (grafit) |
| `--text-2` | `#363A44` | `#C7CAD1` | Tekst w treści |
| `--text-3` | `#575C69` | `#A0A4AE` | Opisy, nagłówki kolumn |
| `--text-4` | `#686E7A` | `#868B97` | Etykiety drugiego planu, liczniki |
| `--icon` | `#858B98` | `#8C919C` | Ikony (łupek) |
| `--accent` | `#6757F5` | `#7A6CF7` | Akcent: fokus, zaznaczenie, linki |
| `--accent-solid` | `#6757F5` | `#5B4BE6` | Tło przycisku głównego (biały tekst spełnia AA w obu trybach) |
| `--accent-soft`, `--accent-soft-2` | `#F2F0FE`, `#E7E3FD` | 12% i 20% akcentu | Tła zaznaczeń, aktywnej pozycji, znaczników |
| `--accent-ink` | `#4434C8` | `#C3BCFC` | Tekst na tłach akcentu |
| `--success` | `#1E7A4C` | `#56C48D` | Wygrana, wykonane |
| `--warning` | `#8A5A00` | `#E2B259` | Brak kroku, uwaga |
| `--danger` | `#C0392B` | `#F08772` | Po terminie, przegrana, usuwanie |
| `--info` | `#2F62C8` | `#7FA8F4` | Informacje |
| `--prio-high` | `#A35A00` | `#E8A24E` | Priorytet wysoki zadania |

Każdy kolor stanu ma wersje `-bg` (tło) i `-line` (obramowanie). Starsze nazwy (`--ink`, `--mute`, `--faint`, `--line`, `--paper`, `--ok`, `--late`, `--warn`) są aliasami nowych tokenów, więc stare reguły dziedziczą motyw automatycznie.

## Typografia

| Rola | Rozmiar i krój |
| --- | --- |
| Tytuł strony | 26 px, 600, z kropką w kolorze akcentu (na telefonie 24 px) |
| Tytuł rekordu i okna | 20 do 24 px, 600 |
| Nagłówek panelu | 14 px, 600 |
| Liczby we wskaźnikach | 20 do 24 px, 600, cyfry tabelaryczne |
| Tekst podstawowy | 14 px, interlinia 1,5 |
| Tabele, etykiety, podpisy | 12 do 13 px, 500, pisane zdaniem |

Font: Inter z wariantami `cv05`, `cv08` i `ss03`. Geist z briefu nie został dodany, żeby nie ładować drugiej rodziny; Inter spełnia te same założenia. Cyfry tabelaryczne obowiązują w tabelach, wskaźnikach i kwotach.

## Odstępy, promienie, wysokości

- Odstępy co 4 px: `--s-1` (4) do `--s-16` (64).
- Promienie: `--r-xs` 6 px (znaczniki), `--r-sm` 8 px (pola, przyciski), `--r` 10 px, `--r-lg` 12 px (panele), `--r-xl` 14 px (okna).
- Wysokości kontrolek: 28, 32, 36 i 40 px (`--h-xs` do `--h-lg`). Pola formularzy 40 px, na telefonie 16 px tekstu, żeby iOS nie powiększał.
- Tabele: nagłówek 36 px, wiersz 44 px.
- Fokus: obrys 2 px w kolorze akcentu, pola dodatkowo pierścień `--ring`.

## Układ

- Panel boczny jasny, w kolorze tła: 236 px po rozwinięciu, 64 px po zwinięciu (klawisz [ albo polecenie w palecie). Aktywna pozycja to biała pigułka z ikoną w kolorze akcentu.
- Obszar roboczy jako biała powierzchnia z cienką ramką. Górny pasek 56 px z wyszukiwarką i Hermes AI.
- Poniżej 600 px obowiązuje wersja mobilna z 0.19: nagłówek, dolny pasek, arkusze. Wyszukiwarka i AI w nagłówku zwijają się do ikon 40 px.

## Komponenty

| Komponent | Klasa | Uwagi |
| --- | --- | --- |
| Przycisk główny | `.primary-button` | Tło `--accent-solid`, jeden na widok |
| Przycisk drugorzędny | `.ghost-button` | Tło `--surface`, ramka `--border-strong` |
| Panel | `.panel` | Ramka bez cienia, promień 12 px |
| Wskaźniki | `.metrics` | Jeden pasek z pionowymi podziałami |
| Przełącznik | `.seg` | Aktywna opcja na białym tle z ramką |
| Znacznik | `.tag`, `.chip-btn` | Promień 6 px, kolor stanu plus tekst |
| Okno, paleta | `.modal`, `.cmd` | Cień `--sh-modal` |
| Powiadomienie | `.toast` | Ciemne tło `--inverse` w obu motywach |

## Paleta poleceń

Paleta (Ctrl K albo ⌘ K) jest głównym skrótem do wszystkiego. Bez zapytania pokazuje sekcję „Polecenia”: motyw jasny, ciemny i systemowy, zwinięcie panelu, pomoc. Po wpisaniu tekstu pasujące polecenia są nad wynikami wyszukiwania. Sekcja „Przejdź do” obejmuje wszystkie strony z panelu.

## Motyw

- Trzy ustawienia: Jasny, Ciemny, Systemowy (Ustawienia, Ogólne, Wygląd albo paleta poleceń).
- Wybór jest zapisywany na urządzeniu w `localStorage` pod kluczem `hermes-theme`. Domyślnie jasny.
- Krótki skrypt w `<head>` ustawia `data-theme` przed pierwszym malowaniem, więc nie ma błysku jasnego ekranu.
- Tryb systemowy reaguje na zmianę ustawień systemu bez przeładowania. `meta theme-color` zmienia się razem z motywem.

## Dostępność

- Kontrast WCAG 2.2 AA dla wszystkich par tekst i tło w obu motywach. Test `tests/modern-precision.test.js` liczy kontrast z tokenów, a audyt w przeglądarce sprawdził 16 ekranów i okien w każdym motywie.
- Fokus klawiatury zawsze widoczny. Przyciski z samą ikoną mają `aria-label`.
- Kolor nigdy nie jest jedynym nośnikiem informacji.
- `prefers-reduced-motion` wyłącza animacje i przejścia.

## Zasady pisania

Bez zmian: po polsku, krótko, bez myślników jako interpunkcji, bez wdów i sierot, przyciski mówią, co się stanie (szczegóły niżej, w opisie wersji 2.0).

---

## Historia: design system 2.0 (0.15 do 0.20)

> Opis poprzedniej warstwy, zostaje dla historii. Wartości kolorów i typografii są nieaktualne.

Hermes jest lekki, spokojny i czytelny: chłodne szarości dostrojone do akcentu iris, jeden kolor wyróżnienia, dużo powietrza i cienkie linie. W CRM większość czasu się czyta, więc typografia jest podporządkowana czytaniu, a kolor pojawia się tylko tam, gdzie coś mówi. Wersja 2.0 systemu (od 0.15) wynika z audytu designu.

### Zasady

1. **Czytelność przed ozdobą.** Jedna rodzina do czytania, etykiety pisane zdaniem, bez rozstrzelonych wersalików.
2. **Jeden głos marki.** Szeryf tylko w tytułach stron, rekordów i okien. Reszta interfejsu jest neutralna.
3. **Trzy poziomy powierzchni.** Tło aplikacji, obszar roboczy, białe panele. Bez wzorów w tle.
4. **Akcje ciche do chwili użycia.** Szybkie akcje w wierszach są bez ramek, ramka pojawia się przy najechaniu.
5. **Spokojny ruch.** Bez podskakiwania przycisków, krótkie przejścia, pełne wyłączenie przy `prefers-reduced-motion`.

### Kolory

Wszystkie kolory są zmiennymi CSS w `:root` (blok „design system 2.0” na końcu arkusza). Nowe style korzystają ze zmiennych, nie z wpisanych wartości.

| Zmienna | Wartość | Użycie |
| --- | --- | --- |
| `--accent` | `#5B61B8` | Przyciski główne, aktywny etap, kropka w tytule strony |
| `--accent-hover` | `#4E54AA` | Najechanie na przycisk główny |
| `--accent-2` | `#8B90DA` | Obramowania przy najechaniu, drugi kolor wykresów |
| `--accent-soft` | `#F3F3FC` | Tła wyróżnionych paneli i wybranych przycisków |
| `--accent-soft-2` | `#E7E8F8` | Znaczniki, zaznaczenia, ukończone etapy |
| `--accent-line` | `#DADCF3` | Obramowania elementów z akcentem |
| `--accent-ink` | `#3D4290` | Tekst na tłach akcentu |
| `--ink` | `#17181F` | Tytuły |
| `--ink2` | `#262833` | Mocny tekst w treści |
| `--text` | `#3D3F4C` | Tekst podstawowy |
| `--mute` | `#696C7B` | Opisy, podpisy, nagłówki kolumn |
| `--faint` | `#8A8D9B` | Etykiety drugiego planu, liczniki |
| `--canvas` | `#F4F4F7` | Tło aplikacji i menu bocznego |
| `--paper` | `#FBFBFD` | Obszar roboczy |
| `--line` | `#E2E3EA` | Obramowania paneli |
| `--line2` | `#ECECF1` | Linie podziału w panelach i tabelach |
| `--line-strong` | `#D4D5DE` | Obramowania pól i przycisków drugorzędnych |
| `--ok` | `#2F7D5B` | Wygrana, sukces |
| `--late` | `#B4432F` | Po terminie, przegrana, usuwanie |
| `--warn` | `#94660F` | Brak kroku, uwaga |

Kontrast: `--text` i `--mute` spełniają WCAG AA na białym i na `--paper`; `--faint` służy tylko do informacji drugorzędnych, które są powtórzone w innym miejscu. Monogramy firmy i profilu w menu mają ciepłe, beżowe tła.

### Typografia

| Rola | Font | Rozmiar i krój |
| --- | --- | --- |
| Tytuł strony | Source Serif 4 | 34 px, 500, światło −1,8% |
| Tytuł rekordu | Source Serif 4 | 30 px (szuflada 24 px), 500 |
| Tytuł okna, pusty stan | Source Serif 4 | 24 px, 500 |
| Nagłówek panelu | Inter | 15,5 px, 600 |
| Liczby w kafelkach | Inter | 24 do 30 px, 600, cyfry tabelaryczne |
| Tekst podstawowy | Inter | 14 px, interlinia 1,55 |
| Etykiety, podpisy, nagłówki kolumn | Inter | 12 do 13 px, 500, pisane zdaniem |

Inter ma wysoką wysokość x i pełne polskie znaki, dlatego dobrze czyta się w gęstych tabelach. Włączone są warianty `cv05` i `cv08`, które odróżniają małe „l” i wielkie „I”. Cyfry tabelaryczne obowiązują tylko w tabelach, kafelkach i kwotach; w zdaniach cyfry są proporcjonalne. Kwoty formatujemy z odstępem tysięcy i „zł” (`54 000 zł`), a duże w kafelkach jako „54 tys.”.

Długie teksty używają `text-wrap-style: pretty`, a nagłówki `balance`. Nie używamy skrótu `text-wrap`, bo resetuje on `white-space: nowrap` i łamie komórki tabel.

### Komponenty

| Komponent | Klasa | Uwagi |
| --- | --- | --- |
| Przycisk główny | `.primary-button` | Jeden na widok; wersja `.sm` w paskach narzędzi |
| Przycisk dodawania z mikrofonem | `.split-add` | Przycisk główny + `.split-mic` |
| Przycisk drugorzędny | `.ghost-button` | Białe tło, obramowanie `--line-strong`, wysokość 38 px |
| Przycisk tekstowy | `.text-button` | Akcje w nagłówkach paneli |
| Panel | `.panel` + `.panel-head` | Białe tło, promień 16 px, nagłówek 60 px |
| Przełącznik | `.seg` | Okresy, filtry, widoki |
| Chip | `.chip-btn` | Szybkie daty, filtry osi czasu, podpowiedzi |
| Tag | `.tag` | Etap, status, źródło, z kolorową kropką |
| Kafelek wskaźnika | `.metric`, `.kpi` | Wyróżniony ma tło z gradientem akcentu |
| Karta kanbanu | `.deal-card` | Najbliższe zadanie `.next` w kolorze pilności |
| Szybkie akcje | `.qa` + `.qa-b` | Bez ramki, ramka przy najechaniu na wiersz; ostatnia akcja wiersza zawsze w tym samym miejscu (`.qa-done`, `.qa-plan`) |
| Okno | `.modal` + `.mhead` + `.mfoot` | Szerokie `.wide`, wyszukiwarka `.cmd`, głos `.voice` |
| Powiadomienie | `.toast` | Opcjonalny przycisk akcji, np. „Cofnij” |

**Stany pilności:** dziś na zielonym tle, po terminie na różowym z czerwonym tekstem, brak kroku na żółtym.

### Układ

- Menu boczne 248 px w ciemnej ramie `--frame` w odcieniu iris z delikatną poświatą (wzorowane na panelu HubSpot); nazwa Hermes szeryfem z kropką `--accent-2`, obszar roboczy jako jasna karta z marginesem 8 px, bez wzoru w tle.
- Menu bez nagłówków sekcji: grupy dzielą cienkie linie, obiekty (leady, szanse, firmy, kontakty) są w rozwijanym menu CRM, które otwiera się po najechaniu, kliknięciu albo strzałką.
- Menu zwija się do paska ikon 72 px dyskretnym przyciskiem obok nazwy Hermes albo klawiszem [; po zwinięciu nazwy pokazują podpowiedzi, a wybór zostaje zapamiętany w przeglądarce.
- Treść do 1400 px szerokości, odstęp od góry 32 px, między panelami 12 px.
- Odstępy w krokach 4 i 8 px.
- Promienie: pola i małe przyciski 8 do 10 px, karty kanbanu 12 px, panele i okna 16 px.
- Wiersze tabel 56 px, wiersze listy „Na dziś” 62 px.
- Cienie: `--sh-1` dla paneli, `--sh-2` przy najechaniu, `--sh-pop` dla okien i powiadomień.
- Analityka używa siatki 12 kolumn (`.mgrid`), która przechodzi na 2 kolumny poniżej 1280 px i na 1 poniżej 1000 px.
- Poniżej 820 px menu boczne staje się poziomym paskiem, poniżej 600 px nawigację przejmuje dolny pasek.

### Zasady pisania

- **Po polsku, krótko, konkretnie.** Liczby z jednostkami, daty względne („jutro”, „3 dni temu”).
- **Bez myślników, półpauz i dywizów jako interpunkcji.** Zamiast nich przecinek, dwukropek albo kropka. Piszemy „email” i „follow up”. Test `zespol-lejek-wyszukiwarka.test.js` sprawdza, że w interfejsie nie ma myślników.
- **Bez wdów i sierot.** Jednoliterowe słowa i krótkie przyimki są automatycznie sklejane twardą spacją z następnym słowem ([architektura](architektura.md#typografia-w-dom)).
- **Puste wartości:** w tabelach środkowa kropka `·`, w zdaniach słowo „brak”.
- **Przyciski mówią, co się stanie:** „Zamknij zadanie i zapisz krok”, a nie „OK”.
- **Komunikaty o błędach mówią, co zrobić:** „Podaj nazwę szansy.”

### Dostępność

- Przyciski z samą ikoną mają `aria-label` i `title`.
- Dynamiczne obszary (wyniki, historia AI, transkrypcja) mają `aria-live`.
- Fokus klawiatury jest widoczny (`:focus-visible` w kolorze akcentu).
- Kolor nigdy nie jest jedynym nośnikiem informacji: pilność ma też tekst („po terminie”).
