import { describe, expect, it } from 'vitest';
import { genererCalcul } from '../src/engine/calculs';
import { hasard } from '../src/engine/exercices-courts';
import { plan } from '../src/data/plan';

// Modules de 2ème CFC (manuel CREME, vol. 3, ch. 24 et 25 ; décision de l'enseignant du 29.11.2026).
describe('générateurs de 2ème CFC : facture, paiement, budget', () => {
  it('facture : TTC = hors TVA + TVA, TVA aux 5 centimes, échéance parmi des dates distinctes', () => {
    for (let g = 1; g <= 300; g++) {
      const q = genererCalcul('facture-calcul', hasard(g), { plan });
      if (q.format !== 'calcul') throw new Error('format');
      const [ht, tva, ttc, ech] = q.champs;
      expect(ttc!.attendu).toBe(ht!.attendu + tva!.attendu);
      expect(tva!.attendu % 5).toBe(0);
      expect(new Set(ech!.choix).size).toBe(ech!.choix!.length);
      expect(ech!.attendu).toBeGreaterThanOrEqual(0);
    }
  });
  it('paiement : quatre choix distincts dont la bonne situation', () => {
    const vues = new Set<string>();
    for (let g = 1; g <= 400; g++) {
      const q = genererCalcul('paiement-situation', hasard(g), { plan });
      if (q.format !== 'qcm') throw new Error('format');
      expect(new Set(q.choix).size).toBe(4);
      expect(q.reponse).toBeGreaterThanOrEqual(0);
      vues.add(q.choix[q.reponse]!);
    }
    expect(vues.size).toBe(6);
  });
  it('budget : écart jamais nul, appréciation cohérente avec la nature du poste', () => {
    for (let g = 1; g <= 400; g++) {
      const q = genererCalcul('budget-ecart', hasard(g), { plan });
      if (q.format !== 'calcul') throw new Error('format');
      const [ecart, , app] = q.champs;
      expect(ecart!.attendu).not.toBe(0);
      const produit = q.explication[2]!.includes('est un produit');
      expect(app!.attendu).toBe((ecart!.attendu > 0) === produit ? 0 : 1);
    }
  });
});

describe('exercice de facturation de 2ème CFC (fiche sans journal)', () => {
  it('rubrique Facturation, sans décompte de TVA', async () => {
    const { exercicesDemo } = await import('../src/data/demos');
    const { fonctionsExercice, parcoursDe } = await import('../src/engine/exercice');
    const ex = exercicesDemo.find((e) => e.id === 'facturation-cfc2-cycles-du-leman-mars')!;
    expect(parcoursDe(ex)).toBe('cfc2');
    expect(ex.operations).toHaveLength(0);
    const f = fonctionsExercice(ex);
    expect(f.has('facturation')).toBe(true);
    expect(f.has('tva')).toBe(false);
  });
});

describe('décompte de TVA gardé hors des fiches seules (relecture du 29.11.2026)', () => {
  it('un énoncé papier et un exercice vierge de 2ème CFC gardent la rubrique TVA', async () => {
    const { exercicePapier } = await import('../src/engine/papier');
    const { exerciceVierge, fonctionsExercice } = await import('../src/engine/exercice');
    const papier = exercicePapier('p1', { raisonSociale: 'Essai', formeJuridique: 'raison individuelle', niveau: 'CFC2', debut: '2026-01-01', fin: '2026-12-31', code: '' });
    expect(papier.operations).toHaveLength(0);
    expect(fonctionsExercice(papier).has('tva')).toBe(true);
    const vierge = { ...exerciceVierge('v1', 2026), niveau: 'CFC2' as const };
    expect(fonctionsExercice(vierge).has('tva')).toBe(true);
  });
});

describe('niveau C4 : analyser et recommander (demande du 29.11.2026)', () => {
  it('budget : le poste prioritaire est celui que la note explique, cause et mesure concordent', () => {
    const poste: Record<string, string> = {
      'Quantités vendues inférieures aux prévisions': 'Ventes de marchandises',
      'Prix d’achat plus élevés que prévu': 'Achats de marchandises',
      'Dépense imprévue': 'Entretien et réparations',
      'Poste oublié dans le budget': 'Assurance de la marchandise',
    };
    const mesure: Record<string, string> = {
      'Quantités vendues inférieures aux prévisions': 'Revoir',
      'Prix d’achat plus élevés que prévu': 'Négocier',
      'Dépense imprévue': 'Prévoir une réserve',
      'Poste oublié dans le budget': 'Ajouter',
    };
    for (let g = 1; g <= 500; g++) {
      const q = genererCalcul('budget-analyse', hasard(g), { plan });
      if (q.format !== 'calcul') throw new Error('format');
      const [prio, ecart, cause, mes] = q.champs;
      const c = cause!.choix![cause!.attendu]!;
      expect(prio!.choix![prio!.attendu]).toBe(poste[c]);
      expect(mes!.choix![mes!.attendu]!.startsWith(mesure[c]!)).toBe(true);
      // Écart du poste désigné = effectif − budget ; c'est bien le plus grand écart défavorable en francs.
      const lignes = q.tableau!.lignes.map((l) => [l[0]!, Number(l[1]!.replace(/'/g, '')), Number(l[2]!.replace(/'/g, ''))] as const);
      const defav = lignes.map((l) => (l[0] === 'Ventes de marchandises' ? l[1] - l[2] : l[2] - l[1]));
      const i = prio!.attendu;
      expect(Math.round((lignes[i]![2] - lignes[i]![1]) * 100)).toBe(ecart!.attendu);
      expect(defav[i]).toBe(Math.max(...defav));
      expect(defav.filter((x) => x > 0).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('paiement : la mesure correspond à la situation', () => {
    for (let g = 1; g <= 400; g++) {
      const q = genererCalcul('paiement-mesure', hasard(g), { plan });
      if (q.format !== 'qcm') throw new Error('format');
      expect(new Set(q.choix).size).toBe(4);
      const bonne = q.choix[q.reponse]!;
      if (q.explication.includes('Situation : non payée, échue')) expect(bonne).toMatch(/rappel/);
      if (q.explication.includes('Situation : paiement partiel')) expect(bonne).toMatch(/solde/);
      if (q.explication.includes('hors délai')) expect(bonne).toMatch(/escompte/);
      if (q.explication.includes('pas encore échue')) expect(bonne).toMatch(/Attendre/);
    }
  });
});
