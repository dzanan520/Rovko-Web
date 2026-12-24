import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Nakon builda upisuje u dist/sw.js popis svih datoteka igre i oznaku verzije.
 * Oznaka je sažetak (hash) njihova sadržaja, pa se mijenja samo kad se igra promijeni.
 */
function serviceWorkerFiles(): Plugin {
  let dist = '';
  return {
    name: 'service-worker-files',
    apply: 'build',
    configResolved(config) {
      dist = join(config.root, config.build.outDir);
    },
    closeBundle() {
      const worker = join(dist, 'sw.js');
      const files = readdirSync(dist, { recursive: true, encoding: 'utf8' })
        .filter((file) => file !== 'sw.js' && statSync(join(dist, file)).isFile())
        .map((file) => file.replaceAll('\\', '/'))
        .sort();
      const hash = createHash('sha256');
      for (const file of files) hash.update(file).update(readFileSync(join(dist, file)));

      // Stranica se otvara na adresi mape, a ne na index.html.
      const list = files.map((file) => (file === 'index.html' ? './' : file));
      const source = readFileSync(worker, 'utf8');
      const result = source
        .replace("VERSION = 'razvoj'", `VERSION = '${hash.digest('hex').slice(0, 12)}'`)
        .replace('FILES = []', `FILES = ${JSON.stringify(list, null, 2)}`);
      if (result.includes("'razvoj'") || result.includes('FILES = []')) {
        throw new Error('U sw.js nedostaje mjesto za verziju ili popis datoteka');
      }
      writeFileSync(worker, result);
    },
  };
}

export default defineConfig({
  // Relativne putanje: stranica radi i u podmapi, npr. korisnik.github.io/rovko/
  base: './',
  plugins: [serviceWorkerFiles()],
  test: { include: ['tests/**/*.test.ts'] },
});
