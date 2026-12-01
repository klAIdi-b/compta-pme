import { describe, expect, it } from 'vitest';
import { contexteCorrection, corrigeAttendu, diagnostiquer, type ContexteCorrection } from '../src/engine/correction';
import type { Ecriture, LigneEcriture } from '../src/engine/dossier';
import type { EcritureCorrigee } from '../src/engine/exercice';
import { manuelDunand } from '../src/data/exercices-manuel';
import { chf } from './fixtures';

// Ducroire « par utilisation », comme le manuel (décision de l'enseignant du 30.11.2026).
let n = 0;
const e = (piece: string, lignes: LigneEcriture[]): Ecriture => ({ id: `E${++n}`, date: '2026-06-01', piece, libelle: 'x', lignes });
const s = (debit: string, credit: string, francs: number): LigneEcriture[] => [{ debit, credit, montant: chf(francs) }];

const perte: EcritureCorrigee = { piece: '3', lignes: s('3805', '1100', 1750) };
const partielle: EcritureCorrigee = {
  piece: '4',
  lignes: [
    { debit: '1000', credit: null, montant: chf(3500) },
    { debit: '3805', credit: null, montant: chf(9000) },
    { debit: null, credit: '1100', montant: chf(12500) },
  ],
};
// Clôture : ducroire de 11'000 porté à 15'000, ajustement par différence.
const ajustement: EcritureCorrigee = { piece: '9', lignes: s('3805', '1109', 4000) };
const ctx: ContexteCorrection = { corriges: [perte, partielle, ajustement], ducroireOuverture: chf(11000) };

describe('ducroire par utilisation', () => {
  it('la perte suivie de l’utilisation de la provision est juste', () => {
    expect(diagnostiquer([e('3', [...s('3805', '1100', 1750), ...s('1109', '3805', 1750)])], perte, ctx)).toBe('juste');
    expect(diagnostiquer([e('3', s('1109', '1100', 1750))], perte, ctx)).toBe('juste');
    expect(diagnostiquer([e('3', s('3805', '1100', 1750))], perte, ctx)).toBe('juste');
  });

  it('sans le contexte de l’exercice, ou sans ducroire à l’ouverture, l’utilisation n’est pas admise', () => {
    expect(diagnostiquer([e('3', s('1109', '1100', 1750))], perte)).not.toBe('juste');
    expect(diagnostiquer([e('3', s('1109', '1100', 1750))], perte, { ...ctx, ducroireOuverture: 0 })).not.toBe('juste');
  });

  it('une utilisation plus grande que la perte, ou que le ducroire, reste fausse', () => {
    expect(diagnostiquer([e('3', [...s('3805', '1100', 1750), ...s('1109', '3805', 2000)])], perte, ctx)).not.toBe('juste');
    expect(diagnostiquer([e('4', [...partielle.lignes]), e('4', s('1109', '3805', 9000))], partielle, { ...ctx, ducroireOuverture: chf(5000) })).not.toBe('juste');
  });

  it('perte partielle : utilisation d’une partie ou de toute la perte', () => {
    expect(diagnostiquer([e('4', [...partielle.lignes]), e('4', s('1109', '3805', 9000))], partielle, ctx)).toBe('juste');
    const directe: LigneEcriture[] = [
      { debit: '1000', credit: null, montant: chf(3500) },
      { debit: '1109', credit: null, montant: chf(9000) },
      { debit: null, credit: '1100', montant: chf(12500) },
    ];
    expect(diagnostiquer([e('4', directe)], partielle, ctx)).toBe('juste');
  });

  it('l’ajustement de clôture tient compte des utilisations de l’élève', () => {
    const utilisations = [e('3', s('1109', '1100', 1750))];
    expect(diagnostiquer([...utilisations, e('9', s('3805', '1109', 5750))], ajustement, ctx)).toBe('juste');
    expect(diagnostiquer([...utilisations, e('9', s('3805', '1109', 4000))], ajustement, ctx)).not.toBe('juste');
    // Sans utilisation, seul l'ajustement par différence est juste.
    expect(diagnostiquer([e('9', s('3805', '1109', 4000))], ajustement, ctx)).toBe('juste');
    expect(diagnostiquer([e('9', s('3805', '1109', 5750))], ajustement, ctx)).toBe('montant');
  });

  it('Quincaillerie Dunand : utilisation aux pertes, dissolution inchangée, ajustement de clôture recalculé', () => {
    const c = contexteCorrection(manuelDunand);
    const corrige = new Map(manuelDunand.corrige!.map((x) => [x.piece, x]));
    const eleve: Ecriture[] = [
      e('1', s('1109', '1100', 5200)),
      e('2', s('1100', '1010', 55)),
      e('3', s('1020', '8510', 1980)),
      e('4', [{ debit: '1020', credit: null, montant: chf(4100) }, { debit: '1109', credit: null, montant: chf(5500) }, { debit: null, credit: '1100', montant: chf(9600) }]),
      e('5', s('1109', '3805', 5000)),
      e('6', s('1108', '1100', 18000)),
      // 18'800 − 10'700 − 5'000 = 3'100 ; il faut 5'400 : augmentation de 2'300.
      e('7', s('3805', '1109', 2300)),
    ];
    for (const p of ['1', '2', '3', '4', '5', '6', '7']) expect(diagnostiquer(eleve, corrige.get(p)!, c), `pièce ${p}`).toBe('juste');
    // La solution montrée à cet élève suit sa correction.
    expect(corrigeAttendu(eleve, corrige.get('7')!, c).lignes).toEqual(s('3805', '1109', 2300));
    expect(corrigeAttendu(eleve, corrige.get('5')!, c)).toBe(corrige.get('5'));
  });
});
