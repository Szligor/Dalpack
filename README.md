# 📦 Magazyn Dalpack

Interaktywny magazyn materiałów działający w przeglądarce telefonu — odwzorowanie bazy Notion „Magazyn materiałów" (kategorie: Mocowanie, Pakowanie, Folia, Pasy, Czujniki; lokalizacje: 🚚 Na aucie i 🏭 Magazyn Opole).

## Funkcje

- **Trzy widoki**: Wszystko / 🚚 Auto / 🏭 Opole (jak widoki w Notion)
- **Liczniki +/−** przy każdej pozycji — przytrzymaj przycisk, żeby liczyć szybciej; stuknij liczbę, żeby wpisać dokładną wartość
- **Przenoszenie** materiału między autem a magazynem Opole jednym stuknięciem
- **Wyszukiwarka** materiałów
- **Dodawanie / edycja / usuwanie** pozycji i kategorii, z cofaniem (Cofnij)
- **Kopia zapasowa**: eksport i import danych do pliku JSON (menu ⋮)
- **Działa offline** (PWA) — po pierwszym otwarciu nie potrzebuje internetu
- Tryb jasny i ciemny (zgodnie z ustawieniem telefonu)

Dane zapisują się w pamięci przeglądarki telefonu (localStorage). Żeby przenieść stan na inne urządzenie, użyj eksportu/importu w menu ⋮.

## 🪵 Skrzynie (plany budowy skrzyń)

Druga aplikacja w tym repozytorium: **https://szligor.github.io/Dalpack/skrzynie/**

- Wpisujesz numer, ilość i wymiary zewnętrzne skrzyni, układ (ściany zewnętrzne z odbojnicami albo czoła do ziemi), płytę, deski i krawędziaki.
- Aplikacja rysuje plan jak nasze karty: **Schemat**, **Płyty** (rozkrój OSB), **Budowa** (Podstawa, Ściana, Czoło, Wieko, Złożenie z krokami) i **Cięcie** (lista do ukośnicy i z ilu desek/krawędziaków ciąć).
- **Wyślij obraz** robi PNG z bieżącej strony i otwiera menu Udostępnij (WhatsApp). **PDF całości** drukuje wszystkie strony.
- Działa offline, dane zostają w telefonie; kopia zapasowa do pliku na liście skrzyń.
- Na iPhonie: Safari → Udostępnij → „Do ekranu początkowego”. Uwaga: skrzynie zapisane w Safari i w aplikacji z ekranu początkowego to dwa osobne schowki.

Źródła i budowanie: `skrzynie-src/`.

## Jak otworzyć na telefonie

Aplikacja jest opublikowana na GitHub Pages: **https://szligor.github.io/Dalpack/**

Dodaj ją do ekranu głównego:
- **Android (Chrome)**: menu ⋮ → „Dodaj do ekranu głównego"
- **iPhone (Safari)**: przycisk Udostępnij → „Do ekranu początkowego"

Od tej pory aplikacja otwiera się jak zwykła apka, na pełnym ekranie i offline.

## Publikowanie zmian

Strona jest serwowana z gałęzi `gh-pages`. Po zmianach w kodzie zaktualizuj ją tak:

```bash
git push origin <twoja-gałąź>:gh-pages
```

## Struktura

- `index.html` — cała aplikacja (HTML + CSS + JS, bez zależności)
- `manifest.webmanifest`, `sw.js`, `icons/` — instalacja na telefonie i tryb offline
