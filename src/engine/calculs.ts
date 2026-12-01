// Calculs générés pour le parcours « Apprendre » (plans d'études CFC option Finances et MP FIEc, demande de
// l'enseignant du 23.11.2026 : « tout ce qui se trouve sur le plan d'étude », à relire). Chaque générateur produit
// un énoncé, les réponses attendues et une explication pas à pas ; les données changent à chaque série.
// Conventions (cours et plans d'études) :
// - intérêt commercial 30/360 : I = C × t × j ÷ 36 000 ; nombres = C × j ÷ 100, intérêt = Σ nombres × t ÷ 360 ;
// - devises : la banque vend (cours vente) quand l'entreprise paie à l'étranger, achète (cours achat) quand elle
//   reçoit des devises ; billets pour les espèces, devises pour les virements (règle validée, ch. 13) ;
// - montants arrondis au centime, sauf indication ; un résultat se contrôle à 5 centimes près (pour cent à 0,1).

import { formatMontant, type Centimes } from './money';
import { tvaSurHT, tvaSurTTC } from './tva';
import { montantRetenue } from './salaire';
import type { Compte } from './plan';
import type { Hasard } from './exercices-courts';
import { ajouterJours, calculFacture, LIBELLES_SITUATION, MENTIONS_FACTURE, montantEscompte, situationFacture, type ControlePaiements, type FactureAEtablir, type FactureOuverte, type Situation } from './facturation';
import { appreciation, type NaturePoste } from './budget';
import { formatDate, type DateISO } from './dates';

export type TypeChampCalcul = 'chf' | 'pc' | 'nombre' | 'choix';

export interface ChampCalcul {
  libelle: string;
  type: TypeChampCalcul;
  /** chf : centimes ; pc et nombre : valeur ; choix : indice dans `choix`. */
  attendu: number;
  choix?: string[];
  /** Tolérance (centimes pour chf, points pour pc, unités pour nombre). */
  tolerance?: number;
}

export interface QuestionCalcul {
  format: 'calcul';
  sujet: string;
  enonce: string[];
  tableau?: { entetes: string[]; lignes: string[][] };
  champs: ChampCalcul[];
  explication: string[];
}

export interface QuestionQcm {
  format: 'qcm';
  sujet: string;
  question: string;
  choix: string[];
  reponse: number;
  explication: string;
}

export type QuestionGeneree = QuestionCalcul | QuestionQcm;

// ---------- Outils ----------

const entier = (h: Hasard, a: number, b: number) => a + Math.floor(h() * (b - a + 1));
const tirer = <T>(h: Hasard, t: readonly T[]): T => t[Math.floor(h() * t.length)]!;
function melanger<T>(h: Hasard, t: readonly T[]): T[] {
  const r = [...t];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(h() * (i + 1));
    [r[i], r[j]] = [r[j]!, r[i]!];
  }
  return r;
}
const m = (c: Centimes) => formatMontant(Math.round(c));
const fr = (x: number, d = 1) => x.toFixed(d).replace('.', ',');
const n = (x: number) => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'");
const pc1 = (x: number) => Math.round(x * 10) / 10;
const chf = (libelle: string, attendu: number, tolerance = 5): ChampCalcul => ({ libelle, type: 'chf', attendu: Math.round(attendu), tolerance });
const pc = (libelle: string, attendu: number): ChampCalcul => ({ libelle, type: 'pc', attendu: pc1(attendu), tolerance: 0.1 });
/** Pourcentage affiché à deux décimales, comme les rendements du manuel F&C (ch. 54 et 55) ; même tolérance. */
const pc2 = (libelle: string, attendu: number): ChampCalcul => ({ libelle, type: 'pc', attendu: Math.round(attendu * 100) / 100, tolerance: 0.1 });
const nb = (libelle: string, attendu: number, tolerance = 0): ChampCalcul => ({ libelle, type: 'nombre', attendu, tolerance });

