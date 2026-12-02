// Exercices de l'option Finances repris des cours de l'enseignant (corrigés du manuel CREME de l'option), transformés :
// entreprises genevoises fictives, noms, montants et textes changés, corrigés recalculés (choix de l'enseignant du
// 01.12.2026). Comptes ouverts par `comptesAjoutes` seulement quand les corrigés du cours les emploient.
import type { Exercice } from '../engine/exercice';

const f = (francs: number) => Math.round(francs * 100);
const s = (debit: string, credit: string, francs: number) => [{ debit, credit, montant: f(francs) }];
const D = (compte: string, francs: number) => ({ debit: compte, credit: null, montant: f(francs) });
const C = (compte: string, francs: number) => ({ debit: null, credit: compte, montant: f(francs) });
const montants = (r: Record<string, number>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, f(v)]));

const parametresBase = {
  libellesT: 'San/Spb' as const,
  modificationDirecte: false,
  modeBouclement: 'compteDeResultat' as const,
  comptesAjoutes: [] as string[],
  comptesMasques: [] as string[],
};

/** Intérêt reçu avec impôt anticipé : Banque ou Poste 65 %, Créances AFC 35 % / Produits financiers 100 % (c53, c54). */
const interetNet = (compte: string, brut: number) => [D(compte, (brut * 65) / 100), D('1176', (brut * 35) / 100), C('6950', brut)];

// ───────────────────────── Lot A : intérêts et impôt anticipé (c53, c54) ─────────────────────────

export const interetsImprimerieRossetti: Exercice = {
  id: 'exercice-finances-imprimerie-rossetti-impot-anticipe',
  titre: 'Imprimerie Rossetti — intérêts, coupons et impôt anticipé',
  parcours: 'finances',
  niveau: 'CFC2',
  filiere: 'CFC',
  difficulte: 2,
  sujets: ['Intérêts', 'Impôt anticipé', 'Coupons et dividendes'],
  raisonSociale: 'Imprimerie Rossetti',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Passez au journal les écritures des opérations ci-dessous, en indiquant le numéro de l'opération comme numéro de " +
    "pièce. L'impôt anticipé vaut 35 % de l'intérêt ou du dividende brut ; il est récupérable et s'inscrit en Créances AFC. " +
    "Calculez d'abord le montant brut quand l'opération ne donne que le net. La TVA est laissée de côté ; le bouclement " +
    "n'est pas demandé.",
  situation:
    "Marco Rossetti dirige l'Imprimerie Rossetti, aux Acacias : cartes de visite, affiches et brochures pour les " +
    "commerces du quartier. Pour placer les liquidités de l'entreprise, il a acheté des obligations et quelques " +
    "actions, et ouvert un dépôt à terme auprès de sa banque.\n\n" +
    "Sa fiduciaire lui demande de comptabiliser les intérêts et les dividendes reçus cette année, sans oublier l'impôt " +
    "anticipé retenu à la source, que M. Rossetti récupérera.",
  operations: [
    { numero: '1', date: '2026-02-03', texte: "Versement de l'avoir en caisse sur le compte bancaire, 4'600.00." },
    { numero: '2', date: '2026-03-31', texte: "La banque nous adresse un avis de crédit pour un intérêt net en notre faveur de 455.00, impôt anticipé déduit." },
    {
      numero: '3',
      date: '2026-05-15',
      texte: "Nous possédons des obligations pour une valeur nominale de 30'000.00, au taux de 2,5 %. La banque crédite le coupon annuel, impôt anticipé déduit.",
    },
    { numero: '4', date: '2026-05-20', texte: "Des clients nous paient diverses factures par virement postal, 12'800.00." },
    { numero: '5', date: '2026-06-10', texte: "Le dividende brut de nos actions s'élève à 3'200.00. La banque crédite le dividende, impôt anticipé déduit." },
    { numero: '6', date: '2026-06-30', texte: "Paiement du loyer de l'atelier par virement postal, 1'800.00." },
    {
      numero: '7',
      date: '2026-09-30',
      texte: "Le dépôt à terme de 60'000.00, placé à 1,5 % pendant 6 mois et compris dans le compte Banque, arrive à échéance. La banque crédite l'intérêt net, impôt anticipé déduit.",
    },
    { numero: '8', date: '2026-12-31', texte: 'La poste crédite sur notre compte postal un intérêt net de 260.00, impôt anticipé déduit.' },
  ],
  ouvertureActif: montants({ '1000': 6200, '1010': 9400, '1020': 108000, '1060': 70000, '1100': 15300, '1500': 64000, '1510': 22000 }),
  ouverturePassif: montants({ '2010': 8900, '2400': 30000, '2800': 256000 }),
  mode: 'entrainement',
  // 1060 Titres et 1176 Créances AFC : comptes des corrigés du cours, ouverts pour cet exercice.
  parametres: { ...parametresBase, comptesAjoutes: ['1060', '1176'] },
  corrige: [
    { piece: '1', lignes: s('1020', '1000', 4600) },
    // 455.00 = 65 % de 700.00.
    { piece: '2', lignes: interetNet('1020', 700) },
    // 30'000 × 2,5 % = 750.00.
    { piece: '3', lignes: interetNet('1020', 750) },
    { piece: '4', lignes: s('1010', '1100', 12800) },
    { piece: '5', lignes: interetNet('1020', 3200) },
    { piece: '6', lignes: s('6000', '1010', 1800) },
    // 60'000 × 1,5 × 180 ÷ 36'000 = 450.00.
    { piece: '7', lignes: interetNet('1020', 450) },
    // 260.00 = 65 % de 400.00.
    { piece: '8', lignes: interetNet('1010', 400) },
  ],
};

/** Contenus de l'option Finances repris des cours, dans l'ordre des lots. */
export const exercicesFinances: Exercice[] = [interetsImprimerieRossetti];
