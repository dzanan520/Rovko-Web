# Dnevnik rada

## Faza 1: projekt, tipovi, svijet i testovi

### 24. 12. 2026.

**Što je napravljeno**

- Postavljen projekt: Vite, TypeScript (strict), Vitest, git.
- Preneseni razredi iz paketa `engine`: blokovi, uvjeti, smjerovi, misije, program, zapis programa i svijet.
- Spremanje napretka i postavki kroz sučelje `Repository`, zasad u localStorage.
- Preneseni testovi iz `EngineTest.java` i dodani novi za rubne slučajeve.
- Pripremljen kostur interpretera i opis zadatka u `docs/interpreter.md`.

**Što sam napisao ja**

- Android verziju igre (Java i XML), prema kojoj nastaje web verzija, te `levels.json` i `solutions.json`.
- `src/engine/Interpreter.ts`: još nije napisan.

**Otvoreno**

- 46 testova čeka interpreter.

## Faza 2: karta i animacija Rovka

### 24. 12. 2026.

**Što je napravljeno**

- Prenesene boje iz `colors.xml` i font Bricolage Grotesque.
- `MapPainter`: crtanje tla, stijena, kratera, kristala, oznaka, baze i Rovka na Canvasu, prema istoimenoj Java klasi.
- `MapView`: veličina karte i animacije vožnje, okreta, uzimanja, sudara, pada u krater i pobjede.
- Privremena stranica na kojoj se Rovko vozi gumbima.

**Što sam napisao ja**

- `src/engine/Interpreter.ts`: u izradi.

**Otvoreno**

- Vožnja referentnih rješenja na svih 20 karata čeka interpreter.

## Faza 3: editor blokova

### 24. 12. 2026.

**Što je napravljeno**

- `EditorModel`: dodavanje, premještanje, pomicanje i brisanje blokova, bez DOM-a, s 18 testova u `tests/editor.test.ts`.
- `ProgramEditor`: prikaz programa kao ugniježđenih blokova, odabir, tipkovnica i osvjetljavanje bloka koji se izvodi.
- `blockShape`: oblik bloka s utorom i izbočinom, prema klasi `BlockDrawable`.
- `drag`: povlačenje mišem i prstom preko Pointer Events.
- `EditorPanel` i `ConditionDialog`: kartice Glavni i F1, brojač, alati, traka s blokovima i odabir uvjeta.
- Raspored igre za mobitel i računalo.

**Što sam napisao ja**

- `src/engine/Interpreter.ts`: u izradi.

**Razlika prema Android verziji**

- Strelice gore i dolje uvode blok i u susjedni spremnik. Na Androidu ga samo izvode iz njega.

**Ispravljena greška**

- Odmah nakon povlačenja editor je gutao i klikove s tipkovnice, pa je Delete mogao obrisati krivi blok. Sada se zaustavlja samo klik miša ili prsta.

**Otvoreno**

- Pokretanje složenog programa čeka interpreter i fazu 4.
- Firefox, Safari i pravi mobitel nisu isprobani.

## Faza 4: ekrani, napredak i zvuk

### 24. 12. 2026.

**Što je napravljeno**

- `App`: prelazak među ekranima preko adrese (`#/misije`, `#/misija/5`, `#/upute`), pa rade tipke Natrag i Naprijed.
- Naslovni ekran s Rovkom koji se doveze, prema klasi `TitleSceneView`.
- Misije kao ruta po Marsu: na mobitelu okomita, na računalu jedan red za svako poglavlje. Otključavaju se redom.
- Ekran igre: Pokreni i Zaustavi, Korak, brzina, vraćanje na početak, poruke o greškama i ploča s rezultatom.
- Upute s legendom karte, blokovima i odlomkom o tipkovnici.
- Zvukovi iz Android verzije. Spremaju se program, zvjezdice, brzina i zvuk.
- Novi testovi: otključavanje misija, množina u porukama i raspored rute.

**Što sam napisao ja**

- `src/engine/Interpreter.ts`: u izradi.

**Razlike prema Android verziji**

- Program se sprema nakon svake promjene, a ne tek pri izlasku iz misije.
- Položen mobitel ima kartu lijevo, a editor desno.

**Ispravljena greška**

- Gumb „Kako se igra” nije primao klik jer je imao istu CSS klasu kao sjena povučenog bloka.

**Otvoreno**

- Pokretanje programa čeka interpreter. Ekran igre je zato isproban samo s ravnim nizom naredbi.
- Firefox, Safari i pravi mobitel nisu isprobani, a zvuk nije preslušan.

## Faza 5: rad bez interneta i priprema za objavu

### 24. 12. 2026.

**Što je napravljeno**

