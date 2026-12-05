// Écritures générées pour le parcours « Apprendre » au-delà de la 1re année : TVA, amortissements, transitoires,
// pertes sur créances, salaires (CFC 2) ; sociétés, titres, provisions (MP). Chaque modèle reprend une écriture des
// corrigés validés (mêmes comptes, mêmes côtés) ; les montants changent à chaque série. L'élève choisit le compte de
// chaque ligne : les montants et les côtés sont donnés (écriture composée).

import type { Centimes } from './money';
import { formatMontant } from './money';
import { tvaSurHT, tvaSurTTC } from './tva';
import type { Hasard } from './exercices-courts';

export interface LigneComposee {
  cote: 'debit' | 'credit';
  compte: string;
  montant: Centimes;
}

export interface QuestionComposee {
  format: 'composee';
  sujet: string;
  texte: string;
  lignes: LigneComposee[];
  /**
   * Paliers (maquette `paliers-ecritures.html`, validée le 29.11.2026) : 2 = l'élève choisit aussi le côté ; 3 = il
   * choisit côté et compte et saisit les montants. Absent : palier 1 (comptes seulement).
   */
  palier?: 2 | 3;
  /** Énoncé chiffré du palier 3 : l'élève calcule les montants ; `calcul` les explique dans le retour. */
  chiffre?: { texte: string; calcul: string[] };
}

const entier = (h: Hasard, a: number, b: number) => a + Math.floor(h() * (b - a + 1));
const m = (c: Centimes) => formatMontant(c);
const fr = (c: Centimes) => m(c);
const D = (compte: string, montant: Centimes): LigneComposee => ({ cote: 'debit', compte, montant });
const C = (compte: string, montant: Centimes): LigneComposee => ({ cote: 'credit', compte, montant });
const q = (sujet: string, texte: string, lignes: LigneComposee[], chiffre?: QuestionComposee['chiffre']): QuestionComposee => ({ format: 'composee', sujet, texte, lignes, ...(chiffre ? { chiffre } : {}) });
/** Le même énoncé suffit au palier 3 (les montants à saisir se calculent à partir de lui). */
const AR = ' Arrondissez la TVA aux 5 centimes.';
const meme = (texte: string, calcul: string[]) => ({ texte, calcul });
const pc = (x: number) => `${String(x).replace('.', ',')} %`;
const tirer = <T>(h: Hasard, t: readonly T[]): T => t[Math.floor(h() * t.length)]!;
const cent = (h: Hasard, a: number, b: number) => entier(h, a, b) * 10000;
const TVA = 81;

type Generateur = (h: Hasard) => QuestionComposee;

// ---------- CFC 2 : TVA au net ----------

