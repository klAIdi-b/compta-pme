// Fin d'un exercice et étapes utiles (audit de l'écran d'exercice, 24.12.2026).
import { describe, expect, it } from 'vitest';
import { exercicesDemo } from '../src/data/demos';
import { attendusBilanOuverture, bilanOuverture, bilanOuvertureTermine } from '../src/engine/fiches-cfc';
import { creerDossier, fonctionsExercice } from '../src/engine/exercice';
import { champsComparer, champsPreparer } from '../src/engine/budget';
import type { ChampAttendu } from '../src/engine/champs';
import { attenduLisible } from '../src/engine/facturation';
import { champsDebiteurs } from '../src/engine/documents-vente';
import { operationsPubliques } from '../src/engine/variante';
import { plan } from '../src/data/plan';
import { exerciceFini } from '../src/ui/avancement';
import type { Session } from '../src/ui/etat.svelte';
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

describe('fiches seules terminées (facturation, budget)', () => {
  const session = (id: string, fiches: Record<string, unknown>) =>
    ({ exercice: ex(id), dossier: creerDossier(ex(id), plan), suivi: {}, archives: [], role: 'eleve', fiches, eleve: { prenom: '', nom: '', classe: '' } }) as unknown as Session;
  const remplir = (champs: () => ChampAttendu[], saisie: Record<string, string>) => {
    // Certains champs dépendent des réponses précédentes (rappels) : on remplit jusqu'à ce que rien ne change.
    for (let i = 0; i < 4; i++) for (const c of champs()) saisie[c.cle] = c.type === 'choix' ? String(c.attendu) : attenduLisible(c);
    return saisie;
  };
  it('budget : terminé quand tout est juste, plus dès qu’une réponse change', () => {
    const id = 'budget-cfc2-cycles-du-leman-journee';
    const d = ex(id).parametres.budget!;
    const budget = { preparer: remplir(() => champsPreparer(d), {}), comparer: remplir(() => champsComparer(d), {}) };
    expect(exerciceFini(session(id, { budget }))).toBe(true);
    expect(exerciceFini(session(id, { budget: { ...budget, comparer: {} } }))).toBe(false);
    expect(exerciceFini(session(id, {}))).toBe(false);
  });
  it('débiteurs : terminé quand tout est juste', () => {
    const id = 'facturation-cfc2-animalerie-du-rhone-debiteurs';
    const mod = ex(id).parametres.facturation!.module!;
    const controle: Record<string, string> = {};
    remplir(() => champsDebiteurs(mod.fichiers, mod.debiteurs!, controle), controle);
    expect(exerciceFini(session(id, { facturation: { factures: {}, paiements: {}, controle } }))).toBe(true);
    expect(exerciceFini(session(id, { facturation: { factures: {}, paiements: {}, controle: {} } }))).toBe(false);
  });
});

describe('évaluation notée : opérations dont le corrigé est public', () => {
  it('signalées pour une copie, plus une fois réécrites', () => {
    const copie = structuredClone(ex('demo-cfc1-cycles-du-leman'));
    const toutes = operationsPubliques(copie, exercicesDemo);
    expect(toutes.length).toBeGreaterThan(10);
    copie.operations[0]!.texte = 'Achat à crédit de dix casques chez un nouveau fournisseur, 731.00.';
    expect(operationsPubliques(copie, exercicesDemo)).not.toContain(copie.operations[0]!.numero);
  });
});
