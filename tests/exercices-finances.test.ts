import { describe, expect, it } from 'vitest';
import { exercicesFinances } from '../src/data/exercices-finances';
import type { Dossier } from '../src/engine/dossier';
import { controlerExercice, creerDossier, parcoursDe, type Exercice } from '../src/engine/exercice';
import { ajouterEcriture } from '../src/engine/journal';
import { balance, soldeDe } from '../src/engine/ledger';
import { compteDeResultat } from '../src/engine/statements';
import { genererCalcul } from '../src/engine/calculs';
import { hasard } from '../src/engine/exercices-courts';
import { MODULES, parcoursModule } from '../src/data/apprendre';
import { chf, plan } from './fixtures';

function dossierCorrige(ex: Exercice): Dossier {
  let d = creerDossier(ex, plan);
  ex.corrige!.forEach((c, i) => {
    const op = ex.operations.find((o) => o.numero === c.piece)!;
    const r = ajouterEcriture(d, { id: `E${i + 1}`, date: op.date, piece: c.piece, libelle: op.texte.slice(0, 60), lignes: c.lignes });
    if (!r.ok) throw new Error(`${ex.id}, pièce ${c.piece} : ${r.erreurs.join(' / ')}`);
    d = r.valeur;
  });
  return d;
}

/** Résultat et soldes calculés à la main (solde positif = débiteur). */
const attendus: Record<string, { resultat: number; soldes: Record<string, number> }> = {
  // Produits financiers bruts : 700 + 750 + 3'200 + 450 + 400 = 5'500 ; loyer 1'800. Impôt anticipé 35 % de 5'500.
  'exercice-finances-imprimerie-rossetti-impot-anticipe': {
    resultat: 3700,
    soldes: { '1176': 1925, '6950': -5500, '1020': 115915, '1010': 20660, '1000': 1600, '1100': 2500 },
  },
};

describe('option Finances, contenus tirés des cours', () => {
  it.each(exercicesFinances.map((e) => [e.id, e] as const))('%s : énoncé valide, corrigé juste', (id, ex) => {
    expect(controlerExercice(ex, plan).erreurs).toEqual([]);
    expect(parcoursDe(ex)).toBe('finances');
    expect(ex.situation).toContain(ex.raisonSociale);
    const d = dossierCorrige(ex);
    expect(balance(d).equilibree).toBe(true);
    const a = attendus[id]!;
    expect(compteDeResultat(d).resultat).toBe(chf(a.resultat));
    for (const [n, v] of Object.entries(a.soldes)) expect(soldeDe(d, n), `${id}, ${n}`).toBe(chf(v));
  });

  it('module « Intérêts et impôt anticipé » : option Finances, calculs justes et intérêts de plus de 200.00', () => {
    const mod = MODULES.find((m) => m.id === 'interets-finances')!;
    expect(parcoursModule(mod)).toBe('finances');
    const vus = new Set<string>();
    for (let g = 1; g <= 600; g++) {
      const q = genererCalcul('impot-anticipe', hasard(g), { plan } as never);
      if (q.format !== 'calcul') throw new Error('format');
      const val = Object.fromEntries(q.champs.map((c) => [c.libelle, c.attendu]));
      const brut = val['Intérêt brut']!;
      expect(brut).toBeGreaterThan(20000);
      // Brut multiple de 20 centimes : impôt (35 %) et net (65 %) au centime, sans arrondi.
      expect(brut % 20, `graine ${g}`).toBe(0);
      if (val['Impôt anticipé (35 %)'] !== undefined) expect(val['Impôt anticipé (35 %)']).toBe((brut * 35) / 100);
      if (val['Intérêt net'] !== undefined) expect(val['Intérêt net']! + val['Impôt anticipé (35 %)']!).toBe(brut);
      if (val['Capital placé'] !== undefined) {
        // L'élève repart du net affiché : le capital retrouvé est exact.
        const [, taux, jours] = q.enonce[0]!.match(/à ([\d,]+) % pendant (\d+) jours/)!;
        const t = Number(taux!.replace(',', '.'));
        const net = (brut * 65) / 100;
        expect(Math.round((((net * 100) / 65) * 36000) / (t * Number(jours)))).toBe(val['Capital placé']);
      }
      vus.add(q.champs.map((c) => c.libelle).join('|'));
    }
    expect(vus.size).toBe(3);
  });
});