const tva: Generateur[] = [
  (h) => { const ht = cent(h, 20, 150); const t = tvaSurHT(ht, TVA); const tx = `Achat de marchandises à crédit : ${fr(ht)} + TVA 8,1 %.`; return q('TVA', tx, [D('4200', ht), D('1170', t), C('2000', ht + t)], meme(tx, [`TVA : ${fr(ht)} × 8,1 % = ${fr(t)} ; dette TTC : ${fr(ht + t)}.`])); },
  (h) => { const ht = cent(h, 20, 200); const t = tvaSurHT(ht, TVA); const tx = `Vente de marchandises à crédit : ${fr(ht)} + TVA 8,1 %.`; return q('TVA', tx, [D('1100', ht + t), C('3200', ht), C('2200', t)], meme(tx, [`TVA : ${fr(ht)} × 8,1 % = ${fr(t)} ; créance TTC : ${fr(ht + t)}.`])); },
  (h) => { const ttc = cent(h, 10, 80) + 5000; const t = tvaSurTTC(ttc, TVA); const tx = `Ventes au comptant de la semaine, TVA 8,1 % comprise : ${fr(ttc)}.`; return q('TVA', tx, [D('1000', ttc), C('3200', ttc - t), C('2200', t)], meme(tx + AR, [`TVA comprise : ${fr(ttc)} × 8,1 ÷ 108,1 = ${fr(t)} (arrondi aux 5 centimes) ; hors taxe : ${fr(ttc - t)}.`])); },
  (h) => { const ht = entier(h, 20, 90) * 1000; const t = tvaSurHT(ht, TVA); const tx = `Facture d'électricité payée par la banque : ${fr(ht)} + TVA 8,1 %.`; return q('TVA', tx, [D('6400', ht), D('1171', t), C('1020', ht + t)], meme(tx + AR, [`TVA : ${fr(ht)} × 8,1 % = ${fr(t)} (arrondi aux 5 centimes) ; payé : ${fr(ht + t)}.`])); },
  (h) => { const ht = cent(h, 150, 400); const t = tvaSurHT(ht, TVA); const tx = `Achat d'une camionnette de livraison, payée par la banque : ${fr(ht)} + TVA 8,1 %.`; return q('TVA', tx, [D('1530', ht), D('1171', t), C('1020', ht + t)], meme(tx, [`TVA : ${fr(ht)} × 8,1 % = ${fr(t)} ; payé : ${fr(ht + t)}.`])); },
  (h) => {
    const due = cent(h, 30, 90); const ip1 = Math.round(due * entier(h, 30, 60) / 100 / 5) * 5; const ip2 = entier(h, 50, 300) * 100;
    const tx = `Décompte de TVA du trimestre : TVA due ${fr(due)}, impôt préalable sur marchandises ${fr(ip1)}, sur autres charges ${fr(ip2)}. Virez l'impôt préalable et le solde dû à l'AFC.`;
    return q('TVA', tx, [D('2200', due), C('1170', ip1), C('1171', ip2), C('2205', due - ip1 - ip2)], meme(tx, [`Solde dû : ${fr(due)} − ${fr(ip1)} − ${fr(ip2)} = ${fr(due - ip1 - ip2)}.`]));
  },
  // Rabais obtenu avec correction de la TVA (opération 8 de Maison Vuilleumier ; ajouté le 28.11.2026).
  (h) => { const ttc = entier(h, 20, 200) * 1000 + entier(h, 0, 9) * 100; const t = tvaSurTTC(ttc, TVA); const tx = `Une partie des marchandises achetées à crédit est défectueuse : le fournisseur accorde un rabais de ${fr(ttc)} (TVA 8,1 % comprise).`; return q('TVA', tx, [D('2000', ttc), C('4209', ttc - t), C('1170', t)], meme(tx + AR, [`TVA comprise : ${fr(ttc)} × 8,1 ÷ 108,1 = ${fr(t)} (arrondi aux 5 centimes) ; hors taxe : ${fr(ttc - t)}.`])); },
  // Escompte avec correction de la TVA : retiré de la 2ème CFC le 25.11.2026 (enseigné en maturité seulement).
];

// ---------- CFC 2 : amortissements ----------

const amortissements: Generateur[] = [
  (h) => { const v = cent(h, 5, 40) * 5; const tx = tirer(h, [10, 20, 25]); const a = (v * tx) / 100; return q('Amortissements', `Amortissement des machines selon la méthode indirecte : ${fr(a)}.`, [D('6800', a), C('1509', a)], { texte: `Amortissement des machines selon la méthode indirecte : valeur d'acquisition ${fr(v)}, amortissement linéaire de ${pc(tx)} par an, pour un exercice complet.`, calcul: [`Amortissement : ${fr(v)} × ${pc(tx)} = ${fr(a)}.`] }); },
  (h) => { const v = cent(h, 5, 40) * 5; const tx = tirer(h, [10, 20, 25]); const a = (v * tx) / 100; return q('Amortissements', `Amortissement des véhicules selon la méthode indirecte : ${fr(a)}.`, [D('6800', a), C('1539', a)], { texte: `Amortissement des véhicules selon la méthode indirecte : valeur d'acquisition ${fr(v)}, amortissement linéaire de ${pc(tx)} par an, pour un exercice complet.`, calcul: [`Amortissement : ${fr(v)} × ${pc(tx)} = ${fr(a)}.`] }); },
  (h) => { const v = cent(h, 5, 40) * 5; const tx = tirer(h, [10, 20, 25]); const a = (v * tx) / 100; return q('Amortissements', `Amortissement du mobilier selon la méthode directe : ${fr(a)}.`, [D('6800', a), C('1510', a)], { texte: `Amortissement du mobilier selon la méthode directe : valeur d'acquisition ${fr(v)}, amortissement linéaire de ${pc(tx)} par an, pour un exercice complet.`, calcul: [`Amortissement : ${fr(v)} × ${pc(tx)} = ${fr(a)}.`] }); },
  (h) => { const v = cent(h, 2, 12) * 4; const a = v / 4; return q('Amortissements', `Amortissement direct de l'infrastructure informatique (ordinateurs) : ${fr(a)}.`, [D('6800', a), C('1521', a)], { texte: `Amortissement direct de l'infrastructure informatique (ordinateurs) : valeur d'acquisition ${fr(v)}, amortissement linéaire de 25 % par an, pour un exercice complet.`, calcul: [`Amortissement : ${fr(v)} × 25 % = ${fr(a)}.`] }); },
  (h) => { const va = cent(h, 3, 10) * 10; const vb = cent(h, 3, 20) * 5; const a = va / 10; const b = vb / 5; return q('Amortissements', `Amortissements indirects : mobilier ${fr(a)}, véhicules ${fr(b)}.`, [D('6800', a + b), C('1519', a), C('1539', b)], { texte: `Amortissements indirects, linéaires : mobilier acquis pour ${fr(va)} (10 % par an), véhicules acquis pour ${fr(vb)} (20 % par an).`, calcul: [`Mobilier : ${fr(va)} × 10 % = ${fr(a)} ; véhicules : ${fr(vb)} × 20 % = ${fr(b)} ; charge totale : ${fr(a + b)}.`] }); },
];

