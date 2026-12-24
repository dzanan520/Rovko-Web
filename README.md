# Rovko: web verzija

Web verzija Android igre Rovko. Igrač slaže program od blokova, a rover ga izvodi na karti Marsa.
Napisano u TypeScriptu, bez UI biblioteka. Za razvoj služe Vite i Vitest.

Igra: https://dzanan520.github.io/Rovko-Web/

| Naredba | Što radi |
|---|---|
| `npm install` | instalira alate (prvi put) |
| `npm run dev` | pokreće igru na http://localhost:5173 |
| `npm test` | pokreće testove |
| `npm run build` | provjerava tipove i priprema mapu `dist` za objavu |
| `npm run preview` | pokreće pripremljenu mapu `dist`, zajedno s radom bez interneta |

## Struktura

- `src/engine/`: pravila igre, ne zna za preglednik. Datoteke se zovu kao u Android verziji.
- `src/data/`: misije i napredak. Sve ide kroz sučelje `Repository`.
- `src/ui/`: ekrani, editor, karta i zvuk.
- `public/`: ikone, `manifest.webmanifest` (podaci za instalaciju) i `sw.js` (rad bez interneta).
- `tests/`: testovi. `solutions.json` sadrži referentna rješenja svih misija.

## Objava

`.github/workflows/objava.yml` nakon svakog pusha na granu `main` pokreće testove i build te
objavljuje igru na GitHub Pages. Ako testovi ne prolaze, objave nema.
U postavkama repozitorija jednom treba odabrati Settings → Pages → Source → GitHub Actions.

Rad na projektu opisan je u `DNEVNIK.md`. Font Bricolage Grotesque koristi se pod licencom
SIL Open Font License (`LICENCA_FONTA_BRICOLAGE.txt`).
