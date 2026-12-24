/** Korisnik je u postavkama sustava zatražio manje animacija. */
export function reducedMotion(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Poziva frame(t) u svakom kadru dok t raste od 0 do 1, a na kraju poziva end().
 * Vraća funkciju koja animaciju prekida. Nakon prekida se end() ne poziva.
 */
export function animate(duration: number, frame: (t: number) => void, end: () => void): () => void {
  const start = performance.now();
  let id = requestAnimationFrame(tick);

  function tick(now: number): void {
    const t = Math.max(0, Math.min(1, (now - start) / duration));
    frame(t);
    if (t < 1) id = requestAnimationFrame(tick);
    else end();
  }

  return () => cancelAnimationFrame(id);
}
