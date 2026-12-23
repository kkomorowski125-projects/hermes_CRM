# Model danych

Hermes ma pięć obiektów biznesowych (firma, kontakt, lead, szansa, projekt), zadania i dziennik aktywności. Wszystko żyje w obiekcie `db` i zapisuje się w `localStorage` przeglądarki.

## Relacje

```
Firma 1 ── n Kontakt            kontakt.company → firma.id
Firma 1 ── n Lead               lead.company → firma.id
Firma 1 ── n Szansa             szansa.company → firma.id
Lead  n ── n Kontakt            lead.contacts[] → kontakt.id (pierwszy = główny)
Szansa n ── n Kontakt           szansa.contacts[] → kontakt.id (pierwszy = główny)
Lead  1 ── 0..1 Szansa          lead.dealId ↔ szansa.leadId (po konwersji)
Szansa 1 ── 0..1 Projekt        szansa.projectId ↔ projekt.dealId (po wygranej)
Firma 1 ── n Projekt            projekt.company → firma.id
Rekord 1 ── n Zadanie           zadanie.obj + zadanie.rid
Rekord 1 ── n Aktywność         aktywnosc.obj + aktywnosc.rid
```

## Firma (`company`)

| Pole | Typ | Opis |
| --- | --- | --- |
| `id` | tekst | Identyfikator, np. `c1` |
| `name` | tekst, wymagane | Nazwa firmy |
| `domain` | tekst | Strona www |
| `industry` | tekst | Branża |
| `city` | tekst | Miasto |
| `employees` | liczba | Liczba pracowników |
| `nip` | tekst | NIP |
| `owner` | lista | Właściciel; puste w danych sprzed 0.34 |
| `created` | data | Data dodania |

## Kontakt (`contact`)

| Pole | Typ | Opis |
| --- | --- | --- |
| `id` | tekst | Identyfikator, np. `p1` |
| `name` | tekst, wymagane | Imię i nazwisko |
| `email` | email | Adres email |
| `phone` | telefon | Numer telefonu z numerem kierunkowym, np. `+48 531 349 225` |
| `company` | powiązanie z firmą | Firma, w której pracuje |
| `role` | tekst | Stanowisko |
| `owner` | lista | Właściciel; puste w danych sprzed 0.34 |
| `created` | data | Data dodania |

## Lead (`lead`)

| Pole | Typ | Opis |
| --- | --- | --- |
| `id` | tekst | Identyfikator, np. `l1` |
| `name` | tekst, wymagane | Nazwa leada, zwykle nazwa firmy |
| `company` | powiązanie z firmą | Firma |
| `contacts` | lista identyfikatorów kontaktów | Osoby, pierwsza jest główna |
| `status` | lista | Nowy, W kontakcie, Kwalifikacja, Skonwertowany, Odrzucony |
| `statusAt` | data | Data ostatniej zmiany statusu |
| `icp` | lista | Pasuje, Do sprawdzenia, Nie pasuje |
| `source` | lista | Strona www, Polecenie, Targi, Cold mailing, LinkedIn, Inne |
| `value` | kwota | Szacowana wartość |
| `cur` | lista | Waluta rekordu (PLN, EUR, GBP, USD); puste oznacza walutę podstawową. To samo pole mają szansa i projekt |
| `owner` | lista | Właściciel (profil handlowca) |
| `disqReason` | lista | Powód odrzucenia, gdy status = Odrzucony |
| `dealId`, `convertedAt` | tekst, data | Szansa utworzona z leada i data konwersji |
| `created` | data | Data dodania |

Otwarte leady to te ze statusem Nowy, W kontakcie albo Kwalifikacja.

## Szansa (`deal`)

| Pole | Typ | Opis |
| --- | --- | --- |
| `id` | tekst | Identyfikator, np. `d1` |
| `name` | tekst, wymagane | Nazwa szansy |
| `company` | powiązanie z firmą | Firma |
| `contacts` | lista identyfikatorów kontaktów | Osoby, pierwsza jest główna |
| `value` | kwota | Wartość w walucie rekordu (`cur`) |
| `stage` | lista | Etap z ustawień lejka albo Wygrana, Przegrana |
| `stageAt` | data | Data wejścia do bieżącego etapu |
| `prevStage` | tekst | Etap przed zamknięciem (do ponownego otwarcia) |
| `close` | data | Planowane zamknięcie |
| `closedAt` | data | Data wygranej lub przegranej |
| `owner` | lista | Właściciel |
| `lostReason` | lista | Powód przegranej |
| `leadId` | tekst | Lead, z którego powstała szansa |
| `created` | data | Data dodania |

