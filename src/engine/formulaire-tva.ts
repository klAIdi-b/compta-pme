// Formulaire de décompte TVA (méthode effective), demande de l'enseignant du 23.11.2026.
// Chiffres et libellés du décompte TVA en ligne de l'AFC, méthode effective (mêmes chiffres que le formulaire 0550 ;
// dépôt par le Portail AFC depuis le 01.01.2025 ; libellés officiels repris mot pour mot, décision du 06.12.2026) :
//   200 total des contre-prestations ; 220 prestations exonérées (exportations) ; 235 diminutions de la
//   contre-prestation (rabais, escomptes) ; 289 total des déductions ; 299 total du chiffre d'affaires imposable
//   (200 moins 289) ; 303 / 313 / 343 prestations et impôt aux taux de 8,1 / 2,6 / 3,8 % ; 399 total de l'impôt dû ;
//   400 et 405 impôt préalable ; 479 total ; 500 montant à payer ; 510 solde en faveur de l'assujetti.
// Les montants viennent des écritures de l'élève (méthode au net, chiffres d'affaires hors TVA), sans les écritures du
// décompte lui-même, regroupées par pièce (relecture du lot 4, 06.12.2026) : une vente ou un escompte décomposé en
// écritures simples sous une même pièce compte comme l'écriture composée, comme dans la correction. Seule la période
// du décompte compte : les écritures datées au plus tard le jour du virement du décompte (et après le décompte
// précédent), s'il est déjà passé.
// Taux d'une pièce : chaque ligne de chiffre d'affaires reçoit le taux qui, ligne par ligne, redonne la TVA créditée
// (ventes à plusieurs taux) ; sans combinaison exacte, le taux le plus proche du rapport TVA ÷ chiffre d'affaires. Une
// vente sans TVA due est une prestation exonérée (exportation). L'impôt de chaque taux est celui des comptes : le
// chiffre 399 égale toujours le mouvement du compte 2200.
// Vente hors classe 3 (25.11.2026, erreur E8 de l'audit) : une écriture qui crédite la TVA due sans chiffre d'affaires
// de la classe 3 (cession d'une immobilisation, produit d'immeuble soumis par option, produit exceptionnel) compte
// aussi : sa contre-prestation hors taxe = montant TVA comprise porté au débit des liquidités ou des créances (10xx,
// 11xx) moins la TVA due.
// Simplifications du cours, gardées (décision du 06.12.2026) : prestations exclues (230), prélèvements privés avec
// TVA (415), dividendes (910) et pertes sur créances ne sont pas traités ; un rabais ou un escompte sans correction de
// la TVA n'entre pas en 235.

import type { ChampAttendu } from './champs';
import { ecrituresRetenues } from './correction';
import type { Dossier, Ecriture } from './dossier';
import type { Centimes } from './money';
import { tvaSurHT } from './tva';

export const TAUX_FORMULAIRE = [
  { chiffre: '303', taux: 81, libelle: 'Prestations soumises au taux normal (8,1 %)' },
  { chiffre: '313', taux: 26, libelle: 'Prestations soumises au taux réduit (2,6 %)' },
  { chiffre: '343', taux: 38, libelle: "Prestations soumises au taux spécial pour l'hébergement (3,8 %)" },
] as const;

/** Comptes du chiffre d'affaires de la classe 3 qui ne sont pas des diminutions ni des prestations propres. */
function compteCA(d: Dossier, n: string): boolean {
  if (!n.startsWith('3') || ['3209', '3210', '3720', '3805'].includes(n)) return false;
  return d.plan.find((c) => c.numero === n)?.type === 'produit';
}

/** Liquidités et créances (10xx, 11xx) : leur débit est le montant TVA comprise reçu ou à recevoir. */
const liquiditeOuCreance = (n: string) => n.startsWith('10') || n.startsWith('11');

/** Écriture du décompte (virement de l'impôt préalable ou du solde, paiement de la dette envers l'AFC) : ignorée. */
function estDecompte(e: Ecriture): boolean {
  const comptes = e.lignes.flatMap((l) => [l.debit, l.credit]);
  const auDebit = (n: string) => e.lignes.some((l) => l.debit === n);
  return comptes.includes('2205') || (auDebit('2200') && e.lignes.some((l) => l.credit === '1170' || l.credit === '1171'));
}

/** Virement du décompte (le compte 2200 est soldé) : sa date clôt la période. Le paiement à l'AFC n'en est pas un. */
function estVirementDecompte(e: Ecriture): boolean {
  const comptes = e.lignes.flatMap((l) => [l.debit, l.credit]);
  return comptes.includes('2200') && (comptes.includes('2205') || comptes.includes('1170') || comptes.includes('1171'));
}

