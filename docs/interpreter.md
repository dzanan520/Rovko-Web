# Interpreter: kako radi

Datoteka: `src/engine/Interpreter.ts`. Testovi: `tests/interpreter.test.ts` i `tests/missions.test.ts`.

## Problem

Najlakše bi bilo program izvršiti rekurzijom: funkcija prođe kroz listu blokova, a kad naiđe na
petlju, pozove samu sebe za njezino tijelo. Takva funkcija se ne može zaustaviti na pola. Igra
nakon svake akcije mora stati, odigrati animaciju i poslije nastaviti točno ondje gdje je stala.

## Ideja: vlastiti stog okvira

Kad funkcija pozove drugu funkciju, računalo na stog zapiše gdje je stalo. Mi radimo isto, samo
sami. Jedan zapis zove se **okvir** (`Frame`) i odgovara na dva pitanja: koju listu izvršavam i
koji je blok sljedeći. Na vrhu stoga uvijek je najdublja lista, ona koja se upravo izvršava.
Budući da je sve potrebno zapisano u objektu, `step()` smije završiti, a sljedeći poziv nastavlja
iz istog stanja.

| Polje | Značenje |
|---|---|
| `list` | lista blokova koja se izvršava |
| `owner` | spremnik ili poziv F1 kojem lista pripada, `null` za glavni program |
| `pc` | indeks sljedećeg bloka (engl. *program counter*) |
| `remaining` | za Ponovi: koliko je krugova ostalo, računajući i trenutni |

## Primjer

Program `main{F rep(2){L F}}`. Stog nakon svakog poziva `step()` (vrh je desno):

| Poziv | Akcija | Stog |
|---|---|---|
| početak | | `main pc=0` |
| 1. | F | `main pc=1` |
| 2. | L | `main pc=2`, `rep pc=1 remaining=2` |
| 3. | F | `main pc=2`, `rep pc=2 remaining=2` |
| 4. | L | `main pc=2`, `rep pc=1 remaining=1` |
| 5. | F | `main pc=2`, `rep pc=2 remaining=1` |
| 6. | kraj | prazan |

Pogledaj 2. poziv: ulazak u petlju i prva akcija u njoj dogodili su se u istom pozivu. Između 3. i
4. poziva petlja je krenula u novi krug. Koji je to krug za prikaz, možeš izračunati iz `count` i
`remaining`.

## Pravila

**`step()`**

1. Izvrši najviše jednu akciju. Kontrolni blokovi ne troše korak, pa ih u jednom pozivu može proći više.
2. Akciju izvršava `world.act(...)` i ona vraća ishod. Sve osim `OK` znači kraj programa.
3. Kad nema više blokova, ishod je `END`, a `block` je `null`.
4. Nakon kraja svaki sljedeći poziv vraća isti ishod s `block: null` i ne dira svijet.

**Blokovi**

- Ponovi izvrši tijelo `count` puta. Prazno tijelo je dopušteno.
- Ako bira granu jednom, pri ulasku. Bez grane „inače” neispunjen uvjet samo preskače blok.
- Dok provjerava uvjet na početku svakog kruga, a ne usred kruga.
- F1 izvrši listu `program.f1` pa nastavlja iza poziva.

**Zaštite**

- `LOOP`: više od `MAX_IDLE` kontrolnih provjera zaredom bez akcije. Provjera je svaki ulazak u
  Ponovi, Ako, Dok ili F1 i svaki novi krug petlje. Akcija vraća brojač na nulu.
- `DEPTH`: više od `MAX_DEPTH` poziva F1 koji još nisu završili. Broji se dubina, a ne ukupan broj poziva.
- Kod obje greške `block` je blok koji ju je uzrokovao.
- `BATTERY` nije tvoja briga, za nju se brine `World`.

**`activeContainers()`** vraća vlasnike okvira od vanjskog prema unutarnjem, bez glavnog programa.

## Gdje je što u kodu

| Metoda | Što radi |
|---|---|
| `step()` | gleda okvir na vrhu stoga i ponavlja dok ne dođe do akcije, greške ili kraja |
| `enter()` | ulazi u spremnik ili F1, odnosno stavlja novi okvir na stog |
| `nextRound()` | na kraju liste odlučuje počinje li petlja novi krug |
| `tooIdle()` | broji provjere bez akcije (zaštita `LOOP`) |
| `result()` | pamti ishod kad program završi |

U `step()` su tri mogućnosti:

1. U listi ima još blokova. Akcija se izvrši i `step()` završi, a u spremnik se uđe s `enter()`.
2. Lista je gotova, a petlja ima novi krug: `pc` se vraća na 0.
3. Lista je gotova i nema novog kruga: okvir se skida sa stoga, a nastavlja onaj ispod njega.

`pc` se poveća prije nego što se blok izvrši. Zato okvir ispod već pokazuje na blok iza spremnika i
nakon povratka se isti spremnik ne izvrši ponovno.

## Testovi

    npx vitest run tests/interpreter.test.ts tests/missions.test.ts

Prvi testovi provjeravaju pojedina pravila, a drugi svih 20 misija s referentnim rješenjima.
