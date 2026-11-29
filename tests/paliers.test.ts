import { describe, expect, it } from 'vitest';
import { credit, estJuste, genererSerie, hasard, lignesMarquees, questionsRevision, type ContexteSerie } from '../src/engine/exercices-courts';
import { FAMILLES_PALIER_3, GENERATEURS_ECRITURES, type QuestionComposee } from '../src/engine/ecritures-generees';
import { enregistrerPalier, enregistrerSerie, fusionnerProgression } from '../src/io/apprendre';
import { plan } from '../src/data/plan';

// Paliers des écritures composées (avis pédagogique, action 10 ; maquette paliers-ecritures.html validée le 29.11.2026).
const contexte = (ecritures: string[], palier?: 1 | 2 | 3): ContexteSerie => ({ plan, modeles: [], comptes: [], types: [], ecritures, ...(palier ? { palier } : {}) });
const composees = (ecritures: string[], palier?: 1 | 2 | 3) =>
  genererSerie(contexte(ecritures, palier), ['composee'], 10, 7).filter((q): q is QuestionComposee => q.format === 'composee');

describe('paliers des écritures composées', () => {
  it('chaque écriture des familles du palier 3 a un énoncé chiffré', () => {
    for (const id of FAMILLES_PALIER_3) for (const g of GENERATEURS_ECRITURES[id]!) for (let s = 1; s <= 20; s++) {
      const q = g(hasard(s));
      expect(q.chiffre, `${id} : ${q.texte}`).toBeDefined();
      expect(q.chiffre!.calcul.length).toBeGreaterThan(0);
    }
  });

  it('palier 2 : le côté choisi compte ; palier 1 inchangé', () => {
    const [q] = composees(['transitoires'], 2);
    expect(q!.palier).toBe(2);
    const comptes = q!.lignes.map((l) => l.compte);
    const bons = q!.lignes.map((l) => l.cote);
    const inverses = bons.map((c) => (c === 'debit' ? 'credit' : 'debit'));
    expect(estJuste(q!, { format: 'composee', comptes, cotes: bons })).toBe(true);
    expect(estJuste(q!, { format: 'composee', comptes, cotes: inverses })).toBe(false);
    const [p1] = composees(['transitoires']);
    expect(p1!.palier).toBeUndefined();
    expect(estJuste(p1!, { format: 'composee', comptes: p1!.lignes.map((l) => l.compte) })).toBe(true);
  });

  it('palier 3 : énoncé chiffré, lignes dans n’importe quel ordre, montants à 5 centimes près', () => {
    const [q] = composees(['salaires'], 3);
    expect(q!.palier).toBe(3);
    expect(q!.texte).toBe(q!.chiffre!.texte);
    const rev = [...q!.lignes].reverse();
    const r = { format: 'composee' as const, comptes: rev.map((l) => l.compte), cotes: rev.map((l) => l.cote), montants: rev.map((l) => l.montant + 5) };
    expect(estJuste(q!, r)).toBe(true);
    const faux = { ...r, montants: r.montants.map((x, i) => (i === 0 ? x + 100 : x)) };
    expect(lignesMarquees(q!, faux.comptes, faux)[0]).toBe(false);
    expect(credit(q!, faux)).toBeCloseTo((q!.lignes.length - 1) / q!.lignes.length);
  });

  it('palier 3 demandé sans énoncé chiffré (sociétés) : palier 2', () => {
    expect(composees(['societes'], 3).every((q) => q.palier === 2)).toBe(true);
  });

  it('la révision du jour reste au palier 1', () => {
    const qs = questionsRevision(contexte(['tva']), ['composee'], 3);
    expect(qs.every((q) => q.format !== 'composee' || q.palier === undefined)).toBe(true);
  });

  it('le palier atteint se garde à la reprise d’une progression', () => {
    const base = { meilleur: 9, sur: 10, maitrise: true, series: 2, le: '2026-11-29T10:00:00.000Z' };
    const r = fusionnerProgression({ amort: { ...base, palier: 2 } }, { amort: { ...base, palier: 3, le: '2026-11-28T10:00:00.000Z' } });
    expect(r.amort!.palier).toBe(3);
    expect(fusionnerProgression({ amort: base }, { amort: base }).amort!.palier).toBeUndefined();
  });

  it('un palier réussi ne touche ni la réussite ni la révision ; une série au palier 1 garde le palier', () => {
    const base = { meilleur: 7, sur: 10, maitrise: false, series: 1, le: '2026-11-29T10:00:00.000Z' };
    expect(enregistrerPalier({}, 'amort', 2)).toEqual({});
    const p = enregistrerPalier({ amort: base }, 'amort', 3);
    expect(p.amort).toEqual({ ...base, palier: 3 });
    expect(enregistrerPalier(p, 'amort', 2).amort!.palier).toBe(3);
    expect(enregistrerSerie(p, 'amort', 9, 10, true).amort!.palier).toBe(3);
  });

  it('palier 2 : deux lignes de même côté et de même montant', () => {
    const q: QuestionComposee = {
      format: 'composee', sujet: 'Essai', texte: 'Essai', palier: 2,
      lignes: [{ cote: 'debit', compte: '6000', montant: 100 }, { cote: 'debit', compte: '6100', montant: 100 }, { cote: 'credit', compte: '1020', montant: 200 }],
    } as QuestionComposee;
    const cotes: ('debit' | 'credit')[] = ['debit', 'debit', 'credit'];
    expect(estJuste(q, { format: 'composee', comptes: ['6100', '6000', '1020'], cotes })).toBe(true);
    expect(lignesMarquees(q, ['6000', '6000', '1020'], { cotes })).toEqual([true, false, true]);
  });
});