**Prognoza ważona** = wartość × prawdopodobieństwo etapu. Domyślnie Nowe 10%, Kontakt 25%, Oferta 50%, Negocjacje 75%. Prawdopodobieństwa zmieniasz w ustawieniach lejka.

## Projekt (`project`)

| Pole | Typ | Opis |
| --- | --- | --- |
| `id` | tekst | Identyfikator, np. `j1` |
| `name` | tekst, wymagane | Nazwa projektu |
| `company`, `contacts` | powiązania | Firma i osoby, pierwsza jest główna |
| `phase`, `phaseAt` | lista, data | Faza z ustawień tablicy i data wejścia do niej |
| `status` | lista | Aktywny, Wstrzymany, Zakończony, Anulowany |
| `health` | lista | Na torze, Zagrożony, Opóźniony |
| `value` | kwota | Budżet |
| `start`, `end` | data | Start i planowany koniec |
| `owner` | lista | Właściciel |
| `dealId`, `closedAt` | tekst, data | Szansa źródłowa i data zamknięcia |
| `kind` | lista | Wdrożenie albo Abonament |
| `mrr` | kwota | Abonament miesięczny (przy wdrożeniu: planowany po uruchomieniu) |
| `hoursBudget` | liczba | Budżet godzin wdrożenia |
| `plan`, `term`, `renewal` | tekst, liczba, data | Pakiet, okres umowy w miesiącach i data odnowienia abonamentu |
| `hoursMonth` | liczba | Godziny w pakiecie miesięcznym abonamentu |
| `mrrLog` | lista | Historia MRR: `{ d, mrr }`, z niej liczą się nowy MRR, ekspansja, kontrakcja i utracony MRR (churn) |
| `churnReason`, `renewSnooze` | lista, data | Powód rezygnacji i przełożone przypomnienie o odnowieniu |
| `parentId`, `childId` | tekst | Wdrożenie i abonament, który po nim powstał |
| `created` | data | Data dodania |

Aktywne projekty to te ze statusem Aktywny albo Wstrzymany. Postęp projektu to odsetek zrobionych zadań projektu.

## Zadanie (`task`)

| Pole | Typ | Opis |
| --- | --- | --- |
| `id` | tekst | Identyfikator, np. `t1` |
| `title` | tekst | Treść |
| `type` | tekst | `todo`, `call`, `email`, `meeting` |
| `priority` | liczba | 1 Pilny, 2 Wysoki, 3 Średni, 4 Brak |
| `due`, `time` | data, godzina | Termin i opcjonalna godzina |
| `owner` | tekst | Osoba odpowiedzialna |
| `obj`, `rid` | tekst | Powiązany rekord (lead, szansa, projekt, firma, kontakt) |
| `notes` | tekst | Notatka |
| `recur` | tekst | `daily`, `weekly`, `monthly` albo puste |
| `dur` | liczba | Czas trwania spotkania w minutach |
| `done`, `doneAt` | tak/nie, data | Wykonanie |
| `created` | data | Data dodania |

Od wersji 0.20 to jedyny model zadań. Zadania zapisane wcześniej w linii GitHub (`done` jako data, bez typu i priorytetu) są przeliczane przy wczytaniu: `done` staje się tak/nie, data trafia do `doneAt`, brakujący typ to `todo`, brakujący priorytet to 4. Serwer czyta oba formaty.

### Plan rekordu (od 0.34)

Leady, szanse i projekty nie mają już pól `nextStep` i `nextDate`. Plan to najbliższe otwarte zadanie albo umówione spotkanie: liczy go `planOf(obj, r)`, a dla szansy uwzględnia też spotkania leada źródłowego.

`stepsToTasks()` zamienia dawny krok otwartego rekordu na zadanie i czyści oba pola. Identyfikator zadania (`s_<rekord>_<skrót treści i terminu>`) jest zawsze taki sam, więc dwa urządzenia nie utworzą dwóch zadań, a ponowne uruchomienie niczego nie zmienia. Krok, który powtarzał umówione spotkanie, znika bez zadania. Rekordów zamkniętych migracja nie rusza.

Zadania zamknięte razem z rekordem (przegrana, odrzucenie) mają `dropped: true`. Nie liczą się jako wykonane i wracają po cofnięciu.

## Aktywność (`activity`)

