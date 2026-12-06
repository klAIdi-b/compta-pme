import { describe, expect, it } from 'vitest';
import { demoCfc2 } from '../src/data/demo-cfc2';
import { dossierElectromenager } from '../src/data/dossiers/cfc-manuel-tva';
import { tvaFromagerieVuagnat } from '../src/data/exercices-entreprise';
import { controlerChamp } from '../src/engine/champs';
import { diagnostiquer } from '../src/engine/correction';
import { plan } from '../src/data/plan';
import type { Dossier } from '../src/engine/dossier';
import type { Exercice } from '../src/engine/exercice';
import { creerDossier } from '../src/engine/exercice';
import { champsFormulaireTva, formulaireTva } from '../src/engine/formulaire-tva';
import { ajouterEcriture } from '../src/engine/journal';
import { chf } from './fixtures';

function dossierCorrige(ex: Exercice): Dossier {
  let d = creerDossier(ex, plan);
  ex.corrige!.forEach((c, i) => {
    const op = ex.operations.find((o) => o.numero === c.piece)!;
    const r = ajouterEcriture(d, { id: `E${i}`, date: op.date, piece: c.piece, libelle: 'x', lignes: c.lignes });
    if (!r.ok) throw new Error(r.erreurs.join());
    d = r.valeur;
  });
  return d;
}

/** Écriture du décompte dans le corrigé : TVA due virée, impôt préalable, dette envers l'AFC. */
const decompteDuCorrige = (ex: Exercice) => ex.corrige!.find((c) => c.lignes.some((l) => l.credit === '2205'))!.lignes;
const montant = (lignes: ReturnType<typeof decompteDuCorrige>, cote: 'debit' | 'credit', compte: string) =>
  lignes.find((l) => l[cote] === compte)?.montant ?? 0;

