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
