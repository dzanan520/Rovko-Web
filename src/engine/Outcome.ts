/** Što se dogodilo nakon jednog koraka programa. */
export type Outcome =
  | 'OK'         // korak je uspio, program ide dalje
  | 'WIN'        // Rovko je u bazi i ima sve uzorke
  | 'CRASH_EDGE' // pokušao je izaći s karte
  | 'CRASH_ROCK' // udario je u stijenu
  | 'FELL'       // upao je u krater
  | 'NO_SAMPLE'  // blok Uzmi na polju bez uzorka
  | 'BATTERY'    // potrošeno je previše koraka
  | 'LOOP'       // program se vrti u krug bez ijedne akcije
  | 'DEPTH'      // F1 je previše puta pozvala samu sebe
  | 'END';       // program je završio, a misija nije gotova
