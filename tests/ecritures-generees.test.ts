import { describe, expect, it } from 'vitest';
import { MODULES } from '../src/data/apprendre';
import { exercicesDemo } from '../src/data/demos';
import { plan } from '../src/data/plan';
import { GENERATEURS_ECRITURES } from '../src/engine/ecritures-generees';
import { credit, estJuste, genererSerie, hasard, lignesMarquees } from '../src/engine/exercices-courts';

/** Signature d'une écriture : comptes et côtés, sans les montants (« D4200 D1170 C2000 »). */
const signature = (lignes: { debit?: string | null; credit?: string | null; cote?: string; compte?: string }[]) =>
  [...new Set(lignes.flatMap((l) => (l.cote ? [`${l.cote === 'debit' ? 'D' : 'C'}${l.compte}`] : [l.debit ? `D${l.debit}` : '', l.credit ? `C${l.credit}` : '']).filter(Boolean)))].sort().join(' ');

describe('écritures générées (CFC 2 et MP)', () => {
  // Écritures validées : celles des corrigés, plus les exemples du manuel retenus par l'enseignant (avec leur source).
  const DU_MANUEL = ['C2300 D3209', 'C6950 D1300']; // E&S vol. 3, ch. 24, § 2.2 (28.11.2026)
  const validees = new Set([...exercicesDemo.flatMap((e) => (e.corrige ?? []).map((c) => signature(c.lignes))), ...DU_MANUEL]);

  it('chaque modèle est équilibré et reprend les comptes et les côtés d’une écriture d’un corrigé validé', () => {
    for (const [famille, liste] of Object.entries(GENERATEURS_ECRITURES)) {
      liste.forEach((g, k) => {
        for (let s = 1; s <= 50; s++) {
          const q = g(hasard(s));
          const d = q.lignes.filter((l) => l.cote === 'debit').reduce((t, l) => t + l.montant, 0);
          const c = q.lignes.filter((l) => l.cote === 'credit').reduce((t, l) => t + l.montant, 0);
          expect(d, `${famille} ${k}`).toBe(c);
          expect(q.lignes.every((l) => l.montant > 0), `${famille} ${k}`).toBe(true);
          for (const l of q.lignes) expect(plan.some((x) => x.numero === l.compte), l.compte).toBe(true);
        }
        expect(validees.has(signature(g(hasard(1)).lignes)), `${famille} ${k} : ${signature(g(hasard(1)).lignes)}`).toBe(true);
      });
    }
  });

  it('les modules proposent dans leurs listes tous les comptes de leurs écritures ; séries justes à leur propre réponse', () => {
    for (const m of MODULES.filter((x) => x.ecritures)) {
      for (let s = 1; s <= 30; s++) {
        const serie = genererSerie({ plan, modeles: [], comptes: m.comptes, types: [], ecritures: m.ecritures }, m.formats, 10, s);
        for (const q of serie) {
          if (q.format !== 'composee') continue;
          for (const l of q.lignes) expect(m.comptes, `${m.id} ${l.compte}`).toContain(l.compte);
          expect(estJuste(q, { format: 'composee', comptes: q.lignes.map((l) => l.compte) })).toBe(true);
        }
      }
    }
  });

  // Relecture guidée du 28.11.2026 (lot 2).
  it('chaque compte d’un module est ouvert au niveau du module', () => {
    const rang = { CFC1: 1, CFC2: 2, MP: 3 } as const;
    for (const m of MODULES.filter((x) => x.ecritures)) {
      for (const c of m.comptes) {
        const compte = plan.find((x) => x.numero === c)!;
        const n = compte.niveauMin;
        if (n) expect(rang[n] <= rang[m.niveau], `${m.id} ${c} (${n})`).toBe(true);
      }
      for (const id of m.ecritures!) for (const g of GENERATEURS_ECRITURES[id]!) for (let s = 1; s <= 20; s++) for (const l of g(hasard(s)).lignes) expect(m.comptes, `${m.id} ${l.compte}`).toContain(l.compte);
    }
  });

  it('deux lignes du même côté et du même montant : l’ordre des comptes est indifférent', () => {
    const q = { format: 'composee' as const, sujet: 'x', texte: 'x', lignes: [{ cote: 'debit' as const, compte: '6800', montant: 160000 }, { cote: 'credit' as const, compte: '1519', montant: 80000 }, { cote: 'credit' as const, compte: '1539', montant: 80000 }] };
    expect(estJuste(q, { format: 'composee', comptes: ['6800', '1539', '1519'] })).toBe(true);
    expect(estJuste(q, { format: 'composee', comptes: ['6800', '1519', '1519'] })).toBe(false);
    expect(credit(q, { format: 'composee', comptes: ['6800', '1519', '1519'] })).toBeCloseTo(2 / 3);
    // Marquage ligne par ligne affiché dans Apprendre.
    expect(lignesMarquees(q, ['6800', '1539', '1519'])).toEqual([true, true, true]);
    expect(lignesMarquees(q, ['6800', '1519', '1519'])).toEqual([true, true, false]);
    // Montants différents : l'ordre compte toujours.
    const r = { ...q, lignes: [q.lignes[0]!, { ...q.lignes[1]!, montant: 60000 }, { ...q.lignes[2]!, montant: 100000 }] };
    expect(estJuste(r, { format: 'composee', comptes: ['6800', '1539', '1519'] })).toBe(false);
  });

  it('répartition : réserve légale de 5 % du bénéfice, réserves libres nommées comme le compte', () => {
    const g = GENERATEURS_ECRITURES.societes!.find((x) => x(hasard(1)).lignes.some((l) => l.compte === '2950'))!;
    for (let s = 1; s <= 500; s++) {
      const q = g(hasard(s));
      const benefice = q.lignes.find((l) => l.compte === '2970')!.montant;
      expect(q.lignes.find((l) => l.compte === '2950')!.montant).toBe(Math.round(benefice * 5 / 100));
      expect(q.lignes.every((l) => l.montant > 0)).toBe(true);
      expect(q.texte).toContain('réserves libres');
    }
  });

  it('règle 2000 / 2010 respectée', () => {
    for (const liste of Object.values(GENERATEURS_ECRITURES)) {
      for (const g of liste) {
        const q = g(hasard(3));
        const debits = q.lignes.filter((l) => l.cote === 'debit').map((l) => l.compte);
        if (q.lignes.some((l) => l.cote === 'credit' && l.compte === '2000')) expect(debits.every((x) => ['4200', '1170'].includes(x))).toBe(true);
        if (q.lignes.some((l) => l.cote === 'credit' && l.compte === '2010')) expect(debits).not.toContain('4200');
      }
    }
  });
});
