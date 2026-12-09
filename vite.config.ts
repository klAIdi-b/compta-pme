import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** Fichiers du dossier public, chemins relatifs (copiés tels quels dans le site). */
function fichiersPublics(dossier = 'public', base = dossier): string[] {
  return readdirSync(dossier).flatMap((n) => {
    const p = join(dossier, n);
    return statSync(p).isDirectory() ? fichiersPublics(p, base) : [relative(base, p).split(sep).join('/')];
  });
}

/** Écrit sw.js avec la liste complète des fichiers du site et une version qui change à chaque compilation différente. */
function horsLigne(): Plugin {
  return {
    name: 'compta-pme-hors-ligne',
    apply: 'build',
    generateBundle(_options, bundle) {
      const fichiers = [
        './',
        './index.html',
        ...fichiersPublics().map((f) => `./${f}`),
        // pdf.js (import d'un énoncé PDF par l'enseignant, chargé à la demande) n'est pas mis en cache pour tous les
        // visiteurs : il pèse environ 1,7 Mo et ne sert qu'à l'enseignant, en ligne.
        ...Object.keys(bundle)
          .filter((f) => !f.endsWith('.map') && !/^assets\/pdf(\.worker)?(\.min)?-[\w-]+\.m?js$/.test(f))
          .map((f) => `./${f}`),
      ];
      const version = createHash('sha256').update(fichiers.join('\n')).digest('hex').slice(0, 12);
      const source = readFileSync('hors-ligne/sw-modele.js', 'utf-8')
        .replace('__VERSION__', version)
        .replace('__FICHIERS__', JSON.stringify([...new Set(fichiers)]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

/** Écrit dans index.html l'espace de stockage (même règle que src/io/espace.ts) pour le script qui pose le thème avant
    le premier rendu. */
function espaceStockage(): Plugin {
  let espace = 'compta-pme';
  return {
    name: 'compta-pme-espace',
    configResolved(config) {
      espace = config.env.VITE_APERCU === '1' ? 'compta-pme-apercu' : 'compta-pme';
    },
    transformIndexHtml(html) {
      return html.replace('__ESPACE_STOCKAGE__', espace);
    },
  };
}

// base './' : le site fonctionne depuis n'importe quel sous-dossier (GitHub Pages).
export default defineConfig({
  base: './',
  plugins: [svelte(), horsLigne(), espaceStockage()],
  test: {
    testTimeout: 15000,
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
