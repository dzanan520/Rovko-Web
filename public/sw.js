/*
 * Service worker: mali program koji preglednik drži između stranice i mreže.
 * Pri prvom posjetu spremi cijelu igru, a poslije je učitava iz spremljenog i bez interneta.
 *
 * VERSION i FILES upisuje vite.config.ts pri svakom buildu. Kad se bilo koja datoteka igre
 * promijeni, promijeni se i ovaj tekst, a preglednik po tome zna da postoji nova verzija.
 */
const VERSION = 'razvoj';
const FILES = [];

const PREFIX = 'rovko-';
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // cache: 'reload' preskače obični cache preglednika, u kojem može biti stara datoteka.
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      // Igra sve učita pri pokretanju, pa nova verzija smije odmah zamijeniti staru.
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  // Briše samo stare verzije ove igre. Na github.io istu adresu dijele i drugi projekti.
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
          .map((name) => caches.delete(name)),
      )),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  event.respondWith(answer(request));
});

/** Prvo spremljena datoteka, a tek ako je nema, mreža. */
async function answer(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request.mode === 'navigate' ? './' : request);
  return saved ?? fetch(request);
}