describe('formulaire officiel de décompte TVA', () => {
  for (const ex of [demoCfc2, dossierElectromenager, tvaFromagerieVuagnat]) {
    it(`${ex.titre} : concorde avec l'écriture du décompte du corrigé`, () => {
      const f = formulaireTva(dossierCorrige(ex));
      const dec = decompteDuCorrige(ex);
      expect(f.c399).toBe(montant(dec, 'debit', '2200'));
      expect(f.c400).toBe(montant(dec, 'credit', '1170'));
      expect(f.c405).toBe(montant(dec, 'credit', '1171'));
      expect(f.c500).toBe(montant(dec, 'credit', '2205'));
      expect(f.c299).toBe(f.c200 - f.c289);
      expect(f.parTaux.reduce((s, t) => s + t.base, 0)).toBe(f.c299);
    });
  }

  it('Électroménager des Acacias : exportation en 220, escompte accordé en 235', () => {
    const f = formulaireTva(dossierCorrige(dossierElectromenager));
    expect(f.c220).toBe(chf(16000));
    expect(f.c235).toBe(chf(660));
    expect(f.parTaux.map((t) => t.chiffre)).toEqual(['303']);
    const champs = champsFormulaireTva(f).map((c) => c.cle);
    expect(champs).toEqual(['200', '220', '235', '289', '299', '303b', '303i', '399', '400', '405', '479', '500']);
  });

  it('cession d’une immobilisation avec TVA (hors classe 3) : comptée en 200 et en 303, concorde avec la TVA due', () => {
    let d = creerDossier(demoCfc2, plan);
    const passer = (id: string, lignes: { debit: string | null; credit: string | null; montant: number }[]) => {
      const r = ajouterEcriture(d, { id, date: '2026-02-10', piece: id, libelle: 'x', lignes });
      if (!r.ok) throw new Error(r.erreurs.join());
      d = r.valeur;
    };
    // Vente d'une machine avec bénéfice : 10'000.00 + TVA 810.00, valeur comptable 8'000.00.
    passer('C1', [
      { debit: '1020', credit: null, montant: chf(10810) },
      { debit: null, credit: '1500', montant: chf(8000) },
      { debit: null, credit: '8510', montant: chf(2000) },
      { debit: null, credit: '2200', montant: chf(810) },
    ]);
    // Vente d'une machine avec perte, à crédit : 5'000.00 + TVA 405.00, valeur comptable 6'000.00.
    passer('C2', [
      { debit: '1100', credit: null, montant: chf(5405) },
      { debit: '8500', credit: null, montant: chf(1000) },
      { debit: null, credit: '1500', montant: chf(6000) },
      { debit: null, credit: '2200', montant: chf(405) },
    ]);
    const f = formulaireTva(d);
    expect(f.c200).toBe(chf(15000));
    expect(f.parTaux).toEqual([expect.objectContaining({ chiffre: '303', base: chf(15000), impot: chf(1215) })]);
    expect(f.c399).toBe(chf(1215));
    expect(f.c220).toBe(0);
  });

  it("ignore les écritures du décompte déjà passé et donne 510 quand l'impôt préalable dépasse", () => {
    let d = creerDossier(demoCfc2, plan);
    const lignes = [
      { debit: '4200', credit: null, montant: chf(1000) },
      { debit: '1170', credit: null, montant: chf(81) },
      { debit: null, credit: '2000', montant: chf(1081) },
    ];
    d = (ajouterEcriture(d, { id: 'A', date: '2026-01-05', piece: '1', libelle: 'x', lignes }) as { ok: true; valeur: Dossier }).valeur;
    const f = formulaireTva(d);
    expect([f.c399, f.c479, f.c500, f.c510]).toEqual([0, chf(81), 0, chf(81)]);
    expect(champsFormulaireTva(f).at(-1)!.cle).toBe('510');
  });

  // Relecture du lot 4 (06.12.2026).
  type L = { debit: string | null; credit: string | null; montant: number };
  const S = (debit: string, credit: string, francs: number): L => ({ debit, credit, montant: chf(francs) });
  function avec(ex: Exercice, ecritures: { piece: string; date?: string; lignes: L[] }[]): Dossier {
    let d = creerDossier(ex, plan);
    ecritures.forEach((e, i) => {
      const r = ajouterEcriture(d, { id: `T${i}`, date: e.date ?? '2026-02-10', piece: e.piece, libelle: 'x', lignes: e.lignes });
      if (!r.ok) throw new Error(r.erreurs.join());
      d = r.valeur;
    });
    return d;
  }

  it('Électroménager des Acacias : une vente et un escompte décomposés en écritures simples donnent le même formulaire', () => {
    const ex = dossierElectromenager;
    const decomposees = ex.corrige!.flatMap((c) => {
      const date = ex.operations.find((o) => o.numero === c.piece)!.date;
      if (c.piece !== '6' && c.piece !== '7') return [{ piece: c.piece, date, lignes: c.lignes }];
      // Contrepartie unique (1100) : chaque autre ligne devient une écriture simple.
      const contre = c.lignes.find((l) => l.debit === '1100' || l.credit === '1100')!;
      return c.lignes.filter((l) => l !== contre).map((l) => ({ piece: c.piece, date, lignes: [l.debit ? S(l.debit, '1100', l.montant / 100) : S('1100', l.credit!, l.montant / 100)] }));
    });
    const d = avec(ex, decomposees);
    for (const p of ['6', '7']) expect(diagnostiquer(d.ecritures.filter((e) => e.piece === p), ex.corrige!.find((c) => c.piece === p)!)).toBe('juste');
    expect(formulaireTva(d)).toEqual(formulaireTva(dossierCorrige(ex)));
  });

  it('une vente à deux taux dans une même pièce est répartie entre 303 et 313', () => {
    const f = formulaireTva(avec(demoCfc2, [{ piece: 'V', lignes: [
      { debit: '1100', credit: null, montant: chf(83180) },
      { debit: null, credit: '3200', montant: chf(60000) },
      { debit: null, credit: '3200', montant: chf(20000) },
      { debit: null, credit: '2200', montant: chf(3180) },
    ] }]));
    expect(f.c220).toBe(0);
    expect(f.parTaux.map((t) => [t.chiffre, t.base, t.impot])).toEqual([['303', chf(20000), chf(1620)], ['313', chf(60000), chf(1560)]]);
    expect(f.c399).toBe(chf(3180));
  });

  it('une vente à un taux faux garde sa TVA au taux le plus proche : 399 égale le mouvement du 2200', () => {
    const f = formulaireTva(avec(demoCfc2, [{ piece: 'V', lignes: [S('1100', '3200', 1000), S('1100', '2200', 77)] }]));
    expect(f.c220).toBe(0);
    expect(f.parTaux.map((t) => t.chiffre)).toEqual(['303']);
    expect(f.c399).toBe(chf(77));
  });

  it('seules les écritures de la période du décompte comptent', () => {
    const f = formulaireTva(avec(demoCfc2, [
      { piece: '1', date: '2026-02-10', lignes: [S('1100', '3200', 1000), S('1100', '2200', 81)] },
      { piece: '2', date: '2026-03-31', lignes: [S('2200', '2205', 81)] },
      { piece: '3', date: '2026-04-10', lignes: [S('1100', '3200', 500), S('1100', '2200', 40.5)] },
    ]));
    expect(f.c200).toBe(chf(1000));
    expect(f.c399).toBe(chf(81));
  });

  it("l'impôt calculé comme l'AFC (prestations × taux) est admis en 303, 399 et 500, comme celui des comptes", () => {
    const champs = champsFormulaireTva(formulaireTva(dossierCorrige(dossierElectromenager)));
    const ch = (cle: string) => champs.find((c) => c.cle === cle)!;
    for (const [cle, comptes, officiel] of [['303i', "2'455.40", "2'455.37"], ['399', "2'455.40", "2'455.37"], ['500', "1'247.50", "1'247.47"]] as const) {
      expect(controlerChamp(ch(cle), comptes), cle).toBe(true);
      expect(controlerChamp(ch(cle), officiel), cle).toBe(true);
      expect(controlerChamp(ch(cle), "2'000.00"), cle).toBe(false);
    }
  });
});