/** Contrôle d'un champ saisi (texte). */
export function champJuste(c: ChampCalcul, saisie: string | undefined): boolean {
  // Apostrophes droite et typographique, espaces (insécables comprises) et mention « CHF » acceptées.
  const t = (saisie ?? '').trim().replace(/[−–]/g, '-').replace(/chf|fr\./gi, '').replace(/['’‘\s  ]/g, '').replace(',', '.').replace('%', '');
  if (t === '') return false;
  if (c.type === 'choix') return t === String(c.attendu);
  const v = Number(t);
  if (Number.isNaN(v)) return false;
  const valeur = c.type === 'chf' ? Math.round(v * 100) : v;
  return Math.abs(valeur - c.attendu) <= (c.tolerance ?? 0) + 1e-9;
}

export function valeurLisible(c: ChampCalcul): string {
  if (c.type === 'chf') return m(c.attendu);
  if (c.type === 'pc') return `${fr(c.attendu, Number.isInteger(Math.round(c.attendu * 100) / 10) ? 1 : 2)} %`;
  if (c.type === 'choix') return c.choix?.[c.attendu] ?? '';
  return Number.isInteger(c.attendu) ? n(c.attendu) : fr(c.attendu, 2);
}

// ---------- CFC option Finances ----------

const CLIENTS = ['Garage Favre', 'Hôtel du Parc', 'École de Plainpalais', 'Camping des Rives', 'Vélo-Club des Eaux-Vives'];

/** Livres auxiliaires : comptes individuels des clients et compte collectif Créances clients. */
function livresAuxiliaires(h: Hasard): QuestionCalcul {
  const clients = melanger(h, CLIENTS).slice(0, 3);
  const lignes = clients.map((c) => {
    const si = entier(h, 2, 30) * 10000;
    const factures = entier(h, 5, 40) * 10000;
    const paiements = entier(h, 1, Math.floor((si + factures) / 10000)) * 10000;
    return { c, si, factures, paiements, sf: si + factures - paiements };
  });
  const total = lignes.reduce((t, l) => t + l.sf, 0);
  return {
    format: 'calcul',
    sujet: 'Livres auxiliaires',
    enonce: ['Le livre auxiliaire des clients donne, pour le trimestre, les mouvements ci-dessous.', 'Calculez le solde de chaque client, puis le solde du compte collectif Créances clients.'],
    tableau: { entetes: ['Client', 'Solde initial', 'Factures envoyées', 'Paiements reçus'], lignes: lignes.map((l) => [l.c, m(l.si), m(l.factures), m(l.paiements)]) },
    champs: [...lignes.map((l) => chf(`Solde de ${l.c}`, l.sf)), chf('Solde du compte Créances clients', total)],
    explication: [
      'Solde d’un client = solde initial + factures − paiements.',
      ...lignes.map((l) => `${l.c} : ${m(l.si)} + ${m(l.factures)} − ${m(l.paiements)} = ${m(l.sf)}.`),
      `Le compte collectif est égal à la somme des comptes individuels : ${m(total)}.`,
    ],
  };
}

/** Marge contributive : MC unitaire, MC totale, résultat et seuil de rentabilité en quantité. */
function margeContributive(h: Hasard): QuestionCalcul {
  const prix = entier(h, 8, 30) * 1000;
  const cv = Math.round(prix * entier(h, 40, 70) / 100 / 100) * 100;
  const mcu = prix - cv;
  const q = entier(h, 4, 12) * 100;
  const cf = Math.round(mcu * q * entier(h, 55, 90) / 100 / 1000) * 1000;
  const seuil = Math.ceil(cf / mcu);
  return {
    format: 'calcul',
    sujet: 'Marge contributive',
    enonce: [
      `Un article se vend ${m(prix)} ; son coût variable est de ${m(cv)} par pièce.`,
      `Charges fixes de la période : ${m(cf)}. Quantité vendue : ${n(q)} pièces.`,
    ],
    champs: [
      chf('Marge contributive par pièce', mcu),
      chf('Marge contributive totale', mcu * q),
      chf('Résultat (bénéfice, ou perte avec un signe moins)', mcu * q - cf),
      nb('Seuil de rentabilité, en pièces (arrondi à l’unité supérieure)', seuil),
    ],
    explication: [
      `MC par pièce = prix − coût variable = ${m(prix)} − ${m(cv)} = ${m(mcu)}.`,
      `MC totale = ${m(mcu)} × ${n(q)} = ${m(mcu * q)}.`,
      `Résultat = MC totale − charges fixes = ${m(mcu * q)} − ${m(cf)} = ${m(mcu * q - cf)}.`,
      `Seuil = charges fixes ÷ MC par pièce = ${m(cf)} ÷ ${m(mcu)} = ${fr(cf / mcu, 2)}, soit ${seuil} pièces.`,
    ],
  };
}

/** Feuille de répartition simple : charges indirectes réparties sur les centres selon des clés en %. */
function repartitionSimple(h: Hasard): QuestionCalcul {
  const centres = ['Achat', 'Vente', 'Administration'];
  const charges = [
    { nom: 'Salaires', montant: entier(h, 20, 60) * 100000 },
    { nom: 'Loyer', montant: entier(h, 10, 30) * 100000 },
    { nom: 'Autres charges', montant: entier(h, 4, 15) * 100000 },
  ];
  const cles = charges.map(() => {
    const a = entier(h, 2, 5) * 10;
    const b = entier(h, 2, 10 - a / 10 - 1) * 10;
    return [a, b, 100 - a - b];
  });
  const totaux = centres.map((_, j) => charges.reduce((t, c, i) => t + (c.montant * cles[i]![j]!) / 100, 0));
  return {
    format: 'calcul',
    sujet: 'Feuille de répartition des coûts',
    enonce: ['Répartissez les charges indirectes sur les centres de coûts selon les clés de répartition (en %), puis calculez le total de chaque centre.'],
    tableau: { entetes: ['Charge', 'Montant', ...centres.map((c) => `Clé ${c}`)], lignes: charges.map((c, i) => [c.nom, m(c.montant), ...cles[i]!.map((k) => `${k} %`)]) },
    champs: centres.map((c, j) => chf(`Total du centre ${c}`, totaux[j]!)),
    explication: [
      'Part d’un centre = montant de la charge × clé ÷ 100 ; total du centre = somme de ses parts.',
      ...centres.map((c, j) => `${c} : ${charges.map((ch, i) => `${m(ch.montant)} × ${cles[i]![j]} %`).join(' + ')} = ${m(totaux[j]!)}.`),
    ],
  };
}

/** Déclaration de salaire annuelle : masse salariale et cotisations (taux donnés). */
function declarationSalaire(h: Hasard): QuestionCalcul {
  const employes = melanger(h, ['Luca', 'Inès', 'Noah', 'Léa', 'Marc']).slice(0, 3).map((nom) => ({ nom, mensuel: entier(h, 40, 75) * 10000 }));
  const masse = employes.reduce((t, e) => t + e.mensuel * 12, 0);
  const avs = Math.round((masse * 106) / 1000);
  const ac = Math.round((masse * 22) / 1000);
  return {
    format: 'calcul',
    sujet: 'Déclaration de salaire',
    enonce: [
      'Établissez la déclaration annuelle des salaires pour la caisse de compensation (12 salaires mensuels, pas de 13e salaire).',
      'Taux : AVS/AI/APG 5,3 % pour l’employé et 5,3 % pour l’employeur ; AC 1,1 % et 1,1 % (salaires sous le plafond AC).',
    ],
    tableau: { entetes: ['Employé', 'Salaire brut mensuel'], lignes: employes.map((e) => [e.nom, m(e.mensuel)]) },
    champs: [chf('Masse salariale annuelle soumise à l’AVS', masse), chf('Cotisations AVS/AI/APG (employé et employeur, 10,6 %)', avs), chf('Cotisations AC (employé et employeur, 2,2 %)', ac), chf('Part de l’employeur (AVS/AI/APG et AC)', (avs + ac) / 2)],
    explication: [
      `Masse salariale = somme des salaires annuels = ${employes.map((e) => `12 × ${m(e.mensuel)}`).join(' + ')} = ${m(masse)}.`,
      `AVS/AI/APG = ${m(masse)} × 10,6 % = ${m(avs)} ; AC = ${m(masse)} × 2,2 % = ${m(ac)}.`,
      `L’employeur paie la moitié des cotisations : (${m(avs)} + ${m(ac)}) ÷ 2 = ${m((avs + ac) / 2)}.`,
    ],
  };
}

// ---------- MP, semestre 1 : partie double, intérêts, compte courant ----------

const CLASSES: Record<number, string> = {
  1: 'Classe 1 · Actifs',
  2: 'Classe 2 · Passifs',
  3: "Classe 3 · Chiffre d'affaires",
  4: 'Classe 4 · Charges de marchandises et de services',
  5: 'Classe 5 · Charges de personnel',
  6: "Classe 6 · Autres charges d'exploitation, amortissements, résultat financier",
  7: 'Classe 7 · Résultats des activités annexes',
  8: 'Classe 8 · Résultats exceptionnels et hors exploitation, impôts',
  9: 'Classe 9 · Clôture',
};

/** Plan comptable PME : à quelle classe appartient un compte ? */
function classeCompte(h: Hasard, plan: readonly Compte[]): QuestionQcm {
  const candidats = plan.filter((c) => c.niveauMin !== null && c.classe >= 1 && c.classe <= 8);
  const c = tirer(h, candidats);
  const choix = Object.values(CLASSES);
  return {
    format: 'qcm',
    sujet: 'Plan comptable PME',
    question: `Dans quelle classe du plan comptable PME se trouve le compte « ${c.intitule} » ?`,
    choix,
    reponse: c.classe - 1,
    explication: `${c.numero} ${c.intitule} : le premier chiffre du numéro donne la classe (${CLASSES[c.classe]}).`,
  };
}

/** Intérêt commercial 30/360 : calculer l'intérêt, la durée, le taux ou le capital. */
function interet(h: Hasard): QuestionCalcul {
  const capital = entier(h, 10, 200) * 100000;
  const taux = tirer(h, [1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6]);
  const jours = entier(h, 1, 11) * 30 + tirer(h, [0, 0, 15]);
  const i = Math.round((capital * taux * jours) / 36000);
  const formule = 'I = C × t × j ÷ 36 000 (année commerciale de 360 jours, mois de 30 jours)';
  const cas = entier(h, 0, 3);
  if (cas === 0) {
    return { format: 'calcul', sujet: 'Intérêts', enonce: [`Capital ${m(capital)}, taux ${fr(taux)} %, durée ${jours} jours.`, 'Calculez l’intérêt.'], champs: [chf('Intérêt', i)], explication: [formule, `I = ${m(capital)} × ${fr(taux)} × ${jours} ÷ 36 000 = ${m(i)}.`] };
  }
  // Les cas inverses partent de l'intérêt arrondi au centime : tolérance en conséquence.
  const iExact = i;
  const tolCapital = Math.ceil((0.5 * 36000) / (taux * jours)) + 100;
  if (cas === 1) {
    return { format: 'calcul', sujet: 'Intérêts', enonce: [`Un capital de ${m(capital)} placé à ${fr(taux)} % a rapporté ${m(iExact)} d'intérêt.`, 'Pendant combien de jours a-t-il été placé ?'], champs: [nb('Durée en jours', jours, 0.5)], explication: [formule, `j = I × 36 000 ÷ (C × t) = ${m(iExact)} × 36 000 ÷ (${m(capital)} × ${fr(taux)}) = ${jours} jours.`] };
  }
  if (cas === 2) {
    return { format: 'calcul', sujet: 'Intérêts', enonce: [`Un capital de ${m(capital)} a rapporté ${m(iExact)} en ${jours} jours.`, 'À quel taux était-il placé ?'], champs: [pc("Taux d'intérêt", taux)], explication: [formule, `t = I × 36 000 ÷ (C × j) = ${m(iExact)} × 36 000 ÷ (${m(capital)} × ${jours}) = ${fr(taux)} %.`] };
  }
  return { format: 'calcul', sujet: 'Intérêts', enonce: [`Placé à ${fr(taux)} % pendant ${jours} jours, un capital a rapporté ${m(iExact)}.`, 'Quel était ce capital ?'], champs: [chf('Capital', capital, tolCapital)], explication: [formule, `C = I × 36 000 ÷ (t × j) = ${m(iExact)} × 36 000 ÷ (${fr(taux)} × ${jours}) = ${m(capital)}.`] };
}

/** Compte courant bancaire : méthode des nombres et impôt anticipé. */
function compteCourant(h: Hasard): QuestionCalcul {
  const taux = tirer(h, [0.5, 0.75, 1, 1.25, 1.5]);
  // Trois soldes créditeurs successifs jusqu'au 30.06 (180 jours).
  const j1 = entier(h, 1, 3) * 30;
  const j2 = entier(h, 1, 2) * 30;
  const j3 = 180 - j1 - j2;
  const jours = [j1, j2, j3];
  const base = [entier(h, 20, 80), entier(h, 30, 120), entier(h, 10, 90)];
  // Intérêt de plus de 200 francs : sinon, l'intérêt d'un avoir de client est exonéré de l'impôt anticipé
  // (art. 5 al. 1 let. c LIA). Les soldes sont multipliés par un entier jusqu'à dépasser ce seuil.
  const brutDe = (sl: number[]) => Math.round((sl.reduce((t, x, k) => t + ((x / 100) * jours[k]!) / 100, 0) * taux * 100) / 360);
  const facteur = Math.max(1, Math.ceil(20001 / Math.max(1, brutDe(base.map((x) => x * 100000)))));
  const soldes = base.map((x) => x * 100000 * facteur);
  const nombres = soldes.map((s, k) => (s / 100) * jours[k]! / 100);
  const total = nombres.reduce((t, x) => t + x, 0);
  const brut = Math.round((total * taux * 100) / 360);
  const ia = Math.round((brut * 35) / 100);
  return {
    format: 'calcul',
    sujet: 'Compte courant et méthode des nombres',
    enonce: [`Compte courant bancaire créditeur, taux d'intérêt ${fr(taux, 2)} %, impôt anticipé 35 %. Bouclement au 30.06 (180 jours). L’intérêt dépasse 200.00 : l’impôt anticipé est dû.`, 'Calculez les nombres, l’intérêt brut, l’impôt anticipé et l’intérêt net crédité.'],
    tableau: { entetes: ['Période', 'Solde créditeur', 'Jours'], lignes: soldes.map((s, k) => [`Période ${k + 1}`, m(s), String(jours[k])]) },
    champs: [
      ...nombres.map((x, k) => nb(`Nombre de la période ${k + 1}`, Math.round(x), 1)),
      chf('Intérêt brut', brut),
      chf('Impôt anticipé (35 %)', ia),
      chf('Intérêt net crédité', brut - ia),
    ],
    explication: [
      'Nombre = capital × jours ÷ 100 ; intérêt = total des nombres × taux ÷ 360.',
      ...nombres.map((x, k) => `Période ${k + 1} : ${n(soldes[k]! / 100)} × ${jours[k]} ÷ 100 = ${n(x)}.`),
      `Intérêt brut = ${n(total)} × ${fr(taux, 2)} ÷ 360 = ${m(brut)} ; impôt anticipé = 35 % de ${m(brut)} = ${m(ia)} ; net = ${m(brut - ia)}.`,
    ],
  };
}

/**
 * Option Finances (manuel CREME, choix de l'enseignant du 01.12.2026) : intérêt d'un placement et impôt anticipé de
 * 35 %. Trois cas : intérêt brut, impôt et net d'un dépôt ; brut et impôt d'après le net crédité ; brut et capital
 * d'après le net. Intérêts toujours supérieurs à 200.00 (sinon l'intérêt d'un avoir de client est exonéré).
 */
function impotAnticipe(h: Hasard): QuestionCalcul {
  const formule = 'I = C × t × j ÷ 36 000 ; impôt anticipé = 35 % de l’intérêt brut ; intérêt net = 65 % du brut.';
  const cas = entier(h, 0, 2);
  if (cas === 0) {
    const taux = tirer(h, [1, 1.25, 1.5, 2, 2.5]);
    const mois = tirer(h, [6, 9, 12]);
    const jours = mois * 30;
    // Capital rond, assez grand pour un intérêt de plus de 200.00 ; brut multiple de 20 centimes, pour que l'impôt
    // (35 %) et le net (65 %) tombent au centime.
    let capital = entier(h, 4, 12) * 1000000;
    while ((capital * taux * jours) / 36000 <= 20000 || ((capital * taux * jours) / 36000) % 20 !== 0) capital += 1000000;
    const brut = Math.round((capital * taux * jours) / 36000);
    const ia = Math.round((brut * 35) / 100);
    return {
      format: 'calcul',
      sujet: 'Intérêts et impôt anticipé',
      enonce: [`Un dépôt de ${m(capital)} est placé à ${fr(taux, 2)} % pendant ${mois} mois.`, 'Calculez l’intérêt brut, l’impôt anticipé et l’intérêt net versé.'],
      champs: [chf('Intérêt brut', brut), chf('Impôt anticipé (35 %)', ia), chf('Intérêt net', brut - ia)],
      explication: [formule, `Durée : ${mois} × 30 = ${jours} jours ; I = ${m(capital)} × ${fr(taux, 2)} × ${jours} ÷ 36 000 = ${m(brut)}.`, `Impôt anticipé = 35 % de ${m(brut)} = ${m(ia)} ; net = ${m(brut)} − ${m(ia)} = ${m(brut - ia)}.`],
    };
  }
  if (cas === 1) {
    // Brut multiple de 20.00 : le net (65 %) tombe juste.
    const brut = entier(h, 11, 150) * 2000;
    const net = (brut * 65) / 100;
    return {
      format: 'calcul',
      sujet: 'Intérêts et impôt anticipé',
      enonce: [`La banque crédite un intérêt net de ${m(net)}, impôt anticipé de 35 % déduit.`, 'Calculez l’intérêt brut et l’impôt anticipé.'],
      champs: [chf('Intérêt brut', brut), chf('Impôt anticipé (35 %)', brut - net)],
      explication: [formule, `Le net vaut 65 % du brut : brut = ${m(net)} × 100 ÷ 65 = ${m(brut)}.`, `Impôt anticipé = ${m(brut)} − ${m(net)} = ${m(brut - net)}.`],
    };
  }
  const taux = tirer(h, [2, 2.5, 3, 3.5]);
  const jours = tirer(h, [90, 180, 240, 360]);
  // Capital multiple de 3'600 : l'intérêt brut tombe juste, au-dessus de 200.00, et multiple de 20 centimes pour que
  // le net (65 %) tombe au centime (relecture du 01.12.2026).
  let unites = entier(h, 10, 40);
  const brutDe = (u: number) => (u * 360000 * taux * jours) / 36000;
  while (brutDe(unites) <= 20000 || brutDe(unites) % 20 !== 0) unites += 1;
  const capital = unites * 360000;
  const brut = Math.round((capital * taux * jours) / 36000);
  const net = (brut * 65) / 100;
  return {
    format: 'calcul',
    sujet: 'Intérêts et impôt anticipé',
    enonce: [`Un capital placé à ${fr(taux)} % pendant ${jours} jours a rapporté un intérêt net de ${m(net)}, après déduction de l’impôt anticipé de 35 %.`, 'Calculez l’intérêt brut, puis le capital placé.'],
    champs: [chf('Intérêt brut', brut), chf('Capital placé', capital, 100)],
    explication: [formule, `Brut = ${m(net)} × 100 ÷ 65 = ${m(brut)}.`, `C = I × 36 000 ÷ (t × j) = ${m(brut)} × 36 000 ÷ (${fr(taux)} × ${jours}) = ${m(capital)}.`],
  };
}

// ---------- MP, semestre 2 : devises, calcul des prix, amortissements ----------

/** Conversion de monnaies étrangères avec un tableau de cotations (billets et devises, achat et vente). */
function devises(h: Hasard): QuestionCalcul {
  const monnaies = [
    { code: 'EUR', base: 0.94 },
    { code: 'USD', base: 0.88 },
    { code: 'GBP', base: 1.1 },
  ];
  const cot = monnaies.map((x) => {
    const milieu = x.base + (entier(h, -20, 20) / 1000);
    return { code: x.code, da: milieu - 0.008, dv: milieu + 0.008, ba: milieu - 0.03, bv: milieu + 0.03 };
  });
  const c = tirer(h, cot);
  const montant = entier(h, 5, 120) * 10000;
  const cas = tirer(h, [
    { texte: `L'entreprise paie par virement une facture de ${c.code} ${m(montant)} à un fournisseur étranger.`, cours: c.dv, nom: 'devises, vente' },
    { texte: `Un client étranger verse ${c.code} ${m(montant)} sur le compte bancaire de l'entreprise.`, cours: c.da, nom: 'devises, achat' },
    { texte: `Le patron achète au guichet ${c.code} ${m(montant)} en billets pour un voyage d'affaires.`, cours: c.bv, nom: 'billets, vente' },
    { texte: `Au retour, l'entreprise revend à la banque ${c.code} ${m(montant)} en billets.`, cours: c.ba, nom: 'billets, achat' },
  ]);
  const chfMontant = Math.round((montant * Math.round(cas.cours * 10000)) / 10000);
  const f4 = (x: number) => x.toFixed(4).replace('.', ',');
  return {
    format: 'calcul',
    sujet: 'Monnaies étrangères',
    enonce: [cas.texte, 'Quel montant en CHF est comptabilisé ? Utilisez le cours qui convient du tableau (pour 1 unité).'],
    tableau: { entetes: ['Monnaie', 'Devises achat', 'Devises vente', 'Billets achat', 'Billets vente'], lignes: cot.map((x) => [x.code, f4(x.da), f4(x.dv), f4(x.ba), f4(x.bv)]) },
    champs: [chf('Montant en CHF', chfMontant)],
    explication: [
      'Virement : cours des devises ; espèces : cours des billets. La banque vend quand l’entreprise a besoin de la monnaie étrangère, elle achète quand l’entreprise la lui remet.',
      `Ici : cours ${cas.nom} = ${f4(cas.cours)} ; ${m(montant)} × ${f4(cas.cours)} = CHF ${m(chfMontant)}.`,
    ],
  };
}

/** Calcul des prix à rebours : du prix de vente brut au prix d'achat brut (chaque étape arrondie au centime). */
function prixInverse(h: Hasard): QuestionCalcul {
  const pvb = entier(h, 200, 2000) * 100;
  const ra = tirer(h, [0, 5, 10]);
  const ea = tirer(h, [0, 2, 3]);
  const bn = tirer(h, [10, 15, 20, 25]);
  const fg = tirer(h, [20, 25, 30, 40]);
  const fa = entier(h, 1, 8) * 500;
  const eo = tirer(h, [0, 2]);
  const ro = tirer(h, [10, 20, 25]);
  const pvc = Math.round((pvb * (100 - ra)) / 100);
  const pvn = Math.round((pvc * (100 - ea)) / 100);
  const pr = Math.round((pvn * 100) / (100 + bn));
  const pra = Math.round((pr * 100) / (100 + fg));
  const pan = pra - fa;
  const pac = Math.round((pan * 100) / (100 - eo));
  const pab = Math.round((pac * 100) / (100 - ro));
  return {
    format: 'calcul',
    sujet: 'Calcul des prix à rebours',
    enonce: [
      `Le prix de vente brut (PVB) d'un article est de ${m(pvb)}. Retrouvez le prix d'achat brut (PAB), en arrondissant chaque étape au centime.`,
      `Rabais accordé ${ra} % du PVB ; escompte accordé ${ea} % du PVC ; bénéfice net ${bn} % du PR ; frais généraux ${fg} % du PRA ; frais d'achat ${m(fa)} ; escompte obtenu ${eo} % du PAC ; rabais obtenu ${ro} % du PAB.`,
    ],
    champs: [chf('PVC', pvc), chf('PVN', pvn), chf('PR', pr), chf('PRA', pra), chf('PAN', pan), chf('PAC', pac), chf('PAB', pab)],
    explication: [
      `PVC = PVB × (100 − ${ra}) % = ${m(pvc)} ; PVN = PVC × (100 − ${ea}) % = ${m(pvn)}.`,
      `PR = PVN ÷ (100 + ${bn}) % = ${m(pr)} ; PRA = PR ÷ (100 + ${fg}) % = ${m(pra)}.`,
      `PAN = PRA − frais d'achat = ${m(pan)} ; PAC = PAN ÷ (100 − ${eo}) % = ${m(pac)} ; PAB = PAC ÷ (100 − ${ro}) % = ${m(pab)}.`,
    ],
  };
}

/** Amortissement linéaire, valeur comptable et résultat de la cession d'une immobilisation. */
function cession(h: Hasard): QuestionCalcul {
  const va = entier(h, 20, 120) * 100000;
  const taux = tirer(h, [10, 12.5, 20, 25]);
  const annees = entier(h, 1, Math.min(3, Math.floor(100 / taux) - 1));
  const cumul = Math.round((va * taux * annees) / 100);
  const vc = va - cumul;
  const prix = Math.round((vc * entier(h, 70, 130)) / 100 / 10000) * 10000;
  return {
    format: 'calcul',
    sujet: "Cession d'une immobilisation",
    enonce: [
      `Une machine acquise ${m(va)} est amortie de ${fr(taux)} % par an de la valeur d'acquisition (amortissement linéaire) depuis ${annees} an${annees > 1 ? 's' : ''}.`,
      `Elle est vendue ${m(prix)} au début de l'exercice suivant.`,
    ],
    champs: [chf('Amortissements cumulés', cumul), chf('Valeur comptable au moment de la vente', vc), chf('Résultat de la cession (bénéfice, ou perte avec un signe moins)', prix - vc)],
    explication: [
      `Amortissements cumulés = ${m(va)} × ${fr(taux)} % × ${annees} = ${m(cumul)} ; valeur comptable = ${m(va)} − ${m(cumul)} = ${m(vc)}.`,
      `Résultat = prix de vente − valeur comptable = ${m(prix)} − ${m(vc)} = ${m(prix - vc)} (${prix >= vc ? 'bénéfice' : 'perte'} de cession).`,
    ],
  };
}

/** Amortissement dégressif et passage de la méthode directe à la méthode indirecte. */
function changementMethode(h: Hasard): QuestionCalcul {
  const va = entier(h, 20, 90) * 100000;
  const taux = tirer(h, [20, 25, 30, 40]);
  const a1 = Math.round((va * taux) / 100);
  const a2 = Math.round(((va - a1) * taux) / 100);
  const vc = va - a1 - a2;
  return {
    format: 'calcul',
    sujet: "Changement de méthode d'amortissement",
    enonce: [
      `Un véhicule acquis ${m(va)} a été amorti deux ans de suite selon la méthode indirecte, dégressive, ${taux} % de la valeur comptable.`,
      "Au début de la 3e année, l'entreprise passe à la méthode directe : le compte du véhicule doit montrer la valeur comptable, et le fonds d'amortissements cumulés est soldé.",
    ],
    // Sens du manuel F&C (vol. 2, ch. 23, § 7.2) : de la méthode indirecte à la méthode directe (décision de
    // l'enseignant du 28.11.2026, relecture guidée, lot 3).
    champs: [chf('Amortissement de la 1re année', a1), chf('Amortissement de la 2e année', a2), chf('Valeur comptable au début de la 3e année', vc), chf('Montant viré du fonds d’amortissements cumulés au compte du véhicule', a1 + a2)],
    explication: [
      `1re année : ${m(va)} × ${taux} % = ${m(a1)} ; 2e année : (${m(va)} − ${m(a1)}) × ${taux} % = ${m(a2)}.`,
      `Valeur comptable = ${m(vc)}. Pour passer à la méthode directe, on solde le fonds d'amortissements cumulés (${m(a1 + a2)}) : FAC s/véhicules au débit, Véhicules au crédit. Le compte du véhicule montre alors la valeur comptable.`,
    ],
  };
}

// ---------- MP, semestre 4 : SA, titres, immeubles ----------

/** Perte de capital et surendettement (art. 725a et 725b CO révisés). */
function perteCapital(h: Hasard): QuestionCalcul {
  const capital = entier(h, 10, 50) * 1000000;
  const reserves = Math.round((capital * entier(h, 5, 20)) / 100);
  const dettes = entier(h, 50, 300) * 1000000;
  const cas = entier(h, 0, 2);
  const seuil = (capital + reserves) / 2;
  const fp = cas === 0 ? seuil + entier(h, 1, 10) * 1000000 : cas === 1 ? Math.round(seuil * entier(h, 10, 90) / 100) : -entier(h, 1, 20) * 1000000;
  const actifs = dettes + fp;
  const situation = fp < 0 ? 2 : fp < seuil ? 1 : 0;
  return {
    format: 'calcul',
    sujet: 'Perte de capital et surendettement',
    enonce: [
      `Bilan d'une SA : actifs ${m(actifs)}, dettes (capitaux étrangers) ${m(dettes)}.`,
      `Capital-actions ${m(capital)} ; réserves légales issues du capital et du bénéfice ${m(reserves)}.`,
    ],
    champs: [
      chf('Fonds propres (actifs − dettes)', fp),
      chf('Moitié du capital-actions et des réserves légales', seuil),
      // « La plus grave » : une société surendettée est aussi en perte de capital (relecture guidée du 28.11.2026).
      { libelle: 'Situation la plus grave de la société', type: 'choix', attendu: situation, choix: ['Pas de perte de capital', 'Perte de capital (art. 725a CO)', 'Surendettement (art. 725b CO)'] },
    ],
    explication: [
      `Fonds propres = ${m(actifs)} − ${m(dettes)} = ${m(fp)} ; moitié = (${m(capital)} + ${m(reserves)}) ÷ 2 = ${m(seuil)}.`,
      'Perte de capital : les actifs, déduction faite des dettes, ne couvrent plus la moitié du capital-actions et des réserves légales. Surendettement : les dettes ne sont plus couvertes par les actifs.',
      ...(fp >= 0 && fp < capital + reserves && situation === 0
        ? [`Les fonds propres (${m(fp)}) sont inférieurs au capital-actions et aux réserves légales (${m(capital + reserves)}), mais ils en couvrent encore la moitié : ce n'est pas une perte de capital au sens de l'art. 725a CO.`]
        : []),
      ...(situation === 2 ? ['Une société surendettée est aussi en perte de capital ; le surendettement est la situation la plus grave.'] : []),
    ],
  };
}

/** Bordereau d'achat d'obligations : prix, intérêt couru (30/360), courtage et droit de timbre. */
function bordereau(h: Hasard): QuestionCalcul {
  const nominal = entier(h, 1, 20) * 1000000;
  const cours = entier(h, 950, 1050) / 10;
  const taux = tirer(h, [1.5, 2, 2.25, 2.5, 3]);
  const jours = entier(h, 1, 11) * 30;
  const courtage = tirer(h, [0.5, 0.6, 0.8, 1]);
  // Droit de timbre de négociation sur titres suisses : 1,5 pour mille, dont la moitié à la charge du client.
  const timbre = 0.075;
  const prix = Math.round((nominal * cours) / 100);
  const ic = Math.round((nominal * taux * jours) / 36000);
  const fc = Math.round((prix * courtage) / 100);
  const ft = Math.round((prix * timbre) / 100);
  return {
    format: 'calcul',
    sujet: "Bordereau d'achat d'obligations",
    enonce: [
      `Achat d'obligations ${fr(taux, 2)} %, valeur nominale ${m(nominal)}, au cours de ${fr(cours)} %.`,
      `Dernier coupon payé il y a ${jours} jours (intérêt couru 30/360). Courtage ${fr(courtage, 1)} % et droit de timbre ${fr(timbre, 3)} % du prix (sans l’intérêt couru).`,
    ],
    champs: [chf('Prix (valeur cotée)', prix), chf('Intérêt couru', ic), chf('Courtage', fc), chf('Droit de timbre', ft), chf('Montant débité', prix + ic + fc + ft)],
    explication: [
      `Prix = ${m(nominal)} × ${fr(cours)} % = ${m(prix)} ; intérêt couru = ${m(nominal)} × ${fr(taux, 2)} × ${jours} ÷ 36 000 = ${m(ic)}.`,
      `Courtage = ${m(prix)} × ${fr(courtage, 1)} % = ${m(fc)} ; timbre = ${m(prix)} × ${fr(timbre, 3)} % = ${m(ft)} ; total = ${m(prix + ic + fc + ft)}.`,
    ],
  };
}

/** Rendements : action, obligation (formule générale) et immeuble (brut et net). */
function rendements(h: Hasard): QuestionCalcul {
  const cas = entier(h, 0, 2);
  if (cas === 0) {
    const prix = entier(h, 50, 400) * 100;
    const div = Math.round((prix * entier(h, 15, 50)) / 1000);
    const vente = Math.round((prix * entier(h, 90, 120)) / 100);
    const r = ((div + vente - prix) / prix) * 100;
    return { format: 'calcul', sujet: 'Rendement d’une action', enonce: [`Action achetée ${m(prix)}, dividende brut ${m(div)}, revendue un an plus tard ${m(vente)}.`, 'Calculez le rendement de l’année.'], champs: [pc2('Rendement', r)], explication: ['Rendement = (dividende + gain ou − perte de cours) ÷ prix d’achat × 100.', `(${m(div)} + ${m(vente - prix)}) ÷ ${m(prix)} × 100 = ${fr(r, 2)} %.`] };
  }
  if (cas === 1) {
    const cours = entier(h, 92, 108);
    const taux = tirer(h, [1.5, 2, 2.5, 3, 3.5]);
    const annees = entier(h, 2, 8);
    const r = ((taux + (100 - cours) / annees) / cours) * 100;
    return { format: 'calcul', sujet: 'Rendement d’une obligation', enonce: [`Obligation ${fr(taux)} %, achetée au cours de ${cours} %, remboursée à 100 % dans ${annees} ans.`, 'Calculez le rendement annuel (formule générale).'], champs: [pc2('Rendement', r)], explication: ['Rendement = (intérêt annuel ± différence de remboursement ÷ années) ÷ cours d’achat × 100.', `(${fr(taux)} + (100 − ${cours}) ÷ ${annees}) ÷ ${cours} × 100 = ${fr(r, 2)} %.`] };
  }
  const prix = entier(h, 8, 30) * 10000000;
  const fp = Math.round((prix * entier(h, 20, 40)) / 100);
  const loyers = Math.round((prix * entier(h, 45, 65)) / 1000);
  const charges = Math.round((loyers * entier(h, 15, 30)) / 100);
  const hypo = prix - fp;
  const interets = Math.round((hypo * tirer(h, [15, 18, 20, 25])) / 1000);
  const brut = (loyers / prix) * 100;
  const net = ((loyers - charges - interets) / fp) * 100;
  return {
    format: 'calcul',
    sujet: 'Rendement d’un immeuble',
    enonce: [`Immeuble acheté ${m(prix)}, financé par ${m(fp)} de fonds propres et ${m(hypo)} d'hypothèque.`, `Loyers annuels ${m(loyers)}, charges d'entretien et d'exploitation ${m(charges)}, intérêts hypothécaires ${m(interets)}.`],
    champs: [pc2('Rendement brut (loyers ÷ prix)', brut), pc2('Rendement net des fonds propres', net)],
    explication: [`Rendement brut = ${m(loyers)} ÷ ${m(prix)} × 100 = ${fr(brut, 2)} %.`, `Rendement net = (loyers − charges − intérêts) ÷ fonds propres × 100 = ${m(loyers - charges - interets)} ÷ ${m(fp)} × 100 = ${fr(net, 2)} %.`],
  };
}

// ---------- MP, semestres 5 et 6 : point mort, flux, comptabilité analytique, normes ----------

/** Point mort en CHF et en date (marge contributive = marge brute, seul le PRAMV est variable) ; rotation du stock. */
function pointMort(h: Hasard): QuestionCalcul {
  const ca = entier(h, 50, 300) * 1000000;
  const tauxMb = entier(h, 25, 45);
  const mb = Math.round((ca * tauxMb) / 100);
  const cf = Math.round((mb * entier(h, 50, 90)) / 100);
  const seuil = Math.round((cf * 100) / tauxMb);
  const jour = Math.ceil((seuil / ca) * 360);
  const prmv = ca - mb;
  const stockMoyen = Math.round(prmv / tirer(h, [4, 5, 6, 8]));
  const rotation = prmv / stockMoyen;
  return {
    format: 'calcul',
    sujet: 'Point mort et rotation des stocks',
    enonce: [
      `Chiffre d'affaires annuel ${m(ca)}, marge brute ${m(mb)} (${tauxMb} % du CA), charges fixes ${m(cf)}.`,
      `Stock moyen de marchandises ${m(stockMoyen)}. Par simplification, la marge contributive est égale à la marge brute.`,
    ],
    champs: [
      chf("Chiffre d'affaires au point mort", seuil, 100),
      nb('Jour de l’année où le point mort est atteint (année de 360 jours, arrondi au jour supérieur)', jour, 1),
      // Vocabulaire et arrondi du manuel (E&S vol. 5, ch. 44) : cadence de rotation, durée moyenne de stationnement au centième.
      nb('Cadence de rotation des stocks (PRAMV ÷ stock moyen)', Math.round(rotation * 100) / 100, 0.01),
      nb('Durée moyenne de stationnement en jours (360 ÷ cadence, au centième)', Math.round((360 / rotation) * 100) / 100, 1),
    ],
    explication: [
      `CA au point mort = charges fixes ÷ taux de marge = ${m(cf)} ÷ ${tauxMb} % = ${m(seuil)}.`,
      `Date = ${m(seuil)} ÷ ${m(ca)} × 360 = ${fr((seuil / ca) * 360, 1)}, soit le ${jour}e jour.`,
      `PRAMV = CA − marge brute = ${m(prmv)} ; cadence de rotation = ${m(prmv)} ÷ ${m(stockMoyen)} = ${fr(rotation, 2)} ; durée moyenne de stationnement = 360 ÷ ${fr(rotation, 2)} = ${fr(360 / rotation, 2)} jours.`,
    ],
  };
}

/** Cash-flow d'exploitation par la méthode directe et free cash-flow. */
function fluxDirect(h: Hasard): QuestionCalcul {
  const enc = entier(h, 300, 900) * 100000;
  const four = Math.round((enc * entier(h, 40, 55)) / 100 / 100000) * 100000;
  const pers = Math.round((enc * entier(h, 15, 25)) / 100 / 100000) * 100000;
  const autres = Math.round((enc * entier(h, 5, 12)) / 100 / 100000) * 100000;
  const invest = entier(h, 10, 120) * 100000;
  const cessions = entier(h, 0, 20) * 100000;
  const cf = enc - four - pers - autres;
  return {
    format: 'calcul',
    sujet: 'Flux de trésorerie, méthode directe',
    enonce: ['Calculez le cash-flow d’exploitation par la méthode directe, puis le free cash-flow.'],
    tableau: {
      entetes: ['Flux de l’exercice', 'Montant'],
      lignes: [['Encaissements des clients', m(enc)], ['Paiements aux fournisseurs', m(four)], ['Paiements au personnel', m(pers)], ['Autres paiements d’exploitation', m(autres)], ['Investissements payés', m(invest)], ['Ventes d’immobilisations encaissées', m(cessions)]],
    },
    champs: [chf("Cash-flow d'exploitation", cf), chf('Free cash-flow', cf - invest + cessions)],
    explication: [
      `Cash-flow d'exploitation = encaissements − paiements d'exploitation = ${m(enc)} − ${m(four)} − ${m(pers)} − ${m(autres)} = ${m(cf)}.`,
      `Free cash-flow = cash-flow d'exploitation − investissements + désinvestissements = ${m(cf)} − ${m(invest)} + ${m(cessions)} = ${m(cf - invest + cessions)}.`,
    ],
  };
}

/** Comptabilité analytique : feuille de répartition avec centre auxiliaire, coût d'unité d'œuvre, prix de revient. */
function analytique(h: Hasard): QuestionCalcul {
  const indirect = { batiment: entier(h, 20, 60) * 100000, production: entier(h, 150, 400) * 100000, admin: entier(h, 60, 200) * 100000 };
  const cleProd = tirer(h, [60, 70, 75, 80]);
  const totalProd = indirect.production + Math.round((indirect.batiment * cleProd) / 100);
  const totalAdmin = indirect.admin + indirect.batiment - Math.round((indirect.batiment * cleProd) / 100);
  const heures = entier(h, 20, 60) * 100;
  const coutHeure = Math.round(totalProd / heures);
  const matieres = entier(h, 20, 90) * 10000;
  const salaires = entier(h, 10, 40) * 10000;
  const h1 = entier(h, 5, 40);
  const coutProduction = matieres + salaires + h1 * coutHeure;
  const baseAdmin = entier(h, 1500, 4000) * 100000;
  const tauxAdmin = Math.round((totalAdmin / baseAdmin) * 1000) / 10;
  const admin = Math.round((coutProduction * tauxAdmin) / 100);
  return {
    format: 'calcul',
    sujet: 'Comptabilité analytique',
    enonce: [
      `Feuille de répartition. Centre auxiliaire Bâtiment ${m(indirect.batiment)}, à répartir ${cleProd} % sur la production et ${100 - cleProd} % sur l'administration et la vente (répartition secondaire).`,
      `Charges primaires : Production ${m(indirect.production)}, Administration et vente ${m(indirect.admin)}.`,
      `Unité d'œuvre de la production : ${n(heures)} heures-machine. Les frais d'administration et de vente sont imputés en % du coût de production, sur une base de ${m(baseAdmin)}.`,
      `Commande : matières ${m(matieres)}, salaires directs ${m(salaires)}, ${h1} heures-machine.`,
      "Arrondissez le coût d'une heure-machine au centime et le taux d'administration au dixième de pour cent.",
    ],
    // Un élève qui garde le coût horaire ou le taux sans arrondi a aussi juste (relecture guidée du 28.11.2026, lot 3) :
    // l'écart dû à l'arrondi (au plus 0,5 centime par heure ; 0,05 point du taux) est admis en plus de la tolérance.
    champs: [
      chf('Total du centre Production après répartition secondaire', totalProd),
      chf("Coût d'une heure-machine (arrondi au centime)", coutHeure, 1),
      chf('Coût de production de la commande', coutProduction, 5 + Math.ceil(h1 / 2)),
      pc("Taux des frais d'administration et de vente (arrondi au dixième)", tauxAdmin),
      chf(
        'Prix de revient complet de la commande',
        coutProduction + admin,
        100 + Math.ceil(h1 / 2 * (1 + tauxAdmin / 100)) + Math.ceil(coutProduction * 0.0005),
      ),
    ],
    explication: [
      `Production = ${m(indirect.production)} + ${cleProd} % de ${m(indirect.batiment)} = ${m(totalProd)} ; Administration et vente = ${m(totalAdmin)}.`,
      `Coût d'une heure-machine = ${m(totalProd)} ÷ ${n(heures)} = ${m(coutHeure)}.`,
      `Coût de production = ${m(matieres)} + ${m(salaires)} + ${h1} × ${m(coutHeure)} = ${m(coutProduction)}.`,
      `Taux d'administration = ${m(totalAdmin)} ÷ ${m(baseAdmin)} × 100 = ${fr(tauxAdmin)} % ; prix de revient = ${m(coutProduction)} + ${fr(tauxAdmin)} % = ${m(coutProduction + admin)}.`,
    ],
  };
}

const QUESTIONS_NORMES: Omit<QuestionQcm, 'format' | 'sujet'>[] = [
  { question: 'Quelles normes de présentation des comptes sont élaborées en Suisse, notamment pour les PME et les groupes non cotés à l’étranger ?', choix: ['Swiss GAAP RPC', 'IFRS', 'US GAAP'], reponse: 0, explication: 'Les Swiss GAAP RPC sont les recommandations suisses relatives à la présentation des comptes.' },
  { question: 'Quelles normes internationales sont publiées par l’IASB et utilisées par de nombreux groupes cotés en bourse ?', choix: ['Swiss GAAP RPC', 'IFRS', 'US GAAP'], reponse: 1, explication: 'Les IFRS (International Financial Reporting Standards) sont publiées par l’IASB.' },
  { question: 'Quelles normes s’appliquent aux sociétés cotées aux États-Unis ?', choix: ['Swiss GAAP RPC', 'IFRS', 'US GAAP'], reponse: 2, explication: 'Les US GAAP sont les normes comptables des États-Unis.' },
  { question: 'Lors de la consolidation, que fait-on des créances et des dettes entre deux sociétés du même groupe ?', choix: ['On les additionne', 'On les élimine', 'On les reporte en hors bilan'], reponse: 1, explication: 'Les opérations internes au groupe sont éliminées : le groupe ne peut pas avoir une dette envers lui-même.' },
  { question: 'Dans les comptes consolidés, la participation de la société mère dans une filiale est remplacée par…', choix: ['les actifs et les dettes de la filiale', 'le bénéfice de la filiale', 'le capital-actions de la filiale'], reponse: 0, explication: 'La participation est éliminée contre les fonds propres de la filiale ; ses actifs et ses dettes sont repris.' },
  { question: 'Pourquoi les normes comme les Swiss GAAP RPC ou les IFRS limitent-elles les réserves latentes ?', choix: ['Pour donner une image fidèle (true and fair view)', 'Pour réduire les impôts', 'Pour augmenter le bénéfice'], reponse: 0, explication: 'Ces normes visent une image fidèle de la situation financière, ce que les réserves latentes faussent.' },
];

/** Choix présentés dans un ordre tiré au hasard : la bonne réponse n'est plus souvent la première (second audit). */
function normes(h: Hasard): QuestionQcm {
  const q = tirer(h, QUESTIONS_NORMES);
  const ordre = melanger(h, q.choix.map((_, i) => i));
  return { format: 'qcm', sujet: 'Comptes de groupe et normes', ...q, choix: ordre.map((i) => q.choix[i]!), reponse: ordre.indexOf(q.reponse) };
}

// ---------- 2ème CFC : les calculs des écritures de clôture (second audit, 26.11.2026, à relire) ----------
const frT = (x: number) => (Number.isInteger(x) ? String(x) : fr(x));
// Règles du cours (CLAUDE.md) : TVA arrondie aux 5 centimes ; amortissement constant sur la valeur d'acquisition,
// dégressif sur la valeur comptable, au prorata des mois d'utilisation la première année ; ducroire ajusté par la
// différence avec le ducroire existant ; retenues de salaire = base × taux donné, arrondies aux 5 centimes.

/** TVA d'une facture (hors taxe vers TTC) ou TVA comprise dans un prix TTC. */
function tvaCalcul(h: Hasard): QuestionCalcul {
  const taux = tirer(h, [81, 81, 26]);
  const tx = `${(taux / 10).toFixed(1).replace('.', ',')} %`;
  if (h() < 0.5) {
    const ht = entier(h, 40, 900) * 1000 + entier(h, 0, 19) * 5;
    const tva = tvaSurHT(ht, taux);
    return {
      format: 'calcul',
      sujet: 'TVA',
      enonce: [`Facture de ${m(ht)} hors taxe, TVA ${tx}.`, 'Calculez la TVA (arrondie aux 5 centimes) et le total TTC.'],
      champs: [chf('TVA', tva), chf('Total TTC', ht + tva)],
      explication: [`TVA = ${m(ht)} × ${tx} = ${m(tva)}, arrondie aux 5 centimes.`, `TTC = ${m(ht)} + ${m(tva)} = ${m(ht + tva)}.`],
    };
  }
  const ttc = entier(h, 40, 900) * 1000 + entier(h, 0, 19) * 5;
  const tva = tvaSurTTC(ttc, taux);
  const base = 100 + taux / 10;
  return {
    format: 'calcul',
    sujet: 'TVA',
    enonce: [`Ticket de ${m(ttc)}, TVA ${tx} comprise.`, 'Calculez la TVA comprise (arrondie aux 5 centimes) et le montant hors taxe.'],
    champs: [chf('TVA comprise', tva), chf('Montant hors taxe', ttc - tva)],
    explication: [
      `TVA comprise = ${m(ttc)} × ${fr(taux / 10)} ÷ ${fr(base)} = ${m(tva)}, arrondie aux 5 centimes.`,
      `Hors taxe = ${m(ttc)} − ${m(tva)} = ${m(ttc - tva)}.`,
    ],
  };
}

/** Amortissement de l'année : constant sur la valeur d'acquisition ou dégressif sur la valeur comptable. */
function amortissementCalcul(h: Hasard): QuestionCalcul {
  const bien = tirer(h, ['un véhicule', 'une machine', 'du mobilier', 'une installation']);
  const acquisition = entier(h, 12, 90) * 100000;
  const degressif = h() < 0.5;
  const taux = degressif ? tirer(h, [20, 25, 30, 40]) : tirer(h, [10, 12.5, 20, 25]);
  if (!degressif) {
    const mois = tirer(h, [12, 12, 9, 6, 4]);
    const annuel = Math.round((acquisition * taux) / 100);
    const amort = Math.round((annuel * mois) / 12);
    return {
      format: 'calcul',
      sujet: 'Amortissements',
      enonce: [
        `${bien[0]!.toUpperCase()}${bien.slice(1)} acheté${bien.startsWith('une') ? 'e' : ''} ${m(acquisition)}, amortissement constant de ${frT(taux)} % par an sur la valeur d'acquisition.`,
        mois === 12 ? "Utilisé toute l'année." : `Mis en service il y a ${mois} mois au 31.12 : prorata de ${mois} mois.`,
        "Calculez l'amortissement de l'année et la valeur comptable au 31.12.",
      ],
      champs: [chf("Amortissement de l'année", amort), chf('Valeur comptable au 31.12', acquisition - amort)],
      explication: [
        `Amortissement annuel = ${m(acquisition)} × ${frT(taux)} % = ${m(annuel)}.`,
        ...(mois === 12 ? [] : [`Prorata : ${m(annuel)} × ${mois} ÷ 12 = ${m(amort)}.`]),
        `Valeur comptable = ${m(acquisition)} − ${m(amort)} = ${m(acquisition - amort)}.`,
      ],
    };
  }
  const vc = Math.round((acquisition * entier(h, 40, 90)) / 100 / 1000) * 1000;
  const amort = Math.round((vc * taux) / 100);
  return {
    format: 'calcul',
    sujet: 'Amortissements',
    enonce: [
      `${bien[0]!.toUpperCase()}${bien.slice(1)} acheté${bien.startsWith('une') ? 'e' : ''} ${m(acquisition)}, valeur comptable au 01.01 : ${m(vc)}.`,
      `Amortissement dégressif de ${frT(taux)} % par an sur la valeur comptable, utilisé toute l'année.`,
      "Calculez l'amortissement de l'année et la valeur comptable au 31.12.",
    ],
    champs: [chf("Amortissement de l'année", amort), chf('Valeur comptable au 31.12', vc - amort)],
    explication: [
      `Dégressif : le taux s'applique à la valeur comptable, pas à la valeur d'acquisition. ${m(vc)} × ${frT(taux)} % = ${m(amort)}.`,
      `Valeur comptable = ${m(vc)} − ${m(amort)} = ${m(vc - amort)}.`,
    ],
  };
}

/**
 * Tableau d'amortissement sur trois exercices (idée de l'exercice ec8c31 du cours de 2ème CFC, 01.12.2026 ; énoncé et
 * corrigé non disponibles) : constant sur la valeur d'acquisition ou dégressif sur la valeur comptable, au prorata des
 * mois la première année. Montants au centime.
 */
export function tableauAmortissement(acquisition: Centimes, taux: number, degressif: boolean, mois: number, annees = 3): Centimes[] {
  const amorts: Centimes[] = [];
  let vc = acquisition;
  for (let i = 0; i < annees; i++) {
    const a = Math.round(((degressif ? vc : acquisition) * taux) / 100 * (i === 0 ? mois / 12 : 1));
    amorts.push(a);
    vc -= a;
  }
  return amorts;
}
/** Ducroire nécessaire : 5 % des créances sur les clients suisses, 10 % sur les clients étrangers facturés en francs. */
export const ducroireNecessaire = (suisses: Centimes, etrangers: Centimes): Centimes => Math.round((suisses * 5) / 100) + Math.round((etrangers * 10) / 100);

function amortissementTableau(h: Hasard): QuestionCalcul {
  const [bien, e] = tirer(h, [['Un véhicule de livraison', ''], ['Une machine', 'e'], ['Un équipement de magasin', ''], ['Une installation', 'e']] as const);
  const degressif = h() < 0.5;
  const acquisition = entier(h, 16, 90) * 200000;
  const taux = degressif ? tirer(h, [20, 25, 30, 40]) : tirer(h, [10, 12.5, 20, 25]);
  const moisDebut = tirer(h, [1, 1, 4, 7, 10]);
  const mois = 13 - moisDebut;
  const annee = entier(h, 2024, 2027);
  const amorts = tableauAmortissement(acquisition, taux, degressif, mois);
  const vc = acquisition - amorts.reduce((x, y) => x + y, 0);
  const debut = `01.${String(moisDebut).padStart(2, '0')}.${annee}`;
  const methode = degressif ? 'dégressif, sur la valeur comptable' : "constant, sur la valeur d'acquisition";
  let v = acquisition;
  const explication = [
    mois === 12 ? 'Première année entière : pas de prorata.' : `Première année : mise en service le ${debut}, ${mois} mois d'utilisation jusqu'au 31.12 (prorata ${mois}/12).`,
    ...amorts.map((a, i) => {
      const base = degressif ? v : acquisition;
      const s = `${annee + i} : ${m(base)} × ${frT(taux)} %${i === 0 && mois !== 12 ? ` × ${mois} ÷ 12` : ''} = ${m(a)} ; valeur comptable ${m(v)} − ${m(a)} = ${m(v - a)}.`;
      v -= a;
      return s;
    }),
    degressif ? "Dégressif : chaque année, le taux s'applique à la nouvelle valeur comptable ; l'amortissement diminue." : "Constant : dès la deuxième année, l'amortissement est le même chaque année.",
  ];
  return {
    format: 'calcul',
    sujet: "Tableau d'amortissement",
    enonce: [
      `${bien}, acquis${e} pour ${m(acquisition)}, est mis${e} en service le ${debut}. L'exercice se termine le 31 décembre.`,
      `Amortissement ${methode}, de ${frT(taux)} % par an.`,
      `Complétez le tableau des trois premiers exercices (au centime).`,
    ],
    champs: [
      chf(`Amortissement ${annee}`, amorts[0]!),
      chf(`Amortissement ${annee + 1}`, amorts[1]!),
      chf(`Amortissement ${annee + 2}`, amorts[2]!),
      chf(`Valeur comptable au 31.12.${annee + 2}`, vc),
    ],
    explication,
  };
}

/** Ajustement du ducroire au 31.12 : ducroire nécessaire moins ducroire existant. */
function ducroireCalcul(h: Hasard): QuestionCalcul {
  // Deux taux une fois sur trois : 5 % sur les clients suisses, 10 % sur les clients étrangers facturés en francs
  // (taux admis par le fisc, manuel E&S 2022, vol. 3, ch. 24, § 1.3 ; ajouté le 01.12.2026).
  const creances = entier(h, 30, 250) * 100000;
  const etrangers = h() < 1 / 3 ? entier(h, 5, 60) * 100000 : 0;
  const taux = 5;
  const necessaire = ducroireNecessaire(creances, etrangers);
  let ancien = Math.round((entier(h, 20, 150) * 100000 * taux) / 100);
  if (ancien === necessaire) ancien += 50000;
  const ecart = necessaire - ancien;
  const SENS = ['Augmentation : Pertes sur créances au débit, Ducroire au crédit', 'Diminution : Ducroire au débit, Pertes sur créances au crédit'];
  return {
    format: 'calcul',
    sujet: 'Ducroire',
    enonce: [
      etrangers
        ? `Créances clients au 31.12 : ${m(creances)} sur des clients suisses (ducroire de 5 %) et ${m(etrangers)} sur des clients étrangers, facturés en francs (ducroire de 10 %).`
        : `Créances clients au 31.12 : ${m(creances)}. Ducroire de ${taux} % des créances clients.`,
      `Ducroire existant (au bilan d'ouverture) : ${m(ancien)}.`,
      "Calculez le ducroire nécessaire et l'ajustement à comptabiliser.",
    ],
    champs: [chf('Ducroire nécessaire', necessaire), chf('Ajustement', Math.abs(ecart)), { libelle: "Sens de l'ajustement", type: 'choix', attendu: ecart > 0 ? 0 : 1, choix: SENS }],
    explication: [
      etrangers
        ? `Ducroire nécessaire = ${m(creances)} × 5 % + ${m(etrangers)} × 10 % = ${m((creances * 5) / 100)} + ${m((etrangers * 10) / 100)} = ${m(necessaire)}.`
        : `Ducroire nécessaire = ${m(creances)} × ${taux} % = ${m(necessaire)}.`,
      `Ajustement = ${m(necessaire)} − ${m(ancien)} = ${m(ecart)} : ${ecart > 0 ? 'le ducroire augmente' : 'le ducroire diminue'} de ${m(Math.abs(ecart))}.`,
      'On ne passe que la différence avec le ducroire existant.',
    ],
  };
}

const MOIS_NOMS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const CAS_TRANSITOIRES = [
  "Charge payée d'avance (actif transitoire)",
  'Produit à recevoir (actif transitoire)',
  'Charge à payer (passif transitoire)',
  "Produit reçu d'avance (passif transitoire)",
];

/**
 * Transitoires : reconnaître le cas, compter les mois à régulariser et calculer le montant, d'après l'aide de
 * l'enseignant (cours de 2ème CFC, ch. 23, reprise le 30.11.2026) : payé ou reçu d'avance, on compte les mois de
 * l'exercice suivant à partir du 31.12 ; à payer ou à recevoir, les mois de l'exercice jusqu'au 31.12.
 */
function transitoireCalcul(h: Hasard): QuestionCalcul {
  const cas = entier(h, 0, 3);
  const taux = tirer(h, [2, 2.5, 3, 3.5, 4]);
  let enonce: string;
  let mois: number;
  let montant: number;
  let calcul: string;
  if (cas === 0) {
    const debut = entier(h, 2, 12); // mois de début de la période de douze mois
    const prime = entier(h, 6, 40) * 120000;
    mois = debut - 1;
    montant = (prime * mois) / 12;
    enonce = `Le 1er ${MOIS_NOMS[debut - 1]}, l'entreprise a payé la prime d'assurance annuelle, ${m(prime)}, pour douze mois.`;
    calcul = `${m(prime)} × ${mois} ÷ 12 = ${m(montant)}.`;
  } else if (cas === 3) {
    const debut = entier(h, 8, 12); // six mois d'avance à partir de ce mois
    const recu = entier(h, 3, 30) * 60000;
    mois = debut - 7;
    montant = (recu * mois) / 6;
    enonce = `Le 1er ${MOIS_NOMS[debut - 1]}, l'entreprise a reçu d'un emprunteur l'intérêt de six mois d'avance, ${m(recu)}, comptabilisé en produits financiers.`;
    calcul = `${m(recu)} × ${mois} ÷ 6 = ${m(montant)}.`;
  } else {
    const echeance = entier(h, 1, 11); // l'intérêt annuel échoit à la fin de ce mois
    const capital = entier(h, 2, 30) * 1200000;
    mois = 12 - echeance;
    montant = (capital * taux * mois) / 1200;
    const fin = `le ${[31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][echeance - 1]} ${MOIS_NOMS[echeance - 1]}`;
    enonce = cas === 1
      ? `L'entreprise a prêté ${m(capital)} à ${frT(taux)} % à un client ; l'intérêt annuel lui est versé chaque année ${fin}.`
      : `L'entreprise a une dette hypothécaire de ${m(capital)} à ${frT(taux)} % ; l'intérêt annuel est payable chaque année ${fin}.`;
    calcul = `${m(capital)} × ${frT(taux)} % × ${mois} ÷ 12 = ${m(montant)}.`;
  }
  const avance = cas === 0 || cas === 3;
  return {
    format: 'calcul',
    sujet: 'Transitoires',
    enonce: [enonce, 'Au 31 décembre : de quel cas s’agit-il ? Combien de mois faut-il régulariser, et pour quel montant ?'],
    champs: [
      { libelle: 'Cas', type: 'choix', attendu: cas, choix: CAS_TRANSITOIRES },
      nb('Nombre de mois à régulariser', mois),
      chf('Montant à régulariser', montant),
    ],
    explication: [
      `Cas : ${CAS_TRANSITOIRES[cas]!.charAt(0).toLowerCase()}${CAS_TRANSITOIRES[cas]!.slice(1)}.`,
      avance
        ? `${cas === 0 ? 'Payé' : 'Reçu'} d'avance : on part du 31 décembre et on compte les mois de l'exercice suivant, soit ${mois}.`
        : `${cas === 2 ? 'À payer' : 'À recevoir'} : on compte les mois de l'exercice depuis la dernière échéance, jusqu'au 31 décembre, soit ${mois}.`,
      calcul,
    ],
  };
}

/** Marge brute d'un commerce (théorie Marchandises, « CAB, CAN, PRAMA, PRAMV et marge brute »), sans prestations propres ni pertes. */
function margeCalcul(h: Hasard): QuestionCalcul {
  const ventes = entier(h, 300, 900) * 100000;
  const deducAcc = entier(h, 5, 40) * 10000;
  const fraisV = entier(h, 5, 30) * 10000;
  const achats = Math.round((ventes * entier(h, 45, 75)) / 100 / 100000) * 100000;
  const fraisA = entier(h, 5, 30) * 10000;
  const deducObt = entier(h, 5, 40) * 10000;
  const si = entier(h, 30, 90) * 100000;
  let variation = entier(h, -20, 20) * 100000;
  if (variation === 0) variation = 500000;
  const sf = si + variation;
  const can = ventes - deducAcc - fraisV;
  const prama = achats + fraisA - deducObt;
  const pramv = prama - variation;
  const mb = can - pramv;
  return {
    format: 'calcul',
    sujet: 'Marge brute',
    enonce: [
      `Ventes de marchandises ${m(ventes)} ; déductions accordées ${m(deducAcc)} ; frais de ventes ${m(fraisV)}.`,
      `Achats de marchandises ${m(achats)} ; frais d'achats ${m(fraisA)} ; déductions obtenues ${m(deducObt)}.`,
      `Stock au 1er janvier ${m(si)} ; stock au 31 décembre ${m(sf)}.`,
      "Calculez le chiffre d'affaires net, le PRAMA, le PRAMV et la marge brute.",
    ],
    champs: [chf("Chiffre d'affaires net (CAN)", can), chf('PRAMA', prama), chf('PRAMV', pramv), chf('Marge brute', mb)],
    explication: [
      `CAN = ventes − déductions accordées − frais de ventes = ${m(ventes)} − ${m(deducAcc)} − ${m(fraisV)} = ${m(can)}.`,
      `PRAMA = achats + frais d'achats − déductions obtenues = ${m(achats)} + ${m(fraisA)} − ${m(deducObt)} = ${m(prama)}.`,
      variation > 0
        ? `Le stock a augmenté de ${m(variation)} : PRAMV = PRAMA − augmentation = ${m(prama)} − ${m(variation)} = ${m(pramv)}.`
        : `Le stock a diminué de ${m(-variation)} : PRAMV = PRAMA + diminution = ${m(prama)} + ${m(-variation)} = ${m(pramv)}.`,
      `Marge brute = CAN − PRAMV = ${m(can)} − ${m(pramv)} = ${m(mb)}.`,
    ],
  };
}

/** Salaire net : brut moins les retenues (taux donnés), chaque retenue arrondie aux 5 centimes. */
function salaireNet(h: Hasard): QuestionCalcul {
  const brut = entier(h, 38, 95) * 10000;
  const lpp = entier(h, 12, 40) * 500;
  const avs = montantRetenue(brut, 530);
  const ac = montantRetenue(brut, 110);
  const net = brut - avs - ac - lpp;
  return {
    format: 'calcul',
    sujet: 'Salaires',
    enonce: [
      `Salaire brut du mois : ${m(brut)}. Retenues : AVS/AI/APG 5,3 %, AC 1,1 % (taux donnés), LPP ${m(lpp)} (montant donné par la caisse).`,
      'Calculez chaque retenue (arrondie aux 5 centimes) et le salaire net.',
    ],
    champs: [chf('Retenue AVS/AI/APG', avs), chf('Retenue AC', ac), chf('Salaire net', net)],
    explication: [
      `AVS/AI/APG = ${m(brut)} × 5,3 % = ${m(avs)} ; AC = ${m(brut)} × 1,1 % = ${m(ac)}.`,
      `Net = ${m(brut)} − ${m(avs)} − ${m(ac)} − ${m(lpp)} = ${m(net)}.`,
    ],
  };
}

// ---------- Registre ----------

export interface ContexteCalcul {
  plan: readonly Compte[];
  /** Modèles d'opérations du module (pour « classer la pièce »). */
  modeles?: readonly { texte: string; debit: string; min: number; max: number; pas: number }[];
}

// ---------- CFC 1 : classer une pièce avant de la comptabiliser ----------

export const SUJET_TRI = 'Classer la pièce';
export const CLASSEURS = ['Marchandises à revendre', 'Investissement (bien durable)', "Charge de l'entreprise", 'Privé (propriétaire)'];
const EXPLICATIONS_TRI = [
  "Des marchandises achetées pour être revendues : c'est un achat de marchandises.",
  "Un bien qui sert durablement à l'entreprise (machine, véhicule, mobilier, ordinateur) est un actif immobilisé : il figure au bilan.",
  "Une dépense consommée pendant l'exercice pour faire fonctionner l'entreprise est une charge.",
  "Ce que le propriétaire prend ou paie pour sa vie privée va dans son compte privé, pas dans les charges de l'entreprise.",
];

/** Classeur d'une opération d'après le compte débité, ou -1 si elle ne se classe pas ainsi. */
export function classeurDe(debit: string): number {
  if (debit === '4200') return 0;
  if (/^1[4-7]/.test(debit) && !debit.endsWith('9')) return 1;
  if (debit === '2850') return 3;
  if (/^[56]/.test(debit)) return 2;
  return -1;
}

function trier(h: Hasard, x: ContexteCalcul): QuestionQcm {
  const tous = (x.modeles ?? []).filter((mo) => classeurDe(mo.debit) >= 0);
  // Classeur tiré d'abord, puis une pièce de ce classeur : les réponses sont équilibrées (second audit, 26.11.2026).
  const classeur = tirer(h, [...new Set(tous.map((mo) => classeurDe(mo.debit)))]);
  const candidats = tous.filter((mo) => classeurDe(mo.debit) === classeur);
  const mo = tirer(h, candidats);
  const montant = (mo.min + entier(h, 0, Math.floor((mo.max - mo.min) / mo.pas)) * mo.pas) * 100;
  const reponse = classeurDe(mo.debit);
  return { format: 'qcm', sujet: SUJET_TRI, question: mo.texte.replace('{m}', m(montant)), choix: [...CLASSEURS], reponse, explication: EXPLICATIONS_TRI[reponse]! };
}

// ---------- 2ème CFC : factures, paiements et budget (manuel CREME, vol. 3, ch. 24 et 25 ; décision du 29.11.2026) ----------

const ARTICLES_FACTURE: [string, number, number][] = [
  ['Casque de vélo', 60, 140], ['Antivol', 25, 80], ['Pneu', 30, 70], ['Sacoche', 40, 110], ['Éclairage LED', 20, 60], ['Gourde isotherme', 15, 35],
];
const dateAuHasard = (h: Hasard): DateISO => `2026-${String(entier(h, 1, 10)).padStart(2, '0')}-${String(entier(h, 2, 25)).padStart(2, '0')}`;

// Documents d'une vente, mentions d'une facture, déroulement d'une vente (CREME, vol. 3, ch. 25, ec8c53 et support
// p. 68 à 77, repris le 01.12.2026) : situations fictives, définitions de la théorie « Les documents d'une vente ».
const TYPES_DOCUMENTS = ['Offre (devis)', 'Bon de commande', 'Bulletin de livraison', 'Facture', "Facture d'acompte", 'Facture pro forma', 'Note de crédit', 'Relevé de compte'] as const;
const SITUATIONS_DOCUMENTS: { texte: string; type: number; pourquoi: string }[] = [
  { texte: "Un menuisier propose à un client une armoire sur mesure à 2'400.00, prix valable jusqu’au 31 mars.", type: 0, pourquoi: "L'offre est une proposition de prix, valable jusqu'à une date ; elle ne réclame aucun paiement." },
  { texte: 'Un restaurant envoie à son fournisseur la liste des boissons qu’il souhaite recevoir vendredi, avec les quantités.', type: 1, pourquoi: 'Le bon de commande dit ce que le client demande : articles, quantités, prix.' },
  { texte: 'Le chauffeur remet au client un document qui énumère les cartons déchargés ; le client le signe à la réception.', type: 2, pourquoi: 'Le bulletin de livraison dit ce qui a été livré ; seule la marchandise livrée est facturée.' },
  { texte: 'Un garage réclame 860.00, TVA 8,1 % comprise, pour un service fait le 12 mai, payable à 30 jours.', type: 3, pourquoi: 'La facture demande le paiement d’une livraison ou d’un service ; elle sert de pièce justificative.' },
  { texte: 'Avant un chantier de quatre mois, une entreprise de peinture demande 30 % du prix convenu au début des travaux.', type: 4, pourquoi: "La facture d'acompte demande une partie du prix, pour une livraison qui s'étend sur une longue période." },
  { texte: 'Un exportateur envoie au client, pour information, après sa commande et avant l’expédition, un document qui montre la valeur des marchandises ; il ne demande pas encore de paiement.', type: 5, pourquoi: 'La facture pro forma est une facture provisoire, pour information, sans valeur de demande de paiement.' },
  { texte: 'Après le retour de deux lampes défectueuses, le vendeur diminue la dette du client de 96.00.', type: 6, pourquoi: 'La note de crédit est une facture négative : elle diminue ce que le client doit.' },
  { texte: 'À la fin du mois, un grossiste envoie à un client le récapitulatif de ses factures et de ses paiements du mois.', type: 7, pourquoi: 'Le relevé de compte récapitule les factures et les paiements d’un client, en général chaque mois.' },
];

function documentsVente(h: Hasard): QuestionQcm {
  const s = tirer(h, SITUATIONS_DOCUMENTS);
  const autres = melanger(h, TYPES_DOCUMENTS.map((_, i) => i).filter((i) => i !== s.type)).slice(0, 3);
  const ordre = melanger(h, [s.type, ...autres]);
  return { format: 'qcm', sujet: "Les documents d'une vente", question: `${s.texte} De quel document s'agit-il ?`, choix: ordre.map((i) => TYPES_DOCUMENTS[i]!), reponse: ordre.indexOf(s.type), explication: s.pourquoi };
}

/** Une facture fictive à laquelle manque une mention obligatoire (art. 26 al. 2 LTVA, `MENTIONS_FACTURE`). */
const CONTENU_MENTION: Record<string, string> = {
  fournisseur: 'Atelier Vélo Rhône, rue du Stand 12, 1204 Genève, CHE-123.456.789 TVA',
  client: 'Livré à : Café des Bastions, boulevard Helvétique 8, 1205 Genève',
  date: 'Livraison du 14 mars',
  nature: '3 antivols et 2 casques',
  montant: 'Total hors TVA : 410.00 ; total à payer : 443.20',
  tva: 'TVA 8,1 % : 33.20',
};
function factureMentions(h: Hasard): QuestionQcm {
  const obligatoires = MENTIONS_FACTURE.filter((x) => x.obligatoire);
  const manque = tirer(h, obligatoires);
  const presentes = obligatoires.filter((x) => x.id !== manque.id).map((x) => CONTENU_MENTION[x.id]!);
  // Distracteurs : les mentions facultatives et « rien ne manque » (les mentions présentes se liraient dans la question).
  const AUCUNE = 'Aucune : la facture est complète';
  const choix = [manque.libelle, ...MENTIONS_FACTURE.filter((x) => !x.obligatoire).map((x) => x.libelle), AUCUNE];
  const ordre = melanger(h, choix.map((_, i) => i));
  return {
    format: 'qcm', sujet: 'Ce que contient une facture',
    question: `Une facture porte : ${presentes.join(' ; ')}. Quelle mention obligatoire manque ?`,
    choix: ordre.map((i) => choix[i]!), reponse: ordre.indexOf(0),
    explication: `Il manque : ${manque.libelle.toLowerCase()}. Une facture contient le fournisseur (avec son numéro de TVA), le client, la date de la livraison, la nature et la quantité, le prix, le taux et le montant de la TVA. Le numéro de téléphone du client et la signature du fournisseur ne sont pas exigés.`,
  };

}

/** Déroulement d'une vente, côté client puis côté fournisseur (support du manuel, p. 69 et 74 à 77). */
const ETAPES_VENTE = ['On reçoit le bon de commande du client', 'On prépare la marchandise et on la livre avec le bulletin de livraison', 'On établit et envoie la facture', 'On comptabilise la facture', 'On contrôle les paiements reçus', 'On envoie un rappel pour les factures échues'];
const ETAPES_ACHAT = ['On contrôle la facture reçue (commande, livraison, prix)', 'On comptabilise la facture', 'On saisit le paiement selon l’échéance, ou dans le délai d’escompte', 'Une autre personne valide le paiement', 'On comptabilise le paiement d’après l’avis de débit', 'On classe la facture'];
function processusVente(h: Hasard): QuestionQcm {
  const vente = h() < 0.6;
  const etapes = vente ? ETAPES_VENTE : ETAPES_ACHAT;
  const i = entier(h, 0, etapes.length - 2);
  const bonne = etapes[i + 1]!;
  const choix = melanger(h, etapes.filter((_, k) => k !== i)).slice(0, 4);
  if (!choix.includes(bonne)) choix[0] = bonne;
  const ordre = melanger(h, choix);
  return {
    format: 'qcm', sujet: vente ? "Le déroulement d'une vente" : "Le déroulement d'un achat",
    question: `${vente ? 'Vente à un client' : 'Achat chez un fournisseur'} : « ${etapes[i]} ». Quelle est l'étape suivante ?`,
    choix: ordre, reponse: ordre.indexOf(bonne),
    explication: `Dans l'ordre : ${etapes.join(' → ')}.`,
  };
}

/** Payer en sécurité et moyens de payer (support du manuel, p. 78). */
const QUESTIONS_PAIEMENT: Omit<QuestionQcm, 'format' | 'sujet'>[] = [
  { question: 'Dans une PME, la comptable saisit les paiements dans l’e-banking. Que prévoit la règle des quatre yeux ?', choix: ['Une autre personne valide chaque paiement avant son envoi', 'La comptable relit elle-même deux fois chaque paiement', 'Deux personnes saisissent chacune la moitié des paiements', 'Le fournisseur confirme chaque paiement reçu'], reponse: 0, explication: 'Règle des quatre yeux : une personne saisit, une autre valide. Une erreur doit échapper à deux personnes ; une fraude demande leur complicité.' },
  { question: 'Pourquoi fixe-t-on un plafond de montant aux paiements qu’un collaborateur peut valider seul ?', choix: ['Pour limiter le risque d’erreur ou de fraude', 'Pour obtenir un escompte plus élevé', 'Pour payer les factures plus vite', 'Pour réduire les frais bancaires'], reponse: 0, explication: 'Au-delà du plafond, un responsable doit valider : les gros montants sont mieux contrôlés.' },
  { question: 'Les paiements du jour ont été envoyés. Que reste-t-il à faire ?', choix: ['Contrôler qu’ils ont été exécutés', 'Envoyer un rappel aux fournisseurs payés', 'Demander une note de crédit aux fournisseurs', 'Annoncer les paiements à l’AFC'], reponse: 0, explication: 'Après l’envoi, on contrôle la bonne exécution des paiements et on corrige ceux qui sont erronés ; les factures se classent et se conservent dix ans.' },
  { question: 'Avec eBill, comment la facture arrive-t-elle chez le client ?', choix: ['Directement dans son e-banking', 'Par la poste, avec un bulletin de versement', 'En PDF joint à un courriel', 'Par SMS, avec un lien de paiement'], reponse: 0, explication: 'eBill : la facture arrive de façon sécurisée dans l’e-banking ; on la vérifie et on l’approuve pour paiement, sans rien saisir.' },
  { question: 'Quel moyen de payer une QR-facture est le plus courant dans les entreprises ?', choix: ['L’e-banking', 'Le guichet de la poste', 'L’envoi d’un ordre de paiement par la poste', 'Le paiement en espèces'], reponse: 0, explication: 'L’e-banking donne un accès direct à la banque et à eBill ; on y scanne le code QR ou on saisit la référence.' },
  { question: 'Avant de payer les factures de la semaine, lesquelles choisit-on ?', choix: ['Celles déjà contrôlées qui arrivent à échéance', 'Toutes les factures reçues cette semaine', 'Seulement celles des fournisseurs qui ont relancé', 'Celles dont le montant est le plus petit'], reponse: 0, explication: 'On paie, d’après l’échéancier, les factures contrôlées qui arrivent à échéance, ou plus tôt pour profiter de l’escompte.' },
];
function paiementsSecurite(h: Hasard): QuestionQcm {
  const q = tirer(h, QUESTIONS_PAIEMENT);
  const ordre = melanger(h, q.choix.map((_, i) => i));
  return { format: 'qcm', sujet: 'Payer en sécurité', ...q, choix: ordre.map((i) => q.choix[i]!), reponse: ordre.indexOf(q.reponse) };
}

/** Établir une facture : montant hors TVA après rabais, TVA, total TTC, échéance (et montant avec escompte). */
function factureCalcul(h: Hasard): QuestionCalcul {
  const articles = melanger(h, ARTICLES_FACTURE).slice(0, 2).map(([designation, a, b]) => ({ designation, quantite: entier(h, 1, 6), prixUnitaire: entier(h, a, b) * 100 }));
  const rabais = tirer(h, [0, 0, 50, 100]);
  const escompte = h() < 0.5 ? { taux: 20, jours: 10 } : undefined;
  const date = dateAuHasard(h);
  const f: FactureAEtablir = { numero: 'F-1', date, client: { nom: tirer(h, CLIENTS) }, consigne: '', articles, rabais, tauxTva: 81, delaiNet: 30, ...(escompte ? { escompte } : {}) };
  const c = calculFacture(f);
  const [a, mo, j] = date.split('-').map(Number) as [number, number, number];
  const memeJour = `${mo === 12 ? a + 1 : a}-${String((mo % 12) + 1).padStart(2, '0')}-${String(j).padStart(2, '0')}` as DateISO;
  const dates = melanger(h, [...new Set([c.echeance, memeJour, ajouterJours(date, 31), ajouterJours(date, 29), ajouterJours(date, 10)])].slice(0, 4));
  const champs: ChampCalcul[] = [
    chf(rabais ? 'Montant hors TVA, après rabais' : 'Montant hors TVA', c.ht),
    chf('TVA 8,1 %', c.tva),
    chf('Total TTC', c.ttc),
    { libelle: 'Échéance', type: 'choix', attendu: dates.indexOf(c.echeance), choix: dates.map(formatDate) },
  ];
  if (c.aPayerAvecEscompte !== null) champs.push(chf('Montant à payer avec l’escompte', c.aPayerAvecEscompte));
  return {
    format: 'calcul',
    sujet: 'Établir une facture',
    enonce: [
      `Facture du ${formatDate(date)} à ${f.client.nom}.${rabais ? ` Rabais de ${rabais / 10} %.` : ''} TVA 8,1 %. Payable à 30 jours${escompte ? ', 2 % d’escompte à 10 jours' : ''}.`,
      'Arrondissez la TVA et l’escompte aux 5 centimes.',
    ],
    tableau: { entetes: ['Article', 'Quantité', 'Prix unitaire'], lignes: articles.map((a) => [a.designation, String(a.quantite), m(a.prixUnitaire)]) },
    champs,
    explication: [
      `Montant brut : ${articles.map((a, i) => `${a.quantite} × ${m(a.prixUnitaire)} = ${m(c.lignes[i]!)}`).join(' ; ')} ; total ${m(c.brut)}.`,
      ...(rabais ? [`Rabais de ${rabais / 10} % : ${m(c.rabais)} ; hors TVA : ${m(c.brut)} − ${m(c.rabais)} = ${m(c.ht)}.`] : []),
      `TVA : ${m(c.ht)} × 8,1 % = ${m(c.tva)}, arrondie aux 5 centimes ; total TTC : ${m(c.ht)} + ${m(c.tva)} = ${m(c.ttc)}.`,
      `Échéance : date de la facture + 30 jours = ${formatDate(c.echeance)}.`,
      ...(c.aPayerAvecEscompte !== null ? [`Escompte : 2 % de ${m(c.ttc)} = ${m(c.ttc - c.aPayerAvecEscompte)}, arrondi aux 5 centimes ; à payer dans les 10 jours : ${m(c.aPayerAvecEscompte)}.`] : []),
    ],
  };
}

const EXPLICATIONS_SITUATION: Record<Situation, string> = {
  payee: 'Le montant reçu couvre toute la facture : elle est réglée.',
  'escompte-justifie': 'Le client a déduit l’escompte et a payé dans le délai d’escompte : la facture est réglée.',
  'escompte-hors-delai': 'Le client a déduit l’escompte, mais a payé après le délai d’escompte : on lui réclame le montant de l’escompte.',
  partiel: 'Le montant reçu ne couvre pas la facture : on relance le client pour le solde.',
  echue: 'Aucun paiement et l’échéance est passée : on envoie un rappel.',
  'pas-echue': 'Aucun paiement, mais l’échéance n’est pas encore atteinte : on attend.',
};

/** Cas de contrôle : une facture client, un versement éventuel, une date de contrôle ; situation calculée par le moteur. */
function casPaiement(h: Hasard) {
  const cible = tirer(h, ['payee', 'escompte-justifie', 'escompte-hors-delai', 'partiel', 'echue', 'pas-echue'] as const);
  const avecEscompte = cible.startsWith('escompte') || h() < 0.3;
  const escompte = avecEscompte ? { taux: 20, jours: 10 } : undefined;
  const date = dateAuHasard(h);
  const total = entier(h, 30, 400) * 1000;
  const facture: FactureOuverte = { numero: 'F-1', client: tirer(h, CLIENTS), date, total, delaiNet: 30, ...(escompte ? { escompte } : {}) };
  const avecEsc = escompte ? total - montantEscompte(total, escompte) : total;
  const versements: Record<Situation, [number, number] | null> = {
    payee: [entier(h, 5, 28), total],
    'escompte-justifie': [entier(h, 3, 10), avecEsc],
    'escompte-hors-delai': [entier(h, 12, 28), avecEsc],
    partiel: [entier(h, 5, 28), Math.round((total * entier(h, 3, 7)) / 1000) * 100],
    echue: null,
    'pas-echue': null,
  };
  const v = versements[cible];
  const controle = ajouterJours(date, cible === 'pas-echue' ? entier(h, 12, 25) : entier(h, 35, 45));
  const c: ControlePaiements = { date: controle, factures: [facture], credits: v ? [{ id: '1', date: ajouterJours(date, v[0]), donneur: facture.client, montant: v[1], facture: 'F-1' }] : [] };
  const s = situationFacture(c, facture);
  const paiement = v ? `Relevé bancaire : versement de ${m(v[1])} le ${formatDate(ajouterJours(date, v[0]))}.` : 'Relevé bancaire : aucun versement de ce client.';
  const enonce = `Facture du ${formatDate(date)} à ${facture.client}, ${m(total)}, payable à 30 jours${escompte ? ', 2 % d’escompte à 10 jours' : ''}. ${paiement}`;
  const dates =
    `${escompte ? `Délai d’escompte jusqu’au ${formatDate(ajouterJours(date, 10))} ; ` : ''}échéance ${formatDate(ajouterJours(date, 30))} ; ` +
    `${v ? `versement le ${formatDate(ajouterJours(date, v[0]))}` : 'aucun versement'} ; contrôle au ${formatDate(controle)}.`;
  return { s, controle, enonce, dates };
}

/** Contrôle des paiements : situation d'une facture client d'après le relevé bancaire. */
function paiementSituation(h: Hasard): QuestionQcm {
  const { s, controle, enonce, dates } = casPaiement(h);
  const JUMELLE: Record<Situation, Situation> = { payee: 'escompte-justifie', 'escompte-justifie': 'escompte-hors-delai', 'escompte-hors-delai': 'escompte-justifie', partiel: 'escompte-hors-delai', echue: 'pas-echue', 'pas-echue': 'echue' };
  const jumelle = JUMELLE[s.situation];
  const autres = [jumelle, ...melanger(h, (Object.keys(LIBELLES_SITUATION) as Situation[]).filter((x) => x !== s.situation && x !== jumelle)).slice(0, 2)];
  const choix = melanger(h, [s.situation, ...autres]);
  return {
    format: 'qcm',
    sujet: 'Contrôle des paiements',
    question: `${enonce} Quelle est la situation de cette facture au ${formatDate(controle)} ?`,
    choix: choix.map((x) => LIBELLES_SITUATION[x]),
    reponse: choix.indexOf(s.situation),
    explication: `${dates} ${EXPLICATIONS_SITUATION[s.situation]}${s.reste ? ` Reste à encaisser : ${m(s.reste)}.` : ''}`,
  };
}

/**
 * Niveau C4 (plan d'études c5.ep5a : vérifier les paiements et en déduire des mesures ; demande de l'enseignant du
 * 29.11.2026) : la mesure à prendre selon la situation de la facture.
 */
type Mesure = 'classer' | 'attendre' | 'rappel' | 'solde' | 'escompte';
const MESURES: Record<Mesure, string> = {
  classer: 'Classer la facture',
  attendre: 'Attendre',
  rappel: 'Envoyer un rappel pour le montant total',
  solde: 'Relancer le client pour le solde',
  escompte: 'Réclamer l’escompte au client',
};
const POURQUOI_MESURE: Record<Mesure, string> = {
  classer: 'la facture est réglée',
  attendre: 'l’échéance n’est pas encore atteinte',
  rappel: 'l’échéance est passée et rien n’a été payé',
  solde: 'une partie seulement a été payée',
  escompte: 'l’escompte a été déduit après le délai',
};
const MESURE_VOISINE: Record<Mesure, Mesure> = { classer: 'escompte', attendre: 'rappel', rappel: 'attendre', solde: 'escompte', escompte: 'solde' };
const MESURE_DE: Record<Situation, Mesure> = {
  payee: 'classer', 'escompte-justifie': 'classer', 'escompte-hors-delai': 'escompte', partiel: 'solde', echue: 'rappel', 'pas-echue': 'attendre',
};

function paiementMesure(h: Hasard): QuestionQcm {
  const { s, controle, enonce, dates } = casPaiement(h);
  const bonne = MESURE_DE[s.situation];
  const voisine = MESURE_VOISINE[bonne];
  const choix = melanger(h, [bonne, voisine, ...melanger(h, (Object.keys(MESURES) as Mesure[]).filter((x) => x !== bonne && x !== voisine)).slice(0, 2)]);
  return {
    format: 'qcm',
    sujet: 'Contrôle des paiements : la mesure',
    question: `${enonce} Au ${formatDate(controle)}, quelle mesure prenez-vous ?`,
    choix: choix.map((x) => MESURES[x]),
    reponse: choix.indexOf(bonne),
    explication: `${dates} Situation : ${LIBELLES_SITUATION[s.situation].toLowerCase()}.${s.reste ? ` Reste à encaisser : ${m(s.reste)}.` : ''} Mesure : ${MESURES[bonne].toLowerCase()}, car ${POURQUOI_MESURE[bonne]}.`,
  };
}

const POSTES_BUDGET: [string, NaturePoste, number, number][] = [
  ['Ventes de marchandises', 'produit', 300, 900], ['Prestations de services', 'produit', 50, 200], ['Achats de marchandises', 'charge', 150, 500],
  ['Loyer', 'charge', 30, 60], ['Publicité', 'charge', 5, 30], ['Électricité', 'charge', 3, 12],
];

/** Budget et décompte : écart en francs et en pour cent, appréciation. */
function budgetEcart(h: Hasard): QuestionCalcul {
  const [poste, nature, a, b] = tirer(h, POSTES_BUDGET);
  const budget = entier(h, a, b) * 10000;
  let variation = entier(h, -15, 15);
  if (variation === 0) variation = 4;
  let effectif = Math.round((budget * (100 + variation)) / 100 / 1000) * 1000;
  if (effectif === budget) effectif += 1000; // jamais d'écart nul : l'appréciation serait « conforme »
  const ecart = effectif - budget;
  const app = appreciation(nature, ecart);
  const pct = (ecart / budget) * 100;
  return {
    format: 'calcul',
    sujet: 'Budget et décompte',
    enonce: [`${poste} : budget ${m(budget)}, effectif ${m(effectif)}.`, 'Calculez l’écart en francs et en pour cent (au dixième), puis appréciez-le.'],
    champs: [chf('Écart en CHF (signe − si négatif)', ecart), pc('Écart en %', pct), { libelle: 'Appréciation', type: 'choix', attendu: app === 'favorable' ? 0 : 1, choix: ['Favorable', 'Défavorable'] }],
    explication: [
      `Écart = effectif − budget = ${m(effectif)} − ${m(budget)} = ${m(ecart)}.`,
      `Écart en % = écart ÷ budget × 100 = ${fr(pc1(pct))} %.`,
      nature === 'produit'
        ? `${poste} est un produit : pour un produit, un effectif ${ecart > 0 ? 'plus élevé' : 'plus bas'} que le budget est ${ecart > 0 ? 'favorable' : 'défavorable'}.`
        : `${poste} est une charge : pour une charge, un effectif ${ecart > 0 ? 'plus élevé' : 'plus bas'} que le budget est ${ecart > 0 ? 'défavorable' : 'favorable'}.`,
    ],
  };
}

type CauseBudget = 'quantites' | 'prix' | 'imprevu' | 'oubli';
const CAUSES_BUDGET: Record<CauseBudget, { cause: string; mesure: string; regle: string }> = {
  quantites: {
    cause: 'Quantités vendues inférieures aux prévisions',
    mesure: 'Revoir l’objectif de ventes et soutenir les ventes (publicité, actions)',
    regle: 'Ventes et achats baissent dans la même proportion : on a vendu, donc acheté, moins d’articles que prévu.',
  },
  prix: {
    cause: 'Prix d’achat plus élevés que prévu',
    mesure: 'Négocier avec le fournisseur ou comparer d’autres fournisseurs',
    regle: 'Les ventes sont conformes au budget, mais les achats coûtent plus cher : ce sont les prix d’achat qui ont augmenté.',
  },
  imprevu: {
    cause: 'Dépense imprévue',
    mesure: 'Prévoir une réserve pour imprévus dans le prochain budget',
    regle: 'Une réparation qui n’était pas prévue a fait dépasser le poste.',
  },
  oubli: {
    cause: 'Poste oublié dans le budget',
    mesure: 'Ajouter ce poste au prochain budget',
    regle: 'Le poste n’avait aucun montant au budget : il avait été oublié.',
  },
};
/** Indice donné par la direction seulement quand les chiffres ne suffisent pas (pédagogue, 29.11.2026). */
const NOTES_BUDGET: Partial<Record<CauseBudget, string>> = {
  imprevu: 'Note de la direction : la vitrine réfrigérée est tombée en panne en cours de trimestre.',
  oubli: 'Note de la direction : un poste payé chaque trimestre n’avait pas été repris dans le budget.',
};
const dizaine = (c: number) => Math.round(c / 1000) * 1000;

/**
 * Niveau C4 (plan d'études c5.ep1d : préparer des budgets et des décomptes et en tirer des recommandations ; demande de
 * l'enseignant du 29.11.2026) : analyser un décompte de plusieurs postes, désigner le poste à examiner et son écart,
 * la cause (déduite des chiffres pour les quantités et les prix) et la mesure à recommander. Un second écart
 * défavorable, plus petit, oblige à comparer les montants.
 */
function budgetAnalyse(h: Hasard): QuestionCalcul {
  const cause = tirer(h, ['quantites', 'prix', 'imprevu', 'oubli'] as const);
  const ventes = entier(h, 30, 60) * 100000;
  const postes: { nom: string; nature: NaturePoste; budget: number; effectif: number }[] = [
    { nom: 'Ventes de marchandises', nature: 'produit', budget: ventes, effectif: ventes },
    { nom: 'Achats de marchandises', nature: 'charge', budget: dizaine((ventes * entier(h, 50, 60)) / 100), effectif: 0 },
    { nom: 'Loyer', nature: 'charge', budget: entier(h, 20, 40) * 10000, effectif: 0 },
    { nom: 'Publicité', nature: 'charge', budget: entier(h, 8, 15) * 10000, effectif: 0 },
    { nom: 'Entretien et réparations', nature: 'charge', budget: entier(h, 2, 6) * 10000, effectif: 0 },
  ];
  for (const p of postes.slice(1)) p.effectif = p.budget;
  const cible = { quantites: 0, prix: 1, imprevu: 4, oubli: 5 }[cause];
  if (cause === 'quantites') {
    const baisse = entier(h, 10, 20);
    postes[0]!.effectif = dizaine((ventes * (100 - baisse)) / 100);
    postes[1]!.effectif = dizaine((postes[1]!.budget * (100 - baisse)) / 100);
  } else {
    if (cause === 'prix') postes[1]!.effectif = dizaine((postes[1]!.budget * (100 + entier(h, 8, 15))) / 100);
    if (cause === 'imprevu') postes[4]!.effectif = postes[4]!.budget + entier(h, 150, 300) * 1000;
    if (cause === 'oubli') postes.push({ nom: 'Assurance de la marchandise', nature: 'charge', budget: 0, effectif: entier(h, 80, 150) * 1000 });
  }
  const ecartDe = (p: (typeof postes)[number]) => p.effectif - p.budget;
  const defavorable = (p: (typeof postes)[number]) => (p.nature === 'produit' ? -ecartDe(p) : ecartDe(p));
  // Second écart défavorable, de 40 à 70 % du principal (sans dépasser 60 % du poste) ; pas la publicité quand la
  // mesure consiste à soutenir les ventes.
  const principal = defavorable(postes[cible]!);
  const second = postes[cause === 'quantites' ? 2 : tirer(h, [2, 3])]!;
  second.effectif = second.budget + Math.max(1000, Math.min(dizaine((principal * entier(h, 40, 70)) / 100), dizaine(second.budget * 0.6)));
  const prioritaire = postes[cible]!;
  const autresDefavorables = postes.filter((p) => p !== prioritaire && defavorable(p) > 0);
  const noms = postes.map((p) => p.nom);
  const causes = melanger(h, Object.keys(CAUSES_BUDGET) as CauseBudget[]);
  const mesures = melanger(h, Object.keys(CAUSES_BUDGET) as CauseBudget[]);
  const sens = (p: (typeof postes)[number]) =>
    p.nature === 'produit' ? `${p.nom} : produit inférieur au budget, défavorable` : `${p.nom} : charge supérieure au budget, défavorable`;
  return {
    format: 'calcul',
    sujet: 'Budget et décompte : analyser et recommander',
    enonce: [
      `Décompte du trimestre d’un commerce de détail. Les prix de vente n’ont pas changé.${NOTES_BUDGET[cause] ? ` ${NOTES_BUDGET[cause]}` : ''}`,
      'Désignez le poste à examiner en priorité et calculez son écart, puis choisissez la cause et la mesure à recommander.',
    ],
    tableau: { entetes: ['Poste', 'Budget', 'Effectif'], lignes: postes.map((p) => [p.nom, m(p.budget), m(p.effectif)]) },
    champs: [
      { libelle: 'Poste à examiner en priorité', type: 'choix', attendu: noms.indexOf(prioritaire.nom), choix: noms },
      chf('Écart de ce poste en CHF (signe − si négatif)', ecartDe(prioritaire)),
      { libelle: 'Cause', type: 'choix', attendu: causes.indexOf(cause), choix: causes.map((c) => CAUSES_BUDGET[c].cause) },
      { libelle: 'Mesure à recommander', type: 'choix', attendu: mesures.indexOf(cause), choix: mesures.map((c) => CAUSES_BUDGET[c].mesure) },
    ],
    explication: [
      `Écarts défavorables : ${[prioritaire, ...autresDefavorables].map((p) => `${sens(p)} (${m(Math.abs(ecartDe(p)))})`).join(' ; ')}.`,
      ...(cause === 'quantites' ? ['Achats : charge inférieure au budget, écart favorable ; c’est une conséquence de la baisse des ventes.'] : []),
      `On examine d’abord le plus grand écart défavorable en francs : ${prioritaire.nom}, écart ${m(ecartDe(prioritaire))} (effectif ${m(prioritaire.effectif)} − budget ${m(prioritaire.budget)}).`,
      `Cause : ${CAUSES_BUDGET[cause].regle}`,
      `Recommandation : ${CAUSES_BUDGET[cause].mesure.charAt(0).toLowerCase()}${CAUSES_BUDGET[cause].mesure.slice(1)}.`,
    ],
  };
}

export const GENERATEURS: Record<string, (h: Hasard, x: ContexteCalcul) => QuestionGeneree> = {
  trier,
  'livres-auxiliaires': livresAuxiliaires,
  'marge-contributive': margeContributive,
  'repartition-simple': repartitionSimple,
  'declaration-salaire': declarationSalaire,
  'classe-compte': (h, x) => classeCompte(h, x.plan),
  interet,
  'compte-courant': compteCourant,
  'impot-anticipe': impotAnticipe,
  devises,
  'prix-inverse': prixInverse,
  cession,
  'changement-methode': changementMethode,
  'perte-capital': perteCapital,
  bordereau,
  rendements,
  'point-mort': pointMort,
  'flux-direct': fluxDirect,
  analytique,
  normes,
  'tva-calcul': tvaCalcul,
  'amortissement-calcul': amortissementCalcul,
  'amortissement-tableau': amortissementTableau,
  'ducroire-calcul': ducroireCalcul,
  'transitoire-calcul': transitoireCalcul,
  'marge-calcul': margeCalcul,
  'salaire-net': salaireNet,
  'facture-calcul': factureCalcul,
  'paiement-situation': paiementSituation,
  'paiement-mesure': paiementMesure,
  'documents-vente': documentsVente,
  'facture-mentions': factureMentions,
  'processus-vente': processusVente,
  'paiements-securite': paiementsSecurite,
  'budget-ecart': budgetEcart,
  'budget-analyse': budgetAnalyse,
};

export function genererCalcul(id: string, h: Hasard, x: ContexteCalcul): QuestionGeneree {
  const g = GENERATEURS[id];
  if (!g) throw new Error(`Générateur inconnu : ${id}`);
  return g(h, x);
}