// ---------- CFC 2 : actifs et passifs transitoires ----------

const transitoires: Generateur[] = [
  (h) => { const a = cent(h, 3, 12); return q('Transitoires', `Bouclement : la prime d'assurance payée en juillet comprend ${fr(a)} qui concernent l'exercice suivant.`, [D('1300', a), C('6300', a)], { texte: `Bouclement : la prime annuelle d'assurance, ${fr(a * 2)}, a été payée le 1er juillet pour douze mois.`, calcul: [`Six mois concernent l'exercice suivant : ${fr(a * 2)} × 6 ÷ 12 = ${fr(a)}.`] }); },
  (h) => { const a = cent(h, 10, 30); return q('Transitoires', `Bouclement : le loyer de janvier de l'an prochain, ${fr(a)}, a déjà été payé.`, [D('1300', a), C('6000', a)], { texte: `Bouclement : le loyer de décembre et de janvier, ${fr(a * 2)}, a été payé le 1er décembre.`, calcul: [`Un mois concerne l'exercice suivant : ${fr(a * 2)} ÷ 2 = ${fr(a)}.`] }); },
  (h) => { const a = cent(h, 10, 30); return q('Transitoires', `Bouclement : le loyer de décembre, ${fr(a)}, n'a pas encore été payé.`, [D('6000', a), C('2300', a)], { texte: `Bouclement : le loyer annuel, ${fr(a * 12)}, se paie chaque mois ; celui de décembre n'a pas encore été payé.`, calcul: [`Loyer d'un mois : ${fr(a * 12)} ÷ 12 = ${fr(a)}.`] }); },
  (h) => { const a = entier(h, 30, 150) * 1000; const tx = `Bouclement : une réparation effectuée en décembre, ${fr(a)}, n'est pas encore facturée.`; return q('Transitoires', tx, [D('6100', a), C('2300', a)], meme(tx, [`La charge de décembre, ${fr(a)}, est à payer.`])); },
  // Charge à payer : salaires de décembre versés en janvier (exemple du manuel, E&S ch. 24). Remplace l'intérêt couru
  // hypothécaire (6900 n'est ouvert qu'en maturité), relecture guidée du 28.11.2026.
  (h) => { const a = cent(h, 20, 80); const tx = `Bouclement : les salaires de décembre, ${fr(a)}, ne seront versés qu'en janvier.`; return q('Transitoires', tx, [D('5200', a), C('2300', a)], meme(tx, [`La charge de décembre, ${fr(a)}, est à payer.`])); },
  // Produits transitoires, d'après les exemples du manuel (E&S vol. 3, ch. 24, § 2.2) ; ajoutés le 28.11.2026 à la
  // demande de l'enseignant (6950 ouvert dès la 2ème CFC pour ce cas, comme dans le manuel).
  (h) => { const a = entier(h, 20, 120) * 10000; return q('Transitoires', `Bouclement : sur les ventes de décembre, des escomptes de ${fr(a)} seront accordés aux clients lors de leur paiement en janvier.`, [D('3209', a), C('2300', a)], { texte: `Bouclement : les ventes à crédit de décembre, ${fr(a * 50)} TVA comprise, seront payées en janvier avec 2 % d'escompte.`, calcul: [`Escomptes à accorder, sur le montant TVA comprise : ${fr(a * 50)} × 2 % = ${fr(a)}.`] }); },
  (h) => { const a = entier(h, 5, 40) * 10000; return q('Transitoires', `Bouclement : un client à qui l'entreprise a prêté de l'argent paiera fin janvier les intérêts de l'année, ${fr(a)}.`, [D('1300', a), C('6950', a)], { texte: `Bouclement : l'entreprise a prêté ${fr(a * 25)} à 4 % le 1er janvier ; l'intérêt de l'année sera payé fin janvier de l'an prochain.`, calcul: [`Intérêt de l'année, à recevoir : ${fr(a * 25)} × 4 % = ${fr(a)}.`] }); },
  (h) => { const a = cent(h, 3, 12); const tx = `Réouverture : extourne de l'actif transitoire (prime d'assurance payée d'avance), ${fr(a)}.`; return q('Transitoires', tx, [D('6300', a), C('1300', a)], meme(tx, [`L'extourne reprend le montant de l'écriture du 31 décembre : ${fr(a)}.`])); },
  (h) => { const a = entier(h, 50, 300) * 1000; const tx = `Réouverture : extourne du passif transitoire (électricité de décembre à payer), ${fr(a)}.`; return q('Transitoires', tx, [D('2300', a), C('6400', a)], meme(tx, [`L'extourne reprend le montant de l'écriture du 31 décembre : ${fr(a)}.`])); },
];

