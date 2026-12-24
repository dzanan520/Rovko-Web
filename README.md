# Rovko: web verzija

Web verzija Android igre Rovko. Igrač slaže program od blokova, a rover ga izvodi na karti Marsa.
Napisano u TypeScriptu, bez UI biblioteka. Za razvoj služe Vite i Vitest.

| Naredba | Što radi |
|---|---|
| `npm install` | instalira alate (prvi put) |
| `npm run dev` | pokreće igru na http://localhost:5173 |
| `npm test` | pokreće testove |
| `npm run build` | provjerava tipove i priprema mapu `dist` za objavu |

## Struktura

- `src/engine/`: pravila igre, ne zna za preglednik. Datoteke se zovu kao u Android verziji.
- `src/data/`: misije i napredak. Sve ide kroz sučelje `Repository`.
- `src/ui/`: ekrani, editor, karta i zvuk.
- `tests/`: testovi. `solutions.json` sadrži referentna rješenja svih misija.

Rad na projektu opisan je u `DNEVNIK.md`. Font Bricolage Grotesque koristi se pod licencom
SIL Open Font License (`LICENCA_FONTA_BRICOLAGE.txt`).
