import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relativne putanje: stranica radi i u podmapi, npr. korisnik.github.io/rovko/
  base: './',
  test: { include: ['tests/**/*.test.ts'] },
});
