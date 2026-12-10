import { describe, expect, it } from 'vitest';
import { justesDAffilee } from '../src/engine/serie';
import type { EvenementHistorique } from '../src/engine/historique';
import type { Diagnostic, Suivi } from '../src/engine/correction';

const ops = ['1', '2', '3', '4'].map((numero) => ({ numero }));
let n = 0;
const ev = (piece: string, statut: Diagnostic | null | undefined, type: EvenementHistorique['type'] = 'creee'): EvenementHistorique => ({
  le: new Date(2026, 11, 10, 8, 0, n++).toISOString(),
  type,
  piece,
  ecritureId: `e${n}`,
  statut,
});

describe('écritures justes d’affilée', () => {
  it('compte les opérations justes sans solution', () => {
    expect(justesDAffilee([ev('1', 'juste'), ev('2', 'juste'), ev('3', 'juste')], {}, ops)).toBe(3);
  });

  it('revient à zéro après une écriture fausse, puis reprend', () => {
    expect(justesDAffilee([ev('1', 'juste'), ev('2', 'montant'), ev('2', 'juste', 'modifiee'), ev('3', 'juste')], {}, ops)).toBe(2);
    expect(justesDAffilee([ev('1', 'juste'), ev('2', 'compte')], {}, ops)).toBe(0);
  });

  it('une écriture incomplète ne change rien', () => {
    expect(justesDAffilee([ev('1', 'juste'), ev('2', 'incomplete'), ev('2', 'juste')], {}, ops)).toBe(2);
  });

  it('une opération dont la solution a été vue ramène à zéro', () => {
    const suivi: Suivi = { '2': { essais: 1, dernier: 'juste', solutionVue: true } };
    expect(justesDAffilee([ev('1', 'juste'), ev('2', 'montant'), ev('2', 'juste', 'modifiee'), ev('3', 'juste')], suivi, ops)).toBe(1);
  });

  it('une même opération ne compte qu’une fois dans une série', () => {
    expect(justesDAffilee([ev('1', 'juste'), ev('1', 'manquante', 'supprimee'), ev('1', 'juste'), ev('1', 'juste', 'modifiee')], {}, ops)).toBe(1);
  });

  it('ignore les pièces hors énoncé et les événements sans statut (évaluation)', () => {
    expect(justesDAffilee([ev('B1', 'erronee'), ev('1', undefined), ev('2', 'juste')], {}, ops)).toBe(1);
    expect(justesDAffilee(undefined, {}, ops)).toBe(0);
  });
});