// ---------- CFC 2 : pertes sur créances, créances douteuses, ducroire ----------

const creances: Generateur[] = [
  (h) => { const a = cent(h, 5, 40); const tx = `Un client est déclaré en faillite : sa créance de ${fr(a)} est définitivement perdue.`; return q('Pertes sur créances', tx, [D('3805', a), C('1100', a)], meme(tx, [`Toute la créance est perdue : ${fr(a)}.`])); },
  (h) => { const a = cent(h, 5, 40); const tx = `Un client a de graves difficultés financières : sa créance de ${fr(a)} devient douteuse.`; return q('Pertes sur créances', tx, [D('1108', a), C('1100', a)], meme(tx, [`Toute la créance est virée en créances douteuses : ${fr(a)}.`])); },
  (h) => {
    const a = cent(h, 10, 40); const verse = Math.round(a * entier(h, 20, 60) / 100 / 1000) * 1000;
    const tx = `Le client douteux (créance de ${fr(a)}) verse ${fr(verse)} par la banque pour solde de tout compte.`;
    return q('Pertes sur créances', tx, [D('1020', verse), D('3805', a - verse), C('1108', a)], meme(tx, [`Perte : ${fr(a)} − ${fr(verse)} = ${fr(a - verse)}.`]));
  },
  (h) => { const a = entier(h, 50, 400) * 1000; const e = entier(h, 10, 40) * 10000; return q('Pertes sur créances', `Ducroire au 31.12 : les créances ont augmenté, la provision doit augmenter de ${fr(a)}.`, [D('3805', a), C('1109', a)], { texte: `Ducroire au 31.12 : créances clients ${fr((e + a) * 20)}, ducroire de 5 % ; le ducroire actuel est de ${fr(e)}.`, calcul: [`Ducroire nécessaire : ${fr((e + a) * 20)} × 5 % = ${fr(e + a)} ; augmentation : ${fr(e + a)} − ${fr(e)} = ${fr(a)}.`] }); },
  (h) => { const a = entier(h, 50, 400) * 1000; const e = a + entier(h, 10, 40) * 10000; return q('Pertes sur créances', `Ducroire : les créances ont diminué, la provision est réduite de ${fr(a)}.`, [D('1109', a), C('3805', a)], { texte: `Ducroire au 31.12 : créances clients ${fr((e - a) * 20)}, ducroire de 5 % ; le ducroire actuel est de ${fr(e)}.`, calcul: [`Ducroire nécessaire : ${fr((e - a) * 20)} × 5 % = ${fr(e - a)} ; diminution : ${fr(e)} − ${fr(e - a)} = ${fr(a)}.`] }); },
  (h) => { const a = entier(h, 20, 150) * 1000; const tx = `Un ancien client verse ${fr(a)} par la banque sur une créance amortie comme perte l'an dernier.`; return q('Pertes sur créances', tx, [D('1020', a), C('8510', a)], meme(tx, [`Le montant reçu est un produit exceptionnel : ${fr(a)}.`])); },
];

