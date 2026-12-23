# Ruch w Hermes CRM: audyt i zasady (0.26)

Kontynuacja [`animacje-0.16.md`](animacje-0.16.md) (0.16). Tamten dokument opisuje animacje ukończenia i sukcesu. Ten obejmuje ruch w codziennej pracy na komputerze.

## Wnioski

Hermes miał już dużo dobrego ruchu w miejscach, które dają handlowcowi satysfakcję:

- odhaczanie zadania (kreska, przekreślenie, wysunięcie wiersza);
- karta lądująca w nowym etapie;
- wypełnianie paska etapów;
- świętowanie wygranej i serii;
- gesty i przejścia na telefonie.

Wszystko wyłączało się przy systemowym „ogranicz ruch”.

Brakowało ruchu w najczęstszych czynnościach na komputerze:

- **Zmiana ekranu była natychmiastowa,** więc nowy widok „przeskakiwał”.
- **Okna i panel boczny gasły w jednej klatce.** Otwierały się płynnie, a znikały skokiem.
- **Menu „⋯” pojawiało się bez przejścia,** choć menu „Dodaj” je miało.
- **Przyciski nie reagowały na wciśnięcie,** zmieniały tylko kolor po najechaniu.
- **Po zmianie wartości w tabeli** jedynym potwierdzeniem był komunikat na dole ekranu. Wzrok zostawał na komórce, która nie dawała znaku.
- **Paski celu i postępu stały w miejscu,** więc nie przyciągały uwagi przy wejściu na ekran.

## Wzorce

HubSpot, Pipedrive ani Attio nie publikują swoich wytycznych dotyczących ruchu. Nie znalazłem też oficjalnych wartości dla Linear. Punktem odniesienia są systemy projektowe, które je udostępniają, a zasady są w nich zgodne:

- **Krótko.** Drobne reakcje trwają 50–150 ms ([Atlassian](https://atlassian.design/foundations/motion/applying-motion)). Większe elementy, takie jak okna i komunikaty, około 240 ms ([Carbon](https://carbondesignsystem.com/elements/motion/overview/)).
- **Wejście zwalnia, wyjście przyspiesza.** Element wchodzący hamuje (ease-out), a znikający przyspiesza (ease-in). Ruch liniowy tylko dla rzeczy ciągłych, np. wskaźnika ładowania.
- **Ruch wyjaśnia zmianę stanu, a nie zdobi.** Każda animacja odpowiada na pytanie „co się właśnie stało?”.
- **„Ogranicz ruch” jest obowiązkowe.**

## Co dodaliśmy

| Moment | Ruch | Czas | Po co |
|---|---|---|---|
| Zmiana ekranu (komputer) | treść podnosi się o 4 px i pojawia, sekcje kolejno co 30 ms | 180 ms | widać, że to nowy widok, a nie migotanie |
| Wejście na ekran z paskami | pasek celu, postępu i lejka rośnie od zera | 500 ms | wzrok trafia na postęp |
| Zamknięcie okna | okno opada o 6 px i gaśnie, tło gaśnie | 180 ms | zamknięcie jest tak samo płynne jak otwarcie |
| Zamknięcie panelu bocznego | panel odjeżdża w prawo | 180 ms | ruch odwrotny do otwarcia |
| Telefon: zamknięcie okna | arkusz zjeżdża w dół | 240 ms | zgodnie z gestem przeciągnięcia |
| Menu „⋯” | wysuwa się od przycisku, skala 97% → 100% | 120 ms | spójnie z menu „Dodaj” |
| Rozwijane sekcje (pomoc, notatka zadania, zrobione) | treść wjeżdża | 180 ms | widać, co się rozwinęło |
| Wciśnięcie przycisku | skala 97% | 120 ms | potwierdzenie dotyku |
| Zapis w komórce tabeli | tło komórki błyska kolorem akcentu i gaśnie | 900 ms | potwierdzenie tam, gdzie patrzy handlowiec |

## Zasady na przyszłość

1. **Trzy czasy:** `--t-fast` 120 ms (reakcje), `--t-base` 180 ms (wejście ekranu, rozwinięcie, wyjście), `--t-slow` 240 ms (arkusze na telefonie). Dłużej tylko przy świętowaniu.
2. **Dwie krzywe:** `--e-out` przy wejściu, `--e-in` przy wyjściu.
3. **Przesunięcia najwyżej o 4–6 px na komputerze.** Ruch ma być ledwie zauważalny.
4. **Animujemy tylko przy zmianie,** nie przy każdym rysowaniu. Hermes rysuje ekran po każdej czynności, więc animacja wejścia włącza się tylko wtedy, gdy zmienia się ekran albo rekord.
5. **Animacja nie może opóźniać logiki.** Zamknięte okno znika z aplikacji od razu. Gaśnie tylko jego kopia, bez identyfikatorów i bez możliwości kliknięcia.
6. **Przy „ogranicz ruch” wszystko jest natychmiastowe.** Pilnuje tego reguła CSS i `canAnimate()` w kodzie.
7. **Bez animacji w pętli** poza stanami trwającymi: nagrywanie głosu, trwające połączenie, pisanie odpowiedzi przez AI.

Test `tests/ruch-0.26.test.js` sprawdza zasady 1, 4, 5 i 6.

## Świadomie nie robimy

- **Liczniki nabijające liczby w kafelkach.** Wyglądają efektownie w prezentacji, ale opóźniają odczyt, a handlowiec chce zobaczyć liczbę od razu.
- **Szkielety ładowania.** Hermes wczytuje dane lokalnie, ekran pojawia się od razu. Wrócimy do nich, jeśli serwer będzie odpowiadał wolno.
- **Przesuwany wskaźnik w przełączniku Lista/Pipeline.** Zmiana tła wystarcza, a cały ekran i tak wchodzi animacją.
- **Animowany lot kart między kolumnami pipeline'u.** Karta, która ląduje, jest już podświetlona. Lot przez ekran przy kilkudziesięciu kartach rozpraszałby.
