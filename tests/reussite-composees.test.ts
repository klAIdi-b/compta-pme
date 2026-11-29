import { describe, expect, it } from 'vitest';
import { bilanSerie } from '../src/engine/exercices-courts';

// Avis pédagogique, action 7 (29.11.2026) : une notion n'est réussie qu'avec au moins la moitié des écritures composées
// entièrement justes ; le prorata reste la règle des points.
const serie = (composees: number[], calculs: number[]) =>
  bilanSerie([...composees.map((part) => ({ format: 'composee' as const, part })), ...calculs.map((part) => ({ format: 'calcul' as const, part }))]);

describe('réussite d’une série d’écritures composées', () => {
  it('7 écritures aux trois quarts justes et 3 calculs justes : 8,25 points, mais pas réussie', () => {
    const b = serie(Array(7).fill(0.75), [1, 1, 1]);
    expect(b.points).toBeCloseTo(8.25);
    expect(b.reussie).toBe(false);
    expect(b.parFormat.find((f) => f.format === 'composee')!.entieres).toEqual({ justes: 0, minimum: 3.5 });
  });
  it('4 écritures entières sur 7 : réussie', () => {
    expect(serie([1, 1, 1, 1, 0.75, 0.75, 0.75], [1, 1, 1]).reussie).toBe(true);
  });
  it('3 écritures entières sur 7 : pas réussie, même avec les points', () => {
    expect(serie([1, 1, 1, 0.75, 0.75, 0.75, 0.75], [1, 1, 1]).reussie).toBe(false);
  });
  it('module d’un seul format : la règle s’applique aussi', () => {
    expect(serie(Array(10).fill(0.8), []).reussie).toBe(false);
    expect(serie([1, 1, 1, 1, 1, 0.75, 0.75, 0.75, 0.75, 0.75], []).reussie).toBe(true);
  });
  it('les autres formats ne changent pas', () => {
    const b = bilanSerie(Array.from({ length: 10 }, (_, i) => ({ format: 'calcul' as const, part: i < 8 ? 1 : 0 })));
    expect(b.reussie).toBe(true);
    expect(b.parFormat[0]!.entieres).toBeUndefined();
  });
});