// ---------- CFC 2 : salaires ----------

const salaires: Generateur[] = [
  (h) => {
    const brut = cent(h, 40, 80); const avs = Math.round(brut * 64 / 1000 / 5) * 5; const lpp = Math.round(brut * 40 / 1000 / 5) * 5;
    return q('Salaires', `Salaire du mois viré par la banque. Brut ${fr(brut)} ; retenues AVS/AI/APG/AC 6,4 % (${fr(avs)}) et LPP (montant donné par la caisse : ${fr(lpp)}).`, [D('5200', brut), C('2170', avs), C('2171', lpp), C('1020', brut - avs - lpp)],
      { texte: `Salaire du mois viré par la banque. Brut ${fr(brut)} ; retenues AVS/AI/APG/AC 6,4 % et LPP (montant donné par la caisse : ${fr(lpp)}). Arrondissez aux 5 centimes.`, calcul: [`AVS/AI/APG/AC : ${fr(brut)} × 6,4 % = ${fr(avs)} ; net : ${fr(brut)} − ${fr(avs)} − ${fr(lpp)} = ${fr(brut - avs - lpp)}.`] });
  },
  (h) => {
    const brut = cent(h, 40, 80); const avs = Math.round(brut * 64 / 1000 / 5) * 5; const lpp = Math.round(brut * 40 / 1000 / 5) * 5;
    return q('Salaires', `Cotisations de l'employeur sur un salaire brut de ${fr(brut)} : AVS/AI/APG/AC 6,4 % (${fr(avs)}), LPP (montant donné par la caisse : ${fr(lpp)}).`, [D('5270', avs + lpp), C('2170', avs), C('2171', lpp)],
      { texte: `Cotisations de l'employeur sur un salaire brut de ${fr(brut)} : AVS/AI/APG/AC 6,4 %, LPP (montant donné par la caisse : ${fr(lpp)}). Arrondissez aux 5 centimes.`, calcul: [`AVS/AI/APG/AC : ${fr(brut)} × 6,4 % = ${fr(avs)} ; charges sociales : ${fr(avs)} + ${fr(lpp)} = ${fr(avs + lpp)}.`] });
  },
  (h) => { const a = cent(h, 5, 20); const tx = `Paiement par la banque de la dette envers la caisse AVS, ${fr(a)}.`; return q('Salaires', tx, [D('2170', a), C('1020', a)], meme(tx, [`La dette est payée en entier : ${fr(a)}.`])); },
  (h) => { const a = entier(h, 3, 10) * 10000; const tx = `Un employé reçoit une avance sur salaire de ${fr(a)}, virée par la banque.`; return q('Salaires', tx, [D('1140', a), C('1020', a)], meme(tx, [`L'avance est une créance sur l'employé : ${fr(a)}.`])); },
];

// ---------- MP : sociétés anonymes ----------

const societes: Generateur[] = [
  (h) => { const a = entier(h, 1, 5) * 10000000; return q('Sociétés', `Fondation : souscription intégrale du capital-actions de ${fr(a)}.`, [D('1850', a), C('2800', a)]); },
  (h) => { const a = entier(h, 1, 5) * 10000000; return q('Sociétés', `Les actionnaires libèrent ${fr(a)} à la banque.`, [D('1020', a), C('1850', a)]); },
  (h) => {
    const nb = entier(h, 1, 5) * 100; const nominal = 100000; const agio = entier(h, 1, 6) * 10000;
    return q('Sociétés', `Augmentation du capital : ${nb} actions de ${fr(nominal)} nominal émises à ${fr(nominal + agio)} (agio ${fr(agio)} par action), souscrites.`, [D('1850', nb * (nominal + agio)), C('2800', nb * nominal), C('2900', nb * agio)]);
  },
  (h) => {
    // Bénéfice de l'exercice sans perte reportée : réserve légale de 5 % (art. 672 CO), dividende, solde aux réserves
    // libres (nom du compte 2960). Relecture guidée du 28.11.2026.
    const benefice = cent(h, 80, 200); const leg = Math.round(benefice * 5 / 100); const div = cent(h, 40, Math.floor((benefice - leg) / 10000) - 5);
    const solde = benefice - leg - div;
    return q('Sociétés', `L'assemblée générale répartit le bénéfice de l'exercice, ${fr(benefice)} (pas de perte reportée) : réserve légale issue du bénéfice 5 % (${fr(leg)}), dividende ${fr(div)}, solde ${fr(solde)} aux réserves libres.`, [D('2970', benefice), C('2950', leg), C('2230', div), C('2960', solde)]);
  },
  (h) => {
    const div = cent(h, 50, 150); const ia = Math.round(div * 35 / 100);
    return q('Sociétés', `Paiement du dividende de ${fr(div)} par la banque, déduction faite de l'impôt anticipé de 35 % (${fr(ia)}).`, [D('2230', div), C('1020', div - ia), C('2205', ia)]);
  },
  (h) => { const a = entier(h, 20, 90) * 10000; return q('Sociétés', `Facture du notaire pour l'augmentation du capital, ${fr(a)}.`, [D('6550', a), C('2010', a)]); },
];