/** Écritures de la période du décompte : après le décompte précédent, jusqu'au dernier virement du décompte. */
function ecrituresDeLaPeriode(ecritures: readonly Ecriture[]): Ecriture[] {
  const dates = [...new Set(ecritures.filter(estVirementDecompte).map((e) => e.date))].sort();
  if (!dates.length) return [...ecritures];
  const fin = dates.at(-1)!;
  const debut = dates.length > 1 ? dates.at(-2)! : null;
  return ecritures.filter((e) => e.date <= fin && (debut === null || e.date > debut));
}

/**
 * Répartit les montants hors taxe d'une pièce entre les taux, d'après la TVA comptabilisée : la combinaison de taux qui
 * redonne la TVA (arrondie aux 5 centimes ligne par ligne), la plus simple d'abord ; sinon le taux le plus proche du
 * rapport TVA ÷ montant. L'impôt de chaque taux est ajusté pour que leur somme soit la TVA comptabilisée.
 */
function repartir(montants: readonly Centimes[], tva: Centimes): Map<number, { base: Centimes; impot: Centimes }> {
  const total = montants.reduce((s, m) => s + m, 0);
  const taux = TAUX_FORMULAIRE.map((t) => t.taux);
  let choix: number[] | null = null;
  if (montants.length <= 6) {
    let meilleur: { combi: number[]; ecart: number; distincts: number } | null = null;
    const combi: number[] = [];
    const parcourir = (i: number) => {
      if (i === montants.length) {
        const ecart = Math.abs(montants.reduce((s, m, k) => s + tvaSurHT(m, combi[k]!), 0) - tva);
        const distincts = new Set(combi).size;
        if (ecart <= 5 * montants.length && (!meilleur || distincts < meilleur.distincts || (distincts === meilleur.distincts && ecart < meilleur.ecart)))
          meilleur = { combi: [...combi], ecart, distincts };
        return;
      }
      for (const t of taux) {
        combi[i] = t;
        parcourir(i + 1);
      }
    };
    parcourir(0);
    choix = (meilleur as { combi: number[] } | null)?.combi ?? null;
  }
  if (!choix) {
    const r = total > 0 ? (tva / total) * 1000 : 0;
    const proche = taux.reduce((a, t) => (Math.abs(r - t) < Math.abs(r - a) ? t : a));
    choix = montants.map(() => proche);
  }
  const res = new Map<number, { base: Centimes; impot: Centimes }>();
  montants.forEach((m, k) => {
    const t = choix![k]!;
    const x = res.get(t) ?? { base: 0, impot: 0 };
    res.set(t, { base: x.base + m, impot: x.impot + tvaSurHT(m, t) });
  });
  // Écart d'arrondi reporté sur le taux du plus grand montant : la somme des impôts = la TVA comptabilisée.
  const ecart = tva - [...res.values()].reduce((s, x) => s + x.impot, 0);
  if (ecart) {
    const [t, x] = [...res.entries()].reduce((a, b) => (b[1].base > a[1].base ? b : a));
    res.set(t, { ...x, impot: x.impot + ecart });
  }
  return res;
}

export interface FormulaireTva {
  c200: Centimes;
  c220: Centimes;
  c235: Centimes;
  c289: Centimes;
  c299: Centimes;
  /** Par taux : contre-prestation imposable (après diminutions) et impôt. */
  parTaux: { chiffre: string; taux: number; libelle: string; base: Centimes; impot: Centimes }[];
  c399: Centimes;
  c400: Centimes;
  c405: Centimes;
  c479: Centimes;
  /** Montant à payer (500) ou solde en faveur de l'assujetti (510) : un seul des deux est positif. */
  c500: Centimes;
  c510: Centimes;
}