- Ikona aplikacije iz Android verzije (`ic_launcher`) u veličinama za računalo, Android i iPhone.
- `manifest.webmanifest`: igra se može instalirati i otvara se bez trake preglednika.
- `sw.js`: pri prvom posjetu sprema cijelu igru, pa ona radi i bez interneta. Popis datoteka i oznaku verzije upisuje `vite.config.ts` pri buildu.
- `.github/workflows/objava.yml`: testovi, build i objava na GitHub Pages.
- Položen mobitel: izrez za kameru ne prekriva sadržaj.

**Što sam napisao ja**

- `src/engine/Interpreter.ts`: u izradi.

**Provjereno**

- Chrome i Firefox: igra radi s ugašenim poslužiteljem, nova verzija zamijeni staru, a napredak ostaje.
- Firefox: svi ekrani i tijek jedne misije.

**Otvoreno**

- Igra još nije objavljena. Objava čeka interpreter jer testovi bez njega ne prolaze.
- Nisu isprobani Safari, pravi mobitel, instalacija na početni zaslon ni sama objava.
- Zvuk nije preslušan.

## Dorada: veliki ekrani

### 24. 12. 2026.

**Što je napravljeno**

- Mjere u CSS-u su iz `px` prešle u `rem` (1rem = 10 px). Na velikim ekranima mijenja se samo veličina `rem`, pa se tekst, gumbi i blokovi povećaju za 25, 40 ili 60 %.
- Blokovi i ruta misija računaju se u običnoj veličini i povećavaju zajedno s ostatkom (`uiScale` u `canvas.ts`).
- Upute na velikom ekranu imaju tri stupca, a tekst spominje i miš.
- Naslovni ekran i ploče poglavlja: posljednja riječ više ne ostaje sama u retku.
- Tri poruke u igri razlikuju se od Android verzije: umjesto „Dodirni” piše „Odaberi”, jer se igra i mišem.

**Što sam napisao ja**

- `src/engine/Interpreter.ts`: u izradi.

**Ispravljena greška**

- Na ruti misija krater je mogao biti nacrtan ispod Rovka.

## Interpreter

### 24. 12. 2026.

**Što je napravljeno**

- `src/engine/Interpreter.ts`: izvršavanje programa s vlastitim stogom okvira, prema klasi `Interpreter` iz Android verzije. Pokreni i Korak sada rade.
- `docs/interpreter.md`: opis kako interpreter radi.

**Provjereno**

- Svih 145 testova prolazi.
- U Chromeu svih 20 misija s referentnim rješenjima daje tri zvjezdice.
- Na 6000 nasumičnih programa svaki korak je isti kao u Android verziji.

**Otvoreno**

- Igra još nije objavljena. Testovi više ne koče objavu.

## Završna provjera

### 24. 12. 2026.

**Ispravljena greška**

- Pri brzini 3× istaknuti blok u dugim programima na mobitelu nije uvijek bio vidljiv. Editor sada odmah prati blok koji se izvodi.

**Provjereno**

- Svih 20 misija u Firefoxu i u Chromeu na veličini mobitela (360 × 740).
- Prva misija samo tipkovnicom.
- Kontrast teksta na popisu misija, u igri i u uputama.
- Čista instalacija, testovi i build, isto kao pri objavi.

**Otvoreno**

- Objava na GitHub Pages, a zatim provjera na pravom Androidu i iPhoneu.

## Objava

### 24. 12. 2026.

**Što je napravljeno**

- Igra je objavljena na https://dzanan520.github.io/Rovko-Web/. Nakon svakog pusha na `main` testovi i objava pokreću se sami.

**Provjereno**

- Na objavljenoj adresi: prva misija u Chromeu i Firefoxu, spremanje napretka i rad bez mreže u Chromeu.

**Otvoreno**

- Pravi Android i iPhone: zvuk, povlačenje blokova i dodavanje na početni zaslon.

## Glatkoća animacija

### 24. 12. 2026.

**Cilj:** najmanje 120 sličica u sekundi.

**Što je napravljeno**

- Tragovi završenih vožnji crtaju se jednom, na zasebno platno s tlom. Prije su se svi crtali iznova u svakoj sličici, pa su dugi programi postajali sve sporiji.
- Mjerilo sučelja čita se jednom, a ne za svaki blok. Ponovno se čita kad se promijeni veličina prozora.
- Natpis na petlji mijenja se samo kad je drukčiji, a Pokreni više ne vraća kartu dvaput na početak.

**Izmjereno na kraju programa od 300 koraka**

- Veličina mobitela, četiri puta usporen procesor: prije 117 i 125, sada 196 i 209 sličica u sekundi.
- Veliki ekran (2560 px, 239 Hz): prije 174 do 234, sada 239 u tri od četiri mjerenja i 125 u jednom.

**Otvoreno**

- Kratki zastoji pri kliku na Pokreni, promjeni kartice i otvaranju rezultata na sporom mobitelu.
- Mjerenje na pravom mobitelu.