// ---------- MP : titres, intérêts et provisions ----------

const titres: Generateur[] = [
  (h) => { const a = cent(h, 10, 60) + entier(h, 100, 500) * 100; return q('Titres', `Achat d'actions cotées par la banque, courtage et frais compris : ${fr(a)}.`, [D('1060', a), C('1020', a)]); },
  (h) => { const a = cent(h, 10, 60); return q('Titres', `La banque vend des actions ; montant net crédité après frais : ${fr(a)}.`, [D('1020', a), C('1060', a)]); },
  (h) => {
    const brut = entier(h, 40, 300) * 1000; const ia = Math.round(brut * 35 / 100);
    return q('Titres', `Dividende brut de ${fr(brut)} crédité en banque sous déduction de l'impôt anticipé de 35 % (${fr(ia)}).`, [D('1020', brut - ia), D('1176', ia), C('6952', brut)]);
  },
  (h) => { const a = entier(h, 10, 80) * 10000; return q('Titres', `Au 31.12, le cours des actions a baissé : ajustement de la valeur au bilan, ${fr(a)}.`, [D('6940', a), C('1060', a)]); },
  (h) => { const a = cent(h, 20, 80); return q('Intérêts et provisions', `La banque débite l'intérêt annuel de l'emprunt bancaire à long terme, ${fr(a)}.`, [D('6900', a), C('1020', a)]); },
  (h) => { const a = cent(h, 3, 12); return q('Intérêts et provisions', `Constitution d'une provision pour les impôts sur le bénéfice de l'exercice, ${fr(a)}.`, [D('8900', a), C('2640', a)]); },
  (h) => { const a = cent(h, 3, 12); return q('Intérêts et provisions', `Constitution d'une provision pour une révision de machine prévue en janvier, ${fr(a)}.`, [D('6100', a), C('2600', a)]); },
];

// ---------- 2ème CFC : marchandises (CREME, vol. 3, ch. 22 ; résumés du cours de l'enseignant, repris le 30.11.2026) ----------