| Pole | Typ | Opis |
| --- | --- | --- |
| `id` | tekst | Identyfikator |
| `obj`, `rid` | tekst | Obiekt i identyfikator rekordu, którego dotyczy wpis |
| `type` | tekst | `note`, `call`, `email`, `meeting`, `task` (zamknięty krok), `time` (czas pracy), `stage` (zmiana etapu lub statusu), `system` |
| `text` | tekst | Treść |
| `at` | data i godzina | `RRRR-MM-DDTGG:MM` |
| `outcome` | tekst | Wynik rozmowy, np. „Nie odebrał(a)” |
| `hours` | liczba | Godziny pracy (wpisy `time` na projektach) |
| `who` | tekst | Kontakt, z którym była rozmowa |

Historia rekordu zbiera wpisy z rekordów powiązanych: firma widzi wpisy swoich kontaktów, leadów i szans; szansa widzi wpisy swoich kontaktów i źródłowego leada. Ostatni kontakt liczy się z notatek, telefonów, emaili i spotkań.

## Pola własne

W Ustawieniach możesz dodać do każdego obiektu pola typu tekst, liczba, kwota, data, lista wyboru, email i telefon. Pole własne ma klucz `cf…` i zapisuje się w rekordzie jak pola wbudowane. Pola wbudowane (`core`) można tylko przemianować.

## Ustawienia (`settings`)

| Klucz | Opis |
| --- | --- |
| `userName`, `company` | Profil właściciela konta i nazwa firmy |
| `userEmail`, `userRole`, `meTarget` | Dane profilu właściciela w zespole |
| `target`, `targetSet` | Cel sprzedaży na miesiąc w zł |
| `team` | Profile handlowców: `{ id, name, email, role, target }` |
| `stages` | Etapy otwarte: `{ name, prob, hint, color }` |
| `phases` | Fazy tablicy projektów: `{ name, hint, color }` |
| `currency` | Waluta podstawowa: `PLN`, `EUR`, `GBP` albo `USD` |
| `rates` | Kursy w PLN za 1 jednostkę, np. `{ "EUR": 4.25, "GBP": 4.95, "USD": 3.95 }` |
| `phoneCC` | Domyślny numer kierunkowy dla numerów bez plusa, np. `48` |
| `taskGoal` | Dzienny cel zamkniętych zadań (domyślnie 5) |
| `aLayout` | Układ modułów analityki: `{ id, w }`, szerokość 4, 6, 8 lub 12 kolumn |
| `onboardingHidden` | Czy ukryto listę startową w Profilu i ustawieniach |

## Zapis na serwerze

W trybie serwera każdy rekord jest wierszem tabeli `records`: identyfikator firmy, typ (`company`, `contact`, `lead`, `deal`, `activity`), identyfikator, dane w JSON w tym samym kształcie co w przeglądarce, właściciel, czas i autor zmiany oraz znacznik usunięcia. Ustawienia firmy (cel, etapy, nazwy pól, pola własne) są w tabeli `orgs`, a preferencje osoby (układ Analityki) w `users.prefs`. Pozostałe tabele: `users`, `memberships`, `sessions`, `invites`, `password_resets`, `audit_log`, `ai_usage` ([serwer](serwer.md)).

## Zapis w przeglądarce

| Klucz `localStorage` | Zawartość |
| --- | --- |
| `hermes-crm-v3` | Bieżące dane: `db`, `settings`, nazwy pól i pola własne |
| `hermes-crm-v2` | Dane starszej wersji, czytane tylko przy pierwszym uruchomieniu |
| `hermes-ai-config` | Klucz Claude API i model; nie trafia do kopii zapasowej |

Kopia zapasowa (JSON) ma kształt:

```json
{
  "app": "hermes-crm",
  "v": 3,
  "savedAt": "2026-10-30T21:00",
  "db": { "company": [], "contact": [], "lead": [], "deal": [], "project": [], "task": [], "activity": [] },
  "settings": { "target": 100000, "stages": [], "team": [] },
  "labels": { "lead": { "name": "Nazwa leada" } },
  "custom": { "lead": [] }
}
```

## Migracja z wersji 2

`migrateDb()` uruchamia się przy każdym wczytaniu danych i jest bezpieczna przy wielokrotnym wywołaniu:

- `deal.contact` (jeden kontakt) zamienia się w `deal.contacts` (lista);
- stary lead z polami `companyName`, `email`, `phone` dostaje powiązaną firmę i kontakt, a jego nazwa staje się nazwą firmy;
- status „Zakwalifikowany” zamienia się w „Skonwertowany”;
- dane bez projektów i zadań dostają puste listy i domyślne fazy, projekt bez fazy trafia do pierwszej fazy (wersja 0.11).
