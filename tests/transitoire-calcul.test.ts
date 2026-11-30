import { describe, expect, it } from 'vitest';
import { genererCalcul, type QuestionCalcul } from '../src/engine/calculs';
import { hasard } from '../src/engine/exercices-courts';

// Aide aux mois de l'enseignant (cours de 2ème CFC, ch. 23), reprise le 30.11.2026.
describe('calcul des transitoires', () => {
  it('les quatre cas, des mois entre 1 et 11 et un montant juste au centime', () => {
    const vus = new Set<number>();
    for (let s = 1; s <= 300; s++) {
      const q = genererCalcul('transitoire-calcul', hasard(s), {} as never) as QuestionCalcul;
      const [cas, mois, montant] = q.champs.map((c) => c.attendu);
      vus.add(cas!);
      expect(mois).toBeGreaterThanOrEqual(1);
      expect(mois).toBeLessThanOrEqual(11);
      expect(Number.isInteger(montant)).toBe(true);
      expect(montant).toBeGreaterThan(0);
      expect(q.explication.join(' ')).toContain(cas === 0 || cas === 3 ? "mois de l'exercice suivant" : "jusqu'au 31 décembre");
    }
    expect([...vus].sort()).toEqual([0, 1, 2, 3]);
  });

  it('marge brute : toujours positive, CAN − PRAMV', () => {
    for (let s = 1; s <= 300; s++) {
      const q = genererCalcul('marge-calcul', hasard(s), {} as never) as QuestionCalcul;
      const [can, , pramv, mb] = q.champs.map((c) => c.attendu);
      expect(mb).toBe(can! - pramv!);
      expect(mb).toBeGreaterThan(0);
    }
  });
});