export function formulaireTva(d: Dossier): FormulaireTva {
  const base = new Map<number, Centimes>();
  const impot = new Map<number, Centimes>();
  const ajouter = (m: Map<number, Centimes>, t: number, v: Centimes) => m.set(t, (m.get(t) ?? 0) + v);
  let c200 = 0;
  let c220 = 0;
  let c235 = 0;
  let ip1170 = 0;
  let ip1171 = 0;
  // Regroupement par pièce, comme la correction (une écriture composée vaut sa décomposition).
  const pieces = new Map<string, Ecriture['lignes']>();
  for (const e of ecrituresDeLaPeriode(ecrituresRetenues(d.ecritures))) {
    if (estDecompte(e)) continue;
    const cle = e.piece || `#${e.id}`;
    pieces.set(cle, [...(pieces.get(cle) ?? []), ...e.lignes]);
  }
  for (const lignes of pieces.values()) {
    const ventes: Centimes[] = [];
    const diminutions: Centimes[] = [];
    let tvaCredit = 0;
    let tvaDebit = 0;
    let encaisse = 0;
    for (const l of lignes) {
      if (l.credit && compteCA(d, l.credit)) ventes.push(l.montant);
      if (l.credit === '2200') tvaCredit += l.montant;
      if (l.debit && (l.debit === '3209' || compteCA(d, l.debit))) diminutions.push(l.montant);
      if (l.debit === '2200') tvaDebit += l.montant;
      if (l.debit && liquiditeOuCreance(l.debit)) encaisse += l.montant;
      if (l.debit === '1170') ip1170 += l.montant;
      if (l.credit === '1170') ip1170 -= l.montant;
      if (l.debit === '1171') ip1171 += l.montant;
      if (l.credit === '1171') ip1171 -= l.montant;
    }
    // Vente hors classe 3 avec TVA due : contre-prestation hors taxe = montant TVA comprise − TVA.
    if (!ventes.length && tvaCredit > 0 && encaisse - tvaCredit > 0) ventes.push(encaisse - tvaCredit);
    const ca = ventes.reduce((s, m) => s + m, 0);
    if (ca > 0) {
      c200 += ca;
      if (tvaCredit <= 0) c220 += ca;
      else for (const [t, x] of repartir(ventes, tvaCredit)) { ajouter(base, t, x.base); ajouter(impot, t, x.impot); }
    }
    // Diminution de la contre-prestation avec correction de la TVA (escompte, rabais ou retour après facturation).
    const diminution = diminutions.reduce((s, m) => s + m, 0);
    if (diminution > 0 && tvaDebit > 0) {
      c235 += diminution;
      for (const [t, x] of repartir(diminutions, tvaDebit)) { ajouter(base, t, -x.base); ajouter(impot, t, -x.impot); }
    }
  }
  const parTaux = TAUX_FORMULAIRE.filter((x) => base.has(x.taux)).map((x) => ({ ...x, base: base.get(x.taux) ?? 0, impot: impot.get(x.taux) ?? 0 }));
  const c289 = c220 + c235;
  const c399 = parTaux.reduce((s, x) => s + x.impot, 0);
  const c479 = ip1170 + ip1171;
  return {
    c200, c220, c235, c289, c299: c200 - c289, parTaux, c399, c400: ip1170, c405: ip1171, c479,
    c500: Math.max(0, c399 - c479), c510: Math.max(0, c479 - c399),
  };
}

/** Impôt calculé comme l'AFC : prestations × taux, au centime. */
const impotOfficiel = (base: Centimes, taux: number): Centimes => Math.round((base * taux) / 1000);

/** Champs que l'élève remplit, dans l'ordre du formulaire, avec les libellés officiels de l'AFC. */
export function champsFormulaireTva(f: FormulaireTva): ChampAttendu[] {
  const c = (cle: string, libelle: string, attendu: Centimes): ChampAttendu => ({ cle, libelle, type: 'chf', attendu });
  // Impôt : le montant des comptes (TVA arrondies aux 5 centimes, écriture par écriture) et celui de l'AFC (prestations
  // × taux) sont admis tous les deux, à 5 centimes près, dans l'impôt de chaque taux, en 399, 500 et 510 (décision du
  // 06.12.2026) ; en pratique, l'écart se règle à la concordance annuelle.
  const deux = (ch: ChampAttendu, officiel: Centimes): ChampAttendu => ({ ...ch, tolerance: 5, ...(officiel !== ch.attendu ? { autres: [officiel] } : {}) });
  const officiel399 = f.parTaux.reduce((s, t) => s + impotOfficiel(t.base, t.taux), 0);
  const solde = officiel399 - f.c479;
  return [
    c('200', "Total des contre-prestations convenues ou reçues, y c. de prestations imposées par option, de transferts par procédure de déclaration, de prestations à l'étranger (ch. d'affaires mondial)", f.c200),
    c('220', 'Prestations exonérées (p. ex. exportations, art. 23), prestations exonérées fournies à des institutions et à des personnes bénéficiaires (art. 107, al. 1, let. a)', f.c220),
    c('235', 'Diminutions de la contre-prestation telles que rabais, escomptes, etc.', f.c235),
    c('289', 'Total des déductions (ch. 220 à 280)', f.c289),
    c('299', "Total du chiffre d'affaires imposable (ch. 200 moins ch. 289)", f.c299),
    ...f.parTaux.flatMap((t) => [c(`${t.chiffre}b`, `${t.libelle} : prestations`, t.base), deux(c(`${t.chiffre}i`, `${t.libelle} : impôt`, t.impot), impotOfficiel(t.base, t.taux))]),
    deux(c('399', "Total de l'impôt dû (ch. 303 jusqu'à 383)", f.c399), officiel399),
    c('400', 'Impôt préalable grevant les coûts en matériel et en prestations de services', f.c400),
    c('405', "Impôt préalable grevant les investissements et autres charges d'exploitation", f.c405),
    c('479', 'Total ch. 400 à 420', f.c479),
    f.c510 > 0 ? deux(c('510', "Solde en faveur de l'assujetti", f.c510), Math.max(0, -solde)) : deux(c('500', 'Montant à payer', f.c500), Math.max(0, solde)),
  ];
}
