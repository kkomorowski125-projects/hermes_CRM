# Hermes CRM: zasady dla agentów

Hermes to CRM dla solo foundera, który sam sprzedaje swój produkt lub usługę.
Obietnica: Hermes mówi, do kogo się teraz odezwać, i pilnuje, żeby żaden klient nie zniknął.
80% produktu jest stałe. 20% użytkownik dopasowuje w wyznaczonych miejscach.

## Zawsze
- Rób tylko to, co jest w karcie. Pomysły spoza zakresu wypisz na końcu, nie wdrażaj.
- Przed zmianą przeczytaj wskazane miejsca w kodzie. Numery linii mogły się przesunąć: szukaj po nazwie funkcji.
- Błąd naprawiaj od testu, który go odtwarza i najpierw nie przechodzi.
- Nie osłabiaj ani nie usuwaj istniejących testów. Jeśli test opisuje zachowanie, które karta świadomie zmienia, popraw go i napisz to w opisie PR.
- Żadna zmiana nie może usunąć danych użytkownika. Migracje są idempotentne i mają test na starym formacie.
- Nie dodawaj zależności bez uzasadnienia w PR i zgody właściciela.
- Teksty interfejsu po polsku, krótko, bez półpauz i myślników.
- Nie zapisuj w repozytorium danych prawdziwych osób, kluczy ani haseł.
- Nie rób commita, push ani wydania bez prośby właściciela.

## Polecenia
- Aplikacja: `npm ci && npm run check && npm test`
- Serwer: `cd server && npm ci && npm run typecheck && npm test`
- Node 22.13 lub nowszy. Przy starszym 22.x testy serwera wymagają `NODE_OPTIONS=--experimental-sqlite`.

## Na koniec każdej karty podaj
1. Co się zmieniło i w których plikach.
2. Wynik poleceń, dosłownie.
3. Czego nie sprawdzono.
4. Jak wycofać zmianę.