const marchandises: Generateur[] = [
  (h) => { const a = cent(h, 2, 15); const tx = `Le fournisseur nous accorde un rabais de ${fr(a)} sur des marchandises abîmées (facture déjà comptabilisée).`; return q('Marchandises', tx, [D('2000', a), C('4209', a)], meme(tx, [`Le rabais diminue la dette et le coût des achats : ${fr(a)}.`])); },
  (h) => {
    const f = cent(h, 20, 90); const t = tirer(h, [2, 3]); const e = (f * t) / 100;
    return q('Marchandises', `Paiement par la banque d'une facture de marchandises de ${fr(f)}, sous déduction d'un escompte de ${fr(e)}.`, [D('2000', f), C('1020', f - e), C('4209', e)],
      { texte: `Paiement par la banque d'une facture de marchandises de ${fr(f)}, dans le délai d'escompte de ${t} %.`, calcul: [`Escompte : ${fr(f)} × ${t} % = ${fr(e)} ; payé : ${fr(f)} − ${fr(e)} = ${fr(f - e)}.`] });
  },
  (h) => { const a = cent(h, 2, 12); const tx = `Nous accordons à un client une remise de ${fr(a)} sur une vente à crédit (facture déjà comptabilisée).`; return q('Marchandises', tx, [D('3209', a), C('1100', a)], meme(tx, [`La remise diminue la créance et le chiffre d'affaires : ${fr(a)}.`])); },
  (h) => {
    const f = cent(h, 20, 90); const t = tirer(h, [2, 3]); const e = (f * t) / 100;
    return q('Marchandises', `Un client paie par la banque notre facture de ${fr(f)}, sous déduction d'un escompte de ${fr(e)}.`, [D('1020', f - e), D('3209', e), C('1100', f)],
      { texte: `Un client paie par la banque notre facture de ${fr(f)}, dans le délai d'escompte de ${t} %.`, calcul: [`Escompte : ${fr(f)} × ${t} % = ${fr(e)} ; reçu : ${fr(f)} − ${fr(e)} = ${fr(f - e)}.`] });
  },
  (h) => { const a = entier(h, 8, 60) * 1000; const tx = `Frais de transport d'un achat de marchandises, payés par la banque, ${fr(a)}.`; return q('Marchandises', tx, [D('4270', a), C('1020', a)], meme(tx, [`Les frais d'achats augmentent le coût des marchandises : ${fr(a)}.`])); },
  (h) => { const a = entier(h, 8, 60) * 1000; const tx = `Frais de livraison des marchandises vendues, payés par la banque, ${fr(a)}.`; return q('Marchandises', tx, [D('3210', a), C('1020', a)], meme(tx, [`Les frais de ventes diminuent le chiffre d'affaires : ${fr(a)}.`])); },
  (h) => { const a = cent(h, 2, 12); const tx = `Retour au fournisseur de marchandises défectueuses, ${fr(a)} (facture déjà comptabilisée).`; return q('Marchandises', tx, [D('2000', a), C('4200', a)], meme(tx, [`Le retour défait une partie de l'achat : ${fr(a)}.`])); },
  (h) => { const a = cent(h, 2, 12); const tx = `Un client nous retourne des marchandises, ${fr(a)} (facture déjà comptabilisée).`; return q('Marchandises', tx, [D('3200', a), C('1100', a)], meme(tx, [`Le retour défait une partie de la vente : ${fr(a)}.`])); },
  (h) => {
    const si = cent(h, 200, 600); const v = cent(h, 10, 80);
    return q('Marchandises', `Clôture : le stock de marchandises a augmenté de ${fr(v)} d'après l'inventaire.`, [D('1200', v), C('4280', v)],
      { texte: `Clôture : stock de marchandises au bilan d'ouverture ${fr(si)} ; inventaire au 31 décembre ${fr(si + v)}.`, calcul: [`Augmentation du stock : ${fr(si + v)} − ${fr(si)} = ${fr(v)}.`] });
  },
  (h) => {
    const si = cent(h, 200, 600); const v = cent(h, 10, 80);
    return q('Marchandises', `Clôture : le stock de marchandises a diminué de ${fr(v)} d'après l'inventaire.`, [D('4280', v), C('1200', v)],
      { texte: `Clôture : stock de marchandises au bilan d'ouverture ${fr(si)} ; inventaire au 31 décembre ${fr(si - v)}.`, calcul: [`Diminution du stock : ${fr(si)} − ${fr(si - v)} = ${fr(v)}.`] });
  },
];

export const GENERATEURS_ECRITURES: Record<string, Generateur[]> = {
  tva, amortissements, transitoires, creances, salaires, societes, titres, marchandises,
};

/** Familles dont chaque écriture a un énoncé chiffré : le palier 3 y est proposé (maquette validée le 29.11.2026). */
export const FAMILLES_PALIER_3 = ['tva', 'amortissements', 'transitoires', 'creances', 'salaires', 'marchandises'];

export function genererEcriture(id: string, h: Hasard): QuestionComposee {
  const liste = GENERATEURS_ECRITURES[id];
  if (!liste) throw new Error(`Écritures inconnues : ${id}`);
  return liste[Math.floor(h() * liste.length)]!(h);
}

/** Comptes proposés dans les listes d'un module : tous ceux de ses écritures. */
export function comptesEcritures(ids: readonly string[], h: Hasard): string[] {
  const s = new Set<string>();
  for (const id of ids) for (const g of GENERATEURS_ECRITURES[id] ?? []) for (const l of g(h).lignes) s.add(l.compte);
  return [...s].sort();
}
