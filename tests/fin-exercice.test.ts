// Fin d'un exercice et étapes utiles (audit de l'écran d'exercice, 24.12.2026).
import { describe, expect, it } from 'vitest';
import { exercicesDemo } from '../src/data/demos';
import { attendusBilanOuverture, bilanOuverture, bilanOuvertureTermine } from '../src/engine/fiches-cfc';
import { fonctionsExercice } from '../src/engine/exercice';
import { bilanSeulement, etapesParcours } from '../src/ui/parcours';
import { anneeDe, exerciceSuivant, groupesDe } from '../src/ui/liste-exercices';

const ex = (id: string) => exercicesDemo.find((e) => e.id === id)!;
const vues = (id: string) => etapesParcours(ex(id), fonctionsExercice(ex(id))).map((e) => e.vue);

describe('étapes après le journal', () => {
  it('sans compte de résultat ni bouclement quand seuls des comptes de bilan bougent', () => {
    expect(bilanSeulement(ex('exercice-cfc1-droguerie-vernet-comptes-bilan'))).toBe(true);
    expect(vues('exercice-cfc1-droguerie-vernet-comptes-bilan')).toEqual(['balance', 'bilan']);
  });
  it('complètes dès qu’une charge ou un produit est touché, et sans corrigé (évaluation)', () => {
    expect(vues('demo-cfc1-cycles-du-leman')).toEqual(['balance', 'resultat', 'bilan', 'bouclement']);
    const { corrige: _c, ...sans } = ex('exercice-cfc1-droguerie-vernet-comptes-bilan');
    expect(bilanSeulement(sans as typeof sans & { corrige?: never })).toBe(false);
  });
  it('un exercice « bilan seulement » n’a jamais de compte des classes 3 à 9 ni de privé dans son corrigé', () => {
    for (const e of exercicesDemo.filter(bilanSeulement)) {
      const comptes = e.corrige!.flatMap((c) => c.lignes.flatMap((l) => [l.debit, l.credit])).filter(Boolean) as string[];
      expect(comptes.filter((n) => /^[3-9]/.test(n) || n === '2850'), e.id).toEqual([]);
    }
  });
});

describe('fiche « Bilan d’ouverture » terminée', () => {
  // Actifs 1000 + 5000 = 6000, dettes 2000, fortune nette 4000 (calcul à la main).
  const b = bilanOuverture({ '1000': 100000, '1510': 500000 }, { '2000': 200000, '2800': 400000 });
  const juste: Record<string, string> = {
    'masse:1000': 'actifsCirculants', 'masse:1510': 'actifsImmobilises', 'masse:2000': 'ceCourtTerme',
    'total:actifsCirculants': '1000', 'total:actifsImmobilises': "5'000.00", 'total:ceCourtTerme': '2000', 'total:ceLongTerme': '0',
    totalActifs: '6000', capitauxEtrangers: '2000', fortuneNette: '4000',
  };
  it('juste et complète', () => {
    expect(attendusBilanOuverture(b, juste, false).fortuneNette).toBe(400000);
    expect(bilanOuvertureTermine(b, juste, false, true)).toBe(true);
  });
  it('pas terminée si une réponse est fausse, vide ou absente', () => {
    expect(bilanOuvertureTermine(b, { ...juste, fortuneNette: '4100' }, false, true)).toBe(false);
    expect(bilanOuvertureTermine(b, { ...juste, 'masse:1000': 'actifsImmobilises' }, false, true)).toBe(false);
    expect(bilanOuvertureTermine(b, { ...juste, totalActifs: '' }, false, false)).toBe(false);
    expect(bilanOuvertureTermine(b, undefined, false, true)).toBe(false);
  });
  it('en évaluation, remplie suffit : rien ne dit que c’est faux', () => {
    expect(bilanOuvertureTermine(b, { ...juste, fortuneNette: '1' }, false, false)).toBe(true);
  });
});

describe('exercice suivant', () => {
  it('suit l’ordre de la liste, passe les exercices terminés, s’arrête à la fin', () => {
    const liste = groupesDe('cfc1').flatMap((g) => g.exercices);
    expect(exerciceSuivant(liste[0]!)?.id).toBe(liste[1]!.id);
    expect(exerciceSuivant(liste[0]!, (x) => x.id === liste[1]!.id)?.id).toBe(liste[2]!.id);
    expect(exerciceSuivant(liste.at(-1)!)).toBeNull();
    expect(exerciceSuivant({ ...liste[0]!, id: 'inconnu' })).toBeNull();
  });
  it('chaque exercice d’entraînement figure une seule fois dans la liste de son année', () => {
    for (const e of exercicesDemo.filter((x) => x.mode === 'entrainement'))
      expect(groupesDe(anneeDe(e)).flatMap((g) => g.exercices).filter((x) => x.id === e.id), e.id).toHaveLength(1);
  });
});
