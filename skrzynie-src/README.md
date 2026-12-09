# Źródła aplikacji Skrzynie DAL-PACK

Aplikacja (`../skrzynie/index.html`) to jeden plik HTML składany skryptem:

```bash
cd skrzynie-src && python3 build.py <wersja>
```

- `engA.js` — silnik skrzyni „ściany zewnętrzne, czoła między, odbojnice” (z kart planów, `window.DPCrate`).
- `engB.js` — silnik skrzyni „czoła do ziemi, ściany między” (`window.DPCrateB`).
- `app.js` — lista skrzyń, formularz, zakładki Schemat / Płyty / Budowa / Cięcie, obraz PNG do WhatsAppa, PDF, kopia zapasowa.
- `base.css` — wygląd kart planów, `app.css` — elementy aplikacji.
- `fonts/` — Lato i Oswald (licencja SIL OFL), wbudowane w plik, żeby działały offline i w obrazach PNG.

Po zmianie silnika: `node --check` na skryptach z `index.html` i test w przeglądarce 430 px.
